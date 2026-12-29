import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import { paintCurtainWall } from '../src/buildings.js';
import { nightAtlas, solidMaterial } from '../src/world-materials.js';
import { FACADE_DETAIL_GLSL, patchSpotFacade } from '../src/facade-detail.js';

test('curtain walls stay inside a 256 px tile and line up with the lit storeys', () => {
    function paint(tower, silver) {
        const rects = [], ctx = {
            createLinearGradient() { return { stops: [], addColorStop(t, c) { this.stops.push([t, c]); } }; },
            fillRect(x, y, w, h) {
                assert.ok(w > 0 && h > 0 && x >= 256 && y >= 512 && x + w <= 512 && y + h <= 768);
                rects.push({ x, y: y - 512, w, h, paint: this.fillStyle.stops || this.fillStyle });
            },
        };
        paintCurtainWall(ctx, 256, 512, { tower, silver });
        return rects;
    }
    for (const tower of [false, true]) for (const silver of [false, true]) {
        const rects = paint(tower, silver), storeys = tower ? 4 : 2, floor = 256 / storeys;
        assert.deepEqual(rects, paint(tower, silver));
        const panes = rects.filter(r => Array.isArray(r.paint));
        assert.equal(panes.length, storeys);
        panes.forEach(({ y, h }, i) => {
            assert.ok(y > i * floor && y + h < (i + 1) * floor);
            assert.equal(y + h / 2, (i + 0.5) * floor);
        });
    }
});

test('blue curtain-wall seals do not merge with a neighbouring room in the night and sill masks', () => {
    // A small synthetic 4x4 atlas. On canvas the rows run downwards, the game reads window rectangles upwards.
    const size = 64, data = new Uint8ClampedArray(size * size * 4), at = (x, y) => 4 * (y * size + x);
    const src = { width: size, height: size, getContext: () => ({ getImageData: () => ({ data }) }) };
    for (const y0 of [0, 32]) for (let y = y0 + 2; y < y0 + 12; y++) {
        for (let x = 12; x < 22; x++) data.set([66, 79, 95, 255], at(x, y));
    }
    const original = globalThis.document;
    try {
        let mask;
        globalThis.document = { createElement: () => ({ getContext: () => ({
            createImageData: (w, h) => ({ data: new Uint8ClampedArray(4 * w * h) }),
            putImageData: image => { mask = image.data; },
        }) }) };
        const { night, win } = nightAtlas({ image: src });
        for (const y of [4, 36]) {
            assert.equal(mask[at(15, y)], 0);
            assert.equal(mask[at(16, y)], 255);
            assert.deepEqual([...win.image.data.slice(at(16, y), at(16, y) + 4)], [0, 4, 6, 10]);
        }
        night.dispose(); win.dispose();
    } finally {
        if (original === undefined) delete globalThis.document;
        else globalThis.document = original;
    }
});

test('districts and visits share one facade routine using only their existing maps', () => {
    const atlas = new THREE.Texture({ width: 1024, height: 1024 });
    const night = new THREE.Texture(), win = new THREE.Texture();
    const district = solidMaterial(atlas, { night, win }), spot = new THREE.MeshLambertMaterial({ map: atlas });
    spot.name = 'facade-civic'; spot.userData.style = { floor: 3.2, bay: 3.5 };
    assert.equal(patchSpotFacade(spot), true);
    assert.equal(patchSpotFacade(spot), false);
    for (const [m, source, maps] of [[district, THREE.ShaderLib.standard, [night, win]], [spot, THREE.ShaderLib.lambert, []]]) {
        const shader = { ...source, uniforms: {} };
        m.onBeforeCompile(shader);
        assert.equal(shader.fragmentShader.split(FACADE_DETAIL_GLSL).length, 2);
        assert.deepEqual(Object.values(shader.uniforms).map(u => u.value).filter(t => t?.isTexture), maps);
        assert.equal(m.map, atlas);
        m.dispose();
    }
    atlas.dispose(); night.dispose(); win.dispose();
});

test('wall relief wraps inside the unlit atlas tile without altering light masks or adding samplers', () => {
    const size = 1024, source = new Uint8ClampedArray(size * size * 4).fill(255);
    const src = { width: size, height: size, getContext: () => ({ getImageData: () => ({ data: source }) }) };
    const before = globalThis.document;
    try {
        let mask;
        globalThis.document = { createElement: () => ({ getContext: () => ({
            createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
            putImageData: image => { mask = image.data; },
        }) }) };
        const atlas = new THREE.Texture(src), packed = nightAtlas(atlas);
        const pixel = (x, y) => 4 * ((512 + y) * size + x);
        const bytes = (x, y) => mask.subarray(pixel(x, y), pixel(x, y) + 4);
        const relief = new Set(), tone = new Set();
        let light = 0;
        for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
            const p = pixel(x, y);
            light |= mask[p] | mask[p + 2];
            if (x >= 32 && x < 224 && y >= 32 && y < 224) {
                tone.add(mask[p + 1]); relief.add(mask[p + 3]);
            }
        }
        assert.equal(light, 0);
        assert.ok(relief.size > 128 && tone.size > 128);
        for (let n = 8; n < 248; n++) {
            assert.deepEqual(bytes(n, 31), bytes(n, 223));
            assert.deepEqual(bytes(224, n), bytes(32, n));
        }
        assert.deepEqual([...bytes(4, 50)], [0, 0, 0, 255]);
        const material = solidMaterial(atlas, packed), shader = { ...THREE.ShaderLib.standard, uniforms: {} };
        material.onBeforeCompile(shader);
        assert.equal(shader.uniforms.hasWallRelief.value, true);
        assert.deepEqual(Object.values(shader.uniforms).map(u => u.value).filter(t => t?.isTexture), [packed.night, packed.win]);
        assert.match(shader.fragmentShader, /normal = normalize\(normal - grad/);
        assert.match(shader.fragmentShader, /wallMaterial\(finishId, vWallMetres, abs\(wallDx\) \+ abs\(wallDy\), wallPixel\)/);
        assert.match(shader.fragmentShader, /float finishId = floor\(max\(vTile, 0.0\) \/ 16.0\)/);
        assert.match(shader.fragmentShader, /vTile -= finishId \* 16.0/);
        assert.match(shader.fragmentShader, /float pane = inside.x \* inside.y/);
        assert.match(shader.fragmentShader, /finishId >= 6.0 && isGlass > .5 && winReveal < .5/);
        assert.match(shader.fragmentShader, /mix\(neutral, vColor.rgb, winFar\)/);
        packed.night.dispose(); packed.win.dispose(); material.dispose(); atlas.dispose();
    } finally {
        if (before === undefined) delete globalThis.document;
        else globalThis.document = before;
    }
});
