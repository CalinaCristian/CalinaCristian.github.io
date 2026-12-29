import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from '../vendor/three.module.min.js';
import { Ground } from '../src/spots/ground.js';
import { mopopSkin, MOPOP_LOBES } from '../src/spots/scenes/seattle-center-mopop.js';
import { localAssets } from './spot-test-assets.mjs';

test('MoPOP plaza glazing faces the approach and the canopy clears the doors', t => {
    localAssets(t);
    const data = JSON.parse(readFileSync(new URL('../data/spots/seattle-center.json', import.meta.url)));
    const ground = new Ground(data.terrain), scene = new THREE.Scene(), sources = [];
    const before = structuredClone(data.buildings.filter(b => MOPOP_LOBES.includes(b.id)));
    const result = mopopSkin({ data, ground, add: obj => scene.add(obj), poly: (_, c) => sources.push(c.source) });
    assert.deepEqual(before, data.buildings.filter(b => MOPOP_LOBES.includes(b.id)));
    assert.deepEqual(sources, MOPOP_LOBES);
    assert.equal(result.lobes.length, 7);
    scene.updateMatrixWorld(true);
    const drum = scene.getObjectByName('mopop-lobe:w1534908988');
    const wing = scene.getObjectByName('mopop-lobe:w1534908989');
    const base = scene.getObjectByName('mopop-plaza:concrete');
    const glass = scene.getObjectByName('mopop-plaza:glass');
    const frame = scene.getObjectByName('mopop-plaza:metal');
    assert.notEqual(drum.material.map, wing.material.map);
    const sky = before.find(b => b.id === 'w1534908988');
    drum.geometry.computeBoundingBox();
    const bounds = drum.geometry.boundingBox;
    assert.ok(Math.abs(bounds.max.y - bounds.min.y - sky.h) < .001);
    const colours = drum.geometry.attributes.color;
    let pink = false, copper = false;
    for (let i = 0; i < colours.count; i++) {
        const r = colours.getX(i), g = colours.getY(i), b = colours.getZ(i);
        pink ||= r > .55 && b > .24 && g < .08;
        copper ||= r > .7 && g > .19 && b < .18;
    }
    assert.ok(pink && copper);
    // The panorama at the west entrance has a direct view of the doors.
    const eye = new THREE.Vector3(42.54, ground.walkTop(42.54, -118.92) + 1.7, -118.92);
    const ray = new THREE.Raycaster(eye, new THREE.Vector3(7.65,0,-2.53).normalize());
    const hits = ray.intersectObjects([glass, wing, drum]);
    assert.equal(hits[0].object, glass);
    assert.equal(hits[1].object, wing);
    assert.ok(hits[1].distance - hits[0].distance < .1);
    const under = ray.ray.at(hits[0].distance - 1.2, new THREE.Vector3());
    ray.set(under, new THREE.Vector3(0,1,0));
    const [canopy] = ray.intersectObject(wing);
    assert.ok(canopy && canopy.distance > 3 && canopy.distance < 7);
    // A ray at shin height must hit the concrete before the coloured wall.
    ray.set(new THREE.Vector3(44, ground.heightAt(49.5, -108) + .45, -108), new THREE.Vector3(1,0,0));
    assert.equal(ray.intersectObjects([base,drum])[0].object, base);
    const triangles = [glass,base,frame].reduce((sum, part) => sum + part.geometry.index.count/3, 0);
    assert.ok(triangles < 1600, String(triangles));
});
