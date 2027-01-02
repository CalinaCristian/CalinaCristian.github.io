import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { PerspectiveCamera, Raycaster, Vector3 } from '../vendor/three.module.min.js';
import { loadSpot } from '../src/spots/index.js';
import { collide, LocalWalker } from '../src/spots/walker.js';
import { centroid, polyArea } from '../src/spots/kit.js';
import { streetWall } from '../src/spots/street-wall.js';
import { spotWallColour } from '../src/spots/wall-review.js';
import { cretulescuArcade } from '../src/spots/scenes/cretulescu-arcade.js';
import { localAssets } from './spot-test-assets.mjs';

const data=JSON.parse(readFileSync(new URL('../data/spots/cismigiu.json',import.meta.url)));
const ids=['w1476841577','w1476840716','w1476840703','w1476840702'];
const rows=ids.map(id=>data.buildings.find(b=>b.id===id));
const [join,upper,base]=rows;

test('Crețulescu gallery yields to dated outlines, height changes and any restored OSM post',()=>{
    assert.equal(spotWallColour(join),'#7b776d');
    const testSkip=(buildings,id=data.id)=>{
        const sourceMembers=ids.map(source=>({source,top:4.76,minHeight:8.76}));
        const ctx={data:{id,buildings},extras:{buildings:{sourceMembers}},skipBuildings:new Set(),
            add:()=>assert.fail('unexpected overlay')};
        cretulescuArcade(ctx);
        assert.equal(ctx.skipBuildings.size,0);
    };
    testSkip(rows,'old-town');
    testSkip([...rows,{id:'w1476840707'}]);
    for (const row of rows){
        for(const change of [{h:18},{poly:row.poly.slice(1)},{backdrop:false},{shop:'books'},
            {amenity:'library'},{holes:[row.poly]}])
            testSkip(rows.map(b=>b===row?{...b,...change}:b));
    }
    testSkip([{...join,c:'#ddd'},...rows.slice(1)]);
});

test('Twelve piers support eleven open arches above the original walkable slab',async t=>{
    localAssets(t);
    const original=structuredClone(rows.map(b=>b.poly));
    const spot=await loadSpot(data.id,null,{data});
    try{
        const ctx=spot.ctx, {ground,colliders}=ctx;
        const group=spot.scene.getObjectByName('cretulescu-arcade');
        const {piers,y}=group.userData;
        assert.equal(ctx.extras.buildings.sourceGeometry.cacheHit,true);
        assert.deepEqual(rows.map(b=>b.poly),original);
        for(const id of ids){
            assert.ok(ctx.extras.buildings.sourceMembers.some(m=>m.source===id));
            assert.ok(!ctx.skipBuildings.has(id));
        }
        assert.deepEqual(piers.map(p=>p.id).sort(),Array.from({length:12},(_,i)=>'w1476840'+(704+i)));
        assert.equal(group.children.length,3);
        let tris=0;
        for(const mesh of group.children){
            tris+=mesh.geometry.index.count/3;
            for(const a of Object.values(mesh.geometry.attributes))assert.ok(a.array.every(Number.isFinite));
        }
        t.diagnostic(tris+' triangles');
        assert.ok(tris<11000);
        const cast=([x,z])=>new Raycaster(new Vector3(x,y+1.67,z),new Vector3(0,1,0)).intersectObject(group,true)[0];
        for(const [i,p] of piers.entries()){
            const area=Math.abs(polyArea(p.ring));
            assert.ok(area>.8 && area<1.1);
            assert.equal(collide(colliders,...centroid(p.ring),.3,y+.2).hit.source,p.id);
            assert.ok(Math.hypot(...p.ring[3].map((v,k)=>v-upper.poly[25+i*2][k]))<.071);
            if(i===0)continue;
            const f=streetWall(null,piers[i-1].ring[0],p.ring[3],y);
            const crown=cast(f.point(f.span/2,-.31));
            assert.equal(collide(colliders,...f.point(f.span/2,0),.3,y+.2)?.hit.source,base.id);
            assert.ok(crown && Math.abs(crown.point.y-y-3.59)<.002);
            assert.ok(cast(f.point(.08,-.31)).point.y<crown.point.y-.6);
        }
        const path=streetWall(null,base.poly[4],base.poly[3],y);
        for(let i=.4;i<path.span-.52;i+=.14){
            const p=path.point(i,2);
            assert.equal(ground.groundAt(...p,y),y);
            assert.equal(collide(colliders,...p,.3,y+.2),null);
        }
        const approach=streetWall(null,base.poly[4],base.poly[5],y);
        const walker=new LocalWalker({scene:spot.scene,camera:new PerspectiveCamera(),
            input:{keys:new Set(['KeyW'])},colliders,groundAt:(x,z,y)=>ground.groundAt(x,z,y)});
        try{
            walker.enter(...approach.point(2,3.57),approach.yaw);
            for(let i=0;i<160;i++){
                walker.update(1/60);
                assert.ok(Number.isFinite(walker.speed));
            }
            assert.ok(Math.abs(walker.y-y)<.005);
            const [x,z]=approach.point(2,-.78);
            assert.ok(Math.hypot(walker.x-x,walker.z-z)<.21);
        }finally{walker.exit();}
    }finally{spot.dispose();}
});
