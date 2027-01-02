import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyBuildingReview } from '../src/building-review.js';
import { footprintCells } from '../src/building-parts.js';
import { MeshBuilder, rgb } from '../src/geobuild.js';
import { signedArea } from '../src/world-shared.js';
import { emitUniriiStreetFront } from '../src/unirii-street-fronts.js';

import { WALL_TONES } from '../src/building-wall-tones.js';

const key = 'bucharest-unirii';
const d = readDistrictData(new URL('../data/'+key+'.bin.gz',import.meta.url));
function source(sourceId) {
    const i=d.buildingIds.indexOf(sourceId), r=d.buildings[i], roofProfile=d.buildingRoofProfiles[i];
    return {i,sourceId,roofProfile,ring:d.buildingFootprints[i],holes:d.buildingHoleFootprints[i] || [],
        minH:r[2]/10,flags:r[5],levels:r[6],heightSourceCode:d.buildingInfo[i*5+4],h:roofProfile.totalM};
}

for (const [id,h,floors] of [['w1536553394',7,2],['w1478497246',9,3]]) {
    function build(changes={},tags={}) {
        const b={...source(id),...changes};
        applyBuildingReview({key,bRecs:[b],buildingSourceTags:{[id]:tags}});
        return b;
    }
    function emit(b,wall=new MeshBuilder(),detail=new MeshBuilder(),contacts=[]) {
        return emitUniriiStreetFront(b,wall,detail,rgb(WALL_TONES[id]),[b],contacts);
    }
    test('Stelea rear house '+id+' has one roof per point and a separate courtyard finish',()=>{
        const b=build(),wall=new MeshBuilder(),detail=new MeshBuilder(),paint=[];
        assert.equal(b.h,h);
        assert.equal(b.levels,floors);
        assert.equal(b.roofProfile.heightSource,'ARCEN inventory estimate');
        assert.deepEqual(b.ring,source(id).ring);
        const fn=wall.wall.bind(wall);
        wall.wall=(...a)=>{if(a[8]===rgb(WALL_TONES[id]) && a[5]===b.roofProfile.eavesM)paint.push(a);fn(...a);};
        const contacts=[],roof=emit(b,wall,detail,contacts);
        assert.equal(contacts.length,h===7?7:0);
        for(const [i,c] of contacts.entries()){
            assert.equal(c.poly.length,4);
            assert.ok(Math.abs(c.h-(.206+i*.173))<1e-6);
            assert.ok(Math.abs(Math.abs(signedArea(c.poly))-1.42*(1.95-i*.25))<1e-5);
        }
        assert.ok(roof);
        assert.equal(paint.length,h===7?7:1);
        assert.ok(detail.ic>0 && wall.ic>0);
        const tri=roof.faces.map(f=>f.map(([x,,z])=>[x,z]));
        const a=tri.reduce((s,t)=>s+Math.abs(signedArea(t)),0);
        assert.ok(Math.abs(a-Math.abs(signedArea(b.ring)))<.001,'roof area '+a+' vs '+signedArea(b.ring));
        const cells=footprintCells(b.ring,tri);
        assert.ok(cells.length && cells.every(c=>c.covered.length===1));
        assert.equal(Math.max(...roof.faces.flat().map(v=>v[1])),h);
        for(const t of roof.faces) {
            const [x,y,z]=[0,1,2].map(i=>t.reduce((s,v)=>s+v[i]/3,0));
            assert.ok(Math.abs(y-roof.heightAt(x,z))<1e-5);
        }
        assert.equal(roof.heightAt(0,0),null);
    });
    test('Stelea '+id+' yields to changes in source outline, height, material or access',()=>{
        const before=source(id),ring=structuredClone(before.ring);
        ring[0][1]+=.2;
        for(const b of [build({ring}),build({material:'concrete'}),build({sourceColour:'#f81b59'}),
            build({passages:[{}]}),build({},{height:'6'}),build({},{'roof:shape':'gabled'}),
            build({},{'building:levels':'5'}),build({flags:1})]){
            assert.equal(b.h,before.h);
            assert.equal(emit(b),null);
        }
    });
}
