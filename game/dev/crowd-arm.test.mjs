// A seated opponent's right arm (crowd.js crowdArmPoints / crowdReachBody, spots/board-hands.js crowdSeat): the board hand
// hangs from where the shader draws his shoulder, and reaching further he leans and then rises over planted feet.
import test from 'node:test';
import assert from 'node:assert/strict';
import { crowdArmPoints, crowdReachBody } from '../src/crowd.js';

const P = { x: 3, y: -0.8, z: 2, yaw: -Math.PI / 2, scale: 0.97 };

test('sitting, the shoulder is the shader\'s: 0.185 m right of the spine, 1.43 m up less the 0.45 m seat drop, scaled and turned', () => {
    const a = crowdArmPoints(P), right = [Math.cos(P.yaw), -Math.sin(P.yaw)];
    assert.ok(Math.abs(a.shoulder.x - (P.x + right[0] * 0.185 * P.scale)) < 1e-9 && Math.abs(a.shoulder.z - (P.z + right[1] * 0.185 * P.scale)) < 1e-9);
    assert.ok(Math.abs(a.shoulder.y - (P.y + (1.43 - 0.45) * P.scale)) < 1e-9);
    assert.ok(a.elbow.y < a.shoulder.y - 0.25 && a.wrist.y < a.elbow.y + 0.05, 'the arm hangs to the elbow, the forearm forward on the thigh');
    const b = crowdReachBody(0); assert.deepEqual([b.lean, b.hip, b.slide], [0, 1.5, 0]); assert.ok(Math.abs(b.drop - 0.45) < 1e-9);
});

test('reaching further he leans, then rises: the shoulder only comes forward, the feet stay planted and above the ground', () => {
    const fwd = [-Math.sin(P.yaw), -Math.cos(P.yaw)]; let last = -1;
    for (let e = 0; e <= 1.0001; e += 0.02) {
        const b = crowdReachBody(e), s = crowdArmPoints(P, b).shoulder, f = (s.x - P.x) * fwd[0] + (s.z - P.z) * fwd[1];
        assert.ok(f >= last - 1e-9, `the shoulder goes back at ${e.toFixed(2)}`); last = f;
        assert.ok(Math.abs(b.slide + 0.4 * Math.sin(b.hip) - 0.4 * Math.sin(1.5)) < 1e-9, 'the feet stay where they were');
        assert.ok(0.4 - b.drop - 0.4 * Math.cos(b.hip) >= -0.079, 'the feet are not pushed into the ground');
    }
    assert.ok(last > 0.55, `at full stretch the shoulder is ${last.toFixed(2)} m forward`);
});
