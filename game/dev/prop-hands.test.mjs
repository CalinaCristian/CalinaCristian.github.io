import test from 'node:test';
import assert from 'node:assert/strict';
import { Group } from '../vendor/three.module.min.js';
import { propHands } from '../src/spots/prop-hands.js';
import { disposeTree } from '../src/spots/kit.js';

function activity(ctx) {
    const root = new Group(), item = new Group();
    root.visible = false;
    root.add(item);
    const grip = propHands(ctx, root);
    return { root, grip, raise(x) {
        item.position.set(x, -.27, -.51);
        root.visible = true;
        grip.hold(1, item, { r: .025 });
        grip.rest(0);
        grip.write();
        const mesh = root.getObjectByName('held-hands');
        assert.equal(mesh, grip.hands.mesh);
        assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite));
        return mesh;
    } };
}

test('drinks, microphone, meal and book reuse the arms without leaking a grip across props or visits', () => {
    const visit = {}, activities = Array.from({length:4}, () => activity(visit));
    const [drink, mic, meal, book] = activities;
    assert.equal(activities.filter(a => a.root.getObjectByName('held-hands')).length, 1);
    const rig = drink.raise(.21);
    const first = rig.geometry.attributes.position.array.slice();
    for (const a of [drink, mic, meal, book]) {
        assert.equal(a.raise(.27), rig);
        a.root.visible = false;
    }
    assert.equal(drink.raise(.21), rig);
    assert.deepEqual(rig.geometry.attributes.position.array, first);
    const next = activity({});
    assert.notEqual(next.raise(.21), rig);
    for (const a of [...activities, next]) disposeTree(a.root);
});

test('overlapping props keep independent poses and disposed arms are never reused', () => {
    const ctx = {}, a = activity(ctx), b = activity(ctx), c = activity(ctx);
    const rig = a.raise(.1), before = rig.geometry.attributes.position.array.slice();
    const other = b.raise(.23);
    assert.notEqual(rig.geometry, other.geometry);
    assert.deepEqual(rig.geometry.attributes.position.array, before);
    a.root.visible = false;
    disposeTree(a.root);
    assert.notEqual(c.raise(.16), rig);
    assert.equal(b.raise(.14), other);
    disposeTree(b.root);
    disposeTree(c.root);
});
