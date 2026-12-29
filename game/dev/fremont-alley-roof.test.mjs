import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { Vector3, Raycaster } from '../vendor/three.module.min.js';
import { loadSpot } from '../src/spots/index.js';
import { sourceRecord } from '../src/spots/source-buildings.js';
import { reserveAlleyRoof } from '../src/spots/scenes/fremont-alley-roof.js';
import { localAssets } from './spot-test-assets.mjs';

const read = () => JSON.parse(readFileSync(new URL('../data/spots/fremont-troll.json',import.meta.url)));
const id = 'w234930210';

test('the Fremont alley roof defers to new tags and altered footprints', () => {
    const b = read().buildings.find(r=>r.id===id);
    for (const change of [{h:7},{lv:1},{roof:'flat'},{roofTags:{'roof:colour':'red'}},{mat:'wood'},
        {c:'#123456'},{poly:b.poly.slice(1)},{hasParts:true},{k:'shed'}]) {
        const data={id:'fremont-troll',buildings:[{...b,...change}]}, skipBuildings=new Set();
        assert.equal(reserveAlleyRoof({data,skipBuildings}),undefined);
        assert.equal(skipBuildings.size,0);
    }
});

test('the mapped alley ring stays solid under a sloping roof with a dark central cap', async t => {
    localAssets(t);
    const data=read(), b=data.buildings.find(r=>r.id===id), original=structuredClone(b.poly);
    delete data.buildingGeometry;
    const visit=await loadSpot('fremont-troll',null,{data});
    try {
        const {ctx}=visit, B=ctx.extras.buildings, datum=sourceRecord(b,0,ctx.ground).datum;
        assert.deepEqual(b.poly,original);
        assert.ok(B.sourceGeometry.heroReplacements.includes(id));
        assert.ok(!B.sourceMembers.some(m=>m.source===id));
        assert.ok(ctx.painter.ops.some(o=>o.poly===b.poly));
        const solids=ctx.colliders.filter(c=>c.source===id);
        assert.equal(solids.length,1);
        assert.equal(solids[0].poly,b.poly);
        assert.equal(solids[0].y1,datum+4.2);
        const group=visit.scene.getObjectByName('fremont-alley-roof');
        assert.equal(group.children.length,1);
        assert.ok(group.children[0].geometry.index.count/3<=120);
        const heights = [.1,1,2,2.7].map(distance=>{
            const ray=new Raycaster(new Vector3(-143.4+distance,datum+10,-132.04),new Vector3(0,-1,0));
            return ray.intersectObject(group)[0].point.y-datum;
        });
        assert.ok(Math.abs(heights[0]-4.2)<.001);
        assert.ok(heights[1]>heights[2] && heights[2]>heights[3] && heights[3]>2.85);
    } finally { visit.dispose(); }
});
