// The driver's two arms never pass through each other (first-person-hands.js makeDriverHands, the cockpit's own wheel,
// selector and body): hand over hand (ten and two) and the one-hand shuffle, through slow and fast turns to full lock
// both ways and a quick keyboard reversal, at several frame rates. Hands and forearms are capsules (wrist → a little
// past the grip point, wrist → elbow), each about 0.5–1 cm fatter than the mesh; every pair across the two arms keeps
// at least MIN between them (MIN < 0: the capsules may graze where the meshes still clear).
import test from 'node:test';
import assert from 'node:assert/strict';

const ctx = new Proxy(function () {}, { get: (t, k) => k === 'measureText' ? () => ({ width: 10 }) : k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : k === 'getImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : ctx, set: () => true, apply: () => ctx });
globalThis.document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => ctx, style: {} }) }; // (the cockpit draws its gauges on a canvas: a do-nothing one here)
const THREE = await import('../vendor/three.module.min.js');
const { makeCockpit } = await import('../src/vehicle-cockpit.js');

const HAND = 0.035, FORE = 0.038, MIN = -0.02; // m: capsule radii; the least clearance between them
const v = () => new THREE.Vector3();
function segDist(p1, q1, p2, q2) {
    const d1 = v().subVectors(q1, p1), d2 = v().subVectors(q2, p2), r = v().subVectors(p1, p2), a = d1.dot(d1), e = d2.dot(d2), f = d2.dot(r), c = d1.dot(r), b = d1.dot(d2), den = a * e - b * b;
    let s = den > 1e-12 ? Math.min(1, Math.max(0, (b * f - c * e) / den)) : 0, t = (b * s + f) / e;
    if (t < 0) { t = 0; s = Math.min(1, Math.max(0, -c / a)); } else if (t > 1) { t = 1; s = Math.min(1, Math.max(0, (b - c) / a)); }
    return v().copy(p1).addScaledVector(d1, s).distanceTo(v().copy(p2).addScaledVector(d2, t));
}
const slow = (t) => t < 0.3 ? 0 : t < 2.7 ? Math.min(1, (t - 0.3) / 2.4) : t < 3.3 ? 1 : t < 5.7 ? Math.max(0, 1 - (t - 3.3) / 2.4) : 0;
const ramp = (t) => t < 0.3 ? 0 : t < 2.3 ? Math.min(1, (t - 0.3) / 1.6) : t < 2.9 ? 1 : t < 4.9 ? Math.max(0, 1 - (t - 2.9) / 1.6) : 0;
const keys = (t) => t < 0.2 ? 0 : t < 0.9 ? 1 : t < 1.6 ? -1 : t < 2.2 ? 1 : 0;
const inputs = { slow, 'slow left': (t) => -slow(t), ramp, 'ramp left': (t) => -ramp(t), keys, 'keys left': (t) => -keys(t) };
const steps = { '30 Hz': () => 1 / 30, '60 Hz': () => 1 / 60, '144 Hz': () => 1 / 144, uneven: (r) => 0.004 + 0.045 * r() };

/** least clearance (m) between the two arms over a steering history, the way player.js turns the wheel */
function clearance(style, input, step) {
    const H = makeCockpit().userData.hands; H.setStyle(style);
    const head = new THREE.Group(); head.rotation.order = 'YXZ'; head.position.set(-0.3, 1.36, -0.45);
    let sv = 0, worst = Infinity, at = '', rnd = 7; const rand = () => ((rnd = (rnd * 16807) % 2147483647) / 2147483647);
    const wr = [v(), v()], tip = [v(), v()];
    for (let t = 0; t < 8;) {
        const dt = step(rand); t += dt; sv = (sv - input(t)) * Math.exp(-6 * dt) + input(t); const A = -sv * 1.6;
        H.update(dt, A, head, 0);
        const P = H.hands.pose;
        for (const s of [0, 1]) { H.hands.wrist(P[s], wr[s], s); tip[s].subVectors(P[s].o, wr[s]).multiplyScalar(1.2).add(wr[s]); }
        const parts = (s) => [['hand', wr[s], tip[s], HAND], ['forearm', wr[s], P[s].elbow, FORE]];
        for (const [n0, a0, b0, r0] of parts(0)) for (const [n1, a1, b1, r1] of parts(1)) {
            const c = segDist(a0, b0, a1, b1) - r0 - r1; if (c < worst) { worst = c; at = `left ${n0} / right ${n1} at ${t.toFixed(2)} s, wheel ${A.toFixed(2)}`; }
        }
    }
    return { worst, at };
}
for (const style of ['ten-two', 'one-hand']) {
    test(`${style}: the hands and forearms never pass through each other`, () => {
        for (const [name, input] of Object.entries(inputs)) for (const [rate, step] of Object.entries(steps)) {
            const { worst, at } = clearance(style, input, step);
            assert.ok(worst >= MIN, `${name}, ${rate}: ${(worst * 100).toFixed(1)} cm (${at})`);
        }
    });
}
