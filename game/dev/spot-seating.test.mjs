import test from 'node:test';
import assert from 'node:assert/strict';
import { PerspectiveCamera } from '../vendor/three.module.min.js';
import { Crowd } from '../src/spots/people.js';
import { oldTownTerraces } from '../src/spots/buc-terraces.js';
import { terraceTables } from '../src/spots/caru-order.js';
import { crowdArmPoints } from '../src/crowd.js';
import { boardOpponent, crowdSeat } from '../src/spots/board-hands.js';

function cafe(ground = { heightAt: () => 2 }) {
    const boxes = [];
    const result = oldTownTerraces({
        data: {
            ways: [{ k: 'pedestrian', pts: [[-30, 4.55], [30, 4.55]] }],
            buildings: [{ poly: [[-10, -5], [10, -5], [10, 0], [-10, 0]] }],
            pois: [{ x: 0, z: -1, id: 33, name: 'Test', amenity: 'cafe', outdoor_seating: 'yes' }],
        },
        ground,
        box: (x, z, hw, hd, yaw, options) => boxes.push({ x, z, hw, hd, yaw, ...options }),
    }, { seed: 1 });
    return { ...result, boxes };
}

// Run the actual spawn and pose selection with a deterministic outfit,
// capturing the transforms the crowd would send to the renderer.
function guests(scale) {
    const transforms = [];
    const crowd = Object.assign(Object.create(Crowd.prototype), {
        ground: { heightAt: () => 2 }, peds: [], mesh: {}, _legacyHidden: true,
        r: () => 0.5, pickPersona: () => 'local', _look: () => ({ scale }),
        cr: { set: (i, state) => { transforms[i] = state; } },
    });
    return { crowd, draw() { crowd._writeMatrices(); return transforms; } };
}

test('terrace chairs and sofa support every size above the actual emitted furniture', () => {
    const { group, seats, terraces, boxes } = cafe();
    const tables = terraceTables(terraces[0], seats);
    const sofa = seats.filter(s => s.yaw === 0);
    assert.ok(sofa.length >= 3);
    assert.equal(tables.length * 2 + sofa.length, seats.length);
    const surfaces = [];
    group.traverse(o => {
        if (!o.isMesh || !/:(wood|fabric)$/.test(o.name)) return;
        const a = o.geometry.attributes.position;
        for (let i = 0; i < a.count; ++i) {
            if (Math.abs(a.getY(i) - 2.45) < 1e-5) surfaces.push([a.getX(i), a.getZ(i)]);
        }
    });
    for (const seat of seats) {
        // Top corners of the physical cushion or chair seat.
        const lip = seat.yaw === 0 ? 0.97 : seat.z;
        assert.ok(surfaces.some(([x, z]) => seat.yaw === 0 ? Math.abs(z - lip) < 1e-5 :
            Math.abs(Math.abs(z - lip) - 0.22) < 1e-5 && Math.abs(x - seat.x - Math.sin(seat.yaw) * seat.front) < 1e-5));
    }
    for (const scale of [0.55, 0.75, 0.9, 0.934, 1, 1.07]) {
        const { crowd, draw } = guests(scale);
        for (const seat of seats) crowd._spawnGroup({ ...seat, seat, act: 'sit', r: 0, fixedYaw: true });
        const transforms = draw();
        for (const [i, seat] of seats.entries()) {
            const root = transforms[i];
            assert.equal(root.pose, 'sit');
            // Back edge of the 0.85 m thigh ring in crowd.js after clothing,
            // 1.5 radians of hip flexion and the 0.45 m sitting drop.
            const underside = root.y + scale * (0.45 - 0.05 * Math.cos(1.5) - (0.004 + 0.09 + 0.011) * Math.sin(1.5));
            assert.ok(underside >= 2.45 && underside < 2.455);
            assert.ok(crowdArmPoints(root).palm.y - 0.04 * scale > 2.45);
            const shift = Math.hypot(root.x - seat.x, root.z - seat.z);
            // Minimum body depth, then maximum depth. A shin clears the
            // seat edge. Even the longest shoe ends before the opposite one.
            const knee = (0.4 * Math.sin(1.5) - 0.07) * scale * 0.92;
            const toe = (0.4 * Math.sin(1.5) + 0.282 - 0.072) * scale * 1.12;
            assert.ok(knee + shift > seat.front);
            if (seat.yaw === 0) {
                for (const box of boxes.filter(b => b.h === 0.9)) assert.ok(root.z + toe < box.z - box.hd);
            } else {
                const table = tables.find(t => t.seats.includes(seat));
                assert.ok(Math.hypot(root.x - table.x, root.z - table.z) > toe);
                assert.ok(boxes.some(b => b.h === 0.9 && Math.abs(seat.x - b.x) + 0.24 <= b.hw + 1e-6 && seat.z === b.z));
            }
        }
    }
});

