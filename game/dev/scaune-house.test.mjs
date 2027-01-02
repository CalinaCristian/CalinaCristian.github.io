import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { buildBuildingsLandmarks } from '../src/world-buildings.js';
import { buildExtrusion } from '../src/world-extrusion.js';
import { MeshBuilder, rgb } from '../src/geobuild.js';
import { ringArea, footprintCoverage } from '../src/building-parts.js';
import { SCAUNE_ID, SCAUNE_HEIGHT, scauneVisitFits, scauneDrivePlan, emitScauneHouse, scauneVolumes } from '../src/scaune-house.js';

const buildings = JSON.parse(readFileSync(new URL('../data/spots/buc-old-town.json',import.meta.url))).buildings;
const visit = buildings.find(b=>b.id===SCAUNE_ID);
const data = readDistrictData(new URL('../data/bucharest-unirii.bin.gz',import.meta.url));
const ctx = { city:{id:'bucharest'}, distId:'unirii', data, str:i=>data.strings[i]||'',
    nodeArr:[],trams:[],ribbons:[],boundarySupport:{report:{}},walls:[],tramGrades:{support:{at(){}}},
    coveredRoadModels:{useNativeRibbons(){},passages:new Map()},polyOnRibbon:()=>false,ribGrid:{each(){}},
    nearestEdge:()=>null,edgesInBox(){},inDistrictLL:()=>false,distCfg:{landmarks:[]} };
const built = await buildBuildingsLandmarks(ctx);
const rows = built.bRecs.filter(b=>/^w118220462[3-8]$/.test(b.sourceId));
const drive = rows.find(b=>b.sourceId===SCAUNE_ID && b.derivedFrom==null);

function measure(m,ring,bottom) {
    const [main,annex] = scauneVolumes(ring);
    const cov = footprintCoverage(ring,[main.ring,annex.ring]);
    assert.ok(cov.uncovered<1e-6 && cov.outside<1e-6);
    const area = r=>Math.abs(ringArea(r));
    assert.ok(Math.abs(area(main.ring)+area(annex.ring)-area(ring))<1e-6);
    assert.deepEqual([main.top,annex.top],[13,3]);
    const mesh=m.build(), points=mesh.attributes.position, normals=mesh.attributes.normal;
    assert.equal(mesh.boundingBox.max.y,SCAUNE_HEIGHT);
    assert.equal(mesh.boundingBox.min.y,bottom);
    assert.ok(mesh.index.count/3<3600);
    const rgbAt=i=>mesh.attributes.color.array.slice(3*i,3*i+3).join();
    const roof=rgb('#904b3d').join(), faces=new Set();
    let projected=0;
    for (let i=0;i<mesh.index.count;i+=3) {
        const ids=mesh.index.array.slice(i,i+3);
        const positions=Array.from(ids,id=>[points.getX(id),points.getY(id),points.getZ(id)]);
        assert.ok(positions.flat().every(Number.isFinite));
        const key=positions.map(v=>v.join()).sort().join('|');
        assert.ok(!faces.has(key),'duplicate face '+key);
        faces.add(key);
        const [a,b,c]=positions, normal=normals.getY(ids[0]);
        const twice=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]);
        if (rgbAt(ids[0])===roof && normal>.01 && normal<.99999) {
            assert.ok(twice>0);
            projected+=twice/2;
        }
    }
    assert.ok(Math.abs(projected-area(main.ring))<.01,'roof coverage '+projected+' vs '+area(main.ring));
}

test('Scaune 4 replaces the clipped drive members once without modifying OSM heights',()=>{
    const selected=scauneDrivePlan(built.bRecs);
    assert.equal(selected.base,drive);
    assert.deepEqual([...selected.members],rows);
    assert.ok(rows.some(b=>b.overlapCut));
    const source=rows.filter(b=>b.derivedFrom==null && b.roofProfile?.heightSource==='OSM height');
    const heights=()=>source.map(b=>[b.sourceId,b.h]);
    const expected=[['w1182204624',3],['w1182204627',1],['w1182204628',3]];
    assert.deepEqual(heights(),expected);
    const solid=new MeshBuilder(true),collision=[];
    const result=buildExtrusion({...ctx,...built,bRecs:rows,collision,wallTris:0,cellOf:()=>({solid})});
    assert.equal(result.wallTris,solid.ic/3);
    assert.equal(collision.length,2);
    assert.deepEqual(collision.map(c=>({ring:c.poly,top:c.h})),scauneVolumes(drive.ring));
    for(const c of collision) for(const [x,z] of c.poly) assert.ok(Math.hypot(x-c.x,z-c.z)<=c.r+1e-6);
    assert.deepEqual(heights(),expected);
    measure(solid,drive.ring,0);
});

test('Old Town uses the same complete roof and the mapped low rear extension',()=>{
    assert.ok(scauneVisitFits(buildings));
    const m=new MeshBuilder();
    assert.equal(emitScauneHouse(m,visit.poly,-.625),true);
    measure(m,visit.poly,-.625);
    assert.deepEqual(scauneVolumes(visit.poly)[1].ring,buildings.find(b=>b.id==='w1182204624').poly);
});

test('drift in membership, measured height, assembly, clipping or projection restores default rendering',()=>{
    const replace=(id,change)=>rows.map(b=>b.sourceId===id && b.derivedFrom==null?{...b,...change}:b);
    assert.equal(scauneDrivePlan(replace('w1182204625',{h:8})),undefined);
    assert.equal(scauneDrivePlan(replace(SCAUNE_ID,{assemblyParts:[]})),undefined);
    assert.equal(scauneDrivePlan(rows.filter(b=>b.sourceId!=='w1182204626')),undefined);
    assert.equal(scauneDrivePlan(replace('w1182204628',{overlapCutBy:[1]})),undefined);
    const drift=visit.poly.map(([x,z],i)=>[x+(i===7?.1:0),z]);
    const m=new MeshBuilder();
    assert.equal(emitScauneHouse(m,drift),false);
    assert.equal(m.ic,0);
    assert.deepEqual(scauneVolumes(drift),[]);
    for(const change of [{poly:drift},{h:12},{roof:'flat'}])
        assert.equal(scauneVisitFits(buildings.map(b=>b===visit?{...b,...change}:b)),false);
    assert.equal(scauneVisitFits([...buildings,{id:'w1182204626'}]),false);
    assert.equal(scauneVisitFits(buildings.filter(b=>b.id!=='w1182204627')),false);
});
