import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Vector3 } from '../vendor/three.module.min.js';
import { loadSpot } from '../src/spots/index.js';
import { inPoly, distPolyline } from '../src/spots/kit.js';
import { sourceRecord } from '../src/spots/source-buildings.js';
import { prepareMonteCarlo } from '../src/spots/scenes/cismigiu-monte-carlo.js';
import { localAssets } from './spot-test-assets.mjs';

const data = JSON.parse(readFileSync(new URL('../data/spots/cismigiu.json',import.meta.url)));
const building = data.buildings.find(b=>b.id==='w494248651');
const pier = data.areas.find(a=>a.id==='w753761841');
const lake = data.areas.find(a=>a.id==='w16292044').poly;
const approach = data.ways.find(w=>w.id==='w39305748');
const poi = data.pois.find(p=>p.id==='n13015029713');
const rim = pier.poly.slice(9,23);

test('the pier model defers to remapped shores, footprints, POIs and height tags',()=>{
    function prepare({house,jetty,path,use,water=lake,id='cismigiu'}={}) {
        const ctx = { data:{id,buildings:[{...building,...house}],areas:[{...pier,...jetty}],
            ways:[{...approach,...path}],pois:[{...poi,...use}]},skipBuildings:new Set(),skipAreas:new Set(),exclude:[] };
        const result = prepareMonteCarlo(ctx,water,0);
        if (!result) assert.deepEqual([ctx.skipBuildings.size,ctx.skipAreas.size,ctx.exclude.length],[0,0,0]);
        return result;
    }
    const model = prepare();
    assert.ok(model);
    const glass = pier.poly.map(([x,z],i,ring)=>{
        const [u,v] = ring[(i+1)%ring.length];
        return model.glazed((x+u)/2,(z+v)/2) ? i : -1;
    }).filter(i=>i>=0);
    assert.deepEqual(glass,[9,10,11,12,13,14,15,16,17,18,19,20,21]);
    for (const house of [{h:4},{lv:3},{roof:'hipped'},{mat:'wood'},{part:true},{minLv:1},{c:'#ddd'},
        {holes:[[]]},{poly:building.poly.slice(1)},{k:'office'},{shop:'yes'},{name:'new'}])
        assert.equal(prepare({house}),undefined);
    for (const change of [{id:'other'},{use:{shop:'cafe'}},{water:lake.slice(1)},{path:{pts:approach.pts.slice(0,-1)}},
        {jetty:{surface:'wood'}},{jetty:{access:'private'}},{jetty:{poly:pier.poly.slice(1)}}])
        assert.equal(prepare(change),undefined);
});

test('Monte Carlo keeps the approach and exposed jetty walkable, with glass on the lakeside arc',async t=>{
    localAssets(t);
    const before = structuredClone([building,pier,approach,lake]);
    const spot = await loadSpot('cismigiu',null,{data});
    try {
        const { _bb, ...mapped } = building; // the scene loader caches the bounding box
        assert.deepEqual([mapped,pier,approach,lake],before);
        const c = spot.ctx, group = spot.scene.getObjectByName('cismigiu-monte-carlo');
        const {shoreY} = c.extras.lakeShore;
        assert.equal(group.userData.sourceId,building.id);
        assert.equal(group.userData.pierId,pier.id);
        assert.ok(group.children.length<=4);
        assert.ok(group.children.reduce((n,m)=>n+m.geometry.index.count/3,0)<9000);
        for (const m of group.children) for (const a of Object.values(m.geometry.attributes))
            assert.ok(a.array.every(Number.isFinite));
        const house = c.colliders.filter(q=>q.source===building.id);
        assert.equal(house.length,1);
        assert.deepEqual(house[0].poly,building.poly);
        const record = sourceRecord(building,0,c.ground);
        assert.equal(house[0].y1,record.datum+record.height);
        const dining = c.colliders.filter(q=>q.source===pier.id);
        assert.equal(dining.length,1);
        const ring = dining[0].poly;
        assert.ok(!c.colliders.some(q=>q.wall && distPolyline(q.x,q.z,rim).d<.45));
        const inPier = q=>inPoly(q.x,q.z,pier.poly);
        assert.ok(!c.trees.some(inPier));
        assert.ok(!c.lampPoints.some(inPier));
        assert.ok(!c.extras.parkFurniture.seats.some(inPier));
        for (const [i,[x,z]] of ring.entries()) {
            const [u,v] = ring[(i+1)%ring.length];
            for (let t=0; t<1; t+=.125) {
                const a=x+(u-x)*t, b=z+(v-z)*t;
                assert.ok(inPoly(a,b,pier.poly) && !inPoly(a,b,lake));
                assert.ok(distPolyline(a,b,[...building.poly,building.poly[0]]).d>3);
                assert.ok(distPolyline(a,b,approach.pts).d>4);
            }
        }
        for (const [x,z] of [[-163,-90],[-154,-113],[-132,-99],[-138,-85]]) {
            assert.ok(inPoly(x,z,pier.poly));
            assert.ok(!inPoly(x,z,building.poly) && !inPoly(x,z,ring));
        }
        const shot = new Raycaster(new Vector3(-112,shoreY+1.8,-97),new Vector3(-1,0,0));
        const hit = shot.intersectObject(group).find(h=>h.object.name.endsWith(':panes'));
        assert.ok(hit && hit.point.x < -118.7 && hit.point.x > -120);
        const down = new Raycaster(new Vector3(-122,shoreY+8,-98),new Vector3(0,-1,0));
        assert.ok(Math.abs(down.intersectObject(group)[0].point.y-dining[0].y1)<.001);
    } finally { spot.dispose(); }
});
