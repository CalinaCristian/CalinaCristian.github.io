import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spotHeightData } from '../src/spots/wall-review.js';
import { prepareWestApartments } from '../src/spots/scenes/cismigiu-apartments.js';
import { Painter } from '../src/spots/ground.js';

const source=JSON.parse(readFileSync(new URL('../data/spots/cismigiu.json',import.meta.url)));
const ids=['w163639740','w163639743','w251681733','w163639751','w39340326','w39340327'];
const loop='w163639755';
function setup(change={}) {
    const buildings=source.buildings.filter(r=>ids.includes(r.id)||r.id===loop)
        .map(r=>({...r,...change[r.id]}));
    const data=spotHeightData({id:'cismigiu',buildings});
    const ctx={data,skipBuildings:new Set(),exclude:[],ground:{heightAt:()=>2},painter:new Painter(),
        groups:[],colliders:[],add(g) {this.groups.push(g);},poly(poly,opts) {this.colliders.push({...opts,poly});}};
    return { ctx, ...prepareWestApartments(ctx) };
}

test('The five court-side faces leave the street shops, raw contours and rear slab physics intact',()=>{
    const {ctx,finish,openings}=setup();
    const slab=ctx.data.buildings.find(b=>b.id===loop);
    assert.deepEqual(ctx.skipBuildings,new Set(ids));
    assert.deepEqual(openings.map(o=>[o.source,slab.poly.indexOf(o.a),slab.poly.indexOf(o.b)]),
        [7,8,9,15,16].map(i=>[loop,i,i+1]));
    // A view with only one replaced face may only emit that one wall.
    openings[2].replacedTriangles=2;
    finish();
    const court=ctx.groups.find(g=>g.name==='perlea-inner-court');
    assert.equal(court.children.length,2);
    for(const m of court.children) {
        m.geometry.computeBoundingBox();
        const {min,max}=m.geometry.boundingBox;
        assert.ok(min.z>244 && max.z<247 && min.x>-333 && max.x<-310);
    }
    assert.deepEqual(new Set(ctx.colliders.map(c=>c.source)),new Set(ids));
    for (const c of ctx.colliders) assert.equal(c.poly,source.buildings.find(r=>r.id===c.source).poly);
});

test('Revised geometry, mapped tags or a new tenant disable only the affected facade',()=>{
    for (const id of ids) {
        for (const patch of [{roof:'flat'},{h:27},{part:true},{shop:'bakery'},{poly:[[0,0],[1,0],[1,1]]}]) {
            const {ctx,openings}=setup({[id]:patch});
            assert.deepEqual(ctx.skipBuildings,new Set(ids.filter(k=>k!==id)),id);
            assert.equal(openings.length,id==='w163639743'?0:5);
        }
    }
    assert.equal(setup({[loop]:{shop:'clothes'}}).openings.length,0);
});
