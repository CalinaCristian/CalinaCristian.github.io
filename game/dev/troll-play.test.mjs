// The Fremont Troll's rules (game/src/spots/troll-play.js): the climb's state machine, the pull at the hubcap, the
// spin, the rhythm window of the call and answer, the eye's aim, the palm and his birthday.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CLIMB, CLIMB_SIDES, createClimb, PRY, PRY_REACTIONS, createPry, SPIN, createSpin, DRUM, DRUM_ROUNDS, drumTimes, judgeAnswer, createDrum, EYE, eyeAim, PALM, createPalmCurl, trollBirthday } from '../src/spots/troll-play.js';

const run = (o, seconds, dt = 1 / 60) => { const ev = []; for (let t = 0; t < seconds - 1e-9; t += dt) for (const e of o.tick(dt)) ev.push(typeof e === 'string' ? e : { ...e }); return ev; };

test('climb: the right hand takes every hold to the top', () => {
    const c = createClimb(); let holds = 0;
    assert.equal(c.side, CLIMB_SIDES[0]); assert.equal(c.at, 0);
    for (let i = 0; i < CLIMB_SIDES.length; i++) {
        assert.equal(c.state.phase, 'hang'); assert.equal(c.reach(c.side), 'reach');
        assert.equal(c.reach(c.side), null, 'a second reach while the hand is on its way does nothing');
        const ev = run(c, CLIMB.reach + CLIMB.pull + 0.05); assert.equal(ev[0], 'grip'); holds++;
        assert.equal(ev[1], i === CLIMB_SIDES.length - 1 ? 'top' : 'hold');
    }
    assert.equal(holds, 12); assert.equal(c.state.phase, 'top'); assert.equal(c.side, -1); assert.equal(c.state.slips, 0);
    assert.equal(c.reach(0), null, 'nothing to reach for at the top');
});

test('climb: the wrong hand slides back exactly one hold and the climb goes on', () => {
    const c = createClimb();
    for (let i = 0; i < 3; i++) { c.reach(c.side); run(c, 1); }
    assert.equal(c.state.index, 3);
    assert.equal(c.reach(1 - c.side), 'slip'); assert.equal(c.state.phase, 'slip'); assert.equal(c.state.index, 2); assert.equal(c.state.why, 'wrong');
    assert.equal(c.reach(c.side), null, 'no reach while sliding');
    { const a0 = c.at; run(c, CLIMB.slip / 2); assert.ok(c.at < a0 && c.at > 2, 'the slide is a move, not a jump'); }
    run(c, CLIMB.slip); assert.equal(c.state.phase, 'hang'); assert.ok(c.state.grip > 0.9, 'a fresh grip after the slide'); assert.equal(c.at, 2);
    assert.equal(c.reach(c.side), 'reach');
});

test('climb: a slip at the first hold stays on it, a tired grip slips too', () => {
    const c = createClimb({ grip: 2 });
    assert.equal(c.reach(1 - c.side), 'slip'); assert.equal(c.state.index, 0); run(c, 1);
    c.reach(c.side); run(c, 1); assert.equal(c.state.index, 1);
    const ev = run(c, 2.1); assert.deepEqual(ev, ['slip']); assert.equal(c.state.index, 0); assert.equal(c.state.why, 'tired'); assert.equal(c.state.slips, 2);
    run(c, 1); assert.equal(c.state.phase, 'hang');
    c.reset(2); assert.equal(c.state.index, 2); assert.equal(c.at, 2); assert.equal(c.state.phase, 'hang');
});

test('pry: holding and mashing both fill the pull; three pulls, three reactions', () => {
    const p = createPry(), got = [];
    p.hold(true); let t = 0; for (; t < 5; t += 1 / 60) { const r = p.tick(1 / 60); if (r) { got.push(r); break; } }
    assert.ok(Math.abs(t - 1 / PRY.hold) < 0.1); assert.equal(p.state.held, false, 'the pull lets go at his reaction');
    for (let i = 0; i < 200 && got.length < 2; i++) { p.press(); const r = p.tick(0.12); if (r) got.push(r); } // mashing
    p.press(); for (let i = 0; i < 300; i++) assert.equal(p.tick(1 / 60), null, 'one tap sags away');
    assert.equal(p.state.effort, 0);
    p.hold(true); for (let i = 0; i < 200 && got.length < 3; i++) { const r = p.tick(1 / 30); if (r) got.push(r); }
    assert.deepEqual(got, PRY_REACTIONS);
    p.hold(true); p.press(); assert.equal(p.tick(5), null, 'after he gives up there is nothing left to pull');
});

