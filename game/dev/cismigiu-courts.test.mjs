import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { PerspectiveCamera, Raycaster, Vector3 } from '../vendor/three.module.min.js';
import { LocalWalker, collide } from '../src/spots/walker.js';
import { loadSpot } from '../src/spots/index.js';
import { centroid, inPoly } from '../src/spots/kit.js';
import { spotHeightData } from '../src/spots/wall-review.js';
import { prepareCourts } from '../src/spots/scenes/cismigiu-courts.js';
import { localAssets } from './spot-test-assets.mjs';

const file=new URL('../data/spots/cismigiu.json',import.meta.url);
const data=JSON.parse(readFileSync(file));
const heights={w267943783:7,w1478732475:4,w232502471:13,w232502547:25,w1478732470:7,w678558193:7};
const gate='w1478732476',rear='w232502549',road='w23489782';
const way=data.ways.find(w=>w.id===road);
const source=id=>data.buildings.find(b=>b.id===id);

test('Cișmigiu street models reject remapped footprints, new uses and height tags',()=>{
    function check(b,w=way){
        const d={id:'cismigiu',buildings:[b],ways:[w]};
        const ctx={data:spotHeightData(d),skipBuildings:new Set(),roadOpts:{},exclude:[]};
        const p=prepareCourts(ctx);
        const backdrop=p.backdrop(ctx.data);
        assert.equal(b.k,'yes');
        return {ctx,backdrop};
    }
    for(const id of ['w232502471','w232502547',gate]){
        const b=source(id);
        const {ctx,backdrop}=check(b);
        if(id===gate){
            assert.ok(ctx.skipBuildings.has(id));
            assert.deepEqual(ctx.exclude,[b.poly]);
            assert.equal(backdrop.ways[0].width,8.2);
            assert.equal(way.width,undefined);
            for(const change of [{width:6},{lanes:3},{oneway:'no'},{pts:way.pts.slice(1)}]){
                const w={...way,...change};
                assert.equal(check(b,w).backdrop.ways[0],w);
            }
        }else{
            assert.equal(backdrop.buildings[0].k,'residential');
            assert.equal(ctx.data.buildings[0].estimatedHeight,heights[id]);
            assert.equal(ctx.data.buildings[0].reviewedFloors,id==='w232502547'?8:4);
        }
        for(const change of [{part:true},{h:9},{lv:3},{roof:'flat'},{roofH:1},{hasParts:true},
            {minH:2},{minLv:2},{roofTags:{'roof:height':'1'}},{shop:'yes'},{amenity:'cafe'},
            {name:'New'},{poly:undefined},{poly:b.poly.slice(1)},{poly:[[0,0],...b.poly.slice(1)]}]){
            const result=check({...b,...change});
            assert.equal(result.backdrop,result.ctx.data);
            assert.equal(result.ctx.skipBuildings.size,0);
        }
    }
});

test('Rear court matches are tied to the exact back buildings and untagged profiles',()=>{
    for(const id of ['w1478732470','w678558193']){
        const b=source(id);
        const row=change=>spotHeightData({id:data.id,buildings:[{...b,...change}]}).buildings[0];
        assert.equal(row().reviewedFloors,id==='w1478732470'?1:2);
        for (const change of [{shop:'yes'},{c:'#c5c5c5'},{h:6},{lv:2},{backdrop:false},{roof:'flat'},
            {poly:b.poly.slice(1)},{poly:[[0,0],...b.poly.slice(1)]},{part:true},{roofH:2}])
            assert.equal(row(change).estimatedHeight,undefined);
    }
});

