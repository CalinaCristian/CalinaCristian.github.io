import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { buildBuildingsLandmarks } from '../src/world-buildings.js';
import { buildExtrusion } from '../src/world-extrusion.js';
import { MeshBuilder, rgb } from '../src/geobuild.js';
import * as THREE from '../vendor/three.module.min.js';
import { ioanPiataPlan, ioanVisitPlan, drawIoanCourt } from '../src/ioan-piata.js';
import { prepareIoanPiata } from '../src/spots/scenes/ioan-piata.js';
import { WALL_TONES } from '../src/building-wall-tones.js';

const data = readDistrictData(new URL('../data/bucharest-unirii.bin.gz',import.meta.url));
const ctx = { city:{id:'bucharest'}, distId:'unirii', data, str:i=>data.strings[i]||'',
    nodeArr:[],trams:[],ribbons:[],boundarySupport:{report:{}},walls:[],tramGrades:{support:{at(){}}},
    coveredRoadModels:{useNativeRibbons(){},passages:new Map()},polyOnRibbon:()=>false,ribGrid:{each(){}},
    nearestEdge:()=>null,edgesInBox(){},inDistrictLL:()=>false,distCfg:{landmarks:[]} };
const built = await buildBuildingsLandmarks(ctx);
const plan=ioanPiataPlan(built.bRecs);
const rows=[...plan.members];
const solid=new MeshBuilder(true), collision=[];
const result=buildExtrusion({...ctx,...built,bRecs:rows,collision,wallTris:0,cellOf:()=>({solid})});
const mesh=new THREE.Mesh(solid.build(),new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));

test('Sfântul Ioan retains individual mapped supports and roof heights on a single mesh',()=>{
    assert.equal(plan.parts.size,22);
    assert.equal(plan.members.size,37);
    assert.equal(collision.length,21);
    for (const [id,b] of plan.parts) {
        if (id===plan.base.sourceId) continue;
        const c=collision.find(c=>c.sourceId===id);
        assert.equal(c.poly,b.ring);
        assert.deepEqual([c.y0,c.y1],[b.minH,b.h]);
    }
    const m=mesh.geometry;
    assert.equal(result.wallTris,m.index.count/3);
    assert.ok(result.wallTris<16000);
    assert.ok(m.attributes.position.array.every(Number.isFinite));
    const colours=new Set();
    for(let i=0;i<m.attributes.color.count;i++) colours.add(m.attributes.color.array.slice(i*3,i*3+3).join());
    for(const n of [46,47,49,50,51,52,53,54,55,56]) {
        const col=WALL_TONES['w14741426'+n];
        assert.ok(col && colours.has(rgb(col).join()),'missing measured face '+n);
    }
});

function probe(u,y,d,vertical=false){
    const p=plan.parts.get('w1474142648').ring;
    const [a,b]=[p[12],p[9]],l=Math.hypot(b[0]-a[0],b[1]-a[1]);
    const co=(b[0]-a[0])/l,si=(b[1]-a[1])/l;
    const origin=new THREE.Vector3((a[0]+b[0])/2+co*u-si*d,y,(a[1]+b[1])/2+si*u+co*d);
    const dir=vertical?new THREE.Vector3(0,-1,0):new THREE.Vector3(si,0,-co);
    return new THREE.Raycaster(origin,dir).intersectObject(mesh,false)[0]?.distance ?? Infinity;
}

test('Sfântul Ioan has three hollow arches with the central doorway behind the columns',()=>{
    for(const u of [-1.86,0,1.86]) {
        const d=probe(u,3,4);
        assert.ok(d>3.5 && d<4.1, 'arch blocked at '+u+' with distance '+d);
    }
    for (const u of [-2.87,-1.06,1.06,2.87]) assert.ok(probe(u,3,4)<2.2);
    assert.ok(probe(0,5.85,4)<2.2);
});

