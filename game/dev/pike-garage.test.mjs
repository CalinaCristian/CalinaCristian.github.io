import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Vector3 } from '../vendor/three.module.min.js';
import { loadSpot } from '../src/spots/index.js';
import { collide } from '../src/spots/walker.js';
import { prepareGarageLink } from '../src/spots/scenes/pike-garage.js';
import { prepareOverlook } from '../src/spots/scenes/pike-overlook.js';
import { localAssets } from './spot-test-assets.mjs';
const read=()=>JSON.parse(readFileSync(new URL('../data/spots/pike-place.json',import.meta.url)));
const ids=['w184870422','w231359017','w231359019','w231359025'];

test('Western garage requires the four outlines, street and bridge approaches, and both parking ways',()=>{
    const data=read(), ctx={data,skipBuildings:new Set()},overlook=prepareOverlook(ctx);
    const get=(d,o=overlook)=>prepareGarageLink({data:d,skipBuildings:new Set()},o);
    assert.deepEqual(get(data).parts.map(b=>b.id),ids);
    assert.equal(get(data,null),undefined);
    assert.equal(get({...data,id:'seattle-center'}),undefined);
    for(const id of ids) {
        for(const change of [{h:17},{poly:data.buildings.find(b=>b.id===id).poly.toReversed()}]) {
            assert.equal(get({...data,buildings:data.buildings.map(b=>b.id===id?{...b,...change}:b)}),undefined);
        }
    }
    for(const id of ['w1257186847','w1257186848','w862468754','w240734859','w240734860'])
        assert.equal(get({...data,ways:data.ways.filter(w=>w.id!==id)}),undefined);
});

test('A clear walk across the parking deck from Western Avenue to Overlook Walk in both directions',async t=>{
    localAssets(t);
    const data=read(),visit=await loadSpot(data.id,null,{data});
    try {
        const {ground,colliders,extras,skipBuildings}=visit.ctx;
        assert.deepEqual(extras.garageLink.ids,ids);
        for(const id of ids) {
            assert.ok(skipBuildings.has(id));
            assert.ok(!extras.buildings.sourceMembers.some(m=>m.source===id));
        }
        const group=visit.scene.getObjectByName('western-garage');
        let triangles=0;
        for(const mesh of group.children) {
            assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite));
            triangles+=mesh.geometry.index.count/3;
        }
        t.diagnostic(triangles+' triangles in '+group.children.length+' batches');
        assert.ok(triangles<12000 && group.children.length<=2);
        const path=id=>data.ways.find(w=>w.id===id).pts;
        function walk(route,feet) {
            for(let i=1;i<route.length;i++) {
                const a=route[i-1],b=route[i],n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/.09);
                for(let j=0;j<=n;j++) {
                    const [x,z]=a.map((v,k)=>v+(b[k]-v)*j/n);
                    const y=ground.groundAt(x,z,feet),hit=collide(colliders,x,z,.32,y+.19);
                    assert.ok(Math.abs(y-feet)<.19,`step at ${x},${z} from ${feet} to ${y}`);
                    assert.ok(!hit,`obstacle at ${x},${z}: ${JSON.stringify(hit?.hit)}`);
                    feet=y;
                }
            }
            return feet;
        }
        const route=[...path('w1233130037').slice(-3),...path('w862468754').slice(1),...path('w1257186848').slice(1),...path('w1257186847').slice(1)];
        const {bridge,grade}=extras.garageLink;
        visit.scene.updateMatrixWorld(true);
        const roof=(x,z)=>new Raycaster(new Vector3(x,0,z),new Vector3(0,-1,0))
            .intersectObject(group,true)[0].point.y;
        assert.ok(Math.abs(roof(-153,38.1)-grade(-153,38.1)-2.91)<.01);
        assert.ok(Math.abs(roof(-157.1,34.6)-grade(-157.1,34.6))<.01);
        assert.ok(Math.abs(roof(-154,14)+9.42)<.02);
        assert.ok(Math.abs(roof(-166,7)+3.9)<.02);
        const east=walk(route,bridge);
        assert.ok(Math.abs(east-ground.heightAt(...route.at(-1)))<.19);
        assert.ok(Math.abs(walk(route.toReversed(),east)-bridge)<.15);
        const lane=[...path('w240734859'),...path('w240734860').slice(1)];
        const start=ground.heightAt(...lane[0]),end=grade(...lane.at(-1));
        assert.ok(Math.abs(walk(lane,start)-end)<.15);
        assert.ok(Math.abs(walk(lane.toReversed(),end)-start)<.15);
        for(const name of ["Madame Lazonga's","Kubode"])
            assert.ok(extras.shops.rows.some(s=>s.name===name && s.placed),name);
        assert.equal(extras.buildings.sourceGeometry.cacheHit,true);
    } finally {visit.dispose();}
});
