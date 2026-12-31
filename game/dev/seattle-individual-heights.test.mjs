import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyBuildingReview } from '../src/building-review.js';
import { roofMesh, validRoofProfile } from '../src/building-roofs.js';
import { MeshBuilder, rgb } from '../src/geobuild.js';
import { emitBellevueLowRise } from '../src/bellevue-low-rise.js';
import { WALL_TONES } from '../src/building-wall-tones.js';
import { triangulate } from '../src/triangulate.js';
import { pointInPolygon } from '../src/util.js';
import { buildExtrusion } from '../src/world-extrusion.js';
import { centroid, PALETTES, ROOF_COL, signedArea } from '../src/world-shared.js';

const packs = {}, plant = 'w1064205117';
function building(key, sourceId) {
    const d = packs[key] ??= readDistrictData(new URL('../data/' + key + '.bin.gz', import.meta.url));
    const i = d.buildingIds.indexOf(sourceId);
    assert.ok(i >= 0);
    const row = d.buildings[i], ring = d.buildingFootprints[i], xs = ring.map(p => p[0]), zs = ring.map(p => p[1]);
    return { i, sourceId, ring, holes: d.buildingHoleFootprints?.[i] || [], c: centroid(ring), area: Math.abs(signedArea(ring)),
        x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs),
        style: d.styles[row[0]], h: d.buildingDimensions[i]?.[0] ?? row[1] / 10, minH: d.buildingDimensions[i]?.[1] ?? row[2] / 10,
        roof: d.roofs[row[3]], roofColour: d.strings[row[8]] || '', flags: row[5], levels: row[6],
        roofProfile: d.buildingRoofProfiles[i], heightSourceCode: d.buildingInfo[i*5+4] };
}

test('Bellevue strip windows and main entrance recesses follow all three surveyed shells',()=>{
    const key='seattle-bellevue';
    for(const id of ['w31538831','w379158181','w44613442']){
        const b=building(key,id), colour=rgb(WALL_TONES[id]);
        applyBuildingReview({key,bRecs:[b]});
        const wall=new MeshBuilder(true), detail=new MeshBuilder();
        for(const change of [{sourceId:'w123'},{minH:1},{sourceColour:'#605262'},{flags:b.flags|1},
            {overlapCut:true},{passages:[{}]},{ring:b.ring.toReversed()},{h:7},{levels:4},
            {roofProfile:{...b.roofProfile,heightSource:'OSM height'}}])
            assert.equal(emitBellevueLowRise({...b,...change},wall,detail,colour),0);
        assert.equal(wall.ic+detail.ic,0);
        const count=emitBellevueLowRise(b,wall,detail,colour);
        assert.ok(count>0 && detail.ic>0);
        assert.equal(count,wall.ic/3);
        assert.ok(count+detail.ic/3<2000);
        for(const mesh of [wall,detail]){
            assert.ok(mesh.p.subarray(0,mesh.vc*3).every(Number.isFinite));
            for(let j=0;j<mesh.vc;j++){
                const y=mesh.p[j*3+1];
                assert.ok(y>=.179 && y<=b.h+.001,id);
            }
        }
        for(const [x,z] of b.ring){
            const line=[];
            for(let j=0;j<wall.vc;j++){
                if(Math.hypot(wall.p[3*j]-x,wall.p[3*j+2]-z)<.002)line.push(wall.p[3*j+1]);
            }
            assert.ok(Math.abs(Math.min(...line)-.18)<.001 && Math.abs(Math.max(...line)-b.h)<.001,id);
        }
    }
});

