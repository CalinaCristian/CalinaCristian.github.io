import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from '../vendor/three.module.min.js';
import { localAssets } from './spot-test-assets.mjs';
import { loadSpot } from '../src/spots/index.js';
import { inPoly } from '../src/spots/kit.js';
import { gardenPlan } from '../src/spots/scenes/pike-garden-center.js';
import { dairyPlan, gradeDairy, dairyFace } from '../src/spots/scenes/pike-beechers.js';

const data = JSON.parse(readFileSync(new URL('../data/spots/pike-place.json', import.meta.url)));
const plan = d => dairyPlan(d,gardenPlan(d));
const p = plan(data);
const at = (u,d) => [p.x+p.dx*u+p.dz*d,p.z+p.dz*u-p.dx*d];

test('only the 1600 tenant and the three registered shapes select the dairy', () => {
    assert.equal(p.pin.id,'n2397485856');
    assert.equal(plan({...data,id:'fremont-troll'}),undefined);
    const poly=p.lower.poly;
    assert.equal(dairyFace(p,p.lower,{A:poly[2],B:poly[1]}),'pike');
    assert.equal(dairyFace(p,p.lower,{A:poly[3],B:poly[2]}),'pine');
    assert.equal(dairyFace(p,p.lower,{A:poly[1],B:poly[0]}),undefined);
    for (const [src,patch] of [
        [p.canopy,{layer:0}], [p.lower,{h:5}], [p.upper,{lv:3}],
        ...[p.canopy,p.lower,p.upper].map(b=>[b,{poly:b.poly.map((v,i)=>i===2?[v[0]+.4,v[1]]:v)}])
    ]) {
        const buildings=data.buildings.map(b=>b===src?{...b,...patch}:b);
        assert.equal(plan({...data,buildings}),undefined);
    }
    for (const delta of [{x:-174},{shop:'books'},{name:'New business'},{level:1}]) {
        const pois=data.pois.map(q=>q===p.pin?{...q,...delta}:q);
        assert.equal(plan({...data,pois}),undefined);
    }
});

test('the floor recess is internal and leaves sloping streets and neighbouring parts untouched', () => {
    let grade;
    gradeDairy({heightAt:()=>-3.3,mod:f=>{grade=f;}},p);
    for (const u of [1,5,9.7,14.38]) for(const d of [.7,3,7.2])
        assert.ok(grade(...at(u,d),0)<-3.35);
    for (const u of [-2,0,7,16,18,20]) for (const d of [-1.9,-.1,1,3,10,13]) {
        const q=at(u,d);
        if (!inPoly(...q,p.lower.poly)) assert.equal(grade(...q,-1),-1);
    }
});

test('the live café and production room are behind two clear storefronts with one solid OSM host', async t => {
    localAssets(t);
    const visit = await loadSpot('pike-place',null,{data});
    try {
        const {scene,extras,colliders,ground} = visit.ctx;
        const {pin,floor,triangles}=extras.facades.beechers;
        assert.equal(pin,p.pin.id);
        assert.ok(extras.buildings.geometryCache===data.buildingGeometry);
        assert.equal(scene.getObjectsByProperty('name','beechers-creamery').length,1);
        const room=scene.getObjectByName('beechers-creamery');
        assert.ok(triangles<9500);
        assert.equal(room.children.length,3);
        for (const child of room.children) assert.ok(child.geometry.attributes.position.array.every(Number.isFinite));
        assert.equal(scene.getObjectByName('market-facades:dairy-glass').material.depthWrite,false);
        const signs=extras.shops.rows.filter(r=>r.host==='w231360587' && r.placed && r.name===p.pin.name);
        assert.equal(signs.length,1);
        assert.ok(signs[0].y>floor+4.4,'Pine sign above the second canopy');
        const solids=colliders.filter(c=>c.solid && c.poly?.length===p.lower.poly.length &&
            p.lower.poly.every(([x,z])=>c.poly.some(q=>q[0]===x && q[1]===z)));
        assert.equal(solids.length,1);
        assert.equal(colliders.filter(c=>c.prop && c.r<=.12 && c.h>3 && inPoly(c.x,c.z,p.canopy.poly)).length,0);
        for(const u of [2.6,6,9.76,12.5,14.38]) for (const d of [1.3,3.5,6.5])
            assert.ok(ground.heightAt(...at(u,d))<floor+.02);
        room.updateWorldMatrix(true,true);
        const hit = (x,h,d) => {
            const ray=new THREE.Raycaster(new THREE.Vector3(x,h,-d).applyMatrix4(room.matrixWorld),
                new THREE.Vector3(0,-1,0));
            return h-ray.intersectObject(room,true)[0].distance;
        };
        // Look down from below the agitator rails to the separate curds,
        // clear aisle and vat. Horizontal furniture must have real depth.
        assert.ok(hit(9.48,1.54,1.46)>1.22);
        assert.ok(hit(11.88,1.54,2.33)<.05);
        assert.ok(Math.abs(hit(14.08,1.54,3.9)-1.345)<.002);
        assert.ok(hit(1.98,1.37,1.92)>1);
    } finally { visit.dispose(); }
});
