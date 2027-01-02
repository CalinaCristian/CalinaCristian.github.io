import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {loadSpot} from '../src/spots/index.js';
import {localAssets} from './spot-test-assets.mjs';
import {sourceBuildingProfile} from '../src/spots/source-buildings.js';
import {prepareStavropoleosBelfry} from '../src/spots/scenes/stavropoleos-belfry.js';
import {prepareTehnoimport} from '../src/spots/scenes/tehnoimport.js';
import {prepareDumitruRestaurants} from '../src/spots/scenes/dumitru-restaurants.js';

const data=JSON.parse(readFileSync(new URL('../data/spots/buc-old-town.json',import.meta.url),'utf8'));
const get=id=>data.buildings.find(b=>b.id===id);
const ctx=(...ids)=>({data:{id:data.id,ways:data.ways,pois:data.pois,
    buildings:ids.map(id=>structuredClone(get(id)))},skipBuildings:new Set()});
const bell=['w657432482','w1472656871','w1472434285'];
const shops=['w657436879','w1476179701','w1476179708','w1476179712'];

test('Stavropoleos keeps the mapped top, base and clay colour with a photographic rise estimate',()=>{
    const c=ctx(...bell),cap=c.data.buildings[1];
    const plan=prepareStavropoleosBelfry(c);
    assert.deepEqual(plan.ids,bell);
    assert.equal(plan.estimatedRise,2.8);
    const {profile,minHeight}=plan.build(()=>sourceBuildingProfile(c.data.buildings[1]));
    assert.deepEqual([minHeight,profile.eavesM,profile.totalM,profile.shape,cap.rc],[9,11.2,14,'dome','#824e28']);
    assert.equal(cap.roofH,undefined);
    assert.equal(c.data.buildings[1],cap);
    assert.throws(()=>plan.build(()=>{throw Error('test restore');}),/test restore/);
    assert.equal(c.data.buildings[1],cap);
    for(const patch of [{h:12},{minH:8},{roofH:2},{roofTags:{'roof:angle':60}},{rc:'#777777'}]){
        const changed=ctx(...bell);
        Object.assign(changed.data.buildings[1],patch);
        assert.equal(prepareStavropoleosBelfry(changed),undefined);
        assert.equal(changed.data.buildings[1].estimatedRoofRise,undefined);
    }
});

test('Dumitru restaurant fitting stops on a changed source, missing tenant or measured part',()=>{
    const c=ctx(...shops);
    assert.deepEqual(prepareDumitruRestaurants(c).ids,shops);
    assert.deepEqual(c.data.buildings.map(b=>b.estimatedHeight),[6.9,10.6,7,11]);
    assert.deepEqual(c.data.buildings.map(b=>b.poly),shops.map(id=>get(id).poly));
    for(const change of [
        c=>c.data.buildings[2].poly[1][0]+=.1,
        c=>c.data.buildings[3].h=12,
        c=>c.data.buildings[1].lv=2,
        c=>c.data.buildings[3].minLv=1,
        c=>c.skipBuildings.add(shops[0]),
        c=>c.data.pois=c.data.pois.filter(p=>p.id!=='n10775253395')
    ]){
        const v=ctx(...shops);
        change(v);
        assert.equal(prepareDumitruRestaurants(v),undefined);
        assert.ok(v.data.buildings.every(b=>b.estimatedHeight==null));
    }
    const v=ctx(...shops);
    v.data.ways=v.data.ways.filter(w=>w.id!=='w657436898');
    assert.equal(prepareDumitruRestaurants(v).gate,undefined);
});

test('Old Town reuses all seven prepared solids and one wall line and retains both 3D shopfronts',async t=>{
    localAssets(t);
    const spot=await loadSpot('old-town-lipscani',null,{data:structuredClone(data)});
    try{
        const {ctx,scene}=spot;
        assert.ok(ctx.extras.buildings.sourceGeometry.cacheHit);
        const vols=ctx.extras.buildings.geometryCache.volumes;
        for(const id of [...bell,...shops])assert.equal(vols.filter(x=>x.source===id).length,1,id);
        const assembly=ctx.extras.buildings.geometryCache.stats.assemblies.find(a=>a.source==='w1111594380');
        assert.deepEqual([assembly.mode,assembly.parts.length,assembly.coverage],['parts',10,1]);
        assert.equal(vols.some(v=>v.source===assembly.source),false);
        for(const source of assembly.parts){
            const part=vols.find(v=>v.source===source);
            assert.ok(Math.abs(part.roofTop-part.datum-get(source).h)<1e-5);
            assert.ok(part.surface.walls.some(edge=>edge.length),source);
        }
        assert.ok(scene.getObjectByName('tehnoimport:finish'));
        const cap=vols.find(x=>x.source===bell[1]);
        assert.equal(cap.minH,vols.find(x=>x.source===bell[0]).roofTop);
        assert.ok(Math.abs(cap.roofTop-cap.h-2.8)<.001);
        const line=ctx.colliders.filter(c=>c.wall && c.ax===-11.6 && c.bx===-21.1 && c.az===34.3 && c.bz===36);
        assert.equal(line.length,1);
        for(const id of ['n10775253395','n6638244685'])assert.ok(ctx.extras.fittedShopIds.has(id));
        for(const [group,ids,n]of [['stavropoleos-belfry',bell,2],['dumitru-restaurant',shops,3]]){
            const obj=scene.getObjectByName(group);
            assert.deepEqual(obj.userData.sourceIds,ids);
            assert.equal(obj.children.length,n);
            for(const m of obj.children)assert.equal(m.castShadow,false);
        }
        const panes=scene.getObjectByName('dumitru-restaurant:pp-shop');
        assert.equal((panes.geometry.index?.count??panes.geometry.attributes.position.count)/6,7);
    }finally{spot.dispose();}
});

test('Tehnoimport joins the two rounded parts within 25 mm and leaves newer coordinates alone',()=>{
    const scene=ctx('w1111594380',...Array.from({length:10},(_,i)=>'w11592089'+(32+i)));
    const a=scene.data.buildings[1],b=scene.data.buildings[7];
    const original=structuredClone(scene.data.buildings);
    const fit=prepareTehnoimport(scene);
    fit.build(()=>{
        const x=scene.data.buildings[1].poly[15];
        assert.equal(x,scene.data.buildings[7].poly[5]);
        assert.ok(7.1-x[0]>0 && 7.1-x[0]<.025);
        assert.equal(x[1],-290.3);
    });
    assert.deepEqual(scene.data.buildings,original);
    a.poly[15][1]+=.1;
    assert.equal(prepareTehnoimport(scene),undefined);
    a.poly[15][1]=-290.3;
    b.h=19;
    assert.equal(prepareTehnoimport(scene),undefined);
});
