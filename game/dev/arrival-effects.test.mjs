import assert from 'node:assert/strict';
import test from 'node:test';

globalThis.location = new URL('https://example.org/game/');
const { Renderer3D } = await import('../src/render.js');
const { Mesh, ShaderMaterial } = await import('../vendor/three.module.min.js');
delete globalThis.location;

test('the first real sky bake reuses the primed materials and releases them with the renderer', () => {
    const host = Object.create(Renderer3D.prototype);
    let prepared, released = 0, disposed = 0;
    host.sky = new Mesh(undefined, new ShaderMaterial());
    host._pmrem = { fromScene(scene) {
        assert.equal(prepared, undefined);
        prepared = scene;
        return { dispose() { released++; } };
    } };
    host.lean = true;
    host.prewarmEnvBake();
    assert.equal(prepared, undefined);
    host.lean = false;
    host.prewarmEnvBake();
    assert.ok(prepared);
    const env = host._envScene;
    assert.equal(prepared, env.scene);
    assert.notEqual(env.dome.material, host.sky.material);
    for (const m of [env.dome.material, env.ground.material, env.blockMat])
        m.addEventListener('dispose', () => disposed++);
    host.prewarmEnvBake();
    assert.equal(released, 1);
    const bakes = [];
    host.env = {fog:'#678', hemiGround:'#765'};
    host._pmrem.fromScene = (scene, blur) => {
        assert.equal(scene, prepared);
        bakes.push([blur, env.blocks.visible, env.ground.position.y]);
        return { blur };
    };
    host._finishEnvMap = (main, water, immediate) => {
        assert.deepEqual([main.blur, water.blur, immediate], [0,.004,true]);
    };
    host._buildEnvMap(true);
    assert.deepEqual(bakes, [[0,true,-2],[.004,false,-6]]);
    assert.equal(host._envScene, env);
    assert.equal(disposed, 0);
    host._disposeEnvScene();
    assert.equal(disposed, 3);
});

test('only the final anti-aliasing stage compiles for the screen target', () => {
    const host = Object.create(Renderer3D.prototype);
    const make = name => new ShaderMaterial({name});
    const edges = make('edge'), weights = make('weights'), blend = make('blend');
    const copy = { material:make('skip') };
    host.smaaPass = { materialEdges:edges, materialWeights:weights, materialBlend:blend };
    host.cockpitDisplays = { capturePass:copy };
    host.composer = { readBuffer:{}, passes:[copy, {material:make('bloom')}, {enabled:false, material:make('inactive')}, host.smaaPass] };
    const calls = [];
    host._renderer = {
        setRenderTarget(t) { this.target = t; },
        compile(scene) { calls.push([this.target, scene.children[0].material.map(m => m.name)]); },
    };
    host._primePost();
    assert.deepEqual(calls, [[host.composer.readBuffer,['bloom','edge','weights']], [null,['blend']]]);
    calls.length = 0;
    host.composer.passes[3] = {material:make('fxaa')};
    host._primePost();
    assert.deepEqual(calls, [[host.composer.readBuffer,['bloom']], [null,['fxaa']]]);
});
