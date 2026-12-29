import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { Group, Raycaster, Texture, Vector3 } from '../vendor/three.module.min.js';
import { Ground, Painter } from '../src/spots/ground.js';
import { buildSpotRoads, MARK_Y, planSpotRoads } from '../src/spots/roads.js';
import { addPasajNorth } from '../src/spots/scenes/pasaj-north.js';
import { localAssets } from './spot-test-assets.mjs';
import { cornerTerrain } from '../src/spots/scenes/unirii-corners.js';

const raw=JSON.parse(readFileSync(new URL('../data/spots/buc-old-town.json',import.meta.url)));
function makeScene(ways=raw.ways) {
    const terrainOpts=cornerTerrain({x0:-184,x1:344,z0:-160,z1:152});
    const data={id:raw.id,ways};
    const roads=planSpotRoads(data,{detail:terrainOpts.inner,far:{x0:-376,z0:-320,x1:504,z1:336}});
    const ground=new Ground(), painter=new Painter();
    ground.roadLift=roads.lift;
    for(const w of ways)if(w.k==='primary')painter.line(w.pts,9.2,'#424242');
    return {terrainOpts,data,roads,ground,painter,roadOpts:{},colliders:[],
        poly(ring,o){this.colliders.push({ring,...o});},add(){},onUpdate(fn){this.update=fn;}};
}

test('north ramps lower the existing two-lane surfaces and markings onto the physical floor',t=>{
    localAssets(t);
    const source=structuredClone(raw.ways), ctx=makeScene(), old=ctx.roads, signs=[];
    const group=addPasajNorth(ctx,rows=>{signs.push(...rows);return new Group();});
    assert.equal(signs[0].text,'PASAJUL UNIRII');
    assert.deepEqual(raw.ways,source);
    assert.equal(ctx.roads.roads,old.roads);
    assert.equal(ctx.roads.marks,old.marks);
    const {inner,outerStep,cutouts}=ctx.terrainOpts;
    assert.equal(cutouts.length,2);
    assert.equal((inner.x1-inner.x0)%outerStep,0);
    assert.equal((inner.z1-inner.z0)%outerStep,0);
    assert.equal(ctx.painter.ops.filter(o=>o.cap==='butt').length,2);
    assert.equal(ctx.colliders.length,6);
    const screen=group.getObjectByName('pasaj-north:screen');
    assert.equal(screen.material.name,'pasaj-cladding');
    assert.deepEqual([screen.material.map.image.width,screen.material.map.image.height],[1024,512]);
    const meshes=group.children.filter(m=>m.isMesh);
    assert.equal(meshes.length,2);
    assert.ok(meshes.reduce((n,m)=>n+m.geometry.index.count/3,0)<3600);
    for(const mesh of meshes)for(const a of Object.values(mesh.geometry.attributes))assert.ok(a.array.every(Number.isFinite));
    const built=buildSpotRoads(ctx.roads,{...ctx.roadOpts.look,noise:new Texture()});
    const height=(meshes,x,z)=>new Raycaster(new Vector3(x,5,z),new Vector3(0,-1,0))
        .intersectObjects(meshes)[0]?.point.y;
    for(const ring of cutouts){
        for(const [x,z] of ring)assert.ok(x<inner.x1 && z<inner.z1 && x>inner.x0 && z>inner.z0);
        const [[x0,z0],[x1,z1],,[x2]]=ring;
        const x=u=>(x0+x2)/2+(x1-x0)*u;
        for(const u of [.08,.42,.91,.993])for(const lane of [-1.55,1.55]){
            const X=x(u)+lane,Z=z0+(z1-z0)*u;
            const y=ctx.ground.terrainHeightAt(X,Z);
            assert.ok(y<-.24);
            assert.ok(Math.abs(y-height(built.surfaces,X,Z))<.001);
        }
        const dash=old.marks.find(({q:[[a,b]]})=>b>z1-20 && b<z1-5 && Math.abs(a-x((b-z0)/(z1-z0)))<.1);
        const [X,Z]=dash.q.reduce(([x,z],[a,b])=>[x+a/4,z+b/4],[0,0]);
        assert.ok(Math.abs(height(built.marks,X,Z)-ctx.ground.terrainHeightAt(X,Z)-MARK_Y)<.001);
        assert.equal(ctx.ground.floorAt(x(1),z1+.6),null);
    }
    assert.equal(ctx.ground.floorAt(335,155),null);
    assert.ok(Math.abs(height(built.surfaces,335,155)-ctx.ground.terrainHeightAt(335,155))<.001);
    built.dispose();
});

test('a changed OSM portal, explicit width or survey of another scene leaves the road plan and terrain alone',()=>{
    for(const [id,change] of [
        ['w241368617',{layer:'0'}],
        ['w23782207',{width:'6.8'}],
        ['w241368616',{incline:'down'}],
        ['w1383050305',{pts:[[348,238],[346,187]]}]
    ]){
        const ctx=makeScene(raw.ways.map(w=>w.id===id?{...w,...change}:w));
        const original=ctx.roads;
        assert.equal(addPasajNorth(ctx),undefined);
        assert.equal(ctx.roads,original);
        assert.equal(ctx.terrainOpts.cutouts,undefined);
        assert.equal(ctx.ground.floors.length,0);
        assert.equal(ctx.roadOpts.look,undefined);
        assert.equal(ctx.colliders.length,0);
    }
});
