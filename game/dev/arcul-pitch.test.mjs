import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spotHeightData, spotWallData } from '../src/spots/wall-review.js';
import { sourceBuildingProfile } from '../src/spots/source-buildings.js';

const scene = JSON.parse(readFileSync(new URL('../data/spots/arcul-de-triumf.json',import.meta.url)));
const original = Object.freeze(scene.buildings.find(b=>b.id==='w274527431'));
const single = b => ({id:scene.id,buildings:[b]});

test('practice field roof preserves mapped levels, total height, source and baked eaves',()=>{
    const shaped=spotHeightData(single(original));
    const b=shaped.buildings[0], painted=spotWallData(shaped).buildings[0];
    assert.equal(b.poly,original.poly);
    assert.equal(b.lv,3);
    assert.equal(b.estimatedHeight,undefined);
    assert.equal(painted.c,'#ead1a0');
    assert.equal(painted.rc,'#934741');
    assert.equal(original.rc,undefined);
    const {profile}=sourceBuildingProfile(b);
    assert.equal(profile.heightSource,'building:levels estimate');
    assert.equal(profile.shape,'hipped');
    assert.equal(profile.totalM,sourceBuildingProfile(original).profile.totalM);
    const v=scene.buildingGeometry.volumes.find(v=>v.source===b.id);
    assert.ok(Math.abs(v.h-v.datum-profile.eavesM)<.001);
    assert.ok(Math.abs(v.roofTop-v.datum-profile.totalM)<.001);
});

test('new source details or geometry disable the roof estimate, explicit paint wins',()=>{
    for(const patch of [{lv:4},{roof:'flat'},{roofH:0},{h:12},{part:true},{hasParts:true},{shop:'books'},
        {roofTags:{'roof:material':'concrete'}},{poly:original.poly.map(([x,z])=>[x,z+1])}]){
        const data=single({...original,...patch});
        assert.equal(spotHeightData(data),data);
        assert.equal(spotWallData(data).buildings[0].rc,undefined);
    }
    const tagged=single({...original,c:'#123456',rc:'#345678'});
    const b=spotWallData(spotHeightData(tagged)).buildings[0];
    assert.equal(b.rc,'#345678');
    assert.equal(b.c,'#123456');
});
