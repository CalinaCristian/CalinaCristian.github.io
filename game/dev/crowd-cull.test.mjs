import fs from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import { createCrowdCull } from '../src/crowd-cull.js';
import { makeCrowd } from '../src/crowd.js';

const bytes = fs.readFileSync(new URL('../assets/crowd.wasm', import.meta.url));
const module = await WebAssembly.compile(bytes);
const options = { near: 45, far: 260, margin: 3 };

function reference({ mats, rad, live }, limit, frustum, eye, world) {
    const near = [], far = [], sphere = new THREE.Sphere();
    let culled = 0;
    for (let i = 0; i < limit; i++) {
        if (!live[i]) continue;
        sphere.center.set(mats[16 * i + 12], mats[16 * i + 13] + .9, mats[16 * i + 14]);
        if (world) sphere.center.applyMatrix4(world);
        sphere.radius = rad[i] + options.margin;
        const d = sphere.center.distanceTo(eye);
        if (d > options.far || !frustum.intersectsSphere(sphere)) culled++;
        else (d < options.near ? near : far).push(i);
    }
    return { near, far, culled };
}

test('Blood keeps stable Three.js visibility order, including tangencies and exact LOD distances', () => {
    const size = 512, c = createCrowdCull(module, size);
    c.live.fill(1); c.rad.fill(1);
    const eye = new THREE.Vector3(0, .9, 0);
    const frustum = new THREE.Frustum().setFromProjectionMatrix(new THREE.PerspectiveCamera(68, 1.6, .1, 300).projectionMatrix);
    for (let i = 0; i < size; i++) {
        c.mats[16 * i + 12] = (i * 947 % 300) - 150;
        c.mats[16 * i + 14] = (i * 493 % 440) - 290;
        if (i % 17 === 0) c.live[i] = 0;
    }
    const check = (limit, world) => {
        const output = c.run(limit, frustum.planes, eye, world, options);
        const actual = { near: [...output.subarray(3, 3 + output[0])],
            far: [...output.subarray(3 + limit, 3 + limit + output[1])], culled: output[2] };
        assert.deepEqual(actual, reference(c, limit, frustum, eye, world));
        return actual;
    };
    for (const limit of [0, 1, 157, size]) {
        check(limit, null);
        check(limit, new THREE.Matrix4().makeRotationY(.42).setPosition(13, -1, 6));
    }
    for (const plane of frustum.planes) plane.setComponents(1, 0, 0, 0);
    for (const [i, x] of [-4, -4.01, 44.99, 45, 260, 260.01].entries()) {
        c.mats[i * 16 + 12] = x; c.mats[i * 16 + 14] = 0; c.live[i] = 1;
    }
    assert.deepEqual(check(6, null), { near: [0, 2], far: [3, 4], culled: 2 });
    assert.throws(() => c.run(size + 1, frustum.planes, eye, null, options), RangeError);
});

test('opt-in crowd shares live buffers and falls back on failure, with no default fetch', async t => {
    const location = globalThis.location;
    t.after(() => { if (location) globalThis.location = location; else delete globalThis.location; });
    globalThis.location = { search: '?blood=0' };
    const fetch = t.mock.method(globalThis, 'fetch', async () => new Response(bytes));
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(65, 1.3, .1, 310);
    const make = () => {
        const c = makeCrowd({ max: 64, rng: () => .5 });
        scene.add(c.object);
        t.after(() => c.dispose());
        for (let i = 0; i < 64; i++) c.set(i, { x: i % 4, z: -i * 5 });
        return c;
    };
    const js = make();
    assert.equal(js.cullBackend, 'js');
    assert.equal(fetch.mock.callCount(), 0);
    globalThis.location.search = '?blood=1';
    const blood = make();
    for (let i = 0; i < 100 && blood.cullBackend !== 'blood'; i++) await new Promise(resolve => setTimeout(resolve, 5));
    assert.equal(blood.cullBackend, 'blood');
    assert.equal(fetch.mock.callCount(), 1);
    function parity() {
        scene.updateMatrixWorld(); camera.updateMatrixWorld(); scene.onBeforeRender(null, scene, camera);
        assert.equal(blood.stats.culled, js.stats.culled);
        for (let lod = 0; lod < 2; lod++) {
            const a = js.object.children[lod], b = blood.object.children[lod];
            assert.equal(a.count, b.count);
            assert.deepEqual(a.instanceMatrix.array, b.instanceMatrix.array);
        }
    }
    parity();
    for (const c of [js, blood]) { c.hide(4); c.set(58, { x: 0, z: -2 }); c.object.position.x = 5; }
    parity();
    // Reject a non-integer Wasm slice length and exercise the same-frame JS recovery.
    const warning = t.mock.method(console, 'warn', () => {});
    js.count = blood.count = 31.5;
    parity();
    assert.equal(blood.cullBackend, 'js');
    assert.equal(warning.mock.callCount(), 1);
});
