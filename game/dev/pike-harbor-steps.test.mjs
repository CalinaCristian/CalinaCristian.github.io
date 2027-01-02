import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Color, Raycaster, Vector3 } from '../vendor/three.module.min.js';
import { loadSpot } from '../src/spots/index.js';
import { prepareHarborSteps } from '../src/spots/scenes/pike-harbor-steps.js';
import { collide } from '../src/spots/walker.js';
import { localAssets } from './spot-test-assets.mjs';

const ids=['w363197072','w363197073','w457119622'];
const dataFile=()=>JSON.parse(readFileSync(new URL('../data/spots/pike-place.json',import.meta.url)));
const near=(a,b)=>assert.ok(Math.abs(a-b)<.002,`${a} should match ${b}`);

test('Harbor Steps requires the matched outlines and yields to new height and wall evidence',()=>{
    const data=dataFile();
    const buildings=ids.map(id=>data.buildings.find(b=>b.id===id));
    const check=(records,scene=data.id,skip=[])=>prepareHarborSteps({
        data:{id:scene,buildings:records},skipBuildings:new Set(skip),
        extras:{buildings:{geometryCache:data.buildingGeometry}}
    })?.finish();
    assert.equal(check(buildings,'fremont-troll'),undefined);
    assert.equal(check(buildings.slice(0,2)),undefined);
    for (let i=0;i<3;i++) {
        assert.equal(check(buildings,data.id,[ids[i]]),undefined);
        for (const change of [b=>b.poly[0][1]+=.1,b=>b.lv=3,b=>b.h=9,b=>b.minH=1,
            b=>b.c='#c4cfb2',b=>b.mat='glass',b=>b.roof='hipped',b=>b.part=!b.part]) {
            const changed=structuredClone(buildings);
            change(changed[i]);
            assert.equal(check(changed),undefined);
        }
    }
    // A newly exposed source volume must never receive a second enclosure.
    data.buildingGeometry.volumes.find(v=>v.source===ids[2]).surface.walls[0].push([0,1,45,49]);
    assert.equal(check(buildings),undefined);
});

test('The Harbor Steps roof has two walkable levels, a pair of louvres and a measured podium',async t=>{
    localAssets(t);
    const data=dataFile(), visit=await loadSpot(data.id,null,{data});
    try {
        const { extras,ground,colliders }=visit.ctx;
        assert.equal(extras.buildings.sourceGeometry.cacheHit,true);
        assert.equal(extras.buildings.geometryCache,data.buildingGeometry);
        const {top,roof,step}=extras.harborSteps;
        const source=data.buildingGeometry.volumes.find(v=>v.source===ids[1]);
        near(top,source.datum+45);
        near(top-roof,31.4);
        const room=data.buildings.find(b=>b.id===ids[2]);
        const walls=colliders.filter(c=>c.sources?.includes(ids[2]) && c.y0>=top-.01);
        assert.equal(walls.length,2);
        assert.deepEqual(walls[0].poly,room.poly);
        assert.deepEqual(walls[1].poly,step);
        const group=visit.scene.getObjectByName('pike-harbor-steps');
        group.updateMatrixWorld(true);
        assert.equal(group.children.length,1);
        const mesh=group.children[0], triangles=mesh.geometry.index.count/3;
        t.diagnostic(`${triangles} triangles, one opaque batch`);
        assert.ok(triangles<6600);
        const trace=(pt,dir)=>new Raycaster(new Vector3(...pt),new Vector3(...dir)).intersectObject(mesh)[0];
        for (const [x,z,y] of [[48.5,241,top+4.81],[51,249,top+3.95],[54,261,roof]]) {
            near(ground.groundAt(x,z,y+.1),y);
            near(trace([x,y+2,z],[0,-1,0]).point.y,y+.02);
            assert.ok(collide(colliders,x,z,.19,y-.17));
            assert.equal(!!collide(colliders,x,z,.19,y+.33),false);
        }
        const [[ax,az],[bx,bz]]=room.poly.slice(1,3), L=Math.hypot(bx-ax,bz-az);
        const dx=(bx-ax)/L,dz=(bz-az)/L;
        function colour(s) {
            const hit=trace([ax+dx*s-dz,top+1.25,az+dz*s+dx],[dz,0,-dx]);
            return new Color().fromBufferAttribute(mesh.geometry.attributes.color,hit.face.a).getHexString();
        }
        assert.equal(colour(4),'e4e5da');
        assert.equal(colour(7.4),'252b32');
        assert.equal(colour(10.8),'252b32');
    } finally {visit.dispose();}
});
