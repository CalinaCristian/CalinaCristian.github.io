import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster,Vector3 } from '../vendor/three.module.min.js';
import { disposeTree } from '../src/spots/kit.js';
import { streetWall } from '../src/spots/street-wall.js';
import { prepareTicketBooth } from '../src/spots/scenes/cismigiu-ticket-booth.js';

const park=JSON.parse(readFileSync(new URL('../data/spots/cismigiu.json',import.meta.url)));
const src=park.buildings.find(b=>b.id==='w197638023');
function setup(changes={}) {
    return {data:{id:park.id,buildings:[{...src,...changes}]},ground:{heightAt:()=>-.23},
        skipBuildings:new Set(),exclude:[],colliders:[],add(g){this.group=g;},
        painter:{poly(p){assert.equal(p.length,4);}}};
}

test('The historical booth yields to new map data and other replacements',()=>{
    for(const changes of [{shop:'gift'},{amenity:'cafe'},{mat:'stone'},{c:'#eee'},{lv:2},{h:5},
        {roof:'hipped'},{hasParts:true},{poly:src.poly.slice(1)}]) {
        const ctx=setup(changes);
        assert.equal(prepareTicketBooth(ctx),undefined);
        assert.equal(ctx.skipBuildings.size+ctx.exclude.length,0);
    }
    const other=setup();
    other.data.id='pike-place';
    assert.equal(prepareTicketBooth(other),undefined);
});

test('The Cișmigiu boat hire booth keeps its ring, two deep hatches and three metre roof',()=>{
    const ctx=setup(), finish=prepareTicketBooth(ctx);
    assert.equal(prepareTicketBooth(ctx),undefined);
    finish();
    const g=ctx.group;
    g.updateMatrixWorld(true);
    assert.deepEqual(ctx.exclude,[src.poly]);
    assert.equal(ctx.colliders.length,1);
    assert.equal(ctx.colliders[0].source,src.id);
    assert.deepEqual(ctx.colliders[0].poly,src.poly);
    assert.equal(ctx.colliders[0].y1,2.77);
    const geo=g.children[0].geometry;
    geo.computeBoundingBox();
    assert.ok(Math.abs(geo.boundingBox.max.y-2.77)<.001);
    assert.ok(geo.index.count/3<3000);
    assert.ok(geo.attributes.position.array.every(Number.isFinite));
    function depth(l,r,offset) {
        const f=streetWall(null,src.poly[l],src.poly[r],0);
        const x=f.span/2+offset,a=f.point(x,1),b=f.point(x,0);
        const ray=new Raycaster(new Vector3(a[0],1.08,a[1]),new Vector3(b[0]-a[0],0,b[1]-a[1]).normalize());
        return ray.intersectObject(g)[0].distance;
    }
    assert.ok(depth(2,1,-.77)>2.5);
    assert.ok(depth(2,1,.77)>2.5);
    assert.ok(depth(2,1,0)<1.1);
    assert.ok(depth(0,3,0)>3);
    disposeTree(g);
});
