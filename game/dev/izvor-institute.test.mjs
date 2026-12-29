import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Raycaster, Vector3} from '../vendor/three.module.min.js';
import {countTris, disposeTree, inPoly} from '../src/spots/kit.js';
import {sourceRecord, sourceBuildingPlan} from '../src/spots/source-buildings.js';
import {veterinaryRoofData} from '../src/spots/scenes/veterinary-roofs.js';
import {addIzvorInstitute} from '../src/spots/scenes/izvor-institute.js';

const scene=JSON.parse(readFileSync(new URL('../data/spots/buc-parliament.json',import.meta.url)));
const id='w170810039';
const source=scene.buildings.find(b=>b.id===id);
function site(change={}){
    const aprons=[];
    return {data:{id:scene.id,buildings:[{...source,...change}],ways:scene.ways},
        ground:{heightAt:(x,z)=>.003*x+.002*z},skipBuildings:new Set(),aprons,
        painter:{poly(p){aprons.push(p);}},add(g){this.mesh=g;}};
}

test('two additional roof windows and the IDSA entrance stay within the existing silhouette budget',()=>{
    const ctx=site(), roofData=veterinaryRoofData(ctx.data,ctx.skipBuildings);
    const r=sourceRecord(roofData.buildings[0],0,ctx.ground);
    const {volumes:[v]}=sourceBuildingPlan([r]);
    const before=structuredClone(roofData.buildings);
    addIzvorInstitute(ctx,roofData);
    assert.deepEqual(roofData.buildings,before);
    assert.equal(ctx.skipBuildings.size,0);
    assert.equal(ctx.mesh.children.length,1);
    assert.ok(countTris(ctx.mesh)<3000);
    assert.equal(ctx.aprons.length,1);
    const p=ctx.mesh.children[0].geometry.attributes.position;
    assert.ok(p.array.every(Number.isFinite));
    for(let j=0;j<p.count;j++){
        assert.ok(p.getY(j)<r.datum+r.height);
        if(p.getY(j)>r.datum+5.41)assert.ok(inPoly(p.getX(j),p.getZ(j),r.ring));
    }
    ctx.mesh.updateMatrixWorld();
    const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0));
    for(const u of [2.18,7.42]){
        const x=-835.7+.343*u+.94*1.6,z=-329.9+.94*u-.343*1.6;
        ray.ray.origin.set(x,30,z);
        const hit=ray.intersectObject(ctx.mesh)[0];
        assert.ok(hit.point.y>r.datum+v.mesh.heightAt(x,z));
        assert.ok(Math.abs(hit.point.y-(r.datum+6.605))<.001);
    }
    disposeTree(ctx.mesh);
});

test('new roof tags, edits and other uses leave the generic model in charge',()=>{
    for(const patch of [{h:8},{lv:3},{mat:'brick'},{c:'red'},{roof:'flat'},{shop:'cafe'},
        {poly:source.poly.slice().reverse()},{part:true},{minH:2},{roofH:1},{estimatedHeight:5}]){
        const ctx=site(patch);
        addIzvorInstitute(ctx,veterinaryRoofData(ctx.data,ctx.skipBuildings));
        assert.equal(ctx.mesh,undefined);
        assert.equal(ctx.aprons.length,0);
    }
    const ctx=site();
    ctx.skipBuildings.add(id);
    addIzvorInstitute(ctx,veterinaryRoofData(ctx.data,ctx.skipBuildings));
    assert.equal(ctx.mesh,undefined);
});
