import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyBuildingReview, BUILDING_REVIEW } from '../src/building-review.js';
import { validRoofProfile } from '../src/building-roofs.js';
import { projector } from '../src/cities.js';
import { SHARED_CENTRE } from '../src/spots/shared-centre.js';
import { sourceBuildingProfile } from '../src/spots/source-buildings.js';
import { spotHeightData, spotWallData } from '../src/spots/wall-review.js';

const sites = Object.entries(SHARED_CENTRE);
function visit(id) {
    const raw = JSON.parse(readFileSync(new URL('../data/spots/' + id + '.json', import.meta.url)));
    const { origin, projection } = raw;
    const project = projector({ lat0: origin.lat, lon0: origin.lon,
        mPerLat: projection.mLat, mPerLon: projection.mLon });
    const reviewed = spotHeightData(raw), painted = spotWallData(reviewed);
    const byId = new Map(raw.buildings.map((b, i) => [b.id, i]));
    const heights = new Map(JSON.parse(raw.buildingGeometry.signature)[2].map(([index,,,,,,profile]) =>
        [raw.buildings[index].id, profile.totalM]));
    return { project, heights, record(way) {
        const i = byId.get(way);
        assert.ok(i != null, id + ' ' + way);
        return { source: raw.buildings[i], model: reviewed.buildings[i], wall: painted.buildings[i] };
    } };
}
const town = visit('buc-old-town');
const neighbours = { cismigiu: visit('cismigiu'), 'buc-parliament': visit('buc-parliament') };

test('changing visit origin preserves the total height of every shared cached building', () => {
    const seen = new Map();
    let shared = 0;
    for (const { heights } of [town, ...Object.values(neighbours)]) {
        for (const [id, top] of heights) {
            if (seen.has(id)) {
                assert.equal(top, seen.get(id), id);
                shared++;
            }
            seen.set(id, top);
        }
    }
    assert.ok(shared >= 200, 'expected overlapping Bucharest cache coverage');
});

// Adjacent Domnița Anastasia buildings share a first vertex. Compare all
// vertices in a common projection, allowing 5 cm rounding per visit axis.
function sameOutline(id, target, project, tolerance) {
    const { source } = town.record(id);
    assert.equal(target.length, source.poly.length, id);
    for (const [i, point] of source.poly.entries()) {
        const { lat, lon } = town.project.inverse(...point);
        const { x, z } = project(lat, lon);
        const delta = Math.hypot(x - target[i][0], z - target[i][1]);
        assert.ok(delta < tolerance, id + ' vertex ' + i + ' differs by ' + delta + ' m');
    }
}

test('24 shared ARCEN profiles describe the same OSM buildings from both visit origins', () => {
    assert.equal(sites.length, 24);
    assert.equal(new Set(sites.map(([, s]) => s.catalogue)).size, 24);
    for (const [id, site] of sites) {
        const neighbour = neighbours[site.other];
        sameOutline(id, neighbour.record(id).source.poly, neighbour.project, .15);
        for (const scene of [town, neighbour]) {
            const { source, model, wall } = scene.record(id);
            assert.equal(source.k, site.k, id);
            assert.equal(source.estimatedHeight, undefined, id);
            assert.deepEqual(model, { ...source, estimatedHeight: site.h,
                reviewedFloors: site.floors, estimatedRoof: site.roofShape }, id);
            assert.equal(wall.k, site.home ? 'residential' : source.k, id);
            const { profile } = sourceBuildingProfile(model);
            assert.deepEqual([profile.totalM, profile.shape], [site.h, site.roofShape], id);
            assert.ok(validRoofProfile(profile, site.h), id);
        }
    }
});

