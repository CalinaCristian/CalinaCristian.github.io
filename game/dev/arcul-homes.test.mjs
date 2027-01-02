import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Vector3 } from '../vendor/three.module.min.js';
import { spotHeightData } from '../src/spots/wall-review.js';
import { prepareArcHomes } from '../src/spots/scenes/arcul-homes.js';
import { planSpotRoads } from '../src/spots/roads.js';
import { polyArea, inPoly } from '../src/spots/kit.js';
import { replacedBuildingParts } from '../src/spots/hero-parts.js';

const input = JSON.parse(readFileSync(new URL('../data/spots/arcul-de-triumf.json',import.meta.url)));
const expected = {
    w1077209818:[7.2], w1077209819:[7.2], w1077209822:[4],
    w162545115:[9], w384221086:[12], w384221127:[9], w389742094:[7.2],
    w496849738:[7,9], w496849765:[7,10], w501046937:[6,3.95],
    w580708746:[6,4,9], w1157428528:[4],
    w162545102:[8], w162545125:[10], w162545131:[10], w497994453:[10],
    w162545121:[10], w384221082:[10], w384221080:[7], w389741982:[16],
    w203592791:[31], w488056483:[23.5],
};

function prepare(buildings=input.buildings,ways=input.ways,heightAt=()=>2) {
    const data = spotHeightData({id:input.id,buildings,ways});
    const groups = new Map(), solids = [];
    const strokes=[];
    const ctx = { data, groups, solids, strokes, skipBuildings:new Set(), exclude:[],
        painter: { line(pts,w,c,mask){strokes.push({pts,w,c,mask});} },
        add(g) { g.updateMatrixWorld(true); groups.set(g.userData.sourceId,g); },
        poly(poly,o) { solids.push({...o,poly}); } };
    const emit = prepareArcHomes(ctx);
    ctx.ground = {heightAt};
    ctx.parked=emit();
    return ctx;
}

test('Arc street and courtyard elevations preserve the footprint union and all mapped levels', () => {
    const ctx = prepare();
    const ids = new Set(Object.keys(expected));
    assert.deepEqual(ctx.skipBuildings,ids);
    assert.deepEqual(replacedBuildingParts(input.buildings,ids),ids);
    for (const [id,heights] of Object.entries(expected)) {
        const b=input.buildings.find(v=>v.id===id), group=ctx.groups.get(id);
        const solids=ctx.solids.filter(s=>s.source===id);
        assert.deepEqual(solids.map(s=>s.y1),heights.map(h=>h+2));
        assert.equal(b.estimatedHeight,undefined);
        const area=solids.reduce((sum,s)=>sum+Math.abs(polyArea(s.poly)),0);
        assert.ok(Math.abs(area-Math.abs(polyArea(b.poly)))<1e-5,id);
        // No footprint gap or duplicate area at a join, even on a concave lot.
        const xs=b.poly.map(p=>p[0]),zs=b.poly.map(p=>p[1]);
        for(let x=Math.min(...xs)+.0467;x<Math.max(...xs);x+=.29) {
            for(let z=Math.min(...zs)+.0381;z<Math.max(...zs);z+=.29)
                assert.equal(solids.filter(s=>inPoly(x,z,s.poly)).length,Number(inPoly(x,z,b.poly)),id);
        }
        assert.ok(group.children.length<=2);
        for(const m of group.children) {
            assert.ok(m.geometry.attributes.position.array.every(Number.isFinite));
            assert.ok(m.geometry.attributes.color.array.every(Number.isFinite));
        }
    }
    const down=new Raycaster(new Vector3(-240,20,21),new Vector3(0,-1,0));
    assert.equal(down.intersectObject(ctx.groups.get('w1157428528')).length,0,'no roof over the ruined shell');
    const levels=ctx.groups.get('w162545115');
    const [a,b]=input.buildings.find(v=>v.id==='w162545115').poly.slice(2);
    const dx=a[0]-b[0], dz=a[1]-b[1], out=new Vector3(-dz,0,dx).normalize();
    // Sample between the roller shutter slats and off the centre mullion.
    for(const y of [1.34,4.34,7.34]){
        const start=new Vector3(b[0]+dx*.54,2+y,b[1]+dz*.54).addScaledVector(out,1);
        const hit=new Raycaster(start,out.clone().negate()).intersectObject(levels)[0];
        assert.ok(hit.distance>1.07 && hit.distance<1.16,'recessed curtain or pane in each row');
    }
});

