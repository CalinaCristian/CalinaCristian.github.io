import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import { addSourceContextBuildings, preloadSourceContext } from '../src/spots/source-context.js';
import { buildTerrain, Ground, Painter } from '../src/spots/ground.js';
import { buildSourceContextGround } from '../src/spots/source-context-surface.js';
import { compileSourceWaterFaces } from '../src/spots/source-water-faces.js';

test('the Seattle packet starts both requests together, shares a pending load and permits retry', async t => {
    const paths = [];
    t.mock.method(globalThis, 'fetch', async url => {
        paths.push(url.pathname.split('/').at(-1));
        return { ok:false, status:503 };
    });
    const first = preloadSourceContext();
    assert.equal(preloadSourceContext(), first);
    assert.deepEqual(paths, ['seattle-context.json.gz','seattle-context-render.bin.gz']);
    await assert.rejects(first, /503/);
    await assert.rejects(preloadSourceContext(), /503/);
    assert.equal(paths.length, 4);
});

test('direct city batches retain complete source ranges, world bounds, omissions and physical geometry', () => {
    const ids = ['native','east','west','hero','near-east'];
    const buildings = ids.map((id,i) => {
        const x = [0,160,-40,610,140][i];
        return { id, poly:[[x,0],[x+1,0],[x,1]] };
    });
    const positions = new Float32Array(buildings.flatMap(b=>b.poly.flatMap(([x,z])=>[x,0,z])));
    const batch = { key:'stone', attributes:{ position:{ array:positions, itemSize:3 } },
        index:Uint16Array.from({length:15},(_,i)=>i), sourceRanges:ids.map((source,i)=>({source,start:3*i,count:3})) };
    const colliders = buildings.map(({id,poly}) => ({sources:[id],poly,y0:0,y1:4}));
    const frame = { origin:{lat:0,lon:0,elev:12}, projection:{mLat:1,mLon:1} };
    const state = { packet:{ data:{ buildings },source:{frame},cache:{colliders},batches:[batch] },
        modelOmitIds:new Set(['native']), visualOmitIds:new Set(['native','hero']) };
    const scene = new THREE.Scene(), physical = [], updates = [];
    const ctx = { data:{ origin:{elev:7},projection:{mLat:1,mLon:2} },ll:()=>({x:3,z:8}),extras:{sourceContext:state},
        add:o=>scene.add(o),collider:c=>physical.push(c),onUpdate:f=>updates.push(f) };
    const result = addSourceContextBuildings(ctx);
    assert.equal(result.items.length,2);
    assert.equal(state.meshChunks,1);
    assert.equal(state.renderedTriangles,3);
    assert.deepEqual(state.renderedSourceIds,['east','west','near-east']);
    assert.deepEqual(physical.map(c=>c.source),['east','west','hero','near-east']);
    assert.deepEqual(physical[0].poly[0],[323,8]);
    assert.equal(result.meshes[0].geometry.attributes.position.array,positions);
    assert.deepEqual([...result.meshes[0].geometry.index.array],[3,4,5,12,13,14,6,7,8]);
    assert.deepEqual(result.items[0].box.min.toArray(),[283,5,8]);
    assert.deepEqual(result.items[0].box.max.toArray(),[325,5,9]);
    updates[0](0,{r3d:{renderer:{extensions:{has:()=>false}}}});
    assert.equal(state.group.children.length,1);
    assert.equal(state.group.children[0].userData.auditGeometry,result.meshes[0].geometry);
    ctx.extras.sceneCleanups.forEach(f=>f());
});

test('skip only a wholly empty terrain apron, keeping native floor and surround transition', () => {
    const inner = {x0:-8,x1:8,z0:-8,z1:8}, wide = {x0:-16,x1:16,z0:-16,z1:16};
    for(const [outer,count] of [[{...inner},1],[wide,2]]){
        let paints=0;
        const g = new Ground(), terrain = buildTerrain(g,{render(){paints++;return [{},{}];}},{inner,outer});
        assert.equal(paints,count);
        assert.equal(terrain.group.children.length,count);
        assert.equal(g.renderedHeightAt(5,3),0);
        assert.equal(g.renderedHeightAt(12,0),count===1?null:0);
        g.sourceTerrain={heightAt:()=>10,transitionM:10};
        assert.equal(g.raw(100,0),0);
        assert.equal(g.raw(105,0),5);
        assert.equal(g.raw(110,0),10);
    }
});

test('the Seattle surround samples each seam and grid vertex once, preserving the exact walking surface', t => {
    t.mock.method(Painter.prototype,'render',()=>[{},{}]);
    const samples = new Set(), scene = new THREE.Scene();
    const state = { nativeInner:{x0:-4,z0:-4,x1:4,z1:4}, surfaceOps:[], surfaceBase:{},
        water:{compiled:compileSourceWaterFaces([])} };
    const ctx = { extras:{sourceContext:state}, terrainOpts:{innerStep:2}, add:m=>scene.add(m),
        ground:{sourceTerrain:{},heightAt(x,z) {
            const key = [x,z].join();
            assert.ok(!samples.has(key));
            samples.add(key);
            return x + 2*z;
        }} };
    const ground = buildSourceContextGround(ctx,{box:{x0:-16,z0:-16,x1:16,z1:16},step:8,tileM:16});
    assert.ok(samples.has('-4,2'));
    assert.equal(ground.physical(0,0),null);
    for (const [x,z] of [[-4,2],[-6,-1],[11.5,13.25]]) assert.ok(Math.abs(ground.physical(x,z)-(x+2*z))<.0001);
});
