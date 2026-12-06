// A car's pose from the ground under its wheels (game/src/car-pose.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { groundPose, poseQuaternion, easePose, wheelPoints } from '../src/car-pose.js';

const rot = (q, v) => { // v rotated by the quaternion q = [x, y, z, w]
    const [x, y, z, w] = q, [vx, vy, vz] = v, tx = 2 * (y * vz - z * vy), ty = 2 * (z * vx - x * vz), tz = 2 * (x * vy - y * vx);
    return [vx + w * tx + (y * tz - z * ty), vy + w * ty + (z * tx - x * tz), vz + w * tz + (x * ty - y * tx)];
};
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg || ''} ${a} vs ${b}`);
/** the four wheel contact points of a model posed at (x, y, z) with q */
const wheels = (x, y, z, q, wb, tr) => [[-tr / 2, 0, -wb / 2], [tr / 2, 0, -wb / 2], [-tr / 2, 0, wb / 2], [tr / 2, 0, wb / 2]].map((p) => { const r = rot(q, p); return [x + r[0], y + r[1], z + r[2]]; });

test('flat ground: no lean, the height of the ground', () => {
    const p = groundPose(() => 3.2, 10, -4, 0.7);
    near(p.y, 3.2, 1e-12); near(p.pitch, 0, 1e-12); near(p.roll, 0, 1e-12); assert.equal(p.known, true);
    const q = poseQuaternion(0.7, p.a, p.b), up = rot(q, [0, 1, 0]);
    near(up[1], 1, 1e-12);
    const f = rot(q, [0, 0, -1]); near(f[0], -Math.sin(0.7), 1e-12); near(f[2], -Math.cos(0.7), 1e-12);
});

test('a plane: all four wheels touch it and the up axis is its normal, at any heading', () => {
    const gx = 0.09, gz = -0.05, plane = (x, z) => 1 + gx * x + gz * z, { wheelbase, track } = wheelPoints(4.5, 1.8);
    const nl = Math.hypot(gx, 1, gz), n = [-gx / nl, 1 / nl, -gz / nl];
    for (const yaw of [0, 0.4, Math.PI / 2, 2.1, Math.PI, -1.3]) {
        const p = groundPose(plane, 12, 7, yaw, { wheelbase, track }), q = poseQuaternion(yaw, p.a, p.b);
        near(p.y, plane(12, 7), 1e-9); near(p.twist, 0, 1e-12);
        for (const w of wheels(12, p.y, 7, q, wheelbase, track)) near(w[1], plane(w[0], w[2]), 0.004, 'wheel on the plane at yaw ' + yaw);
        const up = rot(q, [0, 1, 0]); for (let i = 0; i < 3; i++) near(up[i], n[i], 1e-9, 'normal');
        near(Math.hypot(...q), 1, 1e-12, 'unit quaternion');
    }
});

test('pitch and roll have the signs of the street: nose up a rise, right side up a camber', () => {
    const up = groundPose((x, z) => -0.1 * z, 0, 0, 0); // faces −z, the ground rises toward −z
    assert.ok(up.pitch > 0 && Math.abs(up.roll) < 1e-12); near(up.pitch, Math.atan(0.1), 1e-12);
    const down = groundPose((x, z) => -0.1 * z, 0, 0, Math.PI); near(down.pitch, -Math.atan(0.1), 1e-12);
    const camber = groundPose((x) => 0.05 * x, 0, 0, 0); assert.ok(camber.roll > 0 && Math.abs(camber.pitch) < 1e-12);
    const nose = rot(poseQuaternion(0, up.a, up.b), [0, 0, -1]); assert.ok(nose[1] > 0, 'the nose points up the hill');
});

test('a change of gradient: the car bridges it on the mean plane, wheels within the sag', () => {
    const crest = (x, z) => (z < 0 ? -0.08 * z : 0), { wheelbase, track } = wheelPoints(4.5, 1.8);
    const p = groundPose(crest, 0, 0, 0, { wheelbase, track });
    near(p.pitch, Math.atan(0.04), 1e-9); near(p.twist, 0, 1e-12);
    for (const w of wheels(0, p.y, 0, poseQuaternion(0, p.a, p.b), wheelbase, track)) near(w[1], crest(w[0], w[2]), 0.01);
});

test('a wheel with no ground under it leans on its axle, then on the centre; nothing known: flat', () => {
    const half = (x, z) => (x > 0.2 ? null : 2 - 0.1 * z); // no surface under the right wheels
    const p = groundPose(half, 0, 0, 0); near(p.pitch, Math.atan(0.1), 1e-9); near(p.roll, 0, 1e-12); near(p.y, 2, 1e-9);
    const none = groundPose(() => null, 0, 0, 0); assert.equal(none.known, false); assert.equal(none.pitch, 0);
    const nan = groundPose((x, z) => (z < 0 ? NaN : 1), 0, 0, 0); assert.equal(nan.known, true); near(nan.y, 1, 1e-12); near(nan.pitch, 0, 1e-12);
});

test('a moving car eases its lean into a kink, keeps the height of its ground, and rolls a kerb as a short ramp', () => {
    const s = easePose({}, { y: 1, a: 0, b: 0 }, 1 / 60); assert.equal(s.y, 1);
    easePose(s, { y: 1.13, a: 0.1, b: 0 }, 1 / 60);
    assert.equal(s.y, 1.13); assert.ok(s.a > 0 && s.a < 0.1);
    for (let i = 0; i < 60; i++) easePose(s, { y: 1.13, a: 0.1, b: 0 }, 1 / 60);
    near(s.a, 0.1, 1e-6);
    // a 0.13 m kerb across the path: with a contact patch the pose changes in steps no larger than a third of it
    const kerb = (x, z) => (z < 0 ? 0.13 : 0); let prev = null, worst = 0;
    for (let z = 3; z > -3; z -= 0.02) { const p = groundPose(kerb, 0, z, 0, { wheelbase: 2.6, track: 1.5, patch: 0.5 }); if (prev !== null) worst = Math.max(worst, Math.abs(p.y - prev)); prev = p.y; }
    assert.ok(worst <= 0.13 / 2 / 3 + 1e-9, 'steps of ' + worst);
});
