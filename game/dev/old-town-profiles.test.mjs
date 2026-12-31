import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyBuildingReview } from '../src/building-review.js';
import { validRoofProfile } from '../src/building-roofs.js';
import { projector } from '../src/cities.js';
import { OLD_TOWN_PROFILES } from '../src/spots/old-town-profiles.js';
import { sourceBuildingProfile } from '../src/spots/source-buildings.js';
import { spotHeightData } from '../src/spots/wall-review.js';
import { Group, Raycaster, Vector3 } from '../vendor/three.module.min.js';
import { polyArea } from '../src/spots/kit.js';
import { prepareTonitza } from '../src/spots/scenes/tonitza.js';
import { localAssets } from './spot-test-assets.mjs';
import { addBratianu } from '../src/spots/scenes/bratianu-east.js';
import { francezaNine } from '../src/spots/scenes/franceza-nine.js';
import { SHAWARMA } from '../src/shop-furniture.js';

const raw=JSON.parse(readFileSync(new URL('../data/spots/buc-old-town.json',import.meta.url)));
const sites=Object.entries(OLD_TOWN_PROFILES);
const town=spotHeightData(raw);
const key='bucharest-unirii';
const district=readDistrictData(new URL('../data/'+key+'.bin.gz',import.meta.url));
const source=district.buildingSourceTags;
function drive(id,d=district) {
    const i=d.buildingIds.indexOf(id), b=d.buildings[i];
    return {sourceId:id, levels:b[6], h:d.buildingDimensions[i]?.[0]??b[1]/10,
        heightSourceCode:d.buildingInfo[i*5+4], roofProfile:structuredClone(d.buildingRoofProfiles[i])};
}
const boulevard={
    w229432024:9, w658267320:10, w658273535:3, w1448367604:8,
    w1473257050:6, w1524375502:10, w1544405222:8,
};

test('the surveyed heights apply to the same mapped rings in the walk and drive',()=>{
    assert.equal(sites.length,72);
    const {origin,projection}=raw;
    const local=projector({lat0:origin.lat,lon0:origin.lon,mPerLat:projection.mLat,mPerLon:projection.mLon});
    const project=projector(district.proj);
    const bRecs=sites.map(([id])=>drive(id));
    applyBuildingReview({key,bRecs,buildingSourceTags:source});
    for(const b of bRecs) {
        const id=b.sourceId, spec=OLD_TOWN_PROFILES[id], p=b.roofProfile;
        const v=town.buildings.find(t=>t.id===id);
        const points=district.buildingFootprints[district.buildingIds.indexOf(id)];
        assert.equal(points.length,v.poly.length,id);
        for(const pt of v.poly) {
            const {lat,lon}=local.inverse(...pt),{x,z}=project(lat,lon);
            assert.ok(points.some(([u,w])=>Math.hypot(u-x,w-z)<.076),id);
        }
        const {profile}=sourceBuildingProfile(v);
        assert.equal(v.reviewedFloors,spec.floors,id);
        assert.deepEqual([b.h,b.levels,p.shape,p.totalM,p.heightSource],
            [v.estimatedHeight, boulevard[id]??v.reviewedFloors,profile.shape,spec.h,'ARCEN inventory estimate'],id);
        assert.ok(Math.abs(p.riseM-profile.riseM)<.006,id);
        assert.ok(validRoofProfile(p,b.h),id);
    }
});

test('do not transfer a survey to a changed parcel, a measured building or a measured part',()=>{
    for(const [id,spec] of sites) {
        const src=raw.buildings.find(b=>b.id===id);
        for(const extra of [{h:9},{lv:2},{minH:1},{roofH:2},{roofTags:{'roof:height':'3'}},
            {estimatedHeight:9},{poly:src.poly.slice(1)}]) {
            const subject={...src,...extra};
            const data={id:raw.id,buildings:[subject]};
            assert.equal(spotHeightData(data),data,id);
        }
        if(spec.parts) {
            const parts=spec.parts.map(k=>raw.buildings.find(b=>b.id===k));
            const data={id:raw.id,buildings:[src,{...parts[0],lv:4},...parts.slice(1)]};
            assert.equal(spotHeightData(data),data,id);
        }
    }
});

