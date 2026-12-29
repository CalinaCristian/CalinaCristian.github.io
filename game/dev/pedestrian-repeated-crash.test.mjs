import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import { Traffic } from '../src/traffic.js';
import { Player } from '../src/player.js';

class EmptyStreet extends Traffic {
    setupTransit() {}
    buildBusStops() {}
    spawnAll() {}
}

test('walkers finish their return to the sidewalk after successive player impacts', t => {
    const node = (id, z) => ({ id, x: 0, z, y: 0, edges: [], radius: 7 });
    const a = node(0, 0), b = node(1, -200);
    const edge = { id: 0, a, b, len: 200, dirx: 0, dirz: -1, nx: 1, nz: 0,
        halfW: 3.4, laneW: 3.4, lanesF: 1, lanesB: 1, type: 'primary' };
    a.edges.push(edge); b.edges.push(edge);
    const world = { graph: { nodes: [a, b], edges: [edge] }, buildings: [],
        walkTop: x => Math.abs(x) >= 3.4 ? .37 : null, roadHeight: () => .24 };
    const traffic = new EmptyStreet(world, { id: 'bucharest' }, new THREE.Scene(), { maxPeds: 4 });
    t.after(() => traffic.dispose());
    const car = Object.assign(Object.create(Player.prototype), {
        heading: 0, front: 2.24, rear: 2.24, width: 1.87, x: 4.8, z: -20, y: .24, surfY: .24,
        traffic, onCollide: () => traffic.playerHonk(car.x, car.z, car.fx, car.fz),
    });
    const walkers = traffic.peds.list;
    for (const p of walkers) {
        Object.assign(p, { live: false, s: 25 + p.i * 17, side: 1, dir: 1, e: edge,
            state: 'walk', recovery: null, legs: [], onRoad: false, walkOff: 0 });
        traffic.peds.placeWalk(p);
        p.live = true;
    }
    traffic.player = car;
    traffic.peds.buildGrid();

    // Continue well past the get-up timer. A recovery originally saved
    // 'down' as its destination and tried to render a released ragdoll.
    const hit = new Set(), returned = new Set(), dt = 1 / 30;
    for (let frame = 0; frame < 660; frame++) {
        car.speed = frame < 160 ? 15 : 0;
        car.z -= car.speed * dt;
        car.collidePeds();
        traffic.update(dt);
        for (const p of walkers) {
            assert.notEqual(p.recovery?.state, 'down');
            assert.equal(!!p.fall, p.state === 'down');
            if (p.state === 'down') {
                hit.add(p.i);
            } else if (hit.has(p.i) && p.state === 'walk' && !p.recovery) {
                returned.add(p.i);
            }
        }
    }
    assert.equal(hit.size, 4);
    assert.equal(returned.size, 4);
    for (const p of walkers) {
        assert.equal(p.state, 'walk');
        assert.ok(!p.fall && !p.recovery && !p.onRoad);
        assert.ok(world.walkTop(p.x, p.z) != null);
    }
});
