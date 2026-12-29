import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from '../vendor/three.module.min.js';
import { Ground } from '../src/spots/ground.js';
import { distPolyline, inPoly } from '../src/spots/kit.js';
import { prepareParkResidence } from '../src/spots/scenes/cismigiu-apartments.js';
import { spotHeightData } from '../src/spots/wall-review.js';

const source=JSON.parse(readFileSync(new URL('../data/spots/cismigiu.json',import.meta.url)));
const lot=source.buildings.find(b=>b.id==='w1478732491');
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
function setup(change={},scene='cismigiu') {
    const data=spotHeightData({id:scene,buildings:[{...lot,...change}]});
    const ctx={data, ground:new Ground(source.terrain), skipBuildings:new Set(), exclude:[],
        groups:[], walls:[], add(group){this.groups.push(group);},
        poly(poly,options){this.walls.push({poly,...options});}};
    const finish=prepareParkResidence(ctx);
    return {ctx,finish};
}
test('Park Residence retains both OSM setbacks, its six storeys and exactly one collider',()=>{
    const original=structuredClone(lot), {ctx,finish}=setup();
    assert.deepEqual(ctx.skipBuildings,new Set([lot.id]));
    assert.deepEqual(ctx.exclude,[lot.poly]);
    assert.equal(ctx.groups.length,0);
    finish();
    assert.deepEqual(ctx.data.buildings[0],original);
    assert.equal(ctx.walls.length,1);
    assert.equal(ctx.walls[0].source,lot.id);
    assert.equal(ctx.walls[0].poly,lot.poly);
    const [group]=ctx.groups, {datum,roof,floors,sourceId}=group.userData;
    assert.equal(sourceId,lot.id);
    assert.equal(floors,6);
    assert.equal(ctx.walls[0].y1,datum+roof);
    assert.equal(group.children.length,4);
    assert.ok(group.children.reduce((sum,m)=>sum+m.geometry.index.count/3,0)<18000);
    for(const m of group.children) {
        for (const a of Object.values(m.geometry.attributes)) assert.ok(a.array.every(Number.isFinite));
    }
    const brick=group.getObjectByName('cismigiu-park-residence:facing');
    const p=brick.geometry.getAttribute('position');
    for(const [x,z] of lot.poly) assert.ok(Array.from({length:p.count},(_,i)=>i).some(i=>
        Math.abs(p.getX(i)-x)<.001 && Math.abs(p.getZ(i)-z)<.001 && Math.abs(p.getY(i)-datum-roof)<.001));
    const ink=brick.material.map.image.data;
    assert.ok(new Set(ink.filter((_,i)=>i%4===0)).size>60);
    const bars=group.getObjectByName('cismigiu-park-residence:balusters').material;
    assert.ok(bars.alphaTest>0 && bars.map.image.data.includes(0));
    // The brick between the paired bedroom windows over the lobby stays
    // unbroken. The two flanking openings must show glass from the court.
    const [x,z]=lot.poly[5], [u,v]=lot.poly[4], len=distance(lot.poly[5],lot.poly[4]);
    const dx=(u-x)/len,dz=(v-z)/len;
    function materialAt(s) {
        const origin=new THREE.Vector3(x+dx*s-7*dz,datum+8.45,z+dz*s+7*dx);
        return new THREE.Raycaster(origin,new THREE.Vector3(dz,0,-dx)).intersectObject(group,true)[0].object;
    }
    assert.equal(materialAt(len/2),brick);
    for(const s of [14.61,len-14.61]) assert.equal(materialAt(s).material.name,'spot-glass');
});

test('Park Residence floor plans set the balcony depths and protect the neighbour on the north side',()=>{
    const {ctx,finish}=setup();
    finish();
    const {decks}=ctx.groups[0].userData;
    const levels=[...new Set(decks.map(d=>d.y))];
    assert.deepEqual(levels.map(y=>decks.filter(d=>d.y===y).length),[7,7,7,7,9]);
    const neighbour=source.buildings.find(b=>b.id==='w39340332').poly;
    for(const {face,slab:[a,b,c,d]} of decks) {
        const w=distance(a,b), depths=[distance(a,d),distance(b,c)].sort((l,r)=>l-r);
        const dims=[w,...depths.map(depth=>depth-.025)].map(n=>+n.toFixed(2));
        if(face===1) {
            assert.deepEqual(dims,w>6?[7.85,1.12,1.12]:[5.42,1.14,2.45]);
            for(const p of [a,b,c,d]) {
                assert.ok(!inPoly(...p,neighbour));
                assert.ok(distPolyline(...p,[...neighbour,neighbour[0]]).d>.32);
            }
        } else if(face===5) assert.deepEqual(dims,[w>5.4?5.48:5.35,2.72,2.72]);
        else assert.deepEqual(dims,[4.95,2.25,2.25]);
    }
});

test('A source change leaves the ordinary Cișmigiu builder in charge',()=>{
    for(const patch of [{lv:7},{h:23},{estimatedHeight:19},{roof:'flat'},{c:'red'},{mat:'glass'},
        {shop:'cafe'},{part:true},{holes:[lot.poly]},{poly:lot.poly.slice().reverse()}]) {
        const {ctx,finish}=setup(patch);
        assert.equal(finish,undefined);
        assert.equal(ctx.skipBuildings.size+ctx.exclude.length,0);
    }
    assert.equal(setup({},'buc-old-town').finish,undefined);
});
