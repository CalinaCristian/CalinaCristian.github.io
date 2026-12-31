import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster,Vector3 } from '../vendor/three.module.min.js';
import { disposeTree } from '../src/spots/kit.js';
import { streetWall } from '../src/spots/street-wall.js';
import { prepareZet } from '../src/spots/scenes/zet.js';

const town=JSON.parse(readFileSync(new URL('../data/spots/buc-old-town.json',import.meta.url)));
const source=town.buildings.find(b=>b.id==='w1327927520');
function setup(changes={}) {
    return {data:{id:town.id,buildings:[{...source,...changes}]},ground:{heightAt:(x,z)=>z-354},
        skipBuildings:new Set(),exclude:[],colliders:[],add(g){this.group=g;}};
}
test('Zet leaves revised mapping, materials, replacements and other visits alone',()=>{
    for(const changes of [{name:''},{amenity:'office'},{h:5},{lv:2},{mat:'stone'},{rc:'#ff0000'},
        {roof:'flat'},{holes:[source.poly]},{hasParts:true},{poly:source.poly.toReversed()}]) {
        const ctx=setup(changes);
        assert.equal(prepareZet(ctx),undefined);
        assert.equal(ctx.skipBuildings.size+ctx.exclude.length,0);
    }
    const other=setup();
    other.data.id='cismigiu';
    assert.equal(prepareZet(other),undefined);
    const retired=setup();
    retired.retiredSourceIds=new Set([source.id]);
    assert.equal(prepareZet(retired),undefined);
});

test('Zet keeps its surveyed footprint, solid gables and actual depth behind the park windows',()=>{
    const ctx=setup(), finish=prepareZet(ctx);
    assert.equal(prepareZet(ctx),undefined);
    assert.deepEqual(ctx.exclude,[source.poly]);
    finish();
    assert.equal(ctx.colliders.length,1);
    const {poly,y1,source:id}=ctx.colliders[0], base=353.2-354;
    assert.deepEqual(poly,source.poly);
    assert.equal(id,source.id);
    assert.equal(y1,base+3);
    const g=ctx.group;
    g.updateMatrixWorld(true);
    assert.equal(g.children.length,1);
    const geo=g.children[0].geometry;
    assert.ok(geo.index.count/3<3500);
    assert.ok(geo.attributes.position.array.every(Number.isFinite));
    geo.computeBoundingBox();
    assert.ok(geo.boundingBox.max.y<=y1+.001 && geo.boundingBox.max.y>=y1-.08);
    function depth(f,x,h,dy=0) {
        const a=f.point(x,1), b=f.point(x,0);
        const hit=new Raycaster(new Vector3(a[0],base+h,a[1]),
            new Vector3(b[0]-a[0],dy,b[1]-a[1]).normalize()).intersectObject(g)[0];
        assert.ok(hit,'missing surface at '+x+','+h);
        return hit.distance;
    }
    const park=streetWall(null,poly[4],poly[3],base);
    const bay=8.1+(park.span-8.1)/8;
    assert.ok(depth(park,6.9,1.5)>3);
    assert.ok(depth(park,bay,.9)<1);
    assert.ok(depth(park,bay,1.51)>2);
    assert.ok(depth(park,bay,1.5,.36)<2.3);
    for(const [l,r] of [[2,1],[0,4]]) {
        const end=streetWall(null,poly[l],poly[r],base);
        assert.ok(Math.abs(depth(end,end.span/2,2.73)-1)<.01);
    }
    disposeTree(g);
});
