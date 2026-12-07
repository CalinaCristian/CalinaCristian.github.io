// The driver's hands on the rim (first-person-hands.js rimGrips): ten and two = hand over hand at a big turn, never both
// hands off; one hand = the left hand alone shuffles round the rim, the right one never leaves the gear selector; every
// grip within reach, home again when the wheel is straight, the same for the same steering history.
import test from 'node:test';
import assert from 'node:assert/strict';
import { rimGrips, REGRIP } from '../src/first-person-hands.js';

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
