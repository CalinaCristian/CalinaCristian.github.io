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
    const crowd = Object.assign(Object.create(Crowd.prototype), { colliders: null, _floor: () => 0, _nextLine() {} });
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
