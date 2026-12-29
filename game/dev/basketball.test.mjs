import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import { BasketballPhysics, RosettiBasketball, THROW_SPEED, BASKETBALL_STEP as STEP } from '../src/basketball.js';
import { ballOffset } from '../src/basketball-grip.js';
import { rosettiCourts } from '../src/landmarks/rosetti-courts.js';

// Use the real authored courts, the normal eye height and the player's grip.
const model = { grounds: [], cap() {}, cyl() {}, strut() {}, box() {}, geo() {}, quad() {} };
rosettiCourts(model, p => p);
const { courts } = model.basketballCourt;
const court = { ...courts.at(-1), floors: courts, hoops: courts.flatMap(c => c.hoops) };

function player(index = 2, distance = 4, pitch, yawOffset = 0) {
    const { normal: [nx, nz], rim: [x, y, z] } = court.hoops[index];
    const source = new THREE.Group(), camera = new THREE.PerspectiveCamera();
    source.position.set(7, 0.6, -23);
    source.rotation.y = 0.37;
    const base = source.localToWorld(new THREE.Vector3(x + distance * nx, court.center[1], z + distance * nz));
    const heading = Math.atan2(nx, nz) + source.rotation.y + yawOffset;
    pitch ??= Math.atan2(y - court.center[1] - 1.65, distance);
    camera.position.copy(base);
    camera.position.y += 1.65;
    camera.rotation.set(pitch, heading, 0, 'YXZ');
    const keys = new Set(), goals = [], geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(74 * 3), 3));
    const control = Object.create(RosettiBasketball.prototype);
    return Object.assign(control, {
        game: { camera, input: { take: key => keys.delete(key) }, foot: { ...base, heading } },
        offset: ballOffset(new THREE.Vector3(), pitch, 0, 0), source, keys, goals,
        physics: new BasketballPhysics(court, i => goals.push(i)), court,
        arc: new THREE.Points(geometry, new THREE.PointsMaterial()), mesh: new THREE.Object3D(),
        available: () => true, ui: {}, use: {}, dropButton: {}, help: {}, held: true, recoil: 0
    });
}

test('looking straight at each rim works from ordinary shooting distances without changing speed or steering sideways', () => {
    assert.equal(court.hoops.length, 4);
    for (let i = 0; i < court.hoops.length; i++) {
        for (const d of [2, 3, 4, 5]) {
            const c = player(i, d);
            assert.equal(c.interact(), true);
            const { x, y, z } = c.physics.vel;
            assert.ok(Math.abs(Math.hypot(x, y, z) - THROW_SPEED) < 1e-10);
            c.physics.update(1);
            c.physics.update(1);
            assert.deepEqual(c.goals, [i], 'hoop ' + i + ', distance ' + d);
        }
        const miss = player(i, 4, undefined, 0.15);
        miss.updateFoot(0);
        assert.equal(miss.aim.preview.baskets, 0);
        assert.equal(miss.arc.material.color.getHex(), 0x21d9ff);
    }
});

test('a downward rim deflection can score once, following every visible sample even if the camera moves before E', () => {
    const c = player(2, 4, 0.31);
    c.updateFoot(0);
    const { pos, dir, preview } = c.aim;
    assert.equal(c.trajectory(pos, dir), preview, 'stationary aim reuses the prediction');
    assert.equal(preview.baskets, 1);
    assert.equal(c.arc.material.color.getHex(), 0x12c83c);
    const hit = preview.impact, geometry = c.arc.geometry;
    assert.ok(Math.abs(hit.point.y - court.hoops[2].rim[1]) < 0.12);
    assert.equal(hit.sampled, false);
    assert.equal(geometry.drawRange.count, preview.points.length + 1);
    const contact = new THREE.Vector3().fromBufferAttribute(geometry.attributes.position, hit.at);
    const world = c.source.localToWorld(new THREE.Vector3().copy(hit.point));
    assert.ok(contact.distanceTo(world) < 0.00002);
    c.game.camera.position.x += 0.15;
    c.game.camera.rotation.x += 0.2;
    c.keys.add('KeyE');
    c.updateFoot(1 / 60);
    assert.equal(c.aim, null);
    assert.equal(c.arc.visible, false);
    assert.equal(c.interact(), false, 'cannot immediately pick up the departing ball');
    for (const [i, point] of preview.points.entries()) {
        if (i) c.physics.update(8 * STEP);
        assert.deepEqual(c.physics.pos, point);
    }
    assert.deepEqual(c.goals, [2]);
});

test('pickup reposes both arms on the first frame without taking another step', () => {
    const c = player();
    c.held = false;
    c.near = () => true;
    c.game.foot.carryPose = c.carryPose = () => {};
    let posed = 0;
    c.game.foot.body = { step(dt, f) {
        assert.equal(dt,0);
        assert.equal(f,c.game.foot);
        assert.ok(c.held);
        posed++;
    } };
    c.keys.add('KeyE');
    c.updateFoot(1/60);
    assert.ok(c.held && c.arc.visible);
    assert.equal(posed,1);
});

test('drop while empty-handed does not affect a later pickup, and drop and cancel both clear the preview', () => {
    const c = player();
    c.held = false;
    c.keys.add('KeyB');
    c.updateFoot(0);
    const foot = c.source.localToWorld(new THREE.Vector3(...court.center));
    Object.assign(c.game.foot, foot);
    c.game.camera.position.copy(foot);
    c.game.camera.position.y += 1.65;
    c.keys.add('KeyE');
    c.updateFoot(0);
    c.updateFoot(1 / 60);
    assert.ok(c.held && c.aim && c.arc.visible);
    c.keys.add('KeyB');
    c.updateFoot(0);
    assert.equal(c.held, false);
    assert.equal(c.physics.eligible, false);
    assert.equal(c.aim, null);
    assert.equal(c.arc.visible, false);
    assert.ok(c.interact());
    assert.ok(c.aim);
    c.cancel();
    assert.equal(c.aim, null);
    assert.equal(c.held, false);
    assert.equal(c.ui.hidden, true);
});

test('the ball misses empty space past a backboard corner and rebounds vertically on its top edge', () => {
    const hoop = { rim: [0, 3.045, 0], radius: 0.23, wire: 0.015, board: [0.25, 3.125, 0],
        normal: [-1, 0], width: 1.8, height: 1.05, thickness: 0.05 };
    const b = new BasketballPhysics({ center: [-4, 0.09, 0], hoops: [hoop] });
    b.launch({ x: 0, y: 3.75, z: 1 }, { x: 1, y: 0, z: 0 }, 8);
    b.update(0.06);
    assert.ok(b.vel.x > 0 && b.pos.x > 0.4);
    b.launch({ x: 0.25, y: 3.8, z: 0 }, { x: 0, y: -1, z: 0 }, 2);
    b.update(0.05);
    assert.ok(b.vel.y > 0 && b.vel.x === 0);
});
