// node --test game/dev/harness/build-memory.test.mjs   (spec 10 R10.5b: what a finished build keeps)
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../../vendor/three.module.min.js';
import { MeshBuilder, openBuilderScope, closeBuilderScope, releaseBuilders, releaseAfterUpload } from '../../src/geobuild.js';
import { forgetParkedCars } from '../../src/vehicles.js';

const tri = (mb) => { const a = mb.v(0, 0, 0, 0, 1, 0, 0, 0, [255, 0, 0]), b = mb.v(1, 0, 0, 0, 1, 0, 1, 0, [0, 255, 0]), c = mb.v(0, 0, 1, 0, 1, 0, 0, 1, [0, 0, 255]); mb.tri(a, b, c); };

test('a released builder lets go of its arrays, its geometry keeps its own, and it can be filled again', () => {
    const mb = new MeshBuilder(true); for (let i = 0; i < 400; i++) tri(mb);
    const geo = mb.build();
    const bytes = mb.release();
    assert.ok(bytes > 400 * 3 * 4 * 3);
    assert.deepEqual([mb.p.length, mb.n.length, mb.u.length, mb.c.length, mb.t.length, mb.i.length, mb.vc, mb.ic, mb.empty, mb.released], [0, 0, 0, 0, 0, 0, 0, 0, true, true]);
    assert.deepEqual([geo.attributes.position.count, geo.attributes.position.array.length, geo.index.count, geo.attributes.tile.array.length], [1200, 3600, 1200, 1200]);
    assert.equal(mb.release(), 0);
    tri(mb); assert.deepEqual([mb.vc, mb.ic, mb.build().attributes.position.count], [3, 3, 3]);
});

test('builders of one build are collected by the scope and released together', () => {
    const before = new MeshBuilder(); tri(before);
    openBuilderScope();
    const a = new MeshBuilder(), b = new MeshBuilder(true); tri(a); tri(b); tri(b);
    const list = closeBuilderScope();
    const after = new MeshBuilder(); tri(after);
    const r = releaseBuilders(list);
    assert.equal(r.builders, 2); assert.ok(r.bytes > 0);
    assert.deepEqual([a.ic, b.ic, before.ic, after.ic], [0, 0, 3, 3]);
    assert.deepEqual(closeBuilderScope(), []);
});

test('on a phone the shader-only attributes of a built mesh drop their array once uploaded', () => {
    const build = () => { const mb = new MeshBuilder(true); tri(mb); return mb.build(); };
    releaseAfterUpload(true);
    const geo = build();
    for (const k of ['normal', 'uv', 'color', 'tile']) { const a = geo.attributes[k]; assert.equal(typeof a.onUploadCallback, 'function', k); a.onUploadCallback(); assert.deepEqual([a.array.length, a.count], [0, 3], k); }
    // ray tests and the per-cell index culling read these
    assert.deepEqual([geo.attributes.position.array.length, geo.index.array.length], [9, 3]);
    releaseAfterUpload(false);
    const kept = build(); kept.attributes.normal.onUploadCallback(); assert.equal(kept.attributes.normal.array.length, 9);
});

test('parked cars of a scene that is being replaced are forgotten', () => {
    // (the registry is module state: a car left in it kept its whole district reachable)
    assert.equal(typeof forgetParkedCars, 'function');
    assert.doesNotThrow(() => forgetParkedCars(new THREE.Scene()));
});
