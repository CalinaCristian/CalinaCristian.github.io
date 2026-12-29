import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {disposeTree} from '../src/spots/kit.js';
import {prepareMosilorEnclosure} from '../src/spots/scenes/mosilor-enclosure.js';

test('Calea Moșilor enclosure keeps the current OSM ring, defers to remaps and stays below the empty frame',()=>{
    const {buildings,ways}=JSON.parse(readFileSync(new URL('../data/spots/buc-old-town.json',import.meta.url)));
    const b=buildings.find(v=>v.id==='w1078908519');
    const ctx={ground:{heightAt:()=>1},skipBuildings:new Set(),exclude:[],data:{id:'buc-old-town',ways},
        painter:{poly(p){this.apron=p;}},
        poly(p,o){this.volume={p,...o};},add(g){this.mesh=g;}};
    for(const change of [{h:7},{minH:0},{lv:2},{shop:'bakery'},{roof:'flat'},{poly:b.poly.slice().reverse()}]){
        ctx.data.buildings=[{...b,...change}];
        assert.equal(prepareMosilorEnclosure(ctx),undefined);
    }
    assert.equal(ctx.skipBuildings.size,0);
    ctx.data.buildings=[b];
    prepareMosilorEnclosure(ctx)();
    assert.deepEqual(ctx.exclude,[b.poly]);
    assert.equal(ctx.volume.source,b.id);
    assert.deepEqual(ctx.volume.p,b.poly);
    assert.equal(ctx.volume.y1,5);
    assert.deepEqual(ctx.painter.apron.slice(0,3),b.poly.slice(0,3));
    assert.equal(ctx.mesh.children.length,1);
    disposeTree(ctx.mesh);
});
