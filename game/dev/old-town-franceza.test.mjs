import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Raycaster,Vector3} from '../vendor/three.module.min.js';
import {countTris,disposeTree,inPoly,polyArea} from '../src/spots/kit.js';
import {prepareFranceza} from '../src/spots/scenes/old-town-franceza.js';

const source=JSON.parse(readFileSync(new URL('../data/spots/buc-old-town.json',import.meta.url)));
const rows=source.buildings.filter(b=>/^w65743049[23456]$|^w236194044$/.test(b.id));
const pois=source.pois.filter(p=>p.id==='n3135914029');
const area=poly=>Math.abs(polyArea(poly));
function setup(){
    const solids=[];
    return {
        data:structuredClone({buildings:rows,pois}), skipBuildings:new Set(), exclude:[],
        ground:{heightAt:()=>.37}, solids,
        poly(poly,options){solids.push({poly,...options});},
        add(mesh){this.mesh=mesh;}
    };
}

test('Franceză uses the two street elevations on a single outline without extra wall or shop volumes',()=>{
    const ctx=setup(), [parent,centre,north,south,house,wing]=rows;
    const finish=prepareFranceza(ctx);
    assert.equal(ctx.solids.length,0);
    assert.deepEqual(ctx.skipBuildings,new Set(rows.map(r=>r.id)));
    assert.equal(ctx.exclude.length,3);
    finish();
    assert.deepEqual(ctx.data.buildings,rows);
    const parts=ctx.solids.filter(s=>s.sources?.includes(parent.id) || s.source===parent.id);
    assert.equal(parts.length,5);
    assert.ok(Math.abs(parts.reduce((n,s)=>n+area(s.poly),0)-area(parent.poly))<1e-6);
    for(const r of [centre,north,south,wing]){
        assert.deepEqual(ctx.solids.filter(s=>s.source===r.id).map(s=>s.poly),[r.poly]);
    }
    const [door,bay]=ctx.solids.filter(s=>s.source===house.id);
    assert.deepEqual(bay.poly,house.poly);
    assert.equal(bay.y0,door.y1);
    assert.ok(area(door.poly)<area(house.poly));
    assert.ok(inPoly(-92.32,83.22,bay.poly));
    assert.ok(!inPoly(-92.32,83.22,door.poly));
    const ray=new Raycaster(new Vector3(-92.32,1,83.22),new Vector3(0,1,0));
    assert.ok(Math.abs(ray.intersectObject(ctx.mesh)[0].point.y-bay.y0)<1e-4);
    ray.ray.direction.set(0,-1,0);
    for(const [row,h] of [[centre,18.45],[north,11],[south,15],[house,16],[wing,13.4]]){
        const [x,z]=row.poly.reduce(([x,z],[a,b])=>[x+a/row.poly.length,z+b/row.poly.length],[0,0]);
        ray.ray.origin.set(x,30,z);
        const top=ray.intersectObject(ctx.mesh)[0].point.y-.37;
        if(row===north || row===south)assert.ok(top>h && top<h+2.6);
        else assert.ok(Math.abs(h-top)<1e-4);
    }
    assert.equal(ctx.mesh.children.length,1);
    assert.ok(countTris(ctx.mesh)<6000);
    disposeTree(ctx.mesh);
});

test('Changed OSM geometry or heights release the complete block to the native builder',()=>{
    for(const edit of [{part:false},{h:15},{lv:2},{roofH:1},{minH:2},{holes:[[[1,1],[2,2],[1,2]]]},
        {estimatedHeight:8},{poly:rows[1].poly.toReversed()}]){
        const ctx=setup();
        Object.assign(ctx.data.buildings[1],edit);
        assert.equal(prepareFranceza(ctx),undefined);
        assert.equal(ctx.skipBuildings.size,0);
        assert.equal(ctx.exclude.length,0);
    }
    const ctx=setup();
    ctx.data.pois.length=0;
    assert.equal(prepareFranceza(ctx),undefined);
});
