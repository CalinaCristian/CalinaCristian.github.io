import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { Color } from '../vendor/three.module.min.js';
import { buildFarContext } from '../src/spots/far-context.js';
import { contextWallBatches } from '../src/spots/context-wall-review.js';
import { decodeContextContainer, encodeContextContainer, validateContextBatches } from '../src/spots/context-array-codec.js';

test('Cișmigiu skyline uses the Ministry of Defence review unless the wall is mapped, keeping the roof', async () => {
    const far = JSON.parse(gunzipSync(readFileSync(new URL('../data/spots/cismigiu-far.json.gz', import.meta.url))));
    const ministry = far.buildings.find(b => b.id === 'w23608675');
    assert.ok(ministry && !ministry.c);
    for (const [building, expected] of [[ministry, 'd7cebd'], [{ ...ministry, c:'#402103' }, '402103']]) {
        const data = { buildings:[{ ...building, rc:'#843027' }], named:[], roads:[], rails:[], water:[], green:[] };
        const { group } = await buildFarContext({ add() {} }, { data, y:0 });
        const color = group.children[0].geometry.attributes.color;
        for (let i = 0; i < color.count; i++) {
            const hex = new Color().fromBufferAttribute(color, i).getHexString();
            assert.equal(hex, i < 4 * ministry.p.length ? expected : '843027');
        }
        group.children.forEach(m => { m.geometry.dispose(); m.material.dispose(); });
    }
});

// Small indexed fixtures keep the test independent of expanding the 105 MB Seattle packet.
function batch(ids, index, baked) {
    const attribute = itemSize => ({ itemSize, array:Float32Array.from({ length:baked.length * itemSize }, (_, i) => i) });
    const color = attribute(3);
    baked.forEach((hex, i) => new Color(hex).toArray(color.array, i * 3));
    return {
        key:'f-apartment', attributes:{ position:attribute(3), normal:attribute(3), uv:attribute(2), color },
        index:Uint16Array.from(index), sourceRanges:ids.map((source, i) => ({ source, start:3*i, count:3 })),
    };
}
function colours(b) {
    return Array.from(b.index, v => new Color().fromArray(b.attributes.color.array, v * 3).getHexString());
}

test('Seattle context applies the Ocean Pavilion and Next 50 Pavilion reviews only to walls', () => {
    const ids = ['w1256939021', 'r16176520'];
    const walls = batch(ids, [0,1,2,3,4,5], ['#7a8a7a','#7a8a7a','#7a8a7a','#c4bdaf','#c4bdaf','#c4bdaf']);
    const roofs = { ...walls, key:'roofs' };
    const [out, roof] = contextWallBatches([walls, roofs], ids.map(id => ({ id })));
    assert.deepEqual(colours(out), ['a86643','a86643','a86643','97938a','97938a','97938a']);
    assert.equal(roof, roofs);
    assert.deepEqual(colours(roof), ['7a8a7a','7a8a7a','7a8a7a','c4bdaf','c4bdaf','c4bdaf']);
    assert.equal(out.attributes.position, walls.attributes.position);
    assert.equal(out.index, walls.index);
    for (const mapped of [{ c:'#7a8a7a' }, { rawTags:{ 'building:color':'#7a8a7a' } }, { rawTags:{ 'building:colour':'#7a8a7a' } }]) {
        const [mixed] = contextWallBatches([walls], [{ id:ids[0], ...mapped }, { id:ids[1] }]);
        assert.deepEqual(colours(mixed), ['7a8a7a','7a8a7a','7a8a7a','97938a','97938a','97938a']);
    }
});

test('KOMO Plaza and adjacent unreviewed walls keep distinct colours at welded vertices', () => {
    const ids = ['w417682780', 'w417682781', 'r20085315:outer1'];
    const walls = batch(ids, [0,1,2,0,2,3,0,1,4], Array(5).fill('#c7b299'));
    const [out] = contextWallBatches([walls], ids.map(id => ({ id })));
    assert.ok(validateContextBatches([out], new Set(ids)));
    assert.equal(out.sourceRanges, walls.sourceRanges);
    assert.deepEqual(colours(out), ['d4d4cd','d4d4cd','d4d4cd','d7dad8','d7dad8','d7dad8','c7b299','c7b299','c7b299']);
    assert.deepEqual(colours(walls), Array(9).fill('c7b299'));
    assert.deepEqual(Array.from(walls.index), [0,1,2,0,2,3,0,1,4]);
    for (const key of ['position', 'normal', 'uv']) {
        const indexed = b => {
            const { array, itemSize } = b.attributes[key];
            return Array.from(b.index, v => array.subarray(v * itemSize, (v + 1) * itemSize));
        };
        assert.deepEqual(indexed(out), indexed(walls));
    }
});

test('two reviews for the same finish keep their shared vertices', () => {
    const ids = ['r18160791', 'w1323736966'];
    const walls = batch(ids, [0,1,2,0,2,3], Array(4).fill('#6d7a84'));
    const [out] = contextWallBatches([walls], ids.map(id => ({ id })));
    assert.equal(out.index, walls.index);
    assert.deepEqual(colours(out), Array(6).fill('b57850'));
});

test('an owned Seattle packet can reuse parsed metadata without touching adjacent views or roof blocks', () => {
    const ids = ['w417682780', 'w417682781', 'r20085315:outer1'];
    const walls = batch(ids, [0,1,2,0,2,3,0,1,4], Array(5).fill('#c7b299'));
    walls.index = Uint32Array.from(walls.index);
    const shop = { ...batch(ids, [0,1,2,3,4,5,6,7,8], Array(9).fill('#fff')), key:'f-shop' };
    const packed = encodeContextContainer({ batches:[shop, walls, { ...walls, key:'roofs' }] });
    const buildings = ids.map(id => ({ id }));
    const expected = contextWallBatches(decodeContextContainer(packed).batches, buildings);
    for (const padding of [4, 7]) {
        const store = new Uint8Array(packed.length + padding + 8).fill(0x55);
        const view = store.subarray(padding, padding + packed.length);
        view.set(packed);
        const { batches } = decodeContextContainer(view);
        const actual = contextWallBatches(batches, buildings, view);
        assert.deepEqual(actual, expected);
        assert.ok(store.subarray(0, padding).every(n => n === 0x55));
        assert.ok(store.subarray(-8).every(n => n === 0x55));
        if (padding === 4) for (const b of actual) {
            assert.equal(b.index.buffer, store.buffer);
            for (const attr of Object.values(b.attributes)) assert.equal(attr.array.buffer, store.buffer);
        }
    }
});
