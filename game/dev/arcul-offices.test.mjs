import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Vector3 } from '../vendor/three.module.min.js';
import { addArcOffices } from '../src/spots/scenes/arcul-offices.js';
import { spotHeightData } from '../src/spots/wall-review.js';

const raw=JSON.parse(readFileSync(new URL('../data/spots/arcul-de-triumf.json',import.meta.url)));
const ids=['w729229990','w533579296'];
const records=spotHeightData(raw).buildings.filter(b=>ids.includes(b.id));

function build(buildings,skipBuildings=new Set(),heightAt=()=>0,id=raw.id){
    const meshes=[];
    addArcOffices({data:{id,buildings},ground:{heightAt},skipBuildings,add:g=>meshes.push(...g.children)});
    return meshes;
}

test('the three Park Avenue street faces and Șonțu stairs share one outward-facing mesh',()=>{
    const before=structuredClone(records);
    const meshes=build(records);
    assert.equal(meshes.length,1);
    const geometry=meshes[0].geometry;
    for(const attr of Object.values(geometry.attributes))assert.ok(attr.array.every(Number.isFinite));
    assert.ok(geometry.index.count/3<6000,String(geometry.index.count/3));
    for(const [x,y,z,u,v,limit] of [
        [435,3.82,16.6,-1,0,7.92], // entry canopy
        [365,4,23.59,1,0,9.2], // left jamb of tall black portal
        [403,12,-5,0,1,10], // curtain wall
        [300,1.2,56.5,1,0,7.2] // projecting stair
    ]){
        const hit=new Raycaster(new Vector3(x,y,z),new Vector3(u,0,v),0,limit).intersectObjects(meshes);
        assert.ok(hit.length,JSON.stringify([x,y,z]));
    }
    assert.deepEqual(records,before);
});

test('street fittings follow local grade and stay within the two inventoried heights',()=>{
    for(const b of records){
        const [mesh]=build([b],new Set(),()=>3.4);
        mesh.geometry.computeBoundingBox();
        assert.ok(Math.abs(mesh.geometry.boundingBox.max.y-b.estimatedHeight-3.4)<.001);
        const hits=new Raycaster(new Vector3(...(b.id===ids[0]?[429,5,20]:[305,5,56])),
            new Vector3(0,-1,0)).intersectObject(mesh);
        assert.ok(hits.length);
        assert.ok(Math.abs(hits[0].point.y-3.436)<.001);
    }
});

test('no second shell over a reserved building, changed outline or replacement height',()=>{
    assert.equal(build(raw.buildings).length,0);
    assert.equal(build(records,new Set(ids)).length,0);
    assert.equal(build(records,new Set(),()=>0,'cismigiu').length,0);
    for(const v of records){
        const poly=structuredClone(v.poly);
        poly[1][0]+=.1;
        for(const diff of [{poly},{h:24},{lv:6},{hasParts:true},{estimatedRoof:'hipped'},{inventoryPin:null}]){
            assert.equal(build([{...v,...diff}]).length,0);
        }
    }
});
