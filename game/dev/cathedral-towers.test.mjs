import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import { LANDMARKS, buildLandmark } from '../src/landmarks.js';
import { cathedralTurrets } from '../src/landmarks/cathedral-towers.js';
import { placeLandmark } from '../src/spots/buc.js';

const json = name => JSON.parse(readFileSync(new URL('../research/' + name + '.json', import.meta.url)));
const facts = json('landmark-source-bucharest').landmarks.find(l => l.id === 'cathedral');
const observed = json('spot-survey-cathedral-towers');
const lm = LANDMARKS.find(l => l.id === 'cathedral');
const drive = buildLandmark(lm);
const anchor = { x: -653.1, z: 157.8 }, elev = 16, colliders = [];
const visit = placeLandmark({ ll: () => anchor, add() {}, collider: c => colliders.push(c) },
    'cathedral', { y: elev, colliderH: 140 });

function localHits(group, origin, direction) {
    group.updateMatrixWorld(true);
    const point = new THREE.Vector3(...origin).applyMatrix4(group.matrixWorld);
    const dir = new THREE.Vector3(...direction).transformDirection(group.matrixWorld);
    return new THREE.Raycaster(point, dir).intersectObject(group, true)
        .map(hit => group.worldToLocal(hit.point));
}

test('exactly the six mapped 72 m turret roofs sit under their own crosses', () => {
    assert.deepEqual(lm.sourceIds, facts.sourceIds);
    const mapped = facts.associatedParts.filter(r => r.tags.height === '72' && r.tags['roof:shape'] === 'dome');
    assert.deepEqual(cathedralTurrets.map(t => t[0]), mapped.map(r => r.id));
    for (const [id, x, z, radius] of cathedralTurrets) {
        const { ring, tags } = mapped.find(r => r.id === id);
        for (const [u, v] of ring) assert.ok(Math.abs(Math.hypot(u - x, v - z) - radius) < .14, id);
        assert.equal(+tags['roof:height'], 7);
        for (const model of [drive, visit]) {
            const hits = localHits(model.mesh, [x, 80, z], [0, -1, 0]);
            assert.ok(Math.abs(hits[0].y - 74.8) < .01, id + ' cross');
            assert.ok(hits.some(p => Math.abs(p.y - 65) < .01), id + ' drum');
            // A small offset misses the cross and still hits the upper dome.
            const dome = localHits(model.mesh, [x + .38, 80, z], [0, -1, 0]);
            assert.ok(dome[0].y > 71.6 && dome[0].y <= 72, id + ' roof');
        }
    }
    // The two heightless circles are lower caps, not two more tall towers.
    for (const [x, z] of [[14.16, 27.62], [13.78, -24.81]]) {
        const [p] = localHits(drive.mesh, [x, 80, z], [0, -1, 0]);
        assert.ok(p.y > 60 && p.y < 61);
    }
    const [apse] = localHits(drive.mesh, [42.2, 80, -.72], [0, -1, 0]);
    assert.ok(apse.y > 59.8 && apse.y <= 60);
});

test('four photographed finishes occur on their own upper walls, never the crosses', () => {
    const changes = Object.entries(observed);
    assert.equal(changes.length, 4);
    for (const [id, { colour }] of changes) {
        const ink = new THREE.Color(colour);
        const { ring } = facts.associatedParts.find(r => r.id === id);
        const bounds = new THREE.Box2().setFromPoints(ring.map(([x, z]) => new THREE.Vector2(x, z))).expandByScalar(1);
        let count = 0;
        for (const o of drive.mesh.children) {
            const { color: c, position: p } = o.geometry.attributes;
            for (let i = 0; i < c.count; i++) {
                if (Math.abs(c.getX(i) - ink.r) + Math.abs(c.getY(i) - ink.g) + Math.abs(c.getZ(i) - ink.b) > 1e-6) continue;
                assert.ok(bounds.containsPoint(new THREE.Vector2(p.getX(i), p.getZ(i))), id);
                assert.ok(p.getY(i) >= 9.59 && p.getY(i) <= 65, id);
                ++count;
            }
        }
        assert.ok(count > 12, id);
    }
});

test('driving and Visit share their meshes and supported porch collisions', () => {
    assert.equal(drive.mesh.children.length, 2);
    assert.equal(drive.triangles, visit.tris);
    assert.ok(drive.triangles < 32000);
    assert.equal(drive.collision.length, colliders.length);
    assert.equal(colliders.filter(c => c.hw === .4 && c.hd === .4 && c.y1 === elev + 7.7).length, 12);
    for (const [i, c] of colliders.entries()) {
        const ref = drive.collision[i];
        assert.ok(Math.abs(c.x - anchor.x - ref.x) < 1e-6 && Math.abs(c.z - anchor.z - ref.z) < 1e-6);
        assert.ok(Number.isFinite(c.y0 + c.y1) && c.y1 > c.y0);
    }
    for (const [i, o] of drive.mesh.children.entries()) {
        const actual = visit.mesh.children[i].geometry.attributes;
        for (const k of ['position', 'color', 'normal']) {
            assert.deepEqual(actual[k].array, o.geometry.attributes[k].array);
            assert.ok(actual[k].array.every(Number.isFinite));
        }
    }
    assert.ok(Math.abs(new THREE.Box3().setFromObject(drive.mesh).max.y - 127.05) < .01);
});

test('exposed lower drum is closed against sky on both sides of the longitudinal roof', () => {
    for (const model of [drive, visit]) {
        for (const [z, edge] of [[-60, -15.7], [60, 21.9]]) {
            for (const x of [4, 7, 11, 14, 18, 21, 25]) for (const y of [61.6, 62, 62.5, 62.79, 63]) {
                const [hit] = localHits(model.mesh, [x, y - 4.8, z], [0, 4.8, edge - z]);
                assert.ok(hit && Math.abs(hit.z - edge) < 20, 'open seam at ' + [x, y, edge]);
            }
        }
    }
});
