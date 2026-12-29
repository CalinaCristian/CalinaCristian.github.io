import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyBuildingReview } from '../src/building-review.js';
import { MeshBuilder } from '../src/geobuild.js';
import { emitPiperaStand, placePiperaStandTrees } from '../src/pipera-stand.js';
import { collideBuildings } from '../src/world-collide.js';
import { buildExtrusion } from '../src/world-extrusion.js';
import { pointInPolygon } from '../src/util.js';

const data = readDistrictData(new URL('../data/bucharest-pipera.bin.gz',import.meta.url));
const sourceId = 'w1284446102', i = data.buildingIds.indexOf(sourceId);
const ring = data.buildingFootprints[i];
const str = j => data.strings[j] || '';
function reviewed(overrides={}) {
    const row = data.buildings[i];
    const b = { i,sourceId,ring,holes:data.buildingHoleFootprints[i] || [],
        type:str(data.buildingInfo[i*5]), h:row[1]/10, minH:row[2]/10, flags:row[5],
        levels:row[6], roofProfile:data.buildingRoofProfiles[i],
        heightSourceCode:data.buildingInfo[i*5+4], c:[-1106,202], ...overrides };
    applyBuildingReview({ key:'bucharest-pipera',bRecs:[b],buildingSourceTags:data.buildingSourceTags });
    return b;
}
function rect({x,z,hw,hd,angle}) {
    const c=Math.cos(angle),s=Math.sin(angle);
    return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>
        [x+u*hw*c+v*hd*s,z+v*hd*c-u*hw*s]);
}

test('Voința clay court has open seating with a through aisle and walkable shelter',()=>{
    const b = reviewed(), backup = structuredClone(ring);
    assert.equal(b.type,'grandstand');
    assert.equal(b.h,3.2);
    assert.equal(b.reviewedNoShopfront,true);
    assert.equal(b.roofProfile.heightSource,'oblique image review estimate');
    const cell = {solid:new MeshBuilder(),detail:new MeshBuilder()}, collision = [];
    const {wallTris} = buildExtrusion({data,str,city:{id:'bucharest'},distId:'pipera',
        bRecs:[b],cellOf:()=>cell,obbPoly:rect,collision,wallTris:0});
    assert.equal(wallTris,cell.solid.ic/3);
    assert.ok(wallTris>0 && wallTris<1100);
    assert.ok(cell.detail.ic>0 && (cell.solid.ic+cell.detail.ic)/3<5000);
    assert.deepEqual(ring,backup);
    for (const mesh of Object.values(cell)) {
        assert.ok(mesh.p.subarray(0,mesh.vc*3).every(Number.isFinite));
        // First four pavement vertices coincide with the mapped ring.
        for(let j=mesh===cell.solid?12:0;j<mesh.vc*3;j+=3) {
            assert.ok(pointInPolygon(mesh.p[j],mesh.p[j+2],ring));
            assert.ok(mesh.p[j+1]<=b.h+.001,'the solid mesh must not contain summer crowns');
        }
    }
    assert.ok(collision.every(o=>o.sourceId===sourceId && o.poly.every(p=>pointInPolygon(...p,ring))));
    const [a,p] = ring, yaw=Math.atan2(p[1]-a[1],p[0]-a[0]);
    const c=Math.cos(yaw),s=Math.sin(yaw);
    const hit = (u,v,height=1.8) => collideBuildings(collision,
        a[0]+c*u-s*v,a[1]+s*u+c*v,.36,.15,height);
    for (let v=0;v<20;v+=.1) assert.equal(hit(12.5,v),null);
    for (let u=0;u<34;u+=.1) assert.equal(hit(u,19.1),null);
    for (const u of [6.9,18.6,25.5]) assert.ok(hit(u,17));
    assert.ok(hit(10,9),'table');
    assert.ok(hit(1.65,6.5),'post');
    assert.equal(hit(4.35,9.2),null);
    assert.ok(hit(4.35,9.2,2.8),'shelter roof');
    const trees = [];
    placePiperaStandTrees((x,z)=>pointInPolygon(x,z,ring) ? b : null,
        (x,z,s,kind,con,dec,opt)=>{
            assert.equal(opt.openStand,b);
            assert.deepEqual([kind,con,dec],['garden',false,1]);
            assert.ok(pointInPolygon(x,z,ring));
            assert.equal(collideBuildings(collision,x,z,.5,.15,1.8),null);
            trees.push([x,z]);
        });
    assert.equal(trees.length,3);
});

test('Keep mapped heights, adjacent buildings, and changed source footprints on the normal path',()=>{
    const measured = reviewed({h:7,heightSourceCode:0});
    assert.equal(measured.h,7);
    placePiperaStandTrees(()=>measured,()=>assert.fail('no tree in an unmodified building'));
    const b = reviewed();
    for(const change of [measured,{type:'retail'},{sourceId:'w1284446101'},{ring:ring.slice().reverse()},
        {h:4},{minH:1},{levels:1},{canopy:{}},{passages:[{}]},{holes:[[]]},
        {roofProfile:{...b.roofProfile,raw:{'roof:shape':'flat'}}}]) {
        assert.equal(emitPiperaStand({...b,...change}),false);
    }
});
