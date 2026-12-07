// The dice of the backgammon table (game/src/spots/dice-throw.js, backgammon-game.js): whatever the hand's throw and
// the tumble, a die comes to rest with the face the engine rolled on top where it was meant to, inside the board, and
// the whole roll (take, shake, throw) stays within 0.9 s.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import { faceUp, tumble, topFace, HAND_ROLL, shakeKnocks, throwPath, pathAt } from '../src/spots/dice-throw.js';

let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

test('a die lies with the rolled face up, turned any way about the vertical', () => {
    for (let v = 1; v <= 6; v++) for (let k = 0; k < 24; k++) assert.equal(topFace(faceUp(v, rnd() * Math.PI * 2)), v);
});

test('the tumble dies away to the rolled face at the landing, whatever the spin', () => {
    for (let v = 1; v <= 6; v++) for (let k = 0; k < 200; k++) {
        const q1 = faceUp(v, rnd() * Math.PI * 2), spin = [0, 1, 2].map(() => (rnd() - 0.5) * 30);
        const end = tumble(q1, spin, 1);
        assert.equal(topFace(end), v, `value ${v}, spin ${spin}`);
        assert.ok(Math.abs(end.dot(q1)) > 1 - 1e-9, 'the last frame is the resting pose itself');
    }
    // (in the air it really tumbles: halfway the face up is often another one)
    let other = 0; for (let k = 0; k < 200; k++) { const v = 1 + (k % 6); if (topFace(tumble(faceUp(v, 0), [9, -7, 11].map((s) => s * (0.5 + rnd())), 0.4)) !== v) other++; }
    assert.ok(other > 60, `tumbling: ${other} of 200 show another face halfway`);
});

test('the hand takes, shakes and throws the dice within 0.9 s, knocking on its beats', () => {
    assert.ok(HAND_ROLL.grab < HAND_ROLL.release);
    assert.ok(HAND_ROLL.release + HAND_ROLL.flight + HAND_ROLL.second <= 0.9 + 1e-9);
    const k = shakeKnocks(); assert.equal(k.length, HAND_ROLL.beats);
    for (const t of k) assert.ok(t > HAND_ROLL.grab && t < HAND_ROLL.release);
});

test('a thrown die falls, bounces (off the wall or on) and stops where it was meant to, never below the board or through the wall', () => {
    const restY = 0.014;
    for (let k = 0; k < 200; k++) {
        const who = k % 2 ? 1 : -1, wall = k % 4 < 2 ? who * 0.305 : null;
        const p0 = new THREE.Vector3(who * (0.15 + rnd() * 0.05), 0.06 + rnd() * 0.03, who * (0.25 + rnd() * 0.05));
        const p1 = new THREE.Vector3(who * (0.085 + rnd() * 0.15), restY, (rnd() - 0.5) * 0.09);
        const path = throwPath(p0, p1, wall), q = new THREE.Vector3();
        assert.ok(pathAt(path, 0, q).distanceTo(p0) < 1e-9, 'it leaves the hand');
        assert.ok(pathAt(path, 1, q).distanceTo(p1) < 1e-9, 'it ends on its resting place');
        for (let u = 0; u <= 1; u += 0.01) { pathAt(path, u, q); assert.ok(q.y >= restY - 1e-9, `below the board at ${u}`); assert.ok(Math.abs(q.x) <= 0.305 + 1e-9, `through the wall at ${u}`); }
        for (const b of path.bounces) assert.ok(Math.abs(pathAt(path, b, q).y - restY) < 1e-9, 'it touches the board where it bounces');
        if (wall !== null) assert.ok(Math.abs(pathAt(path, path.bounces[1], q).x - wall) < 1e-9, 'it reaches the wall');
    }
});
