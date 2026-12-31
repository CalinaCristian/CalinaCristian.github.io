import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildInventory, inventoryLevels, inventoryRows, target } from '../../tools/osm/build-visit-profiles.mjs';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyBuildingReview } from '../src/building-review.js';
import { validRoofProfile } from '../src/building-roofs.js';
import { projector } from '../src/cities.js';
import { inPoly } from '../src/spots/kit.js';
import { sourceBuildingProfile } from '../src/spots/source-buildings.js';
import { spotHeightData, spotWallData } from '../src/spots/wall-review.js';
import { prepareFilitti } from '../src/spots/scenes/filitti.js';

const rows = inventoryRows();

test('Filitti mounts the two street elevations on the source solids and reserves the mapped shop', () => {
    const raw = JSON.parse(readFileSync(new URL('../data/spots/buc-old-town.json', import.meta.url)));
    const data = spotHeightData(raw);
    const groups = [], signs = [{source:'n7613023119'}];
    const ctx = { data, skipBuildings:new Set(), ground:{heightAt:()=>0}, extras:{}, add:g=>groups.push(g) };
    const plan = prepareFilitti(ctx);
    assert.deepEqual(plan.ids, ['w1456412451','w1456412453']);
    plan.finish(signs);
    assert.equal(signs.length, 1);
    assert.equal(signs[0].source, 'n7613023119');
    assert.equal(ctx.skipBuildings.size, 0);
    assert.equal(ctx.extras.shopBays.length, 5);
    assert.ok(ctx.extras.shopBays.every(b => b.slot === 6 && b.framed));
    assert.equal(groups.length, 1);
    assert.equal(groups[0].children.length, 2);
    let tris = 0;
    for (const mesh of groups[0].children) {
        tris += mesh.geometry.index.count / 3;
        for (const attr of Object.values(mesh.geometry.attributes)) assert.ok(attr.array.every(Number.isFinite));
        mesh.geometry.computeBoundingBox();
        assert.ok(mesh.geometry.boundingBox.max.y < 23);
    }
    assert.ok(tris < 6000, String(tris));
    assert.equal(prepareFilitti({...ctx,data:raw}), undefined);
    assert.deepEqual(prepareFilitti({...ctx,data:{...data,pois:[]}}).ids, ['w1456412453']);
    const flats = data.buildings.find(b => b.id === 'w1456412453');
    flats.poly = [...flats.poly].reverse();
    assert.deepEqual(prepareFilitti(ctx).ids, ['w1456412451']);
});

test('the shipped ARCEN inventory matches the evidence ledger', () => {
    assert.equal(readFileSync(target, 'utf8').replaceAll('\r\n', '\n'), buildInventory());
    assert.ok(rows.length > 0);
    for (const [notation, count] of [['P', 1], ['D+P+1+M', 2], ['S+P+2', 3],
        ['D+P+Mz+7+M', 9], ['P+1E+2ER', 4], ['P+4+1R', 6]]) {
        assert.equal(inventoryLevels(notation), count, notation);
    }
    assert.throws(() => inventoryLevels('P+1/P+2'), /Unresolved/);
});

function checkPin(project, r, poly, holes = []) {
    const { x, z } = project(+r.lat, +r.lon);
    assert.ok(inPoly(x, z, poly), r.id + ' pin outside footprint');
    assert.ok(!holes.some(h => inPoly(x, z, h)), r.id + ' pin inside courtyard');
}

test('district-only survey heights stay out of tourist scenes', () => {
    const districtOnly = rows.filter(r => !r.scenes);
    assert.ok(districtOnly.length);
    for (const r of districtOnly) assert.ok(r.drives, r.id);
    for (const [id, drive, height] of [['w309155265', 'unirii', 4], ['w1463866302', 'romana', 20]]) {
        const r = districtOnly.find(row => row.id === id);
        assert.ok(r.drives.split(',').includes(drive));
        assert.equal(+r.height, height);
        const input = { id: 'buc-old-town', buildings: [{id, k:r.kind}] };
        assert.equal(spotHeightData(input), input);
    }
});

