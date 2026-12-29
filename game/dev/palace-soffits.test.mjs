import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from '../vendor/three.module.min.js';
import { Builder } from '../src/landmarks/kit.js';
import { bCathedral } from '../src/landmarks/bucharest-civic.js';
import { GeoBatch, inPoly } from '../src/spots/kit.js';
import { palaceCrown } from '../src/spots/scenes/buc-parliament.js';

test('palace trim keeps the projecting faces and leaves the contact face to the wall', () => {
    const trim = new GeoBatch();
    const square = [[0,0],[10.4,0],[10.4,10.4],[0,10.4]];
    palaceCrown(new GeoBatch(), { key: 'test', S: { bay: 5.2, floor: 6.75 } }, square, 0, 27, trim);
    const group = trim.build('trim');
    assert.equal(group.children.length, 1);
    // Two bays on each side. Four storeys of trim, including closed corner cornices.
    assert.ok(group.children[0].geometry.index.count / 3 <= 2304);
    const ray = (from, dir) => new THREE.Raycaster(
        new THREE.Vector3(...from), new THREE.Vector3(...dir), 0, 1
    ).intersectObject(group)[0];
    // First pilaster projects 32 cm from the northern wall.
    assert.ok(Math.abs(ray([.42, 2, -1], [0, 0, 1]).point.z + .32) < 1e-5);
    assert.ok(ray([.1, 2, -.15], [1, 0, 0]));
    assert.ok(ray([.8, 2, -.15], [-1, 0, 0]));
    assert.ok(ray([.42, 0, -.15], [0, 1, 0]));
    assert.equal(ray([.42, 2, .3], [0, 0, -1]), undefined);
});

test('view underneath both four-window returns of the Palace crown stops at the projecting soffit', () => {
    const data = JSON.parse(readFileSync(new URL('../data/spots/buc-parliament.json', import.meta.url)));
    const upper = data.buildings.find(w => w.id === 'w232360843').poly;
    const tier = data.buildings.find(w => w.id === 'w283976783').poly;
    const batch = new GeoBatch();
    palaceCrown(batch, { key: 'test', S: { bay: 5.2, floor: 6.75 } }, upper, 70.5, 97.5);
    const group = batch.build('palace');
    const rc = new THREE.Raycaster();
    for (const [x, z, cx, cz] of [[-162, 26, -186, 36], [-156, -43, -180, -48]]) {
        const eye = new THREE.Vector3(x, 41, z);
        let n = 0;
        for (let i = -8; i <= 8; i++) for (let j = -2; j <= 2; j++) {
            const at = new THREE.Vector3(cx + j, 69.7, cz + i);
            if (!inPoly(at.x, at.z, upper) || inPoly(at.x, at.z, tier)) continue;
            rc.set(eye, at.clone().sub(eye).normalize());
            const hit = rc.intersectObject(group)[0];
            assert.ok(hit && hit.distance <= eye.distanceTo(at) + 1e-4);
            n++;
        }
        assert.ok(n > 60);
    }
});

test('the cathedral drum meets its mansard on both sides when viewed from just below the eaves', () => {
    const b = new Builder();
    bCathedral(b);
    const meshes = Object.values(b.bk).map(part => {
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(part.p, 3));
        return new THREE.Mesh(geo, new THREE.MeshBasicMaterial());
    });
    const rc = new THREE.Raycaster();
    for (const [z, edge] of [[-60, -15.7], [60, 21.9]]) {
        const eye = new THREE.Vector3(11, 62.45 - Math.abs(z - edge) * Math.tan(.105), z);
        for (let x = 3; x < 28; x += 3) for (let y = 61.2; y < 62.95; y += .13) {
            rc.set(eye, new THREE.Vector3(x, y, edge).sub(eye).normalize());
            assert.ok(rc.intersectObjects(meshes, false).length, `visible sky through drum at ${x},${y},${edge}`);
        }
    }
});
