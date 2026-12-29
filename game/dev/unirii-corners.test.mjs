import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MeshStandardMaterial, PerspectiveCamera, Raycaster, Vector3 } from '../vendor/three.module.min.js';
import { Painter } from '../src/spots/ground.js';
import { spotHeightData } from '../src/spots/wall-review.js';
import { cornerTerrain, prepareUniriiCorners } from '../src/spots/scenes/unirii-corners.js';

const raw=JSON.parse(readFileSync(new URL('../data/spots/buc-old-town.json',import.meta.url)));
const splai='w657593275', avenue='w1456412455';
function context(data=spotHeightData(raw)) {
    const finish=new MeshStandardMaterial();
    return {data, skipBuildings:new Set(), ground:{heightAt:()=>1}, painter:new Painter(), extras:{},
        scene:{getObjectByName:name=>name==='elisabeta-south:finish'?{material:finish}:null},
        add(group){ this.group=group; }, onUpdate(fn){this.update=fn;} };
}

test('Old Town ground covers the entrance and has whole outer cells on all four sides',()=>{
    const crop={x0:-184,x1:344,z0:-160,z1:152};
    const {inner,outerStep,outerPad}=cornerTerrain(crop);
    assert.equal(outerPad%outerStep,0);
    assert.equal((inner.x1-inner.x0)%outerStep,0);
    assert.equal((inner.z1-inner.z0)%outerStep,0);
    // A former hole seen by the camera from (-187,158) when looking at the entrance.
    assert.ok(inner.x0 < -182.381 && inner.z1 > 154.4);
    for(const b of raw.buildings.filter(b=>[splai,avenue].includes(b.id)))
        for(const [x,z] of b.poly)assert.ok(x>inner.x0 && x<inner.x1 && z>inner.z0 && z<inner.z1);
    assert.deepEqual(cornerTerrain(inner).inner,inner);
});

test('the two roof galleries have open spans and share three batches with the street fronts',()=>{
    const ctx=context(), plan=prepareUniriiCorners(ctx);
    const before=structuredClone(ctx.data.buildings.filter(b=>plan.ids.includes(b.id)));
    const signs=[{source:'n6508725285',text:'Mad Goat'}];
    plan.finish(signs);
    assert.deepEqual(plan.ids,[splai,avenue]);
    assert.equal(ctx.skipBuildings.size,0);
    assert.deepEqual(ctx.data.buildings.filter(b=>plan.ids.includes(b.id)),before);
    assert.equal(ctx.group.children.length,3);
    let triangles=0;
    for(const mesh of ctx.group.children){
        triangles+=mesh.geometry.index.count/3;
        for(const attr of Object.values(mesh.geometry.attributes))assert.ok(attr.array.every(Number.isFinite));
    }
    assert.ok(triangles<=22000,String(triangles));
    const hits=(x,y,z,dx,dz,far)=>new Raycaster(new Vector3(x,y,z),new Vector3(dx,0,dz),0,far).intersectObject(ctx.group).length;
    assert.ok(hits(-169.2,25,159.2,0,1,6)>0);
    assert.equal(hits(-169.2,25,159.2,Math.sin(Math.PI/16),Math.cos(Math.PI/16),6),0);
    // Probe each of the seven square-facing openings and all eight supporting columns.
    const L=Math.hypot(12,8);
    for(let i=0;i<=14;i++){
        const x=-202+12*i/14, z=132.2+8*i/14;
        assert.equal(hits(x,25.5,z,8/L,-12/L,4)>0,i%2===0,'gallery position '+i);
    }
    const ids=['n2451030617','n6508725285','n7613023115','n7613023118','n7622689042'];
    assert.deepEqual(signs.map(s=>s.source).sort(),ids);
    assert.deepEqual(ctx.extras.fittedShopIds,new Set(ids));
    assert.ok(ctx.extras.shopBays.every(p=>p.framed && p.width>0 && p.height>0));
    for(const sign of signs){
        assert.equal(sign.text,raw.pois.find(p=>p.id===sign.source).name);
        assert.ok(ctx.extras.shopBays.some(p=>Math.hypot(p.x-sign.x,p.z-sign.z)<1.8));
    }
    const camera=new PerspectiveCamera();
    for(const [x,z,expected] of [[450,-200,false],[-202,168,true]]){
        camera.position.set(x,2,z);
        ctx.update(0,{camera});
        assert.equal(ctx.group.visible,expected);
    }
});

test('a remapped outline, measured part or new OSM profile disables the affected detailing',()=>{
    assert.equal(prepareUniriiCorners(context(raw)),undefined);
    for(const [id,change,remaining] of [
        ['w657593282',{h:26},avenue],[splai,{lv:7},avenue],[avenue,{roofTags:{'roof:height':2}},splai],
        [avenue,{poly:raw.buildings.find(b=>b.id===avenue).poly.toReversed()},splai]
    ]){
        const data=spotHeightData({...raw,buildings:raw.buildings.map(b=>b.id===id?{...b,...change}:b)});
        assert.deepEqual(prepareUniriiCorners(context(data)).ids,[remaining],id);
    }
});
