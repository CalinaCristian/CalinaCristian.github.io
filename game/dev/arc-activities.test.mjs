// The Arc's two activities, the pure parts: the signalised walk over several carriageways and the binocular round.
import test from 'node:test';
import assert from 'node:assert/strict';
import { signalPlan, footwayStages, onStage, createCrossing, enoughGreen, signalAdvice, crossingRoute, WALK_PACE } from '../src/spots/crossing-signals.js';
import { aimAt, aimError, compassPoint, inGlass, createSpotting, aimGuide, turnWords, createHint, tapeAt } from '../src/spots/spotting-game.js';

test('the signal plan: one stage walks at a time, cars of that carriageway are held for its whole slot', () => {
    const plan = signalPlan({ walk: 16, blink: 4, gap: 4, n: 2 }); assert.equal(plan.period, 48);
    for (let t = 0; t < 96; t += .25) {
        const a = plan.phase(0, t), b = plan.phase(1, t);
        assert(!(a.state !== 'wait' && b.state !== 'wait'), 'never both stages open at ' + t);
        for (const [i, ph] of [[0, a], [1, b]]) { if (ph.state !== 'wait') assert(plan.carsStopped(i, t), 'cars held while people cross'); assert(ph.left > 0 && ph.left <= plan.period); }
    }
    assert.deepEqual(plan.phase(0, 0), { state: 'wait', left: 4 }); assert.equal(plan.phase(0, 4).state, 'walk'); assert.equal(plan.phase(0, 20).state, 'blink');
    assert.equal(plan.phase(0, 24).state, 'wait'); assert.equal(plan.phase(0, 24).left, 28, 'red until its next green'); assert.equal(plan.phase(1, 28).state, 'walk');
    assert(!plan.carsStopped(0, 30) && plan.carsStopped(1, 30));
});

// a footway running east to west over two roads (x 10..20 and x 40..52), a refuge between them
const footway = [[60, 0], [0, 0]], onRoad = (x) => (x > 40 && x < 52) || (x > 10 && x < 20);
test('a footway is cut into its carriageway stages, kerb to kerb, in walking order', () => {
    const stages = footwayStages(footway, onRoad); assert.equal(stages.length, 2);
    assert(stages[0].from.x > 52 && stages[0].from.x < 53.5 && stages[0].to.x < 40 && stages[0].to.x > 38.5, JSON.stringify(stages[0]));
    assert(stages[1].from.x > 20 && stages[1].to.x < 10);
    const q = onStage(stages[0], 46, 3); assert(q.u > .4 && q.u < .6 && Math.abs(q.lat - 3) < 1e-9);
    // a slip lane 2 m before a carriageway has no refuge: one stage
    assert.equal(footwayStages(footway, (x) => (x > 40 && x < 52) || (x > 53.5 && x < 57)).length, 1);
});

const walkTo = (engine, plan, clock, pos, to, events, speed = 1.4) => { // walk in a straight line at walking pace
    for (let i = 0; i < 2000; i++) { const dx = to.x - pos.x, dz = to.z - pos.z, d = Math.hypot(dx, dz); if (d < .05) break; const k = Math.min(1, speed * .05 / d); pos.x += dx * k; pos.z += dz * k; clock.t += .05; events.push(...engine.step(.05, clock.t, pos)); }
};
test('crossing on green, refuge by refuge, reaches the island', () => {
    const stages = footwayStages(footway, onRoad), plan = signalPlan({ n: 2 }), engine = createCrossing(stages, plan), clock = { t: 0 }, pos = { x: 55, z: 0 }, ev = [];
    walkTo(engine, plan, clock, pos, stages[0].from, ev); while (plan.phase(0, clock.t).state !== 'walk') { clock.t += .05; ev.push(...engine.step(.05, clock.t, pos)); }
    assert(ev.includes('green')); walkTo(engine, plan, clock, pos, { x: stages[0].to.x - .5, z: 0 }, ev); assert(ev.includes('off') && ev.includes('crossed')); assert.equal(engine.state.stage, 1);
    walkTo(engine, plan, clock, pos, stages[1].from, ev); while (plan.phase(1, clock.t).state !== 'walk') { clock.t += .05; ev.push(...engine.step(.05, clock.t, pos)); }
    walkTo(engine, plan, clock, pos, { x: stages[1].to.x - .5, z: 0 }, ev); assert(ev.includes('done') && engine.state.done); assert.equal(engine.state.jaywalks, 0);
});

