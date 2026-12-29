import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import { Batch, wheels } from '../src/vehicle-geom.js';
import { fleetMaterial, parkedMaterial } from '../src/vehicle-materials.js';
import { makeVehicle, makeParkedCars, setFleetDetail } from '../src/vehicles.js';

const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} ≠ ${b}`);
function shader(mat) {
    const sh = { ...THREE.ShaderLib.standard, uniforms: {} };
    mat.onBeforeCompile(sh);
    return sh;
}

function setup(t) {
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 1, 0.1, 1500);
    camera.position.y = 1; camera.layers.enable(2);
    t.after(() => { setFleetDetail(false); scene.clear(); });
    function car(z, color = '#768594') {
        const v = makeVehicle('sedan', color, { city: 'seattle', instanced: true });
        v.position.z = z; scene.add(v);
        return v;
    }
    function draw() {
        camera.updateMatrixWorld(); scene.updateMatrixWorld(true);
        scene.onBeforeRender(null, scene, camera);
        return scene.children.filter(m => m.userData.fleet && m.visible && m.count > 0);
    }
    return { scene, camera, car, draw };
}

function motion(mesh, index, car) {
    const { aHub, aWheelMotion: a } = mesh.geometry.attributes;
    assert.ok(a.isInstancedBufferAttribute && a.itemSize === 4 && a.usage === THREE.DynamicDrawUsage);
    const u = car.userData, r = u._model.geo.userData.wheelRadius;
    assert.equal(aHub.count, mesh.geometry.attributes.position.count);
    const roll = -(u.wheelTravel ?? 0) / r, steer = u.wheelSteer ?? 0;
    close(a.getX(index), Math.cos(roll)); close(a.getY(index), Math.sin(roll));
    close(a.getZ(index), Math.cos(steer)); close(a.getW(index), Math.sin(steer));
}

test('exact centres survive welding, tagging only wheels with steering on the front axle', () => {
    const batch = new Batch(), width = 1.9, wr = 0.32, z = [1.4, -1.2, 0.6];
    const trim = new THREE.BoxGeometry(0.04, 0.1, 0.3);
    // The body trim sits over a tyre. A spatial guess would rotate it too.
    batch.add(trim, new THREE.Matrix4().makeTranslation(0.8, wr, -1.2), '#555555', { p: 1 });
    wheels(batch, { W: width, wr, wz: z, tw: 0.22, inset: 0.04 });
    trim.dispose();
    for (const weld of [false, true]) {
        const g = batch.build(true, weld), { position, aMat, aHub } = g.attributes;
        assert.equal(g.userData.wheelRadius, wr);
        assert.equal(aHub.count, position.count);
        const hubs = new Set();
        let fixed = 0;
        for (let i = 0; i < position.count; i++) {
            if (aMat.getW(i) === 1) {
                assert.equal(aHub.getY(i), 0); fixed++; continue;
            }
            const hubZ = aHub.getZ(i);
            close(aHub.getX(i), Math.sign(position.getX(i)) * 0.80);
            close(aHub.getY(i), wr);
            assert.ok(z.some(axle => Math.abs(axle - hubZ) < 1e-6));
            assert.equal(aHub.getW(i), hubZ < 0 ? 1 : 0);
            assert.ok(Math.hypot(position.getY(i) - wr, position.getZ(i) - hubZ) < wr + 0.001);
            hubs.add(aHub.getX(i) + '/' + hubZ);
        }
        assert.equal(hubs.size, 6); assert.ok(fixed > 0);
        g.dispose();
    }
});

test('rolling shader rotates position and normal around hubs, with ordinary fleet and parked shaders independent', () => {
    const rolling = fleetMaterial(true), { vertexShader: vs, fragmentShader: fs } = shader(rolling);
    assert.match(vs, /attribute vec4 aWheelMotion/);
    assert.match(vs, /v\.yz = mat2\(w\.x, w\.y, -w\.y, w\.x\)[\s\S]*if \(aHub\.w > \.5\) v\.xz/);
    assert.match(vs, /if \(aHub\.y > 0\.\) objectNormal = wheelRotate\(objectNormal\);/);
    assert.match(vs, /if \(aHub\.y > 0\.\) transformed = aHub\.xyz \+ wheelRotate\(transformed - aHub\.xyz\);/);
    assert.ok(vs.indexOf('objectNormal = wheelRotate') < vs.indexOf('#include <defaultnormal_vertex>'));
    assert.ok(vs.indexOf('transformed = aHub.xyz') < vs.indexOf('#include <project_vertex>'));
    assert.match(fs, /uSnow \* vMat\.w/);
    for (const mat of [fleetMaterial(), parkedMaterial()]) {
        assert.notEqual(mat.customProgramCacheKey(), rolling.customProgramCacheKey());
        assert.doesNotMatch(shader(mat).vertexShader, /aWheelMotion|wheelRotate/);
    }
});

test('growing a moving pool twice preserves each pose, paint, lights and signed rolling distance', t => {
    const { car, draw } = setup(t);
    const cars = Array.from({ length: 67 }, (_, i) => {
        const v = car(-28 - 0.2 * i, i % 2 ? '#ab0022' : '#116699'), u = v.userData;
        u.wheelTravel = (i - 31) * Math.PI * u._model.geo.userData.wheelRadius / 2;
        u.wheelSteer = (i % 3 - 1) * 0.27;
        u.setLights(i % 2); u.setBrake(!(i % 2));
        return v;
    });
    const pools = draw();
    assert.equal(pools.length, 1);
    const m = pools[0], { aWheelMotion, aPaint, aLB } = m.geometry.attributes;
    assert.equal(m.count, cars.length);
    assert.equal(m.geometry.attributes.aHub, cars[0].userData._model.geo.attributes.aHub);
    assert.ok(aWheelMotion.count >= cars.length);
    cars.forEach((v, i) => {
        motion(m, i, v);
        assert.equal(m.instanceMatrix.getComponent(i, 14), Math.fround(v.position.z));
        close(aPaint.getX(i), v.userData._paint.r);
        assert.equal(aLB.getX(i), i % 2); assert.equal(aLB.getY(i), 1 - i % 2);
        v.visible = i === 66;
    });
    const version = aWheelMotion.version;
    delete cars[66].userData.wheelTravel; delete cars[66].userData.wheelSteer;
    assert.equal(draw()[0], m);
    assert.equal(m.count, 1); assert.ok(aWheelMotion.version > version);
    motion(m, 0, cars[66]); // a new occupant must clear the previous pose
});

test('close, mirror and far passes keep the same wheel phase, while parked upgrades stay still', t => {
    const { scene, camera, car, draw } = setup(t);
    const idle = globalThis.requestIdleCallback;
    globalThis.requestIdleCallback = fn => fn();
    t.after(() => { if (idle) globalThis.requestIdleCallback = idle; else delete globalThis.requestIdleCallback; });
    const v = car(-6), u = v.userData;
    u.wheelTravel = -2.45; u.wheelSteer = 0.36;
    const lot = makeParkedCars([{ kind: 'sedan', x: 2, z: -6, color: '#335566' }], { city: 'seattle' });
    t.after(() => lot.userData.dispose());
    scene.add(lot);
    const parked = lot.children[0], original = parked.instanceMatrix.array.slice();
    assert.ok(!parked.geometry.attributes.aWheelMotion);
    setFleetDetail(true);
    for (const main of [true, false, true]) {
        if (main) camera.layers.enable(2); else camera.layers.disable(2);
        const pools = draw(), moving = pools.find(m => m.geometry.attributes.aWheelMotion);
        const still = pools.find(m => m.material === parkedMaterial());
        assert.equal(pools.length, 2);
        assert.equal(moving.geometry.attributes.aHub, (main ? u._model.hi : u._model.geo).attributes.aHub);
        motion(moving, 0, v);
        assert.equal(still.count, 1); assert.ok(!still.geometry.attributes.aWheelMotion);
        assert.equal(parked.instanceMatrix.array[0], 0);
    }
    camera.position.z = 100;
    const far = draw();
    assert.equal(far.length, 1);
    assert.equal(far[0].geometry.attributes.position, u._model.far.attributes.position);
    assert.equal(far[0].material, fleetMaterial());
    assert.ok(!far[0].geometry.attributes.aWheelMotion);
    assert.deepEqual(parked.instanceMatrix.array, original);
    camera.position.z = 0;
    setFleetDetail(false);
    const [near] = draw();
    assert.equal(near.geometry.attributes.position, u._model.geo.attributes.position);
    motion(near, 0, v);
});
