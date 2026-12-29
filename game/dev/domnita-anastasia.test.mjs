import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Vector3 } from '../vendor/three.module.min.js';
import { domnitaAnastasia, domnitaWays } from '../src/spots/scenes/domnita-anastasia.js';
import { spotHeightData } from '../src/spots/wall-review.js';
import { loadSpot } from '../src/spots/index.js';
import { localAssets } from './spot-test-assets.mjs';

const read=id=>JSON.parse(readFileSync(new URL('../data/spots/'+id+'.json',import.meta.url)));
const heights={w1151081659:6,w1151081658:11,w1151081657:9,w79427454:7};

test('Domnița Anastasia rejects altered outlines, heights, materials and source parts',()=>{
    const data=spotHeightData(read('buc-old-town'));
    for(const b of data.buildings.filter(b=>b.id in heights)){
        const poly=b.poly.map(([x,z],i)=>[x+(i===1?3:0),z]);
        const v={source:b.id,datum:0,h:4.5,roofTop:heights[b.id]};
        for(const patch of [{poly},{part:true},{hasParts:true},{roof:'flat'},{minLv:0},{h:7},{lv:3},
            {estimatedHeight:20},{reviewedFloors:4},{estimatedRoof:'flat'},{c:'#bbbbaa'},{mat:'brick'}]){
            domnitaAnastasia({data:{id:data.id,buildings:[{...b,...patch}]},
                extras:{buildings:{geometryCache:{volumes:[v]}}},add:()=>assert.fail('outdated profile')});
        }
    }
});

for(const [district,spot] of [['buc-old-town','old-town-lipscani'],['cismigiu','cismigiu']]){
    test(district+' keeps four source solids, two draws and unobstructed shop displays',async t=>{
        localAssets(t);
        const data=read(district), visit=await loadSpot(spot,null,{data});
        try {
            const {ctx,scene}=visit, built=ctx.extras.buildings, group=scene.getObjectByName('domnita-anastasia');
            assert.ok(built.sourceGeometry.cacheHit);
            assert.equal(built.geometryCache,data.buildingGeometry);
            assert.equal(group.userData.noFloor,true);
            assert.deepEqual(new Set(group.userData.fronts),new Set(Object.keys(heights)));
            assert.equal(group.children.length,2);
            assert.ok(group.children.reduce((n,m)=>n+m.geometry.index.count/3,0)<4000);
            for(const id of domnitaWays)assert.ok(ctx.roads.roads.some(r=>r.w.id===id && r.detailed),id);
            group.updateMatrixWorld(true);
            for(const [id,h] of Object.entries(heights)){
                const b=data.buildings.find(v=>v.id===id);
                const [vol]=built.geometryCache.volumes.filter(v=>v.source===id);
                assert.ok(Math.abs(vol.roofTop-vol.datum-h)<.001);
                const solid=built.colliders.filter(c=>c.sources?.includes(id));
                assert.equal(solid.length,1);
                assert.deepEqual(solid[0].poly,b.poly);
                const [[x,z],[a,c]]=b.poly;
                const dir=new Vector3(c-z,0,x-a).normalize().multiplyScalar(h===7?-1:1);
                const hits=y=>new Raycaster(new Vector3((x+a)/2,vol.datum+y,(z+c)/2)
                    .addScaledVector(dir,-3),dir,0,4).intersectObject(group,true).length;
                assert.ok(hits(h===6?3.53:5.12),id+' upper floor');
                if(h>7)assert.equal(hits(1.75),0,id+' shop');
            }
        } finally {visit.dispose();}
    });
}
