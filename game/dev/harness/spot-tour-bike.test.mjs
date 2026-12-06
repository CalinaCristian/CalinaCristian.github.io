// The guided tour's "Rent a bike" stop: renting is the step. Once the player is on a bike the stop is done and the
// tour keeps running during the ride; a modal activity or a boat still holds it, and skipping a later stop never takes
// the rider off the bike. The crowd makes way for a standing player or rider. (Browser run of every visit:
// tourist-tour-bike-check.cjs.)
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SpotSession } from '../../src/spots/session.js';

function session(kinds) {
    const s = Object.create(SpotSession.prototype), calls = { cancelled: [], finished: 0 };
    const stops = kinds.map((kind, k) => ({ kind, label: kind, x: k * 20, z: 0, tx: k * 20, tz: 0, radius: 1.5, interaction: { r: 2.4 }, path: [[0, 0], [k * 20, 0]] }));
    Object.assign(s, {
        guide: { x: 0, z: 0, y: 0, speed: 0, phase: 0 }, ctl: { active: true, x: 0, z: 0, y: 0 }, riding: false,
        tour: { stops, i: 0, state: 'arrive', wait: 0, said: true, t: 0, walked: 0, travelled: 0, skipped: 0 },
        _navPath: (ax, az, bx, bz) => [[ax, az], [bx, bz]], _tourUI() {}, _routeLine() {}, _refreshMarkers() {},
        _finishTour() { calls.finished++; this.tour.state = 'done'; },
        cancelActivities: (reason) => calls.cancelled.push(reason),
    });
    return { s, calls, p: { x: 0, z: 1, y: 0 } };
}

test('waiting at the bike stop on foot keeps the stop open', () => {
    const { s, p } = session(['bike', 'activity']);
    for (let k = 0; k < 400; k++) s._updateTour(.05, p);
    assert.equal(s.tour.i, 0); assert.equal(s.tour.state, 'arrive');
});

test('renting the bike completes the stop and the guide leads on during the ride', () => {
    const { s, p } = session(['bike', 'activity']);
    s.ctl.active = false; s.riding = true; // (bike.js: the walker is parked, the session rides)
    assert.equal(s._tourHeldByActivity(), false, 'a bike ride does not hold the tour');
    s._updateTour(.05, p);
    assert.equal(s.tour.i, 1); assert.equal(s.tour.state, 'walk'); assert.equal(s.tour.stops[0].done, true);
    assert.match(s.tour.narr, /Bike rented/);
});

test('a bike stop that ends the tour finishes it at the rental', () => {
    const { s, p, calls } = session(['activity', 'bike']);
    s.tour.i = 1; s.riding = true; s.ctl.active = false;
    s._updateTour(.05, p);
    assert.equal(calls.finished, 1);
});

test('a rider who arrives at the bike stop already has the bike', () => {
    const { s, p } = session(['bike', 'activity']);
    s.tour.state = 'walk'; s.tour.said = false; s.riding = true; s.ctl.active = false;
    s._updateTour(.05, p);
    assert.equal(s.tour.i, 1);
});

test('a modal activity or a boat (walker parked, not on a bike) holds the tour', () => {
    const { s } = session(['activity']);
    s.ctl.active = false;
    assert.equal(s._tourHeldByActivity(), true);
    s.ctl.active = true;
    assert.equal(s._tourHeldByActivity(), false);
});

test('an activity stop is not completed by riding up to it', () => {
    const { s, p } = session(['activity', 'activity']);
    s.riding = true; s.ctl.active = false;
    for (let k = 0; k < 400; k++) s._updateTour(.05, p);
    assert.equal(s.tour.i, 0);
});

test('skipping a stop keeps the rider on the bike and still cancels a modal activity', () => {
    const a = session(['activity', 'activity']); a.s.riding = true; a.s.skipTourStop();
    assert.deepEqual(a.calls.cancelled, []); assert.equal(a.s.tour.i, 1); assert.equal(a.s.tour.skipped, 1);
    const b = session(['activity', 'activity']); b.s.skipTourStop();
    assert.deepEqual(b.calls.cancelled, ['tour-skip']);
});

// ---- the Palace of the Parliament's stand stands on the docking station OSM maps; a bike is no listed activity
import { readFileSync } from 'node:fs';
import { ACTIVITIES } from '../../src/spots/index.js';

