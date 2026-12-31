import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Vector3 } from '../vendor/three.module.min.js';
import { localAssets } from './spot-test-assets.mjs';
import { spotHeightData, spotWallColour } from '../src/spots/wall-review.js';
import { addJustitieiGarden } from '../src/spots/scenes/justitiei-garden.js';

const raw=JSON.parse(readFileSync(new URL('../data/spots/buc-parliament.json',import.meta.url)));
const id='w239902333', original=raw.buildings.find(b=>b.id===id);
const data={...raw,buildings:[original]}, changed=spotHeightData(data), b=changed.buildings[0];
const current=[[158.8,243.7],[174.1,244],[185.8,270.4],[173.1,276]];

test('The Justiției garden wing uses four v2 OSM nodes without touching the archived extract',()=>{
    assert.equal(data.buildings[0],original);
    assert.deepEqual(original.poly,[[158.9,252.6],[190.2,246.6],[192.8,260.1],[161.5,266.1]]);
    assert.deepEqual(b.poly,current);
    assert.equal(changed.trees.length,raw.trees.length-4);
    assert.deepEqual(raw.trees.filter(t=>!changed.trees.includes(t)).map(t=>t.slice(0,2)),
        [[174.4,273],[178.3,271.3],[179.9,262.5],[168.5,245.5]]);
    assert.ok(changed.trees.some(([x,z])=>x===155.7 && z===246.9));
    assert.equal(b.estimatedRoof,'flat');
    assert.equal(b.reviewedFloors,6);
    assert.equal(b.estimatedHeight,18);
    assert.equal(spotWallColour(b),'#e2e0d8');
    const [v,...more]=data.buildingGeometry.volumes.filter(v=>v.source===id);
    assert.equal(more.length,0);
    assert.ok(Math.abs(v.h-v.datum-18)<.001);
    assert.equal(v.roofTop,v.h);
    assert.equal(spotHeightData(changed),changed);
    for(const patch of [{id:'other'},{built:null},{projection:null},{origin:null}]){
        const trial={...data,...patch};
        assert.equal(spotHeightData(trial),trial);
    }
    for(const patch of [{h:14},{minH:4},{lv:4},{part:true},{hasParts:true},{roof:'gable'},
        {mat:'stone'},{c:'#adaaaa'},{k:'apartments'},{poly:current},{poly:original.poly.slice(1)},
        {poly:[[158.9,252.7],...original.poly.slice(1)]}]){
        const trial={...data,buildings:[{...original,...patch}]};
        assert.equal(spotHeightData(trial),trial);
    }
});

test('Justiției has five balcony slabs, a solid lower parapet and four glazed guards',t=>{
    localAssets(t);
    function draw(data=changed,skipBuildings=new Set()){
        const groups=[];
        addJustitieiGarden({data,skipBuildings,
            extras:{buildings:{geometryCache:raw.buildingGeometry}},add:g=>groups.push(g)});
        return groups[0];
    }
    const root=draw();
    assert.equal(draw(data),undefined);
    assert.equal(draw(changed,new Set([id])),undefined);
    assert.equal(root.children.length,2);
    assert.ok(root.children.reduce((n,m)=>n+m.geometry.index.count/3,0)<2600);
    for(const mesh of root.children){
        assert.equal(mesh.castShadow,false);
        for(const v of Object.values(mesh.geometry.attributes))assert.ok(v.array.every(Number.isFinite));
    }
    const {datum}=raw.buildingGeometry.volumes.find(v=>v.source===id);
    const n=new Vector3(-32.3,0,14.3).normalize(), facing=n.clone().negate();
    const sample=y=>{
        const o=new Vector3(158.8,datum+y,243.7).addScaledVector(n,2)
            .addScaledVector(new Vector3(n.z,0,-n.x),3.65);
        const [hit]=new Raycaster(o,facing).intersectObject(root);
        assert.ok(hit && hit.distance<.56);
        return hit.object.material.transparent;
    };
    for(let i=1;i<=5;i++){
        assert.equal(sample(i*3-.1),false);
        assert.equal(sample(i*3+.5),i>1);
    }
});
