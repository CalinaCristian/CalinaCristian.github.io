import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { prepareEforie } from '../src/spots/scenes/eforie-balconies.js';
import { spotHeightData } from '../src/spots/wall-review.js';
import { polyArea, distPolyline } from '../src/spots/kit.js';
import { roadWidth } from '../src/spots/osm.js';

const ids=['w167231771','w167231777','w167231748'];
const raw=JSON.parse(readFileSync(new URL('../data/spots/buc-old-town.json',import.meta.url)));
function context() {
    const buildings=ids.map(id=>structuredClone(raw.buildings.find(b=>b.id===id)));
    const ways=raw.ways.filter(w=>w.id==='w252664532');
    const ctx={data:spotHeightData({id:raw.id,buildings,ways}),ground:{heightAt:x=>.02*x},
        extras:{},skipBuildings:new Set(),exclude:[],colliders:[],
        add(group){this.group=group;},poly(ring,o){this.colliders.push({ring,...o});},
        painter:{poly(points){ctx.apron=points;}}};
    return ctx;
}

test('Eforiei has one continuous brick face, a setback and three separate source colliders',()=>{
    const ctx=context();
    const build=prepareEforie(ctx);
    assert.equal(ctx.group,undefined);
    assert.deepEqual([...ctx.skipBuildings],ids);
    build();
    const {group,colliders,apron,data}=ctx;
    const {area,datum}=group.userData;
    assert.ok(Math.abs(area-data.buildings.reduce((s,b)=>s+Math.abs(polyArea(b.poly)),0))<1e-5);
    assert.deepEqual(colliders.map(c=>c.source),ids);
    for (let i=0;i<3;i++) {
        assert.equal(colliders[i].ring,data.buildings[i].poly);
        assert.ok(Math.abs(colliders[i].y1-datum-21)<.001);
    }
    const bounds=key=>{
        const g=group.getObjectByName('eforie-balconies:'+key).geometry;
        assert.ok(g.attributes.position.array.every(Number.isFinite));
        g.computeBoundingBox();
        return g.boundingBox;
    };
    const roof=bounds('roofs'), bond=bounds('bond');
    assert.ok(bond.max.z-roof.max.z>1.4);
    assert.ok(Math.abs(roof.max.y-datum-21)<.001);
    assert.ok(Math.abs(roof.min.y-datum-20.35)<.001);
    assert.ok(group.children.reduce((n,o)=>n+o.geometry.index.count/3,0)<8500);
    assert.equal(ctx.extras.shopBays.length,8);
    const [road]=data.ways;
    for (const [x,z] of apron.slice(4))
        assert.ok(Math.abs(distPolyline(x,z,road.pts).d-roadWidth(road)/2)<.03);
});

test('the custom frontage yields to new dimensions and no longer joined outlines',()=>{
    for (const change of [{lv:5},{h:12},{roofTags:{'roof:shape':'flat'}},{hasParts:true},{part:true}]) {
        const ctx=context();
        Object.assign(ctx.data.buildings[1],change);
        assert.equal(prepareEforie(ctx),undefined);
        assert.equal(ctx.skipBuildings.size,0);
        assert.equal(ctx.exclude.length,0);
    }
    const ctx=context();
    ctx.data.buildings[2].poly[8][0]+=.1;
    assert.equal(prepareEforie(ctx),undefined);
    assert.equal(ctx.skipBuildings.size,0);
});
