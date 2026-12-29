import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Vector3 } from '../vendor/three.module.min.js';
import { spotHeightData } from '../src/spots/wall-review.js';
import { carriagewayTest } from '../src/spots/osm.js';
import { addVenezia, veneziaBackdrop } from '../src/spots/scenes/hotel-venezia.js';
import { kogalniceanuBackdrop } from '../src/spots/scenes/cismigiu-kogalniceanu.js';
import { localAssets } from './spot-test-assets.mjs';

const data=spotHeightData(JSON.parse(readFileSync(new URL('../data/spots/cismigiu.json',import.meta.url))));
const id='w170814776', b=data.buildings.find(b=>b.id===id);
const v=data.buildingGeometry.volumes.find(v=>v.source===id), road=carriagewayTest(data);

function draw({scene=data,cache=data.buildingGeometry,skip=new Set(),onRoad=road}={}) {
    let group;
    const boxes=[];
    const ctx={data:scene,skipBuildings:skip,extras:{buildings:{geometryCache:cache}},
        add(g){ group=g; },box(...args){ boxes.push(args); },onRoad};
    addVenezia(ctx);
    return {group,boxes,bays:ctx.extras.shopBays};
}

test('Hotel Venezia leaves the Cișmigiu source and the adjacent Kogălniceanu treatment intact', t=>{
    localAssets(t);
    const source=structuredClone(b),volume=structuredClone(v);
    const neighbour=kogalniceanuBackdrop(data), backdrop=veneziaBackdrop(neighbour);
    assert.equal(backdrop.buildingGeometry,data.buildingGeometry);
    assert.equal(backdrop.pois,data.pois);
    neighbour.buildings.forEach((item,i)=>{
        if (item===b) assert.deepEqual(backdrop.buildings[i],{...b,k:'hotel'});
        else assert.equal(backdrop.buildings[i],item);
    });

    const {group,bays,boxes}=draw();
    assert.equal(group.userData.sourceId,id);
    assert.ok(group.children.length<=3);
    let tris=0;
    for (const m of group.children) {
        assert.equal(m.castShadow,false);
        assert.ok(m.geometry.attributes.position.array.every(Number.isFinite));
        assert.ok(m.geometry.attributes.normal.array.every(Number.isFinite));
        tris+=m.geometry.index.count/3;
    }
    assert.ok(tris<=4600);
    assert.deepEqual(bays.map(bay=>bay.slot),[6,3,6]);
    assert.ok(bays.every(bay=>bay.fixedLayout && bay.framed));
    assert.equal(boxes.length,4); // Three pairs of terrace seats, one entrance
    for (const [x,z,w,d] of boxes) assert.ok(!road(x,z,Math.hypot(w,d)));
    assert.equal(draw({onRoad:()=>true}).boxes.length,1);
    assert.deepEqual(b,source);
    assert.deepEqual(v,volume);

    // Look east through the curved glass and up to the centred window.
    const ray=(y,z=237.3)=>new Raycaster(new Vector3(-250,v.datum+y,z),
        new Vector3(1,0,0),0,10).intersectObject(group)[0];
    const centre=ray(1.826,237.37), side=ray(1.826,237.95);
    assert.ok(centre.object.material.transparent);
    assert.ok(centre.distance<side.distance-.1);
    for (const z of [237.2,237.4]) {
        const window=ray(13.84,z);
        assert.ok(Math.abs(window.point.x+244.876)<.001);
    }
    const apex=new Raycaster(new Vector3(-241.824,v.datum+24,237.245),
        new Vector3(0,-1,0),0,10).intersectObject(group)[0];
    assert.ok(apex.point.y>v.roofTop+2 && apex.point.y<v.roofTop+2.5);
});

test('Hotel Venezia suppresses the fittings after a remap, replacement, or profile change',()=>{
    for(const patch of [{k:'apartments'},{shop:'bakery'},{c:'#ccbfaa'},{estimatedRoof:'flat'},
        {reviewedFloors:4},{estimatedLevels:5},{part:true},{hasParts:true},{roofH:4},{h:21},
        {lv:6},{mat:'brick'},{tourism:null},{poly:b.poly.slice().reverse()}]) {
        const scene={...data,buildings:[{...b,...patch}]};
        assert.equal(veneziaBackdrop(scene),scene);
        assert.equal(draw({scene}).group,undefined);
    }
    const scene={...data,id:'buc-parliament'};
    assert.equal(veneziaBackdrop(scene),scene);
    assert.equal(draw({scene}).group,undefined);
    assert.equal(draw({skip:new Set([id])}).group,undefined);
    assert.equal(draw({cache:{volumes:[{...v,roofTop:v.roofTop+.28}]}}).group,undefined);
});
