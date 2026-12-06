// node --test game/dev/harness/hero-parts.test.mjs
// A building a scene model replaces takes its source parts with it, including parts that overhang its outline only by
// the rounding of the 0.1 m coordinate grid (hero-parts.js). Otherwise the generic pass draws them in the model's walls.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { replacedBuildingParts } from '../../src/spots/hero-parts.js';

const rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

test('contained and rounding-sliver parts belong to the replaced building; real overhangs, courtyards and neighbours do not', () => {
    const buildings = [
        { id: 'parent', poly: rect(0, 0, 10, 10), holes: [rect(3, 3, 7, 7)] },
        { id: 'inside', part: true, poly: rect(0, 0, 2, 2) },
        { id: 'rounded', part: true, poly: [[0, 0], [1.5, -0.05], [3, 0], [3, 2], [0, 2]] }, // 0.075 m² sliver on a 10 m perimeter
        { id: 'strip', part: true, poly: rect(-0.1, 0, 2, 2) },                              // one grid step along a whole side
        { id: 'courtyard', part: true, poly: rect(4, 4, 6, 6) },
        { id: 'neighbour', poly: rect(1, 1, 2, 2) },
        { id: 'elsewhere', part: true, poly: rect(20, 20, 22, 22) },
    ];
    assert.deepEqual([...replacedBuildingParts(buildings, new Set(['parent']))], ['parent', 'inside', 'rounded']);
    assert.deepEqual([...replacedBuildingParts(buildings, new Set())], []);
});

test('a part inside two replaced outlines is left to the exact rule', () => {
    const buildings = [{ id: 'a', poly: rect(0, 0, 10, 10) }, { id: 'b', poly: rect(0, 0, 10, 10) }, { id: 'p', part: true, poly: rect(1, 1, 2, 2) }];
    assert.deepEqual([...replacedBuildingParts(buildings, new Set(['a', 'b']))], ['a', 'b']);
});

test('Old Town: the wall and eaves rings of the churches the scene rebuilds are replaced with them', () => {
    const { buildings } = JSON.parse(readFileSync(new URL('../../data/spots/buc-old-town.json', import.meta.url), 'utf8'));
    const ids = replacedBuildingParts(buildings, new Set(['w78444014', 'w150803286'])); // Stavropoleos, Sf. Anton (Curtea Veche)
    for (const id of ['w1181459357', 'w1472434282', 'w1455526475', 'w1455526483']) assert.ok(ids.has(id), `${id} is still drawn by the generic pass`);
    assert.ok(!ids.has('w1472434283'), 'the neighbouring monastery building is not part of the church');
});
