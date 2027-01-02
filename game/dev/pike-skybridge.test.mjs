import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Vector3 } from '../vendor/three.module.min.js';
import { skyBridge, SKYBRIDGE_ID } from '../src/spots/scenes/pike-place-skybridge.js';

const data = JSON.parse(readFileSync(new URL('../data/spots/pike-place.json', import.meta.url)));
const roof = data.buildings.find(b => b.id === SKYBRIDGE_ID);
function build(b = roof) {
    const ctx = {
        data: { buildings: [b] }, ground: { heightAt: (x, z) => .01 * (z + 15) },
        extras: {}, boxes: [],
        add(m) { this.group = m; },
        box(...args) { this.boxes.push(args); },
    };
    skyBridge(ctx, { roadYAt: () => 0 });
    return ctx;
}

test('Pike Place SkyBridge has two grade-aware west sidewalk columns totalling five square feet', () => {
    const { boxes, ground, group } = build();
    assert.equal(boxes.length, 2);
    const area = boxes.reduce((sum, [,, hw, hd]) => sum + 4 * hw * hd, 0);
    assert.ok(Math.abs(area - 5 * .3048 ** 2) < 1e-6);
    for (const [i, [x, z, , , , span]] of boxes.entries()) {
        const [a, b] = roof.poly[[1, 6][i]];
        assert.ok(Math.hypot(a - x, b - z) < 1);
        assert.equal(span.y, ground.heightAt(x, z));
        const ray = new Raycaster(new Vector3(x, span.y + 1, z + 1), new Vector3(0, 0, -1), 0, 1);
        assert.ok(ray.intersectObject(group.getObjectByName('skybridge:concrete')).length);
    }
});

test('both spans retain a low parapet and sightlines above it', () => {
    const { group, extras } = build();
    assert.equal(group.children.length, 3);
    const paint = group.getObjectByName('skybridge:paint');
    for (const x of [-168, -162, -153, -147, -142]) {
        for (const sign of [-1, 1]) {
            const z = -14.9 - .24 * (x + 155.8);
            const hits = h => new Raycaster(new Vector3(x, extras.skyBridge.deckY + h, z),
                new Vector3(0, 0, sign), 0, 3).intersectObject(paint).length;
            assert.ok(hits(.5));
            assert.equal(hits(1.6), 0);
        }
    }
});

test('a new OSM plan cannot strand old piers on Western Avenue', () => {
    const changed = build({ ...roof, poly: roof.poly.map(([x, z]) => [x + 1, z]) });
    assert.equal(changed.boxes.length, 0);
    assert.deepEqual(changed.group.children.map(m => m.name), ['skybridge:paint']);
    assert.equal(build({ id: 'different' }).group, undefined);
});
