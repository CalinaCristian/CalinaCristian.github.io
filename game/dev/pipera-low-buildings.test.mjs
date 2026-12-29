import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { createArchetypes } from '../src/archetypes.js';
import { applyBuildingReview } from '../src/building-review.js';
import { validRoofProfile } from '../src/building-roofs.js';
import { projector } from '../src/cities.js';
import { pointInPolygon } from '../src/util.js';
import { signedArea } from '../src/world-shared.js';

const key = 'bucharest-pipera';
const data = readDistrictData(new URL('../data/bucharest-pipera.bin.gz', import.meta.url));
const cases = [
    ['w236041718', '', 5, 1],
    ['w1446245333', 'MINA', 10, 0],
    ['r19887176', 'Fundația Sfânta Tecla', 14.5, 0],
];

function building(sourceId) {
    const i = data.buildingIds.indexOf(sourceId);
    assert.ok(i >= 0, sourceId);
    const row = data.buildings[i], ring = data.buildingFootprints[i];
    const c = ring.reduce(([x, z], p) => [x + p[0]/ring.length, z + p[1]/ring.length], [0, 0]);
    return { sourceId, i, c, ring, holes: data.buildingHoleFootprints[i] || [], area: Math.abs(signedArea(ring)),
        h: data.buildingDimensions[i]?.[0] ?? row[1]/10, minH: data.buildingDimensions[i]?.[1] ?? row[2]/10,
        heightSourceCode: data.buildingInfo[i*5+4], roofProfile: data.buildingRoofProfiles[i],
        style: data.styles[row[0]], type: data.strings[data.buildingInfo[i*5]] || '', roof: data.roofs[row[3]],
        name: data.strings[row[4]] || '', flags: row[5], levels: row[6] };
}

test('Pipera uses separate rooflines for the garage bays, MINA and the Sfânta Tecla courtyard', () => {
    const bRecs = cases.map(([id]) => building(id)), before = structuredClone(bRecs);
    const neighbours = [building('w236041724'), building('w1453902780')], untouched = structuredClone(neighbours);
    applyBuildingReview({ key, bRecs: [...bRecs, ...neighbours] });
    assert.deepEqual(neighbours, untouched);
    const arch = createArchetypes({ city: { id: 'bucharest' }, distId: 'pipera', data,
        proj: projector(data.proj), bGrid: { each() {} }, signedArea, nearestEdge: () => null,
        buildingAt: (x, z) => bRecs.find(b => pointInPolygon(x, z, b.ring) && !b.holes.some(h => pointInPolygon(x, z, h))) });
    arch.match(bRecs);
    cases.forEach(([id, name, h, levels], i) => {
        const b = bRecs[i], old = before[i];
        assert.deepEqual([old.h, old.roofProfile.heightSource], [36, 'style estimate'], id);
        assert.deepEqual([b.name, b.h, b.levels, b.style], [name, h, levels, 'plain'], id);
        assert.equal(b.roofProfile.heightSource, 'street-level review estimate');
        assert.deepEqual([b.roofProfile.totalM, b.roofProfile.eavesM], [h, h]);
        assert.ok(validRoofProfile(b.roofProfile, b.h));
        assert.deepEqual([b.ring, b.holes, b.flags], [old.ring, old.holes, old.flags]);
    });
    const courtyard = bRecs[2].holes[0], chapel = neighbours[1];
    assert.ok(pointInPolygon(...chapel.c, courtyard));
});

test('individual estimates stay in Pipera and defer to future mapped heights and levels', () => {
    const bRecs = cases.map(([id]) => building(id)), before = structuredClone(bRecs);
    applyBuildingReview({ key: 'bucharest-grozavesti', bRecs });
    assert.deepEqual(bRecs, before);
    for (const b of bRecs) {
        const profile = { ...b.roofProfile, totalM: 12, eavesM: 12, heightSource: 'OSM height', raw: { height: '12' } };
        Object.assign(b, { heightSourceCode: 0, h: 12, levels: 3, roofProfile: profile });
        assert.deepEqual(applyBuildingReview({ key, bRecs: [b] }).osmKept, [b.sourceId]);
        assert.deepEqual([b.h, b.levels], [12, 3]);
        assert.equal(b.roofProfile, profile);
    }
});
