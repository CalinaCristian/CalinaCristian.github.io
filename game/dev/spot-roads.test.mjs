// The street geometry of the visits (game/src/spots/roads.js): plan only, no WebGL.
import test from 'node:test';
import assert from 'node:assert/strict';
import { planSpotRoads, roadLanes, roadSides, roadSurface, ROAD_Y } from '../src/spots/roads.js';
import { KERB_M, MARK } from '../src/road-surface.js';

const box = { x0: -200, z0: -200, x1: 200, z1: 200 };
const way = (id, k, pts, tags = {}) => ({ id, k, pts, ...tags });
const area = (p) => { let a = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) a += p[j][0] * p[i][1] - p[i][0] * p[j][1]; return Math.abs(a) / 2; };
const cross = () => ({
    city: 'seattle',
    ways: [
        way('a', 'secondary', [[-100, 0], [0, 0], [100, 0]], { lanes: '2' }),
        way('b', 'residential', [[0, -80], [0, 0], [0, 80]]),
        way('c', 'footway', [[30, -8], [30, 8]], { footway: 'crossing', crossing: 'traffic_signals' }),
        way('d', 'footway', [[-30, -8], [-30, 8]], { footway: 'crossing', crossing: 'unmarked' }),
    ],
});

test('carriageway, kerb and sidewalk pieces never overlap', () => {
    const plan = planSpotRoads(cross(), { detail: box, far: box, US: true });
    const all = [...plan.pieces.C, ...plan.pieces.K, ...plan.pieces.S];
    assert.ok(plan.pieces.C.length && plan.pieces.K.length && plan.pieces.S.length);
    // sample points: each lies in at most one piece
    let multi = 0;
    for (let x = -60; x <= 60; x += 0.37) for (let z = -30; z <= 30; z += 0.41) {
        let n = 0; for (const p of all) { if (x < p.bb[0] || x > p.bb[2] || z < p.bb[1] || z > p.bb[3]) continue; let s = 0, inside = true; for (let i = 0, j = p.poly.length - 1; i < p.poly.length; j = i++) { const v = (p.poly[i][0] - p.poly[j][0]) * (z - p.poly[j][1]) - (p.poly[i][1] - p.poly[j][1]) * (x - p.poly[j][0]); if (Math.abs(v) < 1e-6) { inside = false; break; } if (v > 0) { if (s < 0) { inside = false; break; } s = 1; } else { if (s > 0) { inside = false; break; } s = -1; } } if (inside) n++; }
        if (n > 1) multi++;
    }
    assert.equal(multi, 0);
});

test('the walking surface: road level on the carriageway, kerb height on the sidewalk, nothing on the verge', () => {
    const plan = planSpotRoads(cross(), { detail: box, far: box, US: true }), hw = plan.roads[0].hw;
    assert.equal(plan.lift(50, 0), ROAD_Y);
    assert.equal(plan.lift(50, hw + 1), ROAD_Y + KERB_M);
    assert.equal(plan.lift(50, -(hw + 1)), ROAD_Y + KERB_M);
    assert.equal(plan.lift(50, hw + 20), 0);
    assert.equal(plan.lift(0, 0), ROAD_Y, 'the junction is carriageway');
});

test('lane paint follows the tags: a US two-lane road has a double yellow centre line, an untagged residential none', () => {
    const plan = planSpotRoads(cross(), { detail: box, far: box, US: true });
    const lane = plan.marks.filter((m) => !m.zebra && !m.stop);
    assert.ok(lane.length > 10);
    for (const m of lane) { const z = m.q.reduce((a, p) => a + p[1] / 4, 0), x = m.q.reduce((a, p) => a + p[0] / 4, 0); assert.ok(Math.abs(z) < 0.25, 'only the centre of the secondary road is painted'); assert.ok(Math.abs(x) > plan.roads[1].hw, 'and not inside the junction'); }
    const ro = planSpotRoads({ ...cross(), city: 'bucharest' }, { detail: box, far: box, US: false }).marks.filter((m) => !m.zebra && !m.stop);
    assert.ok(ro.every((m) => area(m.q) < MARK.halfW * 2 * MARK.dashRO[0] + 1e-6), 'Bucharest: a dashed white centre line');
});

