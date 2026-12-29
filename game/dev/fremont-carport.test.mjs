import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { Raycaster, Vector3 } from '../vendor/three.module.min.js';
import { spotMapData } from '../src/explore.js';
import { loadSpot } from '../src/spots/index.js';
import { reserveFremontAlley } from '../src/spots/scenes/fremont-carport.js';
import { sourceRecord } from '../src/spots/source-buildings.js';
import { collide } from '../src/spots/walker.js';
import { spotHeightData, spotWallColour } from '../src/spots/wall-review.js';
import { localAssets } from './spot-test-assets.mjs';

const read = () => JSON.parse(readFileSync(new URL('../data/spots/fremont-troll.json',import.meta.url)));
const find = (data,id) => data.buildings.find(b=>b.id===id);
const canopy='w234934647', garage='w234934635';

test('Fremont alley geometry defers to revised OSM tags, shapes and heights', () => {
    const rows=spotHeightData(read());
    for (const id of [canopy,garage]) {
        const b=find(rows,id);
        for (const change of [{h:4},{lv:2},{k:'garage'},{minLv:0},{roof:'hipped'},{shop:'convenience'},
            {c:'#acbdef'},{mat:'wood'},{holes:[]},{part:true},{poly:b.poly.slice(1)},{estimatedHeight:9}]) {
            const data={id:rows.id,buildings:[{...b,...change}]}, skipBuildings=new Set();
            assert.equal(reserveFremontAlley({data,skipBuildings}),undefined);
            assert.equal(skipBuildings.size,0);
        }
    }
});

test('the 919 canopy has two open bays on both paths and the 914 shed remains enclosed', async t => {
    localAssets(t);
    for (const warm of [true,false]) {
        const data=read(), original=structuredClone(find(data,canopy));
        if (!warm) delete data.buildingGeometry;
        const visit=await loadSpot('fremont-troll',null,{data});
        try {
            const {ctx}=visit, B=ctx.extras.buildings, row=find(ctx.data,canopy);
            const {datum}=sourceRecord(row,0,ctx.ground);
            assert.equal(B.sourceGeometry.cacheHit,warm);
            assert.equal(row.reviewedFloors,1);
            assert.equal(row.c,undefined);
            assert.equal(spotWallColour(row),'#ae7346');
            assert.equal(spotWallColour(find(ctx.data,garage)),'#e2d2b6');
            assert.equal(find(data,canopy).k,original.k);
            assert.deepEqual(find(spotMapData(visit),canopy).poly,original.poly);
            assert.ok(B.sourceGeometry.heroReplacements.includes(canopy));
            assert.ok(!B.sourceMembers.some(m=>m.source===canopy));
            assert.ok(ctx.painter.ops.some(o=>o.poly===row.poly));
            const solids=ctx.colliders.filter(c=>c.source===canopy);
            const roof=solids.find(c=>c.poly===row.poly);
            assert.equal(roof.y1,datum+1.75);
            assert.ok(Math.abs(roof.y1-roof.y0-.18)<1e-6);
            assert.equal(solids.length,4);
            const group=visit.scene.getObjectByName('fremont-carport');
            const sheet=group.getObjectByName('fremont-carport:sheet');
            assert.ok(sheet.material.transparent && !sheet.material.depthWrite);
            assert.equal(sheet.castShadow,false);
            const testAt=(x,z)=>collide(ctx.colliders,x,z,.3,ctx.ground.heightAt(x,z));
            for (const [x,z] of [[55.48,13.96],[58.34,14.61]]) {
                assert.equal(testAt(x,z),null,'clear bay at standing height');
                const ray=new Raycaster(new Vector3(x,datum+5,z),new Vector3(0,-1,0));
                const hit=ray.intersectObject(group)[0];
                assert.equal(hit.object,sheet);
                assert.ok(Math.abs(hit.point.y-roof.y1)<1e-5);
            }
            assert.equal(testAt(56.91,14.29).hit.source,canopy,'solid centre divider');
            assert.equal(testAt(52.4,24.1).hit.source,garage);
            assert.ok(B.sourceMembers.some(m=>m.source===garage));
            const posts=ctx.colliders.filter(c=>c.source===garage && c.post);
            assert.equal(posts.length,2);
            assert.ok(posts.every(p=>p.poly.every(([x,z])=>!ctx.roads.inCarriage(x,z,.15))));
            const shed=visit.scene.getObjectByName('fremont-garage-cladding');
            assert.equal(group.children.length+shed.children.length,3);
            assert.ok([...group.children,...shed.children].reduce((n,m)=>n+m.geometry.index.count/3,0)<3300);
        } finally { visit.dispose(); }
    }
});
