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

// ---- the guide on a bike (guide-bike.js): takes the stand's end bike when the player rides during the tour, leads at
// the rider's pace, waits with a foot down, never moves by a jump or through a collider, and gets off at an activity
import { GuideBike, leadSpeed, cornerSpeed, GUIDE_RIDE } from '../../src/spots/guide-bike.js';
import { collide } from '../../src/spots/walker.js';
import { RIDE } from '../../src/crowd.js';
import { CRANK, CRANK_R } from '../../src/spots/bike.js';

/** a flat visit: the guide at the origin, the stand's end bike 3 m east facing −z, one activity stop 150 m north (−z) */
function ridingTour(colliders = [], stopZ = -150) {
    const s = Object.create(SpotSession.prototype), ground = { heightAt: () => 0, groundAt: () => 0 };
    const spare = { x: 3, z: 0, y: 0, yaw: 0, colour: '#2f9e44', mesh: { removeFromParent() {}, traverse() {} }, collider: { x: 3, z: 0, hw: 0.3, hd: 0.9, angle: 0, r: Math.hypot(0.3, 0.9), prop: true, h: 1.1, y: 0 } };
    const all = colliderIndex([spare.collider, ...colliders]);
    Object.assign(s, {
        spot: { id: 'test', colliders: all, ground, crowd: null, ctx: { extras: {} }, scene: { add() {} } },
        guide: { x: 0, z: 0, y: 0, yaw: 0, tyaw: 0, speed: 0, phase: 0, look: { scale: 1 } }, ctl: { active: false, x: 0, z: 2, y: 0, heading: 0, speed: 0 }, riding: true,
        ui: { bubbles: null, toast() {} }, _seen: new Set(), _tourUI() {}, _routeLine() {}, _refreshMarkers() {},
    });
    const stop = { kind: 'activity', label: 'activity', x: 0, z: stopZ, radius: 1.5, interaction: { r: 2.4 } };
    s.tour = { stops: [stop], i: 0, state: 'walk', wait: 0, said: false, t: 0, walked: 0, travelled: 0, skipped: 0 };
    stop.path = s._legPath(stop); stop.wi = 1; [stop.tx, stop.tz] = stop.path.at(-1);
    s.guideBike = new GuideBike(s, { spare });
    const p = s.ctl, frame = (dt = 0.05) => { const pos = { x: p.x, z: p.z, y: 0 }; s._updateTour(dt, pos); s.guideBike.update(dt, pos); };
    return { s, p, stop, frame, GB: s.guideBike, G: s.guide, all };
}

test('the lead speed keeps the guide ahead of the rider and within a bike\'s speeds', () => {
    assert.ok(leadSpeed(5.5, 4, false) > 5.5, 'a rider close behind: faster than the rider');
    assert.ok(leadSpeed(5.5, 20, false) < 5.5, 'a rider far behind: slower than the rider');
    assert.equal(leadSpeed(0, 30, false), GUIDE_RIDE.roll, 'a rider who stands: rolling pace until the guide waits');
    assert.ok(leadSpeed(11, 3, true) > 11 && leadSpeed(11, 3, true) <= GUIDE_RIDE.fast, 'a sprinting rider in front: caught up, never past the top speed');
    assert.ok(leadSpeed(0, 3, true) >= GUIDE_RIDE.catchUp);
    assert.ok(cornerSpeed(0) === GUIDE_RIDE.fast && cornerSpeed(Math.PI / 2) < 2 && cornerSpeed(0.6) > cornerSpeed(1.2), 'corners are taken slower the sharper they are');
});

test('the ride pose is fitted to the rental bike: the crank the feet turn about, the hips over the saddle', () => {
    assert.equal(RIDE.CRANK_Y, CRANK[0]); assert.equal(RIDE.CRANK_Z, CRANK[1]); assert.equal(RIDE.CRANK_R, CRANK_R);
    // the hip-to-ankle reach over the whole turn of the crank: within the leg's length, never folded shut
    let far = 0, near = 9; for (let a = 0; a < 6.3; a += 0.1) { const d = Math.hypot(RIDE.HIP_Y - (CRANK[0] + CRANK_R * Math.cos(a) + RIDE.FOOT_Y), RIDE.HIP_Z - (CRANK[1] + CRANK_R * Math.sin(a) + RIDE.FOOT_Z)); far = Math.max(far, d); near = Math.min(near, d); }
    assert.ok(far < 0.4 + RIDE.SHIN - 0.02 && near > 0.3, `the foot stays on the pedal all the way round (reach ${near.toFixed(2)} to ${far.toFixed(2)} m of a ${(0.4 + RIDE.SHIN).toFixed(2)} m leg)`);
    assert.ok(RIDE.HIP_Y > 0.93 && RIDE.HIP_Y < 1.02 && Math.abs(RIDE.HIP_Z - 0.22) < 0.06, 'the hips are on the saddle (top 0.955 m, 0.22 m behind the middle)');
});

