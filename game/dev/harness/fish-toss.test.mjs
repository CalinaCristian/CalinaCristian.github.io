import assert from 'node:assert/strict';
import { createFishToss, createFishShow, showBeat, arcPoint, fishOpen, FISH_TOSS as T, FISH_ROUND, CAST, CAST_LANE, SHOW, SHOW_BEATS, SHOW_GAPS } from '../../src/spots/fish-toss.js';
import { ACHIEVEMENTS } from '../../src/data.js';
import { activityAvailable } from '../../src/spot-availability.js';

const DT = 0.01;
/** step until cond(snapshot), collecting the event types on the way */
const until = (g, cond, seen = []) => { for (let i = 0; i < 6000; i++) { if (cond(g.snapshot())) return seen; for (const e of g.tick(DT)) seen.push(e.type); } throw Error('never: ' + cond); };
const lanes = (i) => FISH_ROUND[i].fish.map((f) => f.lane);
/** play one throw: how[k] per fish = 'perfect' | 'good' | 'miss'; then throw it back (aim: a lane; undefined: the monger who asks; null: let it time out) */
function playThrow(g, how, aim) {
    const idx = g.snapshot().index, C = FISH_ROUND[idx], seen = [];
    C.fish.forEach((f, k) => {
        if (how[k] === 'miss') return;
        until(g, (q) => q.state === 'flight' && q.fish[k].st === 1 && q.fish[k].left <= (how[k] === 'good' ? 0.18 : 0.005), seen);
        assert.equal(g.clamp(f.lane), how[k], `throw ${idx} fish ${k}`);
    });
    until(g, (q) => !['flight', 'call', 'fake'].includes(q.state), seen);
    if (g.snapshot().state === 'caught') { until(g, (q) => q.state !== 'caught', seen); if (g.snapshot().state === 'return' && aim !== null) assert.equal(g.clamp(aim ?? CAST_LANE[C.back]), 'release'); }
    until(g, (q) => q.state === 'won' || q.state === 'lost' || (q.state === 'call' && q.index !== idx), seen);
    return seen;
}

// opening hours: Pike Place Fish, daily 7 am - 5 pm
assert(!fishOpen(6.99) && fishOpen(7) && fishOpen(16.9) && !fishOpen(17) && !fishOpen(23) && !fishOpen(NaN));

// the round is a fixed table: five throws, six fish, each type once, every lane used, no randomness
{ assert.deepEqual(FISH_ROUND.map((t) => t.type), ['lob', 'fast', 'fake', 'long', 'double']);
    assert.equal(FISH_ROUND.length, T.throws); assert.equal(FISH_ROUND.reduce((a, t) => a + t.fish.length, 0), 6);
    assert.deepEqual(new Set(FISH_ROUND.flatMap((t) => t.fish.map((f) => f.lane))), new Set([-1, 0, 1]));
    for (const t of FISH_ROUND) { assert(t.shout && t.echo && t.call >= 1.2, t.type); for (const f of t.fish) { assert(f.from >= 0 && f.from <= 2 && f.dur > T.early + T.late && f.arc > 0); if (t.back != null) assert(t.back !== f.from, 'it goes back to someone else'); } }
    assert(FISH_ROUND[1].fish[0].dur < FISH_ROUND[0].fish[0].dur, 'the flat one is faster than the lob'); assert.equal(FISH_ROUND[3].fish[0].from, CAST.far); assert.equal(FISH_ROUND[4].back, null);
    assert(T.perfect < T.early && T.perfect < T.late && T.reach > 0.5 && T.reach < 1, 'a perfect window inside the good one; a neighbouring lane does not reach');
    const a = createFishToss({ demo: false }), b = createFishToss({ demo: false }); for (let i = 0; i < 900; i++) { a.tick(DT); b.tick(DT); } assert.deepEqual(JSON.parse(JSON.stringify(a.snapshot())), JSON.parse(JSON.stringify(b.snapshot()))); }

// the tutorial beat: five seconds, one throw and one catch played by the crew, the button does nothing, then the first call
{ const g = createFishToss(); assert.equal(g.snapshot().state, 'demo'); assert.equal(g.clamp(0), null);
    assert.deepEqual(until(g, (q) => q.state === 'call'), ['demo-throw', 'demo-catch', 'call']);
    assert(T.demo === 5 && T.demoThrow + T.demoDur < T.demo - 1, 'the caught fish is held up before your turn');
    assert.equal(createFishToss({ demo: false }).snapshot().state, 'call', 'a retry skips it'); }

