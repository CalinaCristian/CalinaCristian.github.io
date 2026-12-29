import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from '../vendor/three.module.min.js';
import { Ground, buildTerrain } from '../src/spots/ground.js';
import { planSpotRoads, buildSpotRoads, ROAD_Y } from '../src/spots/roads.js';
import { inPoly } from '../src/spots/kit.js';
import { gradeStreets, marketHill, marketRoadOptions, SURVEY } from '../src/spots/scenes/pike-place-streets.js';
import { TRENCH } from '../src/spots/scenes/pike-place-lower.js';
import { ignoredMesh } from './harness/tourist-invisible-walls-check.cjs';
import { loadSpot } from '../src/spots/index.js';
import { localAssets } from './spot-test-assets.mjs';

// The actual 2 m terrain triangles through Post Alley and the 1st Ave approaches.
// A canvas is unnecessary for probing the emitted geometry.
const data = JSON.parse(readFileSync(new URL('../data/spots/pike-place.json', import.meta.url)));
const g = new Ground(data.terrain), box = { x0: -290, z0: -240, x1: 80, z1: 146 };
gradeStreets(g);
buildTerrain(g, { render: () => [{}, {}] }, { inner: box, outer: box });

test('the invisible wall audit sees the SkyBridge pier without counting sky or UI', () => {
    for (const name of ['sky', 'sky-dome', 'skyline', 'bubble', 'waypoint-route', 'tour-route'])
        assert.ok(ignoredMesh.test(name), name);
    for (const name of ['skybridge', 'SkyBridge:concrete', 'skybridge:metal'])
        assert.equal(ignoredMesh.test(name), false, name);
});

test('the first blocking retaining edge at Post Alley has a visible handrail above it', async t => {
    localAssets(t);
    const spot = await loadSpot('pike-place', null, { data: structuredClone(data) });
    try {
        const wall = spot.colliders.find(c => c.wall && Math.hypot(c.x+24.94,c.z-26.98) < .02);
        assert.ok(wall);
        spot.scene.updateMatrixWorld(true);
        const rail = spot.scene.getObjectByName('lower-level:metal');
        const origin = new THREE.Vector3(wall.x-.14*.5248, wall.y1a+.5, wall.z-.14*.8512);
        const hits = new THREE.Raycaster(origin, new THREE.Vector3(0,-1,0), 0, 1.3).intersectObject(rail);
        assert.ok(hits.length);
    } finally {
        spot.dispose();
    }
});

test('Pine and Stewart end at the edge of the brick market paving', () => {
    const market = w => w.id === 'w13526138' || w.id === 'w1382688147';
    const ways = data.ways.filter(w => market(w) || marketHill(w));
    const plan = planSpotRoads({ ways }, { US: true, detail: box, far: box,
        width: w => market(w) ? 9.2 : null, continuousPaving: market });
    for (const id of ['w8111083', 'w1027523813']) {
        const pts = ways.find(w => w.id === id).pts;
        const [a, b] = id === 'w8111083' ? pts : [pts.at(-1), pts.at(-2)];
        const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
        const at = d => plan.pieceAt(a[0] + dx * d / len, a[1] + dz * d / len).r.w;
        for (let d = -4; d <= 4; d += .25) assert.equal(at(d).surface, 'brick');
        assert.equal(at(5).id, id, 'the hill retains its mapped paving');
    }
});

test('surveyed Pike hills flow through the alley without a plateau or a short steep ramp', () => {
    for (const name of ['pine', 'stewart', 'virginia']) {
        const line = SURVEY[name], [ax, az] = line[0], [bx, bz] = line.at(name === 'virginia' ? -3 : -1);
        const L = Math.hypot(bx - ax, bz - az);
        let prev = g.drawnHeightAt(ax, az);
        for (let d = 1; d <= L; d++) {
            const y = g.drawnHeightAt(ax + (bx - ax) * d / L, az + (bz - az) * d / L);
            assert.ok(Math.abs(y - prev) < .26, name + ' grade at ' + d + ' m');
            prev = y;
        }
        for (const [x, z, h] of line.slice(2, -5)) assert.ok(Math.abs(g.heightAt(x, z) - h) < .03, name + ' keeps survey anchors');
    }
});

