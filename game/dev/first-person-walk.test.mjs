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

test('the arms: hands in line with the forearm, swinging against the legs, out of sight ahead, no jumps from walk to run to stop', () => {
    const body = makeWalkBody(), rig = { position: { y: 1.65 }, traverse() {} }, cam = { parent: rig };
    const c = { x: 0, y: 0, z: 0, jumpY: 0, heading: 0, pitch: 0, vx: 0, vz: 0, vel: 0, rig, camera: cam };
    const P = body.hands.pose, last = [null, null]; let worst = 0, lowWalk = 9, highRun = -9, minDown = 9;
    const speeds = [...Array(30).fill(0), ...Array(150).fill(1.7), ...Array(120).fill(4.6), ...Array(90).fill(0)];
    for (let i = 0; i < speeds.length; i++) {
        c.vel += (speeds[i] - c.vel) * 0.2; c.vz = -c.vel; body.step(1 / 60, c);
        for (let s = 0; s < 2; s++) {
            const q = P[s];
            for (const [a, b] of [[q.x, q.y], [q.y, q.z], [q.z, q.x]]) assert.ok(Math.abs(a.dot(b)) < 1e-6, 'the hand frame is square');
            assert.ok(q.x.clone().cross(q.y).dot(q.z) > 0.999, 'x = y × z');
            if (last[s]) worst = Math.max(worst, last[s].distanceTo(q.o)); last[s] = q.o.clone();
            const down = Math.atan2(1.65 - q.o.y, Math.max(1e-3, -q.o.z)); minDown = Math.min(minDown, down);
            if (i > 100 && i < 180) lowWalk = Math.min(lowWalk, q.o.y); if (i > 240 && i < 300) highRun = Math.max(highRun, q.o.y);
        }
        if (i > 100 && i < 180) { // walking: the hand on the side of the foot that is ahead is behind the other hand
            const [lf, rf] = body.feet, d = lf.heel.z - rf.heel.z;
            if (Math.abs(d) > 0.3) assert.ok(Math.sign(P[0].o.z - P[1].o.z) === -Math.sign(d), `arms against the legs (frame ${i})`);
        }
    }
    assert.ok(worst < 4.6 / 60 * 1.5 + 0.03, `no hand jumps between frames (${worst.toFixed(3)} m)`);
    assert.ok(lowWalk > 0.65 && lowWalk < 0.9, `walking hands hang at the thighs (${lowWalk})`); assert.ok(highRun > 1 && highRun < 1.25, `running hands come up (${highRun})`);
    assert.ok(minDown > 0.8, `the hands stay out of a level look (72° lens, half 36°, the fingers ahead of the palm): at least ${(minDown * 180 / Math.PI).toFixed(0)}° below the eye line`);
});

test('seated: on a chair the soles stand on the floor under the eye, on a boat floor the hands close on what they hold', async () => {
    const THREE = await import('../vendor/three.module.min.js');
    const body = makeWalkBody(), rig = new THREE.Object3D(); rig.position.set(2, 1.2, 5);
    body.sit(0.05, { x: 2, y: 0, z: 5, heading: 0.4, seat: 0.45, pitch: -0.5, rig });
    assert.ok(body.group.visible);
    const P = body.fig.mesh.geometry.attributes.position.array; let lo = 9, hi = -9; for (let i = 1; i < P.length; i += 3) { lo = Math.min(lo, P[i]); hi = Math.max(hi, P[i]); }
    assert.ok(lo > -0.01 && lo < 0.03, `the soles on the floor (${lo})`); assert.ok(hi < 1.2 - 0.12, `under the eye (${hi})`);
    rig.position.set(0, 0.8, 0); const grips = [-1, 1].map((sx) => ({ at: new THREE.Vector3(sx * 0.28, 0.32, -0.34), axis: new THREE.Vector3(1, 0, 0), tube: 0.025 }));
    body.sit(0.05, { x: 0, y: 0, z: 0, heading: 0, seat: 0, pitch: -0.3, rig, grips });
    const H = body.hands.pose;
    for (let s = 0; s < 2; s++) assert.ok(H[s].o.distanceTo(grips[s].at) < 0.03, `hand ${s} on its grip`);
    body.idle(); body.idle(); body.idle(); assert.equal(body.group.visible, false, 'hidden once nobody seats it');
});
