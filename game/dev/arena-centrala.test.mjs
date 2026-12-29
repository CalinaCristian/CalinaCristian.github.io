import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { prepareArena } from '../src/spots/scenes/arena-centrala.js';
import { countTris, disposeTree } from '../src/spots/kit.js';

const raw = JSON.parse(readFileSync(new URL('../data/spots/buc-parliament.json',import.meta.url)));
const arena = raw.buildings.find(b=>b.id==='r3361439'), court = raw.areas.find(a=>a.id==='w250099281');
function context(b=arena,a=court) {
    return {data:{buildings:[b],areas:[a]},ground:{heightAt:()=>4},exclude:[],skipBuildings:new Set(),
        poly(){},add(){}};
}

test('Arena Centrală retains nested OSM rings and emits valid, batched tiers including the four bend fans',()=>{
    const input = structuredClone([arena,court]), ctx = context();
    const group = prepareArena(ctx)();
    assert.deepEqual(input,[arena,court]);
    assert.deepEqual([...ctx.skipBuildings],[arena.id]);
    assert.ok(countTris(group)<20000);
    for (const {geometry:g} of group.children) {
        const {position:p,normal:n} = g.attributes;
        for (let i=0;i<n.count;i++) assert.ok(Math.hypot(n.getX(i),n.getY(i),n.getZ(i))>.99);
        const I=g.index.array;
        for (let i=0;i<I.length;i+=3) {
            const [a,b,c]=[I[i],I[i+1],I[i+2]];
            const u=p.getX(b)-p.getX(a),v=p.getY(b)-p.getY(a),w=p.getZ(b)-p.getZ(a);
            const x=p.getX(c)-p.getX(a),y=p.getY(c)-p.getY(a),z=p.getZ(c)-p.getZ(a);
            assert.ok(Math.hypot(v*z-w*y,w*x-u*z,u*y-v*x)>1e-9);
        }
    }
    disposeTree(group);
});

test('a remapped stand, replaced court or explicit source height uses the standard building pass',()=>{
    for(const ctx of [context({...arena,poly:[...arena.poly].reverse()}),context({...arena,h:13}),
        context({...arena,holes:[]}),context(arena,{...court,surface:'asphalt'}),
        context(arena,{...court,poly:[...court.poly].reverse()})]){
        assert.equal(prepareArena(ctx),undefined);
        assert.equal(ctx.exclude.length,0);
        assert.equal(ctx.skipBuildings.size,0);
    }
});
