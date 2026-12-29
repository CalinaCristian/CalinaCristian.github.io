import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Vector3 } from '../vendor/three.module.min.js';
import { addStirbei } from '../src/spots/scenes/stirbei.js';
import { spotHeightData } from '../src/spots/wall-review.js';

const raw=JSON.parse(readFileSync(new URL('../data/spots/cismigiu.json',import.meta.url)));
const ids=['w1465245673','w1465245671','w185845393'];
const buildings=spotHeightData(raw).buildings.filter(b=>ids.includes(b.id));

function draw(records, skipBuildings=new Set(), heightAt=()=>0){
    const groups=[];
    addStirbei({data:{id:raw.id,buildings:records},ground:{heightAt},skipBuildings,add:g=>groups.push(g)});
    return groups.flatMap(g=>g.children);
}

test('Știrbei street relief faces the roadway on both polygon windings and shares one mesh',()=>{
    const snapshot=structuredClone(buildings);
    const meshes=draw(buildings);
    assert.equal(meshes.length,1);
    const {geometry}=meshes[0];
    const tris=geometry.index.count/3;
    assert.ok(tris>0 && tris<6000,String(tris));
    for(const attr of Object.values(geometry.attributes))assert.ok(attr.array.every(Number.isFinite));
    for(const [x,z,direction] of [[48,-338,1],[14,-334,1],[-33,-328,-1]]){
        const ray=new Raycaster(new Vector3(x,6.8,z),new Vector3(0,0,direction),0,15);
        assert.ok(ray.intersectObjects(meshes).length>0,'street wall at x='+x);
    }
    assert.deepEqual(buildings,snapshot);
});

test('Domus keeps its threshold at the street when the back of the plot is uphill',()=>{
    const office=buildings.find(b=>b.id==='w185845393');
    const [mesh]=draw([office],new Set(),(_,z)=>Math.max(0,(-z-342)*.06));
    // A low ray hits the projecting sill even with 2.4 m of relief.
    const ray=new Raycaster(new Vector3(-30.8,.05,-333),new Vector3(0,0,-1));
    const hits=ray.intersectObject(mesh);
    assert.ok(hits.length);
    const {x,z}=hits[0].point;
    const projection=((x+38.3)*1.1+(z+340.6)*10.5)/Math.hypot(10.5,1.1);
    assert.ok(Math.abs(projection-.35)<.001, String(projection));
    mesh.geometry.computeBoundingBox();
    assert.ok(Math.abs(mesh.geometry.boundingBox.max.y-(22+40.7*.06))<.01);
});

test('an absent inventory, a changed edge, an OSM measurement or a reserved hero disables the relief',()=>{
    assert.equal(draw(raw.buildings).length,0);
    assert.equal(draw(buildings,new Set(ids)).length,0);
    for(const b of buildings){
        assert.equal(draw([b]).length,1,b.id);
        for(const patch of [{lv:7},{part:true},{inventoryPin:0},{estimatedHeight:38},{shop:'books'},
            {poly:b.poly.map(([x,z])=>[x+1,z])}])
            assert.equal(draw([{...b,...patch}]).length,0,b.id);
    }
});
