import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Raycaster,Vector3} from '../vendor/three.module.min.js';
import {countTris,disposeTree,inPoly,polyArea} from '../src/spots/kit.js';
import {prepareBrezoianuPark} from '../src/spots/scenes/brezoianu-park.js';

const source=JSON.parse(readFileSync(new URL('../data/spots/cismigiu.json',import.meta.url)));
const lot=source.buildings.find(b=>b.id==='w232501826');
const area=p=>Math.abs(polyArea(p));
function setup(edit={}){
    const parts=[];
    return {data:{id:source.id,buildings:[{...structuredClone(lot),...edit}]},
        skipBuildings:new Set(),exclude:[],parts,trees:[],ground:{heightAt:()=>.31},
        add(g){this.mesh=g;},poly(ring,o){parts.push({ring,...o});}};
}

test('Brezoianu 53B and 55 share one source and meet along an exact common edge',()=>{
    const ctx=setup();
    const finish=prepareBrezoianuPark(ctx);
    assert.deepEqual(ctx.skipBuildings,new Set([lot.id]));
    assert.deepEqual(ctx.exclude,[lot.poly]);
    assert.equal(ctx.parts.length,0);
    finish();
    assert.deepEqual(ctx.data.buildings,[lot]);
    const [low,tall,upper,top]=ctx.parts;
    assert.equal(ctx.parts.length,4);
    assert.ok(ctx.parts.every(c=>c.source===lot.id));
    assert.deepEqual(low.ring.slice(1,3),[tall.ring[0],tall.ring[3]]);
    assert.ok(Math.abs(area(low.ring)+area(tall.ring)-area(lot.poly))<1e-7);
    assert.equal(tall.y1,upper.y0);
    assert.equal(upper.y1,top.y0);
    assert.ok(area(top.ring)<area(upper.ring)&&area(upper.ring)<area(tall.ring));
    for(const [x,z,section] of [[82.32,-145.46,low],[90.44,-133.12,tall]]){
        assert.ok(inPoly(x,z,section.ring));
        assert.ok(!inPoly(x,z,section===tall?low.ring:tall.ring));
    }
    const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0));
    for(const [part,height] of [[low,10],[top,31]]){
        const [x,z]=part.ring.reduce(([a,b],[u,v])=>[a+u/4,b+v/4],[0,0]);
        ray.ray.origin.set(x,40,z);
        assert.equal(part.y1,.31+height);
        assert.ok(Math.abs(ray.intersectObject(ctx.mesh)[0].point.y-part.y1)<.0001);
    }
    assert.equal(ctx.trees.length,2);
    assert.ok(ctx.trees.every(t=>!inPoly(t.x,t.z,lot.poly)));
    assert.equal(ctx.mesh.children.length,1);
    assert.ok(countTris(ctx.mesh)<5500);
    disposeTree(ctx.mesh);
});

test('updated mapping takes precedence over dated profiles',()=>{
    for(const patch of [{poly:lot.poly.toReversed()},{part:true},{hasParts:true},{holes:[lot.poly]},{k:'office'},
        {lv:2},{h:21},{minLv:1},{minH:2},{mat:'brick'},{c:'red'},{estimatedHeight:7},{roof:'flat'},{roofH:1}]){
        const ctx=setup(patch);
        assert.equal(prepareBrezoianuPark(ctx),undefined);
        assert.equal(ctx.skipBuildings.size,0);
        assert.equal(ctx.exclude.length,0);
        assert.equal(ctx.parts.length,0);
    }
});
