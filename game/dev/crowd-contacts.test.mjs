import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import { crowdContacts } from '../src/spots/crowd-contacts.js';
import { Crowd } from '../src/spots/people.js';

const camera = new THREE.PerspectiveCamera(72, 16 / 9, .25, 9000);
camera.position.set(0, 1.65, 4);

test('nearby people share a single terrain-following batch, hidden members are removed immediately', () => {
    const height = (x, z) => .03 * x + .05 * z;
    const ground = { heightAt: height, renderedHeightAt: height, groundAt: height, nearestDry: (x, z) => ({ x, z }) };
    const crowd = new Crowd({ city: 'bucharest', ground, seed: 7, groups: [{ x: 0, z: 0, r: 2, n: 4, act: 'talk' }] });
    const { mesh } = crowd.contacts;
    assert.equal(mesh.visible, false);
    crowd.update(.016, null, camera);
    assert.equal(crowd.group.children.filter(m => m.name === 'crowd:contacts').length, 1);
    assert.ok(mesh.visible && mesh.userData.skipNormalPrepass && mesh.userData.noFloor);
    assert.ok(mesh.material.transparent && mesh.material.depthTest && !mesh.material.depthWrite);
    assert.equal(mesh.geometry.drawRange.count, crowd.count * 24);
    const { position } = mesh.geometry.attributes;
    for (let i = 0; i < position.count; i++) {
        assert.ok(Math.abs(position.getY(i) - height(position.getX(i), position.getZ(i)) - .004) < 1e-5);
    }
    crowd.peds[0].hidden = true;
    crowd.update(.016, null, camera);
    assert.equal(mesh.geometry.drawRange.count, 3 * 24);
    for (const p of crowd.peds) p.hidden = true;
    crowd.update(.016, null, camera);
    assert.equal(mesh.visible, false);
    assert.equal(mesh.geometry.drawRange.count, 0);
    crowd.dispose();
});

test('walking changes support foot, contacts fade with distance and skip unsuitable surfaces or poses', () => {
    const ground = { renderedHeightAt: () => 0 };
    const contacts = crowdContacts(1, ground);
    const p = { x: 0, y: 0, z: 0, yaw: 0, look: { scale: 1 }, phase: 0 };
    const draw = overrides => {
        contacts.begin(camera);
        contacts.add({ ...p, ...overrides }, 1);
        contacts.end();
        return contacts.mesh.visible;
    };
    const { aContact, aFeet } = contacts.mesh.geometry.attributes;
    assert.ok(draw({}));
    const first = aFeet.getY(0);
    assert.ok(draw({ phase: Math.PI }));
    assert.equal(aFeet.getW(0), first);
    assert.notEqual(aFeet.getY(0), first);
    assert.ok(draw({ z: -16 }));
    assert.ok(aContact.getZ(0) > 0 && aContact.getZ(0) < 1);
    for (const q of [{ z: -24 }, { act: 'sit' }, { hidden: true }, { skate: {} }, { ride: { k: 1 } }, { y: 1 }]) assert.ok(!draw(q));
    ground.renderedHeightAt = x => x > .1 ? -.12 : 0;
    assert.ok(!draw({}), 'over a step');
    ground.renderedHeightAt = () => 0;
    ground.waterHeightAt = z => z > .1 ? 0 : null;
    assert.ok(!draw({}), 'at the edge of water');
});
