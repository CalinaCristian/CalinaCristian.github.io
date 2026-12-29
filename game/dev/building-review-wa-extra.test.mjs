import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { WA_EXTRA_REVIEW } from '../src/building-review-wa-extra.js';
import { applyBuildingReview } from '../src/building-review.js';
import { validRoofProfile } from '../src/building-roofs.js';

function evidence(key, file) {
    const csv = fs.readFileSync(new URL('../research/evidence/' + key + '/' + file + '.csv', import.meta.url), 'utf8');
    const [header, ...rows] = csv.trimEnd().split(/\r?\n/);
    const names = header.split(',');
    return rows.map(line => {
        const values = line.split(',');
        assert.equal(names.length, values.length);
        return Object.fromEntries(names.map((k, i) => [k, values[i]]));
    });
}

const classes = [undefined, 'structural_steel', 'reinforced_concrete', 'masonry', 'wood_frame', 'prefab_steel'];
const exterior = fs.readFileSync(new URL('../research/seattle-assessor.md', import.meta.url), 'utf8').split('\n');

for (const [key, rows] of Object.entries(WA_EXTRA_REVIEW)) {
    test(key + ' county entries match one parcel and municipal structure, with sourced exterior finishes', () => {
        const data = readDistrictData(new URL('../data/' + key + '.bin.gz', import.meta.url));
        const ledger = evidence(key, 'assessor');
        const heights = new Map(evidence(key, 'building-heights').map(r => [r.osm, r]));
        assert.equal(ledger.length, key.endsWith('bellevue') ? 375 : 543);
        for (const key of ['osm', 'cityObject', 'parcelObject']) assert.equal(new Set(ledger.map(r => r[key])).size, ledger.length);
        const seen = new Set();
        for (const r of ledger) {
            const id = r.osm, row = rows[id], src = heights.get(id), i = data.buildingIds.indexOf(id);
            seen.add(id);
            assert.equal(data.buildingIds.lastIndexOf(id), i);
            assert.equal(+src.index, i);
            assert.ok(+r.cityObject > 0 && +r.parcelObject > 0);
            if (key === 'seattle-seatac') assert.equal(+r.cityObject, +src.OBJECTID);
            assert.ok(+r.cityIoU >= .55 && +r.runnerUp <= .19 && +r.coverage >= .65 && +r.share >= .65, id);
            assert.ok(+r.parcelCoverage >= .92 && +r.areaRatio >= .7 && +r.areaRatio <= 1.65, id);
            assert.equal(row.year, +r.built);
            assert.equal(row.construction, classes[+r.classCode]);
            assert.equal(row.brickStonePct || 0, +r.brickStonePct);
            assert.equal(row.material === 'masonry', +r.brickStonePct >= 75);
            assert.equal(row.levels || 0, +r.levels);
            assert.equal(row.h || 0, +r.h);
            if (row.style === 'house') {
                assert.equal(+r.units, 1);
                assert.equal(data.styles[data.buildings[i][0]], 'bloc');
            }
            if (row.colour || (row.material && row.material !== 'masonry')) {
                const photo = exterior.find(s => s.includes(id) && s.includes('](https://'));
                assert.ok(photo, id);
                if (row.colour) assert.ok(photo.includes(row.colour), id);
            }
            if (!row.levels) continue;
            assert.equal(row.levels, +r.stories);
            assert.equal(data.buildingRoofProfiles[i].heightSource, 'style estimate');
            assert.equal(data.buildings[i][6], 0);
            if (!row.h) {
                const floor = +src.packedM / row.levels;
                assert.ok(floor >= 2.65 - .0001 && floor <= 4.25 + .0001, id);
                continue;
            }
            assert.equal(row.sourceType, 'lidar');
            assert.ok(Math.abs(row.h - +src.p75) < .051);
            const b = { sourceId: id, h: +src.packedM, roofProfile: data.buildingRoofProfiles[i], flags: data.buildings[i][5] };
            applyBuildingReview({ key, bRecs: [b] });
            assert.equal(b.h, row.h);
            assert.equal(b.levels, row.levels);
            assert.equal(b.roofProfile.heightSource, 'LiDAR estimate');
            assert.ok(validRoofProfile(b.roofProfile, b.h, 0));
        }
        for (const [id, row] of Object.entries(rows)) if (!seen.has(id)) {
            assert.equal(key, 'seattle-seatac');
            assert.ok(row.note.includes(heights.get(id).OBJECTID));
            assert.equal(row.shopfront, false);
            assert.equal(row.style, 'interwar');
            assert.ok(!row.h && !row.colour && !row.material);
        }
    });
}

test('county framing, brick cladding and existing direct OSM evidence remain independent', () => {
    const key = 'seattle-seatac', b = { sourceId: 'w246328444', h: 13.8, heightSourceCode: 0, levels: 4, flags: 79 };
    const mapped = { ...b, year: 1981, material: 'stone', colour: '#aaeebb', sourceColour: '#aaeebb' };
    applyBuildingReview({ key, bRecs: [b] });
    applyBuildingReview({ key, bRecs: [mapped] });
    assert.deepEqual([b.construction, b.material, b.year, b.colour], ['reinforced_concrete', 'brick', 1979, '#A26750']);
    assert.deepEqual([mapped.year, mapped.material, mapped.colour, mapped.h, mapped.levels], [1981, 'stone', '#aaeebb', 13.8, 4]);
    const hampton = { sourceId: 'w374778152', h: 9, flags: 116 };
    applyBuildingReview({ key, bRecs: [hampton] });
    assert.deepEqual([hampton.year, hampton.construction, hampton.style, hampton.h, hampton.levels], [2011, 'wood_frame', 'interwar', 15.2, 5]);
});
