import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyBuildingReview } from '../src/building-review.js';
import { validRoofProfile, roofMesh } from '../src/building-roofs.js';
import { triangulate } from '../src/triangulate.js';
import { WALL_TONES } from '../src/building-wall-tones.js';
import { GROCERY } from '../src/shop-furniture.js';
import { districtShopfronts } from '../src/district-shopfront.js';
import { grozavestiFront, emitGrozavestiFront } from '../src/grozavesti-apaca.js';
import { MeshBuilder, rgb } from '../src/geobuild.js';
import { signedArea, TILE } from '../src/world-shared.js';

const key='bucharest-grozavesti';
const data=readDistrictData(new URL('../data/bucharest-grozavesti.bin.gz',import.meta.url));
const cases={
    w1453379411:[4.559345772411265,'hipped','#b19884'],
    w1558619729:[3.2,'flat','#467a71']
};
function record(sourceId,extra={}) {
    const i=data.buildingIds.indexOf(sourceId), row=data.buildings[i], p=data.buildingRoofProfiles[i];
    const b={sourceId,i,h:p.totalM,levels:row[6],flags:row[5],minH:row[2]/10,style:data.styles[row[0]],
        ring:data.buildingFootprints[i],roofProfile:p,heightSourceCode:data.buildingInfo[5*i+4],
        holes:data.buildingHoleFootprints[i] || []};
    applyBuildingReview({key,bRecs:[b],buildingSourceTags:{[sourceId]:{...data.buildingSourceTags[sourceId],...extra}}});
    return b;
}
function render(b,k,faces) {
    const [ax,az]=b.ring[k], [bx,bz]=b.ring[(k+1)%b.ring.length], L=Math.hypot(ax-bx,az-bz);
    const s=Math.sign(signedArea(b.ring))/L;
    const edge={ax,az,bx,bz,nx:(bz-az)*s,nz:(ax-bx)*s,L,k,y0:.18,h:b.roofProfile.eavesM};
    const mb=new MeshBuilder(true), detail=new MeshBuilder(true), shops=districtShopfronts();
    const drawn=emitGrozavestiFront(b,grozavestiFront(b),mb,detail,edge,faces,rgb(WALL_TONES[b.sourceId]),shops,null,TILE.shop);
    for (const m of [mb,detail]) {
        assert.ok(m.i.subarray(0,m.ic).every(i=>i<m.vc));
        for (let i=0;i<m.vc*3;i+=3) {
            const [x,y,z]=m.p.subarray(i,i+3);
            const screen=b.sourceId==='w1453379411' ? k===7 : k>=2;
            assert.ok(Number.isFinite(x+z) && (y>=edge.y0-.001 || (screen && y===0)) && y<=b.h+.001,
                b.sourceId+' wall '+k+' at '+y);
        }
    }
    assert.equal(mb.ic>0,drawn);
    return {tris:(mb.ic+detail.ic)/3,bays:shops.bays};
}

test('Both Plevnei fronts retain OSM levels, total, eaves and ordered outline',()=>{
    for (const [id,[h,shape,tone]] of Object.entries(cases)) {
        const b=record(id), p=b.roofProfile;
        assert.equal(grozavestiFront(b),'plevneiInfill',id);
        assert.equal(grozavestiFront({...b,h:+h.toFixed(4),style:'interwar'}),'plevneiInfill',id);
        assert.equal(b.ring,data.buildingFootprints[b.i]);
        assert.deepEqual([b.h,p.eavesM,b.levels,p.shape,WALL_TONES[id]],[h,3.2,1,shape,tone]);
        assert.equal(p.heightSource,'OSM building:levels estimate');
        assert.equal(p.riseM,data.buildingRoofProfiles[b.i].riseM);
        assert.ok(validRoofProfile(p,b.h));
        const mesh=roofMesh(b.ring,[],p,triangulate);
        assert.ok(Math.abs(Math.max(...mesh.faces.flat().map(q=>q[1]))-b.h)<.001,id);
    }
});

test('One stock bay at Afluentului, house behind its screen and no shops on returns',()=>{
    for (const id of Object.keys(cases)) {
        const b=record(id);
        for (let k=0;k<b.ring.length;k++) {
            const {tris,bays}=render(b,k);
            assert.ok(tris<950);
            if (id==='w1558619729' && k===3) {
                assert.equal(bays.length,1);
                const [bay]=bays;
                assert.equal(bay.slot,GROCERY);
                const along=Math.hypot(bay.x-b.ring[k][0],bay.z-b.ring[k][1]);
                assert.ok(along-bay.width/2>1.29 && along+bay.width/2<5.13 && bay.y+bay.height<2.71);
            } else assert.equal(bays.length,0);
            if (id==='w1453379411' ? k===7 : k>=2) assert.ok(tris>70);
            else assert.equal(tris,2);
        }
    }
});

test('Measured roof components, newer builder data, re-ordered polygons and clipped party walls win',()=>{
    for (const tags of [{height:'6'},{'roof:shape':'gabled'},{'roof:height':'1'},{'roof:direction':'NW'}]) {
        const b=record('w1453379411',tags);
        assert.equal(b.roofProfile,data.buildingRoofProfiles[b.i]);
        assert.equal(grozavestiFront(b),false);
    }
    for (const id of Object.keys(cases)) {
        const b=record(id),ring=b.ring.map(q=>[...q]);
        ring.at(-1)[1]+=.01;
        for (const change of [{ring},{sourceColour:'#cdabaa'},{sourceRoofColour:'#abcccc'},{minH:1},{assembly:true},
            {overlapCut:true},{passages:[{}]},{holes:[[]]},{h:b.h+.1},{levels:b.levels+1},
            {roofProfile:{...b.roofProfile,heightSource:'OSM height'}}])
            assert.equal(grozavestiFront({...b,...change}),false);
        assert.equal(render(b,1,[{t0:.10,t1:1,y0:.18,y1:b.roofProfile.eavesM}]).tris,0);
    }
});
