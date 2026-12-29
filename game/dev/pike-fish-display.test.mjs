import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import { salmonKit, createSalmon } from '../src/spots/fish-model.js';
import { GeoBatch } from '../src/spots/kit.js';
import { fishRow, fishDisplay } from '../src/spots/scenes/pike-fish-display.js';

test('salmon use outward body normals and separate skin bands, preserving the articulated toss', () => {
    const kit = salmonKit();
    for (const [i, g] of [kit.whole, kit.sockeye].entries()) {
        g.computeBoundingBox();
        assert.ok(Math.abs(g.boundingBox.max.z - g.boundingBox.min.z - kit.length) < 1e-6);
        const { normal, uv } = g.attributes;
        for (let j = 0; j < normal.count; j++) {
            assert.ok(Math.hypot(normal.getX(j), normal.getY(j), normal.getZ(j)) > 0.99);
            if (uv.getX(j)) assert.equal(Math.floor((1 - uv.getY(j)) * 4), i);
        }
        assert.ok(normal.getX(6 * 12 + 3) > 0.98);
        assert.ok(normal.getX(6 * 12 + 9) < -0.98);
    }
    const fish = createSalmon(kit);
    fish.flex(0.2);
    assert.equal(fish.group.children[1].children[1].rotation.y, 0.2);
    kit.dispose();
});

test('the customer-facing heads and tails rest above the same sloping ice, sharing one static batch', () => {
    const kit = salmonKit(), b = new GeoBatch();
    fishDisplay(b, [0, 1].map(i => ({ x: i * 3.6, y: 0, z: 0, yaw: 0 })), kit);
    const group = b.build('counter', { matOverrides: { fish: kit.material } });
    const display = group.children.filter(m => m.material === kit.material);
    assert.equal(display.length, 1);
    assert.ok(b.tris < 14000);
    const attr = display[0].geometry.attributes.position;
    const read = i => new THREE.Vector3().fromBufferAttribute(attr, i);
    const plane = new THREE.Plane().setFromCoplanarPoints(read(0), read(1), read(2));
    assert.ok(plane.normal.y > 0.96 && plane.normal.z > 0.2);
    for (const [i, fish] of fishRow(0).entries()) {
        const first = 4 + i * kit.whole.attributes.position.count;
        const nose = read(first), tail = read(first + 13 * 12);
        assert.ok(nose.z > tail.z + 0.55 && plane.distanceToPoint(nose) > 0.02 && plane.distanceToPoint(tail) > 0.02);
        assert.ok(plane.distanceToPoint(read(first + 6 * 12 + 9)) < 0.005, 'lower flank touches the bed');
        assert.ok(fish.scale * kit.length >= 0.79);
    }
    for (const f of fishRow(1)) assert.ok(f.scale * kit.length < 0.77);
    for (const m of group.children) m.geometry.dispose();
    kit.dispose();
});
