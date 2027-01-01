import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Color, Raycaster, Vector3 } from '../vendor/three.module.min.js';
import { loadSpot } from '../src/spots/index.js';
import { localAssets } from './spot-test-assets.mjs';
import { albionGarage } from '../src/spots/scenes/fremont-albion.js';
import { spotHeightData, spotWallColour } from '../src/spots/wall-review.js';

const read = () => JSON.parse(readFileSync(new URL('../data/spots/fremont-troll.json',import.meta.url)));
const id = 'w234934702';
const find = d => d.buildings.find(b=>b.id===id);

test('Albion detail yields to source changes and building replacements',()=>{
    const row = find(spotHeightData(read()));
    for (const change of [{h:3},{roof:'hipped'},{k:'garage'},{name:'A'},{shop:'retail'},
        {estimatedHeight:4},{part:true},{mat:'wood'},{holes:[]},{poly:row.poly.slice(1)},{c:'#abcdef'}]) {
        const data = {id:'fremont-troll',buildings:[{...row,...change}]};
        assert.equal(albionGarage({data,skipBuildings:new Set()}),undefined);
    }
    assert.equal(albionGarage({data:spotHeightData(read()),skipBuildings:new Set([id])}),undefined);
});

test('Albion south siding keeps the full source garage and native gable on both render paths',async t=>{
    localAssets(t);
    for (const cached of [true,false]) {
        const data = read(), original = find(data);
        if (!cached) delete data.buildingGeometry;
        const visit = await loadSpot('fremont-troll',null,{data});
        try {
            const {ctx} = visit, B = ctx.extras.buildings, b = find(ctx.data);
            assert.equal(B.sourceGeometry.cacheHit,cached);
            assert.ok(B.sourceMembers.some(m=>m.source===id));
            assert.deepEqual(b.poly,original.poly);
            assert.equal(spotWallColour(b),'#baaba3');
            const v = B.geometryCache.volumes.find(r=>r.source===id);
            assert.ok(Math.abs(v.roofTop-v.datum-3)<.001);
            assert.ok(ctx.colliders.some(c=>c.source===id && c.poly.length===8));
            const group = visit.scene.getObjectByName('fremont-albion');
            assert.equal(group?.userData.source,id);
            assert.equal(group.children.length,2);
            assert.ok(group.children.reduce((n,m)=>n+m.geometry.index.count/3,0)<275);
            const g = group.getObjectByName('fremont-albion:paint').geometry;
            const col = g.attributes.color, tone = new Color('#baaba3');
            assert.ok(Math.abs(col.getX(0)-tone.r)<.005 && Math.abs(col.getY(0)-tone.g)<.005 &&
                Math.abs(col.getZ(0)-tone.b)<.005);
            const at = y => new Raycaster(new Vector3(149.1,y,-141),new Vector3(0,0,-1)).intersectObject(group)[0].point.z;
            const siding = at(v.h-1), window = at(v.h-.4), eave = at(v.h-.04);
            assert.ok(siding>-142.9 && window>siding && eave>window);
        } finally { visit.dispose(); }
    }
});
