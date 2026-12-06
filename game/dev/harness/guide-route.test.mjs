// The guiding path's router (game/src/spots/guide-route.js): the route keeps to what the player can walk (walls,
// water, steps, the visit's edge, the width of a bike), says why when there is none, is the same whether planned at
// once or in slices, and follows the player along the line. (Browser run of every visit: tourist-guide-path-check.cjs.)
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { RouteTrack, planGuideRoute, standingPlace, routeOpenAhead, noRouteText, GUIDE_MAX_M } from '../../src/spots/guide-route.js';
import { collide } from '../../src/spots/walker.js';
import { pathLength } from '../../src/spots/tour.js';

const flat = (extra = {}) => ({ heightAt: () => 0, groundAt: () => 0, ...extra });
const box = (x, z, hw, hd) => ({ x, z, hw, hd, angle: 0, r: Math.hypot(hw, hd) });
/** a wall along z = 0 from x = −30 to 30 with one opening of `gap` metres centred on x = 10 */
const wallWithGap = (gap = 2) => [box(-10 - gap / 4, 0, 20 - gap / 4, 0.2), box(20 + gap / 4, 0, 10 - gap / 4, 0.2)];
const plan = (ground, colliders, from, goal, opts) => { const p = planGuideRoute(ground, colliders, from, goal, opts); p.run(Infinity); return p; };
/** every 0.2 m of the route is clear of every collider at the player's own radius */
function clear(path, colliders, radius = 0.3) {
    for (let i = 1; i < path.length; i++) { const [ax, az] = path[i - 1], [bx, bz] = path[i], n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.2);
        for (let k = 0; k <= n; k++) if (collide(colliders, ax + (bx - ax) * k / n, az + (bz - az) * k / n, radius, 0.3)) return false; }
    return true;
}

test('open ground: a straight line to the place', () => {
    const p = plan(flat(), [], { x: 0, z: 0 }, { x: 20, z: 5, radius: 1.5 });
    assert.deepEqual(p.path, [[0, 0], [20, 5]]); assert.equal(p.reason, '');
});

test('a wall with one opening: the route goes through the opening, never through the wall', () => {
    const walls = wallWithGap(2), p = plan(flat(), walls, { x: -10, z: -12 }, { x: -10, z: 12, radius: 1.5 });
    assert.ok(p.path, 'a route exists');
    assert.ok(clear(p.path, walls), 'clear of the wall at the player\'s radius');
    assert.ok(p.path.some(([x, z]) => Math.abs(z) < 2 && Math.abs(x - 10) < 1.2), 'passes the opening');
    assert.ok(pathLength(p.path) > 40 && pathLength(p.path) < 60, `a detour by the opening, got ${pathLength(p.path).toFixed(1)} m`);
    const end = p.path.at(-1); assert.ok(Math.hypot(end[0] + 10, end[1] - 12) <= 1.5, 'ends within the place\'s reach');
});

test('planned in slices or at once: the same route', () => {
    const walls = wallWithGap(2), whole = plan(flat(), walls, { x: -10, z: -12 }, { x: -10, z: 12, radius: 1.5 });
    const sliced = planGuideRoute(flat(), walls, { x: -10, z: -12 }, { x: -10, z: 12, radius: 1.5 }); let slices = 0;
    assert.equal(sliced.done, false, 'a search is pending'); assert.equal(sliced.path, null);
    while (!sliced.run(0) && slices++ < 1e6) { /* one step of the search per call */ }
    assert.ok(slices > 3, 'it took several slices'); assert.deepEqual(sliced.path, whole.path);
});

test('no way in: no route, and the reason is said', () => {
    const room = [box(0, -4, 4.2, 0.2), box(0, 4, 4.2, 0.2), box(-4, 0, 0.2, 4.2), box(4, 0, 0.2, 4.2)];
    const shut = plan(flat(), room, { x: -20, z: 0 }, { x: 0, z: 0, radius: 1.5 }, { maxLength: 80 });
    assert.equal(shut.path, null); assert.equal(shut.reason, 'none'); assert.match(noRouteText(shut.reason), /No walking route/);
    const solid = plan(flat(), [box(0, 0, 4, 4)], { x: -20, z: 0 }, { x: 0, z: 0, radius: 1.5 });
    assert.equal(solid.path, null); assert.equal(solid.reason, 'closed'); assert.equal(solid.done, true);
    const far = planGuideRoute(flat(), [], { x: 0, z: 0 }, { x: GUIDE_MAX_M + 50, z: 0, radius: 1.5 });
    assert.equal(far.done, true); assert.equal(far.reason, 'far'); assert.match(noRouteText('far'), /Too far/);
    const upstairs = planGuideRoute(flat(), [], { x: 0, z: 0 }, { x: 10, z: 0, radius: 1.5, floorY: 6 });
    assert.equal(upstairs.reason, 'level'); assert.match(noRouteText('level'), /stairs/);
});

