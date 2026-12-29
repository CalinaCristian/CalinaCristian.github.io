import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyBuildingReview } from '../src/building-review.js';
import { roofMesh, validRoofProfile } from '../src/building-roofs.js';
import { triangulate } from '../src/triangulate.js';

const key = 'bucharest-unirii';
const data = readDistrictData(new URL('../data/bucharest-unirii.bin.gz', import.meta.url));
const cases = [
    ['w425053312', 6.4, 11.8, 3, 'interwar'],
    ['w420878381', 12.8, 16.4, 5, 'interwar'],
    ['w1153352855', 12.8, 6.3, 1, 'eclectic'],
    ['w239902364', 12.8, 5.1, 1, 'eclectic'],
];

function record(sourceId) {
    const i = data.buildingIds.indexOf(sourceId);
    assert.ok(i >= 0, sourceId);
    const row = data.buildings[i];
    return { sourceId, i, ring: data.buildingFootprints[i], holes: data.buildingHoleFootprints[i] || [],
        style: data.styles[row[0]], flags: row[5], levels: row[6], h: data.buildingDimensions?.[i]?.[0] ?? row[1] / 10,
        heightSourceCode: data.buildingInfo[i * 5 + 4], roofProfile: data.buildingRoofProfiles[i] };
}

test('11 Iunie apartment fronts and the two raised Justiției houses use their own street profiles', () => {
    const bRecs = cases.map(([id, packed]) => {
        const b = record(id);
        assert.equal(b.h, packed);
        assert.equal(b.roofProfile.heightSource, 'style estimate');
        return b;
    });
    const before = structuredClone(bRecs);
    applyBuildingReview({ key: 'bucharest-romana', bRecs });
    assert.deepEqual(bRecs, before);
    const audit = applyBuildingReview({ key, bRecs });
    assert.equal(audit.applied.length, cases.length);
    cases.forEach(([id, , height, levels, style], n) => {
        const b = bRecs[n], p = b.roofProfile;
        assert.equal(b.ring, data.buildingFootprints[b.i]);
        assert.equal(b.flags, before[n].flags);
        assert.deepEqual([b.h, b.levels, b.style], [height, levels, style], id);
        assert.equal(p.heightSource, 'street-level review estimate');
        assert.deepEqual([p.shape, p.eavesM, p.riseM], ['flat', height, 0]);
        assert.ok(validRoofProfile(p, height));
        const mesh = roofMesh(b.ring, b.holes, p, triangulate);
        assert.ok(mesh.faces.length && mesh.faces.flat().every(v => Math.abs(v[1] - height) < .001), id);
    });
});

test('later mapped floor counts supersede the 11 Iunie estimate', () => {
    const b = record('w425053312');
    b.heightSourceCode = 0;
    b.levels = 4;
    b.h = 12.8;
    b.roofProfile = { ...b.roofProfile, heightSource: 'OSM building:levels estimate', eavesM: b.h, totalM: b.h };
    const profile = b.roofProfile;
    const audit = applyBuildingReview({ key, bRecs: [b] });
    assert.deepEqual(audit.osmKept, [b.sourceId]);
    assert.deepEqual([b.h, b.levels], [12.8, 4]);
    assert.equal(b.roofProfile, profile);
});
