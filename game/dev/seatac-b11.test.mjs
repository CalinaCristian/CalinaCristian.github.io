import assert from 'node:assert/strict';
import test from 'node:test';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { MeshBuilder, rgb } from '../src/geobuild.js';
import { pointInPolygon } from '../src/util.js';
import { buildBuildingsLandmarks } from '../src/world-buildings.js';
import { buildExtrusion } from '../src/world-extrusion.js';
import { PALETTES, ROOF_COL } from '../src/world-shared.js';
import { collideOne, buildingBlocksRoad } from '../src/world-collide.js';
import { roofMesh } from '../src/building-roofs.js';
import { triangulate } from '../src/triangulate.js';

const id = 'w1340862557';
const data = readDistrictData(new URL('../data/seattle-seatac.bin.gz',import.meta.url));
const ctx = {
    city:{id:'seattle'}, distId:'seatac', US:true, data, str:i=>data.strings[i] || '',
    nodeArr:[], trams:[], tramGrades:{support:{at(){}}}, ribbons:[], boundarySupport:{report:{}}, walls:[],
    coveredRoadModels:{useNativeRibbons(){}, passages:new Map()},
    polyOnRibbon:()=>false, polyDist:()=>0, ribGrid:{each(){}}, nearestEdge:()=>null,
    edgesInBox(){}, inDistrictLL:()=>false, distCfg:{landmarks:[]},
};
const built = await buildBuildingsLandmarks(ctx);
const b = built.bRecs.find(b=>b.sourceId===id);
const solid = new MeshBuilder(true), roof = new MeshBuilder(), collision = [];
buildExtrusion({...ctx,...built,bRecs:[b],cellOf:()=>({solid,roof,detail:new MeshBuilder(),fine:new MeshBuilder()}),
    palette:PALETTES.US,roofCols:ROOF_COL.US,streetFacing:b=>b.ring.map(()=>true),collision,propColl:[],wallTris:0,
    addDetail(){},addNearDetail(){},addFacadeSign(){},clipBuildingDetails(){},prefetchedRoof:()=>null,
    roofSignatureMatch:()=>()=>false,lazyRoofMesh:b=>()=>roofMesh(b.ring,b.holes,b.roofProfile,triangulate)});
const [link] = collision;
const [sides,posts,cap] = link.passageSolids;
const [a,bend1,bend2,end] = [0,1,2,3].map(i=>b.ring[i].map((x,j)=>(x+b.ring[7-i][j])/2));

test('B11 apron entrance and both bends stay clear for pedestrians under the canopy',()=>{
    assert.equal(link.poly,data.buildingFootprints[b.i]);
    assert.equal(link.sourceId,id);
    assert.equal(cap.polys[0],b.ring);
    assert.equal(cap.y1,3.2);
    for (const [from,to] of [[end,bend2],[bend2,bend1],[bend1,a]]) {
        for (let j=0;j<40;j++) {
            const [x,z] = from.map((v,k)=>v+(to[k]-v)*j/40);
            assert.equal(collideOne(link,x,z,.35,.18,1.8),null);
            assert.ok(!buildingBlocksRoad(link,x,z,.18,2));
            if (j>0) assert.ok(collideOne(link,x,z,.1,3,.1));
        }
    }
});

test('B11 side screens and supports collide where drawn and keep the source roof',()=>{
    assert.equal(sides.polys.length,6);
    assert.equal(posts.polys.length,42);
    for (const band of [sides,posts]) for (const poly of band.polys) {
        const [x,z] = [0,1].map(k=>poly.reduce((n,p)=>n+p[k],0)/poly.length);
        assert.ok(pointInPolygon(x,z,b.ring));
        assert.ok(collideOne(link,x,z,.08,band.y1-.1,.05));
    }
    assert.ok(solid.ic>0 && solid.ic/3<1300 && roof.ic>0);
    assert.ok(!b.reviewedColour);
    for (let i=0;i<roof.vc*3;i+=3) {
        assert.ok(Math.abs(roof.p[i+1]-3.2)<1e-4);
        assert.deepEqual([...roof.c.subarray(i,i+3)],rgb('#ccd4de'));
    }
});
