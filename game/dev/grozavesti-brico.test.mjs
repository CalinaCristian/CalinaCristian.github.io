import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyBuildingReview } from '../src/building-review.js';
import { WALL_TONES } from '../src/building-wall-tones.js';
import { emitBricoYard } from '../src/grozavesti-brico.js';
import { MeshBuilder, rgb } from '../src/geobuild.js';
import { roofMesh } from '../src/building-roofs.js';
import { triangulate } from '../src/triangulate.js';
import { signedArea } from '../src/world-shared.js';

const key='bucharest-grozavesti';
const data=readDistrictData(new URL('../data/bucharest-grozavesti.bin.gz',import.meta.url));
function record(sourceId,tags={}) {
    const i=data.buildingIds.indexOf(sourceId), row=data.buildings[i], p=data.buildingRoofProfiles[i];
    const b={i,sourceId,roofProfile:p,h:p.totalM,minH:row[2]/10,flags:row[5],levels:row[6],
        heightSourceCode:data.buildingInfo[5*i+4],style:data.styles[row[0]],
        ring:data.buildingFootprints[i],holes:data.buildingHoleFootprints[i]||[],
        sourceSurface:data.buildingUnions.surfaces.find(s=>s.i===i)?.surface};
    applyBuildingReview({key,bRecs:[b],buildingSourceTags:{[sourceId]:{...data.buildingSourceTags[sourceId],...tags}}});
    b.passages=(data.buildingPassages?.[i]||[]).map(p=>({...p,ceilingM:.24+p.clearanceM}));
    return b;
}
function draw(b,k) {
    const mb=new MeshBuilder(true), detail=new MeshBuilder(true);
    const [ax,az]=b.ring[k], [bx,bz]=b.ring[(k+1)%b.ring.length];
    const L=Math.hypot(bx-ax,bz-az), sign=Math.sign(signedArea(b.ring));
    const nx=sign*(bz-az)/L, nz=sign*(ax-bx)/L;
    const hit=emitBricoYard(b,k,mb,detail,{ax,az,bx,bz,nx,nz,L,y0:.18,h:b.roofProfile.eavesM},
        rgb(WALL_TONES[b.sourceId]||'#f0f0f0'));
    return {mb,detail,hit};
}

function vertices(mesh) {
    assert.ok(mesh.i.subarray(0,mesh.ic).every(i=>i<mesh.vc));
    assert.ok(mesh.p.subarray(0,mesh.vc*3).every(Number.isFinite));
    return Array.from({length:mesh.vc},(_,j)=>mesh.p.subarray(j*3,j*3+3));
}

test('Brico link keeps the mapped gable and both sides of the service road clear',()=>{
    const b=record('w1559923422'), passage=b.passages[0];
    assert.equal(WALL_TONES[b.sourceId],'#d9a3be');
    assert.deepEqual(b.roofProfile,data.buildingRoofProfiles[b.i]);
    assert.deepEqual([b.h,b.levels,b.roofColour],[14,2,'#565b68']);
    assert.equal(passage.sourceRoadId,'w1559923420');
    assert.deepEqual([passage.clearanceM,passage.widthM],[3.1,6]);
    const [[x,z],[u,v]]=passage.sourceCentreline;
    const distance=(a,c)=>Math.abs((a-x)*(v-z)-(c-z)*(u-x))/Math.hypot(u-x,v-z);
    const ends=[];
    for(let k=0;k<b.ring.length;k++) {
        const {hit,mb,detail}=draw(b,k);
        assert.equal(hit,k===4||k===5);
        if (!hit) { assert.equal(mb.ic+detail.ic,0); continue; }
        const points=[...vertices(mb),...vertices(detail)];
        // Clearance must also hold for the projecting jambs and footings.
        for (const [a,y,c] of points) if(y<passage.ceilingM-.001) {
            assert.ok(distance(a,c)>2.94,[k,a,y,c]);
        }
        ends.push(points.filter(([a,y,c])=>distance(a,c)<.015 && y>4.23 && y<4.5));
        assert.ok(mb.ic+detail.ic<2100);
    }
    assert.ok(ends[0].length>=4);
    assert.deepEqual(ends[0].map(String).sort(),ends[1].map(String).sort());
});

test('Ghercu retains the ring, estimates seven tiers and seats four lights on both new pitches',()=>{
    const b=record('w553088731'), p=b.roofProfile;
    assert.equal(WALL_TONES[b.sourceId],'#fbf5dd');
    assert.deepEqual([b.h,b.levels,p.eavesM,p.riseM,p.shape,b.roofColour],[22,7,20.3,1.7,'gabled','#c97554']);
    assert.deepEqual(b.ring,data.buildingFootprints[b.i]);
    assert.equal(p.heightSource,'oblique image review estimate');
    const mesh=roofMesh(b.ring,b.holes,p,triangulate);
    assert.ok(Math.abs(mesh.faces.reduce((s,t)=>s+Math.abs(signedArea(t.map(([x,,z])=>[x,z]))),0)-
        Math.abs(signedArea(b.ring)))<.001);
    let indices=0;
    const lights=[0,0];
    for(let k=0;k<4;k++) {
        const {hit,mb,detail}=draw(b,k);
        assert.ok(hit);
        indices+=mb.ic+detail.ic;
        for(const [x,y,z] of [...vertices(mb),...vertices(detail)]) {
            if(y<=p.eavesM+.001) continue;
            const gap=y-mesh.heightAt(x,z);
            assert.ok(gap>.039 && gap<.086);
            lights[Number(x*p.axis[0]+z*p.axis[1]>(p.high+p.low)/2)]++;
        }
    }
    assert.deepEqual(lights,[24,24]);
    assert.ok(indices<7000);
});

test('Both sites defer to changed or partial footprints, measured data and new passages',()=>{
    for(const [id,side] of [['w1559923422',5],['w553088731',0]]) {
        const b=record(id);
        for (const overrides of [{sourceColour:'#ab1235'},{sourceRoofColour:'#ab1235'},
            {sourceSurface:{}},{assembly:true},{holes:[[]]},{minH:1},{flags:b.flags|1},
            {ring:b.ring.map(([x,z],i)=>[i===1?x+.01:x,z])},{overlapCut:true},
            {passages:[{...b.passages[0],widthM:5}]},{passages:[{...b.passages[0],ceilingM:4}]}]) {
            const {mb,detail,hit}=draw({...b,...overrides},side);
            assert.equal(hit,false);
            assert.equal(mb.ic+detail.ic,0);
        }
    }
    for (const tags of [{height:24},{'building:levels':6},{'roof:shape':'flat'},{'roof:height':2}]) {
        const b=record('w553088731',tags);
        assert.equal(b.roofProfile,data.buildingRoofProfiles[b.i]);
        assert.equal(draw(b,0).hit,false);
    }
});
