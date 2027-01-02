import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import { GTAOPass } from '../vendor/addons/GTAOPass.js';

globalThis.location = new URL('https://example.org/game/');
const { Renderer3D } = await import('../src/render.js');
const { makeCrowd } = await import('../src/crowd.js');
const { addPreRenderHook, makeVehicle } = await import('../src/vehicles.js');
delete globalThis.location;

function setup(t) {
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(70, 1, .1, 500);
    camera.layers.enable(2);
    camera.updateMatrixWorld();
    const host = Object.assign(Object.create(Renderer3D.prototype), { scene, camera, _gtaoClass: GTAOPass });
    const pass = host._makeGtao(16, 16);
    t.after(() => { pass.dispose(); scene.clear(); });
    const renderer = {
        autoClear: true, shadowMap: { autoUpdate: true, needsUpdate: false },
        getClearColor() {}, getClearAlpha() { return 1; }, setClearColor() {}, setClearAlpha() {}, clear() {},
        setRenderTarget(target) { this.target = target; },
        render(world, view) {
            if (world.matrixWorldAutoUpdate) world.updateMatrixWorld();
            world.onBeforeRender(this, world, view, this.target);
            this.check?.(world, view);
        }
    };
    function normals() {
        pass.overrideVisibility();
        pass.renderOverride(renderer, pass.normalMaterial, pass.normalRenderTarget, 0x7777ff, 1);
        pass.restoreVisibility();
    }
    return { scene, camera, pass, renderer, normals };
}

test('Ultra reuses vehicle and walker instances and draws posed normals without a second district render', t => {
    const { scene, camera, pass, renderer, normals } = setup(t);
    const crowd = makeCrowd({ max: 1, season: 'summer' });
    t.after(() => crowd.dispose());
    crowd.object.position.set(1, 2, -8);
    crowd.dress(0);
    crowd.set(0, { phase: 1, amp: .9 });
    const car = makeVehicle('sedan', '#636769', { city: 'seattle', instanced: true });
    car.position.z = -6;
    scene.add(crowd.object, car);
    let preps = 0;
    t.after(addPreRenderHook(() => preps++));
    renderer.render(scene, camera);
    const body = scene.getObjectByName('crowd-near'), fleet = scene.getObjectByName('fleet');
    const colours = body.material, mask = camera.layers.mask;
    assert.ok(body.visible && fleet.visible && body.count === 1 && fleet.count === 1);
    const version = () => [body.instanceMatrix.version, body.geometry.attributes.aAnim.version, fleet.instanceMatrix.version];
    const first = version();
    let draws = 0;
    renderer.check = (world, view) => {
        assert.equal(view, camera);
        assert.equal(renderer.target, pass.normalRenderTarget);
        assert.equal(world.matrixWorldAutoUpdate, false);
        if (++draws === 1) {
            assert.equal(world, scene);
            assert.equal(world.overrideMaterial, pass.normalMaterial);
            assert.ok(!body.visible && fleet.visible);
        } else {
            assert.deepEqual(world.children, [body]);
            assert.equal(body.parent, crowd.object);
            assert.equal(body.material, body.userData.prepassMaterial);
            assert.deepEqual(body.matrixWorld.elements.slice(12,15), [1, 2, -8]);
            assert.ok(body.visible && !renderer.autoClear && !renderer.shadowMap.autoUpdate);
        }
    };
    normals();
    assert.equal(draws, 2);
    assert.equal(preps, 1);
    assert.deepEqual(version(), first);
    assert.equal(body.material, colours);
    assert.equal(camera.layers.mask, mask);
    assert.ok(body.visible && renderer.autoClear && renderer.shadowMap.autoUpdate);
    renderer.check = null;
    renderer.render(scene, camera);
    assert.equal(preps, 2);
    assert.ok(version().every((v, i) => v > first[i]));
});

test('Ultra excludes lines, points and transparent meshes and restores only visible objects, even on draw failure', t => {
    const { scene, renderer, normals } = setup(t);
    const opaque = new THREE.Mesh(), hidden = new THREE.Mesh(), group = new THREE.Group();
    const glass = new THREE.Mesh(undefined, [opaque.material, new THREE.MeshBasicMaterial({ transparent: true })]);
    const custom = new THREE.Mesh();
    custom.userData.skipNormalPrepass = true;
    const skip = [glass, custom, new THREE.Line(), new THREE.Points()];
    group.visible = false;
    const off = new THREE.Mesh();
    off.userData = { skipNormalPrepass: true, prepassMaterial: new THREE.MeshNormalMaterial() };
    group.add(off);
    hidden.visible = false;
    scene.add(opaque, hidden, group, ...skip);
    let draws = 0;
    renderer.check = world => {
        draws++;
        assert.equal(world, scene);
        assert.ok(skip.every(o => !o.visible));
        assert.ok(opaque.visible && !hidden.visible && !group.visible && off.visible);
        if (draws === 1) throw new Error('simulated draw failure');
    };
    assert.throws(normals, /simulated draw failure/);
    assert.ok(scene.matrixWorldAutoUpdate && renderer.autoClear && skip.every(o => o.visible));
    assert.equal(scene.overrideMaterial, null);
    normals();
    assert.equal(draws, 2);
    assert.ok(skip.every(o => o.visible) && !hidden.visible && !group.visible);
});
