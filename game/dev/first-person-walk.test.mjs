// The walker's own body (game/src/first-person-walk.js): the step cycle keeps a standing foot still on the ground.
import test from 'node:test';
import assert from 'node:assert/strict';
import { footAt, GAIT, makeWalkBody } from '../src/first-person-walk.js';
import { FIGURE } from '../src/first-person-figure.js';

test('a standing foot does not slide: its point on the ground goes back as fast as the walker goes forward', () => {
    for (const v of [0.8, 1.7, 3, 4.6]) {
        const L = GAIT.cycle(v), duty = GAIT.duty(v), a = {}, b = {};
        for (let p = 0.01; p < duty - 0.02; p += 0.01) {
            footAt(p, v, a); footAt(p + 0.01, v, b);
            assert.ok(Math.abs((a.ground - b.ground) - 0.01 * L) < 1e-9, `speed ${v}, phase ${p}`);
            assert.ok(a.y >= 0 && a.y < FIGURE.ball, 'on the ground or rolling onto the toes');
        }
        let top = 0; for (let p = duty; p < 1; p += 0.01) top = Math.max(top, footAt(p, v, a).y);
        assert.ok(top > 0.05 && top < 0.4, `the swinging foot lifts (${top})`);
        const end = footAt(0.9999, v, {}), start = footAt(0, v, {}); assert.ok(Math.abs(end.z - start.z) < 0.02 && Math.abs(end.y - start.y) < 0.02, 'the cycle closes');
    }
});

test('the body follows a walker: under the eye, turned with the heading, hidden when the walker is not in control', () => {
    const body = makeWalkBody(), rig = { position: { y: 1.65 } }, cam = { parent: rig };
    const c = { x: 3, y: 0, z: -7, jumpY: 0, heading: 0.7, pitch: -0.9, vx: 0, vz: 0, vel: 0, rig, camera: cam };
    rig.traverse = () => {}; body.step(0.05, c);
    assert.ok(body.group.visible); assert.equal(body.group.position.x, 3); assert.equal(body.group.position.z, -7); assert.ok(Math.abs(body.group.rotation.y - 0.7) < 1e-9);
    const P = body.fig.mesh.geometry.attributes.position.array; let lo = 9, hi = -9; for (let i = 1; i < P.length; i += 3) { lo = Math.min(lo, P[i]); hi = Math.max(hi, P[i]); }
    assert.ok(lo > -0.01 && lo < 0.02, `the soles stand on the ground (${lo})`); assert.ok(hi < 1.65 - 0.12, `the body ends under the eye (${hi})`);
    const before = body.phase; c.vel = 1.7; c.vx = -Math.sin(0.7) * 1.7; c.vz = -Math.cos(0.7) * 1.7; for (let i = 0; i < 20; i++) body.step(0.05, c);
    assert.ok(Math.abs(((body.phase - before + 1) % 1) - (1.7 / GAIT.cycle(1.7)) % 1) < 1e-6, 'one second of walking advances the cycle by the distance walked');
    body.idle(); assert.equal(body.group.visible, false);
    cam.parent = null; body.step(0.05, c); assert.equal(body.group.visible, false, 'hidden while the camera is away from the eye');
});
