import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { MeshBuilder, rgb } from '../src/geobuild.js';
import { WALL_TONES } from '../src/building-wall-tones.js';
import { buildBuildingsLandmarks } from '../src/world-buildings.js';
import { buildExtrusion } from '../src/world-extrusion.js';
import { buildingBlocksRoad, collideOne } from '../src/world-collide.js';
import { emitConcourseA3 } from '../src/seatac-concourse-a.js';
import { pointInPolygon } from '../src/util.js';

const id = 'w1167169467';
const data = readDistrictData(new URL('../data/seattle-seatac.bin.gz',import.meta.url));
const ctx = {
    city:{id:'seattle'}, distId:'seatac', US:true, data, str:i=>data.strings[i] || '',
    nodeArr:[], trams:[], tramGrades:{support:{at(){}}}, ribbons:[], boundarySupport:{report:{}}, walls:[],
    coveredRoadModels:{useNativeRibbons(){}, passages:new Map()},
    polyOnRibbon:()=>false, polyDist:()=>0, ribGrid:{each(){}}, nearestEdge:()=>null,
    edgesInBox(){}, inDistrictLL:()=>false, distCfg:{landmarks:[]},
};
const built = await buildBuildingsLandmarks(ctx);
const b = built.bRecs.find(r=>r.sourceId===id);
const solid = new MeshBuilder(true), roof = new MeshBuilder(), collision = [];
const extrusion = buildExtrusion({...ctx,...built,bRecs:[b],cellOf:()=>({solid,roof}),collision,wallTris:0});

test('A3 keeps the measured roof and presents the surveyed colour above the recessed southwest ribbon',()=>{
    assert.equal(WALL_TONES[id],'#bfc7ce');
    assert.equal(extrusion.wallTris,solid.ic/3);
    assert.ok(roof.ic && solid.ic && extrusion.wallTris<150);
    for (let i=1;i<roof.vc*3;i+=3) assert.ok(Math.abs(roof.p[i]-10.6)<.001);
    const cladding = rgb(WALL_TONES[id]), dark = rgb('#142531');
    const band = [], panels = [];
    for (let i=0;i<solid.vc*3;i+=3) {
        const [x,y,z] = solid.p.subarray(i,i+3);
        assert.ok(Number.isFinite(x+y+z) && y>=0 && y<=b.h+.001);
        if (solid.n[i]>-.65 || solid.n[i+2]<.65) continue;
        if (cladding.every((v,j)=>v===solid.c[i+j]) && y>8) panels.push(y);
        if (dark.every((v,j)=>v===solid.c[i+j])) {
            assert.ok(pointInPolygon(x,z,b.ring));
            band.push(y);
        }
    }
    assert.ok(panels.length>=4);
    assert.equal(band.length,4);
    assert.ok(Math.min(...band)>6 && Math.max(...band)<9);
});

test('A3 apron admits a vehicle between supports while both piers and the elevated room block contact',()=>{
    const [room,...piers] = collision;
    assert.equal(room.poly,b.ring);
    assert.equal(room.y1,10.6);
    assert.equal(piers.length,2);
    for (const p of piers) {
        assert.ok(p.poly.every(([x,z])=>pointInPolygon(x,z,b.ring)));
        assert.ok(collideOne(p,p.x,p.z,.2,0));
        assert.ok(buildingBlocksRoad(p,p.x,p.z,0));
        assert.equal(p.y1,room.y0);
    }
    const middle = (a,d)=>(a+d)/2;
    const x=middle(piers[0].x,piers[1].x), z=middle(piers[0].z,piers[1].z);
    assert.ok(pointInPolygon(x,z,b.ring));
    for (const c of collision) {
        assert.equal(collideOne(c,x,z,1,0,3.2),null);
        assert.ok(!buildingBlocksRoad(c,x,z,0,3.2));
    }
    assert.ok(collideOne(room,x,z,.2,4,1.8));
    assert.equal(collideOne(room,x,z,.2,10.61),null);
});

test('the A3 reconstruction yields to changes in mapping, measurements and explicit colours',()=>{
    const cell = {solid:new MeshBuilder(true),roof:new MeshBuilder()};
    const shapes = [];
    const trial = (patch,tags,tone=WALL_TONES[id])=>emitConcourseA3({...b,...patch},cell,shapes,tags,tone);
    for (const change of [{sourceId:'w1166103696'},{h:10},{skip:true},{minH:2},{sourceColour:'#555555'},
        {ring:b.ring.map(([x,z])=>[x-.08,z])},{assembly:{}},{overlapCut:true},{holes:[[]]},
        {passages:[{}]},{roofProfile:{...b.roofProfile,raw:{height:'10.6'}}}]) assert.ok(!trial(change));
    assert.ok(!trial({},{building:'roof'}));
    assert.ok(!trial({},{layer:'2'}));
    assert.ok(!trial({},undefined,null));
    assert.equal(shapes.length+cell.solid.ic+cell.roof.ic,0);
    assert.ok(trial({},{building:'yes',layer:'1'}));
});
