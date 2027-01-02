import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { buildBuildingsLandmarks } from '../src/world-buildings.js';
import { buildExtrusion } from '../src/world-extrusion.js';
import { applySomoiogSite } from '../src/floreasca-site.js';
import { MeshBuilder } from '../src/geobuild.js';

const data=readDistrictData(new URL('../data/bucharest-floreasca.bin.gz',import.meta.url));
const ctx={city:{id:'bucharest'},distId:'floreasca',data,str:i=>data.strings[i]||'',
    nodeArr:[],trams:[],ribbons:[],boundarySupport:{report:{}},walls:[],tramGrades:{support:{at(){}}},
    coveredRoadModels:{useNativeRibbons(){},passages:new Map()},polyOnRibbon:()=>false,ribGrid:{each(){}},
    nearestEdge:()=>null,edgesInBox(){},inDistrictLL:()=>false,distCfg:{landmarks:[]}};
const built=await buildBuildingsLandmarks(ctx);
const id='w545176880', i=data.buildingIds.indexOf(id), b=built.bRecs[i];

test('Șomoiog site keeps the mapped boundary and stops emitting the old upper floors and collider',()=>{
    assert.equal(b.replacedBy,'somoiog-site');
    assert.equal(b.ring,data.buildingFootprints[i]);
    assert.equal(built.buildingAt(...b.c),b);
    assert.equal(b.roofProfile,null);
    assert.equal(built.bRecs.filter(o=>o.replacedBy===b.replacedBy).length,1);
    const collision=[], cell={solid:new MeshBuilder(true),detail:new MeshBuilder(),roof:new MeshBuilder()};
    buildExtrusion({...ctx,...built,cellOf:()=>cell,bRecs:[b],collision,wallTris:0,propColl:[]});
    assert.equal(collision.length,1);
    assert.equal(collision[0].poly,b.ring);
    assert.equal(collision[0].h,2.1);
    assert.equal(cell.solid.ic+cell.roof.ic,0);
    const mb=cell.detail;
    assert.ok(mb.ic>0 && mb.ic<3000);
    let top=-Infinity;
    for(let j=1;j<mb.vc*3;j+=3) top=Math.max(top,mb.p[j]);
    assert.ok(Math.abs(top-b.h)<.001);
});

test('Updated tags, geometry, levels, name or passage disable the Șomoiog override',()=>{
    function apply(changes,d=data,key='bucharest-floreasca') {
        const row={...b,replacedBy:null,roofProfile:data.buildingRoofProfiles[i],h:11.6,...changes};
        applySomoiogSite(key,{[i]:row},d);
        return row.replacedBy;
    }
    assert.equal(apply({}),'somoiog-site');
    for (const changes of [{name:'New building'},{levels:3},{heightSourceCode:0},{minH:1},
        {ring:b.ring.slice().reverse()},{h:11},{passages:[{}]},{sourceColour:'#cccccc'}]) assert.equal(apply(changes),null);
    assert.equal(apply({},{...data,buildingSourceTags:{[id]:{building:'residential'}}}),null);
    assert.equal(apply({},data,'bucharest-romana'),null);
});
