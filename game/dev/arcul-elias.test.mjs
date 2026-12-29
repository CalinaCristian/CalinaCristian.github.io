import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Color } from '../vendor/three.module.min.js';
import { inPoly, polyArea } from '../src/spots/kit.js';
import { prepareElias } from '../src/spots/scenes/arcul-elias.js';
import { sourceRecord } from '../src/spots/source-buildings.js';
import { replacedBuildingParts } from '../src/spots/hero-parts.js';
import { spotWallColour } from '../src/spots/wall-review.js';

const {buildings}=JSON.parse(readFileSync(new URL('../data/spots/arcul-de-triumf.json',import.meta.url)));
const ids=new Set(['w162545085','w162545109']);
const targets=buildings.filter(b=>ids.has(b.id));

function context(list) {
    return {
        data:{buildings:list}, skipBuildings:new Set(), exclude:[], groups:[], colliders:[],
        ground:{heightAt:()=>0},
        add(group) { this.groups.push(group); },
        poly(poly,options) { this.colliders.push({poly,...options}); }
    };
}

function checkRoof(geometry,ring) {
    const {index,attributes:{position:p}}=geometry;
    let total=0;
    for (let i=0;i<index.count;i+=3) {
        const triangle=[i,i+1,i+2].map(j=>[p.getX(index.getX(j)),p.getZ(index.getX(j))]);
        const area=-polyArea(triangle);
        assert.ok(area>0,'roof faces upward');
        const [a,b,c]=triangle;
        assert.ok(inPoly((a[0]+b[0]+c[0])/3,(a[1]+b[1]+c[1])/3,ring),'roof respects the recesses');
        total+=area;
    }
    assert.ok(Math.abs(total-Math.abs(polyArea(ring)))<.01,'roof covers the footprint');
}

test('Elias uses the two mapped outlines and settles with the backdrop',()=>{
    const ctx=context(buildings), original=structuredClone(targets);
    const build=prepareElias(ctx);
    assert.deepEqual(ctx.skipBuildings,ids);
    assert.deepEqual(replacedBuildingParts(buildings,ctx.skipBuildings),ids);
    assert.deepEqual(ctx.exclude,targets.map(b=>b.poly));
    assert.equal(ctx.groups.length,0);
    ctx.ground.heightAt=(x,z)=>.012*x+.008*z;
    build();
    assert.deepEqual(targets,original);
    assert.equal(ctx.groups.length,2);
    assert.equal(ctx.colliders.length,2);
    for (const b of targets) {
        const {bottom,datum,height}=sourceRecord(b,0,ctx.ground);
        const collider=ctx.colliders.find(c=>c.source===b.id);
        assert.deepEqual(collider,{poly:b.poly,source:b.id,sources:[b.id],holes:[],y0:bottom-30,y1:datum+height});
        const group=ctx.groups.find(g=>g.userData.sourceId===b.id);
        assert.equal(group.children.length,3);
        let top=-Infinity, low=Infinity, hasColour=false;
        const tone=spotWallColour(b);
        assert.match(tone,/^#[a-f0-9]{6}$/i);
        for (const {geometry,material} of group.children) {
            const {position,normal,color}=geometry.attributes;
            assert.ok(position.array.every(Number.isFinite) && normal.array.every(Number.isFinite));
            for (let j=0;j<position.count;j++) {
                top=Math.max(top,position.getY(j));
                low=Math.min(low,position.getY(j));
                hasColour ||= '#'+new Color().fromBufferAttribute(color,j).getHexString()===tone;
            }
            if (material.name==='roofs') checkRoof(geometry,b.poly);
        }
        assert.ok(hasColour,'surveyed wall finish');
        assert.ok(Math.abs(top-collider.y1)<1e-4 && Math.abs(low-bottom)<1e-4);
        assert.ok(group.children.some(m=>m.material.name==='roofs'));
        const glass=group.children.find(m=>m.material.name==='spot-glass').geometry;
        if (b.lv) {
            const rows=new Set();
            for (const y of glass.attributes.position.array.filter((_,j)=>j%3===1))
                rows.add(Math.floor((y-datum)/((height-2.1)/b.lv)));
            assert.equal(rows.size,b.lv);
        }
    }
});

test('revised OSM geometry stays with the source builder',()=>{
    for (const change of [{h:15},{part:true},{hasParts:true},{roof:'flat'},{minH:2},
        {holes:[[[0,0],[0,1],[1,1]]]},{poly:targets[0].poly.toReversed()}]) {
        const ctx=context(targets.map(b=>({...b,...change})));
        prepareElias(ctx)();
        assert.equal(ctx.skipBuildings.size+ctx.exclude.length+ctx.groups.length+ctx.colliders.length,0);
    }
});
