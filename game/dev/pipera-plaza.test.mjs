import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { pointInPolygon } from '../src/util.js';
import { isPlazaBridge } from '../src/pipera-plaza.js';
import * as THREE from '../vendor/three.module.min.js';
import { buildBuildingsLandmarks } from '../src/world-buildings.js';
import { buildLandmarkGrounds } from '../src/world-landmark-grounds.js';
import { buildExtrusion } from '../src/world-extrusion.js';
import { MeshBuilder } from '../src/geobuild.js';
import { PALETTES, ROOF_COL, TILE } from '../src/world-shared.js';
import { collideOne } from '../src/world-collide.js';
import { projector } from '../src/cities.js';
const id='w1568673178';
const cell={solid:new MeshBuilder(true),detail:new MeshBuilder(),fine:new MeshBuilder(),roof:new MeshBuilder()};
const d=readDistrictData(new URL('../data/bucharest-pipera.bin.gz',import.meta.url));
const ctx={city:{id:'bucharest',proj:projector(d.proj)},distId:'pipera',data:d,str:i=>d.strings[i]||'',nodeArr:[],trams:[],ribbons:[],
    boundarySupport:{report:{}},walls:[],tramGrades:{support:{at(){}}},
    coveredRoadModels:{useNativeRibbons(){},passages:new Map()},
    polyOnRibbon:()=>false,ribGrid:{each(){}},nearestEdge:()=>null,edgesInBox(){},inDistrictLL:()=>false,distCfg:{landmarks:[]},
    cellOf:()=>cell,edges:[],isWater:()=>false,onRibbon:()=>false,landmarks:[],group:new THREE.Group()};
const built=await buildBuildingsLandmarks(ctx);
const b=built.bRecs[d.buildingIds.indexOf(id)];
// Preserve source indices for union-surface validation, but only emit this connector.
const items=built.bRecs.map(a=>a===b||['w878657449','w878657450'].includes(a.sourceId)?a:{skip:true});
const grounds=buildLandmarkGrounds({...ctx,...built,LANDMARKS:[],bRecs:items});
const {floatingSupport}=grounds;
const collision=[],propColl=[...floatingSupport.colls];
buildExtrusion({...ctx,...built,...grounds,bRecs:items.map(a=>a===b?a:{skip:true}),
    collision,propColl,wallTris:0,palette:PALETTES.RO,roofCols:ROOF_COL.RO,streetFacing:b=>b.ring.map(()=>true),
    addDetail(){},addNearDetail(){},addFacadeSign(){},prefetchedRoof:()=>null,roofSignatureMatch:()=>()=>false});

test('One Herăstrău Plaza keeps the mapped height band and curtain wall above the passage', () => {
    assert.ok(isPlazaBridge(b));
    assert.equal(collision.length,1);
    const [body]=collision;
    assert.equal(body.poly,d.buildingFootprints[b.i]);
    assert.equal(body.minH,3.2);
    assert.equal(body.h,8.7);
    assert.equal(body.sourceId,id);
    assert.ok(Math.abs(body.roofHeightAt(...b.c)-8.7)<1e-5);
    assert.ok(collideOne(body,...b.c,.3,1.4,2));
    assert.equal(collideOne(body,...b.c,.3,8.8,2),null);
    const {solid,detail,roof}=cell;
    const tiles=Array.from(solid.t.slice(0,solid.vc)).filter(n=>n>=0);
    assert.equal(tiles.length,12,'two street strips and a courtyard strip');
    assert.ok(tiles.every(t=>t===TILE.glass));
    assert.ok(detail.ic && roof.ic && (solid.ic+detail.ic+roof.ic)/3<550);
    for(const mesh of [solid,detail,roof]) assert.ok(mesh.p.slice(0,mesh.vc*3).every(Number.isFinite));
    for(let i=0;i<detail.vc;i++) assert.ok(detail.p[i*3+1]>=3.2,'frames stay above the walk');
});

test('two rows of offset supports leave a clear central path from either end', () => {
    assert.equal(floatingSupport.columns,4);
    assert.equal(propColl.length,4);
    assert.equal(propColl.filter(c=>c.hw===c.r).length,2,'street columns are round');
    for(const c of propColl) {
        assert.equal(c.sourceId,id);
        assert.ok(pointInPolygon(c.x,c.z,b.ring));
        assert.ok(collideOne(c,c.x,c.z,.3,.2,1.9));
        assert.equal(collideOne(c,c.x,c.z,.3,b.minH+.05,1.9),null);
    }
    const obstacles=[...collision,...propColl];
    for(let i=0;i<=72;i++) {
        const z=112+i*.25;
        for(const x of [-1519,-1517.5,-1516]) {
            assert.ok(obstacles.every(c=>!collideOne(c,x,z,.32,.2,1.9)), 'blocked at '+x+', '+z);
        }
    }
});

test('the custom fit rejects changed source geometry', () => {
    for(const change of [{ring:[...b.ring].reverse()},{sourceId:'w878657449'},{minH:0},
        {h:10},{passages:[{}]},{assembly:true},{holes:[b.ring]},{roofProfile:null}])
        assert.equal(isPlazaBridge({...b,...change}),false);
});