test('Romanian floor shorthand is decoded once and preserves numeric OSM and roof inputs',()=>{
    for(const id of Object.keys(boulevard)) {
        const b=drive(id), original=structuredClone(b.roofProfile.raw);
        const apply=()=>applyBuildingReview({key,bRecs:[b],buildingSourceTags:source});
        apply();
        const copy=structuredClone(b);
        apply();
        assert.deepEqual(b,copy,id);
        assert.deepEqual(b.roofProfile.raw,original,id);
        for(const field of ['building:levels','height','roof:height','roof:levels','min_height','roof:shape']) {
            for(const where of ['originalOSM','raw','supplement']) {
                const record=drive(id), tags={[field]:field==='roof:shape'?'gabled':'2'};
                if(where!=='supplement')Object.assign(record.roofProfile[where],tags);
                const before=structuredClone(record);
                applyBuildingReview({key,bRecs:[record],buildingSourceTags:where==='supplement'?{[id]:tags}:source});
                assert.deepEqual(record.roofProfile,before.roofProfile,id);
                assert.equal(record.h,before.h,id);
                assert.equal(record.levels,before.levels,id);
            }
        }
    }
    const romana='bucharest-romana';
    const d=readDistrictData(new URL('../data/'+romana+'.bin.gz',import.meta.url));
    const bRecs=['w160265191','w1416156501','r14317768'].map(id=>drive(id,d));
    applyBuildingReview({key:romana,bRecs,buildingSourceTags:d.buildingSourceTags});
    assert.deepEqual(bRecs.map(b=>b.levels),[4,4,5]);
    assert.equal(bRecs[2].h,18);
    const pod=drive('w230288960');
    applyBuildingReview({key,bRecs:[pod]});
    assert.equal(pod.levels,5);
    assert.ok(Math.abs(pod.roofProfile.eavesM-16)<1e-6);
});

test('Franceză 9 fits the surveyed wall only and drops its detail in distant views',t=>{
    localAssets(t);
    const id='w657568241', b=town.buildings.find(b=>b.id===id);
    const v=town.buildingGeometry.volumes.find(v=>v.source===id);
    const scene=new Group(), camera=new Group(), updates=[];
    function build(building,volume=v) {
        const extras={buildings:{geometryCache:{volumes:[volume]}}};
        francezaNine({data:{buildings:[building]},scene,extras,skipBuildings:new Set(),
            add:g=>scene.add(g),onUpdate:fn=>updates.push(fn)});
        assert.equal(extras.shopBays,undefined);
    }
    build({...b,h:17});
    build({...b,poly:b.poly.slice(1)});
    build(b,{...v,roofTop:v.datum+7.2});
    assert.equal(scene.children.length,0);
    build(b);
    const g=scene.getObjectByName('franceza-nine');
    assert.equal(g.children.length,2);
    assert.equal(updates.length,1);
    let triangles=0;
    for(const m of g.children) {
        assert.ok(m.geometry.attributes.position.array.every(Number.isFinite));
        triangles+=m.geometry.index.count/3;
    }
    assert.ok(triangles>0 && triangles<=4000);
    for(const [x,z,visible] of [[-36,103,true],[310,-80,false],[-5,118,true]]) {
        camera.position.set(x,1.65,z);
        updates[0](.016,{camera});
        assert.equal(g.visible,visible);
    }
});

