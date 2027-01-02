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
    const name=sourceId==='w197737745'?'Central Guesthouse Bucharest':sourceId==='w414198181'?'X Hostel':sourceId==='w851521883'?'Piata Uniri Cozy Inn':'';
    return {i,sourceId,name,roofColour:sourceId==='w414198181'?'#604536':'',roofProfile,ring:d.buildingFootprints[i],holes:d.buildingHoleFootprints[i] || [],
        minH:r[2]/10,flags:r[5],levels:r[6],heightSourceCode:d.buildingInfo[i*5+4],h:roofProfile.totalM};
}

for (const [id,h,floors] of [['w197737744',7,2],['w197737745',5,1],['w197737746',11,3],['w851521883',5,1],['w414198187',5,1],['w414198181',10,3]]) {
    function build(changes={},tags={}) {
        const b={...source(id),...changes};
        applyBuildingReview({key,bRecs:[b],buildingSourceTags:{[id]:tags}});
        return b;
    }
    function emit(b,wall=new MeshBuilder(),detail=new MeshBuilder(),contacts=[]) {
        return emitUniriiStreetFront(b,wall,detail,rgb(WALL_TONES[id]),[b],contacts);
    }
    test('Bălcești courtyard '+id+' has one roof per point and a separate courtyard finish',()=>{
        const b=build(),wall=new MeshBuilder(),detail=new MeshBuilder(),paint=[];
        assert.equal(b.h,h);
        assert.equal(b.levels,floors);
        assert.equal(b.roofProfile.heightSource,h===10?'street-level review estimate':h===11?'adjoining roof estimate':'ARCEN inventory estimate');
        assert.deepEqual(b.ring,source(id).ring);
        const fn=wall.wall.bind(wall);
        wall.wall=(...a)=>{if(a[8]===rgb(WALL_TONES[id]) && a[5]===b.roofProfile.eavesM)paint.push(a);fn(...a);};
        const contacts=[],roof=emit(b,wall,detail,contacts);
        assert.equal(contacts.length,h===10?6:h===7?11:h===11?4:id==='w851521883'?5:0);
        for(const [i,c] of contacts.entries()){
            assert.equal(c.poly.length,4);
            if (h===7 && i===10) {
                assert.equal(c.roofHeightAt(...c.poly[0]),.817);
                assert.ok(Math.abs(c.roofHeightAt(...c.poly[3])-.088)<1e-6);
                assert.ok(Math.abs(c.roofHeightAt(c.x,c.z)-.601)<.002);
                continue;
            }
            assert.ok(Math.abs(c.h-(h===10?.181*(i+1):h===7?.163*(1+i%5):h===11?.155*(1+i):.152*(1+i)))<1e-6);
            assert.ok(Math.abs(Math.abs(signedArea(c.poly))-(h===10?1.711*(1.79-i*.232):h===7?1.73*(1.71-i%5*.253):h===11?2.58*(1.09-i*.234):4.61*(1.84-i*.198)))<1e-5);
        }
        assert.ok(roof);
        assert.ok(paint.length>=3);
        assert.equal(!!roof.plaque,!!b.name);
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
    test('Bălcești '+id+' yields to changes in source outline, height, material or access',()=>{
        const before=source(id),ring=structuredClone(before.ring);
        ring[0][1]+=.2;
        for(const b of [build({ring}),build({material:'concrete'}),build({sourceColour:'#f81b59'}),
            build({passages:[{}]}),build({},{height:'6'}),build({},{'roof:shape':'gabled'}),
            build({},{'building:levels':'5'}),build({flags:1}),build({name:'other tenant'}),build({sourceRoofColour:'#664422'})]){
            assert.equal(b.h,before.h);
            assert.equal(emit(b),null);
        }
    });
}
