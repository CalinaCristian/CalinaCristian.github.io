import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyBuildingReview } from '../src/building-review.js';
import { WALL_TONES } from '../src/building-wall-tones.js';
import { augustinaRoof } from '../src/grozavesti-augustina.js';
import { MeshBuilder, rgb } from '../src/geobuild.js';
import { signedArea } from '../src/world-shared.js';

const key = 'bucharest-grozavesti';
const data = readDistrictData(new URL('../data/bucharest-grozavesti.bin.gz',import.meta.url));
const hall='w539570118', street='w313782056', wall='w539570117', low='w387598294', long='w387598421';
function record(sourceId,tags={}) {
    const i=data.buildingIds.indexOf(sourceId), row=data.buildings[i], p=data.buildingRoofProfiles[i];
    const b={i,sourceId,roofProfile:p,h:p.totalM,minH:row[2]/10,flags:row[5],levels:row[6],
        heightSourceCode:data.buildingInfo[5*i+4],style:data.styles[row[0]],
        ring:data.buildingFootprints[i],holes:data.buildingHoleFootprints[i]||[],
        sourceSurface:sourceId===hall ? undefined : data.buildingUnions.surfaces.find(s=>s.i===i)?.surface};
    applyBuildingReview({key,bRecs:[b],buildingSourceTags:{[sourceId]:{...data.buildingSourceTags[sourceId],...tags}}});
    return b;
}

function draw(b) {
    const mb=new MeshBuilder(true), detail=new MeshBuilder(true), signs=[];
    const roof=augustinaRoof(b,mb,detail,rgb(WALL_TONES[b.sourceId]||'#c0b29e'),.18,(...args)=>signs.push(args));
    return {mb,detail,signs,roof};
}

test('the five Augustina roofs cover precisely their source footprints, including the long stepped return',()=>{
    for(const [id,height,eaves,levels] of [[hall,5.1,4.05,1],[street,7.67,5.8,2],[wall,3.2,3.2,1],[low,4,4,1],[long,2.9,2.9,1]]) {
        const b=record(id);
        assert.deepEqual([b.h,b.roofProfile.eavesM,b.levels],[height,eaves,levels],id);
        const {mb,detail,signs,roof}=draw(b);
        assert.ok(roof,id);
        assert.equal(signs.length,id===street?1:0);
        let area=0;
        for(const face of roof.faces) {
            area+=Math.abs(signedArea(face.map(([x,,z])=>[x,z])));
            const [x,y,z]=[0,1,2].map(k=>face.reduce((sum,p)=>sum+p[k]/3,0));
            assert.ok(Math.abs(roof.heightAt(x,z)-y)<.0001,id+' roof height mismatch');
        }
        assert.ok(Math.abs(area-Math.abs(signedArea(b.ring)))<.001,id+' roof area mismatch');
        assert.equal(roof.heightAt(-900,800),null);
        for(const m of [mb,detail]) {
            assert.ok(m.i.subarray(0,m.ic).every(x=>x<m.vc));
            assert.ok(m.p.subarray(0,m.vc*3).every(Number.isFinite));
            assert.ok(m.ic/3<1200);
        }
    }
});

test('the blind southwest end follows the short axis and the lane roofs retain their distinct sections',()=>{
    assert.equal(WALL_TONES[hall],'#f7e3d2');
    const b=record(hall), {roof}=draw(b);
    const [x,z]=b.ring[0], [u,v]=b.ring[4];
    assert.ok(roof.heightAt((x+u)/2,(z+v)/2)>5.07);
    assert.ok(roof.heightAt(x,z)<4.08);
    for (const id of [low,long]) {
        const {roof,signs}=draw(record(id));
        assert.equal(signs.length,0);
        assert.equal(new Set(roof.colours.map(c=>c.join(','))).size,id===low?2:3);
    }
});

test('new measurements, moved corners, passages and annotated roof colours win',()=>{
    for(const id of [hall,street,wall,low,long]) {
        const b=record(id);
        for(const patch of [{minH:1},{sourceRoofColour:'#632211'},{sourceColour:'#ffffee'},{sourceSurface:{walls:[]}},{assembly:true},{passages:[{}]},
            {ring:b.ring.map(([x,z],i)=>[i===2?x+.1:x,z])},{roofProfile:{...b.roofProfile,raw:{'roof:angle':'25'}}}]) {
            const {mb,detail,roof}=draw({...b,...patch});
            assert.equal(roof,null,id); assert.equal(mb.ic+detail.ic,0);
        }
    }
    for(const id of [hall,street,low]) {
        const b=record(id,{height:'12'});
        assert.equal(b.h,data.buildingRoofProfiles[b.i].totalM);
        assert.equal(draw(b).roof,null);
    }
});
