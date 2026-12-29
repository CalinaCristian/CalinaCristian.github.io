import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Vector3 } from '../vendor/three.module.min.js';
import { localAssets } from './spot-test-assets.mjs';
import { carriagewayTest } from '../src/spots/osm.js';
import { SABINELOR } from '../src/spots/sabinelor-profiles.js';
import { spotHeightData } from '../src/spots/wall-review.js';
import { addSabinelor } from '../src/spots/scenes/sabinelor.js';

const raw=JSON.parse(readFileSync(new URL('../data/spots/buc-parliament.json',import.meta.url)));
const data=spotHeightData(raw), cache=data.buildingGeometry, onRoad=carriagewayTest(data);
const id='w396908807', nursery=data.buildings.find(b=>b.id===id);
function draw(input=data,geometryCache=cache,skipBuildings=new Set(),road=onRoad){
    const solids=[],groups=[];
    addSabinelor({data:input,extras:{buildings:{geometryCache}},skipBuildings,
        ground:{heightAt:()=>14.42},onRoad:road,add:g=>groups.push(g),poly:(p,opts)=>solids.push({p,opts})});
    assert.ok(groups.length<=1);
    return {group:groups[0],solids};
}

test('Sabinelor profiles leave the OSM rings intact and agree with the shipped roof heights',()=>{
    const expected=[2,1,1,1,2,2,1,1,2,1,1];
    assert.deepEqual(Object.keys(SABINELOR).map(k=>{
        const b=data.buildings.find(b=>b.id===k), source=raw.buildings.find(b=>b.id===k);
        assert.equal(b.poly,source.poly);
        assert.equal(source.estimatedHeight,undefined);
        const [v,...others]=cache.volumes.filter(q=>q.source===k);
        assert.equal(others.length,0);
        assert.ok(Math.abs(v.roofTop-v.datum-b.estimatedHeight)<.001 && v.roofTop>v.h);
        return b.reviewedFloors;
    }),expected);
    const original=raw.buildings.find(b=>b.id===id);
    for(const patch of [{k:'house'},{lv:3},{h:11},{roof:'flat'},{estimatedRoof:'gabled'},
        {hasParts:true},{shop:'books'},{part:true},{poly:original.poly.slice(1)}]){
        const copy={...original,...patch};
        assert.equal(spotHeightData({id:raw.id,buildings:[copy]}).buildings[0],copy);
    }
});

test('Sabinelor uses two static batches and one short fence clear of both roads',t=>{
    localAssets(t);
    const {group,solids}=draw();
    assert.deepEqual(group.userData.ids,Object.keys(SABINELOR));
    assert.equal(group.children.length,2);
    assert.ok(group.children.reduce((s,m)=>s+m.geometry.index.count/3,0)<6500);
    for(const mesh of group.children){
        assert.equal(mesh.castShadow,false);
        for(const a of Object.values(mesh.geometry.attributes))assert.ok(a.array.every(Number.isFinite));
    }
    const mat=group.children.find(m=>m.material.name==='sabinelor-masonry').material;
    assert.ok(mat.map && mat.emissiveMap && mat.userData.nightGlow>0);
    assert.equal(solids.length,1);
    const [{p,opts}]=solids;
    assert.ok(opts.prop && opts.y1>opts.y0);
    assert.ok(Math.abs(Math.hypot(p[0][0]-p[1][0],p[0][1]-p[1][1])-16.03)<.001);
    for(let i=0;i<4;i++){
        const [x,z]=p[i],[u,v]=p[(i+1)%4];
        for(let j=0;j<=60;j++)assert.ok(!onRoad(x+(u-x)*j/60,z+(v-z)*j/60,.18));
    }
    assert.equal(draw(data,cache,new Set(),()=>true).solids.length,0);
});

test('The projecting balcony and gate sit in front of the entrance and disappear when the wall changes',t=>{
    localAssets(t);
    const single={id:data.id,buildings:[nursery]};
    const {group}=draw(single);
    assert.ok(group);
    const [[ax,az],[bx,bz]]=nursery.poly.slice(1,3);
    const u=new Vector3(bx-ax,0,bz-az).normalize(),inward=new Vector3(u.z,0,-u.x);
    const y=cache.volumes.find(v=>v.source===id).datum;
    function depth(x,h){
        const eye=new Vector3(ax,y+h,az).addScaledVector(u,x).addScaledVector(inward,-3);
        const [hit]=new Raycaster(eye,inward,0,3).intersectObjects(group.children);
        return hit && 3-hit.distance;
    }
    assert.ok(depth(6.16,3.35)>.9 && depth(6.16,3.35)<1);
    assert.ok(depth(9.58,1)>2 && depth(9.58,1)<2.32);
    assert.ok(depth(9.58,2.41)<.3);
    assert.equal(draw(single,cache,new Set([id])).group,undefined);
    assert.equal(draw(single,{volumes:[]}).group,undefined);
    for(const patch of [{mat:'brick'},{c:'#abcdef'},{h:10},{estimatedHeight:10},{roofH:1},{shop:'cafe'}])
        assert.equal(draw({...single,buildings:[{...nursery,...patch}]}).group,undefined);
});
