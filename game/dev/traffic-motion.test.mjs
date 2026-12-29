import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import { Traffic } from '../src/traffic.js';
import { edgeSpeed } from '../src/nav.js';
import { prepareMotion, presentMotion } from '../src/traffic-motion.js';

class TestTraffic extends Traffic { setupTransit() {} buildBusStops() {} spawnAll() {} }
function scene({ city = 'seattle', kind = 'sedan', turn = 0, radius = 11, shift = 0 } = {}) {
    const node = (id, x, z) => ({ id, x, z, y: 0, edges: [], radius });
    const edge = (id, a, b) => {
        const len = Math.hypot(b.x - a.x, b.z - a.z), dirx = (b.x - a.x) / len, dirz = (b.z - a.z) / len;
        const e = { id, a, b, len, dirx, dirz, nx: -dirz, nz: dirx, laneW: 3.4, lanesF: 1, lanesB: 1, halfW: 3.4, type: 'primary' };
        a.edges.push(e); b.edges.push(e);
        return e;
    };
    const a = node(0, 0, 0), b = node(1, 0, -1000), c = node(2, -100 * Math.sin(turn), -1000 - 100 * Math.cos(turn));
    const e = edge(0, a, b), exit = edge(1, b, c); exit.laneCenterShiftM = shift;
    const graph = { nodes: [a, b, c], edges: [e, exit] };
    const t = new TestTraffic({ graph, buildings: [], walkTop: () => .13 }, { id: city }, new THREE.Scene(), { maxPeds: 0 });
    const v = t.spawn({ edge: e, dir: 1, lane: 0, s: 100, kind });
    t.observerCamera = new THREE.PerspectiveCamera();
    const view = x => { t.observerCamera.position.set(x, 1.5, v.z); t.observerCamera.updateMatrixWorld(); };
    view(0);
    return { t, v, exit, view };
}

test('both turns through wide junctions are continuous at every frame rate, with matching mesh and wheel steering', () => {
    for (const dt of [1 / 30, 1 / 60, 1 / 120]) for (const sign of [1, -1]) {
        const { t, v, exit } = scene({ turn: sign * Math.PI / 2 });
        v.s = v.edge.len - 20; v.route = [{ e: exit, dir: 1 }]; v.speed = 5;
        t.placeOnLane(v, true, 0);
        let total = 0, peakSteer = 0, distance = 0;
        for (let frame = 0; frame < 8 / dt; frame++) {
            const { x, z, heading } = v;
            prepareMotion(v, 0, dt);
            v.s += dt * v.speed;
            if (v.s >= v.edge.len) t.advance(v);
            if (v.transition > 0) v.transition -= dt;
            t.placeOnLane(v, false, dt); presentMotion(v, dt);
            const yaw = Math.abs(v.heading - heading), travel = Math.hypot(v.x - x, v.z - z);
            total += yaw; distance += travel; peakSteer = Math.max(peakSteer, v.mesh.userData.wheelSteer * sign);
            assert.ok(yaw <= 1.55 * dt + 1e-9, 'no sudden pivots');
            assert.ok(travel <= v.speed * dt * 1.1, 'physical movement stays bounded');
            assert.equal(v.mesh.rotation.y, v.heading); assert.equal(v.mesh.position.x, v.x); assert.equal(v.mesh.position.z, v.z);
        }
        assert.ok(Math.abs(v.heading - sign * Math.PI / 2) < .001);
        assert.ok(total < 93 * Math.PI / 180, 'a 90 degree turn never flicks back and forth');
        assert.ok(peakSteer > .2 && peakSteer <= .58);
        assert.ok(Math.abs(v.mesh.userData.wheelTravel - distance) < 1e-6);
    }
});

test('the planned chord across a lateral lane shift is unchanged when the centre passes the node', () => {
    const { t, v, exit } = scene({ shift: 3 });
    v.s = v.edge.len; v.route = [{ e: exit, dir: 1 }];
    const points = () => [-13, -10, -8, -.5, 0, .5, 8, 10, 13].map(s => t.pathPoint(v, s, {}));
    const before = points(); t.advance(v); const after = points();
    for (let i = 0; i < before.length; i++) assert.ok(Math.hypot(before[i].x - after[i].x, before[i].z - after[i].z) < 1e-8);
});

test('bus lane changes steer the front while the rear axle rolls along the body axis', () => {
    for (const kind of ['stb-bus', 'trolleybus', 'kcm-bus', 'kcm-artic']) for (const sign of [-1, 1]) {
        let reference;
        for (const hz of [30, 60, 120]) {
            const { t, v } = scene({kind, city:kind.startsWith('kcm') ? 'seattle' : 'bucharest'});
            v.edge.lanesF = 2;
            v.lane = v.laneCur = sign > 0 ? 0 : 1;
            t.placeOnLane(v, true, 0);
            const start = v.x, dt = 1/hz, rear = v.length/2 - (kind === 'kcm-artic' ? 1.9 : 3.6);
            v.lane += sign;
            v.speed = 9;
            let peak = 0, steer = 0, counter = 0;
            prepareMotion(v, 0, 0);
            for (let i=0; i<9*hz; i++) {
                const {x,z,heading:h} = v;
                t.steerLane(v,dt); v.s += v.speed*dt;
                t.placeOnLane(v,false,dt); presentMotion(v,dt);
                const mid = (h + v.heading)/2;
                const slip = (v.x-x)*Math.cos(mid) - (v.z-z)*Math.sin(mid) + 2*rear*Math.sin((v.heading-h)/2);
                assert.ok(Math.abs(slip)<1e-7, 'rear tyres must not slide sideways');
                peak = Math.max(peak, -sign*v.heading);
                steer = Math.max(steer,-sign*v.mesh.userData.wheelSteer);
                counter = Math.max(counter,sign*v.mesh.userData.wheelSteer);
                if (i === hz-1) {
                    const atOne = [v.x,v.z,v.heading];
                    if (!reference) reference = atOne;
                    assert.ok(atOne.every((x,j)=>Math.abs(x-reference[j])<.0001));
                    assert.ok(-sign*v.heading>.07 && sign*(v.x-start)>.25);
                    v.speed=0;
                    t.steerLane(v,.8); t.placeOnLane(v,false,.8);
                    assert.deepEqual([v.x,v.z,v.heading],atOne);
                    v.speed=9;
                }
            }
            assert.ok(peak>.1 && peak<.28);
            assert.ok(steer>.03 && counter>.012);
            assert.ok(Math.abs(v.x-start-sign*3.4)<.004 && Math.abs(v.heading)<.001);
        }
    }
});

