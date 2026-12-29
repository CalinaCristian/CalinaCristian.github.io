import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import { makeDriverBody } from '../src/first-person-body.js';
import { makeDriverHands } from '../src/first-person-hands.js';

function driver() {
    const V = (x, y, z) => new THREE.Vector3(x, y, z), material = new THREE.MeshBasicMaterial();
    const body = makeDriverBody(material, {
        seat: { x: -.3, top: .625, hip: -.2 }, floor: .445,
        gas: V(-.165, .555, -1.235), brake: V(-.29, .585, -1.215), dead: V(-.6, .55, -1.24),
        heel: [{ x: -.585, z: -1.04 }, { x: -.215, z: -1.035 }], anchor: V(-.735, 1.56, .16), buckle: V(-.13, .63, -.16),
    });
    const wheel = { pos: V(-.3, .89, -.945), tilt: -.42, r: .178, tube: .02 };
    return makeDriverHands(material, wheel, { rest: V(.045, .612, -.885), body });
}

// Replay the renderer's partial buffer uploads. An omitted seam vertex would
// otherwise pass a CPU-array comparison but show stale normals on screen.
function compareUploads(hands, reference, uploaded) {
    for (const name of ['pos', 'nor']) {
        const attr = hands[name + 'Attr'], target = uploaded[name];
        for (const { start, count } of attr.updateRanges) target.set(attr.array.subarray(start, start + count), start);
        attr.clearUpdateRanges();
        const expected = Buffer.from(reference[name].buffer);
        assert.ok(Buffer.from(hands[name].buffer).equals(expected), name + ' differs from full skinning');
        assert.ok(Buffer.from(target.buffer).equals(expected), name + ' did not upload all changes');
    }
}

test('selector grip reuses the palm but updates wrist and neighbouring normals, including delayed uploads', () => {
    const live = driver(), full = driver(), head = new THREE.Group(), hands = live.hands;
    full.hands.driverCache = null; // run the full-skin path used by held hands, walking and cycling
    const uploaded = { pos: hands.pos.slice(), nor: hands.nor.slice() };
    for (let i = 0; i < 155; i++) {
        head.position.set(-.3, 1.36 + .004 * Math.sin(.13 * i), -.45);
        head.rotation.y = i > 24 ? .6 * Math.sin(i * .21) : 0;
        for (const pair of [live, full]) {
            if (i === 0 || i === 130) pair.setStyle('one-hand');
            if (i === 84) pair.setStyle('ten-two');
            if (i === 10) pair.honk(.15);
            pair.update(1 / 60, i < 30 ? 0 : Math.sin(i * .09) * 4.8, head, i < 30 ? .5 : -.7);
        }
        if (i === 1) {
            const [left, right] = hands.posAttr.updateRanges;
            assert.equal(left.start, 0);
            assert.ok(right.count < hands.NV * 3 / 2, 'right palm should remain unchanged');
            assert.ok(hands.norAttr.updateRanges[1].start < right.start, 'neighbouring normals are included');
        }
        if (i >= 45 && i < 58) continue; // mirror or skipped render
        compareUploads(hands, full.hands, uploaded);
    }
});

test('an identical pose leaves both attribute versions unchanged and a shoulder change updates just its sleeve', () => {
    const { hands } = driver();
    const full = driver().hands;
    full.driverCache = null;
    const uploaded = { pos: hands.pos.slice(), nor: hands.nor.slice() };
    for (const h of [hands, full]) {
        for (const q of h.pose) { q.shoulder.set(.1, 1.1, .1); q.elbow.set(.2, .8, 0); }
        h.write();
    }
    compareUploads(hands, full, uploaded);
    const posVersion = hands.posAttr.version, norVersion = hands.norAttr.version;
    hands.write();
    assert.equal(hands.posAttr.version, posVersion);
    assert.equal(hands.norAttr.version, norVersion);
    for (const h of [hands, full]) { h.pose[0].shoulder.y += .01; h.write(); }
    assert.deepEqual(hands.posAttr.updateRanges, [{ start: hands.NV * 3, count: (hands.SIDE - hands.NV) * 3 }]);
    compareUploads(hands, full, uploaded);
});