for (const [key, expected] of [
    ['seattle-bellevue', [['w33723993', 9.3, 2], ['w102496898', 5.5, 1],
        ['w360245353', 9.1, 2], ['w192829109', 31.5, 7, 'p25'],
        ['w31538831', 5.7, 2], ['w379158181', 11.1, 3], ['w44613442', 8.9, 2]]],
    ['seattle-seatac', [['w479818871', 7.2, 2], [plant, 18.3, 1]]]
]) test(key + ' individual estimates agree with the survey and yield to mapped dimensions', () => {
    const csv = readFileSync(new URL('../research/evidence/' + key + '/building-heights.csv', import.meta.url), 'utf8');
    const [header, ...rows] = csv.trim().split(/\r?\n/);
    for (const [id, h, levels, roofSample = 'p50'] of expected) {
        const b = building(key, id), data = packs[key];
        const row = rows[b.i].split(','), get = col => row[header.split(',').indexOf(col)];
        assert.equal(get('osm'), id);
        assert.equal(+get('packedM'), b.h);
        assert.ok(Math.abs(+get(roofSample) - h) < .15);
        if (id === 'w360245353' || id === 'w192829109') {
            assert.ok(b.flags & 32);
            assert.equal(b.h, 57.6);
        }
        if (id === plant) {
            assert.ok(Math.abs(+get('heightFt') * .3048 - h) < .05);
            assert.equal(+get('p90'), 23.6);
            assert.deepEqual(b.roofProfile.originalOSM, {});
        }
        applyBuildingReview({ key, bRecs: [b] });
        assert.equal(b.h, h);
        assert.equal(b.levels, levels);
        assert.equal(b.ring, data.buildingFootprints[b.i]);
        assert.equal(b.roofProfile.heightSource, 'LiDAR estimate');
        assert.ok(validRoofProfile(b.roofProfile, h));
        assert.equal(b.flags & 1, 0);
        const profile = { ...b.roofProfile, heightSource: 'OSM height', totalM: 12, eavesM: 12 };
        const mapped = { ...b, heightSourceCode: 0, roofProfile: profile, levels: 3, h: 12 };
        assert.deepEqual(applyBuildingReview({ key, bRecs: [mapped] }).osmKept, [id]);
        assert.equal(mapped.roofProfile, profile);
        assert.deepEqual([mapped.h, mapped.levels], [12, 3]);
    }
    if (key === 'seattle-bellevue') {
        const tower = building(key, 'w99451060');
        applyBuildingReview({ key, bRecs: [tower] });
        assert.deepEqual([tower.h, tower.levels], [61, 17]);
    }
});

test('15858 International Boulevard has an east–west barrel roof within the garage footprint', () => {
    const key = 'seattle-seatac', id = 'w647569384', b = building(key, id);
    const csv = readFileSync(new URL('../research/evidence/seattle-seatac/building-heights.csv', import.meta.url), 'utf8');
    const [header, ...rows] = csv.trim().split(/\r?\n/);
    const row = rows[b.i].split(','), get = col => row[header.split(',').indexOf(col)];
    assert.equal(get('osm'), id);
    assert.equal(b.roofProfile.shape, 'flat');
    const footprint = structuredClone(b.ring);
    applyBuildingReview({ key, bRecs: [b] });
    const p = b.roofProfile;
    assert.deepEqual(b.ring, footprint);
    assert.deepEqual([b.h, b.levels, p.shape, p.eavesM, p.heightSource], [7.8, 1, 'round', 6, 'LiDAR estimate']);
    assert.ok(validRoofProfile(p, b.h) && Math.abs(p.axis[1]) > .99);
    const { faces, walls } = roofMesh(b.ring, b.holes, p, triangulate);
    const ys = faces.flat().map(v => v[1]);
    assert.ok(walls.length && ys.every(Number.isFinite));
    assert.ok(Math.abs(Math.min(...ys) - +get('p10')) < .1);
    assert.ok(Math.abs(Math.max(...ys) - +get('p95')) < .1);
    for (const tags of [{ height: '12' }, { 'building:levels': '2' }, { 'roof:shape': 'gabled' }]) {
        const mapped = building(key, id), profile = mapped.roofProfile;
        const audit = applyBuildingReview({ key, bRecs: [mapped], buildingSourceTags: { [id]: tags } });
        assert.deepEqual(audit.osmKept, [id]);
        assert.equal(mapped.roofProfile, profile);
        assert.equal(mapped.h, 9);
    }
});

