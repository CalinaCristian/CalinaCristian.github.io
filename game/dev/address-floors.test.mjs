import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyBuildingReview } from '../src/building-review.js';
import { roofMesh, validRoofProfile } from '../src/building-roofs.js';
import { triangulate } from '../src/triangulate.js';

const amman = {
    w1189550023: [4, 13.6, 12.8, 'hipped', 'bloc'],
    w183889431: [4, 12.6, 12.6, 'flat', 'interwar'],
};
const districts = {
    'bucharest-floreasca': { ...amman, w1441704038: [2, 7.4, 6.2, 'gabled', 'house'] },
    'bucharest-romana': { ...amman, w231445017: [4, 14.8, 14.8, 'flat', 'interwar'] },
};

for (const [key, expected] of Object.entries(districts)) {
    const data = readDistrictData(new URL(`../data/${key}.bin.gz`, import.meta.url));
    function records() {
        return Object.keys(expected).map(sourceId => {
            const i = data.buildingIds.indexOf(sourceId);
            assert.ok(i >= 0, sourceId);
            const b = data.buildings[i];
            return { i, sourceId, ring: data.buildingFootprints[i], holes: data.buildingHoleFootprints[i] || [],
                roofProfile: data.buildingRoofProfiles[i], h: data.buildingDimensions?.[i]?.[0] ?? b[1] / 10,
                roof: data.roofs[b[3]], levels: b[6], flags: b[5], style: data.styles[b[0]],
                heightSourceCode: data.buildingInfo[i * 5 + 4] };
        });
    }

    test(`${key} keeps the reviewed storeys and roof heights on the original footprints`, () => {
        const bRecs = records();
        assert.ok(bRecs.every(b => b.heightSourceCode !== 0 && b.roofProfile.heightSource === 'style estimate'));
        const audit = applyBuildingReview({ key, bRecs });
        assert.equal(audit.applied.length, bRecs.length);
        for (const b of bRecs) {
            const id = b.sourceId, p = b.roofProfile;
            assert.deepEqual([b.levels, b.h, p.eavesM, p.shape, b.style], expected[id], id);
            assert.equal(b.ring, data.buildingFootprints[b.i], id);
            assert.equal(b.flags, data.buildings[b.i][5], id);
            assert.equal(p.heightSource, 'street-level review estimate', id);
            assert.ok(validRoofProfile(p, b.h), id);
            const mesh = roofMesh(b.ring, b.holes, p, triangulate);
            const heights = mesh.faces.flat().map(v => v[1]);
            assert.ok(Math.abs(Math.max(...heights) - b.h) < .001, id);
            assert.ok(Math.abs(Math.min(...heights) - p.eavesM) < .001, id);
        }
    });

    test(`${key} keeps explicit OSM dimensions and any shop frontage on the same addresses`, () => {
        const bRecs = records();
        for (const b of bRecs) {
            b.flags |= 1;
            b.levels = 3;
            b.heightSourceCode = 0;
            b.roofProfile = { ...b.roofProfile, heightSource: 'OSM height',
                originalOSM: { height: String(b.h), 'building:levels': '3', 'roof:shape': b.roofProfile.shape } };
        }
        const original = bRecs.map(b => b.roofProfile);
        assert.equal(applyBuildingReview({ key, bRecs }).osmKept.length, bRecs.length);
        for (const [i, b] of bRecs.entries()) {
            assert.equal(b.roofProfile, original[i]);
            assert.equal(b.h, Number(original[i].originalOSM.height));
            assert.equal(b.levels, 3);
            assert.equal(b.flags & 1, 1);
            assert.ok(!b.reviewedNoShopfront);
        }
    });
}

test('the passport office and the rear wing at Nicolae Iorga 29 use independent surveys', () => {
    const key = 'bucharest-romana';
    const data = readDistrictData(new URL('../data/bucharest-romana.bin.gz', import.meta.url));
    const bRecs = ['w231445017', 'w125500103'].map(sourceId => {
        const i = data.buildingIds.indexOf(sourceId);
        assert.ok(i >= 0, sourceId);
        const roofProfile = data.buildingRoofProfiles[i];
        return { sourceId, ring: data.buildingFootprints[i], roofProfile,
            h: roofProfile.totalM, heightSourceCode: data.buildingInfo[i * 5 + 4] };
    });
    const [front, rear] = bRecs;
    assert.equal(applyBuildingReview({ key, bRecs }).applied.length, 2);
    assert.deepEqual([front.levels, front.h, front.roofProfile.shape], [4, 14.8, 'flat']);
    assert.equal(front.roofProfile.heightSource, 'street-level review estimate');
    assert.deepEqual([rear.levels, rear.h, rear.roofProfile.eavesM, rear.roofProfile.shape], [1, 4, 3.11, 'hipped']);
    assert.equal(rear.roofProfile.heightSource, 'ARCEN inventory estimate');
    assert.ok(rear.reviewedNoShopfront);
});
