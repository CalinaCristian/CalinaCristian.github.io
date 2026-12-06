// The Arc's two activities, the pure parts: the signalised walk over several carriageways and the binocular round.
import test from 'node:test';
import assert from 'node:assert/strict';
import { signalPlan, footwayStages, onStage, createCrossing } from '../src/spots/crossing-signals.js';
import { aimAt, aimError, compassPoint, inGlass, createSpotting } from '../src/spots/spotting-game.js';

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