test('Brătianu retains the recessed arcade, classroom glass and three roof finishes', () => {
    const sites=input.buildings.filter(b=>['w1077209818','w1077209819','w1077209822'].includes(b.id));
    const {groups}=prepare(sites);
    const [wing,annex]=['w1077209818','w1077209822'].map(id=>sites.find(b=>b.id===id));
    const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
    const a=wing.poly[4], b=wing.poly[3], out=new Vector3(a[1]-b[1],0,b[0]-a[0]).normalize();
    function distance(t,y) {
        const [x,z]=mix(a,b,t);
        const start=new Vector3(x,2+y,z).addScaledVector(out,1);
        return new Raycaster(start,out.clone().negate()).intersectObject(groups.get(wing.id))[0]?.distance;
    }
    assert.ok(distance(.9575,2)>2.1,'the doorway is behind the arch');
    assert.ok(distance(.9575,3.6)>2.1,'open curved head');
    assert.ok(distance(.96,4.78)>1.09,'upper opening');
    assert.ok(distance(.735*.45,2)>1.09,'classroom glazing');
    assert.ok(distance(.735*.4,2)<.95,'projecting pilaster');
    const slope=(x,z)=>2+(263-z)*.01;
    const downhill=prepare([wing],input.ways,slope).groups.get(wing.id);
    const [x,z]=mix(a,b,.9575);
    const low=new Vector3(x,slope(x,z)+.4,z).addScaledVector(out,1);
    const stair=new Raycaster(low,out.clone().negate()).intersectObject(downhill)[0];
    assert.ok(stair.distance>1.4 && stair.distance<1.55,'steps follow the local pavement below the building datum');
    const roof=[.18,.5,.88].map(t=>{
        const p=annex.poly;
        const [x,z]=mix(mix(p[0],p[3],t),mix(p[1],p[2],t),.5);
        const hit=new Raycaster(new Vector3(x,12,z),new Vector3(0,-1,0)).intersectObject(groups.get(annex.id))[0];
        assert.ok(Math.abs(hit.point.y-6)<.001);
        return hit.object.geometry.attributes.color.getX(hit.face.a);
    });
    assert.ok(roof[1]>roof[0] && roof[1]>roof[2]);
    for(const patch of [{c:'#ffffff'},{mat:'wood'},{rc:'#ffffff'},{roofTags:{'roof:shape':'gabled'}}])
        assert.equal(prepare(sites.map(b=>({...b,...patch}))).groups.size,0);
    assert.equal(prepare(sites.map(b=>({...b,poly:b.poly.map(([x,z],i)=>[x+i*.2,z])}))).groups.size,0);
});

test('Clucerului arches, setback and corner slab are built in depth', () => {
    const {groups}=prepare();
    const ring=id=>input.buildings.find(b=>b.id===id).poly;
    const mix=(a,b,t)=>a.map((v,k)=>v+(b[k]-v)*t);
    const [a,b]=ring('w497994453').slice(4);
    const out=new Vector3(b[1]-a[1],0,a[0]-b[0]).normalize();
    // Test above the transom. At this height the same ray should hit flat
    // plaster near the jambs and recessed fanlight glass at the crown.
    for(const [offset,glass] of [[0,true],[-.41,false],[.41,false]]){
        const [x,z]=mix(a,b,1-.316+offset/Math.hypot(b[0]-a[0],b[1]-a[1]));
        const start=new Vector3(x,2+5.42,z).addScaledVector(out,1);
        const hit=new Raycaster(start,out.clone().negate()).intersectObject(groups.get('w497994453'))[0];
        assert.ok(hit&&Math.abs(hit.distance-(glass?1.18:1))<.005,'arch offset '+offset);
    }
    const p=ring('w162545131');
    const level=([x,z])=>new Raycaster(new Vector3(x,18,z),new Vector3(0,-1,0))
        .intersectObject(groups.get('w162545131'))[0]?.point.y;
    const mid=mix(p[1],p[2],.5);
    assert.ok(Math.abs(level(mix(mid,[-110,252],.10))-9.8)<.001,'terrace below the penthouse');
    assert.ok(Math.abs(level(mix(mid,[-110,252],.5))-12)<.001,'upper roof');
    // Project beyond both edges, into the chamfer linking the two balconies.
    assert.ok(Math.abs(level([p[2][0]+.36,p[2][1]+.11])-9.825)<.001,'continuous corner slab');
});

test('Racotă parking stops at the entrance and imported streets suppress their supplemental lines', () => {
    const sites=input.buildings.filter(b=>b.id==='w203592791'||b.id==='w488056483');
    const {parked,strokes}=prepare(sites,[]);
    assert.equal(parked.length,3);
    for(const {x,z} of parked)assert.ok(!sites.some(s=>inPoly(x,z,s.poly)));
    const paths=lines=>lines.filter(o=>o.mask==='asphalt' && o.pts.length>2);
    const [service,street]=paths(strokes);
    assert.deepEqual(service.pts.at(-1),street.pts[4]);
    assert.equal(paths(prepare(sites,[{id:'w23623282'},{id:'w118972468'}]).strokes).length,0);
    assert.equal(prepare(sites.map(b=>({...b,k:'school'}))).groups.size,0);
});

test('Racotă uses the road surface and paint even beyond the default terrain cut', () => {
    const data=spotHeightData({id:input.id,buildings:input.buildings.filter(b=>b.id==='w203592791'),ways:[]});
    const detail={x0:-30,x1:30,z0:-30,z1:30};
    const ctx={data,ground:{heightAt:()=>0},skipBuildings:new Set(),exclude:[],
        roadOpts:{detail,far:detail},add(){},poly(){},painter:{line(){}}};
    const emit=prepareArcHomes(ctx);
    ctx.roads=planSpotRoads(data,ctx.roadOpts);
    const places=emit();
    assert.equal(data.ways.length,0);
    assert.equal(ctx.roads.roads.length,2);
    assert.equal(ctx.roads.marks.length,6);
    for(const p of places)assert.equal(ctx.roads.pieceAt(p.x,p.z)?.cls,'C');
    const imported={...data,ways:ctx.roadOpts.extraWays};
    // Future native ways outside the cut must no longer be forced into the plan.
    assert.equal(planSpotRoads(imported,ctx.roadOpts).roads.length,0);
});

test('custom elevations stand down for changed rings, new source heights, roof tags and independent parts', () => {
    const sites=input.buildings.filter(b=>expected[b.id]);
    for(const patch of [{h:7},{lv:4},{roof:'skillion'},{minH:2},{hasParts:true},{part:true}]){
        assert.equal(prepare(sites.map(b=>({...b,...patch}))).groups.size,0);
    }
    assert.equal(prepare(sites.map(b=>({...b,poly:b.poly.slice().reverse()}))).groups.size,0);
    assert.equal(prepare(sites.filter(b=>b.id==='w580708746'||b.id==='w384221086')
        .map(b=>({...b,c:'#ffffff'}))).groups.size,0);
});