test('a marked crossing gets zebra bars kerb to kerb and, when signalled, a stop line on each approach; an unmarked one nothing', () => {
    const plan = planSpotRoads(cross(), { detail: box, far: box, US: true });
    assert.equal(plan.zebras.length, 1);
    const z = plan.zebras[0], bars = plan.marks.filter((m) => m.zebra), hw = plan.roads[0].hw;
    assert.equal(z.way, 'c');
    assert.ok(bars.length >= Math.floor((2 * hw - 1) / MARK.zebraPitch) - 1 && bars.length === z.bars);
    for (const b of bars) for (const p of b.q) { assert.ok(Math.abs(p[1]) <= hw + 1e-6); assert.ok(Math.abs(p[0] - 30) <= MARK.zebraLen / 2 + 1e-6); }
    assert.equal(z.stops.length, 2);
    assert.deepEqual(z.stops.map((s) => Math.sign(s.x - 30) * s.dir).sort(), [-1, -1], 'each stop line lies before the bars for its traffic');
});

test('tags decide sides, surface and lanes', () => {
    assert.deepEqual(roadSides({ k: 'residential' }), ['walk', 'walk']);
    assert.deepEqual(roadSides({ k: 'residential', sidewalk: 'right' }), ['kerb', 'walk']);
    assert.deepEqual(roadSides({ k: 'tertiary', sidewalk: 'separate' }), ['kerb', 'kerb']);
    assert.deepEqual(roadSides({ k: 'service' }), [null, null]);
    assert.ok(roadSurface({ surface: 'sett' }, false).pat[0] > 0);
    assert.ok(roadSurface({ surface: 'asphalt' }, true).pat.every((v) => v === 0));
    const two = roadLanes({ k: 'secondary', lanes: '2' });
    assert.equal(two.length, 2); assert.ok(two[0].off > 0 && two[0].dir === 1 && two[1].off < 0 && two[1].dir === -1, 'right-hand traffic');
    const one = roadLanes({ k: 'primary', lanes: '3', oneway: 'yes' });
    assert.equal(one.length, 3); assert.ok(one.every((l) => l.dir === 1) && Math.abs(one[1].off) < 1e-9);
});

test('a side street paved in setts or brick is flush with its separate sidewalks; a paved through road keeps its kerb', () => {
    const data = { city: 'seattle', ways: [
        way('a', 'secondary', [[-100, 0], [100, 0]], { lanes: '4', surface: 'bricks', sidewalk_both: 'separate' }),
        way('b', 'residential', [[-100, 60], [100, 60]], { surface: 'sett', sidewalk_both: 'separate' }),
    ] };
    const plan = planSpotRoads(data, { detail: box, far: box, US: true }), [a, b] = plan.roads;
    assert.deepEqual(a.sides, ['kerb', 'kerb']);
    assert.deepEqual(b.sides, [null, null]);
    assert.equal(plan.lift(0, a.hw + 0.1), ROAD_Y + KERB_M, 'the kerb stone of the brick avenue');
    assert.equal(plan.lift(0, 60 + b.hw + 0.1), 0, 'nothing raised beside the setts street');
});

test('traffic lanes snap onto the drawn lanes, one polyline per lane', () => {
    const plan = planSpotRoads(cross(), { detail: box, far: box, US: true }), L = plan.roads[0].lanes;
    const lanes = plan.snapLanes([{ pts: [[-90, 0.4], [-40, 0.4], [-20, 0.4]] }, { pts: [[-20, -0.2], [-40, -0.2], [-90, -0.2]] }]);
    for (const p of lanes[0].pts) assert.ok(Math.abs(p[1] - L.find((l) => l.dir === 1).off) < 1e-6);
    for (const p of lanes[1].pts) assert.ok(Math.abs(p[1] - L.find((l) => l.dir === -1).off) < 1e-6);
});
