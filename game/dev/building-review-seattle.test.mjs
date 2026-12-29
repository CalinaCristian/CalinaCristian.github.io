import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { SEATTLE_REVIEW } from '../src/building-review-seattle.js';
import { applyBuildingReview } from '../src/building-review.js';
import { roofMesh, validRoofProfile } from '../src/building-roofs.js';
import { triangulate } from '../src/triangulate.js';

function ledger(key) {
    const csv = fs.readFileSync(new URL('../research/evidence/' + key + '/building-heights.csv', import.meta.url), 'utf8');
    const [header, ...lines] = csv.trimEnd().split(/\r?\n/);
    const columns = header.split(',');
    return lines.map(line => {
        const fields = line.split(',');
        assert.equal(fields.length, columns.length);
        return Object.fromEntries(columns.map((k, i) => [k, fields[i]]));
    });
}

// The direct profiles are a closed list of field-checked sites. A new
// automatic candidate cannot bypass the municipal match checks.
const sections = {
    'seattle-bellevue': ['w387927271'],
    'seattle-seatac': [
        'w647215676', 'w647216248', 'w647566388', 'w647566466', 'w647568407', 'w1167133007',
        'w433205176', 'w647566540', 'w647567534', 'w647567699', 'w647568292', 'w647568612',
        'w647569245', 'w647569448', 'w647569470', 'w647569808', 'w647569852', 'w1299559359',
    ],
};
const stepped = new Set(['w647566466', 'w647568612', 'w647569470', 'w647569852']);

