// The driver's hands on the rim (first-person-hands.js rimGrips): ten and two = hand over hand at a big turn, never both
// hands off; one hand = the left hand alone shuffles round the rim, the right one never leaves the gear selector; every
// grip within reach, home again when the wheel is straight, the same for the same steering history.
import test from 'node:test';
import assert from 'node:assert/strict';
import { rimGrips, REGRIP, steerWheel } from '../src/first-person-hands.js';

const damp = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt);
/** step a rimGrips through a steering input over time the way player.js turns the wheel; check every step */
function drive(style, input, { end = 6, dt = () => 1 / 60, seed = 1 } = {}) {
    const G = rimGrips(style); let sv = 0, t = 0, moves = 0, both = 0, maxOut = 0, rightOff = 0, regrips = 0, maxA = 0; const log = [];
    const lo = style === 'one-hand' ? REGRIP.one.lo : REGRIP.lo, hi = style === 'one-hand' ? REGRIP.one.hi : REGRIP.hi;
    let rnd = seed; const rand = () => ((rnd = (rnd * 16807) % 2147483647) / 2147483647);
    const modes = () => G.hands.map((h) => h.mode).join();
    let last = modes();
    while (t < end) {
        const d = dt(rand); t += d; sv = damp(sv, input(t, rand), 6, d); const A = -sv * 1.6;
        G.step(d, A);
        const off = G.hands.filter((h) => h.mode !== 'hold').length; if (off > 1) both++;
        if (G.hands[1].mode !== 'rest') rightOff++;
        maxA = Math.max(maxA, Math.abs(A));
        for (const h of G.hands) if (h.mode === 'hold') {
            const s = G.sOf(h.side, h.g + A); maxOut = Math.max(maxOut, lo - s, s - hi);
        }
        const m = modes(); if (m !== last) { moves++; if (G.hands[0].mode === 'move' && Math.abs(A) > 0.3) regrips++; last = m; } log.push([t, A, G.hands.map((h) => h.mode + h.g.toFixed(4)).join()]);
    }
    return { G, moves, both, maxOut, rightOff, regrips, log };
}
const ramp = (t) => t < 0.3 ? 0 : t < 2.3 ? Math.min(1, (t - 0.3) / 1.6) : t < 2.9 ? 1 : t < 4.9 ? Math.max(0, 1 - (t - 2.9) / 1.6) : 0;
const keys = (t) => t < 0.2 ? 0 : t < 0.9 ? 1 : t < 1.6 ? -1 : t < 2.2 ? 1 : 0;
const wild = (t, r) => Math.sin(t * 3.1) * Math.sign(Math.sin(t * 0.7 + 1)) * (t < 7 ? 1 : 0);

const inputs = [['ramp', ramp], ['keys', keys], ['wild', wild], ['left', (t) => -ramp(t)]];
const steps = [() => 1 / 30, () => 1 / 60, () => 1 / 144, (r) => 0.004 + 0.045 * r()];
test('ten-two: never both hands off the rim', () => {
    for (const [name, inp] of inputs) for (const step of steps) assert.equal(drive('ten-two', inp, { end: 9, dt: step }).both, 0, `${name}: both hands off at once`);
});
test('one-hand: the right hand never leaves the gear selector, the left one steers alone', () => {
    for (const [name, inp] of inputs) for (const step of steps) {
        const R = drive('one-hand', inp, { end: 9, dt: step });
        assert.equal(R.rightOff, 0, `${name}: the right hand left the selector`);
    }
});
test('one-hand: the left hand lets go and grips again on the way to full lock, both ways', () => {
    for (const inp of [ramp, (t) => -ramp(t)]) assert.ok(drive('one-hand', inp, { end: 9 }).regrips >= 1, 'a regrip near full lock');
});
for (const style of ['ten-two', 'one-hand']) {
    test(`${style}: every grip within reach`, () => {
        for (const [name, inp] of inputs) {
            for (const step of steps) {
                const R = drive(style, inp, { end: 9, dt: step });
                assert.ok(R.maxOut <= REGRIP.over + 1e-9, `${name}: a grip ${R.maxOut.toFixed(3)} rad past its reach`);
            }
        }
    });
    test(`${style}: hand over hand at full lock, home again when the wheel is straight`, () => {
        for (const inp of [ramp, (t) => -ramp(t), keys]) {
            const R = drive(style, inp, { end: 9 });
            assert.ok(R.moves >= 2, 'the hands change grip during a turn to full lock');
            if (style === 'one-hand') assert.ok(Math.abs(R.G.hands[0].home - Math.PI / 2) < 1e-9, 'the left hand\'s home is twelve');
            const [L, Rt] = R.G.hands;
            assert.equal(L.mode, 'hold'); assert.ok(Math.abs(L.g - L.home) < 1e-6, `left hand home (${L.g})`);
            if (style === 'ten-two') { assert.equal(Rt.mode, 'hold'); assert.ok(Math.abs(Rt.g - Rt.home) < 1e-6, `right hand home (${Rt.g})`); }
            else assert.equal(Rt.mode, 'rest', 'the right hand back on the selector');
        }
    });
    test(`${style}: small corrections never move a grip`, () => {
        const R = drive(style, (t) => 0.25 * Math.sin(t * 4), { end: 8 });
        assert.equal(R.moves, 0);
    });
    test(`${style}: the same steering history gives the same hands`, () => {
        const a = drive(style, wild, { end: 8 }).log, b = drive(style, wild, { end: 8 }).log;
        assert.deepEqual(a, b);
    });
}