for (const scene of new Set(rows.flatMap(r => r.scenes ? r.scenes.split(',') : []))) {
    test(scene + ' inventory pins match unmeasured OSM outlines and preserve mapped details', () => {
        const raw = JSON.parse(readFileSync(new URL('../data/spots/' + scene + '.json', import.meta.url)));
        const { origin, projection } = raw;
        const project = projector({ lat0: origin.lat, lon0: origin.lon,
            mPerLat: projection.mLat, mPerLon: projection.mLon });
        const reviewed = spotHeightData(raw), painted = spotWallData(reviewed);
        assert.equal(spotHeightData(reviewed), reviewed);
        for (const r of rows.filter(r => r.scenes.split(',').includes(scene))) {
            const i = raw.buildings.findIndex(b => b.id === r.id);
            assert.ok(i >= 0, r.id);
            const b = raw.buildings[i], v = reviewed.buildings[i];
            checkPin(project, r, b.poly, b.holes);
            assert.equal(b.k, r.kind, r.id);
            assert.equal(b.estimatedHeight, undefined, r.id);
            assert.equal(b.inventoryPin, undefined, r.id);
            assert.deepEqual(v, { ...b, estimatedHeight: +r.height, reviewedFloors: inventoryLevels(r.storeys),
                estimatedRoof: r.roof, inventoryPin: +r.pin }, r.id);
            const { profile } = sourceBuildingProfile(v);
            assert.equal(profile.totalM, +r.height, r.id);
            assert.equal(profile.shape, r.roof, r.id);
            // Each visit fits its roof to its own rounded footprint.
            assert.ok(Math.abs(profile.riseM - r.rise) < .02, r.id);
            const type = r.use === 'home' ? 'residential' : r.use || b.k;
            assert.equal(painted.buildings[i].k, type, r.id);
            for (const patch of [{ h: 8 }, { lv: 1 }, { minH: 1 }, { minLv: 1 }, { part: true },
                { hasParts: true }, { k: 'roof' }, { estimatedHeight: 14 }, { estimatedLevels: 2 },
                { roof: 'gabled' }, { roofTags: { 'roof:levels': 1 } }, { roofTags: { 'roof:height': 2 } },
                { roofH: 2 }, { estimatedRoof: 'gabled' }]) {
                const input = { id: scene, buildings: [{ ...b, ...patch }] };
                assert.equal(spotHeightData(input), input, r.id + ' ' + Object.keys(patch)[0]);
            }
            for (const tenant of [{ shop: 'bakery' }, { amenity: 'cafe' }]) {
                const input = { id: scene, buildings: [{ ...v, ...tenant }] };
                assert.equal(spotWallData(input).buildings[0].k, b.k, r.id);
            }
        }
    });
}

for (const drive of new Set(rows.flatMap(r => r.drives ? r.drives.split(',') : []))) {
    const key = 'bucharest-' + drive;
    test(key + ' uses the surveyed profile on the matching source polygon and preserves OSM overrides', () => {
        const data = readDistrictData(new URL('../data/' + key + '.bin.gz', import.meta.url));
        const project = projector(data.proj);
        const expected = rows.filter(r => r.drives.split(',').includes(drive));
        const records = expected.map(r => {
            const i = data.buildingIds.indexOf(r.id);
            assert.ok(i >= 0, r.id);
            checkPin(project, r, data.buildingFootprints[i], data.buildingHoleFootprints[i] || []);
            const b = data.buildings[i];
            return { sourceId: r.id, h: data.buildingDimensions?.[i]?.[0] ?? b[1] / 10, levels: b[6],
                heightSourceCode: data.buildingInfo[i * 5 + 4], roofProfile: data.buildingRoofProfiles[i] };
        });
        const apply = (bRecs, buildingSourceTags = data.buildingSourceTags) =>
            applyBuildingReview({ key, bRecs, buildingSourceTags });
        const reviewed = structuredClone(records);
        assert.equal(apply(reviewed).applied.length, expected.length);
        for (const [i, r] of expected.entries()) {
            const { h, levels, roofProfile: p } = reviewed[i];
            assert.deepEqual([h, levels, p.totalM, p.shape, p.riseM, p.heightSource],
                [+r.height, inventoryLevels(r.storeys), +r.height, r.roof, +r.rise, 'ARCEN inventory estimate'], r.id);
            assert.ok(validRoofProfile(p, h), r.id);
        }
        function checkPreserved(tagged, tags) {
            const before = structuredClone(tagged);
            const audit = apply(tagged, tags);
            for (const [i, b] of tagged.entries()) {
                assert.equal(b.h, before[i].h, b.sourceId);
                assert.equal(b.levels, before[i].levels, b.sourceId);
                assert.equal(b.roof, before[i].roof, b.sourceId);
                assert.deepEqual(b.roofProfile, before[i].roofProfile, b.sourceId);
            }
            return audit;
        }
        const withProfile = patch => records.map(b => ({ ...b, roofProfile: { ...b.roofProfile, ...patch } }));
        for (const tag of ['height', 'building:levels', 'min_height', 'building:min_level',
            'roof:shape', 'roof:height', 'roof:levels', 'roof:angle', 'roof:direction', 'roof:orientation']) {
            const tags = { [tag]: tag === 'roof:shape' ? 'gabled' : '2' };
            checkPreserved(withProfile({ originalOSM: tags }));
            checkPreserved(withProfile({ raw: tags }));
            checkPreserved(records.map(b => ({ ...b, roofProfile: null })),
                Object.fromEntries(records.map(b => [b.sourceId, tags])));
        }
        checkPreserved(withProfile({ heightSource: 'OSM building:levels estimate' }));
        const measured = records.map(b => ({ ...b, heightSourceCode: 0 }));
        assert.equal(checkPreserved(measured).osmKept.length, expected.length);
    });
}
