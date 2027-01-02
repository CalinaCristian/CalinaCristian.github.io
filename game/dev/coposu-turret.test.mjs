import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { buildBuildingsLandmarks } from '../src/world-buildings.js';
import { buildExtrusion } from '../src/world-extrusion.js';
import { MeshBuilder } from '../src/geobuild.js';
import * as THREE from '../vendor/three.module.min.js';
import { coposuPlan } from '../src/coposu-parts.js';
import { prepareCoposuTurret } from '../src/spots/scenes/coposu-turret.js';
import { collideOne } from '../src/world-collide.js';
import { collide } from '../src/spots/walker.js';

const data = readDistrictData(new URL('../data/bucharest-unirii.bin.gz',import.meta.url));
const ctx = { city:{id:'bucharest'}, distId:'unirii', data, str:i=>data.strings[i]||'',
    nodeArr:[],trams:[],ribbons:[],boundarySupport:{report:{}},walls:[],tramGrades:{support:{at(){}}},
    coveredRoadModels:{useNativeRibbons(){},passages:new Map()},polyOnRibbon:()=>false,ribGrid:{each(){}},
    nearestEdge:()=>null,edgesInBox(){},inDistrictLL:()=>false,distCfg:{landmarks:[]} };
const built = await buildBuildingsLandmarks(ctx);

const b=built.bRecs.find(r=>r.sourceId==='r19810317');
const rows=built.bRecs.filter(r=>r===b || r.enclosedBy===b.i);
const driveRows=rows.map(r=>({...r,skip:false}));
const collision=[], solid=new MeshBuilder(true);
const result=buildExtrusion({...ctx,...built,bRecs:rows,collision,wallTris:0,cellOf:()=>({solid})});
const mesh=new THREE.Mesh(solid.build(),new THREE.MeshBasicMaterial());
const visit=JSON.parse(readFileSync(new URL('../data/spots/buc-old-town.json',import.meta.url)));
const meshes=[], props=[], skip=new Set();
const old={data:visit,colliders:props,add:m=>meshes.push(m),skipBuildings:skip,exclude:[],
    ground:{heightAt:()=>-1},painter:{poly(){}}};
const labels=prepareCoposuTurret(old)();
const down=new THREE.Vector3(0,-1,0);
const hit=(x,z)=>new THREE.Raycaster(new THREE.Vector3(x,30,z),down).intersectObject(mesh,false);
const project=([x,z])=>[(x/79494.71453776045+.0095)*79622.95,(z/111132+.0016)*111120.67];

test('Coposu 1D uses one envelope for 35 drive records, with one additional collider above roof height',()=>{
    assert.equal(rows.length,35);
    assert.deepEqual(rows.filter(i=>!i.skip),[b]);
    assert.equal(b.h,13);
    assert.equal(b.roofProfile.heightSource,'ARCEN inventory estimate');
    assert.equal(collision.length,2);
    assert.equal(collision[0].poly,b.ring);
    assert.equal(collision[0].holes,b.holes);
    assert.equal(collision[1].poly,rows.find(r=>r.sourceId==='w658450454').ring);
    assert.equal(collision[1].minH,13);
    assert.equal(result.wallTris,mesh.geometry.index.count/3);
    assert.ok(result.wallTris<22000);
    assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite));
    assert.equal(skip.size,26);
    assert.equal(meshes.length,1);
    assert.equal(meshes[0].geometry.index.count,mesh.geometry.index.count);
    assert.equal(prepareCoposuTurret(old),undefined);
});

test('No roof or collider across the courtyard, and the corner cap stands above the roof',()=>{
    for(const p of [[-278,-5],[-278,-4],[-278,-3]]) {
        assert.equal(hit(...p).length,0);
        assert.ok(!collision.some(r=>collideOne(r,...p,.22,0)));
        assert.equal(collide(props,...project(p),.22,-1),null);
    }
    for (const p of [[-269,0],[-269,-9]]) {
        assert.equal(hit(...p)[0].point.y,13);
        assert.ok(collision.some(r=>collideOne(r,...p,.22,0)));
        assert.ok(collide(props,...project(p),.22,-1));
    }
    const cap=hit(-260.5,-5.22)[0].point.y;
    assert.ok(cap>15.1 && cap<=15.201);
    assert.equal(props[1].y1,14.2);
});

test('The OSM florist faces Bărăției. Both other named shops face Coposu with displays behind their openings',()=>{
    assert.equal(labels.length,3);
    for(const label of labels) {
        const o=b.coposuLabels.get(label.text);
        assert.ok(o && Math.sign(o.nz)===(label.text==='Sfinx'?-1:1));
        const [x,z]=project([o.x,o.z]);
        assert.ok(Math.hypot(x-label.x,z-label.z)<.096);
        assert.equal(label.y,o.centreY-1);
        const start=new THREE.Vector3(o.x+o.nx,1.715,o.z+o.nz);
        const hits=new THREE.Raycaster(start,new THREE.Vector3(-o.nx,0,-o.nz),0,3).intersectObject(mesh,false);
        assert.ok(hits.length && hits[0].distance>1.16 && hits[0].distance<2.5);
    }
});

test('Only the surveyed combination can replace the mapped footprint and unmeasured parts',()=>{
    assert.equal(coposuPlan(driveRows).members.length,35);
    assert.equal(coposuPlan(driveRows.slice(1)),undefined);
    for(const patch of [{levels:7},{minH:1},{sourceColour:'#aa7755'},{holes:[]},{heightSourceCode:0}])
        assert.equal(coposuPlan([{...driveRows[0],...patch},...driveRows.slice(1)]),undefined);
    const [,part]=driveRows;
    assert.equal(coposuPlan(driveRows,false,{[part.sourceId]:{height:'22'}}),undefined);
    assert.equal(coposuPlan(driveRows.map(row=>row===part?{...part,ring:part.ring.slice().reverse()}:row)),undefined);
    for(const patch of [{c:'#f0aa99'},{h:18},{roof:'flat'},{poly:[]},{lv:4}])
        assert.equal(coposuPlan(visit.buildings.map(r=>r.id===part.sourceId?{...r,...patch}:r),true),undefined);
});