test('café furniture and guests follow the slope out from the shop wall', () => {
    const walkTop = (x, z) => 2 + .025*z;
    const { group, boxes, seats, terraces } = cafe({ heightAt: () => 2, walkTop });
    const tables = terraceTables(terraces[0], seats);
    assert.ok(tables.length > 0);
    for (const t of tables) {
        const box = boxes.find(b => b.h === .9 && Math.hypot(b.x-t.x,b.z-t.z) < .001);
        assert.ok(Math.abs(box.y - walkTop(t.x,t.z)) < 1e-6);
        for (const s of t.seats) assert.equal(s.y, box.y);
    }
    const { crowd, draw } = guests(1.07);
    for (const seat of seats) crowd._spawnGroup({ ...seat, seat, act: 'sit', r: 0, fixedYaw: true });
    const heights = new Set();
    group.traverse(o => {
        if (!o.isMesh || !/:(wood|fabric)$/.test(o.name)) return;
        const a = o.geometry.attributes.position;
        for (let i=0; i<a.count; i++) heights.add(a.getY(i).toFixed(4));
    });
    const roots = draw();
    for (const [i, seat] of seats.entries()) {
        const p = roots[i], surface = p.y + .34*p.scale;
        assert.ok(heights.has(surface.toFixed(4)));
        const foot = p.y + p.scale * (.4 - .45 - .4*Math.cos(1.5));
        assert.ok(foot >= walkTop(p.x, p.z + .48*Math.cos(seat.yaw)));
    }
});

test('a photo mid-conversation turns a sofa guest’s head without swinging their legs into the cushion', () => {
    const seat = cafe().seats.find(s => s.yaw === 0);
    const { crowd, draw } = guests(.93);
    crowd._spawnGroup({ ...seat, seat, act: 'sit', r: 0, fixedYaw: true });
    const guest = crowd.peds[0];
    guest.talkT = 5;
    crowd._say = () => {};
    const camera = new PerspectiveCamera(60, 1, .1, 30);
    camera.position.set(guest.x + 3, guest.y + 1.5, guest.z + .5);
    camera.lookAt(guest.x, guest.y + 1.2, guest.z);
    camera.updateMatrixWorld();
    assert.equal(crowd.onPhoto(camera), 1);
    const player = { x: camera.position.x, z: camera.position.z, speed: 0 };
    for (let i = 0; i < 30; i++) crowd.update(1 / 30, player, null);
    const [root] = draw();
    assert.equal(root.pose, 'sit');
    assert.ok(root.z - Math.cos(root.yaw) * .30 * root.scale > seat.z + seat.front);
    assert.equal(root.yaw, seat.yaw + Math.PI);
    assert.ok(root.head > .5);
});

test('both Cișmigiu opponents sit on the concrete seat and reach with a connected shoulder', () => {
    const ground = 2;
    for (const scale of [.97, .98]) {
        const actor = boardOpponent(4, ground+.8, 8, scale), seat = crowdSeat(actor);
        const underside = actor.y + scale * (.45 - .05*Math.cos(1.5) - .105*Math.sin(1.5));
        assert.ok(underside >= ground+.45 && underside < ground+.455);
        for (const effort of [0,.2,.5,.8,1]) {
            const b = seat.body(effort), arm = crowdArmPoints(actor, b);
            const foot = actor.y + scale * (.4 - b.drop - .4*Math.cos(b.hip));
            assert.ok(foot >= ground-1e-6 && foot < ground+.05);
            if (effort === 1) assert.ok(Math.abs(foot-ground) < 1e-6);
            const shoulder = seat.shoulder(effort, seat.rest.clone());
            assert.ok(shoulder.distanceTo(arm.shoulder) < 1e-6);
        }
    }
});

test('bench reactions retain bent knees and raised toasts, ground sitters keep the ground pose', () => {
    const { crowd, draw } = guests(0.55);
    crowd.colliders = [{ x: 0, z: 0, y: 2, hw: 0.9, hd: 0.3, h: 0.45, r: 1, prop: true }];
    crowd.seats = crowd._findSeats();
    crowd._spawnGroup({ x: 0, z: 0, r: 1, act: 'sit' });
    const p = crowd.peds[0];
    assert.ok(p.seated && p.z > 0);
    assert.ok(Math.abs(p.y + 0.34 * p.look.scale - 2.47) < 1e-6);
    assert.equal(p.home.z, p.z);
    const ground = crowd._ped('local', 2, 3, 0, 'sit', { y: 2, groundSit: true });
    for (const pose of ['wave', 'talk', 'peace', 'stumble', 'toast']) {
        p.pose = ground.pose = pose;
        const [a, b] = draw();
        assert.equal(a.pose, pose === 'toast' ? 'toast' : 'sit');
        assert.equal(b.pose, 'sitground');
        assert.equal(b.y, 2);
    }
    const stool = crowd._ped('local', 6, 5, 0, 'sit', { y: 2 + 0.76 - 0.45 });
    assert.ok(Math.abs(stool.y + 0.34 * stool.look.scale - 2.76) < 1e-6);
});