test('the Palace of the Parliament stand is the mapped I\'Velo dock', () => {
    const data = JSON.parse(readFileSync(new URL('../../data/spots/buc-parliament.json', import.meta.url), 'utf8'));
    const dock = data.pois.find((p) => p.id === 'n11064727155');
    assert.equal(dock?.amenity, 'bicycle_rental'); assert.equal(dock.bicycle_rental, 'docking_station');
    const scene = readFileSync(new URL('../../src/spots/scenes/buc-parliament.js', import.meta.url), 'utf8');
    assert.match(scene, /p\.id === 'n11064727155'[^\n]*\n[^\n]*addBikeRental\(ctx, \{ x: dock\.x, z: dock\.z,/);
});

test('a bike ride is not one of the counted activities', () => {
    assert.ok(!ACTIVITIES.some((a) => a.id === 'bike'));
});

// ---- the crowd makes way for a standing player or rider instead of freezing in front of them
import { Crowd } from '../../src/spots/people.js';

test('a walker shuffles round a standing player on the far side and carries on', () => {
    const crowd = Object.assign(Object.create(Crowd.prototype), { colliders: null, peds: [], _floor: () => 0, _nextLine() {} });
    const player = { x: .15, z: 3 }, pts = []; for (let z = 0; z <= 12; z += 1) pts.push([0, z]);
    const p = { x: 0, z: 0, y: 0, line: { pts, links: [[], []] }, i: 1, dir: 1, off: 0, vmax: 1.3, speed: 1.3, phase: 0 };
    let closest = Infinity, minX = 0;
    for (let k = 0; k < 400 && p.z < 6; k++) {
        const dP = Math.hypot(player.x - p.x, player.z - p.z); closest = Math.min(closest, dP); minX = Math.min(minX, p.x);
        crowd._walk(p, .05, player, dP);
    }
    assert.ok(p.z >= 6, `the walker gets past the player (z = ${p.z.toFixed(2)})`);
    assert.ok(minX < -.3, `it steps to the side the player is not on (x down to ${minX.toFixed(2)})`);
    assert.ok(closest > .35, `without walking through the player (closest ${closest.toFixed(2)} m)`);
});

// ---- walkers and what stands on their route: round it, never in place against it, never inside one another
import { colliderIndex } from '../../src/spots/walker.js';
const lane = (n = 20) => { const pts = []; for (let z = 0; z <= n; z += 2) pts.push([0, z]); return { id: 0, pts, links: [[], []] }; };
const crowdWith = (colliders, peds = []) => Object.assign(Object.create(Crowd.prototype), { colliders: colliderIndex(colliders), peds, _floor: () => 0, _nextLine(p) { p.dir = -p.dir; p.i += p.dir * 2; p.turned = true; } });
const walkerOn = (line, extra = {}) => ({ id: 1, x: 0, z: 0, y: 0, line, i: 1, dir: 1, off: 0, vmax: 1.3, speed: 1.3, phase: 0, ...extra });

test('a walker walks round a stand placed on its route and carries on', () => {
    // a bike stand across the lane (4.4 x 1.8 m, like bike.js) with its terminal post at one end
    const crowd = crowdWith([{ x: 0.4, z: 9, hw: 2.2, hd: 0.9, angle: 0, r: 2.4, prop: true, h: 1.1, y: 0 }, { x: 3, z: 9, r: 0.3, hw: 0.3, prop: true, h: 1.7, y: 0 }]);
    const p = walkerOn(lane()); crowd.peds.push(p);
    let still = 0, worst = 0, last = [p.x, p.z];
    for (let k = 0; k < 1200 && p.z < 16 && !p.turned; k++) { crowd._walk(p, .05, null, 1e9); if (k % 40 === 39) { const d = Math.hypot(p.x - last[0], p.z - last[1]); still = d < .35 && p.speed > .3 ? still + 2 : 0; worst = Math.max(worst, still); last = [p.x, p.z]; } }
    assert.ok(p.z >= 16, `the walker gets past the stand (z = ${p.z.toFixed(2)}, x = ${p.x.toFixed(2)})`);
    assert.ok(worst < 2, `without walking in place (${worst} s)`);
});

test('a walker whose way is shut turns back instead of walking in place', () => {
    const crowd = crowdWith([{ x: 0, z: 9, hw: 30, hd: 0.5, angle: 0, r: 30 }]); // a wall across the lane
    const p = walkerOn(lane()); crowd.peds.push(p);
    let pressed = 0, worst = 0, back = false;
    for (let k = 0; k < 600; k++) { const z0 = p.z, x0 = p.x; crowd._walk(p, .05, null, 1e9); const moved = Math.hypot(p.x - x0, p.z - z0);
        pressed = p.speed > .3 && moved < .01 ? pressed + .05 : 0; worst = Math.max(worst, pressed); if (p.z < 4) back = true; }
    assert.ok(p.z < 9 - .5 - .35, 'it never enters the wall');
    assert.ok(worst < 1.6, `it does not walk in place against it (${worst.toFixed(2)} s)`);
    assert.ok(back, 'it walks back the way it came');
});

test('walkers ease apart instead of stacking on one spot', () => {
    const line = lane(), a = walkerOn(line, { id: 1 }), b = walkerOn(line, { id: 2, vmax: 1.31, speed: 1.31 }), stand = { id: 3, x: 0.1, z: 7, y: 0, act: 'watch' };
    const crowd = crowdWith([], [a, b, stand]);
    let jump = 0;
    for (let k = 0; k < 200; k++) for (const p of [a, b]) { const x0 = p.x, z0 = p.z; crowd._walk(p, .05, null, 1e9); if (k > 0) jump = Math.max(jump, Math.hypot(p.x - x0, p.z - z0)); }
    assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > .4, `two walkers that started on one spot are apart (${Math.hypot(a.x - b.x, a.z - b.z).toFixed(2)} m)`);
    assert.ok(jump < .13, `moved at walking pace, no snap (${jump.toFixed(3)} m in a frame)`);
});

test('a person who is not drawn is not an obstacle', () => {
    const crowd = Object.assign(Object.create(Crowd.prototype), { peds: [{ x: 1, z: 1, y: 0, yaw: 0, hidden: true }, { x: 2, z: 1, y: 0, yaw: 0 }] });
    assert.deepEqual(crowd.obstacles(1, 1, 3).map((o) => o.x), [2]);
});