test('visits decline changed outlines, mapped components, tagged roofs and existing estimates', () => {
    for (const [id, site] of sites) {
        for (const [scene, data] of [['buc-old-town', town], [site.other, neighbours[site.other]]]) {
            const { source, model } = data.record(id);
            const [first, ...rest] = source.poly;
            const other = scene === site.other ? 'buc-old-town' : site.other;
            assert.equal(site.accepts(other, source), false, id);
            for (const patch of [{ poly: rest }, { poly: [[first[0] + 1, first[1]], ...rest] },
                { k: 'roof' }, { h: 19 }, { lv: 2 }, { minH: 1 }, { minLv: 1 }, { part: true },
                { hasParts: true }, { estimatedHeight: 7 }, { estimatedLevels: 4 }, { estimatedRoof: 'flat' },
                { roof: 'gabled' }, { roofH: 1 }, { roofTags: { 'roof:height': 2 } },
                { roofTags: { 'roof:levels': 1 } }, { roofTags: { 'roof:shape': 'gabled' } }]) {
                const input = { id: scene, buildings: [{ ...source, ...patch }] };
                assert.equal(spotHeightData(input), input, scene + ' ' + id + ' ' + Object.keys(patch)[0]);
            }
            for (const tenant of [{ shop: 'bakery' }, { amenity: 'cafe' }]) {
                const input = { id: scene, buildings: [{ ...model, ...tenant }] };
                assert.equal(spotWallData(input).buildings[0].k, source.k, id);
            }
        }
    }
});

const key = 'bucharest-unirii';
const district = readDistrictData(new URL('../data/' + key + '.bin.gz', import.meta.url));
const drive = sites.flatMap(([sourceId]) => {
    const i = district.buildingIds.indexOf(sourceId);
    if (i < 0) return [];
    const b = district.buildings[i];
    return [{ sourceId, h: district.buildingDimensions[i]?.[0] ?? b[1] / 10, levels: b[6],
        heightSourceCode: district.buildingInfo[i * 5 + 4], roofProfile: district.buildingRoofProfiles[i] }];
});

test('all 18 Unirii drive copies match the Old Town footprint, survey and roof rise', () => {
    assert.equal(drive.length, 18);
    const project = projector(district.proj);
    const bRecs = structuredClone(drive);
    const audit = applyBuildingReview({ key, bRecs, buildingSourceTags: district.buildingSourceTags });
    assert.equal(audit.applied.length, drive.length);
    for (const { sourceId: id, h, levels, roofProfile: p } of bRecs) {
        const site = SHARED_CENTRE[id], row = BUILDING_REVIEW[key][id];
        sameOutline(id, district.buildingFootprints[district.buildingIds.indexOf(id)], project, .075);
        assert.equal(row.sourceType, 'arcen', id);
        assert.ok(row.note.includes(String(site.catalogue)), id);
        const { profile } = sourceBuildingProfile(town.record(id).model);
        assert.deepEqual([h, levels, p.totalM, p.shape, p.riseM, p.heightSource],
            [site.h, site.floors, site.h, site.roofShape, +profile.riseM.toFixed(2), 'ARCEN inventory estimate'], id);
        assert.ok(validRoofProfile(p, h), id);
    }
});

test('Unirii retains mapped geometry from the original extract and later OSM tags', () => {
    function preserved(patch, tags = district.buildingSourceTags) {
        const bRecs = structuredClone(drive);
        for (const b of bRecs) patch(b);
        const before = structuredClone(bRecs);
        applyBuildingReview({ key, bRecs, buildingSourceTags: tags });
        for (const [i, b] of bRecs.entries()) {
            for (const field of ['h', 'levels', 'roof', 'roofProfile', 'reviewedHeight']) {
                assert.deepEqual(b[field], before[i][field], b.sourceId + ' ' + field);
            }
        }
    }
    preserved(b => { b.heightSourceCode = 0; });
    preserved(b => { b.roofProfile.heightSource = 'OSM building:levels estimate'; });
    for (const tag of ['height', 'building:levels', 'min_height', 'building:min_level',
        'roof:shape', 'roof:height', 'roof:levels', 'roof:angle']) {
        const tags = { [tag]: tag === 'roof:shape' ? 'gabled' : '2' };
        preserved(b => { b.roofProfile.originalOSM = tags; });
        preserved(b => { b.roofProfile.raw = tags; });
        preserved(b => { b.roofProfile = null; }, Object.fromEntries(drive.map(b => [b.sourceId, tags])));
    }
});
