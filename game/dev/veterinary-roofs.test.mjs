import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inPoly } from '../src/spots/kit.js';
import { sourceRecord, sourceBuildingPlan } from '../src/spots/source-buildings.js';
import { veterinaryRoofData, instituteDormers } from '../src/spots/scenes/veterinary-roofs.js';

const data=JSON.parse(readFileSync(new URL('../data/spots/buc-parliament.json',import.meta.url)));
const ground={heightAt:()=>5};
const roofs=veterinaryRoofData(data,new Set());
const ids=['w170810039','w915944640'];

test('campus hip roofs preserve the two source outlines, levels and total heights',()=>{
    const changed=roofs.buildings.filter((b,i)=>data.buildings[i]!==b);
    assert.deepEqual(changed.map(b=>b.id).sort(),ids);
    const records=changed.map((b,i)=>sourceRecord(b,i,ground));
    const {volumes}=sourceBuildingPlan(records);
    for (const v of volumes) {
        const b=data.buildings.find(b=>b.id===v.source.id);
        const original=sourceRecord(b,0,ground);
        assert.equal(v.ring,b.poly);
        assert.equal(v.source.lv,b.lv);
        assert.equal(v.roofTop,original.datum+original.height);
        assert.equal(v.owner.profile.shape,'hipped');
        assert.ok(v.h<v.roofTop);
        assert.ok(v.visibleRoof.faces.length>0);
        for(const face of v.visibleRoof.faces) for(const [,y] of face)
            assert.ok(y>=v.h-.001 && y<=v.roofTop+.001);
        assert.equal(b.estimatedRoof,undefined);
        assert.equal(b.rc,undefined);
        for(const fix of [{rc:'#fff000'},{h:12},{roof:'flat'},{roofTags:{'roof:shape':'flat'}},
            {part:true},{lv:5},{poly:b.poly.slice().reverse()}]){
            const row={...b,...fix};
            assert.equal(veterinaryRoofData({id:data.id,buildings:[row]},new Set()).buildings[0],row);
        }
    }
    assert.ok(veterinaryRoofData(data,new Set(ids)).buildings.every((b,i)=>b===data.buildings[i]));
});

test('all dormer outlines stay inside the institute and their caps clear the shared roof',()=>{
    const b=roofs.buildings.find(b=>b.id===ids[0]), r=sourceRecord(b,0,ground);
    const {volumes:[v]}=sourceBuildingPlan([r]);
    let caps=0;
    const batch={quad(a,b,c,d,tone){
        const cap=tone==='#d4d3ce';
        if (cap) caps++;
        for(const [x,y,z] of [a,b,c,d]){
            assert.ok(inPoly(x,z,r.ring));
            assert.ok(y>=v.h && y<v.roofTop);
            if (cap) assert.ok(y>r.datum+v.mesh.heightAt(x,z));
        }
    }};
    instituteDormers(batch,ground,data,roofs);
    assert.equal(caps,14);
    instituteDormers(batch,ground,data,data);
    assert.equal(caps,14);
});
