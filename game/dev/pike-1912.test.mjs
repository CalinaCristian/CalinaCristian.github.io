import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from '../vendor/three.module.min.js';
import { localAssets } from './spot-test-assets.mjs';
import { loadSpot } from '../src/spots/index.js';
import { inPoly } from '../src/spots/kit.js';
import { coffeePlan, gradeCoffeeShop } from '../src/spots/scenes/pike-1912.js';

const data = JSON.parse(readFileSync(new URL('../data/spots/pike-place.json', import.meta.url)));
const host = data.buildings.find(b => b.id === 'w367894553');
const p = coffeePlan(data);
const at = (u, out) => [p.x + p.fz*u + p.fx*out, p.z - p.fx*u + p.fz*out];

test('1912 projects the OSM café point onto its own shop edge and rejects a different footprint', () => {
    assert.ok(Math.abs(p.u - 4.412) < .001);
    assert.ok(Math.abs(p.x + 206.227) < .001 && Math.abs(p.z + 112.497) < .001);
    assert.equal(coffeePlan({...data, id:'other'}),null);
    assert.equal(coffeePlan({...data, pois:data.pois.filter(q=>q.id !== 'n2397461017')}),null);
    for (const patch of [{k:'office'},{poly:[...host.poly].reverse()},{poly:host.poly.slice(1)}])
        assert.equal(coffeePlan({...data,buildings:[{...host,...patch}]}),null);
    for (const u of [-3.18,0,3.18]) for (const z of [-.1,-4,-9.6])
        assert.ok(inPoly(...at(u,z),host.poly));
});

test('the interior terrain cut never alters the sidewalk, neighbours or exposed alley', () => {
    let grade;
    gradeCoffeeShop({data,ground:{heightAt:()=>-4.3,mod:fn=>{grade=fn;}}});
    assert.equal(typeof grade,'function');
    assert.ok(grade(...at(0,-7),0) < -4.3);
    for(const [u,d] of [[0,.1],[0,2],[0,-13],[-6,-4],[6,-4],[-10,-4]])
        assert.equal(grade(...at(u,d),0),0);
});

test('the live Pike Place scene keeps one deep store, one registration point, and the existing queue',async t => {
    localAssets(t);
    const visit = await loadSpot('pike-place',null,{data});
    try {
        const {scene, extras, colliders, ground} = visit.ctx;
        const {floor, triangles} = extras.pike1912;
        assert.ok(extras.buildings.geometryCache===data.buildingGeometry,'reused existing cache');
        assert.equal(scene.getObjectsByProperty('name','original-starbucks').length,1);
        const shop=scene.getObjectByName('original-starbucks');
        assert.equal(shop.children.length,4);
        assert.ok(triangles < 10000);
        for (const part of shop.children) {
            const xyz=part.geometry.attributes.position.array;
            assert.ok(xyz.every(Number.isFinite));
        }
        // One continuous room instead of separate window displays with their
        // own opaque backs. The camera ray through the middle reaches the rear.
        shop.updateWorldMatrix(true,true);
        const eye = new THREE.Vector3(0,1.59,1).applyMatrix4(shop.matrixWorld);
        const dir = new THREE.Vector3(0,0,-1).transformDirection(shop.matrixWorld);
        const rc = new THREE.Raycaster(eye,dir);
        const [hit] = rc.intersectObject(shop,true);
        assert.ok(hit?.distance>10 && hit.distance<11);
        for (const out of [-1,-3,-5,-7,-9]) for (const u of [-1.1,0,1.1])
            assert.ok(ground.heightAt(...at(u,out)) < floor + .014, 'floor above terrain');
        assert.ok(colliders.some(c => c.solid && c.poly?.length===host.poly.length &&
            host.poly.every(([x,z])=>c.poly.some(q=>q[0]===x && q[1]===z))));
        // Put the real frustum across the block. Neighbours should be
        // visible, but no generic furniture may be sent to this opening.
        const rooms = scene.getObjectByName('shop-interiors');
        const camera = new THREE.PerspectiveCamera(72,1.6,.03,100);
        const [cx,cz] = at(0,10);
        camera.position.set(cx,floor+1.7,cz);
        camera.lookAt(p.x,floor+1.7,p.z);
        camera.updateMatrixWorld();
        rooms.updateView(camera);
        const matrix = new THREE.Matrix4();
        let neighbours = 0;
        for (const part of rooms.children) for (let i=0;i<part.count;i++) {
            part.getMatrixAt(i,matrix);
            const distance = Math.hypot(matrix.elements[12]-p.x,matrix.elements[14]-p.z);
            assert.ok(distance>3.2, 'no generic display behind the merchandise');
            if (distance<10) neighbours++;
        }
        assert.ok(neighbours>0);
        const {door,slot} = extras.starbucksLine;
        const a=at(0,-.9), b=at(0,.9);
        assert.ok(Math.hypot(door.x-a[0],door.z-a[1]) < .001);
        assert.ok(Math.hypot(slot(0).x-b[0],slot(0).z-b[1]) < .001);
        for(let i=0;i<11;i++) assert.ok(!inPoly(slot(i).x,slot(i).z,host.poly));
        for (const name of ['Maíz','The Souk Mid East Grocery & Gifts']) {
            const signs=extras.shops.rows.filter(r=>r.name===name && r.host===host.id && r.placed);
            assert.equal(signs.length,1,name);
        }
    } finally { visit.dispose(); }
});
