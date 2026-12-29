import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyBuildingReview } from '../src/building-review.js';
import { roofMesh, roofSignature, validRoofProfile } from '../src/building-roofs.js';
import { applySeatacMemorial } from '../src/seatac-memorial.js';
import { centroid, signedArea } from '../src/world-shared.js';
import { MeshBuilder } from '../src/geobuild.js';
import { triangulate } from '../src/triangulate.js';
import { buildExtrusion } from '../src/world-extrusion.js';
import { collideBuildings } from '../src/world-collide.js';
import { pointInPolygon, distPointSeg } from '../src/util.js';

const key = 'seattle-seatac', ids = ['w647569260','w647566531','w647569907'];
const data = readDistrictData(new URL('../data/seattle-seatac.bin.gz',import.meta.url));
function source(sourceId) {
    const i = data.buildingIds.indexOf(sourceId), p = data.buildings[i];
    const ring = structuredClone(data.buildingFootprints[i]);
    const x = ring.map(v=>v[0]), z = ring.map(v=>v[1]);
    return { i, sourceId, ring, c:centroid(ring), x0:Math.min(...x), x1:Math.max(...x), z0:Math.min(...z), z1:Math.max(...z),
        area:Math.abs(signedArea(ring)), style:data.styles[p[0]], flags:p[5], levels:p[6], heightSourceCode:data.buildingInfo[5*i+4],
        h:data.buildingDimensions?.[i]?.[0] ?? p[1]/10, minH:data.buildingDimensions?.[i]?.[1] ?? p[2]/10,
        holes:data.buildingHoleFootprints?.[i] || [], roofProfile:structuredClone(data.buildingRoofProfiles[i]) };
}

test('Washington Memorial Park uses separate flat stone blocks and preserves both alleys and the north recess', () => {
    const bRecs = ids.map(source), buildingSourceTags = data.buildingSourceTags;
    applyBuildingReview({key,bRecs,buildingSourceTags});
    const before = bRecs.map(roofSignature);
    applySeatacMemorial(key,bRecs,buildingSourceTags);
    assert.deepEqual(bRecs.map(b=>b.h),[4.3,5,5]);
    for (const [i,b] of bRecs.entries()) {
        assert.deepEqual(b.ring,data.buildingFootprints[b.i]);
        assert.equal(b.mausoleum,b.ring);
        assert.notEqual(roofSignature(b),before[i]);
        assert.ok(validRoofProfile(b.roofProfile,b.h));
        assert.equal(b.roofProfile.heightSource,'LiDAR estimate');
        assert.equal(b.roofProfile.shape,'flat');
        assert.equal(b.roofProfile.eavesM,b.h);
    }
    const collision = [], cells = bRecs.map(()=>({solid:new MeshBuilder(true),roof:new MeshBuilder()}));
    const { wallTris } = buildExtrusion({ data, bRecs, wallTris:0, collision, city:{id:'seattle'}, distId:'seatac',
        carParkOutlines:[], palette:{house:['#ffffff']}, str:j=>data.strings[j] || '',
        cellOf:(x,z)=>cells[bRecs.findIndex(b=>b.c[0]===x && b.c[1]===z)],
        prefetchedRoof:()=>null, lazyRoofMesh:b=>()=>roofMesh(b.ring,b.holes,b.roofProfile,triangulate) });
    assert.equal(collision.length,3);
    assert.equal(wallTris,cells.reduce((n,c)=>n+c.solid.ic/3,0));
    for (const [i,{solid,roof}] of cells.entries()) {
        const b = bRecs[i], ring = b.ring;
        assert.equal(collision[i].sourceId,ids[i]);
        assert.equal(collision[i].poly,ring);
        assert.equal(collision[i].h,b.h);
        assert.ok(roof.ic && solid.ic && solid.t.subarray(0,solid.vc).every(t=>t===-1));
        for (let j=0;j<roof.vc;j++) assert.ok(Math.abs(roof.p[3*j+1]-b.h)<.001);
        for (let j=0;j<solid.vc;j++) {
            const [x,y,z] = solid.p.subarray(3*j,3*j+3);
            assert.ok(y>=0 && y<=b.h+.001);
            assert.ok(pointInPolygon(x,z,ring) || ring.some((p,k)=>distPointSeg(x,z,...p,...ring[(k+1)%ring.length]).d<.001));
        }
    }
    for (const z of [-698,-674,-655]) assert.ok(collideBuildings(collision,-836,z,.24,.2,1.8));
    for (const z of [-693.5,-683.8,-659.8]) {
        assert.equal(collideBuildings(collision,-836,z,.24,.2,1.8),null);
        assert.ok(collision.every(c=>c.roofHeightAt(-836,z,.24)==null));
    }
});

test('The mausoleum fit gives priority to new surveys, OSM tags, changed plans and other districts', () => {
    for (const id of ids) {
        const base = source(id);
        for (const change of [{sourceId:'w1'},{style:'church'},{flags:1},{holes:[base.ring]},{skip:true},{minH:1},
            {levels:1},{h:8},{heightSourceCode:1},{reviewedHeight:true},{assembly:{}},{canopy:{}},{passages:[{}]},
            {ring:base.ring.toReversed()},{roofProfile:{...base.roofProfile,raw:{height:'7'}}}]) {
            const b = {...base,...change};
            applySeatacMemorial(key,[b]);
            assert.equal(b.mausoleum,undefined);
        }
        applySeatacMemorial('seattle-bellevue',[base]);
        for (const tags of [{building:'house'},{'roof:shape':'hipped'},{'building:levels':'1'}]) {
            applySeatacMemorial(key,[base],{[id]:tags});
            assert.equal(base.mausoleum,undefined);
        }
        base.ring[0][0] += .1;
        applySeatacMemorial(key,[base]);
        assert.equal(base.mausoleum,undefined);
    }
});