test('spin: a flick runs on, slows by itself and counts turns', () => {
    const s = createSpin(); assert.equal(s.tick(1), false);
    s.flick(1); const w0 = s.state.omega; assert.equal(w0, SPIN.flick); s.tick(1); assert.ok(Math.abs(s.state.omega - w0 * SPIN.keep) < 1e-9);
    for (let i = 0; i < 20; i++) s.flick(1); assert.equal(s.state.omega, SPIN.max);
    let done = false; for (let i = 0; i < 600 && !done; i++) done = s.tick(1 / 60); assert.ok(done); assert.ok(s.turns >= SPIN.turns);
    for (let i = 0; i < 6000; i++) s.tick(1 / 10); assert.equal(s.state.omega, 0, 'it comes to rest');
});

test('rhythm: three rounds of 3 to 5 beats, each a little trickier', () => {
    assert.equal(DRUM_ROUNDS.length, 3);
    assert.deepEqual(DRUM_ROUNDS.map((r) => r.beats.length), [3, 4, 5]);
    for (const [i, r] of DRUM_ROUNDS.entries()) { const t = drumTimes(i); assert.equal(t[0], 0); for (let k = 1; k < t.length; k++) assert.ok(t[k] - t[k - 1] >= 0.29, 'no gap shorter than a thumb can tap'); assert.equal(r.beats.length, t.length); }
    assert.deepEqual(drumTimes(0, 2), drumTimes(0).map((t) => t * 2));
    const gaps = (i) => new Set(drumTimes(i).slice(1).map((t, k) => +(t - drumTimes(i)[k]).toFixed(3))).size;
    assert.equal(gaps(0), 1); assert.ok(gaps(1) > 1 && gaps(2) > 1, 'the later rounds mix long and short gaps');
});

test('rhythm window: only the gaps count, within a forgiving tolerance', () => {
    const t = drumTimes(1);
    assert.equal(judgeAnswer(t, t.map((x) => x + 7.3)).ok, true, 'the player starts when ready');
    assert.equal(judgeAnswer(t, t.map((x, i) => x + (i % 2 ? 0.09 : -0.09))).ok, true, 'a tenth of a second either way is fine');
    assert.equal(judgeAnswer(t, t.map((x) => x * 1.25)).ok, true, 'a little slow overall is fine');
    assert.deepEqual(judgeAnswer(t, t.slice(1)), { ok: false, why: 'count', worst: Infinity });
    assert.equal(judgeAnswer(t, [...t, 9]).why, 'count');
    const even = t.map((_, i) => i * 0.62); assert.equal(judgeAnswer(t, even).why, 'timing', 'evenly spaced honks are not his rhythm');
    const edge = Math.max(DRUM.tol, DRUM.rel * (t[1] - t[0]));
    assert.equal(judgeAnswer(t, [0, t[1] + edge - 0.01, t[2] + edge - 0.01, t[3] + edge - 0.01]).ok, true);
    assert.equal(judgeAnswer(t, [0, t[1] + edge + 0.02, t[2] + edge + 0.02, t[3] + edge + 0.02]).ok, false);
});

