import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Vector3 } from '../vendor/three.module.min.js';
import { spotHeightData } from '../src/spots/wall-review.js';
import { prepareCalvineum } from '../src/spots/scenes/cismigiu-calvineum.js';

const data = JSON.parse(readFileSync(new URL('../data/spots/cismigiu.json',import.meta.url)));
const chapel = spotHeightData(data).buildings.find(b=>b.id==='w465801006');

function setup(changes={},id='cismigiu') {
    const ctx = { data:{ id, buildings:[{...chapel,...changes}] }, skipBuildings:new Set(), exclude:[],
        ground:{heightAt:()=>2}, add(g){this.model=g;}, poly(p,meta){this.collider={p,...meta};} };
    const build = prepareCalvineum(ctx);
    if (build) build();
    return ctx;
}

test('Calvineum defers to source changes before claiming a building',()=>{
    for (const patch of [{k:'school'}, {h:7}, {lv:2}, {part:true}, {hasParts:true},
        {poly:chapel.poly.slice().reverse()}, {roof:'flat'}, {mat:'wood'}, {c:'#ffeeee'},
        {estimatedHeight:9}, {estimatedRoof:'flat'}, {reviewedFloors:3}, {backdrop:false}]) {
        const c=setup(patch);
        assert.deepEqual([c.model,c.exclude.length,c.skipBuildings.size],[undefined,0,0]);
    }
    assert.equal(setup({},'other').model,undefined);
});

test('Calvineum retains the six-metre source solid and faces the east approach',()=>{
    const {model,collider,exclude}=setup();
    assert.equal(collider.p,chapel.poly);
    assert.equal(collider.source,chapel.id);
    assert.equal(collider.y1,8);
    assert.deepEqual(exclude,[chapel.poly]);
    assert.equal(model.children.length,3);
    assert.ok(model.children.reduce((n,m)=>n+m.geometry.index.count/3,0)<1500);
    model.updateMatrixWorld();
    const hit=(where,dir)=>new Raycaster(new Vector3(...where),new Vector3(...dir).normalize()).intersectObject(model)[0];
    // Sample a column in both glass fields and the projecting course between them.
    const [x,z]=chapel.poly[2], [nx,nz]=chapel.poly[1], len=Math.hypot(nx-x,nz-z);
    const u=(nx-x)/len,v=(nz-z)/len,s=5.08+.22*3.5;
    const east=y=>hit([x+s*u-3*v,2+y,z+s*v+3*u],[v,0,-u]).object.name;
    assert.match(east(1.36),/:glass$/);
    assert.match(east(2.94),/:concrete$/);
    assert.match(east(3.52),/:glass$/);
    // Both planes must face upwards and meet the measured upper bound.
    const h=chapel.poly.map(([x,z])=>hit([x*.9+1.07,12,z*.9-51.355],[0,-1,0]).point.y);
    assert.ok(h[0]<h[1] && h[2]<h[3] && h[0]>h[2]);
    for(const i of [1,3]) assert.ok(Math.abs(h[i]-8)<.001);
});
