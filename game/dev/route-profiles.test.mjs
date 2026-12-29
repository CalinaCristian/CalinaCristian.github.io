import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import * as street from '../src/building-review-street.js';
import { applyBuildingReview } from '../src/building-review.js';
import { roofMesh, validRoofProfile } from '../src/building-roofs.js';
import { triangulate } from '../src/triangulate.js';
import { keepPatriaCourtyard, PATRIA, PATRIA_PARTS } from '../src/patria-parts.js';
import { spotHeightData, spotWallData } from '../src/spots/wall-review.js';
import { sourceBuildingPlan, sourceRecord } from '../src/spots/source-buildings.js';
import { footprintCells } from '../src/building-parts.js';

const references = readFileSync(new URL('../research/route-profiles.md',import.meta.url),'utf8');
function packed(d, sourceId) {
    const i = d.buildingIds.indexOf(sourceId);
    assert.ok(i>=0,sourceId);
    const row = d.buildings[i], p = d.buildingRoofProfiles[i];
    return { sourceId, i, levels: row[6], flags: row[5], minH:row[2]/10,
        roofProfile:p, h:p.totalM, heightSourceCode:d.buildingInfo[i*5+4],
        ring:d.buildingFootprints[i], holes:d.buildingHoleFootprints[i] || [] };
}

for (const [district,profiles] of Object.entries(street)) {
    test(district+' street review has evidence, respects mapped heights and builds valid roofs',()=>{
        const key = 'bucharest-'+district;
        const d = readDistrictData(new URL('../data/'+key+'.bin.gz',import.meta.url));
        const bRecs = Object.keys(profiles).map(id=>packed(d,id));
        applyBuildingReview({key,bRecs});
        for (const b of bRecs) {
            const id = b.sourceId, r = profiles[id];
            assert.ok(references.includes('['+id+']'),id);
            assert.deepEqual([b.h,b.levels],[r.h,r.levels],id);
            assert.ok(validRoofProfile(b.roofProfile,b.h),id);
            const mesh = roofMesh(b.ring,b.holes,b.roofProfile,triangulate);
            const top = Math.max(...mesh.faces.flat().map(v=>v[1]));
            assert.ok(Math.abs(top-r.h)<.001,id+' '+top);
            const tagged = {...packed(d,id),heightSourceCode:0,h:12.75,levels:4};
            applyBuildingReview({key,bRecs:[tagged]});
            assert.deepEqual([tagged.h,tagged.levels],[12.75,4],id);
        }
    });
}

test('Patria courtyard is preserved only for the complete unmeasured partition',()=>{
    const key='bucharest-unirii';
    const d=readDistrictData(new URL('../data/'+key+'.bin.gz',import.meta.url));
    const rows = [PATRIA,...PATRIA_PARTS].map(id=>packed(d,id));
    applyBuildingReview({key,bRecs:rows});
    assert.equal(rows[0].holes.length,1);
    assert.equal(rows[0].h,8);
    for(const change of [a=>a.pop(),a=>a[5].levels=1,a=>a[3].flags=1,
        a=>a[2].heightSourceCode=0,a=>a[0].holes=[],a=>a[4].ring[0][0]+=.5,
        a=>a[2].roofProfile.raw={'roof:shape':'gabled'}]){
        const copy=structuredClone(rows);
        change(copy);
        keepPatriaCourtyard(copy,d.buildingSourceTags);
        assert.ok(copy.every(b=>!b.skip));
    }
    keepPatriaCourtyard(rows,d.buildingSourceTags);
    assert.ok(!rows[0].skip);
    assert.ok(rows.slice(1).every(b=>b.skip && b.enclosedBy===rows[0].i));
});

test('both rear annexes keep their full footprints outside Patria in the district and Old Town',()=>{
    const ids = ['w1448686786','w1448686787'];
    const neighbours = [PATRIA,...PATRIA_PARTS,'w1448686790',...ids];
    const d = readDistrictData(new URL('../data/bucharest-unirii.bin.gz',import.meta.url));
    const drive = neighbours.map(id=>packed(d,id));
    applyBuildingReview({key:'bucharest-unirii',bRecs:drive});
    keepPatriaCourtyard(drive,d.buildingSourceTags);
    const data = JSON.parse(readFileSync(new URL('../data/spots/buc-old-town.json',import.meta.url)));
    const buildings = data.buildings.filter(b=>neighbours.includes(b.id));
    const visit = spotWallData(spotHeightData({id:data.id,buildings}));
    const plan = sourceBuildingPlan(visit.buildings.map((b,i)=>sourceRecord(b,i,{heightAt:()=>0})));
    const coversRing = (ring,faces,inn)=>{
        assert.ok(footprintCells(ring,[inn]).every(c=>!c.covered.length));
        const projected = faces.map(face=>face.map(([x,,z])=>[x,z]));
        assert.ok(footprintCells(ring,projected).every(c=>c.covered.length===1));
    };
    for (const id of ids) {
        const b = drive.find(row=>row.sourceId===id);
        const orig = buildings.find(v=>v.id===id);
        const v = plan.volumes.find(vol=>vol.source.id===id);
        assert.ok(!b.skip && !v.residual);
        assert.equal(v.ring,orig.poly);
        assert.equal(v.source.rc,b.roofColour);
        assert.equal(v.source.reviewedFloors,1);
        assert.equal(v.roofTop,b.h);
        assert.equal(v.owner.profile.shape,b.roofProfile.shape);
        assert.ok(Math.abs(v.h-b.roofProfile.eavesM)<.001);
        coversRing(b.ring,roofMesh(b.ring,b.holes,b.roofProfile,triangulate).faces,drive[0].ring);
        coversRing(v.ring,v.visibleRoof.faces,buildings.find(v=>v.id===PATRIA).poly);
        for(const tag of [{lv:2},{h:6},{part:true},{minH:1}]) {
            const changed = {id:data.id,buildings:[{...orig,...tag}]};
            assert.equal(spotHeightData(changed),changed);
        }
    }
});

test('a new measured part invalidates the corresponding Old Town parent estimate',()=>{
    const data = JSON.parse(readFileSync(new URL('../data/spots/buc-old-town.json',import.meta.url)));
    for (const [id,part,h] of [[PATRIA,PATRIA_PARTS[0],8],['w658582909','w658582910',28]]) {
        const find = d=>d.buildings.find(b=>b.id===id);
        assert.equal(find(spotHeightData(data)).estimatedHeight,h);
        assert.equal(find(data).estimatedHeight,undefined);
        const change = {...data,buildings:data.buildings.map(b=>b.id===part?{...b,lv:4}:b)};
        assert.equal(find(spotHeightData(change)).estimatedHeight,undefined);
    }
});