test('SEA A14 lower bay and glazed return keep their shared edge and separate flat roofs', () => {
    const key = 'seattle-seatac', id = 'w1167133008';
    const bay = building(key, id), upper = building(key, 'w1167133007');
    const old = bay.roofProfile;
    assert.equal(old.shape, 'gabled');
    const footprint = structuredClone(bay.ring);
    applyBuildingReview({ key, bRecs: [bay, upper] });
    assert.deepEqual(bay.ring, footprint);
    assert.deepEqual([bay.ring[0], bay.ring[3]], upper.ring.slice(3, 5));
    for (const [part, height] of [[bay, 4.7], [upper, 8.1]]) {
        assert.equal(part.h, height);
        assert.equal(part.roofProfile.shape, 'flat');
        assert.ok(validRoofProfile(part.roofProfile, height));
        const { faces } = roofMesh(part.ring, part.holes, part.roofProfile, triangulate);
        assert.ok(faces.length && faces.flat().every(p => p[1] === height));
    }
    assert.equal(bay.roofProfile.heightSource, 'LiDAR estimate');
    assert.equal(bay.roofProfile.shapeSource, 'LiDAR estimate');
    const mapped = { ...building(key, id), h: 7, heightSourceCode: 0, levels: 2,
        roofProfile: { ...old, totalM: 7, eavesM: 6.2, heightSource: 'OSM building:levels estimate' } };
    const taggedRoof = { ...building(key, id), roofProfile: { ...old, raw: { 'roof:shape': 'gabled' } } };
    assert.deepEqual(applyBuildingReview({ key, bRecs: [mapped] }).osmKept, [id]);
    assert.deepEqual([mapped.h, mapped.levels, mapped.roofProfile.shape], [7, 2, 'gabled']);
    applyBuildingReview({ key, bRecs: [taggedRoof] });
    assert.deepEqual([taggedRoof.h, taggedRoof.roofProfile.shape], [4.7, 'gabled']);
    assert.ok(validRoofProfile(taggedRoof.roofProfile, taggedRoof.h));
});

function extrudePlant(change = () => {}, id = plant) {
    const key = 'seattle-seatac', b = building(key, id);
    applyBuildingReview({ key, bRecs: [b] });
    const data = { ...packs[key], buildingIds: [...packs[key].buildingIds] };
    change(b, data);
    const cell = { roof: new MeshBuilder(), solid: new MeshBuilder(true), detail: new MeshBuilder(), fine: new MeshBuilder() };
    const collision = [], roofProfileAudit = { surfacesApplied: 0, surfacesRejected: [] };
    buildExtrusion({ bRecs: [b], city: { id: 'seattle' }, distId: 'seatac', data, str: i => data.strings[i] || '',
        collision, wallTris: 0, cellOf: () => cell, carParkOutlines: [], palette: PALETTES.US, roofCols: ROOF_COL.US,
        roofProfileAudit, streetFacing: () => b.ring.map(() => true), buildingAt: () => null, addDetail() {},
        addNearDetail() {}, clipBuildingDetails() {}, addFacadeSign() {}, prefetchedRoof: () => null,
        lazyRoofMesh: () => () => roofMesh(b.ring, [], b.roofProfile, triangulate) });
    assert.equal(collision.length, 1);
    assert.equal(collision[0].poly, b.ring);
    return { roof: cell.roof, detail: cell.detail, collider: collision[0], doors: roofProfileAudit.fineDetail?.doors };
}

test('the three SeaTac plinths keep their low roofs without procedural street doors', () => {
    for (const id of ['w1166302497', 'w1166302498', 'w1166302499']) {
        const { doors, collider } = extrudePlant(undefined, id);
        assert.equal(doors, 0);
        assert.equal(collider.h, 3.2);
        assert.equal(collider.sourceId, id);
    }
    const ordinary = extrudePlant((b, d) => { d.buildingIds[b.i] = b.sourceId = 'w123456'; }, 'w1166302497');
    assert.equal(ordinary.doors, 1);
});

test('the observed roof tone is specific to the east plinth and yields to an explicit colour', () => {
    const roofColour = change => [...extrudePlant(change, 'w1166302497').roof.c.slice(0, 3)];
    assert.deepEqual(roofColour(), rgb('#dfdad3'));
    assert.deepEqual(roofColour(b => { b.sourceRoofColour = b.roofColour; }), rgb('#97928b'));
    assert.deepEqual(roofColour(b => { b.roofColour = '#214463'; }), rgb('#214463'));
    assert.notDeepEqual(roofColour((b, d) => { d.buildingIds[b.i] = b.sourceId = 'w123456'; }), rgb('#dfdad3'));
});

test('the solid east cooling face has two vents under its overhang and the next tower has an intake', () => {
    const { detail } = extrudePlant();
    const points = Array.from({ length: detail.vc }, (_, i) => detail.p.slice(i*3, i*3+3));
    const at = y => points.filter(p => Math.abs(p[1]-y)<.001);
    for (const z of [952.83, 957.29]) {
        assert.ok(at(2.13).some(p => p[0]>-927 && Math.abs(p[2]-z)<.58));
    }
    const leadingX = Math.max(...at(13.15).map(p => p[0]));
    assert.ok(Math.abs(leadingX + 924.7)<.12);
    const intake = at(10.96);
    assert.ok(intake.length && intake.every(p => p[0]<-937 && p[0]>-939 && Math.abs(p[2]-965.2)<4.56));
    assert.ok(at(4.58).some(p => p[0]>-937 && p[2]>964 && p[2]<965));
});