test('rejecting a bus step restores the merge tangent and resets it on relocation', () => {
    const { t, v } = scene({kind:'stb-bus'});
    v.edge.lanesF=2; v.speed=7; v.lane=1; v.lateralExtra=.45;
    t.steerLane(v,.3);
    const before=[v.laneCur,v.laneSlope,v.latExtraCur,v.extraSlope,v.heading];
    t.stepVehicle(v,1/30);
    assert.notEqual(v.laneSlope,before[1]);
    assert.ok(t.revert(v));
    assert.deepEqual([v.laneCur,v.laneSlope,v.latExtraCur,v.extraSlope,v.heading],before);
    v.lane=0; v.lateralExtra=0;
    t.steerLane(v,1/120);
    assert.ok(v.laneSlope>0 && v.extraSlope>0,'countersteering does not instantly reverse the tangent');
    t.placeOnLane(v,true,0);
    assert.equal(v.laneSlope,0); assert.equal(v.extraSlope,0);
});

test('a car behind a stationary player can start a clear lane change while it still has room to steer', () => {
    for (const hz of [30, 60, 120]) {
        const { t, v } = scene({ city: 'bucharest', kind: 'estate' });
        v.edge.lanesF = 3; t.placeOnLane(v, true, 0);
        v.speed = 10; v.laneChangeCd = 6;
        const P = t.player = { x: v.x, z: v.z - 26, y: .24, fx: 0, fz: -1, heading: 0,
            speed: 0, stillT: 30, length: 4.6, width: 1.8 };
        for (let frame = 0; frame < 10 * hz && v.z > P.z - 6; frame++) {
            t.update(1 / hz);
            if (Math.abs(v.z - P.z) < 4) assert.ok(Math.abs(v.x - P.x) > (v.width + P.width) / 2);
        }
        assert.ok(v.z <= P.z - 6, 'the cooldown cannot make the car stop partway through a pass');
    }
});

test('cars and buses accelerate from rest without waiting for a slow frame', () => {
    for (const [city, kind, speed] of [['seattle', 'sedan', 2.4], ['bucharest', 'sedan', 3], ['seattle', 'bus', 1.6]]) {
        const { t, v } = scene({ city, kind });
        for (let frame = 0; frame < 120; frame++) t.update(1 / 120);
        assert.ok(Math.abs(speed - v.speed) < 1e-8);
        assert.ok(Math.abs(v.mesh.userData.wheelTravel - v.odo) < 1e-8);
        assert.equal(v.mesh.userData.wheelSteer, 0);
    }
});

test('far and middle tier cars advance each render frame without more AI steps or overshooting the accepted position', () => {
    const { t, v, view } = scene();
    v.speed = 10; v.desiredMul = 10 / edgeSpeed(v.edge);
    view(500);
    let steps = 0;
    for (let i = 0; i < 180; i++) {
        if (i === 60) view(215);
        if (i === 105) view(148);
        if (i === 147) view(15);
        const prev = v.mesh.position.z, s = v.s;
        t.update(1 / 60);
        if (i < 60 && v.s !== s) steps++;
        const travel = prev - v.mesh.position.z;
        if (i > 3) assert.ok(travel > .16 && travel < .21, 'smooth through both tier changes');
        assert.ok(v.mesh.position.z + 1e-8 >= v.z, 'no extrapolation');
        if (i > 110) assert.equal(v.mesh.position.z, v.z, 'back on the collision box before close range');
    }
    assert.equal(steps, 15);
    assert.ok(Math.abs(v.mesh.userData.wheelTravel - 30) < 1e-8);
});

test('rollback, recovery reversing, and relocation drive the wheels only by actual movement', () => {
    const { t, v } = scene(), dt = 1 / 60, x = v.x, z = v.z;
    prepareMotion(v, 0, dt); presentMotion(v, dt);
    assert.equal(v.mesh.userData.wheelTravel, 0);
    v.speed = -1; v.s -= dt; t.placeOnLane(v, false, dt); presentMotion(v, dt);
    assert.equal(v.x, x); assert.ok(Math.abs(v.z - z - dt) < 1e-9);
    assert.ok(Math.abs(v.mesh.userData.wheelTravel + dt) < 1e-9);
    const travel = v.mesh.userData.wheelTravel;
    prepareMotion(v, 2, dt * 4); v.s -= 30; t.placeOnLane(v, true, 0); t.noteRelocated(v); presentMotion(v, dt);
    assert.equal(v.mesh.userData.wheelTravel, travel); assert.equal(v.mesh.position.z, v.z);
});