test('Cișmigiu keeps six profiled cores and roofs, with a separate gated approach',async t=>{
    localAssets(t);
    const ids=[gate,...Object.keys(heights)];
    const originals=structuredClone(ids.map(source));
    const savedWay=structuredClone(way);
    const spot=await loadSpot('cismigiu',null,{data});
    try{
        const c=spot.ctx,g=spot.scene.getObjectByName('cismigiu-courts');
        assert.equal(c.extras.buildings.sourceGeometry.cacheHit,true);
        assert.deepEqual(new Set(g.userData.ids),new Set(ids));
        assert.equal(g.children.length,2);
        assert.ok(g.children.reduce((n,m)=>n+m.geometry.index.count/3,0)<10000);
        for(const mesh of g.children)for(const a of Object.values(mesh.geometry.attributes))
            assert.ok(a.array.every(Number.isFinite));
        const mat=g.getObjectByName('cismigiu-courts:detail').material;
        assert.ok(mat.alphaTest>0&&mat.emissiveMap&&mat.userData.nightGlow>0);
        assert.deepEqual(way,savedWay);
        for(const [j,id] of ids.entries()){
            const {_bb,...record}=source(id);
            assert.deepEqual(record,originals[j]);
        }
        const volumes=id=>data.buildingGeometry.volumes.filter(v=>v.source===id);
        for(const [id,h] of Object.entries({...heights,[rear]:25})){
            const [v]=volumes(id);
            assert.ok(Math.abs(v.roofTop-v.datum-h)<.001,id);
            assert.ok(c.colliders.some(q=>q.sources?.includes(id)&&Math.abs(q.y1-v.roofTop)<.001),id);
        }
        assert.equal(volumes(gate).length,0);
        const collision=c.colliders.filter(q=>q.source===gate);
        const {hut}=g.userData,record=source(gate);
        assert.ok(collision.some(q=>q.poly===hut));
        const doors=collision.find(q=>q.hw>3.4&&q.hd<.11&&!c.onRoad(q.x,q.z,.1));
        assert.ok(doors);
        const nx=Math.sin(doors.angle),nz=Math.cos(doors.angle);
        const at=d=>[doors.x+nx*d,doors.z+nz*d];
        const walker=new LocalWalker({scene:spot.scene,camera:new PerspectiveCamera(),colliders:c.colliders,
            input:{keys:new Set(['KeyW'])},groundAt:(x,z)=>c.ground.heightAt(x,z)});
        try{
            for(const sign of [1,-1]){
                walker.enter(...at(sign*1.2),doors.angle+(sign<0?Math.PI:0));
                for(let step=0;step<70;step++){
                    walker.update(1/60);
                    assert.ok([walker.x,walker.z,walker.y,walker.speed].every(Number.isFinite));
                }
                const offset=sign*((walker.x-doors.x)*nx+(walker.z-doors.z)*nz);
                assert.ok(Math.abs(offset-(doors.hd+.3))<.005);
                walker.exit();
            }
        }finally{walker.exit();}
        // Each side return is a rotated box too. Sample the whole approach
        // including the old false hits within the gate's broad-phase radius.
        for(const panel of collision.filter(q=>q.hd<.11)){
            for(const d of [-1,-.2,.2,1]){
                const r=collide([panel],panel.x+Math.sin(panel.angle)*d,
                    panel.z+Math.cos(panel.angle)*d,.3,panel.y0+1.16);
                if(Math.abs(d)>.5)assert.equal(r,null);
                else assert.ok(r && Number.isFinite(r.px) && Number.isFinite(r.pz));
            }
        }
        const [x,z]=centroid(record.poly);
        assert.ok(inPoly(x,z,record.poly)&&!inPoly(x,z,hut));
        const cast=([x,z])=>new Raycaster(new Vector3(x,40,z),new Vector3(0,-1,0)).intersectObject(g,true);
        assert.equal(cast([x,z]).length,0);
        const [hit]=cast(centroid(hut));
        assert.ok(hit&&hit.point.y<4&&hit.point.y>2);
        const street=c.roads.roads.find(q=>q.w.id===road);
        assert.ok(street.detailed);
        assert.equal(street.W,8.2);
        assert.deepEqual(street.pts,way.pts);
    }finally{spot.dispose();}
});
