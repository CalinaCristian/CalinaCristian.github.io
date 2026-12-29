import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import { playerBodySampler } from '../src/player-body-interval.js';

const basis = 'Actual emitted cockpit triangles under physical rig; probe-square superset of native disc';
const band = (min, max) => ({ known: true, min, max, basis });
const outside = { known: false, reason: 'no-emitted-body-over-probe' };
const unsupported = { known: false, reason: 'unsupported-or-empty-native-cockpit-body' };

function rig() {
    const rig = new THREE.Group(), cockpit = new THREE.Group();
    rig.add(cockpit);
    return { rig, cockpit, x: 0, y: 0, z: 0, heading: 0 };
}
function mesh(points) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
    return new THREE.Mesh(g);
}

test('probe corners inside a sloped triangle and crossings on a vertical triangle contribute exact extrema', () => {
    const p = rig();
    // y = x + z. No vertex or edge of this face is in the probe square.
    p.cockpit.add(mesh([-8,-16,-8, 8,0,-8, 0,8,8]));
    const sample = playerBodySampler(p);
    assert.deepEqual(sample(0,0,1), band(-2,2));
    assert.deepEqual(sample(0,0,0), band(0,0));
    assert.deepEqual(sample(9,9,0.5), outside);
    p.cockpit.add(mesh([0,0,-2, 0,8,2, 0,4,-2]));
    assert.deepEqual(playerBodySampler(p)(0,0,1), band(-2,7));
    // A sampler handed out before a change must remain an immutable pose.
    assert.deepEqual(sample(0,0,0.5), band(-1,1));
});

test('rotating an indexed child, moving its parent, editing vertices and swapping indices invalidate the pose', () => {
    const p = rig(), pivot = new THREE.Group();
    const wheel = mesh([-1,1,-1, 1,1,-1, 0,1,1, 0,9,1]);
    const geo = wheel.geometry;
    geo.setIndex([0,1,2]);
    pivot.add(wheel); p.cockpit.add(pivot);
    const first = playerBodySampler(p);
    assert.equal(first, playerBodySampler(p));
    assert.deepEqual(first(0,0,2), band(1,1));
    assert.equal(first(0,0,2), first(0,0,2));
    pivot.position.y = 3;
    assert.deepEqual(playerBodySampler(p)(0,0,2), band(4,4));
    wheel.rotation.z = Math.PI / 2;
    assert.deepEqual(playerBodySampler(p)(0,0,2), band(2,4));
    wheel.rotation.z = 0;
    geo.index.setX(2,3); geo.index.needsUpdate = true;
    assert.deepEqual(playerBodySampler(p)(0,0,2), band(4,12));
    geo.attributes.position.setY(3,6); geo.attributes.position.needsUpdate = true;
    assert.deepEqual(playerBodySampler(p)(0,0,2), band(4,9));
    geo.setIndex([0,1,2]);
    assert.deepEqual(playerBodySampler(p)(0,0,2), band(4,4));
    assert.deepEqual(first(0,0,1.5), band(1,1));
    p.rig.scale.y = 2; p.y = 10;
    assert.deepEqual(playerBodySampler(p)(0,0,2), band(18,18));
    pivot.remove(wheel);
    assert.deepEqual(playerBodySampler(p)(0,0,2), unsupported);
});

test('unsupported, empty and missing geometry retain explicit fallback reasons', () => {
    const p = rig(), tri = mesh([-1,1,-1, 1,1,-1, 0,1,1]);
    assert.deepEqual(playerBodySampler({})(0,0,1), { known:false, reason:'missing-native-cockpit-rig' });
    assert.deepEqual(playerBodySampler(p)(0,0,1), unsupported);
    p.cockpit.add(tri);
    tri.morphTargetInfluences = [1];
    assert.deepEqual(playerBodySampler(p)(0,0,1), unsupported);
    tri.morphTargetInfluences = [0]; tri.isSkinnedMesh = true;
    assert.deepEqual(playerBodySampler(p)(0,0,1), unsupported);
    tri.isSkinnedMesh = false; tri.geometry.attributes.position.normalized = true;
    assert.deepEqual(playerBodySampler(p)(0,0,1), unsupported);
    tri.geometry.attributes.position.normalized = false;
    assert.deepEqual(playerBodySampler(p)(0,0,1), band(1,1));
});

test('real pitched cockpit reproduces all eight pre-optimization Basarab probe bands', async () => {
    // The gauges need a canvas during construction only. No browser or GPU.
    const ctx = new Proxy(() => {}, { get: (_, key) => key === 'measureText' ? () => ({ width: 10 }) : ctx, apply: () => ctx });
    globalThis.document ??= { createElement: () => ({ getContext: () => ctx, style: {} }) };
    const { Player } = await import('../src/player.js');
    const p = new Player(new THREE.Scene(), new THREE.PerspectiveCamera());
    p.x = 117 + 0.06*13; p.y = 11.24; p.z = -240 - 0.2*13;
    p.heading = -0.7 + 0.47*Math.sin(13*0.028);
    p.pitch = 0.07*Math.cos(13*0.04); p.rig.rotation.z = 0.014*Math.sin(13*0.056);
    p.cockpit.userData.wheel.rotation.z = 0.6*Math.sin(13*0.02);
    const F = p.front, B = p.rear, R = p.width/2, probes = [];
    for (let k = 0; k < 4; k++) probes.push([F-R-(F+B-2*R)*k/3, 0, R]);
    for (const s of [-1,1]) probes.push([F-0.35, s*(R*0.85-0.35), 0.35], [-B+0.35, s*(R-0.35), 0.35]);
    const sample = playerBodySampler(p);
    const actual = probes.map(([o,l,r]) => sample(p.x+p.fx*o-p.fz*l, p.z+p.fz*o+p.fx*l, r));
    assert.deepEqual(actual, [
        band(11.553663317736865, 13.431879544299692), band(11.500241172161184, 13.447841296914266),
        band(11.446819026585501, 13.43413902221866), band(11.414441238086207, 13.403364680768401),
        band(11.635396168856909, 12.449397225756517), band(11.412118583552978, 13.312064568065772),
        band(11.643658008453038, 12.457256165895195), band(11.422954806416842, 13.322937251634809),
    ]);
    // Flat deck, right nose corner. Processing coplanar faces in mesh order
    // used to move the lower endpoint by one ULP in this pose.
    p.pitch = p.rig.rotation.z = 0;
    p.x = 118.2; p.z = -244; p.heading = 0.3;
    const [o, l, r] = probes[6];
    assert.deepEqual(playerBodySampler(p)(p.x+p.fx*o-p.fz*l, p.z+p.fz*o+p.fx*l, r),
        band(11.52999999165535, 12.330000033378601));
});
