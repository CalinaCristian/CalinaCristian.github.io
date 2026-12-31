import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Raycaster,Vector3} from '../vendor/three.module.min.js';
import {disposeTree} from '../src/spots/kit.js';
import {buildBuildings} from '../src/spots/osm.js';
import {prepareOlympicGate} from '../src/spots/scenes/arcul-olympic-gate.js';
import {collide} from '../src/spots/walker.js';

const arc=JSON.parse(readFileSync(new URL('../data/spots/arcul-de-triumf.json',import.meta.url)));
const buildings=arc.buildings.filter(b=>/^w1480168(?:39[89]|4(?:0[02-9]|1[0-2]))$/.test(b.id)||b.id==='w1480204940');
const setup=(rows=buildings)=>({
    data:{id:arc.id,buildings:rows},ground:{heightAt:()=>-.92},skipBuildings:new Set(),
    exclude:[],colliders:[],painter:{paving:[],poly(p){this.paving.push(p);}},
    add(g){this.group=g;}
});
const point=(u,d)=>[-115.42+(u+d)*Math.SQRT1_2,-150.91+(d-u)*Math.SQRT1_2];

test('The sports centre gate defers to a changed survey without reserving stale parts',()=>{
    assert.equal(buildings.length,15);
    for(const change of [{h:5},{minH:4},{roof:'flat'},{rc:'green'},{part:false},
                         {poly:buildings[1].poly.slice().reverse()}]){
        const rows=buildings.map(b=>b.id==='w1480168402'?{...b,...change}:b);
        const ctx=setup(rows);
        assert.equal(prepareOlympicGate(ctx),undefined);
        assert.equal(ctx.skipBuildings.size,0);
        assert.equal(ctx.exclude.length,0);
    }
    const extra={...buildings.find(b=>b.id==='w1480168400'),id:'new'};
    assert.equal(prepareOlympicGate(setup([...buildings,extra])),undefined);
    assert.equal(prepareOlympicGate(setup(buildings.slice(1))),undefined);
});

test('Both footways and the centre passage are clear below their separate roofs',t=>{
    const ctx=setup(), initial=structuredClone(buildings), finish=prepareOlympicGate(ctx);
    assert.equal(typeof finish,'function');
    assert.equal(prepareOlympicGate(ctx),undefined);
    const generic=buildBuildings(ctx.data,ctx.ground,{skip:ctx.skipBuildings});
    t.after(()=>disposeTree(generic.group));
    assert.equal(generic.sourceMembers.length,0);
    assert.equal(generic.sourceGeometry.heroReplacements.length,15);
    finish();
    t.after(()=>disposeTree(ctx.group));
    assert.deepEqual(buildings,initial);
    assert.equal(ctx.group.children.length,2);
    const tris=ctx.group.children.reduce((n,m)=>n+m.geometry.index.count/3,0);
    assert.ok(tris<2400,tris);
    assert.equal(ctx.colliders.length,11);
    for(const b of buildings.filter(b=>b.part)) {
        if(b.h===.1){assert.ok(ctx.painter.paving.includes(b.poly));continue;}
        const c=ctx.colliders.find(x=>x.source===b.id);
        assert.equal(c.poly,b.poly);
        assert.equal(c.y1,b.h-.92);
        if(b.minH)assert.equal(c.y0,b.minH-.92);
    }
    ctx.group.updateMatrixWorld();
    for(const u of [-6.2,0,6.2]){
        for(let d=-4;d<4;d+=.125)assert.equal(collide(ctx.colliders,...point(u,d),.32,-.92),null);
        const [x,z]=point(u,-4);
        const through=new Raycaster(new Vector3(x,.73,z),new Vector3(1,0,1).normalize(),0,8);
        assert.equal(through.intersectObject(ctx.group,true).length,0);
        const [a,b]=point(u,0);
        const up=new Raycaster(new Vector3(a,.73,b),new Vector3(0,1,0));
        const h=up.intersectObject(ctx.group,true)[0].point.y+.92;
        assert.ok(Math.abs(h-(u===0?6.5:3.905))<.01,h);
    }
    for(const u of [-8,-3,3,8])assert.ok(collide(ctx.colliders,...point(u,0),.32,-.92));
});
