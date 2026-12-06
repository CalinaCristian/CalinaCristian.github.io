// The other skaters on the Cișmigiu rink: ten minutes of it. Nobody inside anybody (or a visitor standing on the ice),
// nobody through the boards, nobody stalled, everybody anticlockwise, speed only from the stroke.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRinkSkaters, RINK, STYLE } from '../src/spots/rink-skaters.js';
import { inPoly } from '../src/spots/kit.js';

// a 40 x 36 m rink with rounded corners, turned 45° like the mapped one (x east / z south)
const ring = (() => { const out = [], hw = 20, hd = 18, rc = 5; for (const [cx, cz, a0] of [[hw - rc, hd - rc, 0], [-hw + rc, hd - rc, 90], [-hw + rc, -hd + rc, 180], [hw - rc, -hd + rc, 270]]) for (let a = a0; a <= a0 + 90; a += 15) { const x = cx + Math.cos(a * Math.PI / 180) * rc, z = cz + Math.sin(a * Math.PI / 180) * rc; out.push([(x - z) * Math.SQRT1_2 + 50, (x + z) * Math.SQRT1_2 + 120]); } return out; })();
const DT = 1 / 30;
function run(seconds, visitorAt = null, seed = 1883) {
    const sim = createRinkSkaters(ring, { seed }), log = { min: Infinity, pair: null, at: 0, out: 0, stall: 0, back: 0, snap: 0, styles: new Set(), laps: sim.units.map(() => 0), vmax: 0, strokeless: 0 };
    const visitor = visitorAt ? { ...visitorAt(sim), vx: 0, vz: 0, r: RINK.r } : null, prev = sim.bodies.map((b) => ({ x: b.x, z: b.z })), ang = sim.units.map((u) => Math.atan2(u.z - sim.centre[1], u.x - sim.centre[0]));
    for (let t = 0; t < seconds; t += DT) {
        const v0 = sim.units.map((u) => u.v); sim.step(DT, visitor);
        const c = sim.clearance(visitor); if (c.m < log.min) { log.min = c.m; log.pair = c.pair; log.at = t; }
        sim.units.forEach((u, i) => { if (u.slow > 10) log.stall++; const a = Math.atan2(u.z - sim.centre[1], u.x - sim.centre[0]); let d = a - ang[i]; d = Math.atan2(Math.sin(d), Math.cos(d)); ang[i] = a; log.laps[i] -= d / (Math.PI * 2); if (u.v > v0[i] + 1e-9 && !(u.stroking && u.k > .02)) log.strokeless++; log.vmax = Math.max(log.vmax, u.v); });
        sim.bodies.forEach((b, i) => { if (!inPoly(b.x, b.z, ring) || sim.boards(b.x, b.z) < b.r * .5) log.out++; const step = Math.hypot(b.x - prev[i].x, b.z - prev[i].z); if (step > 8 * DT + .02) log.snap++; prev[i].x = b.x; prev[i].z = b.z; log.styles.add(b.skate.style); assert(Number.isFinite(b.x + b.z + b.yaw + b.skate.phase + b.skate.k)); });
    }
    return { sim, log };
}

test('ten minutes: nobody inside anybody, nobody through the boards, nobody stalled or snapped', () => {
    for (const seed of [1883, 7, 2026]) {
        const { sim, log } = run(600, null, seed);
        assert(log.min > -.02, `seed ${seed}: units ${log.pair} overlap by ${(-log.min).toFixed(3)} m at ${log.at.toFixed(1)} s`);
        assert.equal(log.out, 0, 'on the ice, clear of the boards'); assert.equal(log.stall, 0, 'nobody stalled'); assert.equal(log.snap, 0, 'no jump of position');
        assert.equal(log.strokeless, 0, 'speed only builds in a stroke'); assert(log.vmax < 6.6, 'top speed ' + log.vmax);
        sim.units.forEach((u, i) => assert(log.laps[i] > (u.role === 'beginner' ? .5 : u.role === 'rester' ? .8 : 2), `${u.role} ${i} went round ${log.laps[i].toFixed(2)} times`));
        for (const s of [STYLE.swing, STYLE.rail, STYLE.handLeft, STYLE.handRight, STYLE.plough]) assert(log.styles.has(s), 'style ' + s + ' seen');
    }
});

test('a visitor standing on a lane is skated round, never through', () => {
    for (const k of [0, .7, .5]) {
        const { log } = run(240, (sim) => { const q = sim.lanes.get(k) || sim.rail; const p = q.at(q.L * .33); return { x: p.x, z: p.z }; });
        assert(log.min > -.02, `lane ${k}: ${log.pair} overlap by ${(-log.min).toFixed(3)} m at ${log.at.toFixed(1)} s`); assert.equal(log.stall, 0, 'nobody stuck behind the visitor'); assert.equal(log.out, 0);
    }
});

test('the couple skate side by side, hand in hand; beginners keep to the rail', () => {
    const { sim } = run(60);
    const pair = sim.units.find((u) => u.pair), [a, b] = pair.bodies, d = Math.hypot(a.x - b.x, a.z - b.z);
    assert(Math.abs(d - 2 * RINK.pair) < 1e-6); assert.deepEqual(new Set([a.skate.style, b.skate.style]), new Set([STYLE.handLeft, STYLE.handRight]));
    // the one on the right holds out the left hand: right of the heading (sin yaw, cos yaw) is (−cos yaw, sin yaw)
    const right = (a.x - pair.x) * -Math.cos(pair.yaw) + (a.z - pair.z) * Math.sin(pair.yaw) > 0 ? a : b; assert.equal(right.skate.style, STYLE.handLeft);
    for (const u of sim.units.filter((q) => q.role === 'beginner')) assert(sim.boards(u.x, u.z) < 2.6, 'a beginner ' + sim.boards(u.x, u.z).toFixed(2) + ' m from the boards');
});
