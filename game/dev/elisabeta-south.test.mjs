import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Group, Raycaster, Vector3 } from '../vendor/three.module.min.js';
import { localAssets } from './spot-test-assets.mjs';
import { spotHeightData } from '../src/spots/wall-review.js';
import { addElisabeta } from '../src/spots/scenes/elisabeta-south.js';

for(const scene of ['buc-old-town','cismigiu']) {
    test(scene+' keeps the three arches, return walls and two mapped shop interiors',t=>{
        localAssets(t);
        const raw=JSON.parse(readFileSync(new URL('../data/spots/'+scene+'.json',import.meta.url)));
        const data=spotHeightData(raw), geometryCache=data.buildingGeometry;
        const extras={buildings:{geometryCache}}, root=new Group();
        let update;
        const ctx={data,extras,scene:root,ground:{heightAt:()=>0},skipBuildings:new Set(),
            onUpdate:fn=>{ update=fn; },add:g=>root.add(g)};
        addElisabeta(ctx);
        const model=root.getObjectByName('elisabeta-south');
        const ids=['w1151081660','w1151081661','w1151081662','w1151081663','w1151081664'];
        assert.deepEqual(model.userData.ids,ids);
        assert.deepEqual([...extras.fittedShopIds],['n14099789801','n1814904474']);
        assert.equal(extras.shopBays.filter(b=>b.slot===6).length,3);
        assert.equal(extras.shopBays.filter(b=>b.slot===8).length,3);
        let tris=0;
        for(const mesh of model.children){
            for(const a of Object.values(mesh.geometry.attributes))assert.ok(a.array.every(Number.isFinite));
            tris+=mesh.geometry.index.count/3;
        }
        assert.equal(model.children.length,4);
        assert.ok(tris<11000,String(tris));
        const {poly}=data.buildings.find(b=>b.id===ids[2]);
        const v=geometryCache.volumes.find(v=>v.source===ids[2]);
        const camera=new Group();
        for(const side of [1,-1]){
            camera.position.z=poly[0][1]+side*75;
            update(.016,{camera});
            assert.equal(model.visible,side===-1);
        }
        for(const bay of [1/6,3/6,5/6]){
            const [x,z]=poly[0].map((a,i)=>a+(poly[1][i]-a)*bay);
            const ray=new Raycaster(new Vector3(x,v.h-2.07,z-2),new Vector3(0,0,1));
            const hit=ray.intersectObject(model)[0];
            assert.ok(hit.distance<1.3 && hit.distance>1,'arch projects from the wall');
        }
        for(const b of data.buildings.filter(b=>ids.includes(b.id)))b.estimatedHeight++;
        addElisabeta(ctx);
        assert.equal(root.children.length,1);
    });
}
