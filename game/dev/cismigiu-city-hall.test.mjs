import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Vector3 } from '../vendor/three.module.min.js';
import { disposeTree } from '../src/spots/kit.js';
import { buildBuildings } from '../src/spots/osm.js';
import { sourceRecord } from '../src/spots/source-buildings.js';
import { prepareCityHall } from '../src/spots/scenes/cismigiu-city-hall.js';
import { planSpotRoads } from '../src/spots/roads.js';
import { localAssets } from './spot-test-assets.mjs';

const id='w198362240';
for (const scene of ['cismigiu','buc-old-town']) {
    const city=JSON.parse(readFileSync(new URL('../data/spots/'+scene+'.json',import.meta.url)));
    const b=city.buildings.find(v=>v.id===id);

    test(scene+' only reserves the reviewed five-level City Hall footprint',()=>{
        const ctx={data:{id:city.id},skipBuildings:new Set(),exclude:[]};
        for(const edit of [{id:'other'},{backdrop:false},{k:'residential'},{amenity:'school'},{h:35},
            {lv:6},{part:true},{hasParts:true},{holes:[[]]},{minH:0},{minLv:0},{estimatedLevels:5},
            {estimatedHeight:38},{roof:'flat'},{roofH:1},{roofTags:{}},{estimatedRoof:'hipped'},
            {c:'pink'},{mat:'brick'},{rc:'grey'},{shop:'yes'},{poly:b.poly.slice().reverse()}]) {
            ctx.data.buildings=[{...b,...edit}];
            assert.equal(prepareCityHall(ctx),undefined);
        }
        ctx.data.buildings=[b];
        assert.equal(prepareCityHall({...ctx,data:{...ctx.data,id:'other'}}),undefined);
        const other=scene==='cismigiu'?'buc-old-town':'cismigiu';
        assert.equal(prepareCityHall({...ctx,data:{...ctx.data,id:other}}),undefined);
        assert.equal(prepareCityHall({...ctx,retiredSourceIds:new Set([id])}),undefined);
        assert.equal(ctx.skipBuildings.size,0);
        assert.equal(ctx.exclude.length,0);
    });

    test(scene+' keeps the four lanes clear of the projecting City Hall gates',()=>{
        const boulevard=city.ways.find(w=>w.id==='w39725274');
        const original=structuredClone(boulevard);
        const options=(street)=>{
            const roadOpts={width:()=>7,sides:()=>[null,null],detailWays:new Set(['prior'])};
            const ctx={data:{id:scene,ways:[street],buildings:[b]},skipBuildings:new Set(),exclude:[],roadOpts};
            assert.equal(typeof prepareCityHall(ctx),'function');
            return roadOpts;
        };
        const opts=options(boulevard);
        assert.equal(opts.width({id:'other'}),7);
        assert.deepEqual(opts.sides({id:'other'}),[null,null]);
        assert.ok(opts.detailWays.has('prior'));
        const box={x0:-900,x1:700,z0:-450,z1:450};
        const plan=planSpotRoads({ways:[boulevard]},{...opts,far:box,detail:box});
        assert.equal(plan.roads[0].lanes.length,4);
        assert.ok(plan.stats.sidewalk>0);
        for(const p of b.poly.slice(24,26))assert.equal(plan.inCarriage(...p,.2),null);
        assert.deepEqual(boulevard,original);
        const measured={...boulevard,width:11};
        assert.equal(options(measured).width(measured),7);
    });

    test(scene+' has three recessed galleries above iron gates, four columns and one City Hall solid',t=>{
        localAssets(t);
        const original=structuredClone(b);
        const ctx={data:{id:city.id,buildings:[b]},skipBuildings:new Set(),exclude:[],colliders:[],
            ground:{heightAt:(x,z)=>.009*(x-b.poly[22][0])+.001*(z-b.poly[22][1])},
            painter:{poly(p){this.footprint=p;}},add(group){this.group=group;}};
        const finish=prepareCityHall(ctx);
        assert.equal(typeof finish,'function');
        assert.equal(prepareCityHall(ctx),undefined);
        assert.equal(ctx.group,undefined);
        assert.deepEqual(ctx.exclude,[b.poly]);
        const generic=buildBuildings(ctx.data,ctx.ground,{skip:ctx.skipBuildings});
        t.after(()=>disposeTree(generic.group));
        assert.deepEqual(generic.sourceGeometry.heroReplacements,[id]);
        assert.equal(generic.colliders.length,0);
        assert.equal(generic.sourceMembers.length,0);
        finish();
        const {bottom,datum}=sourceRecord(b,0,ctx.ground);
        const g=ctx.group;
        t.after(()=>disposeTree(g));
        assert.deepEqual(b,original);
        assert.equal(ctx.painter.footprint,b.poly);
        assert.equal(ctx.colliders.length,1);
        const [solid]=ctx.colliders;
        assert.equal(solid.poly,b.poly);
        assert.equal(solid.source,id);
        assert.deepEqual(solid.sources,[id]);
        assert.equal(solid.y0,bottom-30);
        assert.equal(g.name,'cismigiu-city-hall');
        assert.equal(g.userData.source,id);
        assert.equal(g.children.length,2);
        assert.ok(g.children.reduce((n,m)=>n+m.geometry.index.count/3,0)<12000);
        let high=-Infinity;
        for(const m of g.children) {
            const {position,normal,uv}=m.geometry.attributes;
            for(const attr of [position,normal,uv]) assert.ok(attr.array.every(Number.isFinite));
            for(let i=0;i<position.count;i++)high=Math.max(high,position.getY(i));
        }
        assert.ok(Math.abs(high-solid.y1)<.002);
        assert.ok(high-datum>38 && high-datum<39);
        const [[x0,z0],[x1,z1]]=b.poly.slice(24,26), span=Math.hypot(x1-x0,z1-z0);
        const dx=(x1-x0)/span, dz=(z1-z0)/span;
        function fromPark(u,y) {
            const origin=new Vector3((x1+x0)/2+u*dx+4*dz,datum+y,(z1+z0)/2+u*dz-4*dx);
            return new Raycaster(origin,new Vector3(-dz,0,dx),0,10).intersectObject(g)[0];
        }
        for(const bay of [-4.91,0,4.91]) {
            const gate=fromPark(bay,3.16), recess=fromPark(bay,10.18);
            assert.equal(gate.object.name,'cismigiu-city-hall:relief');
            assert.ok(gate.distance<4 && recess.distance>7,'glazing lies behind the gallery');
            assert.ok(fromPark(bay,6.07).distance<3,'corbel above gate');
            assert.ok(fromPark(bay,16.31).distance>6.9,'open round head');
            assert.ok(fromPark(bay+1.3,16.31).distance<4,'curved intrados');
            assert.ok(fromPark(bay,17.65).distance<4,'masonry over opening');
        }
        for(const i of [-1.5,-.5,.5,1.5]) {
            const shaft=fromPark(i*4.91,10.18);
            assert.ok(shaft.distance<4.12);
            assert.equal(shaft.object.name,'cismigiu-city-hall:paint');
        }
        assert.ok(fromPark(0,30.4),'raised roof behind the arcade');
        assert.equal(fromPark(22,30.4),undefined,'lower flanking roof');
    });
}
