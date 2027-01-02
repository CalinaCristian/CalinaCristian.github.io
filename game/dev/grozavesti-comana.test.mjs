import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyBuildingReview } from '../src/building-review.js';
import { validRoofProfile } from '../src/building-roofs.js';
import { collideOne, buildingBlocksRoad } from '../src/world-collide.js';
import { WALL_TONES } from '../src/building-wall-tones.js';
import { emitGrozavestiTerraces } from '../src/grozavesti-terraces.js';
import { districtShopfronts } from '../src/district-shopfront.js';
import { grozavestiFront, emitGrozavestiFront } from '../src/grozavesti-apaca.js';
import { MeshBuilder, rgb } from '../src/geobuild.js';
import { signedArea, TILE } from '../src/world-shared.js';

const key='bucharest-grozavesti';
const data=readDistrictData(new URL('../data/bucharest-grozavesti.bin.gz',import.meta.url));
const office='w1465185449', grey='w1465185448', peach='w620442550';
const cases={
    [office]:[12.36,9.69,4,'flat','#263852',16],
    [grey]:[10.06,9.47,3,'gabled','#91949d',48]
};
function record(sourceId,extra={}) {
    const i=data.buildingIds.indexOf(sourceId), row=data.buildings[i], p=data.buildingRoofProfiles[i];
    const b={sourceId,i,h:p.totalM,levels:row[6],flags:row[5],minH:row[2]/10,style:data.styles[row[0]],
        ring:data.buildingFootprints[i],roofProfile:p,heightSourceCode:data.buildingInfo[5*i+4],
        holes:data.buildingHoleFootprints[i] || []};
    applyBuildingReview({key,bRecs:[b],buildingSourceTags:{[sourceId]:{...data.buildingSourceTags[sourceId],...extra}}});
    return b;
}

function render(b) {
    const mb=new MeshBuilder(true), detail=new MeshBuilder(true);
    const roof=emitGrozavestiTerraces(b,mb,detail,rgb(WALL_TONES[b.sourceId]),.18);
    for (const mesh of [mb,detail]) {
        assert.ok(mesh.i.subarray(0,mesh.ic).every(i=>i<mesh.vc));
        for(let i=0;i<3*mesh.vc;i+=3) {
            const [x,y,z]=mesh.p.subarray(i,i+3);
            assert.ok(Number.isFinite(x+z) && y>=.179 && y<=b.h+.001,b.sourceId+' vertex at '+y);
        }
    }
    if (!roof) assert.equal(mb.ic+detail.ic,0);
    else assert.ok(mb.ic>0 && (mb.ic+detail.ic)/3<2600);
    return roof;
}

test('Comana 3 and 3A retain their separate outlines and playable/scenery flags',()=>{
    for (const [id,[h,,levels,shape,tone,flags]] of Object.entries(cases)) {
        const b=record(id), profile=b.roofProfile;
        assert.equal(b.ring,data.buildingFootprints[b.i]);
        assert.deepEqual([b.h,b.levels,profile.shape,WALL_TONES[id],b.flags],[h,levels,shape,tone,flags]);
        assert.ok(validRoofProfile(profile,h));
        const roof=render(b);
        assert.ok(Math.abs(Math.max(...roof.faces.flat().map(q=>q[1]))-h)<1e-6);
        const area=roof.faces.reduce((sum,[[x,,z],[u,,v],[i,,j]])=>
            sum+Math.abs((u-x)*(j-z)-(v-z)*(i-x))*.5,0);
        assert.ok(Math.abs(area-Math.abs(signedArea(b.ring)))<1e-5,id+' roof area '+area);
    }
});

test('The through-drive fits a car, with a solid upper storey and two lower terrace surfaces',()=>{
    const b=record(office), roof=render(b);
    const collider={poly:b.ring,minH:0,h:b.h,passageSolids:roof.bands,roofHeightAt:roof.heightAt};
    const [d,c,a,f]=b.ring;
    const point=(u,v)=>a.map((x,i)=>((1-u)*x+u*f[i])*(1-v)+((1-u)*c[i]+u*d[i])*v);
    for (let i=0;i<=20;i++) {
        const p=point(.785,i/20);
        assert.equal(collideOne(collider,...p,1.1,.19),null);
        if (i>0 && i<20) {
            assert.equal(buildingBlocksRoad(collider,...p,.19),false);
            assert.equal(buildingBlocksRoad(collider,...p,.19,3),true);
            for (const u of [.58,.97]) assert.ok(collideOne(collider,...point(u,i/20),.1,.19));
        }
    }
    for (const [u,v,y] of [[.18,.12,9.69],[.66,.91,9.69],[.86,.06,12.36],[.4,.51,12.36]])
        assert.ok(Math.abs(roof.heightAt(...point(u,v))-y)<1e-6);
});

test('The arched window affects just the Comana end of the neighbouring premises',()=>{
    const b=record(peach);
    assert.equal(WALL_TONES[peach],'#595a61');
    assert.equal(grozavestiFront(b),'comanaReturn');
    b.ring.forEach(([ax,az],k)=>{
        const [bx,bz]=b.ring[(k+1)%b.ring.length],L=Math.hypot(ax-bx,az-bz),s=Math.sign(signedArea(b.ring))/L;
        const edge={ax,az,bx,bz,nx:(bz-az)*s,nz:(ax-bx)*s,L,k,y0:.18,h:b.h};
        const mb=new MeshBuilder(true),detail=new MeshBuilder(true),shops=districtShopfronts();
        const drawn=emitGrozavestiFront(b,grozavestiFront(b),mb,detail,edge,null,rgb(WALL_TONES[peach]),shops,null,TILE.shop);
        assert.equal(drawn,k===5);
        assert.equal(mb.ic>0,k===5);
        assert.equal(shops.bays.length,0);
    });
});

test('Measured data, a changed ring or another opening displaces these estimates',()=>{
    for(const id of Object.keys(cases)) {
        const b=record(id),ring=b.ring.map(p=>[...p]);
        ring.at(-1)[0]+=.02;
        for(const extra of [{height:'14'},{'roof:shape':'gabled'},{'building:levels':'5'},{'roof:height':'2'}])
            assert.equal(render(record(id,extra)),null);
        for (const delta of [{ring},{sourceColour:'#918374'},{sourceRoofColour:'#bab599'},{holes:[[]]},
            {flags:b.flags|1},{minH:.1},{sourceSurface:{}},{assembly:true},{passages:[{}]},{overlapCut:true},
            {h:b.h+.01},{levels:b.levels+1}]) assert.equal(render({...b,...delta}),null);
    }
});