for (const [key, rows] of Object.entries(SEATTLE_REVIEW)) {
    test(key + ' reviews are traceable and every modified roof fits its source building', () => {
        const d = readDistrictData(new URL('../data/' + key + '.bin.gz', import.meta.url));
        const source = ledger(key);
        assert.equal(source.length, d.buildings.length);
        assert.deepEqual(source.filter(r => r.decision === 'section').map(r => r.osm).sort(), [...sections[key]].sort());
        const records = source.map((r, i) => {
            const raw = d.buildings[i], profile = d.buildingRoofProfiles[i];
            assert.equal(+r.index, i);
            assert.equal(r.osm, d.buildingIds[i]);
            assert.ok(Math.abs(+r.packedM - profile.totalM) < .0002);
            return { sourceId: r.osm, i, flags: raw[5], levels: raw[6], roof: profile.shape,
                heightSourceCode: d.buildingInfo[i * 5 + 4], roofProfile: profile, h: +r.packedM };
        });
        const audit = applyBuildingReview({ key, bRecs: records.filter(b => rows[b.sourceId]) });
        assert.equal(audit.applied.length, Object.keys(rows).length);
        assert.deepEqual(audit.osmKept, []);
        const protectedParts = new Set(Object.values(d.buildingAssemblies).flatMap(a => a.parts));
        for (const b of records) {
            const i = b.i, id = b.sourceId, r = source[i], entry = rows[id], before = d.buildingRoofProfiles[i];
            if (r.decision !== 'estimate' && r.decision !== 'section') {
                assert.equal(b.h, +r.packedM, id);
                assert.equal(b.roofProfile, before, id);
                assert.ok(!entry?.h, id);
                continue;
            }
            assert.equal(entry.sourceType, 'lidar');
            assert.match(entry.note, /LiDAR/);
            assert.equal(before.heightSource, 'style estimate', id);
            assert.ok(!d.buildings[i][6] && !d.buildings[i][2] && !Object.keys(before.raw).length);
            assert.ok(!d.buildingPassages?.[i] && !d.buildingCanopies?.[i] && !d.buildingAssemblies?.[i] && !protectedParts.has(i));
            assert.equal(b.h, +r.targetM);
            assert.equal(b.levels, +r.levels);
            assert.ok(+r.returns >= 9 && +r.groundReturns >= 8 && +r.pAbove2m2 >= .85, id);
            const p = b.roofProfile;
            assert.equal(p.heightSource, 'LiDAR estimate');
            if (r.decision === 'section') {
                assert.ok(+r.returns >= 400 && +r.groundReturns >= 300 && +r.density >= 4, id);
                assert.ok(+r.pAbove2m2 >= .94 && +r.groundP90minusP10 <= 4.1, id);
                const flat = r.roof === 'flat';
                const crest = flat ? +r.p50 : +r.p95;
                const base = flat ? crest : stepped.has(id) ? +r.p25 : +r.p10;
                assert.ok(Math.abs(b.h - crest) < .051 && Math.abs(p.eavesM - base) < .051, id);
                assert.equal(p.shape, r.roof, id);
                assert.equal(p.riseM, +r.riseM, id);
                const floors = { w647568407: 3, w433205176: 2 };
                assert.equal(b.levels, floors[id] ?? (+r.cityLevels || 0), id);
                const mapped = { ...b, heightSourceCode: 0, h: 13, levels: 4, roofProfile: {
                    ...p, shape: 'flat', totalM: 13, eavesM: 13, riseM: 0, heightSource: 'OSM height', raw: { 'roof:shape': 'flat' },
                } };
                const original = mapped.roofProfile;
                assert.deepEqual(applyBuildingReview({ key, bRecs: [mapped] }).osmKept, [id]);
                assert.deepEqual([mapped.h, mapped.levels], [13, 4]);
                assert.equal(mapped.roofProfile, original);
            } else if (key === 'seattle-seatac') {
                assert.ok(+r.OBJECTID > 0 && (+r.IoU >= .65 || id === 'w53199586'));
                assert.ok(Math.abs(b.h - +r.heightFt * .3048) < .051, id);
                assert.equal(p.shape, r.roof);
                assert.equal(p.riseM, +r.riseM);
                assert.ok(Math.abs(p.eavesM - +r.eaveFt * .3048) < .051, id);
                if (b.levels) assert.equal(b.levels, +r.cityLevels);
            } else {
                assert.ok(+r.returns >= 30 && +r.groundReturns >= 18);
                assert.ok(Math.abs(b.h - Number(before.shape === 'flat' ? r.p75 : r.p90)) <= .251, id);
                assert.equal(p.shape, before.shape);
            }
            assert.ok(validRoofProfile(p, b.h, 0), id);
            const mesh = roofMesh(d.buildingFootprints[i], [], p, triangulate);
            assert.ok(mesh.faces.length, id);
            for (const face of mesh.faces) for (const [x, y, z] of face) {
                assert.ok(Number.isFinite(x + y + z) && y >= p.eavesM - 1e-6 && y <= b.h + 1e-6, id);
            }
        }
    });
}

test('Bellevue and SeaTac retain their independently reported floor counts and protected heights', () => {
    const bel = SEATTLE_REVIEW['seattle-bellevue'], sea = SEATTLE_REVIEW['seattle-seatac'];
    assert.deepEqual([bel.w33725921.h, bel.w33725921.levels], [21, 3]);
    assert.deepEqual([bel.w34040337.h, bel.w34040337.levels], [9, 2]);
    assert.deepEqual([sea.w374778152.h, sea.w374778152.levels], [15.2, 5]);
    assert.equal(sea.w53199586.h, 30.5);
    assert.deepEqual([sea.w647568786.h, sea.w647568786.roofShape, sea.w647568786.levels], [5.9, 'hipped', undefined]);
    assert.deepEqual([sea.w647568635.h, sea.w647568635.roof, sea.w647568635.levels], [3.4, 'flat', 1]);
    assert.deepEqual([sea.w647568757.h, sea.w647568757.roofShape, sea.w647568757.levels], [4.1, 'hipped', 1]);
    assert.deepEqual([bel.w387927271.h, bel.w387927271.style], [5.2, 'shop']);
    assert.ok(!sea.w53199583 && !sea.w1199936807 && !bel.r7367161 && !bel.r10335341);
    for (const hotel of [sea.r5186200, sea.w374790721]) {
        assert.ok(!hotel.h && !hotel.levels && !hotel.roof);
        assert.match(hotel.colour, /^#[0-9A-F]{6}$/);
    }
});
