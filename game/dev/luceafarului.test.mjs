import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Vector3 } from '../vendor/three.module.min.js';
import { localAssets } from './spot-test-assets.mjs';
import { spotHeightData, spotWallColour } from '../src/spots/wall-review.js';
import { addLuceafarului } from '../src/spots/scenes/luceafarului.js';

const scene=JSON.parse(readFileSync(new URL('../data/spots/buc-parliament.json',import.meta.url)));
const id='w563983986', origin=scene.buildings.find(b=>b.id===id);
const b=spotHeightData({id:scene.id,buildings:[origin]}).buildings[0];
const v=scene.buildingGeometry.volumes.find(v=>v.source===id);

function draw(building=b,vol=v,skipBuildings=new Set()) {
    const groups=[];
    addLuceafarului({data:{id:scene.id,buildings:[building]},skipBuildings,
        extras:{buildings:{geometryCache:{volumes:[vol]}}},add:g=>groups.push(g)});
    assert.ok(groups.length<=1);
    return groups[0];
}

test('Luceafărului 11 keeps the OSM core and matches the four-storey profile',()=>{
    assert.equal(b.poly,origin.poly);
    assert.equal(origin.h,undefined);
    assert.equal(origin.estimatedHeight,undefined);
    assert.equal(b.estimatedRoof,'flat');
    assert.equal(b.reviewedFloors,4);
    assert.equal(spotWallColour(b),'#e2e0d9');
    assert.ok(Math.abs(v.h-v.datum-12.8)<.001);
    assert.equal(v.roofTop,v.h);
    assert.equal(draw(b,v,new Set([id])),undefined);
    assert.equal(draw(b,{...v,h:v.h+1}),undefined);
    for(const change of [{h:12},{lv:4},{c:'red'},{part:true},{mat:'brick'},{poly:b.poly.slice(1)}]){
        assert.equal(draw({...b,...change}),undefined);
    }
});

test('The garage is recessed under three folded lights and uses one static mesh',t=>{
    localAssets(t);
    const root=draw();
    assert.equal(root.children.length,1);
    const [mesh]=root.children;
    assert.equal(mesh.castShadow,false);
    assert.ok(mesh.geometry.index.count/3<940);
    for(const v of Object.values(mesh.geometry.attributes))assert.ok(v.array.every(Number.isFinite));
    const n=new Vector3(-8,0,-2.6).normalize(), facing=n.clone().negate();
    const depth=(x,y)=>{
        const o=new Vector3(-1000.9,v.datum+y,491).addScaledVector(n,2)
            .addScaledVector(new Vector3(n.z,0,-n.x),x);
        const [hit]=new Raycaster(o,facing).intersectObject(root);
        assert.ok(hit);
        return 2-hit.distance;
    };
    assert.ok(depth(3.75,1)>depth(6.1,1)+.12);
    for(const h of [5,8,11]){
        assert.ok(depth(6.36,h)>depth(6.1,1)+.32);
        assert.ok(depth(6.36,h)>depth(5,h)+.08);
        assert.ok(depth(6.36,h)>depth(7.72,h)+.08);
        assert.ok(depth(.6,h)>depth(2.2,h)+.08);
    }
});
