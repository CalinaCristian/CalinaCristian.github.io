import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyBuildingReview } from '../src/building-review.js';
import { roofMesh, validRoofProfile } from '../src/building-roofs.js';
import { MeshBuilder } from '../src/geobuild.js';
import { addLeuUpperFloors } from '../src/landmarks/leu-a.js';
import { triangulate } from '../src/triangulate.js';
import { pointInPolygon } from '../src/util.js';
import { buildBuildingsLandmarks } from '../src/world-buildings.js';
import { buildExtrusion } from '../src/world-extrusion.js';
import { buildRoofAdsFuel } from '../src/world-roofads-fuel.js';
import { PALETTES, polysCross, ROOF_COL } from '../src/world-shared.js';

const key = 'bucharest-grozavesti';
const station = 'w277295266', arc = 'w1523961376', faculty = 'w170952561';
const data = readDistrictData(new URL('../data/bucharest-grozavesti.bin.gz', import.meta.url));
const str = i => data.strings[i] || '';
const index = id => data.buildingIds.indexOf(id);
// Build the real district with empty transport meshes. Simulate a road across the
// station so a regression in surface clearance is observable without a browser.
const ctx = { city: { id: 'bucharest' }, distId: 'grozavesti', data, str, nodeArr: [], trams: [], ribbons: [],
    boundarySupport: { report: {} }, walls: [], tramGrades: { support: { at() {} } },
    coveredRoadModels: { useNativeRibbons() {}, passages: new Map() },
    polyOnRibbon: ring => ring === data.buildingFootprints[index(station)], ribGrid: { each() {} },
    nearestEdge: () => null, edgesInBox() {}, inDistrictLL: () => false, distCfg: { landmarks: [] } };
const built = await buildBuildingsLandmarks(ctx);
const visible = built.bRecs.filter(b => [station, arc, faculty].includes(b.sourceId));
const collision = [], solid = new MeshBuilder(true), roof = new MeshBuilder();
buildExtrusion({ ...ctx, ...built, bRecs: visible, collision, wallTris: 0,
    cellOf: () => ({ solid, roof, detail: new MeshBuilder(), fine: new MeshBuilder() }),
    palette: PALETTES.RO, roofCols: ROOF_COL.RO, streetFacing: b => b.ring.map(() => true),
    addDetail() {}, addNearDetail() {}, addFacadeSign() {}, clipBuildingDetails() {},
    prefetchedRoof: () => null, roofSignatureMatch: () => () => false,
    lazyRoofMesh: b => () => roofMesh(b.ring, b.holes, b.roofProfile, triangulate) });

test('Politehnica retains the source station underground without walls, roof, collider or surface conflict', () => {
    const b = built.bRecs[index(station)];
    assert.deepEqual(b.underground, { version: 15, building: 'train_station', name: 'Politehnica', location: 'underground', layer: '-1' });
    assert.equal(b.ring, data.buildingFootprints[b.i]);
    assert.ok(b.skip && !b.dropped);
    assert.ok(b.area > 5400 && pointInPolygon(...b.c, b.ring));
    assert.equal(built.buildingAt(...b.c), null);
    built.bGrid.each(...b.c, ...b.c, candidate => assert.notEqual(candidate, b, 'no overhead cover'));
    assert.ok(!built.clearanceAudit.some(q => q.source === station));
    assert.ok(!collision.some(c => c.sourceId === station));
    assert.equal(built.bRecs[index('w966292722')].skip, false, 'surface station at Basarab');
    assert.ok(solid.vc && roof.vc);
    const tops = new Set(Array.from({ length: roof.vc }, (_, v) => roof.p[v*3+1]));
    assert.deepEqual(tops, new Set([14.5, 33.5, 44]));
});

test('the four street entrances still place their metro poles at the packed POIs', async () => {
    const rows = data.pois.filter(p => str(p[5]) === 'subway_entrance' && p[2] > 5000);
    assert.equal(rows.length, 4);
    assert.ok(rows.some(p => p[6] === index(station)));
    const props = [], pois = [];
    await buildRoofAdsFuel({ ...ctx, ...built, data: { ...data, pois: rows }, pois,
        nearestEdge: (x, z) => ({ cx: x, cz: z, edge: { nx: 0, nz: 1, dirx: 1, dirz: 0 } }),
        onRibbon: () => false, cellOf: () => ({ solid: new MeshBuilder() }),
        addPropColl: (x, z, r, kind) => props.push([x, z, kind]), signs: { get() {} } });
    assert.deepEqual(props, rows.map(p => [p[1]/10, p[2]/10, 'metro']));
});

test('Leu A rises only above the spine, leaving its flanking roofs and the next building intact', () => {
    const [base, upper] = visible.filter(b => b.sourceId === faculty);
    assert.equal(base.ring, data.buildingFootprints[base.i]);
    assert.equal(upper.derivedFrom, base.i);
    assert.deepEqual([upper.minH, upper.h, upper.levels, upper.name], [base.h, 33.5, 5, '']);
    assert.ok(upper.ring.every(p => pointInPolygon(...p, base.ring)) && !polysCross(upper.ring, base.ring));
    assert.ok(upper.area < base.area / 4);
    assert.ok(validRoofProfile(upper.roofProfile, upper.h, upper.minH));
    assert.equal(built.buildingAt(...upper.c), base);
    const [podium, tower] = collision.filter(c => c.sourceId === faculty);
    assert.equal(tower.minH, podium.y1);
    assert.equal(tower.roofHeightAt(...upper.c), 33.5);
    assert.equal(podium.roofHeightAt(-162, 790), 14.5);
    assert.equal(tower.roofHeightAt(-162, 790), null);
    const other = built.bRecs[index('w858929008')];
    assert.deepEqual([other.h, other.levels], [17.6, 4]);
});

test('The ARC has eleven above-ground levels and a consistent parapet and collider', () => {
    const b = built.bRecs[index(arc)], body = collision.find(c => c.sourceId === arc);
    assert.equal(b.ring, data.buildingFootprints[b.i]);
    assert.deepEqual([b.name, b.style, b.h, b.levels], ['The Arc', 'glass', 44, 11]);
    assert.equal(b.roofProfile.heightSource, 'building permit floor count estimate');
    assert.equal(body.roofHeightAt(...b.c), 44);
    assert.equal(body.y1, b.roofProfile.totalM);
});

test('new source classifications and dimensions supersede the Grozăvești review', () => {
    for (const revision of [{ location: 'overground' }, { layer: '0' }, { building: 'retail' }]) {
        const b = { sourceId: station, type: 'train_station', name: 'Politehnica', skip: false };
        applyBuildingReview({ key, bRecs: [b], buildingSourceTags: { [station]: revision } });
        assert.equal(b.skip, false);
    }
    const b = { sourceId: arc, h: 46, levels: 12, heightSourceCode: 0 };
    assert.deepEqual(applyBuildingReview({ key, bRecs: [b] }).osmKept, [arc]);
    assert.deepEqual([b.h, b.levels], [46, 12]);
    for (const change of [{ heightSourceCode: 0 }, { assemblyParts: [1] }, { holes: [[[1, 1], [1, 2], [2, 1]]] }]) {
        const bRecs = [{ ...built.bRecs[index(faculty)], i: 0, ...change }];
        addLeuUpperFloors(key, { buildingIds: [faculty] }, bRecs);
        assert.equal(bRecs.length, 1);
    }
});
