import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { Raycaster, Vector3 } from '../vendor/three.module.min.js';
import { ringArea } from '../src/building-parts.js';
import { loadSpot } from '../src/spots/index.js';
import { sourceRecord, sourceHeroMembers } from '../src/spots/source-buildings.js';
import { prepareSplaiShop, prepareTonitzaCec, splaiFrontage } from '../src/spots/scenes/tonitza-cec.js';
import { streetWall } from '../src/spots/street-wall.js';
import { localAssets } from './spot-test-assets.mjs';

const file=new URL('../data/spots/buc-old-town.json',import.meta.url);
const data=JSON.parse(readFileSync(file));
const parent='w1477365468', shop='w657593239';
const byId=id=>data.buildings.find(b=>b.id===id);
const ids=sourceHeroMembers(data.buildings,new Set([parent]));
const group=data.buildings.filter(b=>ids.has(b.id) || b.id===shop);
function context(){
    return {data:{id:data.id,buildings:structuredClone(group)},skipBuildings:new Set(),exclude:[]};
}

test('The two Splai frontages defer independently to revised OSM heights, parts and vertex order',()=>{
    assert.equal(ids.size,25);
    for(const [prepare,id] of [[prepareTonitzaCec,parent],[prepareTonitzaCec,'w657593245'],[prepareSplaiShop,shop]]){
        assert.equal(typeof prepare(context()),'function');
        for(const edit of [b=>b.lv=2,b=>b.h=11,b=>b.poly.unshift(b.poly.pop()),b=>b.poly.reverse()]){
            const ctx=context();
            edit(ctx.data.buildings.find(b=>b.id===id));
            assert.equal(prepare(ctx),undefined);
            assert.equal(ctx.skipBuildings.size+ctx.exclude.length,0);
        }
        const held=context();
        held.skipBuildings.add(id);
        assert.equal(prepare(held),undefined);
    }
    const ctx=context();
    ctx.data.buildings=ctx.data.buildings.filter(b=>b.id!=='w657593256');
    assert.equal(prepareTonitzaCec(ctx),undefined);
    assert.equal(typeof prepareSplaiShop(ctx),'function');
});

test('Both sides of the parking entrance leave room for the mapped sidewalk and respect explicit road widths',()=>{
    const ways=['w665694970','w229477303','w781295489'].map(id=>structuredClone(data.ways.find(w=>w.id===id)));
    const setup=()=>({data:{ways},roadOpts:{detailWays:new Set(),width:w=>w===ways[2]?1.8:undefined}});
    const ctx=setup();
    splaiFrontage(ctx);
    assert.deepEqual(ways.map(w=>ctx.roadOpts.width(w)),[9.3,9.3,1.8]);
    assert.equal(ctx.roadOpts.detailWays.size,2);
    ways[1].width='10';
    const explicit=setup();
    splaiFrontage(explicit);
    assert.equal(explicit.roadOpts.detailWays.size,0);
    assert.equal(explicit.roadOpts.width(ways[1]),undefined);
});

for(const cache of [true,false])test('Old Town CEC has closed setbacks, four fluted piers and no duplicate shop shell, cache='+cache,async t=>{
    localAssets(t);
    const input=JSON.parse(readFileSync(file));
    if(!cache)delete input.buildingGeometry;
    const spot=await loadSpot('old-town-lipscani',null,{data:input});
    try{
        const {scene,ctx}=spot;
        assert.equal(!!ctx.extras.buildings.sourceGeometry.cacheHit,cache);
        const body=scene.getObjectByName('tonitza-cec');
        assert.equal(body.userData.source,parent);
        assert.deepEqual(new Set(body.userData.parts.map(v=>v.source)),ids);
        const solids=ctx.colliders.filter(v=>ids.has(v.source));
        assert.equal(solids.length,26);
        assert.ok(Math.abs(solids.reduce((a,v)=>a+Math.abs(ringArea(v.poly)),0)-ringArea(byId(parent).poly))<.001);
        const {datum}=sourceRecord(byId(parent),0,ctx.ground);
        assert.ok(Math.abs(Math.max(...solids.map(v=>v.y1))-datum-27.7)<1e-6);
        assert.ok(solids.find(v=>v.source==='w657593267').y0>datum+3,'walk underneath the canopy');
        const booth=ctx.colliders.filter(v=>v.source===shop);
        assert.equal(booth.length,1);
        assert.deepEqual(booth[0].poly,byId(shop).poly);
        assert.ok(Math.abs(booth[0].y1-sourceRecord(byId(shop),0,ctx.ground).datum-4.15)<1e-6);
        assert.equal(scene.getObjectByName('splai-shop:pp-shop').geometry.attributes.position.count,8);
        const detail=scene.getObjectByName('tonitza-cec-detail');
        assert.ok(scene.getObjectByName('tonitza-cec-detail:finish'));
        const wall=streetWall(null,byId('w657593245').poly[2],byId(parent).poly[28],datum);
        const probe=(x,d)=>{const [u,v]=wall.point(x,d);return new Vector3(u,datum+9,v);};
        detail.updateWorldMatrix(true,true);
        for(let k=1;k<=4;k++){
            const x=2+3.49*k, p=probe(x,2);
            const ray=new Raycaster(p,probe(x,0).sub(p).normalize(),0,1.2);
            assert.ok(ray.intersectObject(detail,true).length,'column '+k);
            ray.ray.origin.copy(probe(x+.97,2));
            assert.equal(ray.intersectObject(detail,true).length,0,'open recess '+k);
        }
    }finally{spot.dispose();}
});
