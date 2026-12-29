import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Group } from '../vendor/three.module.min.js';
import { loadSpot } from '../src/spots/index.js';
import { inPoly } from '../src/spots/kit.js';
import { prepareCovaci } from '../src/spots/scenes/covaci-corner.js';
import { shopPaneMaterial } from '../src/spots/shop-pane.js';
import { spotHeightData } from '../src/spots/wall-review.js';
import { localAssets } from './spot-test-assets.mjs';

const read=()=>JSON.parse(readFileSync(new URL('../data/spots/buc-old-town.json',import.meta.url)));
const heights={w658220781:4,w658220790:10,w658220784:10,w658204352:13,w658204355:22,w658204358:7};
const ids=new Set(Object.keys(heights));

test('Covaci trim requires original street faces and reviewed profiles',()=>{
    const data=spotHeightData(read());
    const plan=(buildings,pois=data.pois)=>prepareCovaci({data:{id:data.id,buildings,pois},skipBuildings:new Set()});
    assert.deepEqual(plan(data.buildings).fitted,ids);
    for(const b of data.buildings.filter(b=>ids.has(b.id))){
        const poly=b.poly.map(([x,z],i)=>[x+(i===1?.15:0),z]);
        for(const change of [{poly},{k:'office'},{part:true},{hasParts:!b.hasParts},{h:7},{lv:3},{minH:1},
            {estimatedHeight:6},{reviewedFloors:8},{estimatedRoof:'flat'},{c:'#edcabe'},{mat:'concrete'}]){
            const p=plan([{...b,...change}]);
            assert.equal(p.fitted.size,0,b.id);
            assert.deepEqual(p.openings,[]);
        }
    }
    const moved=plan(data.buildings,data.pois.map(p=>({...p,x:0,z:0})));
    for(const id of ['w658220781','w658204355','w658204358','w658220784'])assert.ok(!moved.fitted.has(id));
    assert.deepEqual(moved.openings,[]);
});

test('Covaci retains opaque thresholds at distance and varies the fittings across the four shops',t=>{
    localAssets(t);
    const data=spotHeightData(read()), camera=new Group(), root=new Group();
    let update;
    const ctx={data,skipBuildings:new Set(),extras:{buildings:{geometryCache:data.buildingGeometry}},
        add:o=>root.add(o),onUpdate:fn=>{update=fn;}};
    const plan=prepareCovaci(ctx);
    assert.deepEqual(new Set(plan.openings.map(o=>o.source)),new Set(['w658204355','w658220784']));
    plan.finish([]);
    const group=root.getObjectByName('covaci-corner');
    assert.deepEqual(new Set(group.userData.fronts),ids);
    assert.equal(group.children.length,3);
    assert.ok(group.children.reduce((n,m)=>n+m.geometry.index.count/3,0)<6500);
    assert.equal(ctx.extras.shopBays.length,26);
    for(const [id,count] of [['w658220781',14],['w658204355',3],['w658204358',4],['w658220784',5]]){
        const {poly}=data.buildings.find(b=>b.id===id);
        const bays=ctx.extras.shopBays.filter(b=>inPoly(b.x-.4*Math.sin(b.yaw), b.z-.4*Math.cos(b.yaw),poly));
        assert.equal(bays.length,count,id);
        for(const b of bays)assert.ok(b.slot===(id==='w658220784'?7:6) && b.width>.89 && b.height>1.31 && !inPoly(b.x,b.z,poly));
        for(let i=1;i<bays.length;i++)assert.notEqual(bays[i].mappedLayout,bays[i-1].mappedLayout);
    }
    for(const near of [false,true]){
        camera.position.set(near?260:700,2,95);
        update(.016,{camera});
        for(const m of group.children){
            assert.ok(Number.isFinite(m.geometry.boundingSphere.radius));
            assert.equal(m.visible,near||m.material===shopPaneMaterial());
        }
    }
});

test('Șepcari retains baked source volumes, original labels and one sign for each tenant',async t=>{
    localAssets(t);
    const data=read(), visit=await loadSpot('old-town-lipscani',null,{data});
    try{
        const {ctx,scene}=visit, built=ctx.extras.buildings;
        assert.ok(built.sourceGeometry.cacheHit);
        assert.equal(built.geometryCache,data.buildingGeometry);
        assert.ok(scene.getObjectByName('covaci-corner').userData.noFloor);
        for(const [id,h] of Object.entries(heights)){
            const v=built.geometryCache.volumes.find(v=>v.source===id);
            assert.ok(Math.abs(v.roofTop-v.datum-h)<.001);
            const solids=built.colliders.filter(c=>c.sources?.includes(id));
            assert.ok(solids.length,id);
        }
        const signs=ctx.extras.outerVenueSigns.signs;
        for(const id of ['n7613013081','n6164079125','n3414077420','n10778202974','n9999044807']){
            const matches=signs.filter(s=>s.source===id);
            assert.equal(matches.length,1,id);
            assert.equal(matches[0].text,data.pois.find(p=>p.id===id).name);
        }
        assert.equal(data.buildings.find(b=>b.id==='w658204352').tourism,'hotel');
        const board=signs.find(s=>s.source==='w658204352');
        const hotel=data.buildings.find(b=>b.id==='w658204355');
        assert.ok(inPoly(board.x-1.1*Math.sin(board.yaw),board.z-1.1*Math.cos(board.yaw),hotel.poly));
        for(const id of ['n6164079125','n10778202974','n3414077420']){
            assert.ok(!ctx.extras.mixedShops.some(s=>s.id===id));
        }
    }finally{visit.dispose();}
});
