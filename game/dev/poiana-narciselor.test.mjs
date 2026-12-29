import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Vector3 } from '../vendor/three.module.min.js';
import { localAssets } from './spot-test-assets.mjs';
import { carriagewayTest } from '../src/spots/osm.js';
import { spotHeightData } from '../src/spots/wall-review.js';
import { addPoiana } from '../src/spots/scenes/poiana-narciselor.js';

const raw=JSON.parse(readFileSync(new URL('../data/spots/cismigiu.json',import.meta.url)));
const data=spotHeightData(raw),cache=data.buildingGeometry;
const tall='w179319666',ochre='w179319616',tea='w179319627';
const records=[tall,ochre,tea].map(id=>data.buildings.find(b=>b.id===id));
const onRoad=carriagewayTest(data);
const ground={heightAt:(x,z)=>1.18+.0033*x};

function draw(input=data,geometryCache=cache,skipBuildings=new Set()){
    const groups=[];
    addPoiana({data:input,extras:{buildings:{geometryCache}},skipBuildings,ground,onRoad,add:g=>groups.push(g)});
    assert.ok(groups.length<=1);
    return groups[0];
}

// Probe in local street coordinates, facing the corresponding source edge.
function ray(group,id,x,y){
    const b=records.find(b=>b.id===id);
    const [i,j]=id===tall?[2,3]:id===ochre?[9,8]:[10,9];
    const [ax,az]=b.poly[i], [bx,bz]=b.poly[j];
    const u=new Vector3(bx-ax,0,bz-az).normalize(), d=new Vector3(u.z,0,-u.x);
    const datum=cache.volumes.find(v=>v.source===id).datum;
    const from=new Vector3(ax,datum+y,az).addScaledVector(u,x).addScaledVector(d,-2);
    const [hit]=new Raycaster(from,d,0,2).intersectObjects(group.children);
    return hit && 2-hit.distance;
}

test('Poiana Narciselor keeps the three inventory solids and grades, with one finish and a separate night mask',t=>{
    localAssets(t);
    const before=structuredClone(records), source=JSON.stringify(cache);
    const g=draw();
    assert.deepEqual(g.userData.ids,[tall,ochre,tea]);
    assert.equal(g.children.length,2);
    assert.ok(g.children.reduce((n,m)=>n+m.geometry.index.count/3,0)<3900);
    for(const mesh of g.children) {
        assert.ok(!mesh.castShadow);
        const attrs=mesh.geometry.attributes;
        for(const a of Object.values(attrs))assert.ok(a.array.every(Number.isFinite));
        for(let i=0;i<attrs.position.count;i++){
            const {x,y,z}=new Vector3().fromBufferAttribute(attrs.position,i);
            if(y<ground.heightAt(x,z)+.1)assert.ok(!onRoad(x,z,.04));
        }
    }
    const m=g.children.find(o=>o.material.name==='poiana-masonry').material;
    assert.ok(m.emissiveMap && m.map!==m.emissiveMap);
    assert.equal(m.emissiveIntensity,0);
    assert.equal(m.userData.dayGlow,0);
    assert.ok(m.userData.nightGlow>0 && m.userData.nightGlow<1);
    assert.deepEqual(records,before);
    assert.equal(JSON.stringify(cache),source);
});

test('Poiana Narciselor models distinct opening depths and leaves the mapped tea room visible',t=>{
    localAssets(t);
    const g=draw();
    assert.ok(ray(g,tall,1.4,3.76)>1.1);
    assert.ok(ray(g,tall,1.4,5.1)<.2);
    assert.ok(ray(g,tall,1.4,10.3)>1);
    assert.ok(ray(g,tall,11.49,7.36)>.63);
    assert.ok(ray(g,ochre,11.03,3.64)<ray(g,ochre,12.12,3.64));
    assert.ok(ray(g,ochre,5.3,4.52)>1);
    assert.ok(ray(g,ochre,5.3,6.94)<.2);
    const door=Math.hypot(17.4,8.6)*3.5/6;
    assert.equal(ray(g,tea,door+.26,1),undefined);
    assert.ok(ray(g,tea,door+.678,1)>.33);
    assert.ok(ray(g,tea,door,2.394)>.2);
});

test('Poiana Narciselor leaves replaced, moved or remeasured buildings to the standard renderer',t=>{
    localAssets(t);
    assert.equal(draw(raw),undefined);
    assert.equal(draw(data,null),undefined);
    assert.equal(draw({...data,id:'other'}),undefined);
    assert.deepEqual(draw({...data,pois:[]}).userData.ids,[tall,ochre]);
    assert.deepEqual(draw(data,cache,new Set([tall])).userData.ids,[ochre,tea]);
    for(const b of records)for(const change of [{h:10},{c:'#aa9944'},{inventoryPin:0},{estimatedRoof:'flat'},
            {estimatedHeight:27},{part:true},{roofTags:{'roof:levels':1}},{poly:b.poly.toReversed()}]){
        assert.equal(draw({...data,buildings:[{...b,...change}]}),undefined);
    }
});