test('call and answer: a wrong answer is drummed again slower, three right answers end it', () => {
    const d = createDrum(), dt = 1 / 60; assert.equal(d.state.phase, 'idle'); assert.equal(d.honk(), null);
    d.start(); assert.equal(d.state.phase, 'listen'); assert.ok(d.nextIn > 1, 'a lead-in before his first tap');
    const names = (ev) => ev.map((e) => e.type || e);
    const listen = () => { const ev = []; for (let i = 0; i < 2000 && d.state.phase === 'listen'; i++) ev.push(...names(d.tick(dt))); return ev; };
    const answer = (times) => { let k = 0, t = 0; const ev = []; for (let i = 0; i < 4000 && d.state.phase === 'answer'; i++) { if (k < times.length && t >= times[k] - 1e-9) { assert.equal(d.honk(), 'beat'); k++; } ev.push(...names(d.tick(dt))); t += dt; } return ev; };
    const pause = () => { const ev = []; for (let i = 0; i < 400 && (d.state.phase === 'right' || d.state.phase === 'wrong'); i++) ev.push(...names(d.tick(dt))); return ev; };
    assert.equal(d.honk(), null, 'honking while he drums does not count');
    assert.deepEqual(listen(), ['tap', 'tap', 'tap', 'answer']);
    // one honk short: judged once the answer is broken off
    assert.deepEqual(answer(d.times.slice(0, 2)), ['wrong']); assert.equal(d.state.why, 'count'); assert.deepEqual(pause(), ['again']);
    assert.equal(d.state.round, 0); assert.ok(Math.abs(d.state.slow - DRUM.slower) < 1e-9); assert.deepEqual(d.times, drumTimes(0, DRUM.slower));
    listen(); assert.deepEqual(answer(d.times), ['right']); pause(); assert.equal(d.state.round, 1); assert.equal(d.state.slow, 1, 'the next round is at its own speed');
    listen(); assert.deepEqual(answer(d.times.map((_, i) => i * 0.62)), ['wrong']); assert.equal(d.state.why, 'timing'); pause();
    listen(); answer(d.times); pause(); assert.equal(d.state.round, 2);
    // no honk at all: he plays it again at the same speed
    listen(); { const ev = []; for (let i = 0; i < 60 * (DRUM.idle + 1) && d.state.phase === 'answer'; i++) ev.push(...names(d.tick(dt))); assert.deepEqual(ev, ['again']); assert.equal(d.state.slow, 1); }
    listen(); assert.deepEqual(answer(d.times), ['right']); assert.deepEqual(pause(), ['done']);
    assert.equal(d.state.phase, 'done'); assert.equal(d.state.right, 3); assert.equal(d.state.wrong, 2); assert.equal(d.nextIn, Infinity);
    // however often it is wrong, he never slows beyond the limit
    const e = createDrum(); e.start(); for (let n = 0; n < 6; n++) { for (let i = 0; i < 2000 && e.state.phase === 'listen'; i++) e.tick(dt); e.honk(); for (let i = 0; i < 2000 && e.state.phase !== 'listen'; i++) e.tick(dt); }
    assert.equal(e.state.slow, DRUM.maxSlow); assert.equal(e.state.round, 0);
});

test('eye: follows a visitor within 25 m, inside what the socket allows', () => {
    const a = eyeAim(0, 0, 5); assert.deepEqual({ ...a }, { yaw: 0, pitch: 0, seen: true });
    assert.ok(eyeAim(3, 0, 5).yaw > 0 && eyeAim(-3, 0, 5).yaw < 0); assert.ok(eyeAim(0, -3, 5).pitch < 0);
    assert.equal(eyeAim(20, 0, 1).yaw, EYE.yaw); assert.equal(eyeAim(-5, 0, -5).yaw, -EYE.yaw, 'someone behind him: as far round as it goes');
    assert.equal(eyeAim(0, 9, 1).pitch, EYE.up); assert.equal(eyeAim(0, -9, 1).pitch, -EYE.down);
    assert.equal(eyeAim(0, 0, EYE.range + 1).seen, false); assert.equal(eyeAim(0, 0, EYE.range - 1).seen, true);
    const out = { yaw: 1, pitch: 1, seen: true }; assert.equal(eyeAim(0, 0, 99, out), out); assert.deepEqual(out, { yaw: 0, pitch: 0, seen: false });
});

test('palm: fingers close after a few seconds of standing still and let go on a step', () => {
    const p = createPalmCurl(); let v = 0;
    for (let t = 0; t < PALM.still - 0.1; t += 0.05) v = p.tick(0.05, true, 0); assert.equal(v, 0);
    for (let t = 0; t < 0.3; t += 0.05) v = p.tick(0.05, true, 0.1); assert.equal(v, 1);
    assert.equal(p.tick(0.05, true, 1.2), 0, 'walking'); assert.equal(p.waited, 0);
    for (let t = 0; t < 5; t += 0.05) v = p.tick(0.05, false, 0); assert.equal(v, 0, 'not in the palm');
});

test('birthday: 31 October only', () => {
    assert.equal(trollBirthday({ month: 9, day: 31 }), true);
    for (const c of [{ month: 9, day: 30 }, { month: 10, day: 1 }, { month: 10, day: 31 }, { month: 0, day: 31 }, null, {}]) assert.equal(trollBirthday(c), false);
});
