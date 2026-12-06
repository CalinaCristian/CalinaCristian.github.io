// The pure rules behind the Seattle Center activities: the fountain's show clock and dare, Sonic Bloom's tune.
import assert from 'node:assert/strict';
import test from 'node:test';
import { FOUNTAIN_BARS, FOUNTAIN_CYCLE, FOUNTAIN_REST, fountainOpen, fountainShow, createFountainDare } from '../src/spots/fountain-show.js';
import { BLOOM_NOTES, BLOOM_ROUNDS, bloomTune, createBloomGame } from '../src/spots/sonic-bloom.js';

const WALK = 1.7, WET_R = 13.5, TOUCH_R = 6; // walking speed (onfoot.js), the ring and the reach used by the scene

test('fountain: open 10:00–21:00 only', () => {
    assert.deepEqual([0, 9, 10, 15, 20, 21, 23].map(fountainOpen), [false, false, true, true, true, false, false]);
    assert.equal(FOUNTAIN_REST.wet, false); assert.equal(FOUNTAIN_REST.superH, 0);
});

test('fountain: every bar is calm → tell → burst, the cycle repeats and every burst has its own number', () => {
    const seen = []; let last = null;
    for (let t = 0; t < FOUNTAIN_CYCLE * 2; t += 0.05) { const s = fountainShow(t); if (!last || s.phase !== last.phase) seen.push([s.phase, s.burst]); last = s; assert.ok(s.superH >= 0 && s.superH <= 1 && s.micro >= 0 && s.micro <= 1); }
    assert.equal(seen.length, FOUNTAIN_BARS.length * 6);
    seen.forEach(([phase, burst], i) => { assert.equal(phase, ['calm', 'tell', 'burst'][i % 3]); assert.equal(burst, Math.floor(i / 3)); });
});

test('fountain: tells are readable (nothing is wet before a tell has run, the big jets only fire in a burst)', () => {
    let dry = 0;
    for (let t = 0; t < FOUNTAIN_CYCLE; t += 0.02) {
        const s = fountainShow(t);
        if (s.phase === 'burst') { if (s.wet) assert.ok(dry >= 2.4, 'a burst follows its whole tell'); }
        else { assert.equal(s.wet, false); assert.ok(s.superH < 0.02, 'no big jet outside a burst'); }
        dry = s.phase === 'tell' ? dry + 0.02 : s.phase === 'calm' ? 0 : dry;
        if (s.phase === 'tell' && s.k > 0.5) assert.ok(s.micro > fountainShow(t - s.k * 2.5 - 0.1).micro + 0.1, 'the ring is visibly up during the tell');
    }
});

test('fountain: a walking visitor can make one dry touch in every bar', () => {
    const trip = 2 * (WET_R - TOUCH_R) / WALK;
    for (const b of FOUNTAIN_BARS) assert.ok(b.calm + b.tell > trip + 0.5, `calm ${b.calm} + tell ${b.tell} s covers a ${trip.toFixed(1)} s round trip`);
});

test('fountain dare: three dry touches win, each has to be carried out past the ring', () => {
    const d = createFountainDare({ wetR: WET_R, touchR: TOUCH_R }), calm = fountainShow(1);
    assert.deepEqual(d.step({ r: 20, show: calm, touch: true }), ['too-far']);
    assert.deepEqual(d.step({ r: 5.5, show: calm, touch: true }), ['touch']);
    assert.deepEqual(d.step({ r: 5.5, show: calm, touch: true }), ['leave-first']);
    assert.deepEqual(d.step({ r: 14, show: calm }), ['out']);
    assert.deepEqual(d.step({ r: 5.5, show: calm, touch: true }), ['touch']); assert.deepEqual(d.step({ r: 14, show: calm }), ['out']);
    assert.deepEqual(d.step({ r: 5.5, show: calm, touch: true }), ['touch']);
    assert.equal(d.state.done, false);
    assert.deepEqual(d.step({ r: 14, show: calm }), ['out', 'done']);
    assert.deepEqual(d.state, { touches: 3, soaks: 0, mustLeave: false, lastSoak: -1, done: true });
    assert.deepEqual(d.step({ r: 5, show: calm, touch: true }), []);
});

