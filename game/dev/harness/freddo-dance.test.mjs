// "Intră în cerc", the Freddo rhythm game: the chart, the timing windows, combo, crowd energy, held spins, the rescue and the grade.
import assert from 'node:assert/strict';
import { CLUB_BEAT } from '../../src/spots/club-music.js';
import { BEAT_SECONDS, CHART, DROPPED, ENERGY, HAND, HIT, HOLD_POINTS, HOLD_SLACK, LANES, LEVELS, MISSED, MULTIPLIER_AT, PENDING, POINTS, RATING, REGULAR, RESCUE_BARS, RESCUE_LEAD, SECTIONS, SKIPPED, WINDOW_MS,
    advance, buildChart, chartProblems, easyKeeps, levelOf, multiplierOf, newGame, press, release, summary } from '../../src/spots/dance-circle.js';

const pair = (line) => Array.isArray(line) && line.length === 2 && line.every((t) => typeof t === 'string' && t.trim());
const ms = (n) => n / 1000 / BEAT_SECONDS; // milliseconds as beats
const record = () => { const events = []; return { events, emit: (type, a, b) => events.push({ type, a, b }), of: (type) => events.filter((e) => e.type === type) }; };

// ---- the clock and the lines
assert.equal(BEAT_SECONDS, CLUB_BEAT, 'the chart counts the club track\'s own beat');
assert(Object.values(REGULAR).every(pair)); assert.deepEqual(LANES, ['left', 'spin', 'clap', 'right']); assert.deepEqual(HAND, [0, 0, 1, 1]);
assert(WINDOW_MS.perfect < WINDOW_MS.good && WINDOW_MS.good < WINDOW_MS.ok && WINDOW_MS.ok < BEAT_SECONDS * 500, 'windows nest and stay inside half a beat');

// ---- the chart: deterministic, on the grid, playable with two thumbs
assert.deepEqual(buildChart(), buildChart()); assert.deepEqual(chartProblems(), []);
assert.equal(CHART.bars, 40); assert.equal(CHART.sections.length, 5); assert.equal(CHART.end, 162);
CHART.sections.forEach((s, i) => { assert.equal(s.from, i * 32, s.id); assert.equal(s.to, i * 32 + 32, s.id); });
assert.deepEqual(CHART.sections.map((s) => s.id), ['warmup', 'groove', 'doubles', 'breakdown', 'finale']);
{ const seconds = CHART.end * BEAT_SECONDS; assert(seconds >= 60 && seconds <= 90, `a round lasts ${seconds.toFixed(1)} s`); }
for (const n of [...CHART.notes, ...CHART.calls]) { assert(Number.isInteger(n.beat * 2) && n.beat >= 0 && n.beat <= 160, `on the eighth-note grid: ${n.beat}`); assert(n.lane >= 0 && n.lane < 4); assert(n.hold === 0 || n.lane === 1, 'only a spin is held'); }
assert(CHART.notes.every((n, i) => n.index === i && (!i || CHART.notes[i - 1].beat <= n.beat)), 'in order of time');
assert.deepEqual(CHART.lanes.flat().sort((a, b) => a - b), CHART.notes.map((n) => n.index));
{ // the first eight bars are easy: single moves on the beat, no spin, at most four a bar
    const warm = CHART.notes.filter((n) => n.beat < 32); assert(warm.length >= 16);
    assert(warm.every((n) => Number.isInteger(n.beat) && !n.hold && n.first && n.lane !== 1));
    for (let bar = 0; bar < 8; bar++) assert(warm.filter((n) => n.bar === bar).length <= 4);
    assert.equal(CHART.notes.filter((n) => n.beat < 8).length, 2, 'two bars with one move each to find the line');
}
assert(CHART.notes.some((n) => !Number.isInteger(n.beat)), 'off-beats later'); assert(CHART.notes.some((n) => !n.first), 'doubles later'); assert(CHART.notes.filter((n) => n.hold).length >= 4, 'held spins');
{ // call and answer: every move the regular calls is answered one bar later, and nothing else is played there
    const sec = CHART.sections[3], answers = CHART.notes.filter((n) => n.answer); assert(sec.call); assert.equal(CHART.calls.length, answers.length);
    CHART.calls.forEach((c, i) => { const a = answers[i]; assert.equal(a.beat, c.beat + 4); assert.equal(a.lane, c.lane); assert.equal(a.hold, c.hold); assert.equal(Math.floor((c.beat - sec.from) / 4) % 2, 0); });
    assert.deepEqual(CHART.notes.filter((n) => n.beat >= sec.from && n.beat < sec.to), answers);
}
assert.equal(CHART.notes.at(-1).beat, 160, 'the last stomp lands on the downbeat after the last bar');
// what a phone cannot play is reported
assert(chartProblems(buildChart([{ id: 'x', name: 'x', bars: ['B.......|C.......'] }], '')).some((p) => /three pads/.test(p)));
assert(chartProblems(buildChart([{ id: 'x', name: 'x', bars: ['L.......|S---....'] }], '')).some((p) => /one thumb/.test(p)));
assert(chartProblems(buildChart([{ id: 'x', name: 'x', bars: ['S-------|..L.....'] }], '')).some((p) => /held thumb/.test(p)));
assert.deepEqual(chartProblems(buildChart([{ id: 'x', name: 'x', bars: ['S-------|..C.R...'] }], '')), []);
assert.throws(() => buildChart([{ id: 'x', name: 'x', bars: ['L..'] }])); assert.throws(() => buildChart([{ id: 'x', name: 'x', bars: ['Q.......'] }]));

