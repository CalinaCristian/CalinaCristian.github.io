import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Vector3 } from '../vendor/three.module.min.js';
import { polyArea } from '../src/spots/kit.js';
import { spotWallColour } from '../src/spots/wall-review.js';
import { prepareGheorghieni } from '../src/spots/scenes/gheorghieni.js';
import { localAssets } from './spot-test-assets.mjs';

const city = JSON.parse(readFileSync(new URL('../data/spots/buc-parliament.json',import.meta.url)));
const site = city.buildings.find(b => b.id === 'w860666091');

function context(b = site, id = city.id) {
    const groups = [], blocks = [];
    return {
        data: {id,buildings:[b]}, skipBuildings:new Set(), exclude:[],
        ground: {heightAt: (x,z) => z < 642 ? 14.52 : 14.46},
        groups, blocks, add: g => groups.push(g), poly: (p,o) => blocks.push({p,o}),
    };
}

test('Gheorghieni 36 retains OSM levels and defers to revised mapping', () => {
    assert.equal(site.lv,5);
    assert.equal(spotWallColour(site),'#beb9aa');
    assert.ok(!city.buildingGeometry.volumes.some(v => v.source === site.id),
        'the cached apartment must not conceal the lower frame');
    assert.equal(prepareGheorghieni(context(site,'other-scene')),undefined);
    const skipped = context();
    skipped.skipBuildings.add(site.id);
    assert.equal(prepareGheorghieni(skipped),undefined);
    const shift = site.poly.map(([x,z],i) => [x+(i === 2 ? .1 : 0),z]);
    for (const change of [{poly:shift},{lv:4},{h:17},{minH:1},{name:'New block'},{part:true},
        {hasParts:true},{backdrop:false},{c:'blue'},{mat:'brick'},{roof:'flat'},{estimatedHeight:14}]) {
        const ctx = context({...site,...change});
        assert.equal(prepareGheorghieni(ctx),undefined);
        assert.equal(ctx.skipBuildings.size,0);
        assert.deepEqual(ctx.exclude,[]);
    }
});

test('the north frame has two open tiers, a stair well and a lower south return', t => {
    localAssets(t);
    const ctx = context(), original = structuredClone(site);
    const finish = prepareGheorghieni(ctx);
    assert.deepEqual([...ctx.skipBuildings],[site.id]);
    assert.deepEqual(ctx.exclude,[site.poly]);
    finish();
    assert.deepEqual(site,original);
    assert.equal(ctx.groups.length,1);
    const [group] = ctx.groups, [mesh] = group.children;
    assert.equal(group.children.length,1);
    assert.equal(mesh.castShadow,false);
    assert.ok(mesh.geometry.index.count/3 < 2000);
    assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite));
    assert.equal(ctx.blocks.length,2);
    for (const {o} of ctx.blocks) assert.equal(o.source,site.id);
    const footprint = ctx.blocks.reduce((sum,{p}) => sum+Math.abs(polyArea(p)),0);
    assert.ok(Math.abs(footprint-Math.abs(polyArea(site.poly)))<1e-6);
    const base = 14.6;
    const heights = (x,z) => new Raycaster(new Vector3(x,50,z), new Vector3(0,-1,0))
        .intersectObject(group).map(hit => +(hit.point.y-base).toFixed(2));
    assert.deepEqual(heights(-869,638),[5.9,2.95,0]);
    assert.deepEqual(heights(-860,639),[0]);
    assert.deepEqual(heights(-856.5,648),[2.6,.52,0]);
    assert.deepEqual(heights(-854,651),[0]);
    assert.deepEqual(heights(-868,652),[]);
    assert.deepEqual(ctx.blocks.map(({o}) => +(o.y1-base).toFixed(2)),[5.9,2.6]);
    for (const level of [1.45,4.35]) {
        const south = x => new Raycaster(new Vector3(x,base+level,644),
            new Vector3(0,0,-1),0,3).intersectObject(group);
        assert.equal(south(-869).length,0);
        assert.ok(south(-865.5).length>0);
    }
});
