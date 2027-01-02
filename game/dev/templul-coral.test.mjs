import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { buildBuildingsLandmarks } from '../src/world-buildings.js';
import { buildExtrusion } from '../src/world-extrusion.js';
import { MeshBuilder } from '../src/geobuild.js';
import * as THREE from '../vendor/three.module.min.js';
import { templeWalkCrown } from '../src/tree-reviews.js';
import { choralPlan } from '../src/choral-plan.js';
import { prepareChoralTemple } from '../src/spots/scenes/templul-coral.js';
import { collideOne } from '../src/world-collide.js';
import { collide } from '../src/spots/walker.js';

const data = readDistrictData(new URL('../data/bucharest-unirii.bin.gz',import.meta.url));
const ctx = { city:{id:'bucharest'}, distId:'unirii', data, str:i=>data.strings[i]||'',
    nodeArr:[],trams:[],ribbons:[],boundarySupport:{report:{}},walls:[],tramGrades:{support:{at(){}}},
    coveredRoadModels:{useNativeRibbons(){},passages:new Map()},polyOnRibbon:()=>false,ribGrid:{each(){}},
    nearestEdge:()=>null,edgesInBox(){},inDistrictLL:()=>false,distCfg:{landmarks:[]} };
const built = await buildBuildingsLandmarks(ctx);

const b=built.bRecs.find(r=>r.sourceId==='w1130933459');
const rows=built.bRecs.filter(r=>r===b || r.enclosedBy===b.i);
const driveRows=rows.map(r=>({...r,skip:false}));
const collision=[], treeClear=[], solid=new MeshBuilder(true);
const result=buildExtrusion({...ctx,...built,bRecs:rows,collision,treeClear,wallTris:0,cellOf:()=>({solid})});
const mesh=new THREE.Mesh(solid.build(),new THREE.MeshBasicMaterial());
const visit=JSON.parse(readFileSync(new URL('../data/spots/buc-old-town.json',import.meta.url)));
const meshes=[], props=[], skip=new Set();
const old={data:visit,colliders:props,add:m=>meshes.push(m),skipBuildings:skip,exclude:[],
    ground:{heightAt:()=>-1},painter:{poly(){}}};
prepareChoralTemple(old)();
const down=new THREE.Vector3(0,-1,0);
const hit=(x,z)=>new THREE.Raycaster(new THREE.Vector3(x,30,z),down).intersectObject(mesh,false);
const project=([x,z])=>[(x/79494.71453776045+.0095)*79622.95,(z/111132+.0016)*111120.67];

test('Templul Coral has one temple and an exterior stair in both projections',()=>{
    assert.equal(rows.length,30);
    assert.deepEqual(rows.filter(r=>!r.skip),[b]);
    assert.equal(b.h,22);
    assert.equal(b.roofProfile.heightSource,'street-level review estimate');
    assert.equal(collision.length,2);
    assert.equal(collision[0].poly,b.ring);
    assert.equal(collision[1].h,1.05);
    assert.equal(props.length,2);
    assert.equal(meshes.length,1);
    assert.equal(meshes[0].name,'templul-coral');
    assert.equal(skip.size,13);
    assert.equal(prepareChoralTemple(old),undefined);
    assert.equal(result.wallTris,mesh.geometry.index.count/3);
    assert.ok(result.wallTris<22500);
    assert.equal(mesh.geometry.index.count,meshes[0].geometry.index.count);
    for (const g of [mesh.geometry,meshes[0].geometry]) {
        assert.ok(g.attributes.position.array.every(Number.isFinite));
        g.computeBoundingBox();
        assert.ok(Math.abs(g.boundingBox.max.y-22)<.001);
    }
});

test('The steps stop at the landing. Nave, vestibule, rose and octagonal pavilion keep separate heights',()=>{
    for(const p of [[-197.37,-132.45],[-185,-150],[-167.4,-160.3],[-176,-161.6]]){
        assert.ok(collision.some(r=>collideOne(r,...p,.14,0)));
        assert.ok(collide(props,...project(p),.14,-1));
    }
    const clear=[-198.3,-131.2];
    assert.ok(!collision.some(r=>collideOne(r,...clear,.14,0)));
    assert.equal(collide(props,...project(clear),.14,-1),null);
    for(const [x,z,lo,hi] of [[-197.37,-132.45,.67,.72],[-185,-150,15.5,16.2],
        [-167.4,-160.3,11.4,12.2],[-176,-161.6,9.3,10.3],[-195,-131.7,16.8,17.1]]){
        const top=hit(x,z)[0].point.y;
        assert.ok(top>=lo && top<=hi,`${x},${z} → ${top}`);
    }
    for (const row of rows.slice(0,-1))assert.ok(hit(...row.c)[0]?.point.y>8,row.sourceId);
});

test('Aerial detections on the photographed entry walk do not remove the mapped Prunus',()=>{
    assert.equal(treeClear.length,4);
    assert.ok(treeClear.every(t=>t.inferredOnly));
    const hidden=[];
    for(let i=0;i<data.trees.length;i+=3) {
        const [x,z,t]=data.trees.slice(i,i+3);
        if (templeWalkCrown(x/10,z/10,t,data.treeCrownRadii[i/3],data.strings[data.treeInfo[i]],data.treeInfo[i+2]))
            hidden.push([x,z]);
    }
    assert.deepEqual(hidden.sort(),[[-2002,-1260],[-2078,-1226]]);
    assert.equal(templeWalkCrown(-201.3,-119.6,100,0,'Prunus persica',5),false);
    assert.equal(templeWalkCrown(-200.2,-126,336,62,'',5),false);
    assert.equal(templeWalkCrown(-200.2,-126,336,62,'Lime',37),false);
});

test('The two temple signatures fail closed on changed source geometry, use or dimensions',()=>{
    assert.equal(choralPlan(driveRows).members.length,30);
    assert.equal(choralPlan(driveRows.slice(1)),undefined);
    const [first,...rest]=driveRows;
    for (const patch of [{ring:first.ring.slice().reverse()},{sourceColour:'#ccc'},{levels:1},{minH:1},{h:22}])
        assert.equal(choralPlan([{...first,...patch},...rest]),undefined);
    assert.equal(choralPlan(driveRows,false,{[first.sourceId]:{roof:'flat'}}),undefined);
    const members=visit.buildings.filter(r=>skip.has(r.id));
    for(const patch of [{h:3},{mat:'brick'},{lv:1},{roof:'flat'},{poly:members[0].poly.slice(1)}])
        assert.equal(choralPlan([{...members[0],...patch},...members.slice(1)],true),undefined);
});