test('the guide walks to the bike, gets on, leads the rider at the rider\'s speed and gets off at the activity', () => {
    const { s, p, frame, GB, G, stop } = ridingTour();
    const modes = [GB.mode], speeds = [], gaps = []; let jump = 0, ahead = true;
    for (let k = 0; k < 4000 && s.tour.state === 'walk'; k++) {
        const x0 = G.x, z0 = G.z; frame();
        jump = Math.max(jump, Math.hypot(G.x - x0, G.z - z0));
        if (GB.mode !== modes.at(-1)) modes.push(GB.mode);
        if (GB.mounted) { // the rider pedals at up to 9 m/s and brakes 3 m behind the guide
            p.speed = Math.max(0, Math.min(9, p.speed + (p.z - G.z > 3 ? 3 : -6) * 0.05)); p.z -= p.speed * 0.05;
            if (GB.b.v > 1 && stop.tz - G.z < -15) { speeds.push([GB.b.v, p.speed]); gaps.push(p.z - G.z); if (G.z > p.z) ahead = false; }
        }
        if (GB.onBike) assert.ok(G.ride && G.ride.k > 0, 'the figure is in the ride pose while on the bike');
    }
    assert.deepEqual(modes, ['foot', 'fetch', 'mount', 'ride'], 'foot → walks to the bike → gets on → rides');
    assert.equal(s.tour.state, 'arrive', 'the guide reaches the stop on the bike');
    assert.ok(jump <= GUIDE_RIDE.fast * 0.05 + 0.01, `no jump: at most a frame of riding at a time (${jump.toFixed(2)} m)`);
    const cruise = speeds.slice(Math.floor(speeds.length / 3)), avg = (k) => cruise.reduce((n, v) => n + v[k], 0) / cruise.length;
    assert.ok(avg(0) > 7 && Math.abs(avg(0) - avg(1)) < 1, `the guide rides at the rider's speed (guide ${avg(0).toFixed(1)}, rider ${avg(1).toFixed(1)} m/s)`);
    assert.ok(ahead && Math.max(...gaps) < GUIDE_RIDE.waitAt, 'ahead of the rider, in sight');
    // the stop is an activity on foot: the guide gets off and the bike stands there, solid
    for (let k = 0; k < 100; k++) frame();
    assert.equal(GB.mode, 'foot'); assert.equal(G.ride, null);
    const b = GB.state();
    assert.ok(b.collider && Math.abs(GB.collider.x - b.x) < 1e-6 && Math.abs(GB.collider.z - b.z) < 1e-6, 'the stood bike has its collider where it stands');
    assert.ok(collide(s.spot.colliders, b.x, b.z, 0.3, 0.3), 'and the index finds it there');
    assert.ok(Math.abs(Math.hypot(G.x - b.x, G.z - b.z) - GUIDE_RIDE.side) < 0.05, 'the guide stands beside it');
    assert.ok(Math.abs(b.roll - GUIDE_RIDE.kickstand) < 0.02, 'on its stand, not fallen and not gone');
});

test('the guide on a bike waits with a foot down for a rider who stays behind, then rides on', () => {
    const { s, p, frame, GB, G } = ridingTour();
    for (let k = 0; k < 400 && !GB.mounted; k++) frame();
    assert.ok(GB.mounted);
    for (let k = 0; k < 600; k++) frame(); // the rider never moves
    const gap = Math.hypot(G.x - p.x, G.z - p.z);
    assert.ok(GB.b.v === 0 && gap > GUIDE_RIDE.goAt && gap < GUIDE_RIDE.waitAt + 6, `stopped ${gap.toFixed(1)} m ahead`);
    assert.ok(G.ride.foot > 0.99 && GB.waiting && Number.isFinite(G.headTo), 'a foot on the ground, looking back');
    assert.equal(s.tour.state, 'walk');
    p.z = G.z + 5; p.speed = 5; for (let k = 0; k < 60; k++) frame();
    assert.ok(GB.b.v > 2 && G.ride.foot < 0.05, 'the rider is back: the guide rides on');
});

