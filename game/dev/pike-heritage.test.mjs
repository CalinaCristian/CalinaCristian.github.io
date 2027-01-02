import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Vector3 } from '../vendor/three.module.min.js';
import { loadSpot } from '../src/spots/index.js';
import { prepareHeritage } from '../src/spots/scenes/pike-heritage.js';
import { localAssets } from './spot-test-assets.mjs';

const read=()=>JSON.parse(readFileSync(new URL('../data/spots/pike-place.json',import.meta.url)));
const id='w231359028';

test('the Western Avenue pavilion yields to new uses, measurements, finishes and outlines',()=>{
    const d=read(),way=d.buildings.find(b=>b.id===id);
    const plan=(way,scene=d.id,skipBuildings=new Set())=>
        prepareHeritage({data:{id:scene,buildings:[way]},skipBuildings});
    assert.equal(plan(way,'seattle-center'),undefined);
    assert.equal(plan(way,d.id,new Set([id])),undefined);
    for(const mutate of [b=>b.name='Garage',b=>b.c='#ddaabb',b=>b.mat='timber',b=>b.h=6,
        b=>b.lv=2,b=>b.minH=1,b=>b.roof='hipped',b=>b.part=true,b=>b.amenity='parking',
        b=>b.poly[4][0]+=.1,b=>b.poly.pop()]) {
        const b=structuredClone(way);
        mutate(b);
        const original=structuredClone(b);
        assert.equal(plan(b),undefined);
        assert.deepEqual(b,original);
    }
    const v=d.buildingGeometry.volumes.find(v=>v.source===id);
    const ctx={data:d,skipBuildings:new Set(),extras:{buildings:{geometryCache:{volumes:[v]}}}};
    const fitted=prepareHeritage(ctx);
    assert.equal(fitted.id,id);
    assert.equal(way.h,4.6);
    v.surface.walls[2]=[];
    assert.equal(fitted.finish(),undefined);
});

test('Market Heritage Center keeps the signed plan, has six exhibits behind glass and letters over the roof',async t=>{
    localAssets(t);
    const data=read(), outline=structuredClone(data.buildings.find(b=>b.id===id).poly);
    const visit=await loadSpot(data.id,null,{data});
    try {
        const {buildings,heritage}=visit.ctx.extras;
        assert.equal(buildings.sourceGeometry.cacheHit,true);
        assert.ok(buildings.geometryCache===data.buildingGeometry);
        const v=buildings.geometryCache.volumes.find(v=>v.source===id);
        assert.deepEqual(heritage,{id,sign:'MARKET HERITAGE CENTER',top:v.roofTop});
        const walls=buildings.colliders.filter(c=>c.sources.includes(id));
        assert.equal(walls.length,1);
        assert.deepEqual(walls[0].poly,outline);
        assert.equal(walls[0].y1,v.roofTop);
        const group=visit.scene.getObjectByName('market-heritage');
        assert.ok(group.userData.noFloor);
        assert.equal(group.children.length,3);
        const total=group.children.reduce((n,m)=>n+m.geometry.index.count/3,0);
        t.diagnostic(total+' triangles in three batches');
        assert.ok(total<3500);
        const glass=group.getObjectByName('market-heritage:glass');
        const print=group.getObjectByName('market-heritage:print');
        assert.ok(glass.material.transparent && !glass.material.depthWrite);
        assert.equal(print.geometry.index.count/6,6+heritage.sign.replaceAll(' ','').length);
        print.geometry.computeBoundingBox();
        assert.ok(print.geometry.boundingBox.max.y>v.roofTop);
        group.updateMatrixWorld(true);
        for(const i of [2,3]) {
            const [x,z]=outline[i], [X,Z]=outline[i+1];
            const n=new Vector3(Z-z,0,x-X).normalize();
            for(const u of [1/6,.5,5/6]) {
                const eye=new Vector3(x+u*(X-x),v.datum+1.8,z+u*(Z-z)).addScaledVector(n,2);
                const ray=new Raycaster(eye,n.clone().negate(),0,2);
                const hits=ray.intersectObjects([glass,print]);
                assert.equal(hits[0]?.object,glass);
                assert.equal(hits.at(-1)?.object,print);
                assert.ok(hits.at(-1).distance-hits[0].distance>.07);
            }
        }
    } finally {
        visit.dispose();
    }
});
