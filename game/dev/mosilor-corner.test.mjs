import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyBuildingReview } from '../src/building-review.js';
import { footprintCells } from '../src/building-parts.js';
import { MeshBuilder, rgb } from '../src/geobuild.js';
import { signedArea } from '../src/world-shared.js';
import { emitUniriiStreetFront } from '../src/unirii-street-fronts.js';

import { mosilorCornerCrown } from '../src/tree-reviews.js';
import { WALL_TONES } from '../src/building-wall-tones.js';

const key = 'bucharest-unirii';
const d = readDistrictData(new URL('../data/'+key+'.bin.gz',import.meta.url));

test('Calea Moșilor leaves mapped trees intact and clears only two aerial hits over the kerb',()=>{
    const hits=[];
    for(let i=0;i<d.trees.length;i+=3){
        const [x,z,t]=d.trees.slice(i,i+3);
        if(mosilorCornerCrown(x/10,z/10,t,d.treeCrownRadii[i/3],d.strings[d.treeInfo[i]],d.treeInfo[i+1],d.treeInfo[i+2]))
            hits.push([x,z]);
    }
    assert.deepEqual(hits.sort(),[[-1533,-3960],[-1558,-3934]]);
    assert.equal(mosilorCornerCrown(-153.3,-396,152,22,'Ulmus',0,37),false);
    assert.equal(mosilorCornerCrown(-153.3,-396,152,22,'',64,37),false);
    assert.equal(mosilorCornerCrown(-95.2,-476.9,178,28,'',0,37),false);
});
function source(sourceId) {
    const i=d.buildingIds.indexOf(sourceId), r=d.buildings[i], roofProfile=d.buildingRoofProfiles[i];
    return {i,sourceId,name:'',roofProfile,ring:d.buildingFootprints[i],holes:d.buildingHoleFootprints[i] || [],
        minH:r[2]/10,flags:r[5],levels:r[6],heightSourceCode:d.buildingInfo[i*5+4],h:roofProfile.totalM};
}

for (const [id,h,floors] of [['w162456253',19,6],['w1173133013',7,2],['w1173133012',7,3],['w187078739',7.48,2]]) {
    function build(changes={},tags={}) {
        const b={...source(id),...changes};
        applyBuildingReview({key,bRecs:[b],buildingSourceTags:{[id]:tags}});
        return b;
    }
    function emit(b,wall=new MeshBuilder(),detail=new MeshBuilder(),contacts=[]) {
        return emitUniriiStreetFront(b,wall,detail,rgb(WALL_TONES[id]),[b],contacts);
    }
    test('Moșilor '+id+' covers the exact OSM plan, with roof collision on every slope',()=>{
        const b=build(),wall=new MeshBuilder(),detail=new MeshBuilder();
        assert.equal(b.h,h);
        assert.equal(b.levels,floors);
        assert.equal(b.roofProfile.heightSource,h===7.48?'OSM building:levels estimate':'ARCEN inventory estimate');
        assert.deepEqual(b.ring,source(id).ring);
        const roof=emit(b,wall,detail);
        assert.ok(roof);
        assert.ok(detail.ic>0 && wall.ic>0);
        assert.ok(detail.ic+wall.ic<39000);
        const expected={w1173133013:['Magic'],w187078739:Array(3).fill('GOLDEN FALCON'),w1173133012:['METALO-CHIMICE']};
        assert.deepEqual(roof.lettering.map(a=>a.label),expected[id] || []);
        assert.equal(roof.faces.length,roof.colours.length);
        const tri=roof.faces.map(f=>f.map(([x,,z])=>[x,z]));
        assert.ok(tri.every(t=>signedArea(t)<-1e-5));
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
    test('Moșilor '+id+' yields to changes in source outline, height, material or access',()=>{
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
