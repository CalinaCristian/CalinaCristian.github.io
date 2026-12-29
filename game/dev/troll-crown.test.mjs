import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import { meshSDF, sdfHeightmap } from '../src/spots/sdf.js';
import { trollSDF, TROLL, TROLL_BODY_GRID, TROLL_WALK_GRID } from '../src/spots/scenes/troll-rig.js';
import { overBrow } from '../src/spots/scenes/troll-activities.js';

test('the rendered Troll crown has no open edges and supports the climbing surface', () => {
    const t = trollSDF(), geo = meshSDF(t.body, TROLL_BODY_GRID), index = geo.index.array;
    const pos = geo.attributes.position, edges = new Map();
    for (let i = 0; i < index.length; i += 3) for (let j = 0; j < 3; j++) {
        const a = index[i + j], b = index[i + (j + 1) % 3];
        if (pos.getY(a) < 5.45 || pos.getY(b) < 5.45) continue;
        const key = Math.min(a, b) * pos.count + Math.max(a, b);
        edges.set(key, (edges.get(key) || 0) + 1);
    }
    assert.ok(edges.size > 500);
    for (const n of edges.values()) assert.equal(n, 2, 'a crown edge belongs to exactly two faces');

    const model = new THREE.Mesh(geo), floor = sdfHeightmap(t.rest, TROLL_WALK_GRID);
    const ray = new THREE.Raycaster(new THREE.Vector3(), new THREE.Vector3(0, -1, 0));
    for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) {
        const x = TROLL.hairCenter[0] + i * .1, z = TROLL.hairCenter[2] + j * .1;
        ray.ray.origin.set(x, 7, z);
        const hit = ray.intersectObject(model, false)[0];
        assert.ok(hit && Math.abs(hit.point.y - floor.at(x, z)) < .03, 'walkable crown within 3 cm of rendered skin');
    }
    geo.dispose(); model.material.dispose();
});

test('crown-to-eye, return and interrupted climbs keep the camera outside the forehead and under the bridge', () => {
    const t = trollSDF(), v = (x, y, z) => new THREE.Vector3(x, y, z);
    const center = v(...TROLL.hairCenter), pry = v(...TROLL.eye).add(v(.05, .17, .5));
    // Sampled camera endpoints at the final grip and on the return slide.
    const top = v(-.25, 6.32, -.24), slide = v(-.89, 6.25, -.3), eye = v();
    const interrupted = overBrow(v(), top, pry, center, .55);
    for (const [a, b] of [[top, pry], [pry, slide], [interrupted, slide]]) {
        for (let i = 0; i <= 100; i++) {
            overBrow(eye, a, b, center, i / 100);
            assert.ok(t.body(eye.x, eye.y, eye.z) > .35, 'clear of the .25 m near plane');
            const underside = 10.4 + .0206 * (16.5 + eye.z) - 1.15;
            assert.ok(2.8 + eye.y + .25 < underside, 'below the Aurora Bridge deck');
            if (i === 0 || i === 100) assert.ok(eye.distanceTo(i ? b : a) < 1e-8);
        }
    }
});