test('stepping off on red is jaywalking: sent back to the kerb, and the stage starts again', () => {
    const stages = footwayStages(footway, onRoad), plan = signalPlan({ n: 2 }), engine = createCrossing(stages, plan), clock = { t: plan.slot + 1 }, pos = { x: 55, z: 0 }, ev = [];
    assert.equal(plan.phase(0, clock.t).state, 'wait'); walkTo(engine, plan, clock, pos, { x: 48, z: 0 }, ev);
    assert(ev.includes('jaywalk')); assert.equal(engine.state.status, 'sent-back'); assert.deepEqual(engine.state.back, stages[0].from); assert.equal(engine.state.jaywalks, 1);
    const n = ev.length; walkTo(engine, plan, clock, pos, { x: 44, z: 0 }, ev); assert(!ev.slice(n).includes('crossed') && engine.state.stage === 0, 'walking on does not count');
    walkTo(engine, plan, clock, pos, stages[0].from, ev); assert(ev.includes('back')); assert.equal(engine.state.status, 'waiting');
    // the flashing green is too late to start, too
    while (plan.phase(0, clock.t).state !== 'blink') { clock.t += .05; engine.step(.05, clock.t, pos); }
    const ev2 = []; walkTo(engine, plan, clock, pos, { x: 50, z: 0 }, ev2); assert(ev2.includes('jaywalk'));
});

test('how long is left: the next green, the time to get over, and whether that is enough at walking pace', () => {
    const stages = footwayStages(footway, onRoad), plan = signalPlan({ walk: 16, blink: 4, gap: 4, n: 2 });
    assert.equal(plan.nextWalk(0, 0), 4); assert.equal(plan.nextWalk(0, 30), 22); assert.equal(plan.nextWalk(0, 10), 42, 'while it is green: the one after');
    assert.equal(plan.clear(0, 4), 20, 'green and flashing together'); assert.equal(plan.clear(0, 21), 0); assert.equal(plan.clear(0, 30), 0);
    const need = stages[0].length / WALK_PACE; assert(need > 8 && need < 12);
    assert(enoughGreen(plan, stages[0], 0, 4.1)); assert(!enoughGreen(plan, stages[0], 0, 24 - need + .2), 'too late to start'); assert(!enoughGreen(plan, stages[0], 0, 30), 'red');
    assert(enoughGreen(plan, stages[0], 0, 24 - need + .2, 2.4), 'a brisk walker still makes it');
});

test('what the card says: the lamp as it shows, a word and the seconds, for every state of the walk', () => {
    const stages = footwayStages(footway, onRoad), plan = signalPlan({ walk: 16, blink: 4, gap: 4, n: 2 }), st = { stage: 0, status: 'waiting' };
    assert.deepEqual(signalAdvice(st, stages, plan, 30), { key: 'wait', lamp: 'stop', flash: false, word: 'Wait', detail: 'green in 22 s' });
    assert.deepEqual(signalAdvice(st, stages, plan, 5), { key: 'go', lamp: 'go', flash: false, word: 'Walk', detail: '15 s left' });
    const short = signalAdvice(st, stages, plan, 18); assert.equal(short.key, 'short'); assert.equal(short.lamp, 'go'); assert.equal(short.word, 'Wait'); assert.match(short.detail, /^Not enough time: wait for the next green \(34 s\)$/);
    const late = signalAdvice(st, stages, plan, 21); assert.equal(late.key, 'late'); assert(late.flash); assert.equal(late.word, 'Wait'); assert.match(late.detail, /too late to start/);
    assert.deepEqual(signalAdvice({ stage: 0, status: 'sent-back' }, stages, plan, 30), { key: 'back', lamp: 'stop', flash: false, word: 'Back', detail: 'You stepped off on red: back to the kerb' });
    assert.equal(signalAdvice({ stage: 0, status: 'crossing' }, stages, plan, 10).detail, '10 s left'); assert.equal(signalAdvice({ stage: 0, status: 'crossing' }, stages, plan, 22).key, 'finish'); assert.equal(signalAdvice({ stage: 0, status: 'crossing' }, stages, plan, 26).key, 'clear');
    assert.equal(signalAdvice({ stage: 1, status: 'waiting' }, stages, plan, 30).key, 'go', 'the second stage has its own light');
    assert.equal(signalAdvice({ stage: 2, status: 'waiting', done: true }, stages, plan, 30).key, 'done');
    // a plan that runs faster than real time: real seconds on the card, and less green to walk in
    assert.equal(signalAdvice(st, stages, plan, 30, { rate: 2 }).detail, 'green in 11 s'); assert.equal(signalAdvice(st, stages, plan, 9, { rate: 2 }).key, 'short');
    for (let t = 0; t < 48; t += .5) { const a = signalAdvice(st, stages, plan, t), ph = plan.phase(0, t); assert.equal(a.lamp, ph.state === 'wait' ? 'stop' : 'go', 'the lamp is the head at ' + t); assert.equal(a.word === 'Walk', enoughGreen(plan, stages[0], 0, t), '"Walk" only with time to get over at ' + t); }
});

