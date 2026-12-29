import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from '../vendor/three.module.min.js';
import { addTraffic } from '../src/spots/cars.js';
import { planSpotRoads } from '../src/spots/roads.js';
import { arcRoundabout } from '../src/spots/scenes/arcul-layout.js';
import { distPolyline, offsetPolyline } from '../src/spots/kit.js';

const pack = id => JSON.parse(readFileSync(new URL(`../data/spots/${id}.json`, import.meta.url), 'utf8'));
const box = { x0: -1100, x1: 1100, z0: -1100, z1: 1100 };
const turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
function run(pts, { stops = [], n = 1 } = {}) {
    const ctx = {
        scene: new THREE.Scene(), data: { city: 'seattle' }, extras: {}, ground: { heightAt: () => 0 },
        add(o) { this.scene.add(o); }, onUpdate(fn) { this.step = fn; },
    };
    const { cars } = addTraffic(ctx, { lanes: [{ pts, n, stops, kinds: ['sedan'] }] });
    const car = cars[0], session = { spot: ctx };
    const tick = (dt, walker) => ctx.step(dt, session, walker);
    const start = (s, speed) => { car.s = s; car.speed = car.vmax = speed; tick(0); };
    return { car, cars, start, tick, obstacles: ctx.extras.obstacles };
}

test('turning is spatially continuous in either direction, including a duplicated point', () => {
    for (const side of [-1, 1]) {
        const pts = [[0, 30], [0, 0], [0, 0], [30 * side, 0]];
        const a = run(pts), b = run(pts);
        a.start(20, 8); b.start(20, 8);
        const c = a.car, u = c.v.userData;
        assert.equal(u.wheelTravel, 0);
        for (let i = 1; i <= 150; i++) {
            const { x, z, yaw } = c, { wheelTravel, wheelSteer } = u;
            a.tick(1 / 60);
            assert.ok(Math.abs(turn(yaw, c.yaw)) < 0.046);
            assert.ok(Math.abs(u.wheelSteer - wheelSteer) < 0.04);
            assert.ok(Math.abs(u.wheelTravel - wheelTravel - Math.hypot(x - c.x, z - c.z)) < 1e-10);
            assert.ok(distPolyline(c.x, c.z, pts).d <= 1.00001);
            if (i === 75) {
                assert.ok(-side * u.wheelSteer > 0.4);
                assert.ok(Math.abs(c.yaw + side * Math.PI / 4) < 1e-9);
                assert.ok(Math.abs(a.obstacles()[0].fx + Math.sin(c.yaw)) < 1e-9);
            }
            if (i % 2 === 0) {
                b.tick(1 / 30);
                assert.ok(Math.hypot(c.x - b.car.x, c.z - b.car.z, turn(c.yaw, b.car.yaw)) < 1e-9);
            }
        }
        assert.equal(Math.abs(u.wheelSteer), 0);
    }
});

test('the stop line still holds the nose, releases on green and allows a car too close to brake', () => {
    let red = true;
    const stop = { x: 0, z: 30, closed: () => red };
    const { car, start, tick } = run([[0, 80], [0, 0], [-30, 0]], { stops: [stop] });
    start(10, 10);
    for (let i = 0; i < 1200; i++) tick(1 / 60);
    assert.ok(Math.abs(car.z - car.len / 2 - stop.z) < 1e-4);
    assert.ok(car.speed < 1e-4);
    assert.equal(car.stopAt, stop);
    red = false; tick(1 / 60);
    assert.equal(car.stopAt, null);
    assert.ok(car.speed > 0);
    red = true; start(stop.s - car.len / 2 - 0.2, 10);
    tick(1 / 30);
    assert.equal(car.speed, 10);
    assert.ok(car.s + car.len / 2 > stop.s);
});

test('a bus queued past the Prezan stop line waits outside the crossing when pedestrian green begins', () => {
    let red = false;
    const stop = { x: 30, z: 0, cross: { x: 42, z: 0 }, closed: () => red };
    const { car, start, tick } = run([[0, 0], [30, 0], [80, 0]], { stops: [stop] });
    car.len = 8.9;
    start(33.4, 0);
    car.vmax = 10;
    red = true;
    for (let i = 0; i < 320; i++) tick(0.05);
    assert.equal(car.s, 33.4);
    assert.equal(car.speed, 0);
    red = false;
    tick(.05);
    assert.ok(car.speed > 0);
    // A bus committed to the crossing must clear it.
    start(38, 9);
    red = true;
    tick(.05);
    assert.equal(car.speed, 9);
});

test('pedestrians and a stopped lead car still hold the queue, including wheel roll', () => {
    const { cars, tick } = run([[0, 120], [0, -60]], { n: 2 });
    const [rear, front] = cars;
    rear.s = 15; front.s = 35;
    tick(0);
    const walker = { x: 0, z: 70 };
    for (let i = 0; i < 1800; i++) tick(1 / 60, walker);
    const travel = rear.v.userData.wheelTravel;
    assert.ok(front.z - front.len / 2 > walker.z + 4);
    assert.ok(rear.z - front.z >= (front.len + rear.len) / 2 + 2.99);
    tick(1 / 30, walker);
    assert.ok(Math.abs(rear.v.userData.wheelTravel - travel) < 1e-6);
});

test('both lanes around Arcul de Triumf continue smoothly around the seam, while open routes reset off screen', () => {
    const data = pack('arcul-de-triumf'), ring = arcRoundabout(data).points;
    const roads = planSpotRoads(data, { far: box, detail: box });
    for (const lane of roads.snapLanes([{ pts: ring }, { pts: offsetPolyline(ring, -3.1) }])) {
        const { car, start, tick } = run(lane.pts);
        start(car.L - 3, 8);
        for (let i = 0; i < 45; i++) {
            const { x, z, yaw } = car;
            tick(1 / 60);
            assert.ok(car.v.visible && Math.hypot(car.x - x, car.z - z) < 0.134);
            assert.ok(Math.abs(turn(yaw, car.yaw)) < 0.03);
        }
    }
    const { car, start, tick } = run([[0, 120], [0, -60]]);
    start(car.L - 0.04, 9);
    tick(1 / 60);
    assert.equal(car.v.visible, false);
    assert.ok(Math.abs(car.v.userData.wheelTravel - 0.15) < 1e-9);
});

test('the Parliament ring does not snap to the opposite carriageway for one sample', () => {
    const roads = planSpotRoads(pack('buc-parliament'), { far: box, detail: box });
    const [, east] = roads.snapLanes([
        { pts: [[30,300],[24,120],[28,-10],[34,-114],[52,-194],[56,-263]] },
        { pts: [[60,-263],[56,-194],[52,-113],[106,-88],[151,-10],[151,32],[106,92],[48,124],[20,300]] },
    ]);
    const { car, start, tick } = run(east.pts);
    start(0, 10);
    for (let i = 0; i < 1000; i++) {
        const { yaw } = car;
        tick(1 / 60);
        // The former isolated excursion was at z ≈ −141, between the
        // median opening and the east turn. The earlier lane starts east.
        if (car.z > -190 && car.z < -130) assert.ok(car.x < 50, 'stay on the same carriageway approaching the turn');
        assert.ok(Math.abs(turn(yaw, car.yaw)) < 0.05);
    }
});
