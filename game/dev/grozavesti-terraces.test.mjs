import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { MeshBuilder, rgb } from '../src/geobuild.js';
import { signedArea } from '../src/world-shared.js';
import { applyBuildingReview } from '../src/building-review.js';
import { WALL_TONES } from '../src/building-wall-tones.js';
import { validRoofProfile } from '../src/building-roofs.js';
import { emitGrozavestiTerraces } from '../src/grozavesti-terraces.js';

const key='bucharest-grozavesti', data=readDistrictData(new URL('../data/bucharest-grozavesti.bin.gz',import.meta.url));
const read=file=>JSON.parse(readFileSync(new URL('../research/'+file,import.meta.url),'utf8'));
const survey=read('wall-survey-grozavesti-nursery.json');
const heights={w1552985772:8,w678756208:6.94,w678756219:4.48,w1453379644:4.68,w678815523:6.67};
function record(sourceId,tags={}) {
    const i=data.buildingIds.indexOf(sourceId), p=data.buildings[i], roofProfile=data.buildingRoofProfiles[i];
    const b={sourceId,i,ring:data.buildingFootprints[i],holes:data.buildingHoleFootprints[i]||[],
        style:data.styles[p[0]],flags:p[5],levels:p[6],h:data.buildingDimensions[i]?.[0]??p[1]/10,
        minH:p[2]/10,roofProfile,roof:data.roofs[p[3]],heightSourceCode:data.buildingInfo[5*i+4]};
    applyBuildingReview({key,bRecs:[b],buildingSourceTags:{[sourceId]:{...data.buildingSourceTags[sourceId],...tags}}});
    return b;
}
function render(b) {
    const mb=new MeshBuilder(true),detail=new MeshBuilder(true);
    const roof=emitGrozavestiTerraces(b,mb,detail,rgb(WALL_TONES[b.sourceId]),.18);
    assert.equal(mb.ic>0,!!roof);
    for (const m of [mb,detail]) {
        assert.ok(m.i.subarray(0,m.ic).every(i=>i<m.vc));
        assert.ok(m.p.subarray(0,m.vc*3).every(Number.isFinite));
        for (let i=1;i<m.vc*3;i+=3) assert.ok(m.p[i]>=.179 && m.p[i]<=b.h+.001);
    }
    return roof;
}

test('Three dated street references and the completed nursery replace generic colours',()=>{
    assert.deepEqual(Object.keys(survey).sort(),['w1453379644','w1552985772','w678756208','w678756219']);
    for (const [id,o] of Object.entries(survey)) {
        assert.equal(WALL_TONES[id],o.colour);
        if (id==='w1552985772') assert.match(o.source,/^https:\/\/primarie6\.ro\/.*06-august-2026$/);
        else assert.match(o.note,/CC BY-SA 4\.0.*Mapillary contributor/);
    }
    // The projected bay at the junction belongs to Barierei 24. The more
    // distant red house cannot take a second observation from the same bay.
    assert.equal(read('wall-survey-mapillary-detail.json').w539570316,undefined);
    assert.ok(read('wall-survey-mapillary-west.json').w678815523.source.includes('882984988925165'));
});
test('Every terrace and ridge follows the actual OSM outline and the rendered collision height',()=>{
    for (const [id,h] of Object.entries(heights)) {
        const b=record(id);
        assert.equal(b.h,h);
        assert.equal(b.ring,data.buildingFootprints[b.i]);
        assert.ok(validRoofProfile(b.roofProfile,h));
        const roof=render(b);
        let area=0;
        for (const f of roof.faces) {
            const a=Math.abs(signedArea(f.map(([x,y,z])=>[x,z])));
            assert.ok(a>0);
            area+=a;
            const [x,y,z]=[0,1,2].map(i=>f.reduce((s,v)=>s+v[i],0)/3);
            assert.ok(Math.abs(roof.heightAt(x,z)-y)<1e-5,id);
        }
        assert.ok(Math.abs(area-Math.abs(signedArea(b.ring)))<.0001,id);
        assert.ok(Math.abs(Math.max(...roof.faces.flat().map(p=>p[1]))-h)<.0001,id);
        assert.equal(roof.heightAt(8000,-3000,1),null);
    }
    const nursery=record('w1552985772'),roof=render(nursery);
    assert.deepEqual([nursery.roofProfile.heightSource,nursery.levels],['OSM height',2]);
    assert.ok(Math.abs(roof.heightAt(-859,790)-4.36)<.0001);
    assert.ok(Math.abs(roof.heightAt(-851,790)-8)<.0001);
    assert.ok(Math.abs(render(record('w678756208')).heightAt(-117,-21)-3.08)<.0001);
});
test('Superseding survey dimensions, altered corners and openings leave the generic builder in control',()=>{
    for (const id of Object.keys(heights)) {
        const b=record(id),ring=b.ring.map(p=>[...p]);
        ring[1][1]+=.14;
        for(const delta of [{ring},{skip:true},{sourceColour:'#bea092'},{holes:[ring]},{assembly:true},
            {sourceSurface:{}},{overlapCut:true},{levels:b.levels+1},{minH:.3},{passages:[{}]},
            {roofProfile:{...b.roofProfile,originalOSM:{'roof:height':'1'}}}])
            assert.equal(render({...b,...delta}),null);
        if(id!=='w1552985772') assert.equal(render(record(id,{height:'8.5'})),null);
    }
});
