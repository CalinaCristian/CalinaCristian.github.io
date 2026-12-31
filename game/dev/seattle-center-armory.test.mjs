import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Vector3 } from '../vendor/three.module.min.js';
import { loadSpot } from '../src/spots/index.js';
import { armorySource } from '../src/spots/scenes/seattle-center-armory.js';
import { visitShopBays, shopSlot } from '../src/spots/shop-pane.js';
import { inPoly } from '../src/spots/kit.js';
import { localAssets } from './spot-test-assets.mjs';

const read=()=>JSON.parse(readFileSync(new URL('../data/spots/seattle-center.json',import.meta.url)));
const id='w231764919';

test('Armory cladding is specific to the current shell and scene',()=>{
    const data=read(), b=data.buildings.find(b=>b.id===id);
    assert.equal(armorySource(data),b);
    assert.equal(armorySource({...data,id:'pike-place'}),undefined);
    for (const change of [{h:15},{lv:3},{name:''},{shop:'books'},{minH:.3},{roof:'gabled'},
        {part:true},{hasParts:true},{holes:[[]]},{poly:b.poly.toReversed()}]) {
        assert.equal(armorySource({...data,buildings:[{...b,...change}]}),undefined);
    }
});

test('The Armory keeps the source solid, with street doors and two south food windows', async t=>{
    localAssets(t);
    const data=read(), original=armorySource(data), ring=structuredClone(original.poly);
    const geometry=data.buildingGeometry;
    const visit=await loadSpot('space-needle',null,{data});
    try {
        const {ctx}=visit, B=ctx.extras.buildings, skin=ctx.scene.getObjectByName('seattle-center-armory');
        assert.equal(B.geometryCache,geometry);
        assert.ok(B.sourceGeometry.cacheHit);
        const volume=geometry.volumes.find(v=>v.source===id);
        const solid=B.colliders.filter(c=>c.sources?.includes(id));
        assert.equal(solid.length,1);
        assert.deepEqual(solid[0].poly,ring);
        assert.equal(solid[0].y1,volume.roofTop);
        assert.deepEqual(B.sourceMembers.find(m=>m.source===id)?.footprint,ring);
        const count=skin.children.reduce((sum,m)=>sum+m.geometry.index.count/3,0);
        t.diagnostic(`${count} triangles, ${skin.children.length} meshes`);
        assert.ok(count<17500 && skin.children.length<=5);
        // The automatic pass should find no stock storefront here.
        const bays=visitShopBays(ctx).filter(p=>inPoly(p.x-Math.sin(p.yaw)*.5,p.z-Math.cos(p.yaw)*.5,ring));
        assert.equal(bays.length,0);
        const glass=skin.getObjectByName('seattle-center-armory:pp-shop').geometry;
        assert.equal(glass.index.count,12);
        const p=glass.attributes.position;
        for (const [i,tenant] of ['n3725336125','n2356829156'].entries()) {
            const l=glass.index.getX(i*6),r=glass.index.getX(i*6+1);
            const x=(p.getX(l)+p.getX(r))/2,z=(p.getZ(l)+p.getZ(r))/2;
            assert.equal(shopSlot([data.pois.find(p=>p.id===tenant)],x,z),6);
            assert.ok(Math.abs(p.getY(l)-ctx.ground.heightAt(x,z)-.154)<.025);
        }
        function face(i,j,along,y) {
            const [x,z]=ring[j],[X,Z]=ring[i];
            const dir=new Vector3(X-x,0,Z-z).normalize();
            const normal=new Vector3(-dir.z,0,dir.x);
            const eye=new Vector3(x,volume.datum+y,z).addScaledVector(dir,along).addScaledVector(normal,3);
            const ray=new Raycaster(eye,normal.negate(),0,3.25);
            const hit=ray.intersectObject(skin)[0];
            assert.ok(hit, `missing facade on ${i} at ${along},${y}`);
            return {depth:3-hit.distance,material:hit.object.name.split(':')[1]};
        }
        for (const x of [12.31,18.69,25.08]) {
            for (let i=0;i<5;i++) assert.equal(face(13,18,x,4.43+i*1.72).material,'glass');
        }
        assert.equal(face(13,18,3.48,.74).material,'pp-shop');
        assert.equal(face(13,18,35.16,.74).material,'pp-shop');
        assert.equal(face(13,18,3.48,7.03).material,'brick');
        assert.equal(face(13,18,18.65,2.36).material,'letters');
        assert.ok(face(13,18,14.96,1.76).depth>1.31);
        assert.ok(face(25,36,60.19,-.95+3.27).depth>1.8);
        assert.equal(face(40,43,8,-2.177).material,'letters');
        assert.equal(face(40,43,6.29,2.51).material,'glass');
    } finally { visit.dispose(); }
});
