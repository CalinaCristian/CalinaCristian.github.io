import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { PerspectiveCamera, Raycaster, Vector3 } from '../vendor/three.module.min.js';
import { footprintCoverage } from '../src/building-parts.js';
import { loadSpot } from '../src/spots/index.js';
import { centroid } from '../src/spots/kit.js';
import { collide, LocalWalker } from '../src/spots/walker.js';
import { guardBlocEightRoof } from '../src/spots/scenes/cismigiu-bloc-eight.js';
import { prepareCretulescuChurch } from '../src/spots/scenes/cretulescu-church.js';
import { spotWallColour } from '../src/spots/wall-review.js';
import { localAssets } from './spot-test-assets.mjs';

const raw=JSON.parse(readFileSync(new URL('../data/spots/cismigiu.json',import.meta.url)));
const get=id=>raw.buildings.find(b=>b.id===id);
const real=get('w125413595'), copy=get('w1476833908'), parent=get('r13375190');
const churchRows=raw.buildings.filter(b=>b.id.startsWith('w14767605')||b.id.startsWith('w1476774'));
const target=buildings=>({data:{id:'cismigiu',buildings},skipBuildings:new Set(),exclude:[]});

test('Bl. 8 keeps the original roof, skips the precise duplicate and yields to supported future geometry',()=>{
    const observed=structuredClone([copy,real,parent]);
    const match=rows=>{
        const ctx=target(rows);
        guardBlocEightRoof(ctx);
        return [...ctx.skipBuildings];
    };
    assert.deepEqual(match(raw.buildings),[copy.id]);
    assert.deepEqual([copy,real,parent],observed);
    const separate=footprintCoverage(real.poly,[copy.poly]);
    assert.ok(Math.abs(separate.uncovered-separate.area)<1e-6);
    const overlap=footprintCoverage(real.poly,[copy.poly.map(([x,z])=>[x+12.4,z+19])]);
    assert.ok(overlap.uncovered/overlap.area<.003);
    for(const b of [copy,real,parent]){
        assert.deepEqual(match(observed.filter(v=>v.id!==b.id)),[]);
        assert.deepEqual(match(observed.map(v=>v.id===b.id?{...v,poly:v.poly.slice(1)}:v)),[]);
    }
    for(const change of [{minH:3},{rc:'#bbb'},{h:32},{k:'roof'},{name:'New structure'},{backdrop:false}])
        assert.deepEqual(match([{...copy,...change},real,parent]),[]);
    const next={id:'future',poly:[[371,-107],[374,-107],[374,-103],[371,-103]]};
    assert.deepEqual(match([...observed,next]),[]);
});

test('Crețulescu keeps all source rings together and leaves remapped components to the source planner',()=>{
    const ctx=target(churchRows);
    assert.equal(typeof prepareCretulescuChurch(ctx),'function');
    assert.deepEqual(ctx.skipBuildings,new Set(churchRows.map(b=>b.id)));
    for(const row of churchRows){
        for(const change of [{poly:row.poly.slice(1)},{minH:5.3},{roofH:4.6},{shop:'yes'},{backdrop:false}]){
            const changed=target(churchRows.map(b=>b===row?{...b,...change}:b));
            assert.equal(prepareCretulescuChurch(changed),undefined);
            assert.equal(changed.skipBuildings.size,0);
        }
    }
    for(const i of [554,557,562,585,586,587,588])assert.match(spotWallColour(get('w1476760'+i)),/^#[\da-f]{6}$/);
});

test('Cișmigiu has a walkable porch, two distinct roof lanterns and sky over the previously displaced roof',async t=>{
    localAssets(t);
    const data=structuredClone(raw);
    const spot=await loadSpot(data.id,null,{data});
    try{
        const ctx=spot.ctx,{ground,colliders}=ctx;
        const group=spot.scene.getObjectByName('cretulescu-church');
        const {posts,sources,y}=group.userData;
        assert.equal(ctx.extras.buildings.sourceGeometry.cacheHit,true);
        assert.deepEqual(data.buildings.map(b=>b.poly),raw.buildings.map(b=>b.poly));
        assert.deepEqual(new Set(sources),new Set(churchRows.map(b=>b.id)));
        assert.ok(!ctx.extras.buildings.sourceMembers.some(m=>sources.includes(m.source)||m.source===copy.id));
        assert.ok(ctx.extras.buildings.sourceMembers.some(m=>m.source===real.id));
        assert.ok(ctx.extras.buildings.sourceMembers.some(m=>m.source===parent.id));
        assert.equal(group.children.length,3);
        let tris=0;
        for(const mesh of group.children){
            for(const attr of Object.values(mesh.geometry.attributes))assert.ok(attr.array.every(Number.isFinite));
            tris+=mesh.geometry.index.count/3;
        }
        t.diagnostic(tris+' triangles');
        assert.ok(tris<21000);
        const down=([x,z],object)=>new Raycaster(new Vector3(x,62,z),new Vector3(0,-1,0)).intersectObject(object,true);
        const core=ctx.extras.buildings.group;
        for(const pt of [[373.9,-106.3],[380.1,-100.1]])assert.equal(down(pt,core).length,0);
        assert.ok(down([364.2,-73.3],core)[0].point.y>31);
        for(const id of ['w1476760555','w1476760556']){
            const p=centroid(get(id).poly);
            const top=down(p,group)[0].point.y;
            assert.ok(Math.abs(top-y-21.2)<.05,'cross above the 20 m roof');
        }
        assert.equal(posts.length,10);
        for(const [shaft,base,x,z] of posts){
            const hit=collide(colliders,x,z,.26,y+1.3)?.hit;
            assert.ok(hit?.sources?.includes('w1476760'+shaft));
        }
        const walker=new LocalWalker({scene:spot.scene,camera:new PerspectiveCamera(),colliders,
            input:{keys:new Set(['KeyW'])},groundAt:(x,z,h)=>ground.groundAt(x,z,h)});
        try{
            const dir=Math.atan2(-5.5,.98);
            walker.enter(418.94,-121.74,dir);
            for(let i=0;i<155;i++){
                walker.update(1/60);
                assert.ok([walker.x,walker.y,walker.z,walker.vel].every(Number.isFinite));
            }
            assert.ok(walker.x>422.75);
            assert.ok(Math.abs(walker.y-(y+1))<.005);
            assert.equal(collide(colliders,walker.x,walker.z,.3,walker.y+.2),null);
            for(let i=0;i<240;i++)walker.update(1/60);
            assert.ok(walker.x<426.5);
        }finally{walker.exit();}
    }finally{spot.dispose();}
});
