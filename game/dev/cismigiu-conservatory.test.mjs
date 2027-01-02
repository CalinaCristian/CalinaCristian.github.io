import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Vector3 } from '../vendor/three.module.min.js';
import { localAssets } from './spot-test-assets.mjs';
import { carriagewayTest } from '../src/spots/osm.js';
import { spotHeightData } from '../src/spots/wall-review.js';
import { addConservatory } from '../src/spots/scenes/cismigiu-conservatory.js';

const id='w753761847';
const data=spotHeightData(JSON.parse(readFileSync(new URL('../data/spots/cismigiu.json',import.meta.url))));
const building=data.buildings.find(b=>b.id===id);
const cache=data.buildingGeometry, v=cache.volumes.find(v=>v.source===id);
const onRoad=carriagewayTest(data);
const ground={heightAt:(x,z)=>.99+.001*(x+16)};

function draw(input=data,geometryCache=cache,skipBuildings=new Set()){
    const groups=[];
    addConservatory({data:input,extras:{buildings:{geometryCache}},skipBuildings,ground,onRoad,add:g=>groups.push(g)});
    assert.ok(groups.length<=1);
    return groups[0];
}

function probe(group,i,x,y){
    const [a,b]=building.poly[i], [c,d]=building.poly[(i+1)%building.poly.length];
    const u=new Vector3(c-a,0,d-b).normalize(), n=new Vector3(u.z,0,-u.x);
    const from=new Vector3(a,v.datum+y,b).addScaledVector(u,x).addScaledVector(n,-3);
    const [hit]=new Raycaster(from,n,0,3).intersectObjects(group.children);
    assert.ok(hit,'Missing frontage on '+[i,x,y]);
    return {depth:3-hit.distance,name:hit.object.material.name};
}

test('Cismigiu Conservatory keeps its sourced volume, terrain and three static surfaces',t=>{
    localAssets(t);
    const initial=structuredClone(building),before=JSON.stringify(cache);
    const group=draw();
    assert.equal(group.userData.id,id);
    assert.equal(group.children.length,3);
    const triangles=group.children.reduce((n,m)=>n+m.geometry.index.count/3,0);
    assert.ok(triangles<4200,'Triangle budget exceeded '+triangles);
    for(const mesh of group.children){
        assert.equal(mesh.castShadow,false);
        const attrs=mesh.geometry.attributes;
        for(const attr of Object.values(attrs))assert.ok(attr.array.every(Number.isFinite));
        for(let i=0;i<attrs.position.count;i++){
            const {x,y,z}=new Vector3().fromBufferAttribute(attrs.position,i);
            assert.ok(y<=v.roofTop+.001 && y>=v.minH-.001);
            if(y<ground.heightAt(x,z)+.1)assert.ok(!onRoad(x,z,.04));
        }
    }
    const glaze=group.children.find(m=>m.material.name==='conservatory-glazing').material;
    assert.ok(glaze.emissiveMap && glaze.emissiveMap!==glaze.map);
    assert.equal(glaze.emissiveIntensity,0);
    assert.ok(glaze.userData.nightGlow>0);
    assert.equal(group.children.find(m=>m.material.name==='conservatory-brick').material.emissiveMap,null);
    assert.deepEqual(building,initial);
    assert.equal(JSON.stringify(cache),before);
});

test('Glazed doors under the canopy, four banded upper rows and a blank brick corner return',t=>{
    localAssets(t);
    const g=draw();
    assert.ok(probe(g,10,12,3.57).depth>1.86);
    assert.ok(probe(g,10,10.41,1.04).depth>probe(g,10,14.26,1.04).depth);
    for(let j=0;j<4;j++){
        const y=4.26+3.12*j;
        assert.equal(probe(g,10,17.47,y+1.3).name,'conservatory-glazing');
        assert.ok(probe(g,10,17.47,y-.42).depth>.23);
        assert.equal(probe(g,10,20.4,y+1).name,'conservatory-brick');
        assert.equal(probe(g,11,2.15,y+1).name,'conservatory-brick');
    }
    assert.equal(probe(g,11,2.15,1.78).name,'conservatory-brick');
    assert.equal(probe(g,9,2.14,2.47).name,'conservatory-glazing');
});

test('No detail on replacement, changed footprint, revised levels, missing cache or altered roof',()=>{
    for(const alt of [{lv:4},{mat:'glass'},{h:19},{part:true},{roof:'hipped'},{hasParts:true},
        {poly:building.poly.map(([x,z],i)=>[x+(i===0?.1:0),z])}]){
        assert.equal(draw({id:data.id,buildings:[{...building,...alt}]}),undefined);
    }
    assert.equal(draw({...data,id:'other'}),undefined);
    assert.equal(draw(data,null),undefined);
    assert.equal(draw(data,cache,new Set([id])),undefined);
    assert.equal(draw(data,{volumes:[{...v,residual:true}]}),undefined);
    assert.equal(draw(data,{volumes:[{...v,h:v.h+1,roofTop:v.roofTop+1}]}),undefined);
});
