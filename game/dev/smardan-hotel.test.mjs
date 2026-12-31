import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Vector3 } from '../vendor/three.module.min.js';
import { smardanHotel } from '../src/spots/scenes/smardan-hotel.js';
import { spotHeightData } from '../src/spots/wall-review.js';
import { loadSpot } from '../src/spots/index.js';
import { localAssets } from './spot-test-assets.mjs';

const read = () => JSON.parse(readFileSync(new URL('../data/spots/buc-old-town.json',import.meta.url)));
const heights = { w1475160890:22, w1456790593:13, r19931924:26 };
const tenants = ['n2486324803','n2587594951','n6324709232','n6324709233','n8987690385'];

test('Smârdan hotel façades yield to source changes and replacement buildings', () => {
    const data=spotHeightData(read());
    for(const id of Object.keys(heights)){
        const b=data.buildings.find(v=>v.id===id);
        const reject=(patch,options={})=>{
            const extras=options.extras??{buildings:{geometryCache:data.buildingGeometry}};
            const ctx={data:{id:data.id,buildings:[{...b,...patch}],pois:data.pois},
                extras, skipBuildings:new Set(), add:()=>assert.fail('stale trim on '+id),...options};
            smardanHotel(ctx,[],[]);
            assert.equal(extras.shopBays,undefined);
            assert.equal(extras.fittedShopIds,undefined);
        };
        const poly=b.poly.map(([x,z],i)=>[x,i===3?z+.1:z]);
        for(const patch of [{poly},{holes:b.holes?[]:[poly]},{k:'office'},{h:22},{lv:7},
            {part:true},{hasParts:false},{minH:0},{minLv:0},{c:'#ddd'},{mat:'brick'},
            {roof:'flat'},{roofTags:{}},{roofH:1},{estimatedRoof:'flat'},{estimatedLevels:4},
            {reviewedFloors:9},{estimatedHeight:30}])reject(patch);
        reject({},{skipBuildings:new Set([id])});
        reject({},{retiredSourceIds:new Set([id])});
        reject({},{data:{id:'cismigiu',buildings:[b],pois:data.pois}});
        for(const change of [{residual:true},{roofTop:1}]){
            const volumes=data.buildingGeometry.volumes.map(v=>v.source===id?{...v,...change}:v);
            reject({},{extras:{buildings:{geometryCache:{volumes}}}});
        }
        if(id!=='r19931924'){
            for(const patch of [{x:0},{name:''}]){
                const pois=data.pois.map(p=>tenants.includes(p.id)?{...p,...patch}:p);
                reject({},{data:{id:data.id,buildings:[b],pois}});
            }
        }
    }
});

test('The three façades share two meshes and preserve the source profiles and courtyard',async t=>{
    localAssets(t);
    const data=read(),visit=await loadSpot('old-town-lipscani',null,{data});
    try{
        const extras=visit.ctx.extras,built=extras.buildings,group=visit.scene.getObjectByName('smardan-hotel');
        assert.ok(built.sourceGeometry.cacheHit);
        assert.equal(built.geometryCache,data.buildingGeometry);
        assert.deepEqual(new Set(group.userData.fronts),new Set(Object.keys(heights)));
        assert.equal(group.userData.noFloor,true);
        assert.equal(group.children.length,2);
        assert.ok(group.children.reduce((n,m)=>n+m.geometry.index.count/3,0)<5500);
        for(const [id,h] of Object.entries(heights)){
            const b=data.buildings.find(b=>b.id===id);
            const v=built.geometryCache.volumes.find(v=>v.source===id);
            assert.ok(Math.abs(v.roofTop-v.datum-h)<.001);
            const solid=built.colliders.find(c=>c.sources?.includes(id));
            assert.deepEqual(solid.poly,b.poly);
            assert.ok(Math.abs(solid.y1-v.roofTop)<.001);
            if(b.holes)assert.deepEqual(solid.holes,b.holes);
        }
        const boards=[...extras.sourceFrontages.signs,...extras.outerVenueSigns.signs];
        for(const id of tenants){
            assert.ok(extras.fittedShopIds.has(id));
            const matches=boards.filter(s=>s.source===id);
            assert.equal(matches.length,1,'one board per tenant '+id);
            const [board]=matches;
            assert.equal(board.text,data.pois.find(p=>p.id===id).name);
            assert.ok(board.y>3.6 && board.y<4.3,'board above street glazing '+id);
        }
        assert.ok(!extras.mixedShops.some(shop=>tenants.includes(shop.id)));
        group.updateMatrixWorld(true);
        const hits=(x,z,dx,dz,y)=>new Raycaster(new Vector3(x,y,z),
            new Vector3(dx,0,dz).normalize(),0,12).intersectObject(group,true);
        for(const ray of [[33,-117,5,1.7],[27,-96,1,.32],[48,-73,1,-5]]){
            assert.ok(hits(...ray,8).length,'eight-metre wall at '+ray);
        }
        assert.ok(hits(33,-117,5,1.7,16).length,'hotel upper storeys');
        assert.ok(hits(48,-73,1,-5,21).length,'upper Lipscani storeys');
        assert.equal(hits(27,-96,1,.32,16).length,0,'corner stays lower');
    }finally{
        visit.dispose();
    }
});