// small quick corrections through the cockpit's wheel (steerWheel, as player.js turns it): the one-hand driver's left
// fist rides the rim near twelve and never lets go; no hand moves faster than a hand does
const taps = (len, gap, sign) => (t) => { const p = (t - 0.2) % (len + gap); return t > 0.2 && p < len ? sign : 0; };
const small = {
    'left taps 0.1 s': taps(0.1, 0.3, -1), 'left taps 0.15 s': taps(0.15, 0.25, -1), 'left taps 0.25 s': taps(0.25, 0.6, -1),
    'right taps 0.1 s': taps(0.1, 0.3, 1), 'right taps 0.25 s': taps(0.25, 0.6, 1),
    'left-right taps': (t) => t < 0.2 ? 0 : [-1, 0, 1, 0][Math.floor((t - 0.2) / 0.18) % 4],
    'stick nudges ±25°': (t) => 0.27 * Math.sin(t * 7) * (Math.sin(t * 1.3) > -0.3 ? 1 : -0.5),
    'stick jitter': (t, r) => 0.27 * (2 * r() - 1),
};
const rates = { '30 Hz': () => 1 / 30, '60 Hz': () => 1 / 60, '144 Hz': () => 1 / 144, uneven: (r) => 0.004 + 0.045 * r() };
function corrections(style, input, step, scale = 1) {
    const G = rimGrips(style), W = steerWheel(); let rnd = 3, t = 0, A = 0, maxOff = 0, lets = 0, speed = 0; const prev = [null, null], st = {};
    const rand = () => ((rnd = (rnd * 16807) % 2147483647) / 2147483647);
    while (t < 8) {
        const dt = step(rand); t += dt; A = W.step(dt, input(t, rand), scale); G.step(dt, A);
        const L = G.hands[0]; if (L.mode !== 'hold') lets++; else maxOff = Math.max(maxOff, Math.abs(G.sOf(0, L.g + A) - Math.PI / 2));
        for (const side of [0, 1]) { G.pose(side, A, st); if (prev[side] !== null && dt > 0) speed = Math.max(speed, Math.abs(st.psi - prev[side]) / dt); prev[side] = st.psi; }
    }
    return { G, maxOff, lets, speed };
}
test('one-hand: small quick corrections keep the left fist on the rim near twelve', () => {
    for (const [name, input] of Object.entries(small)) for (const [rate, step] of Object.entries(rates)) for (const scale of [1, 0.5]) {
        const R = corrections('one-hand', input, step, scale);
        assert.equal(R.lets, 0, `${name}, ${rate}: the left hand let go`);
        assert.ok(R.maxOff < 0.7, `${name}, ${rate}: the left hand ${R.maxOff.toFixed(2)} rad from twelve`);
        assert.ok(Math.abs(R.G.hands[0].g - R.G.hands[0].home) < 0.35, `${name}, ${rate}: the left grip moved round the rim`);
        assert.equal(R.G.hands[1].mode, 'rest', `${name}, ${rate}: the right hand left the selector`);
        assert.ok(R.speed < 4, `${name}, ${rate}: a hand at ${R.speed.toFixed(1)} rad/s round the rim`);
    }
});
test('one-hand: a held turn to full lock still shuffles, no hand faster than a hand moves', () => {
    for (const sign of [1, -1]) for (const [rate, step] of Object.entries(rates)) {
        const R = corrections('one-hand', (t) => t > 0.2 && t < 3 ? sign : 0, step);
        assert.ok(R.G.hands[0].mode === 'hold' && Math.abs(R.G.hands[0].g - R.G.hands[0].home) < 1e-6, `${rate}: back at twelve`);
        assert.ok(R.speed < 8, `${rate}: a hand at ${R.speed.toFixed(1)} rad/s round the rim (≈ ${(R.speed * 0.178).toFixed(2)} m/s)`);
    }
    for (const sign of [1, -1]) { // (and it does let go and grip again on the way)
        const G = rimGrips('one-hand'), W = steerWheel(); let moved = false;
        for (let t = 0; t < 3; t += 1 / 60) { G.step(1 / 60, W.step(1 / 60, t > 0.2 ? sign : 0)); moved ||= G.hands[0].mode === 'move'; }
        assert.ok(moved, 'a regrip on the way to full lock');
    }
});
test('steerWheel: a quick tap turns the wheel a little and smoothly, a held key to full lock in under a second', () => {
    const peak = (len, scale, hz) => { const W = steerWheel(); let p = 0, last = 0, rate = 0; for (let t = 0; t < 1.5; t += 1 / hz) { const a = -W.step(1 / hz, t < len ? 1 : 0, scale); rate = Math.max(rate, (a - last) * hz); last = a; p = Math.max(p, a); } return { p, rate }; };
    for (const hz of [30, 60, 144]) {
        const tap = peak(0.15, 1, hz); assert.ok(tap.p < 0.3, `${hz} Hz: a 0.15 s tap turns the wheel ${(tap.p * 57.3).toFixed(0)}°`);
        assert.ok(tap.rate < 2.5, `${hz} Hz: ${(tap.rate * 57.3).toFixed(0)}°/s`);
        assert.ok(peak(0.15, 0.4, hz).p < tap.p * 0.7, `${hz} Hz: less wheel at speed`);
        assert.ok(peak(0.9, 1, hz).p > 0.97 * 1.6, `${hz} Hz: full lock when held`);
    }
});