test('Tonitza keeps the residential gates, low wing and upper oriel apart from the three bar openings',t=>{
    localAssets(t);
    const scene=new Group(), camera=new Group(), updates=[], boxes=[], polys=[], extras={};
    const ctx={scene,data:town,extras,skipBuildings:new Set(),ground:{heightAt:()=>0},add:g=>scene.add(g),
        circle:()=>{},box:(...b)=>boxes.push(b),poly:(p,o)=>polys.push({p,...o}),onUpdate:f=>updates.push(f)};
    const plan=prepareTonitza(ctx), home='w1456412452', bar='w657648664', rear='w657642920';
    const read=id=>ctx.data.buildings.find(b=>b.id===id);
    const original=read(home).poly;
    assert.deepEqual(plan.ids,[bar,home,rear]);
    let main;
    plan.build(()=>{
        main=read(home).poly;
        for(const id of [home,bar])for(const part of OLD_TOWN_PROFILES[id].parts){
            const v=town.buildingGeometry.volumes.find(v=>v.source===part);
            assert.ok(Math.abs(v.roofTop-v.datum-read(part).estimatedHeight)<.001);
            assert.ok(read(part).estimatedHeight<(id===home?3:4.5));
        }
    });
    assert.equal(ctx.data,town);
    assert.throws(()=>plan.build(()=>{throw Error('fixture')}),/fixture/);
    assert.equal(ctx.data,town);
    const signs=[{source:'n6943415085'}];
    plan.finish(signs);
    assert.equal(signs.filter(s=>s.source==='n6943415085').length,1);
    assert.deepEqual(extras.shopBays.map(b=>b.mappedLayout),[3,13,15]);
    assert.ok(extras.shopBays.every(b=>b.slot===3 && b.framed));
    assert.equal(boxes.filter(b=>b[5].kind==='tonitza-gates').length,1);
    assert.equal(polys.length,1);
    assert.equal(polys[0].source,home);
    assert.equal(read(home).poly,original);
    const area=p=>Math.abs(polyArea(p));
    const overhang=[...original.slice(17),original[0]];
    assert.ok(Math.abs(area(main)+area(polys[0].p)+area(overhang)-area(original))<.0001);
    const wing=scene.getObjectByName('tonitza-wing'),g=scene.getObjectByName('tonitza');
    const ray=new Raycaster(new Vector3(-142,10,124),new Vector3(0,-1,0));
    const roof=ray.intersectObject(wing);
    assert.equal(roof.length,1);
    assert.ok(roof[0].point.y>3 && roof[0].point.y<4);
    assert.ok(g.children.reduce((n,m)=>n+m.geometry.index.count/3,0)<7500);
    for(const [x,z,near] of [[-160,134,true],[250,0,false]]){
        camera.position.set(x,2,z);
        updates[0](.016,{camera});
        assert.equal(g.visible,near);
        assert.ok(wing.visible);
    }
    for(const patch of [{h:15},{lv:4},{minH:1},{poly:original.slice(1)}]){
        const data={...town,buildings:town.buildings.map(b=>b.id===home?{...b,...patch}:b)};
        assert.ok(!prepareTonitza({...ctx,data}).ids.includes(home));
    }
});

test('Brătianu has six mapped tenants, one grill per kebab shop and separate near groups',t=>{
    localAssets(t);
    const scene=new Group(), camera=new Group(), updates=[];
    const extras={buildings:{geometryCache:town.buildingGeometry}};
    addBratianu({data:town,scene,extras,add:g=>scene.add(g),ground:{heightAt:()=>0},
        skipBuildings:new Set(),onRoad:()=>false,onUpdate:fn=>updates.push(fn)});
    assert.deepEqual([...extras.fittedShopIds].sort(),['n10038068865','n13564793220','n13618974835',
        'n13618974836','n13618974838','n2871189531']);
    assert.equal(extras.shopBays.filter(b=>b.mappedLayout===SHAWARMA).length,2);
    const north=scene.getObjectByName('bratianu-12-14'), south=scene.getObjectByName('bratianu-44');
    assert.deepEqual(north.userData.ids,['w1473257050','w658273535']);
    assert.deepEqual(south.userData.ids,['w1544405222']);
    for(const [x,z,a,b] of [[318,-200,true,false],[340,160,false,true],[10,0,false,false]]) {
        camera.position.set(x,2,z);
        updates.forEach(fn=>fn(.016,{camera}));
        assert.deepEqual([north.visible,south.visible],[a,b]);
    }
    for(const g of [north,south]) {
        let triangles=0;
        for(const m of g.children) {
            assert.ok(m.geometry.attributes.position.array.every(Number.isFinite));
            triangles+=m.geometry.index.count/3;
        }
        assert.ok(triangles<13000,triangles+' triangles');
        assert.ok(g.children.length<=4);
    }
});
