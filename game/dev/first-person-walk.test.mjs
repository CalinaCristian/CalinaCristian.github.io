// The walker's own body (game/src/first-person-walk.js): the step cycle keeps a standing foot still on the ground.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import { PLAYER_BODY } from '../src/first-person-body.js';
import { footAt, GAIT, makeWalkBody } from '../src/first-person-walk.js';
import { FIGURE } from '../src/first-person-figure.js';
import { OnFootController } from '../src/onfoot.js';
import { LocalWalker } from '../src/spots/walker.js';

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

function lookingDown(speed) {
    const body = makeWalkBody(), rig = new THREE.Group(), camera = new THREE.PerspectiveCamera();
    rig.add(camera);
    const walker = { x: 0, y: 0, z: 0, jumpY: 0, pitch: -1.3, heading: 0, vx: 0, vz: -speed, vel: speed, rig, camera };
    // Read the emitted shoes. The IK solver can move them away from their requested targets.
    const { position, color } = body.fig.mesh.geometry.attributes;
    const sole = new THREE.Color(PLAYER_BODY.sole).getHex(), c = new THREE.Color(), vertices = [];
    for (let i = 0; i < color.count; i++) if (c.fromBufferAttribute(color, i).getHex() === sole) vertices.push(i);
    assert.ok(vertices.length);
    return { body, walker, position, vertices };
}

test('downward view leaves the shoes and relaxed hands visible at rest and the chest low during a sprint', () => {
    const { body, walker, position, vertices } = lookingDown(0);
    const { camera, rig } = walker;
    camera.fov = 72; camera.aspect = 1.5; camera.near = 0.2; camera.updateProjectionMatrix();
    const eye = new THREE.Vector3(), v = new THREE.Vector3(), ray = new THREE.Raycaster();
    const color = body.fig.mesh.geometry.attributes.color, rgb = new THREE.Color(), jacket = new THREE.Color(PLAYER_BODY.jacket);
    const checkView = () => {
        rig.position.y = 1.65 + body.bob; rig.rotation.x = walker.pitch;
        rig.updateMatrixWorld(true); body.group.updateMatrixWorld(true); camera.getWorldPosition(eye);
        for (let i = 0; i < position.count; i++) {
            if (rgb.fromBufferAttribute(color, i).getHex() !== jacket.getHex()) continue;
            v.fromBufferAttribute(position, i).project(camera);
            assert.ok(v.y < -0.55, 'jacket stays in the bottom quarter of the view');
        }
    };
    body.step(0, walker, 1.65); checkView();
    for (const [side, f] of body.feet.entries()) {
        // Ray against the rendered mesh, so a knee masking the toe fails this
        // even if the requested heel and toe positions are correct.
        const toe = f.heel.clone().addScaledVector(f.dir, 0.21).addScaledVector(f.up, 0.042);
        ray.set(eye, v.subVectors(toe, eye).normalize());
        const hit = ray.intersectObject(body.fig.mesh, false)[0];
        assert.ok(hit && hit.point.distanceTo(toe) < 0.02, 'toe box is visible');
        const hand = body.hands.pose[side].o;
        ray.set(eye, v.subVectors(hand, eye).normalize());
        const nearest = ray.intersectObjects(body.group.children, false)[0];
        assert.equal(nearest?.object.name, 'walker-hands');
        const local = nearest.face.a - body.hands.SIDE * side;
        assert.ok(local >= 0 && local < body.hands.skin.pos.length / 3, 'the ray reaches the bare hand before any clothing');
    }
    walker.vel = 4.6; walker.vz = -walker.vel;
    const dt = GAIT.cycle(walker.vel) / walker.vel / 32;
    let left = 0, right = 0;
    for (let i = 0; i < 96; i++) {
        body.step(dt, walker, 1.65);
        if (i < 64) continue;
        checkView();
        const delta = body.fig.shoulder[0].z - body.fig.shoulder[1].z;
        left = Math.min(left, delta); right = Math.max(right, delta);
        for (const [side, q] of body.hands.pose.entries()) {
            const wrist = body.hands.wrist(q, v, side);
            const bend = q.shoulder.clone().sub(q.elbow).angleTo(wrist.sub(q.elbow));
            assert.ok(bend > 1.18 && bend < 2.05, 'runner keeps a bent elbow');
        }
    }
    assert.ok(left < -0.035 && right > 0.035, 'the shoulders rotate through the stride');
    const soles = vertices.map(i => v.fromBufferAttribute(position, i).clone());
    walker.pitch = 0; body.step(0, walker, 1.65);
    for (const [i, vertex] of vertices.entries()) {
        assert.ok(v.fromBufferAttribute(position, vertex).distanceTo(soles[i]) < 0.001, 'looking up leaves the soles in place');
    }
});

