import test from 'node:test';
import assert from 'node:assert/strict';
import { bakeGroundContacts, groundMaterial } from '../src/spots/ground.js';
import * as THREE from '../vendor/three.module.min.js';

test('trunks and posts share one stamp on the ground colour map at the painted world coordinates', () => {
    const calls = [], ctx = { drawImage(...args) { calls.push(args); } };
    const image = { width: 200, height: 100, getContext: () => ctx };
    const bounds = { x0: -10, z0: -3, x1: 10, z1: 7 };
    const trunks = [{ x: -9, z: 6, r: 0.4 }, { x: 0, z: 8, r: 0.4 }];
    const posts = [{ x: 6, z: -2, r: 0.16 }, { x: -11, z: 2, r: 0.16 }];
    const previous = globalThis.document;
    globalThis.document = { createElement: () => ({ getContext: () => ({
        createRadialGradient: () => ({ addColorStop() {} }), fillRect() {},
    }) }) };
    try { bakeGroundContacts(image, bounds, trunks, posts); }
    finally { if (previous === undefined) delete globalThis.document; else globalThis.document = previous; }
    assert.equal(calls.length, 2);
    assert.equal(calls[0][0], calls[1][0]);
    assert.ok(calls[0][3] > calls[1][3]);
    assert.deepEqual(calls.map(([, x, y, w, h]) => [x + w / 2, y + h / 2]), [[10, 90], [160, 10]]);
});

test('the filtered paving uses the original colour and pattern maps', () => {
    const color = new THREE.Texture(), mask = new THREE.Texture(), m = groundMaterial(color, mask);
    const sh = { ...THREE.ShaderLib.standard, uniforms: {} };
    m.onBeforeCompile(sh);
    assert.equal(m.map, color);
    assert.equal(sh.uniforms.uMask.value, mask);
    assert.match(sh.fragmentShader, /spotJoint\(fract\(tile\)/);
    assert.match(sh.fragmentShader, /fwidth\(w\)/);
    m.dispose(); color.dispose(); mask.dispose();
});
