import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { projector } from '../src/cities.js';
import { applyOtopeniGround } from '../src/otopeni-ground.js';
import { buildBuildingsLandmarks } from '../src/world-buildings.js';
import { buildExtrusion } from '../src/world-extrusion.js';
import { MeshBuilder } from '../src/geobuild.js';
import { PALETTES, ROOF_COL } from '../src/world-shared.js';
import { pointInPolygon } from '../src/util.js';

const key='bucharest-otopeni';
const data=readDistrictData(new URL('../data/bucharest-otopeni.bin.gz',import.meta.url));
const lawn='w303678263',parking='w312547055';
const sites=[[lawn,'otopeni-airport-lawn'],[parking,'otopeni-hotel-parking']];
const cell={solid:new MeshBuilder(true),detail:new MeshBuilder(),fine:new MeshBuilder(),roof:new MeshBuilder(),
    grass:new MeshBuilder(),pave:new MeshBuilder(),marks:new MeshBuilder()};
const ctx={city:{id:'bucharest',proj:projector(data.proj),env:{grass:'#567041'}},distId:'otopeni',data,
    str:i=>data.strings[i]||'',nodeArr:[],trams:[],ribbons:[],walls:[],boundarySupport:{report:{}},
    tramGrades:{support:{at(){}}},coveredRoadModels:{useNativeRibbons(){},passages:new Map()},
    polyOnRibbon:()=>false,ribGrid:{each(){}},nearestEdge:()=>null,edgesInBox(){},inDistrictLL:()=>false,
    distCfg:{landmarks:[]},cellOf:()=>cell,edges:[],isWater:()=>false,onRibbon:()=>false};
const built=await buildBuildingsLandmarks(ctx);
const record=id=>built.bRecs[data.buildingIds.indexOf(id)];

test('the two historical outlines survive extraction but no longer block travel or generate roofs',()=>{
    for(const [id,replacement] of sites) {
        const b=record(id);
        assert.equal(b.sourceId,id);
        assert.equal(b.ring,data.buildingFootprints[b.i]);
        assert.equal(b.skip,true);
        assert.equal(b.replacedBy,replacement);
        assert.equal(built.buildingAt(...b.c),null);
    }
    const collision=[],propColl=[];
    // Restrict extrusion to the two sites so any remaining collider is a failure.
    buildExtrusion({...ctx,...built,bRecs:[record(lawn),record(parking)],collision,propColl,
        wallTris:0,palette:PALETTES.RO,roofCols:ROOF_COL.RO,streetFacing:b=>b.ring.map(()=>true),
        addDetail(){},addNearDetail(){},addFacadeSign(){},prefetchedRoof:()=>null,roofSignatureMatch:()=>()=>false});
    assert.equal(collision.length+propColl.length,0);
    assert.equal(cell.solid.ic+cell.roof.ic,0);
    assert.equal(cell.grass.vc,8);
    assert.equal(cell.pave.vc,4);
    assert.equal(cell.marks.vc,80);
    const ring=record(parking).ring;
    for(let j=0;j<cell.marks.vc*3;j+=3){
        const [x,y,z]=cell.marks.p.subarray(j,j+3);
        assert.ok(pointInPolygon(x,z,ring));
        assert.ok(y>cell.pave.p[1]);
    }
    for(const id of ['w312547041','w545777384','w546176713','w546176744','w312546984','w413592035']){
        const b=record(id);
        assert.equal(b.skip,false,id);
        assert.equal(built.buildingAt(...b.c),b,id);
    }
});

test('a changed survey, newer roof, assembly, moved outline or different district retains its building',()=>{
    for(const [id] of sites) {
        const original={...record(id),skip:false,replacedBy:undefined};
        for(const edit of [b=>b.h+=.1,b=>b.levels++,b=>b.ring[0][0]+=.02,b=>b.assembly={},
            b=>b.heightSourceCode=0,b=>b.roofProfile.originalOSM={'building:levels':String(b.levels)},
            b=>b.flags=2,b=>b.name='House',b=>b.colour='grey']){
            const b=structuredClone(original);
            edit(b);
            applyOtopeniGround(key,[b],data);
            assert.equal(b.skip,false,id);
        }
        applyOtopeniGround(key,[original],{...data,buildingSourceTags:{[id]:{building:'house'}}});
        applyOtopeniGround('bucharest-pipera',[original],data);
        assert.equal(original.skip,false,id);
        applyOtopeniGround(key,[original],data);
        assert.equal(original.skip,true,id);
    }
});
