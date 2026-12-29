import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyBuildingReview } from '../src/building-review.js';
import { WALL_TONES } from '../src/building-wall-tones.js';
import { MeshBuilder, rgb } from '../src/geobuild.js';
import { footprintCells } from '../src/building-parts.js';
import { validRoofProfile } from '../src/building-roofs.js';
import { signedArea } from '../src/world-shared.js';
import { emitLaneHouse } from '../src/bobeica-securei.js';

const key='bucharest-unirii';
const d=readDistrictData(new URL('../data/'+key+'.bin.gz',import.meta.url));

function source(sourceId) {
    const i=d.buildingIds.indexOf(sourceId), r=d.buildings[i], roofProfile=d.buildingRoofProfiles[i];
    return {i,sourceId,roofProfile,ring:d.buildingFootprints[i],holes:d.buildingHoleFootprints[i]||[],
        minH:r[2]/10,flags:r[5],levels:r[6],heightSourceCode:d.buildingInfo[i*5+4],h:roofProfile.totalM};
}

function colourPoints(mb,col) {
    const c=rgb(col), pts=[];
    for(let i=0;i<mb.vc;i++) if(c.every((v,j)=>v===mb.c[i*3+j])) pts.push(Array.from(mb.p.subarray(i*3,i*3+3)));
    return pts;
}

for(const [id,h,levels,secondary] of [
    ['w245117687',4,1,'#c19583'],['w245117736',13,3,'#b56945'],['w245117590',9,2,'#bd674e'],
]) test(id+' keeps its Unirii footprint, wall finishes and walkable roof heights',()=>{
    const b=source(id), original=structuredClone(b.ring);
    applyBuildingReview({key,bRecs:[b]});
    assert.equal(b.h,h);
    assert.equal(b.levels,levels);
    assert.ok(validRoofProfile(b.roofProfile,b.h));
    const walls=new MeshBuilder(), detail=new MeshBuilder();
    const emit=r=>emitLaneHouse(r,walls,detail,rgb(WALL_TONES[id]));
    const built=emit(b);
    assert.ok(built);
    assert.deepEqual(original,b.ring);
    const primary=colourPoints(walls,WALL_TONES[id]), accent=colourPoints(walls,secondary);
    assert.ok(primary.length && accent.length);
    if(id==='w245117687') {
        assert.ok(accent.every(([x])=>x<674),'pink west house');
        assert.ok(primary.every(([x])=>x>671),'grey-ochre east house');
    }
    if(id==='w245117590') {
        const roundLights=colourPoints(walls,'#31383e');
        assert.equal(roundLights.length,3*16*3);
        assert.ok(roundLights.every(([,y])=>y>7.3 && y<7.9));
    }
    const triangles=built.faces.map(f=>f.map(([x,,z])=>[x,z]));
    const cells=footprintCells(original,triangles);
    assert.ok(cells.length && cells.every(c=>c.covered.length===1),'complete footprint, no roof overlap');
    const total=triangles.reduce((sum,t)=>sum+Math.abs(signedArea(t)),0);
    assert.ok(Math.abs(Math.abs(signedArea(original))-total)<1e-5,'no overhang or clipped edge');
    assert.equal(Math.max(...built.faces.flat().map(([,y])=>y)),h);
    for(const tri of built.faces) {
        const [x,y,z]=[0,1,2].map(i=>(tri[0][i]+tri[1][i]+tri[2][i])/3);
        assert.ok(Math.abs(built.heightAt(x,z)-y)<1e-5,'collision follows drawn triangle');
    }
    assert.equal(built.heightAt(0,0,.3),null);
    for(const mb of [walls,detail]) assert.ok(mb.vc && mb.p.subarray(0,mb.vc*3).every(Number.isFinite));
    assert.ok((walls.ic+detail.ic)/3+built.faces.length<1600);
    for(const change of [{flags:1},{passages:[{}]},{minH:1},{holes:[original]},{ring:[...original].reverse()},
        {assembly:true},{sourceColour:'#ffffaa'},{sourceRoofColour:'#808080'},{overlapCut:true},
        {roofProfile:{...b.roofProfile,raw:{'roof:shape':'gabled'}}}]) assert.equal(emit({...b,...change}),null);
    const tagged={...source(id),heightSourceCode:0,h:21,levels:6};
    applyBuildingReview({key,bRecs:[tagged]});
    assert.equal(tagged.h,21);
    assert.equal(emit(tagged),null);
});
