import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Vector3 } from '../vendor/three.module.min.js';
import { spotHeightData } from '../src/spots/wall-review.js';
import { addAntimElevations } from '../src/spots/scenes/antim-elevations.js';
import { localAssets } from './spot-test-assets.mjs';

const raw=JSON.parse(readFileSync(new URL('../data/spots/buc-parliament.json', import.meta.url)));
const ids=['w419487947','w565046898','w239902315'];
function draw(buildings, skipBuildings=new Set(), scene=raw.id) {
    const ctx={data:{id:scene,buildings},skipBuildings,extras:{buildings:{geometryCache:raw.buildingGeometry}}};
    let group;
    ctx.add = g => { group=g; };
    addAntimElevations(ctx);
    return group;
}

test('Antim street forms stay on their surveyed profiles without changing any source volumes', t=>{
    localAssets(t);
    const buildings=spotHeightData(raw).buildings.filter(b=>ids.includes(b.id));
    const before=structuredClone(buildings);
    const volumes=raw.buildingGeometry.volumes.filter(v=>ids.includes(v.source));
    const originals=structuredClone(volumes);
    const group=draw(buildings);
    assert.deepEqual(group.userData.ids,ids);
    assert.deepEqual(buildings,before);
    assert.deepEqual(volumes,originals);
    assert.equal(group.children.length,2);
    let tris=0;
    for (const m of group.children) {
        assert.equal(m.castShadow,false);
        assert.ok(m.geometry.attributes.position.array.every(Number.isFinite));
        assert.ok(m.geometry.attributes.normal.array.every(Number.isFinite));
        tris+=m.geometry.index.count/3;
    }
    assert.ok(tris<=3500);
    // Distances from each mapped street wall at three distinctive features.
    const sample=(id,from,to,x,y)=>{
        const b=buildings.find(b=>b.id===id);
        const [ax,az]=b.poly[from], [bx,bz]=b.poly[to];
        const len=Math.hypot(bx-ax,bz-az), u=(bx-ax)/len,v=(bz-az)/len;
        const datum=volumes.find(t=>t.source===id).datum;
        const origin=new Vector3(ax+u*x-3*v,datum+y,az+v*x+3*u);
        const hit=new Raycaster(origin,new Vector3(v,0,-u),0,3).intersectObject(group)[0];
        assert.ok(hit,id+' street ray missed at '+x+','+y);
        return 3-hit.distance;
    };
    // The middle of the corner bows out, and the glazed levels overhang the shop.
    assert.ok(sample(ids[0],2,3,2.4,5)>sample(ids[0],2,3,.39,5)+.25);
    assert.ok(sample(ids[0],2,3,2.4,5)>sample(ids[0],2,3,2.4,2)+.21);
    assert.ok(sample(ids[1],0,5,3,3.19)>sample(ids[1],0,5,3,4.11)+.6);
    assert.ok(sample(ids[2],1,0,5.76,3.46)>.1);
    assert.ok(sample(ids[2],1,0,.69,3.605)>.1);
});

test('a remap, measured tag, replacement or different scene suppresses the corresponding trim', ()=>{
    const targets=raw.buildings.filter(b=>ids.includes(b.id));
    const data={id:raw.id,buildings:targets};
    const reviewed=spotHeightData(data).buildings;
    assert.equal(draw(targets),undefined);
    assert.equal(draw(reviewed,new Set(ids)),undefined);
    assert.equal(draw(reviewed,new Set(),'cismigiu'),undefined);
    for (const patch of [{h:9},{lv:2},{part:true},{roofH:1},{shop:'bakery'},{c:'#eeeeee'},{mat:'brick'}]) {
        const buildings=targets.map(b=>({...b,...patch}));
        assert.equal(draw(spotHeightData({...data,buildings}).buildings),undefined);
    }
    assert.equal(draw(reviewed.map(b=>({...b,poly:b.poly.slice().reverse()}))),undefined);
});
