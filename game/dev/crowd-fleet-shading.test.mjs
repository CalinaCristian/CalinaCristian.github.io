import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import { makeCrowd, crowdTriangles } from '../src/crowd.js';
import { P, NEUTRAL } from '../src/crowd-shading.js';
import { makeVehicle, makeParkedCars, setFleetDetail } from '../src/vehicles.js';
import { CARS } from '../src/vehicle-models.js';

test('body, clothing and optional guitar shaders receive exact unnormalized part IDs', () => {
    const crowd = makeCrowd({ max:1 });
    try {
        crowd.set(0,{pose:'guitar',prop:'guitar'});
        const ids = new Set();
        for (const mesh of crowd.object.children) {
            const { aPart, position } = mesh.geometry.attributes;
            assert.equal(aPart.normalized,false);
            assert.ok(aPart.array instanceof Uint8Array);
            assert.equal(aPart.count,position.count);
            for (const id of aPart.array) ids.add(id);
        }
        assert.deepEqual(ids,new Set(Object.values(P)));
    } finally { crowd.dispose(); }
});

test('both crowd meshes share their baked tones across people and outfits', () => {
    const a = makeCrowd({ max: 2 }), b = makeCrowd({ max: 4 });
    try {
        // Instrument geometry is now paid only for nearby musicians.
        assert.deepEqual(crowdTriangles(), { near: 4516, far: 116 });
        assert.equal(a.object.children.length, 2);
        for (const [lod, mesh] of a.object.children.entries()) {
            const { position, aPart, aLimb, color } = mesh.geometry.attributes;
            assert.equal(color, b.object.children[lod].geometry.attributes.color);
            assert.equal(color.count, position.count);
            assert.equal(color.array.byteLength + aPart.array.byteLength + aLimb.array.byteLength, 5 * position.count);
            assert.ok(color.array.every(n => n > 0));
            assert.ok(!color.isInstancedBufferAttribute);
        }
        const { position, aPart, color } = a.object.children[0].geometry.attributes;
        const rows = Array.from({ length: aPart.count }, (_, i) => i);
        const skin = rows.filter(i => aPart.getX(i) === P.SKIN);
        assert.ok(skin.some(i => position.getY(i) > 1.58 && color.getX(i) > color.getY(i)), 'warm cheeks');
        const screen = rows.filter(i => aPart.getX(i) === P.SCREEN);
        assert.ok(screen.length && screen.every(i => color.getX(i) === NEUTRAL), 'phone screen stays emissive');
        const shirt = rows.filter(i => aPart.getX(i) === P.TOP);
        assert.ok(Math.min(...shirt.map(i => color.getX(i))) < 0.75 * Math.max(...shirt.map(i => color.getX(i))), 'collar and hem shading');
        const before = color.array.slice();
        a.dress(0); a.set(0, { pose: 'photo', prop: 'camera' });
        assert.deepEqual(color.array, before);
    } finally { a.dispose(); b.dispose(); }
});

test('the near head has smooth nose normals and stable face shading in the unposed frame', () => {
    const crowd = makeCrowd({ max: 1 });
    try {
        const mesh = crowd.object.children[0];
        const { position, normal, aPart } = mesh.geometry.attributes;
        const nose = Array.from({ length: position.count }, (_, i) => i).filter(i =>
            aPart.getX(i) === P.SKIN && position.getY(i) > 1.59 && position.getZ(i) < -.099);
        assert.ok(nose.length >= 4);
        for (const i of nose) {
            const n = new THREE.Vector3().fromBufferAttribute(normal, i);
            assert.ok(Math.abs(n.length() - 1) < 1e-5);
            assert.ok(n.z < -.7, 'nose blends into the forward-facing cheek');
        }
        const shader = { ...THREE.ShaderLib.standard, uniforms: {} };
        mesh.material.onBeforeCompile(shader);
        assert.match(shader.vertexShader, /vCrP = position/);
        assert.match(shader.fragmentShader, /crPx < 0\.021/);
        assert.match(shader.fragmentShader, /crHairline\(diffuseColor/);
        assert.match(shader.fragmentShader, /crFabric\(diffuseColor/);
        assert.equal(shader.uniforms.uClothesLoaded.value, 0);
        assert.equal(shader.uniforms.uHairLoaded.value, 0);
        assert.match(shader.fragmentShader, /diffuseColor\.rgb = crFace\(/);
    } finally { crowd.dispose(); }
});

test('fleet finish preserves all four meshes, lamp colours and light codes, including the deferred close-up', () => {
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera();
    const car = makeVehicle('sedan', '#447799', { instanced: true, city: 'bucharest' });
    scene.add(car); camera.position.set(0, 1, 6); camera.layers.enable(2); camera.updateMatrixWorld();
    const idle = globalThis.requestIdleCallback;
    try {
        globalThis.requestIdleCallback = fn => fn();
        setFleetDetail(true);
        scene.onBeforeRender(null, scene, camera);
    } finally {
        setFleetDetail(false);
        if (idle) globalThis.requestIdleCallback = idle;
        else delete globalThis.requestIdleCallback;
    }
    const source = CARS.sedan('eu'), model = car.userData._model;
    for (const key of ['geo', 'far', 'parked', 'hi']) {
        const g = model[key], orig = source[key];
        const { position, color, aMat } = g.attributes;
        assert.deepEqual(g.index.array, orig.index.array);
        assert.deepEqual(position.array, orig.attributes.position.array);
        let shaded = 0, clear = 0, tinted = 0, lamps = 0;
        for (let i = 0; i < position.count; i++) {
            const code = aMat.getX(i);
            assert.equal(code, orig.attributes.aMat.getX(i));
            assert.equal(aMat.getW(i), orig.attributes.aMat.getW(i));
            if (code) {
                lamps++;
                assert.deepEqual(color.array.subarray(3 * i, 3 * i + 3), orig.attributes.color.array.subarray(3 * i, 3 * i + 3));
            }
            if (aMat.getW(i) % 2 && color.getX(i) < 0.94) shaded++;
            if (aMat.getZ(i) === Math.fround(0.6)) {
                if (aMat.getY(i) < 0.05) clear++;
                if (aMat.getY(i) > 0.1) tinted++;
            }
        }
        assert.equal(lamps > 0, key !== 'parked', key + ' light emitters');
        assert.ok(shaded && clear && tinted, key + ' finish');
    }
    const lot = makeParkedCars([{ kind: 'sedan', x: 0, z: 1, color: '#447799' }, { kind: 'sedan', x: 3, z: 1, color: '#aa0033' }]);
    try {
        assert.equal(lot.userData.drawCalls, 1);
        const { color, aPaint } = lot.children[0].geometry.attributes;
        assert.equal(color, model.parked.attributes.color);
        assert.notEqual(aPaint.getX(0), aPaint.getX(1));
        assert.ok(makeVehicle('sedan', '#447799').children[0].material.vertexColors);
    } finally { lot.userData.dispose(); }
});
