import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { ESTATE_REVIEW } from '../src/building-review-estates.js';
import { applyBuildingReview, BUILDING_REVIEW } from '../src/building-review.js';
import { applySourceColours } from '../src/building-colours.js';
import { WALL_TAGS } from '../src/district-wall-tags.js';
import { NORTH_REVIEW } from '../src/building-review-north.js';
import { BUCHAREST_FACADES } from '../src/bucharest-facades.js';

const read = path => readFileSync(new URL('../research/' + path, import.meta.url), 'utf8');
const evidence = read('building-review-estates.md');
const outsideRoute = { w236470803:'Bl. F', w236470647:'Bl. G', w236470435:'Bl. H', w229828111:'Bl. I', w1228959250:'Bl. A1' };
const shared = { w174856370:'Capital Plaza Hotel', w418262950:'Ethnos House' };
for (const [district, count] of Object.entries({ floreasca:22, pipera:42, grozavesti:28, otopeni:2, romana:8, unirii:12 })) {
    test(district + ' estate finishes apply only to documented OSM identities and keep original data', () => {
        const key = 'bucharest-' + district;
        const data = readDistrictData(new URL('../data/' + key + '.bin.gz', import.meta.url));
        const dossier = new Map(JSON.parse(read(key + '.json')).buildings.map(b => [b.osm, b]));
        const rows = ESTATE_REVIEW[key];
        assert.equal(Object.keys(rows).length, count);
        const records = Object.entries(rows).map(([id, row]) => {
            const i = data.buildingIds.indexOf(id), source = dossier.get(id);
            assert.ok(i >= 0 && evidence.includes('`' + id + '`'), id);
            assert.ok(!source?.building_colour && !WALL_TAGS[key]?.[id], id);
            assert.ok(!NORTH_REVIEW[key]?.[id] && !BUCHAREST_FACADES[district]?.[id], id);
            assert.deepEqual(Object.keys(row).sort(), id === 'w1560168475' ? ['colour', 'note', 'sourceType'] : ['colour', 'note']);
            assert.match(row.colour, /^#[A-F0-9]{6}$/);
            assert.ok(evidence.includes(row.note + ' `' + row.colour + '`'), id);
            assert.equal(BUILDING_REVIEW[key]?.[id]?.colour, row.colour, id + ' integrated finish');
            const b = data.buildings[i], profile = data.buildingRoofProfiles[i];
            if (!source) {
                assert.ok(outsideRoute[id] || shared[id], id);
                assert.equal(data.strings[b[4]], outsideRoute[id] || shared[id]);
                if (outsideRoute[id]) assert.equal(data.strings[data.buildingInfo[i * 5]], 'apartments');
            }
            const rec = { sourceId:id, ring:data.buildingFootprints[i], h:b[1]/10, levels:b[6], flags:b[5],
                material:data.strings[data.buildingInfo[i * 5 + 3]], roofProfile:profile,
                colour:data.strings[b[7]], style:data.styles[b[0]] };
            applySourceColours(rec, data.buildingSourceTags?.[id], profile?.originalOSM);
            assert.ok(!rec.sourceColour, id);
            return rec;
        });
        const before = structuredClone(records);
        applyBuildingReview({ key, bRecs:records });
        for (const [i, b] of records.entries()) {
            assert.deepEqual(b, {...before[i], colour:rows[b.sourceId].colour, reviewedColour:true });
            applySourceColours(b, { 'building:color':'#416072ff' });
        }
        applyBuildingReview({ key, bRecs:records });
        for (const b of records) {
            assert.equal(b.colour, '#416072');
            assert.ok(!b.reviewedColour);
        }
    });
}

test('estimates stop at project boundaries and do not leak into unreviewed neighbouring phases', () => {
    const rows = Object.values(ESTATE_REVIEW).flatMap(Object.entries);
    assert.equal(new Set(rows.map(([id]) => id)).size, 112);
    assert.equal(new Set(rows.map(([, r]) => r.note)).size, 48);
    for (const id of ['w335869839', 'w813656066', 'w405520011', 'w303678264', 'w388720624', 'w246137432', 'w1453910007']) {
        assert.ok(!rows.some(([key]) => key === id), id);
    }
});
