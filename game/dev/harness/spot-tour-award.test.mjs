// A guided tour's activity stop is done the moment the activity gives its award (seaActivity / bucActivity →
// session.recordTourActivity), however the player then leaves it: by the activity's own way out, Leave, Esc, or by
// staying. The guide says so and waits while the activity still holds the walker, then leads on. A waiting guide
// steps aside for a player pressed against it. (Browser play-through: fremont-troll-check.cjs, "tour".)
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SpotSession } from '../../src/spots/session.js';
import { seaActivity } from '../../src/spots/scenes/sea-common.js';

function session(ids) {
    const s = Object.create(SpotSession.prototype), calls = { finished: 0, steps: [] };
    const stops = ids.map((id, k) => ({ kind: 'activity', label: id, x: k * 20, z: 0, tx: k * 20, tz: 0, radius: 1.5, interaction: { r: 2.4, tourActivityIds: [id] }, path: [[0, 0], [k * 20, 0]] }));
    Object.assign(s, {
        spot: { id: 'fremont-troll' }, progress: {}, guide: { x: 0, z: 0, y: 0, speed: 0, phase: 0 }, ctl: { active: true, x: 0, z: 0, y: 0 }, riding: false,
        tour: { stops, i: 0, state: 'arrive', wait: 0, said: true, t: 0, walked: 0, travelled: 0, skipped: 0 },
        _navPath: (ax, az, bx, bz) => [[ax, az], [bx, bz]], _tourUI() {}, _routeLine() {}, _refreshMarkers() {},
        _finishTour() { calls.finished++; this.tour.state = 'done'; },
        _guideStep(x, z, v) { calls.steps.push([x, z, v]); return { moved: true, dx: 0, dz: 0 }; },
    });
    return { s, calls, stops, p: { x: 0, z: 3, y: 0 } };
}

test('the award completes the stop while the activity still holds the walker, and the guide says it waits', () => {
    const { s, stops } = session(['up-the-troll', 'troll-beetle']);
    s.ctl.active = false; // (up at the hubcap eye)
    seaActivity(s, 'up-the-troll', 'fremont-troll');
    assert.equal(s.tour.i, 1); assert.equal(stops[0].done, true); assert.equal(s.tour.state, 'walk');
    assert.match(s.tour.narr, /stop is done/i);
    assert.equal(s._tourHeldByActivity(), true, 'the guide does not walk off while the player is still up there');
    s.ctl.active = true; s._updateTour(.05, { x: 0, z: 3, y: 0 }); // (back on foot)
    assert.match(s.tour.narr, /Follow the flag/);
});

test('leaving by the activity’s own way out afterwards does not skip the next stop', () => {
    const { s, stops } = session(['up-the-troll', 'troll-beetle']);
    s.ctl.active = false; seaActivity(s, 'up-the-troll', 'fremont-troll');
    s.ctl.active = true; s.completeTourActivity(stops[0]); // (participation.js: flow.complete())
    assert.equal(s.tour.i, 1); assert.equal(stops[1].done, undefined);
});

test('an award given on the ground leads straight on with the usual line', () => {
    const { s } = session(['up-the-troll', 'troll-beetle']);
    seaActivity(s, 'up-the-troll', 'fremont-troll');
    assert.equal(s.tour.i, 1); assert.match(s.tour.narr, /Follow the flag/);
});

test('the award of the last stop ends the tour', () => {
    const { s, calls } = session(['troll-beetle']);
    s.ctl.active = false; seaActivity(s, 'troll-beetle', 'fremont-troll');
    assert.equal(calls.finished, 1);
});

test('another activity’s award, or one of another visit, leaves the stop open', () => {
    const { s } = session(['up-the-troll', 'troll-beetle']);
    seaActivity(s, 'troll-beetle', 'fremont-troll'); seaActivity(s, 'up-the-troll', 'gum-wall');
    assert.equal(s.tour.i, 0); assert.equal(s.tour.state, 'arrive');
});

test('an activity left before its award keeps the tour on its stop', () => {
    const { s, p } = session(['up-the-troll', 'troll-beetle']);
    s.completeTourActivity(null); // (a cancelled flow completes nothing)
    for (let k = 0; k < 400; k++) s._updateTour(.05, p);
    assert.equal(s.tour.i, 0); assert.equal(s.tour.state, 'arrive');
});

test('a waiting guide steps aside, at a walk, for a player pressed against it', () => {
    const { s, calls } = session(['up-the-troll', 'troll-beetle']);
    s._updateTour(.05, { x: 0, z: 3, y: 0 }); assert.equal(calls.steps.length, 0, 'not while there is room');
    s._updateTour(.05, { x: 0, z: 0.5, y: 0 });
    assert.equal(calls.steps.length, 1); const [x, z, v] = calls.steps[0];
    assert.ok(z < 0, 'away from the player'); assert.ok(Math.abs(x) > 0.5, 'and out of the line the player walks'); assert.ok(v <= 1.4, 'at a walk');
    assert.ok(s.guide.speed > 0);
});
