import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Vector3 } from '../vendor/three.module.min.js';
import { loadSpot } from '../src/spots/index.js';
import { whitmanSource } from '../src/spots/scenes/fremont-whitman.js';
import { spotHeightData } from '../src/spots/wall-review.js';
import { localAssets } from './spot-test-assets.mjs';

const id='w234934608';
const read=()=>JSON.parse(readFileSync(new URL('../data/spots/fremont-troll.json',import.meta.url)));

test('3615 Whitman yields to new OSM measurements, finishes, parts or outlines',()=>{
    const b=spotHeightData(read()).buildings.find(b=>b.id===id);
    function guard(row,skip=[]) {
        return whitmanSource({data:{id:'fremont-troll',buildings:[row]},skipBuildings:new Set(skip)});
    }
    assert.equal(guard(b),b);
    assert.equal(guard(b,[id]),undefined);
    for(const patch of [{part:true},{hasParts:true},{h:11},{lv:4},{estimatedHeight:10},{minH:0},
        {roof:'gabled'},{roofTags:{}},{addr:'3613 Whitman Avenue North'},{c:'#123456'},{mat:'stone'},
        {k:'apartment'},{poly:b.poly.slice(1)},{amenity:'restaurant'}]) {
        assert.equal(guard({...b,...patch}),undefined);
    }
});

test('both sides of Whitman have actual recesses under one ridge with the same mapped collider',async t=>{
    localAssets(t);
    for (const warm of [true,false]) {
        const data=read(), b=data.buildings.find(b=>b.id===id), ring=structuredClone(b.poly);
        if(!warm) delete data.buildingGeometry;
        const visit=await loadSpot('fremont-troll',null,{data});
        try {
            const {ctx}=visit, B=ctx.extras.buildings;
            assert.equal(B.sourceGeometry.cacheHit,warm);
            if(warm) assert.ok(B.geometryCache===data.buildingGeometry);
            assert.deepEqual(b.poly,ring);
            const m=B.sourceMembers.find(m=>m.source===id);
            assert.deepEqual(m.footprint,ring);
            const native=ctx.colliders.filter(c=>c.sources?.includes(id));
            assert.equal(native.length,1);
            assert.deepEqual(native[0].poly,ring);
            assert.equal(native[0].y1,m.top);
            const {datum}=B.geometryCache.volumes.find(v=>v.source===id);
            assert.ok(Math.abs(m.top-datum-11)<.001);
            const g=visit.scene.getObjectByName('whitman-3615');
            g.updateMatrixWorld(true);
            assert.equal(g.children.length,2);
            assert.ok(g.children.reduce((t,m)=>t+m.geometry.index.count/3,0)<9000);
            const shoot=(x,y,z,dx,dy=0)=>new Raycaster(new Vector3(x,datum+y,z),new Vector3(dx,dy,0),0,12);
            for(const y of [2,4.83,7.66]) {
                const east=shoot(85,y,-79.33,-1), west=shoot(49,y,-76.16,1);
                for(const ray of [east,west]) assert.equal(ray.intersectObject(B.group).length,0);
                const x=east.intersectObject(g)[0].point.x, xr=west.intersectObject(g)[0].point.x;
                assert.ok(x<78.2 && x>77.89,'Whitman balcony');
                assert.ok(xr>55 && xr<55.24,'Winslow balcony');
                assert.ok(shoot(85,y,-83,-1).intersectObject(g)[0].point.x>79.91,'front window');
            }
            const garage=shoot(84,-1.18,-75.45,-1).intersectObject(g)[0].point;
            assert.ok(garage.x>76.45 && garage.x<76.7);
            const down=z=>shoot(62,13,z,0,-1).intersectObject(g)[0].point.y;
            assert.ok(Math.abs(down(-77.93)-m.top)<.002);
            assert.ok(down(-75)>down(-72));
            assert.ok(ctx.ground.floorAt(53.424,-73.841)>ctx.ground.floorAt(52.894,-73.841));
        } finally {visit.dispose();}
    }
});