test('the visit\'s edge, water and a ledge are not walked through', () => {
    // the visit is the band |z| < 5 plus a corridor at x in 28..32: the route stays inside
    const inside = (x, z) => Math.abs(z) < 5 || (x > 28 && x < 32);
    const edge = plan(flat({ walkInside: inside }), [], { x: 0, z: 0 }, { x: 30, z: 20, radius: 1 });
    assert.ok(edge.path); for (const [x, z] of edge.path) assert.ok(inside(x, z), `(${x}, ${z}) is inside the visit`);
    // a pond across the straight line: round it
    const wet = (x, z) => Math.hypot(x - 15, z) < 6, pond = flat({ waterY: -0.5, groundAt: (x, z) => (wet(x, z) ? -1 : 0), heightAt: (x, z) => (wet(x, z) ? -1 : 0) });
    const dry = plan(pond, [], { x: 0, z: 0 }, { x: 30, z: 0, radius: 1 });
    assert.ok(dry.path); assert.ok(pathLength(dry.path) > 30.5);
    for (let i = 1; i < dry.path.length; i++) for (let k = 0; k <= 20; k++) { const x = dry.path[i - 1][0] + (dry.path[i][0] - dry.path[i - 1][0]) * k / 20, z = dry.path[i - 1][1] + (dry.path[i][1] - dry.path[i - 1][1]) * k / 20; assert.ok(!wet(x, z), 'dry all the way'); }
    // a 2 m ledge with no steps: the place on top has no route from below
    const ledge = flat({ groundAt: (x) => (x > 10 ? 2 : 0), heightAt: (x) => (x > 10 ? 2 : 0) });
    assert.equal(plan(ledge, [], { x: 0, z: 0 }, { x: 20, z: 0, radius: 1.5 }, { maxLength: 60 }).path, null);
    // steps of 0.3 m are walked
    const steps = flat({ groundAt: (x) => Math.max(0, Math.min(6, Math.floor(x - 5))) * 0.3, heightAt: (x) => Math.max(0, Math.min(6, Math.floor(x - 5))) * 0.3 });
    assert.ok(plan(steps, [], { x: 0, z: 0 }, { x: 20, z: 0, radius: 1.5 }).path);
});

test('a bike needs a wider opening than a walker', () => {
    const walls = wallWithGap(0.84), from = { x: 10, z: -8 }, goal = { x: 10, z: 8, radius: 1 };
    const walkInside = (x) => Math.abs(x) < 29; // (the wall runs from edge to edge of the visit: the opening is the only way)
    assert.ok(plan(flat({ walkInside }), walls, from, goal, { maxLength: 60 }).path, 'a walker passes 0.84 m');
    assert.equal(plan(flat({ walkInside, walkRadius: 0.5 }), walls, from, goal, { maxLength: 60 }).path, null, 'a bike does not');
});

test('leaning on a wall still gets a route', () => {
    const wall = [box(0, 0, 10, 0.2)], from = { x: 0, z: 0.51 }; // (the player's 0.3 m body fits; the planner's clearance does not)
    assert.ok(collide(wall, from.x, from.z, 0.34, 0.3)); assert.ok(standingPlace(flat(), wall, from.x, from.z));
    const p = plan(flat(), wall, from, { x: 0, z: 12, radius: 1.5 });
    assert.ok(p.path); assert.deepEqual(p.path[0], [0, 0.51], 'the line starts at the player');
});

test('progress along the line, straying, and a route that doubles back', () => {
    const T = new RouteTrack(); T.set([[0, 0], [10, 0], [10, 10]]);
    assert.equal(T.length, 20);
    T.advance(4, 0.5); assert.ok(Math.abs(T.s - 4) < 1e-9); assert.ok(Math.abs(T.off - 0.5) < 1e-9); assert.equal(T.remaining, 16);
    T.advance(10.5, 6); assert.ok(Math.abs(T.s - 16) < 1e-9); assert.equal(T.seg, 1);
    T.advance(30, 6); assert.ok(T.off > 19, 'far off the line');
    assert.deepEqual(T.pointAt(15, [0, 0]), [10, 5]); assert.deepEqual(T.pointAt(99, [0, 0]), [10, 10]);
    // out along one side of a wall and back along the other, 1 m apart: standing at the start is not "nearly there"
    const U = new RouteTrack(); U.set([[0, 0], [60, 0], [60, 1], [0, 1]]);
    U.advance(0, 0.4); assert.ok(U.s < 1, 'still at the start'); assert.ok(U.remaining > 119);
    const before = [U.x, U.z, U.at]; U.set([[0, 0], [1, 1]]); assert.deepEqual([U.x, U.z, U.at], before, 'a shorter route reuses the arrays');
    U.set(null); assert.equal(U.n, 0); assert.equal(U.remaining, 0);
});

test('a passage that closes ahead is noticed', () => {
    const walls = wallWithGap(2), p = plan(flat(), walls, { x: 10, z: -8 }, { x: 10, z: 8, radius: 1 }), T = new RouteTrack();
    T.set(p.path); T.advance(10, -8);
    assert.equal(routeOpenAhead(flat(), walls, T), true);
    assert.equal(routeOpenAhead(flat(), [...walls, box(10, 0, 1.2, 0.2)], T), false, 'the opening was shut');
});
