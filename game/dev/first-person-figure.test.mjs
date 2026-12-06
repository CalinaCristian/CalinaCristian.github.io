// The rider's body on a rented bike (game/src/first-person-figure.js): feet on the pedals at every crank angle, legs of
// fixed length, a foot on the ground when the bike stands.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import { makeRider, FIGURE } from '../src/first-person-figure.js';

const CRANK = [0.32, 0.02], R = 0.14, eye = new THREE.Vector3(0, 1.62, 0.12);
const TORSO = 8 * 12 + 1, LEG = 7 * 8, SHOE = 5 * 8 + 2, SIDE = LEG + SHOE + 8;
const centre = (P, v0, n) => { const c = [0, 0, 0]; for (let v = v0; v < v0 + n; v++) for (let k = 0; k < 3; k++) c[k] += P[v * 3 + k] / n; return c; };
const lowest = (P, v0, n) => { let y = 9; for (let v = v0; v < v0 + n; v++) y = Math.min(y, P[v * 3 + 1]); return y; };

test('the feet stay on the pedals round the whole crank turn and the legs keep their length', () => {
    const r = makeRider({ crank: CRANK, crankR: R, saddle: [0.955, 0.22] }), P = r.mesh.geometry.attributes.position.array;
    for (let k = 0; k < 16; k++) {
        const a = -k * Math.PI / 8; r.update(0.05, a, eye, false);
        for (let s = 0; s < 2; s++) {
            const sx = s ? 1 : -1, b = TORSO + s * SIDE, pedal = [sx * 0.18, CRANK[0] + sx * R * Math.cos(a), CRANK[1] + sx * R * Math.sin(a)];
            const ball = centre(P, b + LEG + 3 * 8, 8); // the shoe's ring over the ball of the foot
            assert.ok(Math.hypot(ball[0] - pedal[0], ball[2] - pedal[2]) < 0.06 && ball[1] - pedal[1] > 0 && ball[1] - pedal[1] < 0.07, `foot ${s} off its pedal at ${k}: ${ball} vs ${pedal}`);
            const hip = centre(P, b, 8), knee = centre(P, b + 3 * 8, 8), ankle = centre(P, b + 6 * 8, 8);
            assert.ok(Math.abs(Math.hypot(...hip.map((v, i) => v - knee[i])) - FIGURE.thigh) < 0.02, 'thigh length');
            assert.ok(Math.abs(Math.hypot(...knee.map((v, i) => v - ankle[i])) - FIGURE.shin) < 0.02, 'shin length');
            assert.ok(knee[2] < hip[2] && knee[1] > ankle[1], 'the knee is ahead of the hip and above the ankle');
        }
    }
});

test('still cranks give still legs; a standing bike puts the left foot on the ground', () => {
    const r = makeRider({ crank: CRANK, crankR: R, saddle: [0.955, 0.22] }), P = r.mesh.geometry.attributes.position.array;
    r.update(0.05, -1, eye, false); const before = Float32Array.from(P); r.update(0.05, -1, eye, false);
    for (let i = 0; i < P.length; i++) assert.ok(Math.abs(P[i] - before[i]) < 1e-6);
    for (let i = 0; i < 80; i++) r.update(0.05, -1, eye, true);
    const left = TORSO + LEG, right = TORSO + SIDE + LEG;
    assert.ok(lowest(P, left, SHOE) > -0.01 && lowest(P, left, SHOE) < 0.03, `left foot at ${lowest(P, left, SHOE)}`);
    assert.ok(centre(P, left, SHOE)[0] < -0.24, 'beside the bike');
    assert.ok(lowest(P, right, SHOE) > 0.15, 'the right foot stays on its pedal');
    for (let i = 0; i < 80; i++) r.update(0.05, -1, eye, false);
    assert.ok(lowest(P, left, SHOE) > 0.15, 'back on the pedal when the bike moves off');
});