test('The iron ramp has one continuous slope next to the six individual treads',()=>{
    const ramp=[],steps=[];
    for(let i=0;i<24;i++){
        // At 2.12 m the closed side gate crosses above the top of the ramp.
        const d=3.57-i*.061;
        ramp.push(2.5-probe(1.9,2.5,d,true));
        steps.push(2.5-probe(-.1,2.5,d,true));
    }
    assert.equal(new Set(steps.map(h=>h.toFixed(3))).size,6);
    for(let i=1;i<24;i++) assert.ok(Math.abs(ramp[i]-ramp[i-1]-.0435)<.001);
    assert.ok(2.5-probe(1.9,2.5,2.121,true)>2, 'side gate at the landing');
});

test('An altered Unirii source or a missing component falls back to the ordinary assembly',()=>{
    const replace=(change)=>rows.map(b=>b.sourceId==='w1474142656'?{...b,...change}:b);
    assert.equal(ioanPiataPlan(replace({h:1.4})),undefined);
    assert.equal(ioanPiataPlan(replace({ring:[]})),undefined);
    assert.equal(ioanPiataPlan(replace({roofProfile:{originalOSM:{}}})),undefined);
    assert.equal(ioanPiataPlan(rows.filter(b=>b.sourceId!=='w1474142656')),undefined);
    assert.equal(ioanPiataPlan(replace({overlapCutBy:[-1]})),undefined);
});

const visit=JSON.parse(readFileSync(new URL('../data/spots/buc-old-town.json',import.meta.url)));
test('Old Town keeps its ten exact outlines while restoring twelve OSM details from Unirii',()=>{
    const restored=ioanVisitPlan(visit);
    assert.equal(restored.parts.size,22);
    assert.equal(restored.ids.length,10);
    for (const [id,b] of restored.parts) {
        if (restored.byId.has(id)) assert.equal(b.ring,restored.byId.get(id).poly);
        const orig=plan.parts.get(id);
        assert.deepEqual([b.h,b.minH],[orig.h,orig.minH]);
        for (const [x,z] of b.ring) assert.ok(orig.ring.some(([u,v])=>
            Math.hypot(x-(u/79494.71453776045+.0095)*79622.95,z-(v/111132+.0016)*111120.67)<.071));
    }
    const meshes=[],skipBuildings=new Set(), colliders=[];
    const ctx={data:visit,skipBuildings,colliders,exclude:[],ground:{heightAt:(x,z)=>x*.003-z*.006},
        add:m=>meshes.push(m),painter:{poly(){}}};
    const finish=prepareIoanPiata(ctx);
    assert.deepEqual(skipBuildings,new Set(restored.ids));
    assert.equal(prepareIoanPiata(ctx),undefined);
    finish();
    assert.equal(meshes.length,1);
    const mesh=meshes[0];
    assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite));
    assert.ok(mesh.geometry.index.count/3<18000);
    assert.equal(colliders.filter(c=>c.kind==='gate').length,1);
    assert.equal(colliders.length,22);
    assert.equal(colliders.find(c=>c.source==='w1474143053').y0,mesh.position.y+5);
    mesh.geometry.dispose();
    mesh.material.dispose();
});

test('The forecourt leaves the right side open in both projections and rejects road conflicts',()=>{
    for(const input of [plan,ioanVisitPlan(visit)]) {
        const m=new MeshBuilder(), [a,b]=input.court.front;
        const gate=drawIoanCourt(m,input);
        assert.ok(Math.hypot(b[0]-a[0],b[1]-a[1])-gate.hw*2>3.85);
        const n=m.ic;
        assert.equal(drawIoanCourt(m,input,undefined,()=>true),undefined);
        assert.equal(m.ic,n);
    }
});

test('Changed or incomplete Old Town source data stays with the regular renderer',()=>{
    const edit=patch=>({...visit,buildings:visit.buildings.map(b=>b.id==='w1474142642'?{...b,...patch}:b)});
    for (const patch of [{h:10},{roof:'flat'},{poly:[]},{roofH:1},{holes:[[]]},{part:false}])
        assert.equal(ioanVisitPlan(edit(patch)),undefined);
    assert.equal(ioanVisitPlan({...visit,buildings:visit.buildings.filter(b=>b.id!=='w1474142648')}),undefined);
    assert.equal(ioanVisitPlan({...visit,origin:{...visit.origin,lon:26.1}}),undefined);
});
