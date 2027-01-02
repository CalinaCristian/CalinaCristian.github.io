import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import { TrafficLanes } from '../src/traffic-lanes.js';

function scene(long = false) {
    const a = { x: -24, z: 31, y: 0 }, b = { x: 36, z: 111, y: 0 };
    const edge = { a, b, len: 100, dirx: .6, dirz: .8, nx: -.8, nz: .6, lanesF: 2, lanesB: 2, laneW: 3.5 };
    a.edges = b.edges = [edge];
    const v = { edge, dir: 1, s: 40, lane: 1, laneCur: .35, latExtraCur: .12, speed: 10, long, bus: long,
        x: 0, z: 0, heading: 0, length: long ? 12 : 4.4, mesh: new THREE.Group(), route: [], hist: [] };
    return { t: new TrafficLanes(), edge, v };
}

test('a car and a bus on a straight share one offset while retaining the exact three path samples', () => {
    for (const long of [false, true]) for (const dir of [-1, 1]) {
        const { t, v } = scene(long);
        v.dir = dir;
        t.placeOnLane(v, true, 0);
        const d = long ? v.length * .36 : v.length * .5;
        v.s += .25;
        const expected = [0, d, -d].map(off => t.pathPoint(v, off, {}));
        let samples = 0;
        t.latOn = function (...args) { samples++; return TrafficLanes.prototype.latOn.apply(this, args); };
        t.placeOnLane(v, false, 1 / 40);
        assert.equal(samples, 1);
        assert.deepEqual([t._pc, t._pf, t._pr], expected);
    }
});

test('bridge pitch uses actual axle stations through a taper and reuses the bus steering probes', () => {
    for (const long of [false, true]) {
        const { t, v, edge } = scene(long);
        const grade = (x, z) => .01 * x + .02 * z;
        Object.assign(edge, { widthRun: true, kerbTaper: true, wL: 3.5, wR: 2.8, taperR: [.7, 0], sourceBridgeGrade: { known: true, heightAtWorld: grade } });
        v.s = 9;
        v.latBlend = .7;
        const d = v.length * .36;
        const [F, R] = [d, -d].map(off => t.pathPoint(v, off, {}));
        const probes = [], heights = [];
        t.pathPoint = function (v, off, out) { probes.push(off); return TrafficLanes.prototype.pathPoint.call(this, v, off, out); };
        t.world = { roadHeight(x, z, hint) { heights.push({x, z}); assert.equal(hint.edge, edge); return grade(x, z) + .24; } };
        t.placeOnLane(v, false, 1 / 30);
        assert.deepEqual(heights, [F, R]);
        assert.deepEqual(probes, long ? [0, d, -d] : [0, 2.2, -2.2, d, -d]);
        const pitch = Math.atan((grade(F.x, F.z) - grade(R.x, R.z)) / Math.hypot(F.x - R.x, F.z - R.z));
        assert.ok(Math.abs(v.mesh.rotation.x - pitch) < 1e-10);
    }
});

test('a queue avoids rewriting identical Euler angles but restores a mesh moved by interpolation', () => {
    const { t, v } = scene();
    v.speed = 0;
    t.placeOnLane(v, true, 0);
    const rot = v.mesh.rotation, initial = rot.toArray();
    let writes = 0;
    rot.set = function (...args) { writes++; return THREE.Euler.prototype.set.apply(this, args); };
    for (let i = 0; i < 20; i++) t.placeOnLane(v, false, 1 / 30);
    assert.equal(writes, 0);
    rot.y += .35;
    t.placeOnLane(v, false, 1 / 30);
    assert.equal(writes, 1);
    assert.deepEqual(rot.toArray(), initial);
    rot.y = -0;
    v.heading = 0;
    t.placeOnLane(v, false, 1 / 30);
    assert.equal(rot.y, v.heading);
});

test('a changed leg during route validation counts the prefix only once and extends to the same horizon', () => {
    const { t, v } = scene();
    const leg = len => ({ e: { len }, dir: 1 });
    const added = leg(70);
    let draws = 0;
    t.turnLaneAllows = () => true;
    t.laneOnNext = (_, lane) => lane;
    t.chooseNext = () => { draws++; return added; };
    v.route = [leg(50), leg(30)]; // 60 m to the node + 80 m ahead
    t.ensureRoute(v);
    t.ensureRoute(v);
    assert.equal(draws, 0);
    v.route[1].e = { len: 10 };
    t.ensureRoute(v);
    assert.equal(draws, 1);
    assert.equal(v.route[2], added);
    t.ensureRoute(v);
    v.s = 95;
    t.ensureRoute(v);
    assert.equal(draws, 2);
});
