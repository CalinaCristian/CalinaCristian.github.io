import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Vector3 } from '../vendor/three.module.min.js';
import { addEliade } from '../src/spots/scenes/eliade.js';
import { spotHeightData } from '../src/spots/wall-review.js';

const raw=JSON.parse(readFileSync(new URL('../data/spots/cismigiu.json',import.meta.url)));
const b=spotHeightData(raw).buildings.find(v=>v.id==='w170814775');

function draw(record,skipBuildings=new Set(),id=raw.id) {
    const groups=[];
    addEliade({data:{id,buildings:[record]},ground:{heightAt:()=>.5},skipBuildings,add:g=>groups.push(g)});
    return groups.flatMap(g=>g.children);
}

test('Eliade preserves the street ring and separates the two first-floor grids from open balconies',()=>{
    const original=structuredClone(b);
    const meshes=draw(b);
    assert.equal(meshes.length,4);
    const count=meshes.reduce((n,m)=>n+m.geometry.index.count/3,0);
    assert.ok(count>0 && count<3000,String(count));
    for(const m of meshes)for(const a of Object.values(m.geometry.attributes))assert.ok(a.array.every(Number.isFinite));
    const u=new Vector3(-7.8,0,18.6).normalize(), normal=new Vector3(-u.z,0,u.x);
    function probe(offset,y){
        const p=new Vector3(-234.1,y+.5,211).addScaledVector(u,offset).addScaledVector(normal,4);
        const hits=new Raycaster(p,normal.clone().negate(),0,5).intersectObjects(meshes);
        assert.ok(hits.length);
        return 4-hits[0].distance;
    }
    for(const s of [-1,1])assert.ok(probe(s*3.44,4.58)>.98);
    assert.ok(probe(-3.44,7.1)<.25);
    assert.ok(probe(3.44,7.1)>.94);
    assert.ok(probe(3.44,17.45)>.91);
    assert.ok(probe(-1.96,1.97)<.33);
    assert.deepEqual(b,original);
});

test('revised inventory, use, measurements, street line and reserved buildings bypass the overlay',()=>{
    assert.equal(draw(b,new Set([b.id])).length,0);
    assert.equal(draw(b,new Set(),'buc-old-town').length,0);
    assert.equal(draw(raw.buildings.find(v=>v.id===b.id)).length,0);
    for(const patch of [{h:26},{lv:5},{shop:'bakery'},{mat:'brick'},{part:true},{inventoryPin:10778},
        {estimatedHeight:23},{poly:b.poly.map(([x,z])=>[x,z+.01])}])
        assert.equal(draw({...b,...patch}).length,0);
});
