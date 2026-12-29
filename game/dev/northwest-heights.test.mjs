import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { createArchetypes } from '../src/archetypes.js';
import { applyBuildingReview } from '../src/building-review.js';
import { validRoofProfile } from '../src/building-roofs.js';
import { projector } from '../src/cities.js';
import { pointInPolygon } from '../src/util.js';
import { signedArea } from '../src/world-shared.js';
import { MeshBuilder } from '../src/geobuild.js';
import { emitHallVents, emitPiperaWall } from '../src/pipera-yard.js';

const key = 'bucharest-pipera';
const pipera = readDistrictData(new URL('../data/bucharest-pipera.bin.gz', import.meta.url));
const cases = [
    ['w62183415', 11.6, 28, 8, 'glass'],
    ['w302720874', 36, 6, 1, 'plain'],
    ['w231123140', 23.2, 5, 1, 'plain'],
    ['w38282995', 36, 8, 1, 'plain'],
    ['w318991477', 36, 15, 2, 'plain'],
    ['w318991472', 36, 10.5, 1, 'plain'],
    ['w318991476', 11.6, 9, 1, 'plain'],
    ['w45726664', 36, 9.5, 2, 'bloc'],
    ['w250732388', 36, 19, 0, 'plain'],
    ['w38282748', 36, 10, 2, 'glass'],
    ['w41377003', 36, 12.5, 3, 'plain'],
    ['w823098859', 36, 8.5, 2, 'plain'],
    ['w823098863', 36, 8.5, 2, 'plain'],
    ['w231123137', 28, 9, 2, 'plain', 'research estimate', 'municipal plan floor count estimate'],
    ['w231123133', 36, 8, 2, 'plain', 'style estimate', 'municipal plan floor count estimate'],
    ['w231123139', 14.5, 11.5, 3, 'plain'],
    ['w1334249234', 11.6, 79.2, 22, 'glass', 'style estimate', 'adjoining roof estimate'],
];

function building(sourceId, data = pipera) {
    const str = i => data.strings[i] || '';
    const i = data.buildingIds.indexOf(sourceId);
    assert.ok(i >= 0, sourceId);
    const row = data.buildings[i], ring = data.buildingFootprints[i];
    const c = ring.reduce(([x, z], p) => [x + p[0] / ring.length, z + p[1] / ring.length], [0, 0]);
    return { sourceId, i, ring, c, holes: [], area: Math.abs(signedArea(ring)),
        name: data.buildingOwnTags?.[sourceId]?.name || str(row[4]), flags: row[5], levels: row[6],
        h: data.buildingDimensions[i]?.[0] ?? row[1] / 10, minH: data.buildingDimensions[i]?.[1] ?? row[2] / 10,
        style: data.styles[row[0]], type: str(data.buildingInfo[i * 5]), heightSourceCode: data.buildingInfo[i * 5 + 4],
        roof: data.roofs[row[3]], roofProfile: data.buildingRoofProfiles[i] };
}

test('Grozăvești counts the occupied floors above the lower ground floor at Vasile Milea 2P', () => {
    const pack = readDistrictData(new URL('../data/bucharest-grozavesti.bin.gz', import.meta.url));
    const b = building('w413703560', pack);
    assert.equal(b.name, 'Enel');
    assert.equal(b.h, 11.6);
    const district = 'bucharest-grozavesti';
    const untouched = structuredClone(b);
    applyBuildingReview({ key, bRecs: [b] });
    assert.deepEqual(b, untouched);
    applyBuildingReview({ key: district, bRecs: [b] });
    assert.deepEqual([b.h, b.levels, b.style, b.name], [21, 6, 'glass', 'Enel']);
    assert.equal(b.roofProfile.heightSource, 'street-level review estimate');
    assert.equal(b.roofProfile.eavesM, 21);
    assert.ok(validRoofProfile(b.roofProfile, b.h));
    const future = { ...untouched, h: 24, levels: 7, heightSourceCode: 0,
        roofProfile: { ...untouched.roofProfile, heightSource: 'OSM height', eavesM: 24, totalM: 24 } };
    assert.deepEqual(applyBuildingReview({ key: district, bRecs: [future] }).osmKept, [b.sourceId]);
    assert.deepEqual([future.h, future.levels, future.roofProfile.eavesM], [24, 7, 24]);
});

