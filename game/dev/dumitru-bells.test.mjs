import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Raycaster,Vector3} from '../vendor/three.module.min.js';
import {centroid,disposeTree,inPoly} from '../src/spots/kit.js';
import {buildBuildings} from '../src/spots/osm.js';
import {sourceRecord} from '../src/spots/source-buildings.js';
import {prepareDumitruBells} from '../src/spots/scenes/dumitru-bells.js';

const id='w657423394';
const town=JSON.parse(readFileSync(new URL('../data/spots/buc-old-town.json',import.meta.url)));
const b=town.buildings.find(row=>row.id===id);

test('The Poștă belfry defers to revised mapping or an existing reservation',()=>{
    const ctx={skipBuildings:new Set(),exclude:[],data:{id:town.id}};
    for(const change of [{id:'other'},{k:'church'},{part:true},{hasParts:true},{holes:[[]]},
        {h:13},{lv:1},{minH:0},{minLv:0},{estimatedHeight:12},{estimatedLevels:4},
        {roof:'flat'},{roofH:0},{roofTags:{}},{estimatedRoof:'gabled'},{rc:'red'},
        {c:'black'},{mat:'metal'},{shop:'yes'},{amenity:'yes'},{poly:b.poly.slice().reverse()}]) {
        ctx.data.buildings=[{...b,...change}];
        assert.equal(prepareDumitruBells(ctx),undefined);
    }
    ctx.data.buildings=[b];
    assert.equal(prepareDumitruBells({...ctx,data:{...ctx.data,id:'other'}}),undefined);
    assert.equal(prepareDumitruBells({...ctx,retiredSourceIds:new Set([id])}),undefined);
    assert.equal(ctx.skipBuildings.size,0);
    assert.equal(ctx.exclude.length,0);
});

test('Three hollow bells sit inside the 12 m frame with a single source collider',t=>{
    const data={id:town.id,buildings:[b]},original=structuredClone(b);
    const ctx={data,skipBuildings:new Set(),exclude:[],colliders:[],
        ground:{heightAt:(x,z)=>-.23+.1*(x+69)+.033*(z-67)},
        painter:{poly(poly){this.footprint=poly;}},add(group){this.group=group;}};
    const finish=prepareDumitruBells(ctx);
    assert.equal(typeof finish,'function');
    assert.deepEqual(ctx.exclude,[b.poly]);
    assert.equal(prepareDumitruBells(ctx),undefined);
    assert.equal(ctx.group,undefined);
    const generic=buildBuildings(data,ctx.ground,{skip:ctx.skipBuildings});
    t.after(()=>disposeTree(generic.group));
    assert.deepEqual(generic.sourceGeometry.heroReplacements,[id]);
    assert.equal(generic.sourceMembers.length,0);
    assert.equal(generic.colliders.length,0);
    finish();
    const {bottom,datum}=sourceRecord(b,0,ctx.ground);
    assert.deepEqual(b,original);
    assert.equal(ctx.painter.footprint,b.poly);
    assert.equal(ctx.colliders.length,1);
    const [solid]=ctx.colliders;
    assert.equal(solid.poly,b.poly);
    assert.equal(solid.source,id);
    assert.deepEqual(solid.sources,[id]);
    assert.equal(solid.y0,bottom-30);
    assert.equal(solid.y1,datum+12);
    const g=ctx.group;
    t.after(()=>disposeTree(g));
    assert.equal(g.name,'dumitru-bells');
    assert.equal(g.userData.source,id);
    assert.equal(g.children.length,2);
    assert.ok(g.children.reduce((n,m)=>n+m.geometry.index.count/3,0)<3400);
    let high=-Infinity;
    for(const m of g.children) {
        const {position:p,normal}=m.geometry.attributes;
        assert.ok(normal.array.every(Number.isFinite));
        for(let i=0;i<p.count;i++) {
            assert.ok(inPoly(p.getX(i),p.getZ(i),b.poly));
            assert.ok(p.getY(i)>=bottom-.001);
            high=Math.max(high,p.getY(i));
        }
    }
    assert.ok(Math.abs(high-solid.y1)<.001);
    const [x,z]=centroid(b.poly);
    const fromSouth=(u,y)=>{
        const origin=new Vector3(x+.96*u+.56,datum+y,z-.28*u+1.92);
        return new Raycaster(origin,new Vector3(-.28,0,-.96),0,4).intersectObject(g)[0];
    };
    for(const y of [1,5.9,7.92,9.33,11.3]) {
        assert.equal(fromSouth(0,y),undefined);
        for(const u of [-.84,.84])assert.ok(fromSouth(u,y));
    }
    for(const [mount,r] of [[10.28,.32],[8.94,.409],[7.42,.5]]) {
        const lip=mount-2.08*r;
        assert.equal(fromSouth(.9*r,lip+.04*r)?.object.name,'dumitru-bells:bronze');
        assert.equal(fromSouth(r+.017,lip+.04*r),undefined);
        const below=new Vector3(x+.31*r,datum+lip-.10,z);
        const inside=new Raycaster(below,new Vector3(0,1,0),0,2*r+.10).intersectObject(g)[0];
        assert.ok(inside.distance>.10+r,'open mouth under the crown');
    }
});
