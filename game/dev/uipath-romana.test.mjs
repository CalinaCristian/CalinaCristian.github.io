import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyBuildingReview } from '../src/building-review.js';
import { roofMesh, validRoofProfile } from '../src/building-roofs.js';
import { triangulate } from '../src/triangulate.js';

const key = 'bucharest-romana';
const data = readDistrictData(new URL('../data/bucharest-romana.bin.gz', import.meta.url));

function record(sourceId) {
    const i = data.buildingIds.indexOf(sourceId);
    assert.ok(i >= 0, sourceId);
    const b = data.buildings[i], roofProfile = data.buildingRoofProfiles[i];
    return { i, sourceId, ring: data.buildingFootprints[i], holes: data.buildingHoleFootprints[i] || [],
        h: roofProfile.totalM, roofProfile, heightSourceCode: data.buildingInfo[i * 5 + 4],
        levels: b[6], flags: b[5], style: data.styles[b[0]] };
}

function review(ids, source) {
    const bRecs = ids.map(record);
    const audit = applyBuildingReview({ key, bRecs });
    assert.deepEqual(audit.applied.sort(), [...ids].sort());
    for (const b of bRecs) {
        assert.equal(b.ring, data.buildingFootprints[b.i]);
        assert.equal(b.roofProfile.heightSource, source);
        assert.ok(validRoofProfile(b.roofProfile, b.h), b.sourceId);
        const mesh = roofMesh(b.ring, b.holes, b.roofProfile, triangulate);
        assert.ok(Math.abs(Math.max(...mesh.faces.flat().map(p => p[1])) - b.h) < .001, b.sourceId);
    }
    return bRecs;
}

test('Intrarea Geneva villa and eastern neighbour follow the two distinct floor counts in the plan', () => {
    const pair = review(['w669541531', 'w669541530'], 'municipal plan floor count estimate');
    assert.deepEqual(pair.map(b => [b.levels, b.h, b.roofProfile.shape]), [[3, 10.8, 'flat'], [2, 9.6, 'flat']]);
});

test('Grigore Alexandrescu 43 keeps its low courtyard between the taller street façades', () => {
    const row = review(['w1449310941', 'w1449310942', 'w1449310943'], 'street-level review estimate');
    assert.deepEqual(row.map(b => [b.levels, b.h]), [[2, 8.5], [1, 4.6], [1, 6.5]]);
    assert.equal(row[2].style, 'eclectic');
    assert.equal(row[2].roofProfile.eavesM, 5.4);
    assert.equal(row[1].roofProfile.shape, 'flat');
});

test('Povernei 6–8 has two low outbuildings, with separate roof profiles and evidence', () => {
    const row = review(['w206360990', 'w245083681'], 'oblique image review estimate');
    assert.deepEqual(row.map(b => [b.levels, b.h, b.roofProfile.shape]), [[1, 3.4, 'flat'], [1, 6, 'hipped']]);
    assert.equal(row[0].style, 'plain');
    assert.equal(row[1].roofProfile.eavesM, 4);
    assert.equal(row[1].roofColour, '#A65C49');
});

test('a tagged roof and height at Povernei take priority over the oblique estimate', () => {
    const b = record('w245083681');
    const mapped = { ...b.roofProfile, heightSource: 'OSM height',
        originalOSM: { height: String(b.h), 'roof:shape': 'flat' } };
    Object.assign(b, { roofProfile: mapped, levels: 3, heightSourceCode: 0, sourceRoofColour: '#999999', roofColour: '#999999' });
    assert.deepEqual(applyBuildingReview({ key, bRecs: [b] }).osmKept, [b.sourceId]);
    assert.equal(b.h, mapped.totalM);
    assert.equal(b.levels, 3);
    assert.equal(b.roofProfile, mapped);
    assert.equal(b.roofColour, '#999999');
});
