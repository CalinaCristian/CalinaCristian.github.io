import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyBuildingReview } from '../src/building-review.js';
import { footprintCells } from '../src/building-parts.js';
import { MeshBuilder } from '../src/geobuild.js';
import { signedArea } from '../src/world-shared.js';
import { emitUniriiStreetFront } from '../src/unirii-street-fronts.js';

import { robescuYard } from '../src/robescu-corner.js';

const key = 'bucharest-unirii';
const d = readDistrictData(new URL('../data/'+key+'.bin.gz',import.meta.url));
function source(sourceId) {
    const i=d.buildingIds.indexOf(sourceId), r=d.buildings[i], roofProfile=d.buildingRoofProfiles[i];
    return {i,sourceId,roofProfile,ring:d.buildingFootprints[i],holes:d.buildingHoleFootprints[i] || [],
        minH:r[2]/10,flags:r[5],levels:r[6],heightSourceCode:d.buildingInfo[i*5+4],h:roofProfile.totalM};
}

const ids=['w263459432','w263459435','w1465245681'];
function block() {
    const bRecs=ids.map(source);
    applyBuildingReview({key,bRecs,buildingSourceTags:d.buildingSourceTags});
    return bRecs;
}
const draw=(b,others,walls=new MeshBuilder())=>emitUniriiStreetFront(b,walls,new MeshBuilder(),[128,144,164],others);

test('Robescu 1, the adjoining corner and the L-shaped outbuilding retain each OSM plate exactly once',()=>{
    const all=block();
    assert.deepEqual(all.map(b=>b.levels),[1,3,1]);
    assert.deepEqual(all.map(b=>b.h),[7.48,source(ids[1]).h,4.25]);
    assert.deepEqual(all[1].roofProfile,source(ids[1]).roofProfile);
    for (const b of all) {
        const mesh=draw(b,all);
        assert.ok(mesh,b.sourceId);
        assert.deepEqual(b.ring,source(b.sourceId).ring);
        const tris=mesh.faces.map(face=>face.map(([x,,z])=>[x,z]));
        const cells=footprintCells(b.ring,tris);
        assert.ok(cells.length && cells.every(c=>c.covered.length===1),b.sourceId);
        const area=tris.reduce((t,f)=>t+Math.abs(signedArea(f)),0);
        assert.ok(Math.abs(area-Math.abs(signedArea(b.ring)))<.001);
        for(const face of mesh.faces){
            const [x,y,z]=[0,1,2].map(i=>face.reduce((v,p)=>v+p[i]/3,0));
            assert.ok(Math.abs(mesh.heightAt(x,z)-y)<.001);
        }
        assert.equal(mesh.heightAt(-80,-332),null);
    }
});

test('Only the tall building draws above the shared eave, even with a stale surface mask',()=>{
    const all=block(), walls=new MeshBuilder(), edges=[];
    for(const b of all.slice(0,2)){
        b.sourceSurface={walls:b.ring.map((_,i)=>i===(b===all[0]?0:4)?[]:[{t0:0,t1:1,y0:.18,y1:12.8}])};
        const fn=walls.wall.bind(walls);
        if(b===all[0])walls.wall=(...args)=>{edges.push(args);fn(...args);};
        assert.ok(draw(b,all,walls));
    }
    const shared=edges.filter(([x,z,a,c])=>Math.abs(Math.hypot(a-x,c-z)-Math.hypot(1.0334,9.2239))<.001);
    assert.equal(shared.length,1);
    assert.equal(shared[0][4],5.82);
    assert.ok(Math.abs(shared[0][5]-9.6)<.001);
    all[0].sourceSurface.walls[1]=[];
    assert.equal(draw(all[1],all),null);
});

test('Robescu profiles defer to new measurements, re-cut outlines and changed openings',()=>{
    const bRecs=ids.map(source);
    applyBuildingReview({key,bRecs,buildingSourceTags:{[ids[0]]:{height:'9'},[ids[2]]:{'roof:levels':'1'}}});
    assert.equal(bRecs[0].h,12.8);
    assert.equal(bRecs[2].h,12.8);
    assert.equal(draw(bRecs[1],bRecs),null);
    const all=structuredClone(block());
    all[1].ring[4][0]+=.01;
    assert.equal(draw(all[0],all),null);
    assert.equal(draw(all[1],all),null);
    all[2].passages=[{}];
    assert.equal(draw(all[2],all),null);
});

test('Five steps have matching contacts, the Robescu fence yields to a road and leaves the east yard accessible',()=>{
    const [b]=block();
    for(const road of [true,false]){
        const cols=[], mb=new MeshBuilder();
        const detail=new MeshBuilder();
        robescuYard(b,mb,cols,()=>road,detail);
        assert.equal(detail.ic>0,!road);
        assert.equal(cols.length,road?5:6);
        assert.equal(mb.ic>0,!road);
        for(let i=0;i<5;i++){
            assert.ok(Math.abs(cols[i].h-(.213+i*.19))<1e-6);
            assert.ok(cols[i].x>-85.5 && cols[i].x<-83 && cols[i].z<-348);
        }
        if(!road)assert.ok(cols[5].poly.every(([x,z])=>x<-76 && z<-340.8));
    }
});