test('the way on: to the kerb of the stage in turn, then over every stage to the far kerb', () => {
    const stages = footwayStages(footway, onRoad), end = stages[1].to, len = (r) => r.slice(1).reduce((n, p, i) => n + Math.hypot(p[0] - r[i][0], p[1] - r[i][1]), 0);
    const all = crossingRoute(footway, stages, { stage: 0, status: 'waiting' }, { x: 58, z: 1 }); assert.deepEqual(all[0], [58, 1]); assert.deepEqual(all.at(-1), [end.x, end.z]);
    assert(all.every((p, i) => !i || p[0] <= all[i - 1][0] + 1e-9), 'in walking order'); assert(Math.abs(len(all) - (58 - end.x)) < 1.5);
    const kerb = crossingRoute(footway, stages, { stage: 0, status: 'waiting' }, { x: 58, z: 1 }, stages[0].s0); assert.deepEqual(kerb.at(-1), [stages[0].from.x, stages[0].from.z]); assert(kerb.every((p) => !onRoad(p[0])), 'nothing drawn on the carriageway while waiting');
    const mid = crossingRoute(footway, stages, { stage: 0, status: 'crossing' }, { x: 46, z: .5 }); assert(mid[1][0] < 46.6 && mid[1][0] > 44, 'from where the walker is'); assert.deepEqual(mid.at(-1), [end.x, end.z]);
    // waiting beyond the kerb (pushed, or strayed): the line still passes the standing mark
    const strayed = crossingRoute(footway, stages, { stage: 1, status: 'waiting' }, { x: 15, z: 2 }); assert(strayed.some((p) => Math.hypot(p[0] - stages[1].from.x, p[1]) < 1.6));
});

test('standing through a whole green is told once it ends; a green that ends as the walker arrives is not', () => {
    const stages = footwayStages(footway, onRoad), plan = signalPlan({ n: 2 }), engine = createCrossing(stages, plan), pos = { ...stages[0].from }, ev = [];
    for (let t = 0; t < 26; t += .05) ev.push(...engine.step(.05, t, pos)); assert.equal(ev.filter((e) => e === 'missed').length, 1); assert.equal(ev.filter((e) => e === 'green').length, 1);
    const late = createCrossing(stages, plan), ev2 = []; for (let t = 16; t < 26; t += .05) ev2.push(...late.step(.05, t, pos)); assert(!ev2.includes('missed'), 'two seconds of green at the kerb is not a missed green');
});

// ---- binoculars: yaw 0 looks north (-z), x east
const eye = { x: 0, y: 28, z: 0 }, targets = [{ name: 'north tower', x: 0, y: 10, z: -300, r: 20 }, { name: 'west church', x: -250, y: 8, z: 0, r: 25 }, { name: 'east park', x: 400, y: 0, z: -400, r: 90 }];
test('aiming: the yaw and pitch that look at a place, its compass point, what is in the glass', () => {
    const n = aimAt(eye, targets[0]); assert(Math.abs(n.yaw) < 1e-9 && n.pitch < 0); const w = aimAt(eye, targets[1]); assert(Math.abs(w.yaw - Math.PI / 2) < 1e-9, 'west is a turn to the left');
    assert.equal(compassPoint(eye, targets[0]), 'north'); assert.equal(compassPoint(eye, targets[1]), 'west'); assert.equal(compassPoint(eye, targets[2]), 'north-east'); assert.equal(compassPoint(eye, { x: 10, z: 300 }), 'south');
    assert.equal(inGlass(n, eye, targets), targets[0]); assert.equal(inGlass({ yaw: n.yaw + .2, pitch: n.pitch }, eye, targets), null);
    const e = aimError({ yaw: w.yaw + .05, pitch: w.pitch }, eye, targets[1]); assert(e.error < e.allow && e.allow > .09);
});