const directions = [
    ['forward', 0, -1], ['backward', 0, 1], ['left', -1, 0], ['right', 1, 0],
    ['diagonally forward', Math.SQRT1_2, -Math.SQRT1_2], ['diagonally backward', -Math.SQRT1_2, Math.SQRT1_2],
];
for (const [name, dx, dz] of directions) for (const speed of [1.7, 4.6, 6.4]) test(`looking down while moving ${name} at ${speed} m/s keeps both soles planted through stance and hips level`, () => {
    const { body, walker, position, vertices } = lookingDown(speed);
    walker.vx = speed * dx; walker.vz = speed * dz;
    const samples = 80, dt = GAIT.cycle(speed) / speed / samples, duty = GAIT.duty(speed, dx, dz);
    const lift = [0, 0], contact = [0, 0], last = new Map();
    let steps = 0, planted = 0;
    for (let k = 0; k < 3 * samples; k++) {
        walker.x += walker.vx * dt; walker.z += walker.vz * dt;
        const step = body.step(dt, walker, 1.65);
        if (k < 2 * samples) continue; // allow start-up and the transition to running to settle
        if (step) steps++;
        const [left, right] = body.fig.hip;
        assert.ok(Math.abs(left.y - right.y) < 0.006, 'hip height difference under 6 mm');
        assert.ok(Math.abs(left.distanceTo(right) - 0.19) < 0.001, 'both hips use the same pelvis axis');
        const bottom = [Infinity, Infinity];
        for (const i of vertices) {
            const side = position.getX(i) < 0 ? 0 : 1, y = position.getY(i);
            assert.ok(Math.abs(position.getX(i)) > 0.03, 'the shoes clear each other during the swing');
            bottom[side] = Math.min(bottom[side], y);
            if (Math.abs(y) < 1e-6) {
                const x = body.group.position.x + position.getX(i), z = body.group.position.z + position.getZ(i);
                const prev = last.get(i);
                if (prev) {
                    assert.ok(Math.hypot(x - prev.x, z - prev.z) < 0.001, 'a planted sole vertex stays still in world space');
                    planted++;
                }
                last.set(i, { x, z });
            } else last.delete(i);
        }
        for (let s = 0; s < 2; s++) {
            const phase = (body.phase + s * 0.5) % 1;
            assert.ok(bottom[s] >= -0.001, 'the toe never penetrates the floor');
            if (phase < duty) {
                assert.ok(bottom[s] < 0.001, `sole ${s} is grounded at phase ${phase}`);
                contact[s]++;
            } else lift[s] = Math.max(lift[s], bottom[s]);
        }
    }
    assert.equal(steps, 2);
    assert.ok(planted > 0, 'at least one sole vertex stayed in contact over consecutive samples');
    for (let s = 0; s < 2; s++) {
        assert.ok(contact[s] >= Math.floor(samples * duty));
        assert.ok(lift[s] > 0.03 && lift[s] < 0.30, 'the foot clears the ground on the return swing');
    }
});

test('reversing without stopping switches which way the landing shoe reaches', () => {
    const speed = 4.6, { body, walker, position, vertices } = lookingDown(speed);
    const samples = 60, dt = GAIT.cycle(speed) / speed / samples;
    body.step(dt, walker, 1.65);
    for (const direction of [-1, 1]) {
        walker.vz = direction * speed;
        for (let i = 0; i < 2 * samples; i++) body.step(dt, walker, 1.65);
        const heelZ = Math.max(...vertices.filter(i => position.getX(i) < 0).map(i => position.getZ(i)));
        assert.ok((heelZ - body.fig.hip[0].z) * direction > 0.1, 'left heel lands in the direction of travel');
    }
});

for (const Walker of [OnFootController, LocalWalker]) test(`${Walker.name} camera follows the same stride through walk, run and walk`, () => {
    let dy = 1000, peak = 0, steps = 0, sounds = 0;
    const input = { keys: new Set(['KeyW']), takeLook: () => ({ dx: 0, dy }), take: () => false };
    const camera = new THREE.PerspectiveCamera(), scene = new THREE.Scene();
    const c = new Walker({ scene, camera, input, audio: { blip() { sounds++; } } });
    c.enter(0, 0);
    for (let i = 0; i < 240; i++) {
        input.shift = i >= 60 && i < 180;
        const previous = c.rig.position.y, phase = c.body.phase;
        c.update(1 / 60); dy = 0;
        if ((phase < 0.5) !== (c.body.phase < 0.5)) steps++;
        assert.equal(camera.parent, c.rig);
        assert.equal(c.rig.rotation.x, -1.3);
        assert.ok(Math.abs(c.rig.position.y - 1.65 - c.body.bob) < 1e-9);
        assert.ok(Math.abs(c.rig.position.y - previous) < 0.007, 'no abrupt vertical step during changes of pace');
        peak = Math.max(peak, Math.abs(c.body.bob));
    }
    assert.ok(peak > 0.01 && peak <= 0.0151);
    assert.equal(sounds, steps, 'one footstep sound per landing');
    c.x += 0.15; c.place();
    assert.equal(c.body.group.position.x, c.rig.position.x, 'crowd displacement moves the body with the camera');
    c.teleport(3, -2);
    assert.equal(c.body.phase, 0);
    assert.equal(c.rig.position.y, 1.65);
});

test('seated: on a chair the soles stand on the floor under the eye, on a boat floor the hands close on what they hold', () => {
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
