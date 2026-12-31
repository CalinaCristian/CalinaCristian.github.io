import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Group, Raycaster, Vector3 } from '../vendor/three.module.min.js';
import { loadSpot } from '../src/spots/index.js';
import { inPoly } from '../src/spots/kit.js';
import { spotHeightData } from '../src/spots/wall-review.js';
import { shopPaneMaterial } from '../src/spots/shop-pane.js';
import { preparePasajulFrancez } from '../src/spots/scenes/pasajul-francez.js';
import { localAssets } from './spot-test-assets.mjs';

const read=()=>JSON.parse(readFileSync(new URL('../data/spots/buc-old-town.json',import.meta.url)));
const ids=new Set(['w658197284','w658197283','w658204330']);

test('The photographed passage requires the right footprint, roof, use and storeys',()=>{
    const data=spotHeightData(read());
    const plan=(buildings,pois=data.pois)=>preparePasajulFrancez({data:{id:data.id,buildings,pois},skipBuildings:new Set()});
    assert.deepEqual(plan(data.buildings).fitted,ids);
    for(const b of data.buildings.filter(b=>ids.has(b.id))){
        const poly=b.poly.map(([x,z],i)=>[x+(i===1?.15:0),z]);
        for(const change of [{poly},{k:'office'},{part:true},{hasParts:true},{h:7},{lv:3},{minH:1},
            {estimatedHeight:6},{roof:'gabled'},{c:'#edcabe'},{mat:'concrete'}]){
            assert.equal(plan([{...b,...change}]).fitted.size,0,b.id);
        }
        const [x,z]=b.poly.reduce(([a,c],[u,v])=>[a+u/b.poly.length,c+v/b.poly.length],[0,0]);
        assert.equal(plan([b],[{x,z,shop:'books'}]).fitted.size,0,b.id);
    }
});

test('The two food businesses have separate 3D interiors, the barred front stays closed',t=>{
    localAssets(t);
    const data=spotHeightData(read()), root=new Group(), camera=new Group();
    const lamp={x:206.06,z:77.829}, surveyed={x:206.08,z:77.86};
    data.furniture.street_lamp.push([surveyed.x,surveyed.z]);
    let update;
    const ctx={data,skipBuildings:new Set(),extras:{buildings:{geometryCache:data.buildingGeometry}},
        lampPoints:[lamp,surveyed],add:o=>root.add(o),onUpdate:fn=>{update=fn;}};
    preparePasajulFrancez(ctx).finish();
    const group=root.getObjectByName('pasajul-francez');
    assert.equal(group.children.length,3);
    assert.ok(group.children.reduce((n,m)=>n+m.geometry.index.count/3,0)<5500);
    assert.deepEqual(surveyed,{x:206.08,z:77.86});
    assert.ok(Math.hypot(lamp.x-206.1,lamp.z-77.5)>2);
    assert.equal(ctx.extras.shopBays.length,12);
    for(const [id,count] of [['w658197284',4],['w658197283',0],['w658204330',8]]){
        const {poly}=data.buildings.find(b=>b.id===id);
        const bays=ctx.extras.shopBays.filter(b=>inPoly(b.x-.32*Math.sin(b.yaw),b.z-.32*Math.cos(b.yaw),poly));
        assert.equal(bays.length,count,id);
        for(const bay of bays){
            assert.ok(!inPoly(bay.x,bay.z,poly) && bay.width>1 && bay.height>1.52 && bay.fixedLayout);
        }
        assert.ok(new Set(bays.map(b=>b.mappedLayout)).size>=Math.min(4,count));
    }
    for(const near of [false,true]){
        camera.position.set(near?245:600,2,25);
        update(.016,{camera});
        for(const m of group.children)assert.equal(m.visible,near||m.material===shopPaneMaterial());
    }
});

test('Both pitches of the broken pediment face the street, and the original OSM solids still block entry',async t=>{
    localAssets(t);
    const data=read(), visit=await loadSpot('old-town-lipscani',null,{data});
    try{
        const {ctx,scene}=visit, built=ctx.extras.buildings;
        assert.ok(built.sourceGeometry.cacheHit);
        assert.equal(built.geometryCache,data.buildingGeometry);
        const group=scene.getObjectByName('pasajul-francez');
        assert.ok(group.userData.noFloor);
        assert.deepEqual(new Set(group.userData.fronts),ids);
        for(const id of ids)assert.ok(built.colliders.some(c=>c.sources?.includes(id)),id);
        const v=built.geometryCache.volumes.find(v=>v.source==='w658197283');
        const [a,b]=data.buildings.find(b=>b.id===v.source).poly.slice(1,3);
        const axis=new Vector3(a[0]-b[0],0,a[1]-b[1]).normalize();
        const normal=new Vector3(-axis.z,0,axis.x);
        const top=new Vector3((a[0]+b[0])/2,v.h+.73,(a[1]+b[1])/2);
        group.updateMatrixWorld(true);
        for(const x of [-.617,.617]){
            const origin=top.clone().addScaledVector(axis,x).addScaledVector(normal,2);
            const hit=new Raycaster(origin,normal.clone().negate(),0,2).intersectObject(group)[0];
            assert.ok(hit && Math.abs(hit.distance-1.747)<.002);
        }
    }finally{visit.dispose();}
});
