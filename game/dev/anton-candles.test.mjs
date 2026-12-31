import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Vector3 } from '../vendor/three.module.min.js';
import { localAssets } from './spot-test-assets.mjs';
import { spotHeightData } from '../src/spots/wall-review.js';
import { hasAntonCandles, antonCandles } from '../src/spots/scenes/anton-candles.js';

const raw=JSON.parse(readFileSync(new URL('../data/spots/buc-old-town.json',import.meta.url)));
const building=spotHeightData(raw).buildings.find(b=>b.id==='w658220828');
const volume=raw.buildingGeometry.volumes.find(v=>v.source===building.id);

test('Only the untagged surveyed candle shelter at Curtea Veche receives this trim',()=>{
    assert.ok(hasAntonCandles(building));
    assert.equal(building.estimatedHeight,3.75);
    assert.equal(building.reviewedFloors,1);
    assert.ok(Math.abs(volume.h-volume.datum-3.75)<.001);
    for(const change of [{id:'other'},{part:true},{holes:[[]]},{hasParts:true},{h:3.75},{lv:1},
        {minH:0},{minLv:0},{roofH:1},{roofTags:{}},{roof:'flat'},{estimatedRoof:'hipped'},
        {reviewedFloors:2},{estimatedHeight:4},{poly:[...building.poly].reverse()}]) {
        assert.equal(hasAntonCandles({...building,...change}),false);
    }
});

test('Arched niches and canopy follow the exterior bend and leave a clear lane',t=>{
    localAssets(t);
    const groups=[];
    const ctx={extras:{buildings:{geometryCache:{volumes:[volume]}}},
        add:g=>groups.push(g)};
    const original=JSON.stringify([volume,building]);
    antonCandles(ctx,building);
    assert.equal(JSON.stringify([volume,building]),original);
    assert.equal(groups.length,1);
    const [g]=groups;
    assert.equal(g.name,'anton-candles');
    assert.equal(g.userData.source,building.id);
    assert.deepEqual(g.children.map(o=>o.name).sort(),['anton-candles:glow','anton-candles:masonry','anton-candles:paint']);
    const tris=g.children.reduce((n,o)=>n+o.geometry.index.count/3,0);
    assert.ok(tris<3400,'Shelter triangles '+tris);
    for (const o of g.children) {
        const positions=o.geometry.attributes.position;
        assert.ok(positions.array.every(Number.isFinite));
        for (let i=0;i<positions.count;i++) assert.ok(positions.getY(i)<=volume.h+.001);
    }
    // Probe the steel fascia and the lip of the wax trays from outside.
    for(let i=1;i<=5;i++) {
        const [x,z]=building.poly[i], [u,v]=building.poly[i+1];
        const n=new Vector3(z-v,0,u-x).normalize();
        const s=.5/[0,4,5,1,1,8][i];
        const a=x+s*(u-x), b=z+s*(v-z);
        function hit(y) {
            const p=new Vector3(a,y,b).addScaledVector(n,1.4);
            return new Raycaster(p,n.clone().negate(),0,1.4).intersectObject(g)[0]?.distance;
        }
        assert.ok(Math.abs(hit(volume.datum+2.83)-.35)<.01,'fascia on edge '+i);
        assert.ok(Math.abs(hit(volume.datum+(i===1 ? .38 : .86))-1.086)<.02,'tray on edge '+i);
        assert.ok(hit(volume.datum+1.70)>1,'walking clearance on edge '+i);
    }
    const wrong={...volume,h:volume.h+1};
    ctx.extras.buildings.geometryCache.volumes=[wrong];
    antonCandles(ctx,building);
    assert.equal(groups.length,1);
});