test('Pipera distinguishes the eight-floor office from the metro entrance, school and industrial buildings', () => {
    const bRecs = cases.map(([id, packed, , , , source = 'style estimate']) => {
        const b = building(id);
        assert.equal(b.h, packed);
        assert.equal(b.roofProfile.heightSource, source);
        return b;
    });
    const [office, metro] = bRecs;
    assert.equal(office.name, 'Aurel Vlaicu Office Building');
    assert.ok(pipera.pois.some(p => p[6] === metro.i && pipera.strings[p[3]] === 'Aurel Vlaicu' && pipera.strings[p[5]] === 'subway_entrance'));
    const before = structuredClone(bRecs);
    const audit = applyBuildingReview({ key, bRecs });
    const arch = createArchetypes({ city: { id: 'bucharest' }, distId: 'pipera', data: pipera,
        proj: projector(pipera.proj), bGrid: { each() {} }, signedArea, nearestEdge: () => null,
        buildingAt: (x, z) => bRecs.find(b => pointInPolygon(x, z, b.ring)) });
    arch.match(bRecs);
    assert.equal(office.arch, 'cw');
    cases.forEach(([id, , h, levels, style, , basis = 'street-level review estimate'], i) => {
        const b = bRecs[i];
        assert.ok(audit.applied.includes(id));
        assert.deepEqual([b.h, b.levels, b.style], [h, levels, style], id);
        assert.equal(b.roofProfile.heightSource, basis);
        assert.equal(b.roofProfile.eavesM, h);
        assert.ok(validRoofProfile(b.roofProfile, h));
        assert.deepEqual(b.ring, before[i].ring);
        assert.equal(b.name, before[i].name);
        // The copy shop is a mapped occupant of ComputerLand. No such
        // storefront belongs on the Intrarom production hall next door.
        const copyShop = pipera.pois.some(p => p[6] === b.i && pipera.strings[p[5]] === 'copyshop');
        assert.equal(b.flags, before[i].flags | Number(copyShop), id);
    });
});

test('industrial cladding partitions each packed wall from plinth to roof, including both ends', () => {
    const testIds = ['w38282995', 'w318991477', 'w318991472', 'w250732388', 'w45726664', 'w41377003', 'w823098859', 'w823098863',
        'w231123133','w231123139','w1334249234','w1334249235','w1334249236','w1334249237','w105581534'];
    for (const id of testIds) {
        const artifex=id==='w105581534';
        const b = artifex ? building(id,readDistrictData(new URL('../data/bucharest-grozavesti.bin.gz', import.meta.url))) : building(id);
        applyBuildingReview({key:artifex?'bucharest-grozavesti':key, bRecs:[b]});
        if(artifex) assert.deepEqual([b.h,b.levels],[5.5,1]);
        if(id.startsWith('w133424923')) assert.deepEqual([b.h,b.levels],[79.2,22]);
        const detail = new MeshBuilder(), sign = Math.sign(signedArea(b.ring));
        const y0 = .18, h = b.h;
        for (const [i,[ax,az]] of b.ring.entries()) {
            const [bx,bz] = b.ring[(i+1)%b.ring.length];
            const L = Math.hypot(bx-ax,bz-az), ux = (bx-ax)/L, uz = (bz-az)/L;
            const edge = { ax, az, bx, bz, L, nx:sign*uz, nz:-sign*ux, y0, h };
            const wall = new MeshBuilder();
            assert.ok(emitPiperaWall(wall, detail, id, edge, [220,220,220]), id);
            const bands = [];
            for (let n=0;n<wall.vc*3;n+=12) {
                const s = p => ux*(wall.p[p]-ax)+uz*(wall.p[p+2]-az);
                bands.push([s(n),s(n+3),wall.p[n+1],wall.p[n+7]]);
            }
            for (let j=0;j<100;j++) {
                const x = L*(j+.431)/100;
                const stack = bands.filter(([a,z]) => a<=x && z>x).sort((a,z) => a[2]-z[2]);
                let top = y0;
                for (const [,,lo,hi] of stack) {
                    assert.ok(hi>lo && Math.abs(lo-top)<.0001, id);
                    top = hi;
                }
                assert.ok(Math.abs(h-top)<.0001, id);
            }
        }
        const budget = id.startsWith('w133424923') ? 2400 : 1800;
        assert.ok(detail.ic > 0 && detail.ic/3 < budget, id);
    }
});

test('roof vents are supported by the hall footprint and match the roof height query', () => {
    const b = building('w38282995');
    applyBuildingReview({key,bRecs:[b]});
    const collider = {roofHeightAt: (x,z) => pointInPolygon(x,z,b.ring) ? b.h : null};
    const roof = new MeshBuilder();
    emitHallVents(roof,b,collider);
    assert.equal(roof.ic/3, 21*12);
    for (let i=0; i<roof.vc*3; i+=3) {
        const height = collider.roofHeightAt(roof.p[i],roof.p[i+2],.001);
        assert.ok(height >= roof.p[i+1]-.001 && height <= collider.y1);
    }
    assert.equal(collider.roofHeightAt(...b.c), b.h);
    assert.equal(collider.roofHeightAt(0,0), null);
});

test('Pipera reviews leave the next footprint, other districts and OSM dimensions alone', () => {
    const neighbour = building('w231123135'), before = structuredClone(neighbour);
    const bRecs = cases.map(([id]) => building(id));
    const untouched = structuredClone(bRecs);
    applyBuildingReview({ key: 'bucharest-grozavesti', bRecs });
    assert.deepEqual(bRecs, untouched);
    for (const b of bRecs) {
        const profile = { ...b.roofProfile, totalM: 9, eavesM: 9, heightSource: 'OSM height', raw: { height: '9' } };
        Object.assign(b, { heightSourceCode: 0, h: 9, levels: 2, roofProfile: profile });
        assert.deepEqual(applyBuildingReview({ key, bRecs: [b, neighbour] }).osmKept, [b.sourceId]);
        assert.deepEqual([b.h, b.levels], [9, 2]);
        assert.equal(b.roofProfile, profile);
        assert.deepEqual(neighbour, before);
    }
});