// a perfect round: every fish clamped in its lane as the ring closes, each thrown back to the monger who asks
{ const g = createFishToss({ demo: false }), all = [];
    for (let i = 0; i < 5; i++) all.push(...playThrow(g, lanes(i).map(() => 'perfect')));
    const q = g.snapshot(); assert.equal(q.state, 'won'); assert.equal(q.catches, 5); assert.equal(q.fishCaught, 6); assert.equal(q.perfects, 6); assert.equal(q.returns, 4); assert(q.perfectRound);
    assert.equal(all.filter((e) => e === 'throw').length, 6); assert.equal(all.filter((e) => e === 'fake').length, 1); assert.equal(all.filter((e) => e === 'back-catch').length, 4); assert.equal(all.at(-1), 'won'); }

// three of five completes it; slippery catches count; a round short of all six fish is not a perfect one
{ const g = createFishToss({ demo: false });
    playThrow(g, ['good']); playThrow(g, ['miss']); playThrow(g, ['perfect']); playThrow(g, ['miss']); playThrow(g, ['perfect', 'miss']);
    const q = g.snapshot(); assert.equal(q.state, 'won'); assert.equal(q.catches, 3); assert.equal(q.misses, 2); assert.equal(q.fishCaught, 3); assert.equal(q.perfects, 2); assert(!q.perfectRound); }

// one of five is lost, after all five throws; cancelling never wins
{ const g = createFishToss({ demo: false });
    playThrow(g, ['perfect']); for (let i = 1; i < 5; i++) { assert.equal(g.snapshot().state, 'call'); playThrow(g, lanes(i).map(() => 'miss')); }
    const q = g.snapshot(); assert.equal(q.state, 'lost'); assert.equal(q.catches, 1); assert.equal(q.thrown, 5); assert.equal(g.clamp(0), null); assert.deepEqual([...g.tick(DT)], []);
    const h = createFishToss(); h.cancel(); assert.equal(h.snapshot().state, 'cancelled'); assert.equal(h.clamp(0), null); }

// the windows: an early clamp closes the hands on air, a clamp in the wrong lane misses, an early one still closed at the catch spoils it
{ const g = createFishToss({ demo: false }); assert.equal(g.clamp(0), null, 'nothing to clamp during the wind-up');
    until(g, (q) => q.state === 'flight' && q.fish[0].left < 0.9); assert.equal(g.clamp(0), 'early'); assert.equal(g.clamp(0), null, 'hands still closed');
    until(g, (q) => q.fish[0].left <= 0.005); assert.equal(g.clamp(0), 'perfect', 'the hands opened again in time');
    const e = createFishToss({ demo: false }); until(e, (q) => q.state === 'flight' && q.fish[0].left <= T.early + 0.05); assert.equal(e.clamp(0), 'early');
    assert(until(e, (q) => q.state === 'dropped').includes('miss')); assert.equal(e.snapshot().last, 'early');
    const w = createFishToss({ demo: false }); until(w, (q) => q.state === 'flight' && q.fish[0].left <= 0.005); assert.equal(w.clamp(1), 'reach'); until(w, (q) => q.state === 'dropped'); assert.equal(w.snapshot().last, 'reach');
    const l = createFishToss({ demo: false }); until(l, (q) => q.state === 'dropped'); assert.equal(l.snapshot().last, 'late');
    const a = createFishToss({ demo: false }); until(a, (q) => q.state === 'flight' && q.fish[0].left <= T.early - 0.015); assert.equal(a.clamp(0), 'good');
    const b = createFishToss({ demo: false }); until(b, (q) => q.state === 'flight' && q.fish[0].left <= -(T.late - 0.015)); assert.equal(b.clamp(0), 'good');
    const c = createFishToss({ demo: false }); until(c, (q) => q.state === 'flight' && q.fish[0].left <= T.perfect - 0.015); assert.equal(c.clamp(0.5), 'perfect', 'half a lane off still reaches'); }

// the fake: the pump throws nothing, grabbing at it only closes the hands, the real one follows
{ const g = createFishToss({ demo: false }); playThrow(g, ['perfect']); playThrow(g, ['perfect']);
    assert(until(g, (q) => q.state === 'fake').includes('fake')); assert.equal(g.snapshot().fishThrown, 2); assert.equal(g.clamp(1), 'fooled'); assert.equal(g.snapshot().fishThrown, 2);
    until(g, (q) => q.state === 'flight' && q.fish[0].left <= 0.005); assert.equal(g.clamp(1), 'perfect'); }

