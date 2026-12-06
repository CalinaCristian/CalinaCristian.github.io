// Skating on the Cișmigiu rink: momentum, the boards, laps counted the way the others circle, a fall restarting the lap.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSkating, skatingLane, SKATE } from '../src/spots/skating.js';

// a 40 x 24 m rink, x east / z south
const ring = [[-20, -12], [20, -12], [20, 12], [-20, 12]];
const run = (sk, seconds, input, others) => { const all = []; for (let t = 0; t < seconds; t += .05) all.push(...sk.step(.05, input, others)); return all; };

test('ice has momentum: a push builds speed, letting go glides, the snow-plough stops', () => {
    const sk = createSkating(ring, { x: -15, z: 0, yaw: Math.PI / 2 }); // facing east
    run(sk, 1.5, { push: 1 }); const pushed = sk.speed; assert(pushed > 2.5 && pushed <= SKATE.top, 'pushed ' + pushed);
    run(sk, 1, {}); assert(sk.speed > pushed * .85, 'a second without pushing loses little speed');
    assert(sk.state.x > -15 && Math.abs(sk.state.z) < 1e-6, 'moved along the skates');
    run(sk, 3, { push: -1 }); assert.equal(sk.speed, 0);
});

test('turning the skates does not turn the glide at once', () => {
    const sk = createSkating(ring, { x: -15, z: 0, yaw: Math.PI / 2 }); run(sk, 1.5, { push: 1 });
    const before = Math.atan2(sk.state.vx, sk.state.vz); run(sk, .3, { turn: 1 });
    const skates = sk.state.yaw, glide = Math.atan2(sk.state.vx, sk.state.vz);
    assert(Math.abs(skates - before) > Math.abs(glide - before) + .1, 'the glide lags behind the skates');
});

test('the boards: a fall at speed, a hand on them when slow, never through them', () => {
    const fast = createSkating(ring, { x: 10, z: 0, yaw: Math.PI / 2 }); const ev = run(fast, 6, { push: 1 });
    assert(ev.includes('fall-boards')); assert.equal(fast.state.falls, 1); assert(fast.state.x < 20 - .5);
    assert(ev.includes('up'), 'gets up again'); assert.equal(fast.state.down, 0);
    const slow = createSkating(ring, { x: 17.5, z: 0, yaw: Math.PI / 2 }); const ev2 = run(slow, 3, { push: .25 });
    assert(!ev2.some((e) => e.startsWith('fall'))); assert(slow.state.x <= 20 - .5 && slow.free(slow.state.x, slow.state.z));
});

test('another skater in the way is a fall', () => {
    const sk = createSkating(ring, { x: -10, z: 0, yaw: Math.PI / 2 });
    assert(run(sk, 5, { push: 1 }, [{ x: -4, z: 0 }]).includes('fall-skater')); assert.equal(sk.state.cause, 'skater');
});

// follow a lane with the same inputs a player has
const follow = (sk, lane, seconds, onStep) => {
    const events = [];
    for (let t = 0; t < seconds && !sk.state.done; t += .05) {
        const d = sk.state; let bi = 0, bd = 1e9; lane.forEach((q, k) => { const dd = Math.hypot(q[0] - d.x, q[1] - d.z); if (dd < bd) { bd = dd; bi = k; } });
        // aim a few metres ahead along the lane
        let k = bi, left = 5; while (left > 0) { const a = lane[k % (lane.length - 1)], b = lane[(k + 1) % (lane.length - 1)]; left -= Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; k++; }
        const g = lane[k % (lane.length - 1)], fx = Math.sin(d.yaw), fz = Math.cos(d.yaw), dx = g[0] - d.x, dz = g[1] - d.z, ang = Math.atan2(dz * fx - dx * fz, dx * fx + dz * fz);
        events.push(...sk.step(.05, { push: sk.speed < 3.5 && Math.abs(ang) < .9 ? 1 : sk.speed > 4.2 ? -1 : 0, turn: ang > .1 ? 1 : ang < -.1 ? -1 : 0 }));
        onStep?.(sk, t);
    }
    return events;
};
const oval = []; for (let i = 0; i < 36; i++) { const a = i / 36 * Math.PI * 2; oval.push([Math.cos(a) * 26, Math.sin(a) * 16]); }

test('three laps the way the others skate (anticlockwise from above) finish; the other way never counts', () => {
    const lane = skatingLane(oval, .7);
    // anticlockwise from above with z south: east → north → west
    const a0 = Math.atan2(lane[0][1], lane[0][0]), a1 = Math.atan2(lane[1][1], lane[1][0]); assert(Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0)) < 0, 'the lane runs anticlockwise');
    const sk = createSkating(oval, { x: lane[0][0], z: lane[0][1], yaw: Math.atan2(lane[1][0] - lane[0][0], lane[1][1] - lane[0][1]) });
    const ev = follow(sk, lane, 400); assert.equal(ev.filter((e) => e === 'lap').length, 3); assert(ev.includes('done')); assert(sk.state.done && sk.state.falls === 0);
    const back = [...lane].reverse(), wrong = createSkating(oval, { x: back[0][0], z: back[0][1], yaw: Math.atan2(back[1][0] - back[0][0], back[1][1] - back[0][1]) });
    const ev2 = follow(wrong, back, 120); assert.equal(ev2.filter((e) => e === 'lap').length, 0); assert(wrong.state.wrongWay > 1.5);
});

test('a fall starts the lap in progress again and keeps the laps already done', () => {
    const lane = skatingLane(oval, .7), sk = createSkating(oval, { x: lane[0][0], z: lane[0][1], yaw: Math.atan2(lane[1][0] - lane[0][0], lane[1][1] - lane[0][1]) });
    follow(sk, lane, 400, (k) => { if (k.state.laps === 1 && k.state.lapAngle > 2 && !k.state.falls) { k.state.falls++; k.state.down = SKATE.down; k.state.vx = k.state.vz = 0; k.state.lapAngle = 0; } });
    assert.equal(sk.state.laps, 3); assert.equal(sk.state.falls, 1);
    const one = createSkating(ring, { x: 10, z: 0, yaw: Math.PI / 2 }); one.state.lapAngle = 3; run(one, 6, { push: 1 }); assert(one.state.falls >= 1 && one.state.lapAngle < 1, 'the real fall resets the lap angle');
});
