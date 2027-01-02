import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Vector3 } from '../vendor/three.module.min.js';
import { loadSpot } from '../src/spots/index.js';
import { centroid, inPoly, polyArea } from '../src/spots/kit.js';
import { collide } from '../src/spots/walker.js';
import { spotHeightData, spotWallColour } from '../src/spots/wall-review.js';
import { prepareBrezoianuCourt } from '../src/spots/scenes/brezoianu-court.js';
import { localAssets } from './spot-test-assets.mjs';

const raw=JSON.parse(readFileSync(new URL('../data/spots/cismigiu.json',import.meta.url)));
const court='w236193953', front='w236193983';
const rows=[court,front].map(id=>raw.buildings.find(b=>b.id===id));

test('Brezoianu 53–55 preserves the source and declines changed records',()=>{
    const check=(buildings,id='cismigiu')=>{
        const ctx={data:spotHeightData({id,buildings}),skipBuildings:new Set(),exclude:[]};
        const hook=prepareBrezoianuCourt(ctx);
        if(!hook){
            assert.deepEqual(ctx.exclude,[]);
            assert.equal(ctx.skipBuildings.size,0);
        }
        return hook;
    };
    assert.equal(typeof check(rows),'function');
    assert.equal(check(rows,'old-town'),undefined);
    for(const target of rows){
        assert.equal(check(rows.filter(x=>x!==target)),undefined);
        for(const changes of [{poly:target.poly.toReversed()},{k:'garage'},{h:21},{lv:5},{c:'#eeeaaa'},
            {shop:'yes'},{part:true},{minLv:1},{roof:'flat'},{holes:[target.poly]}])
            assert.equal(check(rows.map(b=>b===target?{...b,...changes}:b)),undefined);
    }
});

test('Cișmigiu has open ground, a single rear return, two street facades and a clear Brezoianu lane',async t=>{
    localAssets(t);
    const data=structuredClone(raw),s=await loadSpot(data.id,null,{data});
    try{
        const {extras,ground,colliders,skipBuildings}=s.ctx;
        const group=s.scene.getObjectByName('brezoianu-court');
        assert.ok(group);
        assert.equal(group.children.length,2);
        let tris=0;
        for(const mesh of group.children){
            for(const a of Object.values(mesh.geometry.attributes))assert.ok(a.array.every(Number.isFinite));
            tris+=mesh.geometry.index.count/3;
        }
        t.diagnostic(tris+' triangles in two batches');
        assert.ok(tris<10000);
        assert.equal(extras.buildings.sourceGeometry.cacheHit,true);
        const members=extras.buildings.sourceMembers;
        assert.ok(!members.some(v=>v.source===court));
        assert.ok(skipBuildings.has(court));
        for(const id of [front,'w236193982','w232501820','w236194064','w236194032','w232501970'])
            assert.ok(members.some(v=>v.source===id),id);
        assert.ok(skipBuildings.has('w232501826')&&s.scene.getObjectByName('brezoianu-park'));
        assert.deepEqual(rows.map(b=>b.poly),rows.map(b=>data.buildings.find(x=>x.id===b.id).poly));
        assert.ok(!spotWallColour(rows[0]));
        const {wing,roof,stems}=group.userData;
        assert.equal(wing.length,4);
        assert.ok(Math.abs(Math.abs(polyArea(wing))-41.4)<.0001);
        assert.ok(wing.slice(2).every(p=>inPoly(...p,rows[0].poly)));
        assert.equal(stems.length,5);
        assert.ok(stems.every(p=>inPoly(...p,rows[0].poly)&&!inPoly(...p,wing)));
        const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0));
        const cast=([x,z])=>{
            ray.ray.origin.set(x,48,z);
            return ray.intersectObject(group)[0]?.point.y;
        };
        const collision=(x,z)=>collide(colliders,x,z,.32,ground.heightAt(x,z)+.16);
        assert.ok(Math.abs(cast(centroid(wing))-roof)<.001);
        assert.equal(collision(...centroid(wing))?.hit.source,court);
        for(const p of [[108,-149],[107,-160],[103,-171],[111,-141]]){
            assert.ok(inPoly(...p,rows[0].poly));
            assert.equal(cast(p),undefined);
            assert.equal(collision(...p),null);
        }
        const [a,b]=data.ways.find(w=>w.id==='w119029862').pts.slice(6,8);
        for(let i=0;i<=95;i++)assert.equal(collision(...a.map((v,k)=>v+(b[k]-v)*i/95)),null);
        const [p,q]=rows[1].poly.slice(2);
        const dx=q[0]-p[0],dz=q[1]-p[1],span=Math.hypot(dx,dz);
        const fromWall=(u,d)=>[p[0]+(dx*u-dz*d)/span,p[1]+(dz*u+dx*d)/span];
        assert.ok(collision(...fromWall(26.7,1.48)),'lamp post');
        assert.equal(collision(...fromWall(26.7,.75)),null,'clear between lamp and wall');
        for(const [u,d] of [[8,.28],[21,.54],[41.6,.54]]){
            const y=cast(fromWall(u,d));
            assert.ok(Number.isFinite(y)&&y>17,`window strip or balcony at ${u},${d} hit ${y}`);
        }
    }finally{s.dispose();}
});
