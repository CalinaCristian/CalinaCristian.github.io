import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Vector3 } from '../vendor/three.module.min.js';
import { spotHeightData } from '../src/spots/wall-review.js';
import { prepareCretulescu } from '../src/spots/scenes/cismigiu-cretulescu.js';

const data=JSON.parse(readFileSync(new URL('../data/spots/cismigiu.json',import.meta.url)));
const source=spotHeightData(data).buildings.find(b=>b.id==='w39313897');
function build(changes={},id='cismigiu'){
    const ctx={data:{id,buildings:[{...source,...changes}]},skipBuildings:new Set(),exclude:[],
        colliders:[],ground:{heightAt:()=>1},add(g){this.group=g;},painter:{poly(p){this.ring=p;}}};
    prepareCretulescu(ctx)?.();
    return ctx;
}

test('Crețulescu defers to new survey geometry, metadata and other scenes',()=>{
    for(const changes of [{lv:4},{h:19},{part:true},{hasParts:true},{minH:1},{c:'#efe'},
        {roof:'flat'},{poly:source.poly.slice().reverse()}]){
        const ctx=build(changes);
        assert.deepEqual([ctx.skipBuildings.size,ctx.exclude.length,ctx.group],[0,0,undefined]);
    }
    assert.equal(build({},'buc-old-town').group,undefined);
});

test('Crețulescu keeps the exact mapped ground ring and drops the glazed garden below the towers',()=>{
    const {group,colliders,painter,exclude}=build();
    assert.equal(group.userData.source,source.id);
    assert.equal(group.children.length,1);
    assert.deepEqual(exclude,[source.poly]);
    assert.equal(painter.ring,source.poly);
    assert.equal(colliders.length,1);
    assert.equal(colliders[0].source,source.id);
    const geo=group.children[0].geometry;
    assert.ok(geo.index.count/3<26000);
    assert.ok(geo.attributes.position.array.every(Number.isFinite));
    const top=(x,z)=>new Raycaster(new Vector3(x,35,z),new Vector3(0,-1,0)).intersectObject(group)[0].point.y-1;
    assert.ok(Math.abs(top(-183,-284)-6.44)<.01);
    assert.ok(top(-199,-273)>19);
    assert.ok(top(-201,-290)>19);
    assert.ok(top(-209,-282)>14);
});
