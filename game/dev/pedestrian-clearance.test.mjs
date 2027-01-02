// Run the walker against a fresh grid query on every step. Reuse must
// leave the relaxation order and final coordinates unchanged.
import assert from 'node:assert/strict';
import test from 'node:test';
import { PedestriansWalk } from '../src/pedestrians-walk.js';

function walkers(buildings) {
    const w = new PedestriansWalk();
    w.t = { world: { buildings }, stats: {} };
    w.stats = {};
    w.buildObstacles();
    return w;
}

test('a moving actor reuses static clearance only until a possible contact', () => {
    const w = walkers([{ prop: true, x: 0, z: 0, r: .17 }]);
    const p = { state: 'walk', x: -.62, z: 0 };
    const grid = w.obsGrid, query = grid.query.bind(grid);
    let calls = 0;
    grid.query = (...args) => { calls++; query(...args); };
    assert.equal(w.clearObstacles(p), false);
    p.x = -.58;
    assert.equal(w.clearObstacles(p), false);
    assert.equal(calls, 1);
    p.x = -.46;
    assert.equal(w.clearObstacles(p), true);
    assert.ok(p.x < -.47);
});

test('crossing into a new bucket can expose a large obstacle outside the previous grid query', () => {
    const w = walkers([{ prop: true, x: -4.01, z: 0, r: 3.7 }]);
    const p = { state: 'walk', x: -.68, z: 0 };
    assert.equal(w.clearObstacles(p), false);
    p.x = -.71;
    assert.equal(w.clearObstacles(p), true);
    assert.ok(p.x > -.01);
    w.t.world.buildings = [];
    w.buildObstacles();
    assert.equal(w.clearObstacles(p), false);
    w.t.world.buildings = [{ prop: true, x: p.x, z: p.z, r: .3 }];
    w.buildObstacles();
    assert.equal(w.clearObstacles(p), true);
});

test('walls of props, rotated benches, poles and cell boundaries agree with uncached push-out', () => {
    const w = walkers(Array.from({ length: 150 }, (_, i) => ({
        x: Math.sin(i * 33) * 30, z: Math.cos(i * 14) * 6,
        prop: true, r: .4, hw: i % 2 ? .7 : 0, hd: .16, angle: i * .4
    })));
    const p = { state: 'walk' };
    for (let i = 0; i < 6000; i++) {
        p.x = i / 100 - 30;
        p.z = Math.sin(i / 45) * 6;
        const fresh = { x: p.x, z: p.z };
        const hit = w.obsClamp(fresh);
        assert.equal(w.clearObstacles(p), !!hit);
        assert.equal(p.x, fresh.x);
        assert.equal(p.z, fresh.z);
    }
});