// the double: two fish in the air at once, right then left; one of them keeps the throw
{ const g = createFishToss({ demo: false }); for (let i = 0; i < 4; i++) playThrow(g, ['miss']);
    until(g, (q) => q.state === 'flight' && q.fish[1].st === 1); assert.equal(g.snapshot().fish[0].st, 1, 'both in the air');
    until(g, (q) => q.fish[0].left <= 0.005); assert.equal(g.clamp(1), 'perfect'); assert.equal(g.snapshot().state, 'flight', 'the second is still coming');
    until(g, (q) => q.state === 'caught'); assert.equal(g.snapshot().catches, 1); until(g, (q) => q.state === 'lost'); }

// the throw back: aim at the monger who asked; the wrong one drops it; dawdling hands it over without credit
{ const g = createFishToss({ demo: false }); playThrow(g, ['perfect'], null); assert.equal(g.snapshot().returns, 0); assert(g.snapshot().backAuto);
    until(g, (q) => q.state === 'flight' && q.fish[0].left <= 0.005); g.clamp(-1); until(g, (q) => q.state === 'return'); assert.equal(g.snapshot().back, CAST.left);
    assert.equal(g.clamp(1), 'release'); assert.equal(g.snapshot().backOk, false); assert(until(g, (q) => q.state === 'call').includes('back-miss'));
    assert.equal(g.snapshot().returns, 0); assert.equal(g.snapshot().catches, 2, 'a bad throw back does not undo the catch'); }
assert.throws(() => createFishToss().tick(0.5));

// the path: starts and ends on the hands, peaks `arc` above the chord's middle, carries on past the catcher
{ const a = { x: 0, y: 1, z: 0 }, b = { x: 4, y: 2, z: 0 }, o = {};
    assert.deepEqual({ ...arcPoint(a, b, 0, 1.2, o) }, a); assert.deepEqual({ ...arcPoint(a, b, 1, 1.2, o) }, b); assert.equal(arcPoint(a, b, 0.5, 1.2, o).y, 1.5 + 1.2); assert(arcPoint(a, b, 1.3, 1.2, o).x > 4 && o.y < 2); }

// the everyday show: a fixed, irregular rhythm between all four of the crew, one fish in the air, a fumble now and then
{ const beats = Array.from({ length: 35 }, (_, n) => showBeat(n));
    assert.deepEqual(beats, Array.from({ length: 35 }, (_, n) => showBeat(n)), 'the same every time');
    assert.deepEqual({ ...showBeat(35), n: 0, order: 0, fumble: 0 }, { ...showBeat(0), n: 0, order: 0, fumble: 0 }, 'who throws and the pauses repeat after 35 beats');
    assert(new Set(beats.map((b) => b.gap)).size >= 4 && SHOW_GAPS.every((g) => g >= 1.5 && g <= 7), 'not a metronome, never a long silence');
    assert.deepEqual(new Set(beats.flatMap((b) => [b.from, b.to])), new Set([0, 1, 2, 3])); for (const b of SHOW_BEATS) assert.notEqual(b.from, b.to);
    const f = beats.filter((b) => b.fumble).length; assert(f >= 4 && f <= 7, 'now and then');
    const s = createFishShow({ first: 0.5 }), seen = []; let air = 0, maxAir = 0, t = 0, landed = 0;
    while (s.snapshot().n < 7) { for (const e of s.tick(DT)) { seen.push(e); if (e === 'throw') air++; if (e === 'catch' || e === 'fumble') { air--; landed++; } } maxAir = Math.max(maxAir, air); t += DT; }
    assert.equal(maxAir, 1); assert.equal(landed, 7); assert(t / 7 > 6 && t / 7 < 11, `a throw every ${(t / 7).toFixed(1)} s`);
    assert.deepEqual(seen.slice(0, 7), ['pick', 'call', 'echo', 'throw', 'catch', 'stow', 'done'], 'pick up, call, echo, throw, catch, wrap');
    const k = seen.indexOf('fumble'); assert.deepEqual(seen.slice(k - 4, k + 4), ['pick', 'call', 'echo', 'throw', 'fumble', 'recover', 'stow', 'done']);
    s.rest(2); assert(s.idle); assert.deepEqual([...s.tick(DT)], []); assert(SHOW.recover < SHOW.fumble); assert.throws(() => s.tick(1)); }

// the achievements: a catch, and the crew's challenge, both live Pike Place activities
for (const [id, act] of [['lm-pike-fish', 'pike-place:fish'], ['lm-pike-fish-crew', 'pike-place:fish-crew']]) {
    const a = ACHIEVEMENTS.find((q) => q.id === id); assert(a, id); assert.equal(a.activity, act); assert(a.live); assert(activityAvailable(a)); }
console.log('Fish toss: hours, the fixed round, tutorial beat, perfect / 3-of-5 / lost rounds, timing windows and lanes, fake, double, throw back, path, the everyday show and achievements passed.');
