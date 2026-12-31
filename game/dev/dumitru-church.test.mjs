import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Raycaster,Vector3} from '../vendor/three.module.min.js';
import {disposeTree} from '../src/spots/kit.js';
import {buildBuildings} from '../src/spots/osm.js';
import {sourceBuildingPlan,sourceRecord} from '../src/spots/source-buildings.js';
import {streetWall} from '../src/spots/street-wall.js';
import {prepareDumitruChurch} from '../src/spots/scenes/dumitru-church.js';
import {localAssets} from './spot-test-assets.mjs';

const town=JSON.parse(readFileSync(new URL('../data/spots/buc-old-town.json',import.meta.url)));
const ids=['w657423392','w1181348207','w1181348208','w1181348209','w1181348210','w1181469634','w1181416550','w1181348199'];
const rows=ids.map(id=>town.buildings.find(b=>b.id===id));
function fixture(buildings) {
    return {data:{id:town.id,buildings},exclude:[],skipBuildings:new Set(),colliders:[],
        ground:{heightAt:(x,z)=>-.23+.012*x-.008*z},add(g){this.group=g;},
        painter:{poly(p){this.site=p;}}};
}

test('The Dumitru church requires all seven original parts and their mapped heights',()=>{
    for(const change of [{h:22},{lv:2},{k:'yes'},{c:'red'},{mat:'metal'},{roof:'gabled'},
        {roofH:4},{minH:12},{minLv:2},{roofTags:{}},{holes:[[]]},{hasParts:true},{estimatedHeight:21},
        {poly:rows[7].poly.slice(2)},{poly:rows[7].poly.slice().reverse()}]){
        const ctx=fixture([...rows.slice(0,7),{...rows[7],...change}]);
        assert.equal(prepareDumitruChurch(ctx),undefined);
        assert.equal(ctx.skipBuildings.size,0);
        assert.equal(ctx.exclude.length,0);
    }
    const reserved=fixture(rows);
    reserved.skipBuildings.add(ids[1]);
    assert.equal(prepareDumitruChurch(reserved),undefined);
    assert.deepEqual([...reserved.skipBuildings],[ids[1]]);
    assert.equal(prepareDumitruChurch(fixture(rows.slice(1))),undefined);
    assert.equal(prepareDumitruChurch(fixture(rows.slice(0,7))),undefined);
    assert.equal(prepareDumitruChurch(fixture([...rows,{...rows[7],id:'new'}])),undefined);
});

test('The nave, drum and apses keep native colliders with no tower-height shards at the door',t=>{
    localAssets(t);
    const ctx=fixture(rows),before=structuredClone(rows);
    const records=rows.map((b,i)=>sourceRecord(b,i,ctx.ground));
    const native=sourceBuildingPlan(records),y=records[0].datum;
    const complete=prepareDumitruChurch(ctx);
    assert.equal(typeof complete,'function');
    assert.deepEqual(ctx.exclude,[rows[0].poly]);
    const generic=buildBuildings(ctx.data,ctx.ground,{skip:ctx.skipBuildings});
    t.after(()=>disposeTree(generic.group));
    assert.deepEqual(new Set(generic.sourceGeometry.heroReplacements),new Set(ids));
    assert.equal(generic.sourceMembers.length,0);
    assert.equal(generic.colliders.length,0);
    complete();
    const g=ctx.group;
    t.after(()=>disposeTree(g));
    assert.deepEqual(rows,before);
    assert.equal(ctx.painter.site,rows[0].poly);
    assert.equal(g.name,'dumitru-church');
    assert.deepEqual(g.userData.sourceIds,ids);
    assert.equal(g.children.length,3);
    assert.ok(g.children.reduce((sum,m)=>sum+m.geometry.index.count/3,0)<8000);
    for(const b of rows.slice(1)) {
        const solids=ctx.colliders.filter(c=>c.source===b.id);
        assert.equal(solids.length,1);
        const [solid]=solids,prior=native.volumes.find(v=>v.source.id===b.id);
        assert.deepEqual(solid.sources,[b.id]);
        assert.equal(solid.poly,b.poly);
        assert.equal(solid.y1,prior.roofTop);
        assert.equal(solid.y0,prior.minH-(b.minH?0:30));
    }
    const gaps=ctx.colliders.filter(c=>c.source===ids[0]);
    assert.equal(gaps.length,3);
    assert.ok(gaps.every(c=>c.y1<=y+.46));
    let highest=-Infinity;
    for(const mesh of g.children) {
        const {position,normal}=mesh.geometry.attributes;
        assert.ok(position.array.every(Number.isFinite));
        assert.ok(normal.array.every(Number.isFinite));
        for(let i=0;i<position.count;i++)highest=Math.max(highest,position.getY(i));
    }
    assert.ok(Math.abs(highest-y-20)<.001);
    const p=rows[0].poly,f=streetWall(null,p[1],p[10],y),m=f.span/2;
    const probe=(u,h)=>{
        const [x,z]=f.point(m+u,3);
        return new Raycaster(new Vector3(x,y+h,z),new Vector3(-Math.sin(f.yaw),0,-Math.cos(f.yaw)),0,4.5)
            .intersectObject(g)[0];
    };
    for(const sign of [-1,1]) {
        for(const u of [1.39,4.59,5.57])assert.ok(probe(sign*u,3.4).distance<3.21);
        assert.equal(probe(sign*3,5.4).object.name,'dumitru-church:detail');
        assert.equal(probe(sign*3,12),undefined);
    }
    assert.equal(probe(0,1.5).object.name,'dumitru-church:detail');
    assert.equal(probe(0,5.41).object.name,'dumitru-church:detail');
});