test('the guide gets off and walks on when the rider gets off, and takes the bike again when they ride again', () => {
    const { s, p, frame, GB, G } = ridingTour();
    for (let k = 0; k < 400 && !GB.mounted; k++) frame();
    for (let k = 0; k < 100; k++) { frame(); p.z = G.z + 6; p.speed = GB.b.v; }
    s.riding = false; s.ctl.active = true; p.speed = 1.7;
    let rolled = 0; const z0 = G.z;
    for (let k = 0; k < 200 && GB.mode !== 'foot'; k++) { frame(); p.z = G.z + 3; rolled = z0 - G.z; }
    assert.equal(GB.mode, 'foot', 'the guide got off'); assert.ok(rolled < 12, `after braking, not at once (${rolled.toFixed(1)} m)`);
    const bike = GB.state(), walked = G.z;
    for (let k = 0; k < 100; k++) { frame(); p.z = G.z + 3; assert.ok(G.speed <= 4.5 + 1e-9, 'walking pace on foot'); }
    assert.ok(G.z < walked - 3, 'the tour goes on on foot'); assert.equal(GB.state().x, bike.x); assert.equal(GB.state().z, bike.z);
    s.riding = true; s.ctl.active = false; // the player rides again: the guide walks back to its bike
    for (let k = 0; k < 600 && !GB.mounted; k++) { frame(); }
    assert.ok(GB.mounted && GB.stats.mounts === 2, 'and gets on again');
});

test('the guide\'s bike rides round what stands on the way, never through it', () => {
    // a kiosk on the straight line and a wall with one gap further on
    const kiosk = { x: 0, z: -40, hw: 2, hd: 2, angle: 0, r: Math.hypot(2, 2) };
    const wall = [{ x: -16, z: -80, hw: 14.5, hd: 0.4, angle: 0, r: 15 }, { x: 16, z: -80, hw: 14.5, hd: 0.4, angle: 0, r: 15 }];
    const { s, p, frame, GB, G } = ridingTour([kiosk, ...wall]);
    let touched = 0, least = Infinity;
    for (let k = 0; k < 6000 && s.tour.state === 'walk'; k++) {
        frame(); if (GB.mounted) { p.speed = Math.max(0, Math.min(9, p.speed + (Math.hypot(p.x - G.x, p.z - G.z) > 3 ? 3 : -6) * 0.05)); const d = Math.hypot(G.x - p.x, G.z - p.z) || 1; p.x += (G.x - p.x) / d * p.speed * 0.05; p.z += (G.z - p.z) / d * p.speed * 0.05; }
        if (!GB.onBike) continue;
        const b = GB.state(), fx = -Math.sin(b.heading), fz = -Math.cos(b.heading);
        for (const u of [0.85, 0.4, 0, -0.4, -0.85]) { const x = b.x + fx * u, z = b.z + fz * u; if (collide([kiosk, ...wall], x, z, 0.05, 0.3)) touched++;
            for (const c of [kiosk, ...wall]) least = Math.min(least, Math.max(Math.abs(x - c.x) - c.hw, Math.abs(z - c.z) - c.hd)); }
    }
    assert.equal(s.tour.state, 'arrive', `the leg is ridden to its end (guide at ${G.x.toFixed(1)}, ${G.z.toFixed(1)}, ${GB.mode})`);
    assert.equal(touched, 0, 'no part of the bike is ever inside the kiosk or the wall');
    assert.ok(least > 0.1, `clear of them by ${least.toFixed(2)} m`);
    assert.equal(GB.stats.relaxed, 0); assert.equal(GB.stats.gaveUp, 0);
});

test('a person on a bike is as long as the bike for whoever must walk or ride round them', () => {
    const crowd = Object.assign(Object.create(Crowd.prototype), { peds: [{ x: 0, z: 0, y: 0, yaw: 0, ride: { k: 1 } }, { x: 3, z: 0, y: 0, yaw: 0 }] });
    assert.deepEqual(crowd.obstacles(0, 0, 5).map((o) => o.length), [1.7, 0.34]);
});

test('a moved collider is found at its new place', () => {
    const c = { x: 0, z: 0, hw: 0.3, hd: 0.9, angle: 0, r: 1 }, index = colliderIndex([c]);
    c.x = 200; c.z = -70; index.move(c);
    assert.ok(collide(index, 200, -70, 0.3)); assert.equal(collide(index, 0, 0, 0.3), null);
});

test('on a route that doubles back the guide waits for the rider behind its wheel, however near the stop they are', () => {
    const { s, p, frame, GB, G } = ridingTour();
    for (let k = 0; k < 400 && !GB.mounted; k++) frame();
    // the guide rides away from the stop for a stretch (heading +z); the rider, 25 m behind its wheel, is nearer the stop
    GB.b.x = G.x = 0; GB.b.z = G.z = -40; GB.b.h = Math.PI; GB.b.v = 6; p.x = 0; p.z = -65; p.speed = 0;
    assert.equal(GB.inFront(p), false);
    for (let k = 0; k < 80; k++) frame();
    assert.equal(GB.b.v, 0, 'it stops instead of sprinting off'); assert.ok(GB.waiting && G.ride.foot > 0.9);
    p.z = -30; assert.equal(GB.inFront(p), true, 'a rider past the front wheel is in front');
});
