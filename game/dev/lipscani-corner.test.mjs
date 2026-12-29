import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Vector3 } from '../vendor/three.module.min.js';
import { prepareLipscaniCorner } from '../src/spots/scenes/lipscani-corner.js';
import { prepareSmardan } from '../src/spots/scenes/smardan-fronts.js';
import { spotHeightData } from '../src/spots/wall-review.js';
import { loadSpot } from '../src/spots/index.js';
import { localAssets } from './spot-test-assets.mjs';

const read = () => JSON.parse(readFileSync(new URL('../data/spots/buc-old-town.json',import.meta.url)));
const heights = { w1560544918:12, w1560544913:12, w1560544909:10 };

test('Lipscani fits only the reviewed profiles and exact street footprints', () => {
    const data=spotHeightData(read());
    for(const id of Object.keys(heights)){
        const b=data.buildings.find(v=>v.id===id);
        const plan=(patch,spot=data.id)=>prepareLipscaniCorner({
            data:{id:spot,buildings:[{...b,...patch}]}, skipBuildings:new Set()
        }).fitted;
        assert.ok(plan({}).has(id));
        assert.equal(plan({},'buc-parliament').size,0);
        const poly=b.poly.map(([x,z],i)=>[i===2 ? x+.1 : x,z]);
        for(const patch of [{poly},{h:8},{lv:3},{minH:0},{minLv:0},{hasParts:true},{part:true},
            {holes:[poly]},{roof:'flat'},{roofTags:{}},{roofH:2},{estimatedRoof:'flat'},{reviewedFloors:4},
            {estimatedHeight:11},{c:'#aabbcc'},{mat:'brick'}])assert.equal(plan(patch).size,0);
    }
});

test('Lipscani retains the OSM solids, shop displays and two-draw trim budget',async t=>{
    localAssets(t);
    const data=read(), visit=await loadSpot('old-town-lipscani',null,{data});
    try {
        const built=visit.ctx.extras.buildings, group=visit.scene.getObjectByName('lipscani-corner');
        assert.ok(built.sourceGeometry.cacheHit);
        assert.equal(data.buildingGeometry,built.geometryCache);
        assert.equal(group.userData.noFloor,true);
        assert.deepEqual(new Set(group.userData.fronts),new Set(Object.keys(heights)));
        const meshes=[];
        group.traverse(o=>{ if(o.isMesh)meshes.push(o); });
        assert.equal(meshes.length,2);
        assert.ok(meshes.reduce((n,o)=>n+o.geometry.index.count/3,0)<8000);
        for(const [id,h] of Object.entries(heights)){
            const vols=built.geometryCache.volumes.filter(v=>v.source===id);
            assert.equal(vols.length,1);
            const {datum,roofTop}=vols[0];
            assert.ok(Math.abs(roofTop-datum-h)<.001);
            const solids=built.colliders.filter(c=>c.sources?.includes(id));
            assert.equal(solids.length,1);
            assert.deepEqual(solids[0].poly,data.buildings.find(b=>b.id===id).poly);
            assert.ok(Math.abs(solids[0].y1-roofTop)<.001);
        }
        group.updateMatrixWorld(true);
        const hits=(x,z,dx,dz,y)=>new Raycaster(new Vector3(x,y,z),
            new Vector3(dx,0,dz).normalize(),0,12).intersectObject(group,true).length;
        for(const point of [[35,-78,0,1],[21,-64,1,0],[50,-74,0,1],[62,-75,0,1]]){
            assert.equal(hits(...point,1.76),0,'shop display at '+point);
            for(const y of [5.47,7.61,8.6]) assert.ok(hits(...point,y),'upper wall at '+point);
        }
        assert.ok(hits(23,-79,.65,.76,1.76),'arched corner door');
        const signs=visit.ctx.extras.sourceFrontages.signs;
        for(const [id,poi] of [['w1560544918','n8664104645'],['w1560544909','n7613023092']]){
            const sign=signs.find(s=>s.source===poi);
            const {datum}=built.geometryCache.volumes.find(v=>v.source===id);
            assert.equal(sign.text,data.pois.find(p=>p.id===poi).name);
            assert.ok(sign.y+sign.h/2<datum+4.17);
        }
        // Originally the pre-settlement trim sat up to 57 cm too high.
        // A second construction on the now-settled ground must coincide.
        let settled;
        prepareSmardan({data:visit.ctx.data,ground:visit.ctx.ground,skipBuildings:visit.ctx.skipBuildings,
            add:o=>{settled=o;}});
        const original=visit.scene.getObjectByName('smardan-facades');
        try {
            assert.deepEqual(original.children[0].geometry.attributes.position.array,
                settled.children[0].geometry.attributes.position.array);
        } finally {
            settled.traverse(o=>o.geometry?.dispose());
        }
    } finally {
        visit.dispose();
    }
});