test('First and Pike share one flush brick fork without changing lanes or the concrete under the canopy', () => {
    const options = { US: true, detail: box, far: box, ...marketRoadOptions() };
    const plain = planSpotRoads(data, { ...options, apron: undefined });
    const plan = planSpotRoads(data, options);
    assert.deepEqual(plan.roads, plain.roads);
    assert.deepEqual(plan.marks, plain.marks);
    assert.equal(plain.lift(-19, 21), 0, 'no infill by default');
    const brick = plan.pieceAt(-25.4, 17.8).r.surf;
    for (const [x, z] of [[-19, 21], [-21.3, 22.8], [-20, 24], [-17, 24.5], [-19.4, 26.3], [-9.9, 13.9]]) {
        assert.equal(plan.lift(x, z), ROAD_Y);
        assert.deepEqual(plan.pieceAt(x, z).r.surf, brick);
    }
    assert.equal(plan.pieceAt(-24, 24.5), null, 'concrete at the canopy stays exposed');
    const pieces = plan.pieces.C.filter(p => p.bb[0] < -15 && p.bb[2] > -21 && p.bb[1] < 25 && p.bb[3] > 19);
    for (let x = -20.93; x < -15; x += .19) for (let z = 19.07; z < 25; z += .21) {
        assert.ok(pieces.filter(p => inPoly(x, z, p.poly)).length <= 1, 'overlapping pavement at ' + x + ', ' + z);
    }
});

test('the cobbled descent into Post Alley has no second road spanning its exact floor', () => {
    const plan = planSpotRoads(data, { US: true, detail: box, far: box, ...marketRoadOptions() });
    const [a, b] = data.ways.find(w => w.id === 'w52563652').pts;
    for (let i = 1; i <= 28; i++) {
        const x = a[0] + (b[0] - a[0]) * i / 28, z = a[1] + (b[1] - a[1]) * i / 28;
        assert.ok(inPoly(x, z, TRENCH), 'the custom floor covers the mapped road');
        assert.equal(plan.pieceAt(x, z), null, 'upper street mesh must stop at the ramp');
    }
});

test('Pine, Stewart, Virginia and the Pike fork follow the same terrain triangles as the walking floor', () => {
    const ways = data.ways.filter(marketHill);
    assert.ok(['w62412695', 'w8111083', 'w206880348'].every(id => ways.some(w => w.id === id)));
    const options = marketRoadOptions();
    const plan = planSpotRoads({ ways }, { US: true, detail: box, far: box, ...options });
    const roads = buildSpotRoads(plan, { ...options.look, heightAt: (x, z) => g.drawnHeightAt(x, z), noise: new THREE.Texture() });
    assert.equal(roads.surfaces.length, 1);
    const geo = roads.surfaces[0].geometry, p = geo.attributes.position.array, idx = geo.index.array;
    const coverage = new Map();
    for (let i = 0; i < idx.length; i += 3) {
        const a = 3 * idx[i], b = 3 * idx[i + 1], c = 3 * idx[i + 2];
        const area = ((p[b + 2] - p[a + 2]) * (p[c] - p[a]) - (p[c + 2] - p[a + 2]) * (p[b] - p[a])) / 2;
        if (area < 1e-4) continue;
        for (const d of [a, b, c]) {
            const at = k => (p[a + k] + p[b + k] + p[c + k] + p[d + k]) / 4;
            const x = at(0), y = at(1), z = at(2), part = plan.pieceAt(x, z);
            if (part?.cls !== 'C') continue;
            const id = part.r.w.id;
            coverage.set(id, (coverage.get(id) || 0) + area / 3);
            assert.ok(Math.abs(y - g.drawnHeightAt(x, z) - ROAD_Y) < .001, id + ' pavement mismatch at ' + x + ', ' + z);
        }
    }
    for (const id of ['w62412695', 'w8111083', 'w206880348']) assert.ok(coverage.get(id) > 250, id + ' missing roadway');
    for (const id of ['w1027523805', 'w1027523806', 'w1027523808', 'w8071901']) assert.ok(coverage.get(id) > 20, id + ' missing brick');
    roads.dispose();
});
