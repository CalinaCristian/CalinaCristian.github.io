import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Vector3 } from '../vendor/three.module.min.js';
import { inPoly } from '../src/spots/kit.js';
import { prepareScauneChurch } from '../src/spots/scenes/scaune-church.js';
import { prepareScauneHouse } from '../src/spots/scenes/scaune-house.js';
import { sourceRecord } from '../src/spots/source-buildings.js';
import { loadSpot } from '../src/spots/index.js';
import { localAssets } from './spot-test-assets.mjs';

const data=JSON.parse(readFileSync(new URL('../data/spots/buc-old-town.json',import.meta.url)));
const church='w129321533',nave='w1180454943',top='w1182204629',house='w1182204623';
const source=id=>data.buildings.find(b=>b.id===id);

test('Scaune rejects a new height, shifted footprint, retagged roof or extra part',()=>{
    const check=(buildings,fn=prepareScauneChurch)=>{
        const ctx={data:{id:data.id,buildings},skipBuildings:new Set(),exclude:[]};
        const build=fn(ctx);
        if(!build)assert.deepEqual([ctx.skipBuildings.size,ctx.exclude.length],[0,0]);
        return !!build;
    };
    const replace=(id,patch)=>data.buildings.map(b=>b.id===id?{...b,...patch}:b);
    assert.ok(check(data.buildings));
    assert.ok(check(data.buildings,prepareScauneHouse));
    for(const [id,patch] of [[church,{lv:3}],[nave,{h:8}],[nave,{rc:'#926041'}],
        [nave,{poly:source(nave).poly.map((a,i)=>i===6?[a[0]+.1,a[1]]:a)}],
        [top,{minH:13}],[top,{roofH:1.4}]])assert.equal(check(replace(id,patch)),false);
    for(const [id,fn] of [[nave,prepareScauneChurch],[house,prepareScauneHouse]]) {
        const extra={...source(id),id:'new',part:true,k:'part'};
        assert.equal(check([...data.buildings,extra],fn),false);
    }
});

test('Scaune has a continuous church roof, two open gates and a stepped day centre',async t=>{
    localAssets(t);
    const spot=await loadSpot('old-town-lipscani',null,{data});
    try{
        const c=spot.ctx,g=spot.scene.getObjectByName('scaune-church'),h=spot.scene.getObjectByName('scaune-house');
        assert.equal(c.extras.buildings.sourceGeometry.cacheHit,true);
        assert.equal(g.children.length,2);
        assert.equal(g.userData.boundary.length,55);
        assert.ok(g.children.reduce((sum,m)=>sum+m.geometry.index.count/3,0)<15000);
        const replaced=new Set([...g.userData.sourceIds,...h.userData.sourceIds]);
        assert.equal(replaced.size,10);
        assert.ok(!data.buildingGeometry.volumes.some(v=>replaced.has(v.source)));
        for(const m of [...g.children,h])for(const a of Object.values(m.geometry.attributes))
            assert.ok(a.array.every(Number.isFinite));
        const footprint=id=>c.colliders.filter(o=>o.source===id);
        assert.equal(footprint(church).length,0);
        const y=sourceRecord(source(church),0,c.ground).datum;
        for(const [id,height] of [[nave,9],['w1180294455',10],['w1180294456',14],[top,17]]) {
            const a=footprint(id);
            assert.equal(a.length,1);
            assert.deepEqual(a[0].poly,source(id).poly);
            assert.ok(Math.abs(a[0].y1-y-height)<.001);
        }
        const d=sourceRecord(source(house),0,c.ground).datum;
        for(const [id,high] of [[house,13],['w1182204624',3]]) {
            const a=footprint(id);
            assert.equal(a.length,1);
            assert.ok(Math.abs(a[0].y1-d-high)<.001);
        }
        for(const id of g.userData.boundary)assert.equal(footprint(id).length,1,id);
        const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0));
        for(const id of ['w1459898901','w1459898902']) {
            const [x,z]=data.ways.find(w=>w.id===id).pts[1];
            ray.ray.origin.set(x,y+20,z);
            assert.equal(ray.intersectObject(g,true).length,0);
        }
        // Sample the entire mapped nave. The tower roof may sit above
        // these rays, so test both tile surfaces as a single mesh.
        const tiles=g.getObjectByName('scaune-church:tiles');
        let samples=0;
        for(let x=481.11;x<509;x+=.41)for(let z=-437.77;z<-422;z+=.43){
            if(!inPoly(x,z,source(nave).poly))continue;
            ray.ray.origin.set(x,y+20,z);
            const [hit]=ray.intersectObject(tiles);
            assert.ok(hit&&hit.point.y>=y+7.599&&hit.point.y<=y+17,'roof gap at '+[x,z]);
            samples++;
        }
        assert.ok(samples>1500);
    }finally{spot.dispose();}
});