test('fountain dare: a burst soaks whoever is inside the ring once, and never ends or locks the game', () => {
    const d = createFountainDare({ wetR: WET_R, touchR: TOUCH_R }), b0 = FOUNTAIN_BARS[0], t0 = b0.calm + b0.tell;
    const early = fountainShow(t0 + 0.1), wet = fountainShow(t0 + 1), calm = fountainShow(t0 + b0.burst + 1);
    assert.equal(early.wet, false); assert.equal(wet.wet, true);
    assert.deepEqual(d.step({ r: 5.5, show: fountainShow(1), touch: true }), ['touch']);
    assert.deepEqual(d.step({ r: 8, show: early }), []);
    assert.deepEqual(d.step({ r: 8, show: wet }), ['soaked']);
    assert.deepEqual(d.step({ r: 8, show: wet, touch: true }), ['too-far']);
    assert.deepEqual(d.step({ r: 5.5, show: wet, touch: true }), ['too-late']);
    assert.deepEqual(d.step({ r: 20, show: wet }), ['out']);                     // outside the ring stays dry
    assert.equal(d.state.soaks, 1); assert.equal(d.state.touches, 1);
    assert.deepEqual(d.step({ r: 5.5, show: calm, touch: true }), ['touch']); d.step({ r: 14, show: calm });
    assert.deepEqual(d.step({ r: 5.5, show: calm, touch: true }), ['touch']);
    const next = fountainShow(t0 + b0.burst + FOUNTAIN_BARS[1].calm + FOUNTAIN_BARS[1].tell + 1);
    assert.deepEqual(d.step({ r: 5.5, show: next }), ['soaked', 'done']);       // caught after the third touch: still a win, a wet one
    assert.equal(d.state.soaks, 2); assert.equal(d.state.done, true);
});

test('sonic bloom: five notes, a tune without a repeated flower', () => {
    assert.equal(BLOOM_NOTES.length, 5); assert.ok(BLOOM_NOTES.every((f, i) => i === 0 || f > BLOOM_NOTES[i - 1]));
    let seed = 7; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let k = 0; k < 200; k++) { const t = bloomTune(6, rand); assert.equal(t.length, 6); assert.ok(t.every((v, i) => v >= 0 && v < 5 && v !== t[i - 1])); }
    let i = 0; assert.deepEqual(bloomTune(3, () => [0.999, 0.999, 0.1, 0.999][i++ % 4]), [4, 0, 4]);
});

test('sonic bloom: listen, repeat, a longer phrase each round; the right order wins', () => {
    let i = 0; const g = createBloomGame({ rand: () => [0.1, 0.5, 0.9, 0.3, 0.7][i++ % 5] });
    assert.deepEqual(g.tune, [0, 2, 4, 1, 3]); assert.deepEqual(BLOOM_ROUNDS, [3, 4, 5]);
    assert.equal(g.enter(0), 'idle');                       // still playing the phrase
    g.heard(); assert.deepEqual(g.phrase(), [0, 2, 4]);
    assert.equal(g.enter(0), 'note'); assert.equal(g.enter(2), 'note'); assert.ok(Math.abs(g.progress() - 2 / 9) < 1e-9);
    assert.equal(g.enter(4), 'round'); assert.equal(g.state.phase, 'listen'); assert.deepEqual(g.phrase(), [0, 2, 4, 1]);
    g.heard(); for (const f of [0, 2, 4]) assert.equal(g.enter(f), 'note'); assert.equal(g.enter(1), 'round');
    g.heard(); for (const f of [0, 2, 4, 1]) assert.equal(g.enter(f), 'note'); assert.equal(g.enter(3), 'won');
    assert.equal(g.state.phase, 'done'); assert.equal(g.progress(), 1); assert.equal(g.state.mistakes, 0); assert.equal(g.enter(0), 'idle');
});

test('sonic bloom: a wrong flower replays the phrase from its first note; hearing it again costs nothing', () => {
    let i = 0; const g = createBloomGame({ rand: () => [0.1, 0.5, 0.9, 0.3, 0.7][i++ % 5] });
    g.heard(); assert.equal(g.enter(0), 'note'); assert.equal(g.enter(3), 'wrong');
    assert.deepEqual({ ...g.state }, { round: 0, at: 0, phase: 'listen', mistakes: 1 });
    assert.equal(g.enter(0), 'idle'); g.heard(); assert.equal(g.enter(0), 'note');
    g.replay(); assert.equal(g.state.phase, 'listen'); assert.equal(g.state.at, 0); assert.equal(g.state.mistakes, 1);
    g.heard(); assert.equal(g.enter(0), 'note'); assert.equal(g.enter(2), 'note'); assert.equal(g.enter(4), 'round');
});
