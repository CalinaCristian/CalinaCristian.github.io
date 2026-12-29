import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from '../vendor/three.module.min.js';
import { makeSurfU, patchSurface } from '../src/render-shaders.js';
import { WeatherMethods } from '../src/render-weather.js';
import { groundMaterial, Painter } from '../src/spots/ground.js';
import { pathIndex } from '../src/spots/path-surface.js';

function shaderFor(mat) {
    const shader = { ...THREE.ShaderLib[mat.isMeshStandardMaterial ? 'standard' : 'lambert'], uniforms: {} };
    mat.onBeforeCompile(shader);
    return shader;
}

test('the mapped Lipscani walkway supplies its edges and filtered joints before settled snow is applied', () => {
    const town = JSON.parse(readFileSync(new URL('../data/spots/buc-old-town.json', import.meta.url), 'utf8'));
    const way = town.ways.find(w => w.name === 'Strada Lipscani' && w.k === 'pedestrian');
    const painter = new Painter([way]), [x, z] = way.pts[0];
    painter.line(way.pts, 11, '#7f7c76', 'cobble');
    const paths = pathIndex(painter.ops, painter.ways, { x0: x - 20, z0: z - 20, x1: x + 20, z1: z + 20 });
    assert.ok(paths.stats.segments > 0);
    for (const pathData of [paths, null]) {
        const mat = groundMaterial(new THREE.Texture(), new THREE.Texture(), { paths: pathData });
        const weather = makeSurfU();
        patchSurface(mat, weather);
        const { fragmentShader: fs, uniforms } = shaderFor(mat);
        let i = -1;
        for (const part of ['#define SPOT_SNOW', 'float spotSnowFoot', '#include <map_fragment>',
            ...(pathData ? ['spotPath(w, diffuseColor.rgb, mk.rgb)'] : []),
            'spotPaving(mk.rgb', 'spotSnowFoot *=', 'spotSnowRelief = k', '#include <normal_fragment_maps>',
            '#ifdef SPOT_SNOW', 'wear = spotSnowFoot', 'clamp(spotSnowRelief', 'snowTint *= relief']) {
            const next = fs.indexOf(part);
            assert.ok(next > i, `Missing or out of order: ${part}`);
            i = next;
        }
        assert.equal(fs.includes('spotSnowFoot = mix('), !!pathData);
        assert.equal(uniforms.uSnow, weather.uSnow);
        assert.equal(uniforms.uPaths?.value, pathData?.texture);
        assert.equal(fs.match(/texture2D\(uMask,/g)?.length, 1);
        mat.map.dispose(); mat.dispose();
    }
});

test('weather keeps road paint on the even film and leaves windows unpatched', () => {
    const renderer = new WeatherMethods();
    renderer.scene = new THREE.Scene();
    renderer._applyBackdropHaze = () => {};
    renderer._surfU = { road: makeSurfU(), ground: makeSurfU(), grass: makeSurfU() };
    renderer._surfU.road.uSnowFlat.value = 1;
    const geo = new THREE.BufferGeometry();
    const materials = ['road', 'markings', 'paved-areas', 'grass', 'windows'].map(name => {
        const mat = new THREE.MeshLambertMaterial({ name });
        renderer.scene.add(new THREE.Mesh(geo, mat));
        return mat;
    });
    const [road, markings, square, grass, windows] = materials;
    renderer.setVegetation();
    for (const mat of [road, markings]) {
        const { uniforms, fragmentShader: fs } = shaderFor(mat);
        assert.equal(uniforms.uSnowFlat, renderer._surfU.road.uSnowFlat);
        assert.match(fs, /float sn = uSnow \* 0\.45;[\s\S]*if \(uSnowFlat < 0\.5\)[\s\S]*sn \*= wxUpK;/);
        assert.ok(!fs.includes('#define SPOT_SNOW'));
    }
    assert.notEqual(square.customProgramCacheKey(), grass.customProgramCacheKey());
    assert.match(shaderFor(square).fragmentShader, /float wear = 0\.80/);
    assert.match(shaderFor(grass).fragmentShader, /float wear = 0\.0,/);
    assert.equal(shaderFor(windows).uniforms.uSnow, undefined);
    for (const mat of materials) mat.dispose();
    geo.dispose();
});
