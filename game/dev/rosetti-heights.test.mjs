import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyBuildingReview } from '../src/building-review.js';

const shared = ['w373440312', 'w245345969', 'w1068718923', 'w1375031820', 'w245414408', 'w1100942499', 'w1100942500'];
const pair = ['w39243566', 'w39243567'];

function profiles(district, ids) {
    const key = 'bucharest-' + district;
    const data = readDistrictData(new URL(`../data/${key}.bin.gz`, import.meta.url));
    const bRecs = ids.map(sourceId => {
        const i = data.buildingIds.indexOf(sourceId);
        assert.ok(i >= 0, sourceId);
        const [style, , , , , flags, levels] = data.buildings[i];
        const roofProfile = data.buildingRoofProfiles[i];
        return { sourceId, i, flags, levels, style: data.styles[style], ring: data.buildingFootprints[i],
            roofProfile, h: roofProfile.totalM, heightSourceCode: data.buildingInfo[i * 5 + 4] };
    });
    applyBuildingReview({ key, bRecs });
    for (const b of bRecs) {
        assert.equal(b.ring, data.buildingFootprints[b.i], b.sourceId);
        assert.equal(b.flags, data.buildings[b.i][5], b.sourceId);
    }
    return Object.fromEntries(bRecs.map(b => [b.sourceId, b]));
}

test('The southern Rahmaninov wing reaches the eaves of its neighbour and keeps a separate footprint', () => {
    const { w39243566: south, w39243567: north } = profiles('floreasca', pair);
    assert.notEqual(south.ring, north.ring);
    assert.equal(south.roofProfile.heightSource, 'adjoining roof estimate');
    assert.equal(north.roofProfile.heightSource, 'street-level review estimate');
    for (const b of [north, south]) {
        assert.deepEqual([b.levels, b.roofProfile.shape, b.roofProfile.eavesM, b.h], [4, 'hipped', 11.9, 13.1]);
    }
});

test('Turbinei has a single-storey house between the arched villa and the higher balcony block', () => {
    const ids = ['w373358703', 'w373358709', 'w547822243', 'w203630321'];
    const group = profiles('floreasca', ids);
    assert.deepEqual(ids.map(id => group[id].levels), [2, 1, 3, 2]);
    assert.deepEqual(ids.map(id => group[id].roofProfile.shape), ['hipped', 'hipped', 'flat', 'hipped']);
    assert.ok(group.w373358709.h < group.w373358703.roofProfile.eavesM);
    assert.ok(group.w373358709.h < group.w203630321.roofProfile.eavesM);
});

test('Switching between Floreasca and Romană preserves the Rosetti approach and hotel frontage', () => {
    const f = profiles('floreasca', shared), r = profiles('romana', shared);
    const appearance = b => [b.levels, b.h, b.style, b.roofProfile.shape, b.roofProfile.eavesM, b.roofColour];
    for (const id of shared) assert.deepEqual(appearance(f[id]), appearance(r[id]), id);
    assert.ok(f.w1375031820.flags & 1);
    assert.equal(f.w245414408.levels, 5);
    assert.equal(f.w373440312.levels, 1);
    assert.ok(f.w1068718923.h > f.w245345969.h);
});
