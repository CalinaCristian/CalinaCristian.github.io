import assert from 'node:assert/strict';
import test from 'node:test';
import { Pedestrians } from '../src/traffic.js';

// One usable kerb slot beyond an obstacle. Exercise live routing, including
// the real segment sampling, route simplification, and adoption logic.
function crossing() {
    const edge = { a: { x: -10, z: 0 }, dirx: 1, dirz: 0, nx: 0, nz: 1, len: 20 };
    const c = Object.create(Pedestrians.prototype);
    Object.assign(c, {
        t: { index: { near: () => [edge] } }, stats: {},
        ok: () => true, walkSpace: () => ({ cells: [{}] }), off: () => 5,
        freeWalkPoint: (x, z) => x === 0 && z === 5,
        roadAt: (x, z) => z < 4,
        clearWalkStep: (x, z) => !(Math.abs(x) < 2.8 && z > 0.5 && z < 3.6)
    });
    const actor = () => ({ e: edge, x: 0, z: 0, side: 1, dir: 1, legs: [], onRoad: false, state: 'walk' });
    return { c, actor };
}

test('pedestrians share a single search budget, make progress and take only clear legs from their own pose', () => {
    const { c, actor } = crossing(), people = [actor(), actor(), actor()];
    const expansions = people.map(() => 0);
    for (const [i, p] of people.entries()) {
        assert.equal(c.replanWalk(p, true), false);
        const job = c._detours.get(p), search = job.search;
        job.search = { next() { expansions[i]++; return search.next(); } };
        assert.equal(c.replanWalk(p, true), false);
        assert.equal(c._detours.get(p), job);
    }
    for (let f = 0; f < 180 && c._detours.size; f++) {
        const before = expansions.slice();
        c.advanceDetours();
        const count = expansions.reduce((n, value, i) => n + value - before[i], 0);
        assert.ok(count > 0 && count <= 16);
        if (f === 2) assert.ok(expansions.every(n => n > 0), 'no walker monopolizes the queue');
    }
    assert.equal(c._detours.size, 0);
    assert.equal(c.stats.leaveRoadReplanned, people.length);
    for (const p of people) {
        assert.deepEqual([p.x, p.z, p.state], [0, 0, 'legs']);
        assert.ok(p.legs.length > 1);
        let from = p;
        for (const leg of p.legs) {
            assert.ok(leg.escape && leg.cross && c.clearWalkSegment(from, leg, true));
            from = leg;
        }
        assert.deepEqual([from.x, from.z], [0, 5]);
    }
});

test('abandon a pending route when moved, talking, hurt, or following a different walk', () => {
    for (const change of [{ x: 1 }, { talkT: 1 }, { state: 'down' }, { react: true }, { legs: [{}] }, { relocating: true }]) {
        const { c, actor } = crossing(), p = actor();
        c.replanWalk(p);
        c.advanceDetours();
        assert.ok(c._detours.has(p));
        Object.assign(p, change);
        c.advanceDetours();
        assert.equal(c._detours.size, 0);
        assert.equal(c.stats.replans, undefined);
    }
});

test('a vehicle blocking a later leg while a route was being planned invalidates the whole route', () => {
    const { c, actor } = crossing(), p = actor();
    c.replanWalk(p);
    const goal = { x: 0, z: 5 };
    c._detours.get(p).search = (function* () {
        yield;
        return { goal, legs: [{ x: 3, z: 0 }, { x: 3, z: 5 }, goal] };
    })();
    const clear = c.clearWalkStep;
    c.clearWalkStep = (x, z) => clear(x, z) && !(x === 3 && z > 2 && z < 3);
    c.advanceDetours();
    assert.equal(c._detours.size, 0);
    assert.deepEqual(p, actor());
});

test('a delayed exit from a blocked crossing clears the old waiting timer', () => {
    const { c, actor } = crossing(), p = actor();
    Object.assign(p, { state: 'wait', legs: [{ cross: true }], waitT: 61 });
    assert.equal(c.replanWalk(p), false);
    p.waitT = 45;
    for (let f = 0; f < 60 && c._detours.size; f++) c.advanceDetours();
    assert.equal(p.state, 'legs');
    assert.equal(p.waitT, 0);
    assert.equal(c.stats.replans, 1);
});

test('an immediate clear exit supersedes a pending detour', () => {
    const { c, actor } = crossing(), p = actor();
    c.replanWalk(p);
    assert.ok(c._detours.has(p));
    c.clearWalkStep = () => true;
    assert.ok(c.replanWalk(p));
    assert.equal(c._detours.size, 0);
    assert.equal(p.legs.length, 1);
    assert.equal(c.stats.replans, 1);
});
