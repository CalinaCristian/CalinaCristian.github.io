import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Vector3 } from '../vendor/three.module.min.js';
import { GeoBatch, inPoly } from '../src/spots/kit.js';
import { prepareParkShelters } from '../src/spots/scenes/pike-park-shelters.js';

const data = JSON.parse(readFileSync(new URL('../data/spots/pike-place.json', import.meta.url)));
const park = data.areas.find(a=>a.id==='w14026690');
const roofs = ['w363244504','w231357661'].map(id=>data.buildings.find(b=>b.id===id));

function build(buildings=roofs,areas=[park]) {
    const boxes = [], paint = [], batch = new GeoBatch();
    const ctx = {
        data:{buildings,areas}, skipBuildings:new Set(),
        ground:{heightAt:(x,z)=>z < -130 ? -4 + .04*(x+268) : -5.7},
        box(x,z,w,d,angle,span){ boxes.push({x,z,w,d,angle,...span}); },
        painter:{poly:p=>paint.push(p)}
    };
    const draw = prepareParkShelters(ctx);
    assert.equal(boxes.length,0);
    draw(batch);
    return {...ctx,paint,boxes,group:batch.build('test')};
}

test('both roofs retain the full OSM perimeter, closed hips and open interiors',()=>{
    const before = JSON.stringify(roofs);
    const {group,skipBuildings,paint} = build();
    assert.deepEqual([...skipBuildings],roofs.map(b=>b.id));
    assert.equal(JSON.stringify(roofs),before);
    assert.equal(paint.length,1);
    for(const pt of paint[0]) assert.ok(inPoly(...pt,park.poly));
    const g = group.getObjectByName('test:roofs').geometry, p = g.attributes.position;
    for (const b of roofs) for(const [x,z] of b.poly) {
        assert.ok(Array.from({length:p.count},(_,i)=>Math.hypot(p.getX(i)-x,p.getZ(i)-z)).some(d=>d<.001));
    }
    for(let i=0;i<p.count;i++) assert.ok(g.attributes.normal.getY(i)>.8);
    for (const [x,z,y] of [[-281.7,-99,-5.7],[-267.84,-143.47,-4]]) {
        const ray = new Raycaster(new Vector3(x,y+1.7,z),new Vector3(0,1,0));
        const hit = ray.intersectObject(group.getObjectByName('test:paint'))[0];
        assert.ok(hit && hit.point.y > y+3.5 && hit.point.y < y+4);
    }
    assert.equal(group.children.length,3);
    assert.ok(group.children.reduce((n,m)=>n+m.geometry.index.count/3,0)<5000);
});

test('the two park posts and four street posts rest on grade and leave the mapped footway clear',()=>{
    const {boxes,ground} = build(), posts = boxes.filter(b=>b.h>2);
    assert.equal(posts.length,6);
    for (const [i,post] of posts.entries()) {
        const target = [[-284.4,-101.75],[-278.95,-96.15],[-269.269,-146.073],
            [-270.631,-144.527],[-265.069,-142.373],[-266.431,-140.827]][i];
        assert.ok(Math.hypot(target[0]-post.x,target[1]-post.z)<.01);
        assert.ok(inPoly(post.x,post.z,roofs[i<2?0:1].poly));
        assert.equal(post.y,ground.heightAt(post.x,post.z));
    }
    assert.equal(boxes.filter(b=>b.h===.79).length,2);
    const path = data.ways.find(w=>w.id==='w609021230').pts;
    for (let i=1;i<path.length;i++) for(let k=0;k<=100;k++) {
        const [x,z] = path[i].map((n,j)=>n+(path[i-1][j]-n)*k/100);
        for (const b of boxes) {
            const c=Math.cos(b.angle), s=Math.sin(b.angle), dx=x-b.x, dz=z-b.z;
            const distance=Math.hypot(Math.max(0,Math.abs(c*dx-s*dz)-b.w),Math.max(0,Math.abs(s*dx+c*dz)-b.d));
            assert.ok(distance>.5);
        }
    }
});

test('conflicting tags, edited rings or missing park fall back independently',()=>{
    const [p,c] = roofs;
    const changed=structuredClone(p); changed.poly[0][0]+=.1;
    assert.deepEqual([...build([changed,c]).skipBuildings],[c.id]);
    assert.deepEqual([...build([p,{...c,roof:'flat'}]).skipBuildings],[p.id]);
    for (const {skipBuildings,boxes,paint} of [build(roofs,[]),build([{...p,k:'yes'},{...c,h:5}])]) {
        assert.equal(skipBuildings.size+boxes.length+paint.length,0);
    }
});
