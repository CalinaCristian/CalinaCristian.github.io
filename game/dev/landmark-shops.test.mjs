import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import { buildLandmark, LANDMARKS } from '../src/landmarks.js';
import { landmarkShopBays } from '../src/landmarks/shops.js';
import { readDistrictData } from '../../tools/osm/district-data.mjs';

function place(id, data) {
    const lm = LANDMARKS.find(l => l.id === id), r = lm.rotation, c = Math.cos(r), s = Math.sin(r);
    const { lat0, lon0, mPerLon, mPerLat, scale } = data.proj;
    const x = (lm.lon - lon0) * mPerLon * scale, z = (lat0 - lm.lat) * mPerLat * scale;
    const sourceBuildings = {};
    // Bellevue Square uses the district outline in preference to its bundled default.
    for (const source of lm.sourceIds) {
        const ring = data.buildingFootprints[data.buildingIds.indexOf(source)];
        if (ring) sourceBuildings[source] = [{ ring: ring.map(([a, b]) =>
            [((a - x) * c - (b - z) * s) / scale, ((a - x) * s + (b - z) * c) / scale]) }];
    }
    const { mesh } = buildLandmark(lm, { sourceBuildings });
    mesh.position.set(x, 0.12, z);
    mesh.scale.set(scale, 1, scale);
    return { id, mesh };
}

const districts = {
    'seattle-bellevue': ['lincoln', 'onelincoln', 'lincolnsouth', 'bellevuetowers', 'bellevuesq'],
    'bucharest-unirii': ['unirea', 'halatraian'],
    'bucharest-romana': ['aro', 'europehouse', 'thelandmark'],
    'bucharest-pipera': ['promenada'],
};
for (const [key, ids] of Object.entries(districts)) test(`${key} landmark displays fit the actual street glass after placement`, () => {
    const data = readDistrictData(new URL(`../data/${key}.bin.gz`, import.meta.url));
    const landmarks = ids.map(id => place(id, data)), bays = landmarkShopBays(landmarks, LANDMARKS, data);
    const ray = new THREE.Raycaster();
    let start = 0;
    for (const { id, mesh } of landmarks) {
        mesh.updateMatrixWorld(true);
        const count = mesh.userData.shopBays.length, displays = bays.slice(start, start + count);
        assert.ok(count > 0);
        for (const b of displays) {
            const normal = new THREE.Vector3(Math.sin(b.yaw), 0, Math.cos(b.yaw));
            const along = new THREE.Vector3(normal.z, 0, -normal.x);
            assert.ok(b.width <= b.height * 2.1 && b.y > 0 && b.y < 1);
            for (const u of [-0.49, 0, 0.49]) {
                const origin = new THREE.Vector3(b.x, b.y + b.height / 2, b.z);
                origin.addScaledVector(along, u * b.width).addScaledVector(normal, 0.8);
                ray.set(origin, normal.clone().negate());
                const hit = ray.intersectObject(mesh, true)[0];
                assert.ok(hit?.object.material.isMeshStandardMaterial && Math.abs(hit.distance - 0.8) < 0.002,
                    `${id} at ${b.x}, ${b.z} must meet a glass pane clear of the piers`);
                assert.ok(hit.face.normal.clone().transformDirection(hit.object.matrixWorld).dot(normal) > 0.999);
            }
        }
        if (id === 'unirea') for (const slot of [0, 1, 2, 6]) assert.ok(displays.some(b => b.slot === slot));
        if (id === 'promenada') assert.ok(displays.every(b => b.slot === 0));
        // w546500235 has three mapped tenants. The east end is Xtime
        // (general retail shelving), alongside Friddi and TED'S Coffee.
        if (id === 'thelandmark') assert.deepEqual(displays.map(b => b.slot), [0, 0, 0, 0, 9]);
        if (id === 'lincoln') assert.ok(displays.every(b => b.z - mesh.position.z > -29 || Math.cos(b.yaw) < -0.9),
            'the office lobby stays unobstructed');
        start += count;
    }
    assert.equal(bays.length, start);
});

test('a neighbouring building cannot supply a display even if its tenant is closer', () => {
    const mesh = new THREE.Group();
    mesh.userData.shopBays = [{ x: 0, y: 0.2, z: 0, yaw: 0, width: 3, height: 2.4 }];
    const data = { q: 1, strings: ['', 'bakery'], buildingIds: ['w2'], poiKinds: ['food'], pois: [[0, 0, 0, 0, 0, 1, 0]] };
    const bays = () => landmarkShopBays([{ id: 'a', mesh }], [{ id: 'a', sourceIds: ['w1'] }], data);
    assert.equal(bays()[0].slot, 9);
    data.buildingIds[0] = 'w1';
    assert.equal(bays()[0].slot, 1);
    data.pois[0][1] = 20;
    assert.equal(bays()[0].slot, 9);
});
