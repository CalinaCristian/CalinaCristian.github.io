import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import { patchSpotFacade } from '../src/facade-detail.js';
import { finishBrickMap } from '../src/spots/brick-finish.js';
import { patchWindowLights } from '../src/spots/facade-finish.js';
import { facadeStyle } from '../src/spots/osm.js';

function facade(style) {
    const m = new THREE.MeshLambertMaterial({map:new THREE.CanvasTexture({}), emissiveMap:new THREE.CanvasTexture({}), vertexColors:true});
    m.name = 'facade-' + style;
    m.userData.style = facadeStyle(style);
    return m;
}

test('brick relief keeps the reviewed wall hue, repeats across the seam and reuses one shared canvas', () => {
    const rows = new Map(), glass = [], old = globalThis.document;
    const ctx = {
        fillRect(x,y,w,h) {
            if (w !== 11.45) return;
            const [,r,g,b] = this.fillStyle.match(/^rgb\((\d+),(\d+),(\d+)\)$/);
            assert.equal(r,g); assert.equal(g,b);
            if (!rows.has(y)) rows.set(y,[]);
            rows.get(y).push([x,r]);
        },
        beginPath(){}, ellipse(){}, lineTo(){}, closePath(){}, fill(){},
        createLinearGradient(x,y) { glass.push([x,y]); return { addColorStop(){} }; },
    };
    globalThis.document = {createElement: () => ({ getContext: () => ctx })};
    try {
        const brick = facade('brick'), map = brick.map, regular = facade('apartment');
        finishBrickMap(regular);
        assert.equal(rows.size,0);
        finishBrickMap(brick);
        const { image, version } = map;
        finishBrickMap({ map, userData:brick.userData });
        assert.equal(brick.map,map); assert.equal(map.image,image); assert.equal(map.version,version);
        assert.deepEqual([image.width,image.height],[768,768]);
        assert.equal(rows.size,192);
        assert.equal(rows.get(0).length,64);
        assert.equal(rows.get(4)[0][0],-6);
        assert.equal(rows.get(4)[0][1],rows.get(4).at(-1)[1]);
        assert.equal(new Set(glass.map(([x,y]) => [Math.floor(x/192), Math.floor(y/192)].join())).size,16);
    } finally {
        if (old === undefined) delete globalThis.document;
        else globalThis.document = old;
    }
});

test('only brick glass bypasses the wall tint, above ground and before distance filtering takes over', () => {
    for (const style of ['brick','apartment']) {
        const m = facade(style);
        assert.ok(patchSpotFacade(m));
        assert.ok(patchWindowLights(m));
        const shader = {...THREE.ShaderLib.lambert, uniforms:{}};
        m.onBeforeCompile(shader);
        const f = shader.fragmentShader;
        assert.match(f,/vMapUv.y < 0.0 \? textureLod\(map, ffPlain/);
        assert.match(f,/step\(0.0, vEmissiveMapUv.y\)/);
        if (style === 'brick') {
            assert.ok(f.indexOf('float fdGlass') > f.indexOf('#include <color_fragment>'));
            assert.match(f,/step\(0\., vMapUv.y\).*smoothstep\(\.3, \.8, fdCells\)/);
        } else assert.doesNotMatch(f,/fdGlass/);
    }
});
