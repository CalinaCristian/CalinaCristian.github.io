import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyBuildingReview } from '../src/building-review.js';
import { validRoofProfile, roofMesh } from '../src/building-roofs.js';
import { triangulate } from '../src/triangulate.js';
import { WALL_TONES } from '../src/building-wall-tones.js';
import { districtShopfronts } from '../src/district-shopfront.js';
import { grozavestiFront, emitGrozavestiFront } from '../src/grozavesti-apaca.js';
import { MeshBuilder, rgb } from '../src/geobuild.js';
import { signedArea, TILE } from '../src/world-shared.js';
import { pavedReviewAreas } from '../src/ground-review.js';
import { pointInPolygon } from '../src/util.js';

const key='bucharest-grozavesti';
const data=readDistrictData(new URL('../data/bucharest-grozavesti.bin.gz',import.meta.url));
const cases={
    w312139188:[4.1,4.1,1,'flat','#d4d3cf'],
    w678756212:[4.42,3.22,1,'hipped','#8991a6'],
    w678756226:[5.68,4.88,1,'hipped','#cab9aa'],
    w678756228:[6.34,5.8,2,'gabled','#0f0d0e']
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
            assert.ok(Number.isFinite(x+z) && y>=edge.y0-.001 && y<=b.h+.001,b.sourceId+' wall '+k+' at '+y);
        }
    }
    assert.equal(mb.ic>0,drawn);
    return {tris:(mb.ic+detail.ic)/3,bays:shops.bays};
}

test('Reviewed sections use the original Grozăvești rings and four historical colours',()=>{
    for (const [id,attrs] of Object.entries(cases)) {
        const b=record(id), p=b.roofProfile;
        assert.equal(grozavestiFront(b),'cezarescu',id);
        assert.equal(b.ring,data.buildingFootprints[b.i]);
        assert.deepEqual([b.h,p.eavesM,b.levels,p.shape,WALL_TONES[id]],attrs);
        assert.ok(validRoofProfile(p,b.h));
        const mesh=roofMesh(b.ring,[],p,triangulate);
        assert.ok(Math.abs(Math.max(...mesh.faces.flat().map(q=>q[1]))-b.h)<.001,id);
    }
});

test('Keep the single 3D café beside the folding doors. No invented shops on the other walls',()=>{
    for (const id of Object.keys(cases)) {
        const b=record(id), walls=b.ring.map((_,k)=>render(b,k));
        for (const [k,{tris,bays}] of walls.entries()) {
            assert.ok(tris>=2 && tris<1000,id+' '+k+' '+tris);
            if (id==='w678756212' && k===1) {
                assert.equal(bays.length,1);
                const bay=bays[0];
                assert.equal(bay.slot,0);
                assert.ok(bay.x+bay.width/2<b.ring[1][0]+3.75 && bay.y+bay.height<2.78);
            } else assert.equal(bays.length,0,id+' '+k);
        }
        if (id==='w312139188') assert.ok(walls[0].tris>100 && walls.slice(1).every(w=>w.tris<20));
    }
});

test('Reject measured heights, changed outlines, new source finishes and clipped surfaces',()=>{
    for (const id of Object.keys(cases)) {
        const b=record(id),ring=b.ring.map(p=>[...p]);
        ring.at(-1)[1]+=.01;
        for (const tags of [{height:'8'},{'building:levels':'3'},{'roof:shape':'skillion'},{'roof:height':'1'}]) {
            const newer=record(id,tags);
            assert.equal(newer.roofProfile,data.buildingRoofProfiles[b.i]);
            assert.equal(grozavestiFront(newer),false);
        }
        for (const change of [{ring},{sourceColour:'#cdabaa'},{sourceRoofColour:'#abcccc'},{minH:1},{assembly:true},
            {overlapCut:true},{passages:[{}]},{holes:[[]]},{h:b.h+.1},{levels:b.levels+1}])
            assert.equal(grozavestiFront({...b,...change}),false);
        assert.equal(render(b,1,[{t0:.10,t1:1,y0:.18,y1:b.roofProfile.eavesM}]).tris,0);
    }
});

test('The reviewed court only masks raster grass between Borneanu and the workshop',()=>{
    const {lat0,lon0,mPerLat,mPerLon}=data.proj;
    const project=(lat,lon)=>({x:(lon-lon0)*mPerLon,z:(lat0-lat)*mPerLat});
    const courts=district=>pavedReviewAreas(district,project).filter(a=>a.name==='Borneanu · w312139188');
    const [court]=courts(key);
    assert.equal(court.kind,'paved-review');
    const [ring]=court.rings;
    for (const [x,z] of [[-38,-163],[-36,-151],[-28,-146]]) assert.ok(pointInPolygon(x,z,ring));
    // Traffic island, footway, centre of building and adjacent access lane.
    for (const [x,z] of [[-51,-158],[-56,-164],[-19,-161],[-39,-177]]) assert.ok(!pointInPolygon(x,z,ring));
    assert.equal(courts('bucharest-romana').length,0);
});
