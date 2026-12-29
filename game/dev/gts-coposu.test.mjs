import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyBuildingReview } from '../src/building-review.js';
import { LOOK_REVIEW } from '../src/building-review-look.js';
import { roofMesh, validRoofProfile } from '../src/building-roofs.js';
import { triangulate } from '../src/triangulate.js';

const key = 'bucharest-unirii';
const data = readDistrictData(new URL('../data/bucharest-unirii.bin.gz', import.meta.url));
function record(sourceId) {
    const i = data.buildingIds.indexOf(sourceId);
    assert.ok(i >= 0, sourceId);
    const b = data.buildings[i], roofProfile = data.buildingRoofProfiles[i];
    return { i, sourceId, ring: data.buildingFootprints[i], holes: data.buildingHoleFootprints[i] || [],
        h: roofProfile.totalM, roofProfile, heightSourceCode: data.buildingInfo[i * 5 + 4],
        levels: b[6], flags: b[5], style: data.styles[b[0]] };
}

test('the four Coposu frontages have distinct rooflines and retain the bookshop', () => {
    const bRecs = ['w162494326', 'w162494167', 'w263312813', 'w263312812'].map(record);
    assert.ok(bRecs.every(b => b.heightSourceCode !== 0 && b.h === 28.8));
    const [store, , block] = bRecs;
    const pois = data.pois.filter(p => p[6] === store.i).map(p => data.strings[p[3]]);
    assert.ok(pois.includes('Antiquariat'));
    const audit = applyBuildingReview({ key, bRecs });
    assert.equal(audit.applied.length, 4);
    assert.deepEqual(bRecs.map(b => [b.h, b.levels]), [[9.8, 2], [10.8, 3], [23.5, 7], [15, 3]]);
    assert.equal(store.flags & 1, 1);
    assert.equal(store.roofProfile.shape, 'hipped');
    assert.equal(store.roofProfile.eavesM, 8);
    assert.equal(LOOK_REVIEW[key][block.sourceId].registerRow, 72);
    assert.equal(block.roofProfile.heightSource, 'AMCCRS floor count estimate');
    for (const b of bRecs) {
        assert.equal(b.ring, data.buildingFootprints[b.i]);
        assert.ok(validRoofProfile(b.roofProfile, b.h), b.sourceId);
        const mesh = roofMesh(b.ring, b.holes, b.roofProfile, triangulate);
        assert.ok(Math.abs(Math.max(...mesh.faces.flat().map(p => p[1])) - b.h) < .001, b.sourceId);
    }
});

test('the Mircea Vodă apartments and Călărașilor blank frontage keep mapped levels and roofs', () => {
    const flat = record('w304074692'), low = record('w1173271578');
    assert.deepEqual([flat.levels, low.levels], [3, 1]);
    assert.equal(flat.roofProfile.originalOSM['roof:shape'], 'flat');
    const before = structuredClone([flat, low]);
    applyBuildingReview({ key, bRecs: [flat, low] });
    assert.deepEqual(flat, { ...before[0], style: 'interwar' });
    assert.deepEqual(low, { ...before[1], style: 'plain' });
});

test('an explicit future roof and height at Hristo Botev 31 take priority over the estimate', () => {
    const b = record('w162494326');
    const mapped = { ...b.roofProfile, heightSource: 'OSM height',
        originalOSM: { height: String(b.h), 'roof:shape': 'flat' } };
    Object.assign(b, { roofProfile: mapped, levels: 5, heightSourceCode: 0, sourceRoofColour: '#704844', roofColour: '#704844' });
    assert.deepEqual(applyBuildingReview({ key, bRecs: [b] }).osmKept, [b.sourceId]);
    assert.equal(b.h, mapped.totalM);
    assert.equal(b.levels, 5);
    assert.equal(b.roofProfile, mapped);
    assert.equal(b.roofColour, '#704844');
});
