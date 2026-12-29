import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Vector3 } from '../vendor/three.module.min.js';
import { inPoly } from '../src/spots/kit.js';
import { izvorGaragePlan, prepareIzvorGarage } from '../src/spots/scenes/izvor-garage.js';

const {buildings,ways} = JSON.parse(readFileSync(new URL('../data/spots/buc-parliament.json',import.meta.url)));
const building=buildings.find(b=>b.id==='w393036569');
function setup(change={}) {
    const data={id:'buc-parliament',buildings:[structuredClone({...building,...change})],
        ways:structuredClone(ways.filter(w=>['w393036915','w666737667'].includes(w.id)))};
    const calls={shells:[],groups:[],pads:[]};
    return {data,calls,skipBuildings:new Set(),exclude:[],
        ground:{heightAt:(x,z)=>4.4+Math.max(0,(z+154.3)/22)},
        add:group=>calls.groups.push(group),poly:(p,o)=>calls.shells.push([p,o]),
        painter:{poly:(...args)=>calls.pads.push(args)}};
}

test('Izvor keeps the surveyed outline and all four roof sections on one garage datum',()=>{
    const ctx=setup(), b=ctx.data.buildings[0];
    const finish=prepareIzvorGarage(ctx);
    assert.deepEqual([...ctx.skipBuildings],[b.id]);
    assert.equal(ctx.exclude[0],b.poly);
    assert.equal(prepareIzvorGarage(ctx),undefined);
    const cars=finish(),{shells,groups,pads}=ctx.calls;
    assert.equal(shells.length,1);
    assert.equal(groups.length,1);
    assert.equal(shells[0][0],b.poly);
    assert.ok(Math.abs(shells[0][1].y1-15.1)<.001);
    const group=groups[0];
    for (const {geometry} of group.children) {
        for (const attr of Object.values(geometry.attributes)) assert.ok(attr.array.every(Number.isFinite));
    }
    const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0));
    let samples=0;
    for (let x=-810.27;x<=-600;x+=2) for (let z=-195.44;z<=-44;z+=2) {
        if (!inPoly(x,z,b.poly)) continue;
        ray.ray.origin.set(x,30,z);
        const hit=ray.intersectObject(group)[0];
        assert.ok(hit && Math.abs(hit.point.y-15.1)<.001,'roof at '+x+','+z);
        samples++;
    }
    assert.ok(samples>800);
    assert.equal(cars.length,4);
    assert.equal(pads.length,1);
    for (const car of cars) {
        assert.ok(inPoly(car.x,car.z,pads[0][0]));
        assert.ok(!inPoly(car.x,car.z,b.poly));
    }
    assert.deepEqual(b,building);
});

test('Izvor defers to a different survey or explicit OSM dimensions and roof',()=>{
    const moved=structuredClone(building.poly);
    moved[2][0]+=.1;
    for (const edit of [{poly:moved},{lv:2},{h:8},{part:true},{minH:3},{hasParts:true},
        {roof:'flat'},{roofH:1},{estimatedRoof:{}},{c:'#fff'},{mat:'stone'},{k:'garage'},
        {holes:[[[0,0],[0,1],[1,1]]]}]) {
        const ctx=setup(edit);
        assert.equal(prepareIzvorGarage(ctx),undefined);
        assert.equal(ctx.skipBuildings.size+ctx.exclude.length,0);
    }
    const other=setup();
    other.data.id='buc-old-town';
    assert.equal(izvorGaragePlan(other),undefined);
    for (const road of setup().data.ways) {
        const ctx=setup();
        ctx.data.ways=ctx.data.ways.filter(w=>w.id!==road.id);
        assert.deepEqual(prepareIzvorGarage(ctx)(),[]);
        assert.equal(ctx.calls.pads.length,0);
    }
});