// ---- timing windows (the second note of the chart is a right step on beat 4)
const judged = (lateMs) => { const g = newGame(); advance(g, 0); press(g, 0, 0); return { g, rating: press(g, 3, 4 + ms(lateMs)) }; };
for (const side of [-1, 1]) {
    assert.equal(judged(0).rating, RATING.perfect); assert.equal(judged(side * (WINDOW_MS.perfect - 1)).rating, RATING.perfect);
    assert.equal(judged(side * (WINDOW_MS.perfect + 1)).rating, RATING.good); assert.equal(judged(side * (WINDOW_MS.good - 1)).rating, RATING.good);
    assert.equal(judged(side * (WINDOW_MS.good + 1)).rating, RATING.ok); assert.equal(judged(side * (WINDOW_MS.ok - 1)).rating, RATING.ok);
}
{ const { g } = judged(-80); assert(g.error[1] < -79 && g.error[1] > -81, 'the error is kept in milliseconds, early negative'); }
{ // too early is a stray press: the note is still there; too late is a miss
    const { g, rating } = judged(-(WINDOW_MS.ok + 2)); assert.equal(rating, -1); assert.equal(g.state[1], PENDING); assert.equal(g.strays, 1); assert.equal(g.combo, 1, 'a stray press keeps the combo');
    assert.equal(press(g, 3, 4), RATING.perfect);
    const late = newGame(), seen = record(); late.emit = seen.emit; advance(late, 4 + ms(WINDOW_MS.ok - 1)); assert.equal(late.state[1], PENDING); advance(late, 4 + ms(WINDOW_MS.ok + 1)); assert.equal(late.state[1], MISSED); assert.equal(late.state[0], MISSED);
    assert.equal(seen.of('miss').length, 2); assert.equal(late.counts[RATING.miss], 2);
    assert.equal(press(late, 2, 4), -1, 'a press in a lane with nothing near is a stray'); assert.equal(press(late, 0, 4.4), -1);
}

// ---- combo, multiplier, score
assert.deepEqual([0, 9, 10, 24, 25, 49, 50, 400].map(multiplierOf), [1, 1, 2, 2, 3, 3, 4, 4]); assert.deepEqual(MULTIPLIER_AT, [10, 25, 50]);
{ const seen = record(), g = newGame({ emit: seen.emit }); let score = 0;
    for (let i = 0; i < 12; i++) { const n = CHART.notes[i]; advance(g, n.beat); press(g, n.lane, n.beat); score += POINTS[RATING.perfect] * multiplierOf(i + 1); }
    assert.equal(g.combo, 12); assert.equal(g.best, 12); assert.equal(g.score, score); assert.deepEqual(seen.of('combo').map((e) => e.a), [2]);
    advance(g, CHART.notes[12].beat + 1); assert.equal(g.combo, 0); assert.equal(g.best, 12); assert.deepEqual(seen.of('combo').map((e) => e.a), [2, 1]);
}

