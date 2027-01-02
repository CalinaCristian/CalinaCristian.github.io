import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Vector3 } from '../vendor/three.module.min.js';
import { loadSpot } from '../src/spots/index.js';
import { prepareOverlook } from '../src/spots/scenes/pike-overlook.js';
import { collide } from '../src/spots/walker.js';
import { localAssets } from './spot-test-assets.mjs';

const cafe='w1256939013', shade='w1256939000', aquarium='w1256939021';
const read=()=>JSON.parse(readFileSync(new URL('../data/spots/pike-place.json',import.meta.url)));

test('Overlook Walk replaces only the paired layer two records on their original bridge', () => {
    const data=read(), deck=data.areas.find(d=>d.id==='w1256939020');
    const buildings=data.buildings.filter(b=>[cafe,shade,aquarium].includes(b.id));
    const run=(id,patch,area=deck) => {
        const skipBuildings=new Set();
        const plan=prepareOverlook({ skipBuildings, data:{
            ...data, areas:[area], buildings:buildings.map(b=>b.id===id?{...b,...patch}:b) } });
        assert.deepEqual([...skipBuildings],plan?[cafe,shade]:[]);
        return plan;
    };
    assert.equal(run().p,deck.poly);
    for(const [id,patch] of [[cafe,{layer:1}],[cafe,{lv:2}],[cafe,{name:'Other'}],[shade,{k:'yes'}],
        [shade,{poly:buildings.find(b=>b.id===shade).poly.toReversed()}],[shade,{h:3}],[aquarium,{h:12}]])
        assert.equal(run(id,patch),undefined);
    for(const area of [{...deck,layer:'0'},{...deck,poly:deck.poly.slice(1)},
        {...deck,poly:deck.poly.with(42,[-250,48.5])}])
        assert.equal(run(null,null,area),undefined);
});

test('Pike Place has two walkable levels at the crossing and clear stairs through to the aquarium roof', async t => {
    localAssets(t);
    const data=read(), original=data.buildings.filter(b=>[cafe,shade].includes(b.id)).map(b=>structuredClone(b.poly));
    const visit=await loadSpot('pike-place',null,{data});
    try {
        const {ctx,colliders}=visit, buildings=ctx.extras.buildings, ground=ctx.ground;
        assert.equal(buildings.sourceGeometry.cacheHit,true);
        assert.deepEqual(data.buildings.filter(b=>[cafe,shade].includes(b.id)).map(b=>b.poly),original);
        assert.equal(buildings.sourceMembers.some(m=>[cafe,shade].includes(m.source)),false);
        const Y=buildings.sourceMembers.find(m=>m.source===aquarium).top;
        assert.deepEqual(ctx.extras.shops.rows.filter(r=>r.name==='Boon Boona Coffee'),[{name:'Boon Boona Coffee',hero:true}]);
        const group=visit.scene.getObjectByName('overlook-walk');
        let tris=0;
        assert.equal(group.children.length,5);
        for (const mesh of group.children) {
            assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite));
            tris+=mesh.geometry.index.count/3;
        }
        assert.ok(tris<25500);
        const pts=id=>data.ways.find(w=>w.id===id).pts;
        const cross=(path,start) => {
            let y=start;
            for(let i=1;i<path.length;i++) {
                const a=path[i-1],b=path[i];
                const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.095);
                for(let k=1;k<=n;k++) {
                    const [x,z]=a.map((v,j)=>v+(b[j]-v)*k/n);
                    const next=ground.groundAt(x,z,y);
                    assert.ok(Math.abs(next-y)<.19,`drop from ${y} to ${next} at ${x},${z}`);
                    assert.ok(!collide(colliders,x,z,.32,next+.2),`collision at ${x},${z}`);
                    y=next;
                }
            }
            return y;
        };
        const steps=[[-276.25,56.44],[-267.48,53.22],[-263.68,52.19],[-250.1,48.5],[-242,47],[-225.3,45.2]];
        const base=ground.heightAt(...steps[0]);
        assert.equal(cross(steps,base),Y);
        assert.ok(Math.abs(cross(steps.toReversed(),Y)-base)<.19);
        const over=pts('w1256939008');
        const stairsToRoof=[over[1],[-231,56],[-231.2,62],[-232,75],[-235,85],[-232,92],[-212,115]];
        const publicRuns=[over,stairsToRoof,pts('w1233130037').slice(0,5),pts('w1233114975').slice(2)];
        for (const route of publicRuns) {
            assert.equal(cross(route,Y),Y);
            assert.equal(cross(route.toReversed(),Y),Y);
        }
        const street=pts('w1256939017');
        assert.ok(cross(street,ground.heightAt(...street[0]))<Y-9);
        const [x,z]=street[2];
        assert.equal(ground.groundAt(x,z,Y),Y);
        const ray=(x,z)=>new Raycaster(new Vector3(x,Y+9,z),new Vector3(0,-1,0)).intersectObject(group,true)[0];
        assert.ok(Math.abs(ray(x,z).point.y-Y)<.01);
        assert.ok(ray(-208.5,16).point.y>Y+4);
        assert.ok(ray(-198,39).point.y>Y+4);
        assert.ok(collide(colliders,-208.5,16,.32,Y+.2));
        assert.ok(!collide(colliders,-208.5,16,.32,ground.heightAt(-208.5,16)+.2));
    } finally { visit.dispose(); }
});
