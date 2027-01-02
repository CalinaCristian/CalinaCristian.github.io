import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import { buildLandmark, LANDMARKS } from '../src/landmarks.js';
import { ARC_SOURCE_PARTS } from '../src/landmark-arcul-source.js';

const arch = buildLandmark(LANDMARKS.find(l => l.id === 'arcul'), { realScale: true });
// Probe the actual triangles in the authored frame. Source colliders have
// their own rotation applied so compare them by ID and vertical interval.
arch.mesh.rotation.y = 0;
arch.mesh.updateMatrixWorld(true);
function hit(origin, direction) {
    const ray = new THREE.Raycaster(new THREE.Vector3(...origin), new THREE.Vector3(...direction).normalize());
    return ray.intersectObject(arch.mesh, true)[0]?.distance ?? Infinity;
}

test('Arc through-walk crosses both piers without hitting a solid wall or a door', () => {
    for (const z of [-.9, 0, .9]) for (const y of [.36, 1.2, 1.78, 3.5, 4.75]) {
        for (const s of [-1, 1]) assert.equal(hit([16*s, y, z], [-s, 0, 0]), Infinity);
    }
    for (const x of [-8, 8]) {
        assert.ok(hit([x, 1, 0], [0, 1, 0]) <= 4.01);
        for (const d of [-1, 1]) assert.ok(hit([x, 2, 0], [0, 0, d]) < 1.3);
    }
    for (const part of ARC_SOURCE_PARTS) {
        const c = arch.collision.find(c => c.sourceId === part.id);
        assert.deepEqual([c.y0, c.y1], [part.minimum, part.height]);
    }
});

test('Arc vault retains a clear centre aisle and twelve recessed name panels', () => {
    for (const x of [-3.8, 0, 3.8]) assert.equal(hit([x, 2, -8], [0, 0, 1]), Infinity);
    for (let i = 0; i < 12; i++) {
        const a = Math.PI * (i + .5) / 12;
        const r = hit([0, 10.94, 0], [Math.cos(a), Math.sin(a), 0]);
        assert.ok(4.3 < r && r < 4.4, 'panel ' + i);
    }
    // Looking towards either exit must not reveal the sky between the
    // inside of the projecting moulding and the main arch barrel.
    for (const s of [-1, 1]) for (const x of [-2, 0, 2]) {
        const r = Math.sqrt(4.48 ** 2 - x ** 2);
        assert.ok(hit([x, 10.94, 0], [0, r, 3.72*s]) < 6);
    }
    const apex = 1 + hit([0, 1, 4], [0, 1, 0]);
    assert.ok(Math.abs(apex - 15.20) < .025);
    assert.equal(arch.mesh.children.length, 1);
    assert.ok(arch.triangles < 30000);
});
