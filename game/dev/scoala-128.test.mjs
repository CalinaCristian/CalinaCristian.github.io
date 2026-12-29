import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Raycaster,Vector3} from '../vendor/three.module.min.js';
import {countTris,disposeTree,distSeg,inPoly} from '../src/spots/kit.js';
import {prepareScoala128} from '../src/spots/scenes/scoala-128.js';

const data=JSON.parse(readFileSync(new URL('../data/spots/buc-parliament.json',import.meta.url)));
const west='w167977425', east='w167977427', school='w1364045684';
const buildings=[west,east].map(id=>data.buildings.find(b=>b.id===id));
const campus=data.areas.find(a=>a.id===school);
function context(rows=buildings){
    return {
        data:{id:data.id,buildings:structuredClone(rows),areas:[structuredClone(campus)]},
        skipBuildings:new Set(),exclude:[],trees:[],walls:[],boxes:[],parts:[],
        ground:{heightAt:()=>1.6},painter:{line(){}},
        add(g){this.mesh=g;},poly(ring,o){this.parts.push({ring,...o});},
        collider(c){this.walls.push(c);},box(x,z,hw,hd,angle,o){this.boxes.push({x,z,hw,hd,angle,...o});}
    };
}

test('School 128 keeps both rings, four west levels and the separate eastern profile',()=>{
    const ctx=context(), finish=prepareScoala128(ctx);
    assert.deepEqual(ctx.skipBuildings,new Set([west,east]));
    assert.deepEqual(ctx.exclude,buildings.map(b=>b.poly));
    assert.equal(ctx.parts.length,0);
    const signs=finish();
    assert.deepEqual(ctx.data.buildings,buildings);
    assert.equal(ctx.mesh.children.length,1);
    assert.ok(countTris(ctx.mesh)<8500);
    assert.equal(ctx.parts.length,2);
    const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0));
    for (const [i,x,z,height] of [[0,-681,416,13.6],[1,-644,395,10.8]]){
        const b=buildings[i], part=ctx.parts[i];
        assert.equal(part.source,b.id);
        assert.deepEqual(part.ring,b.poly);
        assert.ok(Math.abs(part.y1-1.6-height)<1e-8);
        ray.ray.origin.set(x,60,z);
        assert.ok(Math.abs(ray.intersectObject(ctx.mesh)[0].point.y-part.y1)<.00001);
    }
    assert.equal(signs.length,2);
    assert.ok(signs.every(s=>s.x<-657 && s.z>412 && (s.text+s.sub).includes('128')));
    // The projection belongs to the west building, the drive remains open.
    assert.ok(inPoly(-659,414,ctx.parts[0].ring));
    assert.ok(!ctx.parts.some(r=>inPoly(-660,405,r.ring)));
    assert.equal(prepareScoala128(ctx),undefined);
    disposeTree(ctx.mesh);
});

test('The fence follows the mapped grounds, leaving both photographed entrances open',()=>{
    const ctx=context();
    prepareScoala128(ctx)();
    const [a,b]=campus.poly.slice(5,7), length=Math.hypot(a[0]-b[0],a[1]-b[1]);
    assert.ok(ctx.walls.length>2);
    for(const c of ctx.walls){
        assert.equal(c.source,school);
        assert.ok(Math.abs(Math.hypot(c.nx,c.nz)-1)<1e-9);
        assert.ok(distSeg(c.ax,c.az,...a,...b).d<1e-6);
        assert.ok(distSeg(c.bx,c.bz,...a,...b).d<1e-6);
    }
    for(const [t,open] of [[2,false],[38,false],[42,true],[46,false],[length-2.25,true]]){
        const [x,z]=a.map((v,i)=>v+(b[i]-v)*t/length);
        assert.equal(ctx.walls.some(c=>distSeg(x,z,c.ax,c.az,c.bx,c.bz).d<.5),!open);
    }
    assert.ok(ctx.boxes.every(box=>box.y1>box.y0));
    assert.ok(ctx.trees.every(t=>!buildings.some(b=>inPoly(t.x,t.z,b.poly))));
    disposeTree(ctx.mesh);
});

test('Updated OSM geometry, heights and roof tags disable the matching override only',()=>{
    for(const b of buildings){
        for(const edit of [{lv:3},{h:17},{poly:b.poly.toReversed()},{part:true},{hasParts:true},
            {holes:[b.poly]},{k:'apartments'},{roof:'hipped'},{roofH:1},{c:'pink'},{minLv:1},
            {minH:2},{estimatedHeight:10},{estimatedLevels:4},{mat:'brick'}]){
            const ctx=context([{...b,...edit}]);
            assert.equal(prepareScoala128(ctx),undefined);
            assert.equal(ctx.skipBuildings.size,0);
            assert.equal(ctx.exclude.length,0);
        }
    }
    const ctx=context([buildings[0],{...buildings[1],h:9}]);
    prepareScoala128(ctx)();
    assert.deepEqual(ctx.skipBuildings,new Set([west]));
    assert.equal(ctx.walls.length,0);
    disposeTree(ctx.mesh);
});