// ---- crowd energy and the room's levels
assert.deepEqual([0, 24, 25, 44, 45, 64, 65, 84, 85, 100].map(levelOf), [0, 0, 1, 1, 2, 2, 3, 3, 4, 4]); assert.deepEqual(LEVELS, [25, 45, 65, 85]);
assert(ENERGY.hit[RATING.miss] < 0 && ENERGY.hit[RATING.ok] < ENERGY.hit[RATING.good] && ENERGY.hit[RATING.good] < ENERGY.hit[RATING.perfect] && ENERGY.pass <= LEVELS[0] && ENERGY.rescueAt < ENERGY.pass);
{ const seen = record(), g = newGame({ emit: seen.emit }); assert.equal(g.energy, ENERGY.start); assert.equal(g.level, levelOf(ENERGY.start));
    for (const n of CHART.notes) { advance(g, n.beat); press(g, n.lane, n.beat); }
    advance(g, CHART.end); const s = summary(g);
    assert.deepEqual(seen.of('level').map((e) => e.a), [2, 3, 4], 'a clean round takes the room up one level at a time'); assert.equal(g.energy, ENERGY.max);
    { const reached = {}; let last = 0; for (const e of seen.events) { if (e.type === 'hit') last = e.a; else if (e.type === 'level') reached[e.a] = CHART.notes[last].beat; }
        assert(reached[3] >= 16 && reached[4] >= 32, `the circle forms after the first bars (beat ${reached[3]}), the whole floor after the warm-up (beat ${reached[4]})`); }
    assert.equal(seen.of('end').length, 1); assert(g.done); assert.deepEqual([s.perfect, s.good, s.ok, s.miss, s.total], [CHART.notes.length, 0, 0, 0, CHART.notes.length]);
    assert.equal(s.grade, 'S'); assert(s.fullCombo && s.passed); assert.equal(s.best, CHART.notes.length); assert.equal(s.accuracy, 1); assert.equal(seen.of('held').length, CHART.notes.filter((n) => n.hold).length);
    assert.deepEqual(seen.of('section').map((e) => e.a), [0, 1, 2, 3, 4]); assert.equal(seen.of('call').length, CHART.calls.length); assert.equal(seen.of('lead').length, CHART.notes.length);
    advance(g, CHART.end + 4); assert.equal(press(g, 0, CHART.end + 4), -1); assert.equal(seen.of('end').length, 1, 'ends once');
}
{ const g = newGame(); for (let i = 0; i < 400; i++) press(g, 2, -20); assert.equal(g.energy, 0, 'energy stops at zero'); assert.equal(g.level, 0); }

// ---- a held spin (the first is two beats long, on beat 62)
const spinNote = CHART.notes.find((n) => n.hold); assert.equal(spinNote.beat, 62); assert.equal(spinNote.hold, 2);
const toSpin = () => { const seen = record(), g = newGame({ emit: seen.emit }); for (const n of CHART.notes) { if (n === spinNote) break; advance(g, n.beat); press(g, n.lane, n.beat); } advance(g, spinNote.beat); return { g, seen }; };
{ const { g, seen } = toSpin(), score = (press(g, 1, spinNote.beat), g.score); assert.equal(g.state[spinNote.index], 4); assert.equal(seen.of('hold').length, 1);
    advance(g, spinNote.beat + 1.9); assert.equal(seen.of('held').length, 0); advance(g, spinNote.beat + 2); assert.equal(seen.of('held').length, 1); assert.equal(g.state[spinNote.index], HIT); assert.equal(g.score, score + HOLD_POINTS * multiplierOf(g.combo)); }
{ const { g, seen } = toSpin(); press(g, 1, spinNote.beat); const combo = g.combo, perfect = g.counts[RATING.perfect];
    assert.equal(release(g, 1, spinNote.beat + 2 - HOLD_SLACK - .05), true); assert.equal(g.state[spinNote.index], DROPPED); assert.equal(g.combo, 0); assert(combo > 0); assert.equal(g.drops, 1);
    assert.equal(g.counts[RATING.perfect], perfect - 1); assert.equal(g.rating[spinNote.index], RATING.ok); assert.equal(seen.of('drop').length, 1); advance(g, spinNote.beat + 2); assert.equal(seen.of('held').length, 0); assert(!summary(g).fullCombo); }
{ const { g, seen } = toSpin(); press(g, 1, spinNote.beat); assert.equal(release(g, 1, spinNote.beat + 2 - HOLD_SLACK + .05), false, 'a thumb may leave half a beat early for its next pad');
    advance(g, spinNote.beat + 2); assert.equal(seen.of('held').length, 1); assert.equal(release(g, 0, 70), false); }

