import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyBuildingReview } from '../src/building-review.js';
import { applySeatacCanopies } from '../src/seatac-canopies.js';
import { roofSignature, validRoofProfile } from '../src/building-roofs.js';
import { signatureMatcher } from '../src/district-pack.js';
import { MeshBuilder } from '../src/geobuild.js';
import { buildExtrusion } from '../src/world-extrusion.js';
import { centroid } from '../src/world-shared.js';

const expected = {
    seatac: { w364221558:9.8, w364221559:5.6, w469766789:2.9, w647214513:5,
        w647566517:4.8, w433205179:5.1, w647566814:4.6, w647569414:5, w865527423:8.1 },
    bellevue: { w102742767:4.6, w1312371020:14.3 },
};
const packs = Object.fromEntries(Object.keys(expected).map(dist =>
    [dist,readDistrictData(new URL('../data/seattle-'+dist+'.bin.gz',import.meta.url))]));
function record(data, sourceId) {
    const i = data.buildingIds.indexOf(sourceId), row = data.buildings[i], ring = data.buildingFootprints[i];
    const [h,minH] = data.buildingDimensions[i];
    return { i, sourceId, h, minH, ring, c:centroid(ring), holes:data.buildingHoleFootprints?.[i] || [],
        flags:row[5], levels:row[6], heightSourceCode:data.buildingInfo[5*i+4],
        roofProfile:data.buildingRoofProfiles[i], canopy:data.buildingCanopies[i] };
}

for (const [distId, tops] of Object.entries(expected)) {
    const data = packs[distId], key = 'seattle-'+distId;
    test(distId+' open roofs retain OSM shapes and use matching support and collision heights', () => {
        const rows = Object.keys(tops).map(id=>record(data,id));
        const original = structuredClone(rows);
        applyBuildingReview({key,bRecs:rows,buildingSourceTags:data.buildingSourceTags});
        applySeatacCanopies(key,rows,data.buildingSourceTags);
        const bRecs = Array(data.buildings.length).fill({skip:true});
        for (const b of rows) bRecs[b.i] = b;
        const cells = new Map(), collision = [], propColl = [];
        const roofProfileAudit = {surfacesRejected:[]};
        const cellOf = (x,z) => {
            const k = x+','+z;
            if (!cells.has(k)) cells.set(k,{roof:new MeshBuilder(),solid:new MeshBuilder(true)});
            return cells.get(k);
        };
        buildExtrusion({ data, city:{id:'seattle'}, distId, bRecs, wallTris:0, collision, propColl, roofProfileAudit,
            roofSignatureMatch:source=>signatureMatcher(roofSignature(source)), signs:{get:()=>null},
            obbPoly:({x,z,hw,hd})=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>[x+u*hw,z+v*hd]),
            bGrid:{each(){}}, polyOnRibbon:()=>false, str:i=>data.strings[i] || '', cellOf });
        assert.equal(collision.length,rows.length);
        assert.equal(roofProfileAudit.canopies.native.length,rows.length);
        for (const [j,b] of rows.entries()) {
            const id = b.sourceId, top = tops[id], {roof,solid} = cellOf(...b.c);
            assert.deepEqual(record(data,id),original[j],'packed record changed for '+id);
            assert.equal(b.ring,data.buildingFootprints[b.i]);
            assert.equal(b.h,top,id);
            assert.ok(validRoofProfile(b.roofProfile,b.h,b.minH));
            assert.equal(b.roofProfile.heightSource,'LiDAR estimate');
            assert.equal(b.canopy.topM,b.h);
            assert.equal(b.canopy.clearanceM,b.minH);
            assert.equal(b.canopy.clearanceSource,'estimate');
            assert.equal(b.canopy.supportWidthM,original[j].canopy.supportWidthM);
            assert.ok(Math.abs(b.minH-(b.roofProfile.eavesM-.35)) < .001);
            if (['w647566814','w647569414'].includes(id)) assert.ok(b.minH > 13*.3048);
            const collider = collision.find(c=>c.sourceId===id);
            assert.ok(collider.canopy);
            assert.equal(collider.poly,b.ring);
            assert.equal(collider.h,top);
            assert.equal(collider.minH,b.minH);
            assert.ok(roof.ic && solid.ic);
            if (id === 'w865527423') {
                assert.deepEqual([b.roofProfile.shape,b.roofProfile.eavesM,b.minH],['skillion',5.9,5.55]);
                const west = [], east = [];
                for (let k=0; k<3*roof.vc; k+=3) {
                    (roof.p[k] < -1400 ? west : east).push(roof.p[k+1]);
                }
                assert.ok(west.length && west.every(y=>Math.abs(y-5.9)<.01));
                assert.ok(east.length && east.every(y=>Math.abs(y-top)<.01));
            } else for (let k=1; k<3*roof.vc; k+=3) assert.ok(Math.abs(roof.p[k]-top)<.001,id);
            const posts = propColl.filter(p=>p.sourceId===id && p.kind==='canopy-support');
            assert.ok(posts.length && posts.every(p=>p.h===b.minH));
        }
        if (distId==='seatac') {
            assert.ok(roofProfileAudit.surfacesRejected.includes('w364221559'));
            assert.ok(bRecs[data.buildingIds.indexOf('w364221558')].minH >
                bRecs[data.buildingIds.indexOf('w364221559')].h,'airport roofs separate vertically');
        }
    });
}

test('updated OSM dimensions and changed plans take precedence over the canopy review', () => {
    const data = packs.seatac, key = 'seattle-seatac';
    for (const id of ['w647566517','w647569414','w865527423']) {
        for (const alter of [
            b=>b.skip=true, b=>b.h+=1, b=>b.minH-=.2, b=>b.levels++, b=>b.holes=[b.ring],
            b=>b.ring[1][1]+=.3, b=>b.roofProfile.raw.height='5', b=>b.heightSourceCode=1,
            b=>b.roofProfile.originalOSM['building:levels']='1', b=>b.canopy.clearanceSource='OSM',
            b=>b.canopy=null, b=>b.sourceId='w2', b=>b.assembly=true,
        ]) {
            const b = structuredClone(record(data,id));
            alter(b);
            const original = structuredClone(b);
            applySeatacCanopies(key,[b],data.buildingSourceTags);
            assert.deepEqual(b,original);
        }
        for (const tag of ['building:levels','min_height','roof:height','building:part','height']) {
            const b = record(data,id);
            applySeatacCanopies(key,[b],{[id]:{[tag]:'1'}});
            assert.deepEqual(b,record(data,id));
        }
    }
    const terminal = record(data,'w1167138987');
    applySeatacCanopies(key,[terminal],data.buildingSourceTags);
    assert.deepEqual(terminal,record(data,'w1167138987'));
    for (const tags of [{height:'6'}, {'building:levels':'2'}, {'roof:shape':'gabled'}]) {
        const id = 'w865527424', b = record(data,id);
        const audit = applyBuildingReview({key,bRecs:[b],buildingSourceTags:{[id]:tags}});
        assert.deepEqual(audit.osmKept,[id]);
        assert.deepEqual(b,record(data,id));
    }
});
