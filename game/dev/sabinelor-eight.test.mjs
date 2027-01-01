import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Vector3 } from '../vendor/three.module.min.js';
import { localAssets } from './spot-test-assets.mjs';
import { planSpotRoads } from '../src/spots/roads.js';
import { spotHeightData,spotWallColour } from '../src/spots/wall-review.js';
import { addSabinelorEight } from '../src/spots/scenes/sabinelor-eight.js';
import { prepareSabinelorStreet } from '../src/spots/scenes/sabinelor-street.js';

const city=JSON.parse(readFileSync(new URL('../data/spots/buc-parliament.json',import.meta.url)));
const id='w387423782',shed='w1449982765';
const mapped=city.buildings.filter(b=>[id,shed].includes(b.id));
const reviewed=spotHeightData({id:city.id,buildings:mapped}).buildings;

function build(buildings,skipBuildings=new Set()){
    const blocks=[],groups=[];
    addSabinelorEight({data:{id:city.id,buildings},skipBuildings,
        extras:{buildings:{geometryCache:city.buildingGeometry}},add:g=>groups.push(g),
        ground:{heightAt:()=>14.61},onRoad:()=>false,poly:(p,o)=>blocks.push({p,o})});
    return {blocks,group:groups[0]};
}
test('Sabinelor keeps both source footprints and defers to a new survey or shifted outline',()=>{
    for(const b of mapped){
        const r=reviewed.find(a=>a.id===b.id);
        assert.equal(r.poly,b.poly);
        assert.equal(b.estimatedHeight,undefined);
        assert.equal(r.estimatedHeight,b.id===id?13.2:5.1);
        const vol=city.buildingGeometry.volumes.find(q=>q.source===b.id);
        assert.ok(Math.abs(vol.h-vol.datum-r.estimatedHeight)<.001);
        assert.equal(build([r],new Set([b.id])).group,undefined);
        const shift=b.poly.map(([x,z],i)=>[x+(i===1 ? .1 : 0),z]);
        for(const change of [{h:8},{lv:2},{part:true},{c:'red'},{roof:'gabled'},{poly:shift},{name:'Rebuilt'}]){
            const source={id:city.id,buildings:[{...b,...change}]};
            assert.equal(spotHeightData(source),source);
            assert.equal(build([{...r,...change}]).group,undefined);
        }
    }
    assert.equal(spotWallColour(mapped.find(b=>b.id===id)),'#e6d9ac');
    assert.equal(spotWallColour(mapped.find(b=>b.id===shed)),undefined);
});

test('Sabinelor courtyard has a clear drive, two protected planters and two roof slopes',t=>{
    localAssets(t);
    const {blocks,group}=build(reviewed);
    assert.deepEqual(group.userData.ids,[id,shed]);
    assert.equal(group.children.length,2);
    assert.ok(group.children.reduce((sum,m)=>sum+m.geometry.index.count/3,0)<6500);
    for(const m of group.children){
        assert.equal(m.castShadow,false);
        for(const a of Object.values(m.geometry.attributes))assert.ok(a.array.every(Number.isFinite));
    }
    assert.equal(blocks.length,4);
    for(const {p,o} of blocks){
        assert.ok(o.y1>o.y0);
        // Measure the clear span along the angled frontage, centred on the gate.
        const offsets=p.map(([x,z])=>((x+452.15)*25.1+(z-663.95)*6.3)/Math.hypot(25.1,6.3));
        assert.ok(offsets.every(d=>d< -3)||offsets.every(d=>d>3));
    }
    const hit=(x,z)=>new Raycaster(new Vector3(x,50,z),new Vector3(0,-1,0)).intersectObject(group);
    assert.equal(hit(-452,663).length,0);
    assert.ok(hit(-450,631)[0].point.y>31);
    const a=hit(-501,622),b=hit(-489,625);
    assert.equal(a.length,1);
    assert.equal(b.length,1);
    for(const h of [a,b])assert.ok(h[0].face.normal.y>.95 && h[0].point.y>20);
});

test('Sabinelor uses the mapped forks and road surfaces outside the visit crop',()=>{
    const painted=[],roadOpts={markings:w=>w.id!=='excluded'};
    const ctx={data:city,painter:{line:(...args)=>painted.push(args)},roadOpts};
    const draw=prepareSabinelorStreet(ctx);
    draw();
    assert.equal(painted.length,10);
    assert.equal(roadOpts.extraWays.length,5);
    assert.equal(roadOpts.markings({id:'excluded'}),false);
    const bounds={x0:0,x1:50,z0:0,z1:50};
    const result=planSpotRoads({ways:[]},{...roadOpts,detail:bounds,far:bounds});
    assert.equal(result.roads.length,5);
    for(const r of result.roads){
        assert.ok(r.detailed);
        for(const [x,z] of r.pts)assert.ok(result.inCarriage(x,z),r.w.id);
    }
    assert.equal(result.roads.filter(r=>r.pts.some(([x,z])=>x===-443.8&&z===672.5)).length,3);
    assert.equal(prepareSabinelorStreet({...ctx,data:{...city,ways:[...city.ways,roadOpts.extraWays[0]]}}),undefined);
    assert.equal(prepareSabinelorStreet({...ctx,data:{...city,built:'reimport'}}),undefined);
});
