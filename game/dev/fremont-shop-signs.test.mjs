import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from '../vendor/three.module.min.js';
import { addFremontSigns } from '../src/spots/fremont-shop-signs.js';

const data = JSON.parse(readFileSync(new URL('../data/spots/fremont-troll.json', import.meta.url)));
const poly = data.buildings.find(b => b.id === 'w969320413').poly;
function opening(id, edge) {
    const [ax, az] = poly[edge], [bx, bz] = poly[(edge + 1) % poly.length];
    const length = Math.hypot(bx - ax, bz - az), nx = (az - bz) / length, nz = (bx - ax) / length;
    const p = data.pois.find(p => p.id === id);
    const gap = (ax - p.x) * nx + (az - p.z) * nz;
    return { id, x: p.x + nx * gap, z: p.z + nz * gap, nx, nz, base: -8, height: 4, width: 3 };
}
const bays = [opening('n8910816390', 29), opening('n10813094060', 27)];

test('Fremont signage requires both a matching tenant and its opening', () => {
    const different = { ...data, pois: data.pois.map(p => ({ ...p, name: 'New tenant' })) };
    assert.equal(addFremontSigns({ data: different }, bays), null);
    assert.equal(addFremontSigns({ data }, [{ ...bays[0], id: 'other' }]), null);
    assert.equal(addFremontSigns({ data }, []), null);
});

function lettering(t) {
    const previous = globalThis.document, labels = [];
    t.after(() => { if (previous) globalThis.document = previous; else delete globalThis.document; });
    const paint = { fillRect() {}, fillText(text) { labels.push(text); }, measureText: text => ({ width: text.length * 30 }) };
    globalThis.document = { createElement: () => ({ getContext: () => paint }) };
    return labels;
}

test('Portal trim leaves all the windows and lettering clear on the sloping frontage', t => {
    const labels = lettering(t), scene = new THREE.Scene();
    const top = -4.3132;
    // Two bays of five on the west wall and both bays on the east wall.
    const shops = bays.map((b, i) => {
        const [x, z] = poly[i ? 27 : 29], [x1, z1] = poly[i ? 28 : 0];
        const step = Math.hypot(x1 - x, z1 - z) / (i ? 2 : 5);
        const u = i ? step : 3 * step;
        const base = i ? -8.0547 : -8.9967;
        return { ...b, source: 'w969320413', x: x + u * b.nz, z: z - u * b.nx, width: 2 * step, base, height: top - base };
    });
    const ctx = { data, add: o => scene.add(o) };
    const lod = addFremontSigns(ctx, shops);
    scene.updateMatrixWorld();
    assert.deepEqual(labels, ['JUST BURGERS', 'Brownies & Bites', '743']);
    const [fascia, portal] = lod.children[0].children;
    assert.equal(lod.children[0].children.length, 2);
    assert.ok(portal.geometry.index.count / 3 < 1500);
    assert.equal(portal.material.map, fascia.material.map);
    assert.ok(new THREE.Box3().setFromObject(lod).max.y <= top + 14);
    for (const [i, b] of shops.entries()) {
        const step = b.width / 2;
        function ray(u, y) {
            const eye = new THREE.Vector3(b.x + b.nx * 3 + b.nz * u, y, b.z + b.nz * 3 - b.nx * u);
            return new THREE.Raycaster(eye, new THREE.Vector3(-b.nx, 0, -b.nz), 0, 3);
        }
        const hit = (u, y) => ray(u, y).intersectObject(portal).length > 0;
        for (const u of [-.9, -.5, -.1, .1, .5, .9]) {
            assert.equal(hit(u * step, b.base + b.height * .38), false);
        }
        for (const u of [-.5, 0, .5]) {
            const [front] = ray(u * step, b.base + b.height * .91).intersectObjects([portal, fascia]);
            assert.equal(front.object, fascia, 'the lettering sits in front of the dark header');
        }
        assert.equal(hit(0, top + .05), true);
        for (let j = i ? -1 : -3; j < (i ? 1 : 2); j++) {
            for (let k = 0; k < 4; k++) for (const u of [.19, .5, .81]) for (const v of [.26, .79]) {
                assert.equal(hit((j + u) * step, top + 3.5 * (k + v)), false);
            }
        }
    }
    const moved = addFremontSigns(ctx, [{ ...shops[0], x: shops[0].x + .3 }, shops[1]]);
    assert.equal(moved.children[0].children.length, 1, 'custom trim requires the original two wall spans');
});

test('743 N 35th has two solid signboards above the glass in one nearby draw', t => {
    const labels = lettering(t), scene = new THREE.Scene();
    const lod = addFremontSigns({ data, add: o => scene.add(o) }, [...bays, bays[0]]);
    scene.updateMatrixWorld();
    assert.deepEqual(labels, ['JUST BURGERS', 'Brownies & Bites']);
    const [near] = lod.children;
    assert.equal(near.children.length, 1);
    const [mesh] = near.children;
    assert.equal(mesh.geometry.index.count, 2 * 12 * 3);
    const { position, normal } = mesh.geometry.attributes;
    for (const [i, b] of bays.entries()) {
        const depths = [];
        for (let k = i * 24; k < i * 24 + 24; k++) {
            const p = new THREE.Vector3().fromBufferAttribute(position, k).applyMatrix4(mesh.matrixWorld);
            const dx = p.x - b.x, dz = p.z - b.z;
            assert.ok(Math.abs(dx * b.nz - dz * b.nx) <= b.width / 2);
            assert.ok(p.y >= b.base + .84 * b.height - 1e-5 && p.y <= b.base + .98 * b.height + 1e-5);
            const depth = dx * b.nx + dz * b.nz;
            depths.push(depth);
            if (normal.getZ(k) < -.9) assert.ok(Math.abs(depth - .14) < 1e-5);
        }
        assert.ok(Math.abs(Math.min(...depths)) < 1e-5 && Math.abs(Math.max(...depths) - .14) < 1e-5);
    }
    const camera = new THREE.PerspectiveCamera();
    for (const d of [10, 200, 10]) {
        camera.position.copy(lod.position).z -= d;
        camera.updateMatrixWorld();
        lod.update(camera);
        assert.equal(near.visible, d < 144);
    }
});
