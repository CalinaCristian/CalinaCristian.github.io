import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Vector3 } from '../vendor/three.module.min.js';
import { inPoly } from '../src/spots/kit.js';
import { carriagewayTest } from '../src/spots/osm.js';
import { addSontu } from '../src/spots/scenes/arcul-sontu.js';
import { spotHeightData, spotWallData } from '../src/spots/wall-review.js';
import { localAssets } from './spot-test-assets.mjs';

const raw=JSON.parse(readFileSync(new URL('../data/spots/arcul-de-triumf.json',import.meta.url)));
const north='w282198619', south='w533579295';
const find=(data,id)=>data.buildings.find(b=>b.id===id);

test('Șonțu 8 shares the 8473 building profile across a party wall without duplicating the pin',()=>{
    const a=find(raw,north), b=find(raw,south);
    const x=(26.082542-raw.origin.lon)*raw.projection.mLon;
    const z=(raw.origin.lat-44.466174)*raw.projection.mLat;
    assert.ok(inPoly(x,z,a.poly));
    assert.ok(!inPoly(x,z,b.poly));
    assert.deepEqual(a.poly.slice(1,3),b.poly.slice(0,2));
    const data=spotHeightData(raw), painted=spotWallData(data);
    assert.equal(find(data,north).inventoryPin,8473);
    assert.equal(find(data,south).inventoryPin,undefined);
    for(const id of [north,south]){
        const r=find(data,id);
        assert.deepEqual([r.estimatedHeight,r.reviewedFloors,r.estimatedRoof],[19,6,'flat']);
        assert.equal(find(painted,id).k,'office');
        assert.equal(find(raw,id).estimatedHeight,undefined);
        assert.equal(find(raw,id).poly,r.poly);
    }
    assert.equal(b.k,'yes');
    for(const patch of [{addr:'6'},{poly:b.poly.toReversed()},{estimatedLevels:4},{estimatedRoof:'hipped'},
        {roof:'gabled'},{roofH:1},{roofTags:{'roof:levels':1}},{h:23},{lv:6},{hasParts:true}]){
        const changed={...b,...patch};
        assert.equal(spotHeightData({id:raw.id,buildings:[changed]}).buildings[0],changed);
    }
});

function build(data,skipBuildings=new Set()){
    const boxes=[], groups=[], onRoad=carriagewayTest(data);
    const signs=addSontu({data,onRoad,skipBuildings,extras:{buildings:{geometryCache:data.buildingGeometry}},
        box:(...a)=>boxes.push(a),add:g=>groups.push(g)});
    return {boxes,groups,signs,onRoad};
}

test('both Șonțu wings have recessed green strips and a projecting stone colonnade clear of the road',t=>{
    localAssets(t);
    const data=spotHeightData(raw), before=structuredClone([find(data,north),find(data,south)]);
    const {boxes,groups,signs,onRoad}=build(data);
    assert.deepEqual(signs,new Set(['n5176362573','n8743033293','n8743033294']));
    assert.equal(groups.length,1);
    const meshes=groups[0].children;
    assert.ok(meshes.length<=2);
    assert.ok(meshes.reduce((total,m)=>total+m.geometry.index.count/3,0)<=3500);
    for(const m of meshes) for(const attr of Object.values(m.geometry.attributes))
        assert.ok(attr.array.every(Number.isFinite));
    assert.equal(boxes.length,16);
    for(const [x,z,hw,hd] of boxes) assert.ok(!onRoad(x,z,Math.hypot(hw,hd)));
    for(const b of before){
        const [ax,az]=b.poly[0], [bx,bz]=b.poly[b.id===south?3:1];
        const side=new Vector3(bz-az,0,ax-bx).normalize();
        const datum=data.buildingGeometry.volumes.find(v=>v.source===b.id).datum;
        const depth=y=>{
            const origin=new Vector3((ax+bx)/2,datum+y,(az+bz)/2).addScaledVector(side,-3);
            const [hit]=new Raycaster(origin,side,0,3).intersectObjects(meshes);
            assert.ok(hit,b.id+' at '+y);
            return 3-hit.distance;
        };
        assert.ok(Math.abs(depth(4.5)-1.149)<.01);
        assert.ok(Math.abs(depth(6.2)-.462)<.02);
        assert.deepEqual(find(data,b.id),b);
    }
});

test('Șonțu avoids replacements, stale heights and unverified plaques',t=>{
    localAssets(t);
    const data=spotHeightData(raw);
    assert.equal(build(raw).groups.length,0);
    assert.equal(build({...data,buildingGeometry:null}).groups.length,0);
    assert.equal(build({...data,pois:[]}).signs.size,0);
    const result=build(data,new Set([north]));
    assert.deepEqual(result.groups[0].userData.ids,[south]);
    assert.deepEqual(result.signs,new Set(['n5176362573']));
    for(const patch of [{estimatedHeight:18},{c:'#abc'},{shop:'florist'},{poly:find(raw,south).poly.toReversed()}]){
        const b={...find(data,south),...patch};
        assert.equal(build({...data,buildings:[b]}).groups.length,0);
    }
});
