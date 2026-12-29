import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import { noiseTexture, ribbonWear, roadSurfaceMaterials } from '../src/road-surface.js';
import { makeSurfU, patchSurface } from '../src/render-shaders.js';
import { buildSpotRoads, planSpotRoads } from '../src/spots/roads.js';

test('tyre paths follow travelled width including asymmetric roads, excluding shoulders and ambiguous strips', () => {
    const road = { lanesF: 3, lanesB: 0, laneW: 3.5, wL: 3.5, wR: 7, median: -7, type: 'primary' };
    const [left, right, count] = ribbonWear(road, 0.7);
    assert.equal(count, 3);
    for (let i = 0; i < count; i++) {
        const x = (i + 0.5) * road.laneW - road.wL;
        const u = left + (x + road.wL + 0.7) / (road.wL + road.wR + 1.4) * (right - left);
        assert.ok(Math.abs(u - (i + 0.5)) < 1e-6);
    }
    for (const patch of [{ type: 'service' }, { junctionInterior: true }, { unpaved: true }, { taperR: [1, 2] }, { median: 2 }, { wR: 5 }])
        assert.deepEqual(ribbonWear({ ...road, ...patch }, 0.7), [0, 0, 0]);
});

function withWeather(mat) {
    const shader = { ...THREE.ShaderLib.lambert, uniforms: {} };
    patchSurface(mat, makeSurfU());
    mat.onBeforeCompile(shader);
    assert.match(shader.vertexShader, /vMapUv = .*position\.xz.*0\.125/);
    assert.match(shader.fragmentShader, /uWetSky/);
    return shader;
}

test('carriageway, junction, sidewalk and paint share the grain lookup without changing depth order', () => {
    const noise = new THREE.Texture(), { groundMat, roadMat, padMat, marksMat } = roadSurfaceMaterials(noise);
    const mats = [groundMat, roadMat, padMat, marksMat];
    assert.deepEqual(mats.map(m => m.polygonOffsetFactor), [0, -1, -2, -4]);
    for (const mat of mats) {
        assert.equal(mat.map, noise);
        const shader = withWeather(mat);
        assert.equal(shader.fragmentShader.includes('vRoadLane'), mat === roadMat);
    }
    assert.match(THREE.ShaderChunk.map_fragment, /vec4 sampledDiffuseColor/);
    assert.notEqual(roadMat.customProgramCacheKey(), padMat.customProgramCacheKey());
});

test('visit asphalt follows tagged lanes, preserving the slab/brick shader and keeping kerbs and setts untracked', () => {
    const box = { x0: -100, z0: -100, x1: 100, z1: 100 };
    const ways = ['asphalt', 'sett'].map((surface, i) => ({
        id: String(i), k: 'secondary', pts: [[-30, 20 * i], [30, 20 * i]], lanes: '2', surface,
    }));
    const plan = planSpotRoads({ ways }, { detail: box, far: box, US: true });
    const visit = buildSpotRoads(plan, { heightAt: () => 0, noise: new THREE.Texture(), cell: 0 });
    assert.equal(visit.group.children.length, 2);
    const { position, uv } = visit.surfaces[0].geometry.attributes;
    const [a, b] = plan.roads[0].lanes, width = a.off - b.off;
    let tracked = 0;
    for (let i = 0; i < position.count; i++) {
        if (uv.getY(i) === 0) continue;
        tracked++;
        assert.equal(uv.getY(i), 2);
        assert.ok(Math.abs(position.getZ(i)) <= plan.roads[0].hw + 1e-4);
        assert.ok(Math.abs(uv.getX(i) - (1 + position.getZ(i) / width)) < 1e-5);
    }
    assert.ok(tracked > 0 && tracked < position.count);
    const sh = withWeather(visit.materials[0]);
    assert.match(sh.fragmentShader, /spotPaving/);
    assert.match(sh.fragmentShader, /fwidth\(laneX\)/);
    visit.dispose();
});

test('grain is stable over reloads with an opaque, near-neutral mean albedo', () => {
    const ctx = { createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }), putImageData(img) { this.data = img.data; } };
    globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
    globalThis.window = { ontouchstart: null };
    try {
        const t = noiseTexture(), first = ctx.data;
        assert.equal(t.anisotropy, 8);
        assert.equal(t.image.width, 512);
        assert.equal(t.wrapS, THREE.RepeatWrapping);
        assert.equal(t.wrapT, THREE.RepeatWrapping);
        noiseTexture();
        assert.deepEqual(ctx.data, first);
        let sum = 0, pits = 0;
        for (let i = 0; i < first.length; i += 4) {
            assert.equal(first[i + 3], 255);
            sum += ((first[i + 1] / 255 + 0.055) / 1.055) ** 2.4;
            if (first[i + 1] < 210) pits++;
        }
        const mean = sum / (first.length / 4);
        assert.ok(mean > 0.87 && mean < 0.9);
        assert.ok(pits > 0);
    } finally {
        delete globalThis.window;
        delete globalThis.document;
    }
});
