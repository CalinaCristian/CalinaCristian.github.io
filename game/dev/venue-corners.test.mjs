import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyBuildingReview } from '../src/building-review.js';
import { LOOK_REVIEW } from '../src/building-review-look.js';
import { roofMesh, validRoofProfile } from '../src/building-roofs.js';
import { triangulate } from '../src/triangulate.js';

const cases = {
    'bucharest-floreasca': { w472154307: [1, 6, 5.2, 'hipped'] },
    'bucharest-romana': { w1453040668: [7, 22.4, 22.4, 'flat'] },
    'bucharest-unirii': { w1069679921: [9, 26.1, 26.1, 'flat'], w1069679922: [8, 23.2, 23.2, 'flat'] },
};

for (const [key, rows] of Object.entries(cases)) {
    test(`${key} preserves the footprint and draws the observed number of storeys`, () => {
        const data = readDistrictData(new URL(`../data/${key}.bin.gz`, import.meta.url));
        const bRecs = Object.keys(rows).map(sourceId => {
            const i = data.buildingIds.indexOf(sourceId);
            assert.ok(i >= 0, sourceId);
            const b = data.buildings[i], roofProfile = data.buildingRoofProfiles[i];
            assert.equal(roofProfile.heightSource, 'style estimate');
            return { i, sourceId, ring: data.buildingFootprints[i], holes: data.buildingHoleFootprints[i] || [],
                h: roofProfile.totalM, roofProfile, heightSourceCode: data.buildingInfo[i * 5 + 4],
                levels: b[6], flags: b[5], style: data.styles[b[0]] };
        });
        const audit = applyBuildingReview({ key, bRecs });
        assert.equal(audit.applied.length, bRecs.length);
        for (const b of bRecs) {
            const id = b.sourceId, p = b.roofProfile;
            assert.deepEqual([b.levels, b.h, p.eavesM, p.shape], rows[id], id);
            assert.equal(b.ring, data.buildingFootprints[b.i]);
            assert.equal(b.flags, data.buildings[b.i][5]);
            assert.equal(p.heightSource, id === 'w1069679921' ? 'AMCCRS floor count estimate' : 'street-level review estimate');
            assert.ok(validRoofProfile(p, b.h), id);
            const mesh = roofMesh(b.ring, b.holes, p, triangulate);
            const heights = mesh.faces.flat().map(v => v[1]);
            assert.ok(Math.abs(Math.max(...heights) - b.h) < .001, id);
            assert.ok(Math.abs(Math.min(...heights) - p.eavesM) < .001, id);
        }
    });
}

test('only the taller Colței slab inherits the register count and mapped dimensions take priority', () => {
    const key = 'bucharest-unirii';
    assert.equal(LOOK_REVIEW[key].w1069679921.registerRow, 1206);
    assert.equal(LOOK_REVIEW[key].w1069679922.registerRow, undefined);
    const bRecs = Object.keys(cases[key]).map(sourceId => ({
        sourceId, h: 18, levels: 6, heightSourceCode: 0,
        roofProfile: { heightSource: 'OSM height', originalOSM: { height: '18', 'building:levels': '6' } },
    }));
    assert.deepEqual(applyBuildingReview({ key, bRecs }).osmKept.sort(), Object.keys(cases[key]).sort());
    for (const b of bRecs) assert.deepEqual([b.h, b.levels, b.roofProfile.heightSource], [18, 6, 'OSM height']);
});
