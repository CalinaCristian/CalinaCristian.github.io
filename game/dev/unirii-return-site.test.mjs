import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyBuildingReview } from '../src/building-review.js';
import { footprintCells } from '../src/building-parts.js';
import { MeshBuilder, rgb } from '../src/geobuild.js';
import { signedArea } from '../src/world-shared.js';
import { emitMirceaSite } from '../src/mircea-site.js';
import { emitPopaReturn } from '../src/popa-soare-return.js';
import { WALL_TONES } from '../src/building-wall-tones.js';

const key = 'bucharest-unirii';
const d = readDistrictData(new URL('../data/'+key+'.bin.gz',import.meta.url));
function source(sourceId) {
    const i=d.buildingIds.indexOf(sourceId), r=d.buildings[i], roofProfile=d.buildingRoofProfiles[i];
    return {i,sourceId,roofProfile,ring:d.buildingFootprints[i],holes:d.buildingHoleFootprints[i] || [],
        minH:r[2]/10,flags:r[5],levels:r[6],heightSourceCode:d.buildingInfo[i*5+4],h:roofProfile.totalM};
}

const siteId='w1576034831', returnId='w256329810';

function site(tags={},changes={}) {
    const b={...source(siteId),type:'construction',...changes};
    applyBuildingReview({key,bRecs:[b],buildingSourceTags:{[siteId]:tags}});
    return b;
}

function checkSurface(b,mesh) {
    assert.ok(mesh);
    assert.deepEqual(b.ring,source(b.sourceId).ring);
    const projected=mesh.faces.map(f=>f.map(([x,,z])=>[x,z]));
    const area=projected.reduce((s,tri)=>s+Math.abs(signedArea(tri)),0);
    assert.ok(Math.abs(area-Math.abs(signedArea(b.ring)))<.001);
    const cells=footprintCells(b.ring,projected);
    assert.ok(cells.length && cells.every(c=>c.covered.length===1));
    for(const tri of mesh.faces){
        const [x,y,z]=[0,1,2].map(i=>tri.reduce((s,v)=>s+v[i]/3,0));
        assert.ok(Math.abs(mesh.heightAt(x,z)-y)<.001);
    }
    assert.equal(mesh.heightAt(0,0),null);
}

test('Mircea Vodă construction has one slab, an open floor and no finished shop or paint',()=>{
    const b=site(), solid=new MeshBuilder(), detail=new MeshBuilder();
    assert.ok(b.reviewedNoShopfront);
    assert.equal(b.h,4.38);
    assert.equal(b.levels,1);
    assert.ok(!WALL_TONES[siteId]);
    const faces=[];
    const wall=solid.wall.bind(solid);
    solid.wall=(...args)=>{faces.push(args);wall(...args);};
    checkSurface(b,emitMirceaSite(b,solid,detail,{}));
    assert.ok(solid.ic>0 && detail.ic>0);
    assert.equal(faces.filter(a=>a[4]===0 && a[5]===2.01).length,4);
    assert.equal(faces.filter(a=>a[4]===4.036 && a[5]===b.h).length,4);
    assert.equal(faces.filter(a=>a[4]===0 && a[5]===b.h).length,2);
});

test('Construction review retires on completion, a resurvey or new measurements',()=>{
    const ring=structuredClone(source(siteId).ring);
    ring[3][0]+=.18;
    for(const b of [site({building:'office'}),site({height:'9'}),site({'roof:shape':'gabled'}),
        site({'building:levels':'2'}),site({shop:'bakery'}),site({},{ring}),site({},{type:'apartments'})]){
        assert.equal(b.h,source(siteId).h);
        assert.ok(!b.reviewedNoShopfront);
        assert.equal(emitMirceaSite(b,new MeshBuilder(),new MeshBuilder()),null);
    }
});

const rear=(b=source(returnId),tags={},mb=new MeshBuilder())=>
    emitPopaReturn(b,mb,new MeshBuilder(),[167,158,152],WALL_TONES[returnId],0,tags);

test('Popa Soare rear plate has four levels of cover and only the upper east wall carries sampled paint',()=>{
    const b=source(returnId), mb=new MeshBuilder(), wall=mb.wall.bind(mb), painted=[];
    mb.wall=(...a)=>{if(a[8]===rgb('#a99a91'))painted.push(a);wall(...a);};
    const mesh=rear(b,{},mb);
    checkSurface(b,mesh);
    assert.deepEqual(new Set(mesh.faces.map(f=>f[0][1])),new Set([9.29,9.58,10.24,12.8]));
    assert.equal(painted.length,2);
    assert.ok(painted.every(a=>a[4]>=9.58 && a[5]===12.8 && a[6]>.92));
    assert.equal(b.roofProfile.heightSource,'style estimate');
});

test('Popa Soare leaves modified footprints, measured material and roof data alone',()=>{
    const b=source(returnId), ring=structuredClone(b.ring);
    ring[4][1]+=.13;
    for(const changed of [{sourceColour:'#123456'},{sourceRoofColour:'#000000'},
        {sourceSurface:{}},{ring},{levels:3},{overlapCut:true},{holes:[[]]}])
        assert.equal(rear({...b,...changed}),null);
    for(const k of ['height','building:levels','roof:shape','roof:height'])
        assert.equal(rear(b,{[k]:'1'}),null);
});
