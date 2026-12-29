import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import { projector } from '../src/cities.js';
import { buildLandmark, LANDMARKS } from '../src/landmarks.js';
import { buildLandmarkGrounds } from '../src/world-landmark-grounds.js';
import { readDistrictData } from '../../tools/osm/district-data.mjs';

function districtBackdrops() {
    const { bounds, proj } = readDistrictData(new URL('../data/seattle-seatac.bin.gz', import.meta.url));
    const [bx0, bz0, bx1, bz1] = bounds.map(x => x * .1);
    return buildLandmarkGrounds({
        LANDMARKS: LANDMARKS.filter(lm => lm.backdrop), buildLandmarkFn: buildLandmark,
        city: { proj: projector(proj) }, data: { proj }, bx0, bx1, bz0, bz1,
        group: new THREE.Group(), bRecs: [], landmarks: [],
    });
}

// Remove opposite edge pairs. The only open ring must be buried.
function exposedEdges(p) {
    const edges = new Map();
    const key = i => [p.getX(i), p.getY(i), p.getZ(i)].join(',');
    for (let i = 0; i < p.count; i += 3) {
        for (let j = 0; j < 3; j++) {
            const a = i + j, b = i + (j + 1) % 3;
            const u = key(a), v = key(b);
            if (!edges.delete(v + '/' + u)) edges.set(u + '/' + v, [a, b]);
        }
    }
    return Array.from(edges.values());
}

test('district mountain rims close below ground with source surfaces and shared weather materials intact', () => {
    const { lmGroup, collisionBoxes } = districtBackdrops();
    assert.equal(collisionBoxes.length, 0);
    for (const id of ['rainier', 'olympics']) {
        const group = lmGroup.getObjectByName('landmark:' + id);
        assert.equal(group.children.length, 1, 'one draw per mountain');
        const mesh = group.children[0], p = mesh.geometry.attributes.position;
        const original = buildLandmark(LANDMARKS.find(lm => lm.id === id)).mesh.children[0];
        for (const name of ['position', 'color', 'normal']) {
            const src = original.geometry.attributes[name].array;
            assert.deepEqual(mesh.geometry.attributes[name].array.subarray(0, src.length), src);
        }
        const rim = exposedEdges(p);
        assert.ok(rim.length > 0 && rim.every(([a, b]) => p.getY(a) < 0 && p.getY(b) < 0), id);
        assert.notEqual(mesh.material, original.material);
        assert.equal(original.material.fog, false);
        assert.equal(mesh.material.fog, true);
        assert.equal(mesh.material.userData.hazeHidden, true);
    }
});

test('the SeaTac Lot B elevated view sees terrain down to the horizon below Rainier', () => {
    const { lmGroup } = districtBackdrops();
    lmGroup.updateMatrixWorld(true);
    const mountain = lmGroup.getObjectByName('landmark:rainier');
    const eye = new THREE.Vector3(-777, 29, -88);
    for (const x of [-450, -225, 0, 225, 450]) {
        const ray = new THREE.Vector3(mountain.position.x + x, 0, mountain.position.z).sub(eye).normalize();
        const hits = new THREE.Raycaster(eye, ray, 0, 5000).intersectObject(mountain);
        assert.ok(hits.length, 'open sky below the foothills at offset ' + x);
    }
});