// ---- no hard fail: at the bottom the regular pulls the visitor back in with an easier pattern
{ const seen = record(), g = newGame({ emit: seen.emit }); let beat = 0, before = null, at = 0;
    for (; beat < CHART.end && !seen.of('rescue').length; beat += .25) { before = g.energy; advance(g, beat); } at = g.beat;
    assert(before <= ENERGY.rescueAt + 2 && at > 16, `nothing pressed: the energy runs out during the warm-up (beat ${at})`); assert.equal(g.energy, ENERGY.rescueTo); assert.equal(g.rescues, 1);
    assert.equal(g.easyUntil, (Math.floor(at / 4) + 1 + RESCUE_BARS) * 4);
    const thinned = CHART.notes.filter((n) => g.state[n.index] === SKIPPED), kept = CHART.notes.filter((n) => n.beat >= at + RESCUE_LEAD && n.beat < g.easyUntil && g.state[n.index] === PENDING);
    assert(thinned.length > 4 && kept.length >= RESCUE_BARS); assert(thinned.every((n) => n.beat >= at + RESCUE_LEAD && n.beat < g.easyUntil && !n.answer), 'nothing already on the highway disappears');
    assert(kept.every(easyKeeps) && kept.every((n) => Number.isInteger(n.beat / 2) && !n.hold), 'one tap on beats 1 and 3');
    const low = g.energy, missed = g.counts[RATING.miss]; for (const n of kept) { advance(g, n.beat); press(g, n.lane, n.beat + ms(90)); }
    assert.equal(g.energy, low + kept.length * ENERGY.easyHit + (g.counts[RATING.miss] - missed) * ENERGY.easyMiss, 'during the rescue even a late hit lifts the room and a miss costs little'); assert.equal(seen.of('lead').filter((e) => g.state[e.a] === SKIPPED).length, 0, 'the regular does not dance a thinned move');
    // and then nothing again to the end: it still ends, with a grade and without the circle
    for (; beat <= CHART.end; beat += .25) advance(g, beat); const s = summary(g); assert(g.done && !s.passed && s.grade === 'D' && s.rescues >= 2); assert.equal(s.total + CHART.notes.filter((n) => g.state[n.index] === SKIPPED).length, CHART.notes.length);
    assert(CHART.notes.filter((n) => n.answer).every((n) => g.state[n.index] !== SKIPPED), 'a call is answered as it was called');
}

// ---- who gets in: three moves in four a little off the beat do, one in two does not stay up without help
const play = (keep, lateMs) => { const g = newGame(); CHART.notes.forEach((n, i) => { advance(g, n.beat); if (g.state[i] === PENDING && keep(i)) { press(g, n.lane, n.beat + ms(typeof lateMs === 'function' ? lateMs(i) : lateMs)); } }); advance(g, CHART.end); return summary(g); };
{ const s = play((i) => i % 4 !== 3, 70); assert(s.passed && s.rescues === 0 && s.grade === 'C' && !s.fullCombo, JSON.stringify(s)); assert(Math.abs(s.lateMs - 70) < 1); }
{ const s = play(() => true, (i) => (i % 3 ? 70 : 20)); assert.equal(s.grade, 'B'); assert(s.fullCombo && s.passed); }
{ const s = play((i) => i % 12 !== 5, 20); assert.equal(s.grade, 'A'); assert(!s.fullCombo); }
{ const s = play((i) => i % 2 === 0, 120); assert(s.rescues >= 1, JSON.stringify(s)); }
console.log(`Freddo dance: ${CHART.notes.length} moves and ${CHART.calls.length} called ones on the grid over ${CHART.bars} bars (${(CHART.end * BEAT_SECONDS).toFixed(0)} s), windows, combo, energy levels, held spins, the rescue and the grades passed.`);
