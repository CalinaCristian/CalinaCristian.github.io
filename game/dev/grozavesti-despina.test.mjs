import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyBuildingReview } from '../src/building-review.js';
import { WALL_TONES } from '../src/building-wall-tones.js';
import { emitDespina } from '../src/grozavesti-despina.js';
import { MeshBuilder, rgb } from '../src/geobuild.js';
import { signedArea } from '../src/world-shared.js';

const key='bucharest-grozavesti', sourceId='w539570308', rearId='w539570304';
const data=readDistrictData(new URL('../data/bucharest-grozavesti.bin.gz',import.meta.url));
function record(tags={},id=sourceId) {
    const sourceId=id, i=data.buildingIds.indexOf(sourceId), row=data.buildings[i], p=data.buildingRoofProfiles[i];
    const b={i,sourceId,roofProfile:p,h:p.totalM,minH:row[2]/10,flags:row[5],levels:row[6],
        heightSourceCode:data.buildingInfo[5*i+4],style:data.styles[row[0]],
        ring:data.buildingFootprints[i],holes:data.buildingHoleFootprints[i]||[],
        sourceSurface:data.buildingUnions.surfaces.find(s=>s.i===i)?.surface};
    applyBuildingReview({key,bRecs:[b],buildingSourceTags:{[sourceId]:{...data.buildingSourceTags[sourceId],...tags}}});
    return b;
}
function draw(b) {
    const mb=new MeshBuilder(true), detail=new MeshBuilder(true);
    const roof=emitDespina(b,mb,detail,rgb(WALL_TONES[b.sourceId]||'#efefef'),.18);
    return {mb,detail,roof};
}

test('Doamna Despina court keeps its OSM rectangle and a single walkable roof across each sheet joint',()=>{
    const b=record(), {mb,detail,roof}=draw(b);
    assert.equal(WALL_TONES[sourceId],'#faead3');
    assert.deepEqual([b.levels,b.h,b.roofProfile.shape],[1,4.4,'flat']);
    assert.ok(roof);
    assert.equal(roof.faces.length,roof.colours.length);
    let area=0;
    for (const face of roof.faces) {
        area+=Math.abs(signedArea(face.map(([x,,z])=>[x,z])));
        const [x,z]=[0,2].map(k=>face.reduce((sum,p)=>sum+p[k]/3,0));
        assert.equal(roof.heightAt(x,z),4.4);
    }
    assert.ok(Math.abs(area-Math.abs(signedArea(data.buildingFootprints[b.i])))<.0001);
    assert.equal(roof.heightAt(700,-475),null);
    assert.ok(mb.ic>0 && mb.ic+detail.ic<2250);
    for (const m of [mb,detail]) {
        assert.ok(m.i.subarray(0,m.ic).every(x=>x<m.vc));
        assert.ok(m.p.subarray(0,m.vc*3).every(Number.isFinite));
    }
    const [a,c]=b.ring.slice(2), L=Math.hypot(c[0]-a[0],c[1]-a[1]);
    const [u,v]=[(c[0]-a[0])/L,(c[1]-a[1])/L];
    const glazing=[];
    for (let j=0;j<mb.vc;j++) {
        const x=mb.p[j*3]-a[0], z=mb.p[j*3+2]-a[1];
        if (Math.abs(x*v-z*u+.173)<.001) glazing.push(x*u+z*v);
    }
    for(const t of [4.21,6.25]) for (const r of [-.863,.863]) {
        assert.ok(glazing.some(s=>Math.abs(s-t-r)<.001));
    }
});

test('white rear elevation follows the brown roof and retains both gable ends',()=>{
    const b=record({},rearId), {mb,detail,roof}=draw(b);
    assert.equal(WALL_TONES[rearId],'#f8f4f0');
    assert.deepEqual([b.levels,b.h,b.roofProfile.shape],[2,8.15,'gabled']);
    assert.ok(roof);
    assert.ok(mb.ic>0 && mb.ic+detail.ic<1050);
    assert.ok(mb.p.subarray(0,mb.vc*3).every(Number.isFinite));
    assert.ok(roof.walls.length>=2);
    const [a,c]=b.ring.slice(1);
    assert.ok(Math.abs(roof.heightAt(...a)-7.05)<.01);
    assert.ok(Math.abs(roof.heightAt((a[0]+c[0])/2,(a[1]+c[1])/2)-8.15)<.01);
    assert.equal(roof.heightAt(710,-488),null);
});

for (const id of [sourceId,rearId]) test(id+' rejects new survey data, changed geometry and source cuts',()=>{
    const b=record({},id);
    for(const patch of [{minH:1},{sourceColour:'#ffffee'},{sourceRoofColour:'#632211'},{sourceSurface:{walls:[]}},
        {assembly:true},{passages:[{}]},{holes:[{}]},{flags:b.flags|1},{sourceId:'w539570307'},
        {ring:b.ring.map(([x,z],j)=>[j===2?x+.1:x,z])},{roofProfile:{...b.roofProfile,raw:{'roof:angle':'15'}}}]) {
        const {mb,detail,roof}=draw({...b,...patch});
        assert.equal(roof,null); assert.equal(mb.ic+detail.ic,0);
    }
    const measured=record({height:'12'},id);
    assert.equal(measured.h,data.buildingRoofProfiles[b.i].totalM);
    assert.equal(draw(measured).roof,null);
});
