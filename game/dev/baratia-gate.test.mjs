import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { buildBuildingsLandmarks } from '../src/world-buildings.js';
import { buildExtrusion } from '../src/world-extrusion.js';
import { MeshBuilder } from '../src/geobuild.js';
import * as THREE from '../vendor/three.module.min.js';
import { baratiaGatePlan, arcadeLettering } from '../src/baratia-gate.js';
import { prepareBaratiaGate } from '../src/spots/scenes/baratia-gate.js';
import { collideOne } from '../src/world-collide.js';
import { collide } from '../src/spots/walker.js';

const data = readDistrictData(new URL('../data/bucharest-unirii.bin.gz',import.meta.url));
const ctx = { city:{id:'bucharest'}, distId:'unirii', data, str:i=>data.strings[i]||'',
    nodeArr:[],trams:[],ribbons:[],boundarySupport:{report:{}},walls:[],tramGrades:{support:{at(){}}},
    coveredRoadModels:{useNativeRibbons(){},passages:new Map()},polyOnRibbon:()=>false,ribGrid:{each(){}},
    nearestEdge:()=>null,edgesInBox(){},inDistrictLL:()=>false,distCfg:{landmarks:[]} };
const built = await buildBuildingsLandmarks(ctx);

const plan=baratiaGatePlan(built.bRecs);
const rows=[...plan.members], solid=new MeshBuilder(true), collision=[];
const result=buildExtrusion({...ctx,...built,bRecs:rows,collision,wallTris:0,cellOf:()=>({solid})});
const mesh=new THREE.Mesh(solid.build(),new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));
const visit=JSON.parse(readFileSync(new URL('../data/spots/buc-old-town.json',import.meta.url)));
const towers=[], props=[], skip=new Set();
const old={data:visit,colliders:props,add:m=>towers.push(m),skipBuildings:skip,exclude:[],
    ground:{heightAt:()=>-1},painter:{poly(){}}};
const labels=prepareBaratiaGate(old)();

test('The ten tower and arcade records share one opaque mesh and four collision bands',()=>{
    assert.equal(rows.length,10);
    assert.equal(collision.length,4);
    assert.equal(result.wallTris,mesh.geometry.index.count/3);
    assert.ok(result.wallTris<16000);
    assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite));
    mesh.geometry.computeBoundingBox();
    assert.ok(Math.abs(mesh.geometry.boundingBox.max.y-26.41)<.01);
    assert.equal(skip.size,7);
    assert.equal(towers.length,1);
    assert.equal(towers[0].geometry.index.count,mesh.geometry.index.count);
    assert.equal(props.length,4);
    assert.equal(prepareBaratiaGate(old),undefined);
});

test('OSM footway w1582485897 passes below the arch in both playable projections',()=>{
    for(let i=0;i<=80;i++){
        const lat=44.4309902+(44.4310394-44.4309902)*i/80;
        const lon=26.1039343+(26.1040158-26.1039343)*i/80;
        const x=(lon-26.109)*79494.71453776045,z=(44.4297-lat)*111132;
        assert.ok(!collision.some(b=>collideOne(b,x,z,.3,0)), 'drive '+i);
        assert.equal(collide(props,(lon-26.0995)*79622.95,(44.4313-lat)*111120.67,.3,-1),null,'visit '+i);
    }
});

test('Standing height is clear through the vault, the pillars and arch still stop a ray',()=>{
    const [a,b,,c,,d]=plan.rings[0], v=([x,z])=>new THREE.Vector3(x,0,z);
    const mid=v(a).add(v(d)).multiplyScalar(.5), behind=v(b).add(v(c)).multiplyScalar(.5);
    const axis=behind.clone().sub(mid).normalize(), across=v(a).sub(v(d)).normalize();
    const hit=(u,y)=>{
        const start=mid.clone().addScaledVector(across,u).addScaledVector(axis,-1);
        start.y=y;
        return new THREE.Raycaster(start,axis,0,8).intersectObject(mesh,false).length;
    };
    for(const u of [-.92,0,.92]) for(const y of [.31,1.78,2.21])assert.equal(hit(u,y),0);
    for(const u of [-2,2])assert.ok(hit(u,1.72));
    assert.ok(hit(0,5.26));
    assert.equal(hit(0,4.81),0);
});

test('Both mapped stores occupy different openings and have recessed 3D displays',()=>{
    const r=plan.rings[9],v=([x,z])=>new THREE.Vector3(x,0,z);
    const axis=v(r[0]).sub(v(r[7])), L=axis.length();
    axis.normalize();
    const inward=new THREE.Vector3(axis.z,0,-axis.x);
    const names=['Romanian Boutique','LIBRĂRIA PAULINE'];
    assert.deepEqual(labels.map(b=>b.text),names);
    const ordinals=names.map(name=>{
        const poi=data.pois.find(r=>r[6]===plan.house.i && ctx.str(r[3])===name);
        const offset=new THREE.Vector3(poi[1]*.1,0,poi[2]*.1).sub(v(r[7])).dot(axis);
        const label=arcadeLettering(name,L);
        assert.ok(Math.abs(label.centre-offset)<.39);
        const origin=v(r[7]).addScaledVector(axis,label.centre).addScaledVector(inward,-1);
        origin.y=1.32;
        const hits=new THREE.Raycaster(origin,inward,0,3).intersectObject(mesh,false);
        assert.ok(hits.length && hits[0].distance>1.45 && hits[0].distance<2.35);
        return Math.floor(label.centre*11/L)+1;
    });
    assert.deepEqual(ordinals,[8,11]);
    assert.equal(arcadeLettering('new business',L),undefined);
    assert.equal(arcadeLettering(names[0],L-3),undefined);
});

test('Changed parts, holes, material tags or missing inventory preserve the native plan',()=>{
    assert.equal(baratiaGatePlan(rows.slice(1)),undefined);
    for(const patch of [{ring:[]},{levels:1},{sourceColour:'#abc123'},{h:28},{holes:[[]]}]){
        assert.equal(baratiaGatePlan([{...rows[0],...patch},...rows.slice(1)]),undefined);
    }
    const b=visit.buildings.find(b=>b.id==='w657987572');
    for(const patch of [{poly:[]},{lv:3},{mat:'brick'},{h:22},{roof:'hipped'}])
        assert.equal(baratiaGatePlan(visit.buildings.map(row=>b===row?{...b,...patch}:row),true),undefined);
});