test('a round: each named place held in the glass in turn, against the clock', () => {
    const g = createSpotting(eye, targets, { order: [1, 2, 0], ask: 3, time: 20, hold: .8 }); assert.equal(g.current.name, 'west church');
    const hold = (t, seconds) => { const a = aimAt(eye, t), ev = []; for (let s = 0; s < seconds; s += .1) ev.push(...g.step(.1, a)); return ev; };
    assert.deepEqual(hold(targets[0], 2), [], 'the wrong place does not count'); assert.equal(g.state.seen.name, 'north tower');
    assert.deepEqual(hold(targets[1], .5), []); g.step(.1, { yaw: 0, pitch: 1 }); assert.equal(g.state.held, 0, 'losing it starts the hold again');
    assert(hold(targets[1], 1).includes('found')); assert.equal(g.current.name, 'east park');
    assert(hold(targets[2], 1).includes('found')); const last = hold(targets[0], 1); assert(last.includes('done')); assert.equal(g.state.phase, 'done'); assert.equal(g.state.found.length, 3);
    const slow = createSpotting(eye, targets, { time: 3 }); let ev = []; for (let s = 0; s < 4; s += .1) ev.push(...slow.step(.1, { yaw: 2, pitch: 0 })); assert(ev.includes('timeout')); assert.equal(slow.state.phase, 'timeout');
    assert.deepEqual(slow.step(.1, aimAt(eye, targets[0])), [], 'nothing counts after the time is up');
});

test('the way to a place in words: left / right by how far round, then higher / lower, then there', () => {
    assert.equal(turnWords(3), 'behind you'); assert.equal(turnWords(1.4), 'far round to your left'); assert.equal(turnWords(-1.4), 'far round to your right');
    assert.equal(turnWords(.5), 'to your left'); assert.equal(turnWords(-.1), 'a little right'); assert.equal(turnWords(.01, .05), 'a little higher'); assert.equal(turnWords(0, -.05), 'a little lower'); assert.equal(turnWords(0, 0), 'right there');
    const from = { x: 0, y: 27, z: 0 }, north = { x: 0, y: 27, z: -1000, r: 40 };
    // (yaw 0 looks north; a positive yaw turns left, to the west)
    let g = aimGuide({ yaw: -Math.PI / 2, pitch: 0 }, from, north); assert.ok(Math.abs(g.turn - Math.PI / 2) < 1e-9); assert.equal(g.words, 'far round to your left'); assert.equal(g.heat, 'far'); assert.equal(g.inside, false);
    g = aimGuide({ yaw: .2, pitch: 0 }, from, north); assert.equal(g.words, 'a little right'); assert.equal(g.heat, 'close');
    g = aimGuide({ yaw: .06, pitch: 0 }, from, north); assert.equal(g.heat, 'very close');
    g = aimGuide({ yaw: .01, pitch: 0 }, from, north); assert.equal(g.inside, true); assert.equal(g.heat, 'on it');
    // the tape: a bearing ahead sits in the middle, one to the right (east of north) on the right half, one behind is off it
    assert.ok(Math.abs(tapeAt(0, 0)) < 1e-9); assert.ok(tapeAt(0, -Math.PI / 8) > 0 && tapeAt(0, -Math.PI / 8) < 1); assert.ok(Math.abs(tapeAt(0, Math.PI)) > 1);
});

test('the hint: 8 s without getting closer grows the arrow, 14 s outlines the place, and it stays until the next place', () => {
    const h = createHint(); let level = 0, e = 1.5;
    for (let t = 0; t < 6; t += .1) { e -= .02; level = h.step(.1, e); } assert.equal(level, 0, 'getting closer: no hint'); assert.equal(h.trend, 'warmer');
    for (let t = 0; t < 2; t += .1) { e += .02; h.step(.1, e); } assert.equal(h.trend, 'colder');
    for (let t = 0; t < 6.5; t += .1) level = h.step(.1, e); assert.equal(level, 1);
    for (let t = 0; t < 6; t += .1) level = h.step(.1, e); assert.equal(level, 2);
    for (let t = 0; t < 3; t += .1) { e -= .04; level = h.step(.1, e); } assert.equal(level, 2, 'the outline stays while the player closes in');
    h.reset(); assert.equal(h.step(.1, 1), 0); assert.equal(h.lost, 0);
});
