import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PerspectiveCamera, Raycaster, Vector3 } from '../vendor/three.module.min.js';
import { loadSpot } from '../src/spots/index.js';
import { collide, LocalWalker } from '../src/spots/walker.js';
import { prepareDomnitaBalasa } from '../src/spots/scenes/domnita-balasa.js';
import { spotWallColour } from '../src/spots/wall-review.js';
import { localAssets } from './spot-test-assets.mjs';

const raw=JSON.parse(readFileSync(new URL('../data/spots/buc-old-town.json',import.meta.url)));
const church=[78564921,1180087595,1180087597,1180087598,1180087599,1180087600,1180202161,1180202167,1180202168,1180202169,1180202170,1180202177,1180202178,1180202179,1180202180,1180202181,1180202182,1180202183,1180202184,1180202185,1180481898,1180481908,1180481909,1180481917,1180673608,1180673617,1180673626,1180673627,1181018936,1181018948,1181170400,1181170401,1473684927,1473684928];
const house=[1180087605,1180202171,1180202172,1180202173,1181020870,1181147837];
const find=id=>raw.buildings.find(b=>b.id==='w'+id);
const ids=list=>list.map(i=>'w'+i);

test('Domnița Bălașa reserves only the complete church or pavilion, preserving future source edits',()=>{
    for(const [a,b] of [[church,house],[house,church]]){
        const match=parts=>{
            const ctx={data:{id:raw.id,buildings:[...parts,...b.map(find)]},skipBuildings:new Set(),exclude:[]};
            prepareDomnitaBalasa(ctx);
            return [...ctx.skipBuildings].sort();
        };
        const rows=a.map(find),next=ids(b).sort();
        assert.deepEqual(match(rows),ids([...a,...b]).sort());
        for(const row of rows){
            assert.deepEqual(match(rows.filter(o=>o!==row)),next);
            for(const edit of [{h:15},{rc:'#040506'},{c:'#efefef'},{shop:'bookshop'},{poly:row.poly.slice(1)}])
                assert.deepEqual(match(rows.map(o=>o===row?{...row,...edit}:o)),next);
        }
        assert.deepEqual(match([...rows,{...rows[1],id:'wFuture'}]),next);
    }
    for(const n of [1180087598,1180087599,1180087600,1180202171,1180202173,1181020870])
        assert.match(spotWallColour(find(n)),/^#[0-9a-f]{6}$/);
});

test('Old Town retains five domes, two clear porticoes and walkable west steps',async t=>{
    localAssets(t);
    const data=structuredClone(raw),spot=await loadSpot('old-town-lipscani',null,{data});
    try{
        const {ground,colliders,extras}=spot.ctx;
        const churchModel=spot.scene.getObjectByName('domnita-balasa');
        const pavilion=spot.scene.getObjectByName('domnita-pavilion');
        let tris=0;
        for(const [model,sources,count] of [[churchModel,church,4],[pavilion,house,5]]){
            const {y,source,supports}=model.userData;
            assert.deepEqual(source,ids(sources));
            assert.equal(supports.length,count);
            for(const [x,z] of supports)assert.ok(collide(colliders,x,z,.15,y+1.45));
            assert.ok(!extras.buildings.sourceMembers.some(m=>source.includes(m.source)));
            assert.ok(model.children.length<=3);
            for(const m of model.children){
                for(const v of Object.values(m.geometry.attributes))assert.ok(v.array.every(Number.isFinite));
                tris+=m.geometry.index.count/3;
            }
        }
        t.diagnostic(tris+' triangles');
        assert.ok(tris<30000);
        const {y,towers}=churchModel.userData;
        assert.deepEqual(towers.map(t=>t[2]),[20,20,20,20,24]);
        for(const [x,z,top] of towers){
            const ray=new Raycaster(new Vector3(x,48,z),new Vector3(0,-1,0));
            const hit=ray.intersectObject(churchModel,true)[0];
            assert.ok(Math.abs(hit.point.y-y-top-1)<.02);
        }
        const walker=new LocalWalker({scene:spot.scene,camera:new PerspectiveCamera(),colliders,
            input:{keys:new Set(['KeyW'])},groundAt:(x,z,h)=>ground.groundAt(x,z,h)});
        try{
            walker.enter(42.35,332.13,Math.atan2(-2.6,-.95));
            for(let i=0;i<185;i++){
                walker.update(1/60);
                assert.ok([walker.x,walker.y,walker.z,walker.vel].every(Number.isFinite));
            }
            assert.ok(walker.x>45.42&&walker.x<48.9,'walker reaches porch and stops at west portal');
            assert.ok(Math.abs(walker.y-(y+1))<.01);
            for(let i=0;i<130;i++)walker.update(1/60);
            assert.ok(walker.x<48.9);
        }finally{walker.exit();}
        // Walk each side staircase. A door in a shallow recess needs its own
        // collision face ahead of the mapped solid.
        for(const [a,b] of [[[51.1,348.2],[53.6,349.1]],[[63,352.8],[65.6,353.8]],
            [[74,331.7],[71.5,330.7]],[[62.3,327],[59.7,326]]]){
            const x=(a[0]+b[0])/2,z=(a[1]+b[1])/2,span=Math.hypot(b[0]-a[0],b[1]-a[1]);
            const dx=(a[1]-b[1])/span,dz=(b[0]-a[0])/span;
            const walk=new LocalWalker({scene:spot.scene,camera:new PerspectiveCamera(),colliders,
                input:{keys:new Set(['KeyW'])},groundAt:(x,z,h)=>ground.groundAt(x,z,h)});
            try{
                walk.enter(x+dx*2.65,z+dz*2.65,Math.atan2(dx,dz));
                for(let j=0;j<142;j++)walk.update(1/60);
                const reach=(x-walk.x)*dx+(z-walk.z)*dz;
                assert.ok(reach>.22&&reach<.96,'door stop '+reach);
                assert.ok(Math.abs(walk.y-y-1)<.01);
            }finally{walk.exit();}
        }
        const landing=pavilion.userData;
        for(let i=0;i<4;i++){
            const [a,b]=landing.supports.slice(i,i+2);
            assert.equal(collide(colliders,(a[0]+b[0])/2,(a[1]+b[1])/2,.3,landing.y+.31),null);
        }
        assert.equal(find(78564921).h,40);
        for(const n of [...church,...house])
            assert.deepEqual(data.buildings.find(b=>b.id==='w'+n).poly,find(n).poly);
        assert.equal(extras.buildings.sourceGeometry.cacheHit,true);
    }finally{spot.dispose();}
});
