import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyBuildingReview } from '../src/building-review.js';
import { validRoofProfile } from '../src/building-roofs.js';

const key = 'bucharest-romana';
const pack = readDistrictData(new URL('../data/bucharest-romana.bin.gz', import.meta.url));
function read(sourceId) {
    const i = pack.buildingIds.indexOf(sourceId), roofProfile = pack.buildingRoofProfiles[i];
    assert.equal(roofProfile.heightSource, 'style estimate');
    assert.equal(roofProfile.totalM, 25.6);
    return { i, sourceId, h: roofProfile.totalM, roofProfile, ring: pack.buildingFootprints[i],
        flags: pack.buildings[i][5], heightSourceCode: pack.buildingInfo[i*5+4] };
}

test('Secția 1 and the low return have independent heights and window rows', () => {
    const front = read('w171045066'), rear = read('w171045123');
    applyBuildingReview({ key, bRecs: [front, rear] });
    assert.deepEqual([front.style, front.h, front.levels], ['glass', 15.2, 4]);
    assert.deepEqual([rear.style, rear.h, rear.levels], ['plain', 8.5, 2]);
    assert.equal(front.roofProfile.heightSource, 'operator floor count estimate');
    assert.equal(rear.roofProfile.heightSource, 'street-level review estimate');
    for (const b of [front, rear]) {
        assert.ok(validRoofProfile(b.roofProfile, b.h));
        assert.equal(b.roofProfile.eavesM, b.h);
        assert.equal(b.ring, pack.buildingFootprints[b.i]);
        assert.equal(b.flags & 1, 0);
        assert.equal(pack.buildingRoofProfiles[b.i].totalM, 25.6);
    }
});

test('mapped dimensions still take priority on either police block', () => {
    for (const id of ['w171045066', 'w171045123']) {
        const b = read(id);
        const profile = { ...b.roofProfile, heightSource: 'OSM height', totalM: 12, eavesM: 12 };
        Object.assign(b, { roofProfile: profile, h: 12, levels: 3, heightSourceCode: 0 });
        assert.deepEqual(applyBuildingReview({ key, bRecs: [b] }).osmKept, [id]);
        assert.equal(b.roofProfile, profile);
        assert.deepEqual([b.h, b.levels], [12, 3]);
    }
});
