import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Vector3 } from '../vendor/three.module.min.js';
import { inPoly } from '../src/spots/kit.js';
import { spotHeightData, spotWallColour } from '../src/spots/wall-review.js';
import { addIunieGarage } from '../src/spots/scenes/iunie-garage.js';
import { localAssets } from './spot-test-assets.mjs';

const raw=JSON.parse(readFileSync(new URL('../data/spots/buc-parliament.json',import.meta.url)));
const id='w1563442953', original=raw.buildings.find(q=>q.id===id);
const data=spotHeightData({...raw,buildings:[original]}), b=data.buildings[0];
const [v,...extra]=raw.buildingGeometry.volumes.filter(q=>q.source===id);
const terrain=(x,z)=>.16-(z-592)*.018;

function draw(row=b,volume=v,scene=data.id,skip=[]) {
    const groups=[],aprons=[];
    addIunieGarage({data:{id:scene,buildings:[row]},skipBuildings:new Set(skip),
        extras:{buildings:{geometryCache:{volumes:[volume]}}},ground:{heightAt:terrain},
        painter:{poly:(...args)=>aprons.push(args)},add:g=>groups.push(g)});
    assert.equal(groups.length,aprons.length);
    return {group:groups[0],apron:aprons[0]};
}

test('11 Iunie keeps its single baked OSM volume and yields to new data',()=>{
    assert.equal(extra.length,0);
    assert.deepEqual(b.poly,original.poly);
    assert.equal(original.estimatedHeight,undefined);
    assert.equal(b.estimatedHeight,3.6);
    assert.equal(b.reviewedFloors,1);
    assert.equal(b.estimatedRoof,'flat');
    assert.equal(spotWallColour(b),'#2b2838');
    assert.ok(Math.abs(v.h-v.datum-3.6)<.001 && v.roofTop===v.h);
    assert.equal(draw(original).group,undefined);
    assert.equal(draw(b,v,'buc-old-town').group,undefined);
    assert.equal(draw(b,v,data.id,[id]).group,undefined);
    for(const patch of [{h:5},{lv:1},{k:'garage'},{part:true},{minH:1},{mat:'wood'},
        {c:'#777777'},{backdrop:false},{estimatedRoof:'gabled'},{roof:'flat'},
        {reviewedFloors:2},{poly:[[452.9,578.2],...b.poly.slice(1)]}]){
        assert.equal(draw({...b,...patch}).group,undefined);
    }
    for(const patch of [{source:'other'},{h:v.h+2,roofTop:v.h+2},{residual:true},{roofTop:v.h+1}]){
        assert.equal(draw(b,{...v,...patch}).group,undefined);
    }
});

test('The service yard has two sectional doors on the courtyard side and a paved approach',t=>{
    localAssets(t);
    const {group,apron:[lot,,finish]}=draw();
    assert.equal(finish,'asphalt');
    assert.ok(inPoly(465,591,lot) && !inPoly(446,590,lot) && !inPoly(474,592,lot));
    assert.equal(group.children.length,1);
    const [mesh]=group.children;
    assert.equal(mesh.castShadow,false);
    assert.ok(mesh.geometry.index.count/3<350);
    for(const a of Object.values(mesh.geometry.attributes))assert.ok(a.array.every(Number.isFinite));

    const span=Math.hypot(1.8,12.9), u=new Vector3(1.8,0,12.9).normalize();
    const n=new Vector3(-u.z,0,u.x);
    function depth(x,y,dx=0) {
        const origin=new Vector3(470,y,586.3).addScaledVector(u,x).addScaledVector(n,.12);
        origin.y+=terrain(origin.x,origin.z);
        origin.addScaledVector(u,dx).addScaledVector(n,1-.12);
        const [hit]=new Raycaster(origin,n.clone().negate()).intersectObject(group);
        assert.ok(hit);
        return +(1-hit.distance).toFixed(3);
    }
    for(const x of [span/2-1.98,span/2+1.98]){
        assert.equal(depth(x,1.15),.092);
        for(const dx of [-1.23,0,1.23])assert.equal(depth(x,1.8,dx),.13);
    }
    assert.equal(depth(span/2,1.8),.049);
    for(const x of [456,473]){
        const [top]=new Raycaster(new Vector3(x,7,581),new Vector3(0,-1,0)).intersectObject(group);
        assert.ok(Math.abs(top.point.y-v.h-.03)<.001);
    }
});
