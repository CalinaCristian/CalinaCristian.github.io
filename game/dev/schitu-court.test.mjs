import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Vector3 } from '../vendor/three.module.min.js';
import { spotHeightData } from '../src/spots/wall-review.js';
import { prepareSchituCourt } from '../src/spots/scenes/schitu-court.js';
import { Painter } from '../src/spots/ground.js';
import { inPoly } from '../src/spots/kit.js';

const id='w170814771', removed='w699948450';
const json = JSON.parse(readFileSync(new URL('../data/spots/cismigiu.json',import.meta.url)));
const rows = json.buildings.filter(b=>b.id===id || b.id===removed);

function context(buildings=rows) {
    return {
        data:spotHeightData({id:json.id,buildings}), extras:{}, exclude:[], skipBuildings:new Set(),
        painter:new Painter(), ground:{heightAt:()=>2}, solids:[],
        poly(poly,o) { this.solids.push({...o,poly}); },
        add(g) { this.g=g; g.updateMatrixWorld(true); },
    };
}

test('Schitu 13 courtyard gives a clear view from the gate to the six-storey rear block',()=>{
    const ctx=context();
    prepareSchituCourt(ctx)();
    assert.deepEqual(ctx.extras.mapBuildings.map(b=>b.id),[id]);
    assert.deepEqual(ctx.retiredSourceIds,new Set([removed]));
    assert.deepEqual(ctx.skipBuildings,new Set([id]));
    const house = ctx.solids.find(s=>s.source===id);
    assert.deepEqual(house.poly,rows.find(b=>b.id===id).poly);
    assert.equal(house.y1,21.1);
    const fence = ctx.solids.filter(s=>s.kind==='fence');
    assert.equal(fence.length,2);
    const centre = s=>s.poly.reduce((v,p)=>v.add(new Vector3(p[0],11,p[1])),new Vector3()).multiplyScalar(1/s.poly.length);
    const gate = centre(fence[0]).lerp(centre(fence[1]),.5);
    const front = new Vector3(-196.05,11,164.9);
    for(let t=0;t<.88;t+=.01) {
        const {x,z}=gate.clone().lerp(front,t);
        assert.ok(!ctx.solids.some(s=>inPoly(x,z,s.poly)));
    }
    const hits = new Raycaster(gate,front.sub(gate).normalize()).intersectObject(ctx.g);
    assert.ok(hits[0].distance>18 && hits[0].distance<20);
    assert.equal(ctx.g.children.length,2);
    for(const m of ctx.g.children) assert.ok(m.geometry.attributes.position.array.every(Number.isFinite));
    assert.ok(ctx.painter.ops.some(o=>o.poly===rows.find(b=>b.id===removed).poly && o.mask==='slab'));
});

test('A remapped lot or new survey tags leave the original building pipeline in control',()=>{
    for (const change of [{poly:[[0,0],[1,0],[1,1]]},{h:8},{lv:3},{shop:'bakery'},{mat:'wood'},{part:true}]) {
        for (const row of rows) {
            const ctx=context(rows.map(b=>b===row?{...b,...change}:b));
            assert.equal(prepareSchituCourt(ctx),undefined);
            assert.equal(ctx.skipBuildings.size,0);
            assert.equal(ctx.retiredSourceIds,undefined);
            assert.equal(ctx.extras.mapBuildings,undefined);
        }
    }
});
