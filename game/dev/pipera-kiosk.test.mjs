import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { createArchetypes } from '../src/archetypes.js';
import { applyBuildingReview } from '../src/building-review.js';
import { roofMesh, validRoofProfile } from '../src/building-roofs.js';
import { projector } from '../src/cities.js';
import { MeshBuilder } from '../src/geobuild.js';
import { triangulate } from '../src/triangulate.js';
import { pointInPolygon } from '../src/util.js';
import { buildExtrusion } from '../src/world-extrusion.js';
import { PALETTES, ROOF_COL, signedArea, TILE } from '../src/world-shared.js';

const key = 'bucharest-pipera', sourceId = 'w1238689138';
const data = readDistrictData(new URL('../data/bucharest-pipera.bin.gz', import.meta.url));
const str = i => data.strings[i] || '';

test('Pipera Grill draws and collides as one shop on the mapped kiosk footprint', () => {
    const i = data.buildingIds.indexOf(sourceId);
    assert.ok(i >= 0);
    const row = data.buildings[i], ring = data.buildingFootprints[i];
    const [x, z] = ring.reduce(([x, z], p) => [x + p[0]/ring.length, z + p[1]/ring.length], [0, 0]);
    const b = { sourceId, i, ring, c: [x, z], holes: [], area: Math.abs(signedArea(ring)),
        h: data.buildingDimensions[i][0], minH: data.buildingDimensions[i][1], levels: row[6],
        roof: data.roofs[row[3]], roofProfile: data.buildingRoofProfiles[i], style: data.styles[row[0]],
        type: str(data.buildingInfo[i*5]), heightSourceCode: data.buildingInfo[i*5+4], name: str(row[4]), flags: row[5] };
    assert.equal(b.name, 'Kaufland Grill');
    assert.ok(data.pois.some(p => p[6] === i && str(p[5]).startsWith('fast_food')));
    const store = { sourceId: 'w1198250017', roofProfile: data.buildingRoofProfiles[data.buildingIds.indexOf('w1198250017')] };
    const before = structuredClone(store);
    applyBuildingReview({ key, bRecs: [b, store] });
    assert.deepEqual(store, before);
    const city = { id: 'bucharest' }, distId = 'pipera';
    const ARCH = createArchetypes({ city, distId, data, proj: projector(data.proj), bGrid: { each() {} },
        buildingAt: (x, z) => pointInPolygon(x, z, ring) ? b : null });
    ARCH.match([b]);
    assert.equal(b.arch, 'shop1');
    assert.equal(b.levels, 1);
    assert.equal(b.h, 4.2);
    assert.equal(b.roofProfile.shape, 'flat');
    assert.ok(validRoofProfile(b.roofProfile, b.h));
    const solid = new MeshBuilder(true), roof = new MeshBuilder(), collision = [];
    const { shops } = buildExtrusion({ bRecs: [b], ARCH, city, distId, data, str, collision, wallTris: 0,
        cellOf: () => ({ solid, roof, detail: new MeshBuilder(), fine: new MeshBuilder() }),
        carParkOutlines: [], palette: PALETTES.RO, roofCols: ROOF_COL.RO, roofProfileAudit: {},
        streetFacing: () => ring.map(() => true), addDetail() {}, clipBuildingDetails() {}, addFacadeSign() {},
        prefetchedRoof: () => null, lazyRoofMesh: () => () => roofMesh(ring, [], b.roofProfile, triangulate) });
    assert.ok(shops.bays.some(bay => bay.slot === 6), 'food display');
    assert.ok(solid.vc && roof.vc);
    assert.ok(solid.t.slice(0, solid.vc).every(tile => tile % 8 === TILE.shop));
    for (let v = 0; v < roof.vc; v++) assert.ok(Math.abs(roof.p[v*3+1] - b.h) < 1e-5);
    assert.equal(collision[0].poly, ring);
    assert.equal(collision[0].y1, b.h);
    assert.ok(Math.abs(collision[0].roofHeightAt(x, z) - b.h) < 1e-6);
});

test('Pipera kiosk review defers to source dimensions and roof shape', () => {
    const roofProfile = { shape: 'hipped', heightSource: 'OSM height', totalM: 6, eavesM: 5, riseM: 1,
        originalOSM: { height: '6', 'building:levels': '2', 'roof:shape': 'hipped' } };
    const b = { sourceId, h: 6, levels: 2, roofProfile, heightSourceCode: 0 };
    assert.deepEqual(applyBuildingReview({ key, bRecs: [b] }).osmKept, [sourceId]);
    assert.equal(b.h, 6);
    assert.equal(b.levels, 2);
    assert.equal(b.roofProfile, roofProfile);
});
