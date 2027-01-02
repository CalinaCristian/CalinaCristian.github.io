import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Vector3 } from '../vendor/three.module.min.js';
import { loadSpot } from '../src/spots/index.js';
import { collide } from '../src/spots/walker.js';
import { streetWall } from '../src/spots/street-wall.js';
import { spotHeightData, spotWallColour } from '../src/spots/wall-review.js';
import { prepareCobalcescu } from '../src/spots/scenes/cobalcescu-yard.js';
import { localAssets } from './spot-test-assets.mjs';

const raw=JSON.parse(readFileSync(new URL('../data/spots/cismigiu.json',import.meta.url)));
const ids=['w1478732489','w1478732490'];
const [villa,brick]=ids.map(id=>raw.buildings.find(b=>b.id===id));

test('Cobălcescu requires each exact backdrop, leaves the source unchanged and defers to mapped details',()=>{
    assert.equal(spotWallColour(villa),'#96cef6');
    assert.equal(spotWallColour(brick),'#df9a5e');
    const check=(buildings,id='cismigiu',skipBuildings=new Set())=>{
        const ctx={data:spotHeightData({id,buildings}),skipBuildings,exclude:[]};
        const finish=prepareCobalcescu(ctx);
        assert.equal(typeof finish,ctx.exclude.length?'function':'undefined');
        return ctx.exclude;
    };
    for(const a of [villa,brick]){
        const before=structuredClone(a);
        assert.deepEqual(check([a]),[a.poly]);
        assert.deepEqual(check([a],'old-town'),[]);
        assert.deepEqual(check([a],'cismigiu',new Set([a.id])),[]);
        for(const override of [{poly:a.poly.toReversed()},{k:'garage'},{c:'#ccc'},{lv:3},{h:5},{estimatedHeight:9},
            {part:true},{roofTags:{}},{shop:'yes'},{holes:[a.poly]},{minH:1},{mat:'glass'},{backdrop:false}])
            assert.deepEqual(check([{...a,...override}]),[]);
        assert.deepEqual(a,before);
    }
    assert.deepEqual(check([villa,{...brick,lv:5}]),[villa.poly]);
});

test('Cobălcescu courtyard, recessed balcony, pitched roof and numbered neighbours in the cached visit',async t=>{
    localAssets(t);
    const data=structuredClone(raw), visit=await loadSpot(data.id,null,{data});
    try{
        const {ground,colliders,extras,skipBuildings}=visit.ctx;
        const group=visit.scene.getObjectByName('cobalcescu-yard');
        assert.ok(group);
        let tris=0;
        for(const mesh of group.children){
            for(const attr of Object.values(mesh.geometry.attributes))assert.ok(attr.array.every(Number.isFinite));
            tris+=mesh.geometry.index.count/3;
        }
        t.diagnostic(tris+' triangles in '+group.children.length+' batches');
        assert.ok(tris<10000 && group.children.length<=5);
        for(const id of ids){
            assert.ok(skipBuildings.has(id));
            assert.ok(!extras.buildings.sourceMembers.some(b=>b.source===id));
        }
        for(const id of ['w39340332','w39340333'])assert.ok(extras.buildings.sourceMembers.some(b=>b.source===id));
        const hit=([x,z])=>collide(colliders,x,z,.3,ground.heightAt(x,z)+.17)?.hit;
        const near=(b,i,j)=>streetWall(null,b.poly[i],b.poly[j],group.userData.buildings.find(p=>p.id===b.id).datum);
        const depth=(f,x,y)=>{
            const [u,v]=f.point(x,2),[a,b]=f.point(x,1);
            const ray=new Raycaster(new Vector3(u,f.base+y,v),new Vector3(a-u,0,b-v));
            return 2-ray.intersectObject(group)[0].distance;
        };
        const porch=near(villa,3,4), street=near(brick,5,0);
        assert.equal(hit(porch.point(porch.span-1.3,1.24))?.source,villa.id);
        assert.equal(hit(porch.point(porch.span-1.3,2.5)),undefined);
        assert.ok(depth(porch,porch.span-1.28,3.5)>1.6);
        assert.ok(depth(porch,porch.span-2.47,6.15)>.08);
        assert.equal(hit(porch.point(5,18.23))?.source,villa.id);
        for(let d=17;d<=20;d+=.2)assert.equal(hit(porch.point(10.82,d)),undefined);
        for(let j=0;j<3;j++){
            const y=3.44+3.36*j;
            assert.ok(depth(street,5.43,y+1.81)<-1);
            assert.ok(depth(street,5.43,y+.12)>.25);
            assert.ok(depth(street,2.1,y+1.6)>.28);
        }
        assert.equal(hit(street.point(5.43,.09))?.source,brick.id);
        assert.equal(hit(street.point(5.43,1.23)),undefined);
        const roof=new Raycaster(new Vector3(-415,32,-70),new Vector3(0,-1,0)).intersectObject(group)[0];
        assert.ok(roof.point.y>porch.base+7);
        assert.deepEqual(ids.map(id=>data.buildings.find(b=>b.id===id).poly),[villa.poly,brick.poly]);
        assert.equal(extras.buildings.sourceGeometry.cacheHit,true);
    }finally{visit.dispose();}
});