test('all five wells have hubs and only the three photographed spans cross over them', () => {
    const { roof } = extrudePlant();
    const points = Array.from({ length: roof.vc }, (_, i) => roof.p.slice(i*3, i*3+3));
    for (const [x, z, axis] of [[-966.8, 962.3], [-955.7, 962.4], [-944.1, 965.2, 'z'],
        [-944.1, 954.25, 'z'], [-933, 954.25, 'x']]) {
        const within = points.filter(([px, y, pz]) => Math.hypot(px-x,pz-z)<4.7 && y>=21.7 && y<=21.91);
        assert.ok(within.some(([px,y,pz]) => Math.hypot(px-x,pz-z)<.01 && y>21.8));
        const ends = within.filter(([px,y,pz]) => y>21.89 && Math.hypot(px-x,pz-z)>4.5);
        if (!axis) assert.equal(ends.length, 0);
        else assert.ok(ends.length && ends.every(([px,,pz]) => Math.abs(axis==='x' ? pz-z : px-x)<.16));
    }
});

test('roadside openings stay above the two low bases and below the overhanging concrete', () => {
    const { detail } = extrudePlant();
    const points = [];
    for(let i=0;i<detail.vc;i++) {
        const [x,y,z] = detail.p.slice(i*3,i*3+3);
        assert.ok([x,y,z].every(Number.isFinite));
        if (Math.abs(y-9.58)<.001) points.push([x,z]);
    }
    const west = points.filter(([x])=>x< -970);
    const south = points.filter(([,z])=>z>967 && z<970).filter(([x])=>x> -961);
    assert.ok(west.length && south.length);
    assert.equal(points.length,west.length+south.length);
    assert.ok(detail.ic/3 < 1300);
});

test('five SeaTac rims, tapered shoulders and recessed openings share the deck collider', () => {
    const { roof, collider } = extrudePlant();
    assert.equal(collider.y1, 23.6);
    const at = collider.roofHeightAt;
    for (const [x, z] of [[-966.8, 962.3], [-955.7, 962.4], [-944.1, 965.2], [-944.1, 954.25], [-933, 954.25]]) {
        assert.equal(at(x, z), 21.9);
        assert.equal(at(x + 4.7, z), 23.6);
        assert.ok(Math.abs(at(x + 5.075, z) - 20.3) < 1e-5);
        assert.ok(Math.abs(at(x, z + 5.5) - 18.3) < 1e-5);
        assert.equal(at(x + 4.4, z, .5), 23.6);
    }
    let lips = 0;
    for (let i = 0; i < roof.ic; i += 3) {
        const v = [...roof.i.slice(i, i+3)].map(j => roof.p.slice(3*j, 3*j+3));
        if (v.every(p => p[1] < 18.31)) continue;
        for (const [x, , z] of v) assert.ok(pointInPolygon(x, z, collider.poly));
        if (v.every(p => p[1] > 23.59)) {
            lips++;
            assert.ok(roof.n[3*roof.i[i]+1] > .99);
            const [x, y, z] = [0, 1, 2].map(k => v.reduce((s, p) => s + p[k] / 3, 0));
            assert.ok(Math.abs(at(x, z) - y) < 1e-5);
        }
    }
    assert.equal(lips, 5 * 16 * 2);
});

test('other IDs, new source heights or shapes and moved footprints keep their plain roofs', () => {
    for (const change of [
        (b, d) => { d.buildingIds[b.i] = b.sourceId = 'w123456'; },
        b => { b.roofProfile = { ...b.roofProfile, heightSource: 'OSM height' }; },
        b => { b.roofProfile = { ...b.roofProfile, originalOSM: { 'roof:shape': 'flat' } }; },
        b => { b.ring = b.ring.map(([x, z]) => [x + 20, z]); }
    ]) {
        const { collider, roof, detail } = extrudePlant(change);
        assert.equal(detail.vc,0);
        assert.equal(collider.y1, 18.3);
        assert.ok(roof.vc);
        for (let v = 0; v < roof.vc; v++) assert.ok(Math.abs(roof.p[3*v+1] - 18.3) < 1e-5);
    }
});
