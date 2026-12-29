import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Vector3 } from '../vendor/three.module.min.js';
import { prepareVillage } from '../src/spots/scenes/arcul-village.js';
import { spotHeightData } from '../src/spots/wall-review.js';
import { disposeTree } from '../src/spots/kit.js';

const scene = JSON.parse(readFileSync(new URL('../data/spots/arcul-de-triumf.json', import.meta.url)));
const roofs = {
    w1480204939:7.43,
    w537327575:9.34, w537327580:7.22, w277782527:4.96, w525462864:6.81,
    w277782394:5.84, w277782425:4.61, w277782431:6.48, w277782447:6.65,
    w277782449:7.85, w277782472:7.35, w277782479:3.23, w277782487:7.92,
    w277782507:3.58, w277782528:6.83, w277782564:7.2, w277782579:5.10, w277782588:6.45,
};
function prepare(buildings=scene.buildings, skipBuildings=new Set()) {
    const data=spotHeightData({id:scene.id,buildings});
    const groups=[], solids=[];
    const ctx={data,skipBuildings,exclude:[],groups,solids,
        poly(poly,opt){ solids.push({poly,...opt}); },
        add(g){ g.updateMatrixWorld(); groups.push(g); }};
    const build=prepareVillage(ctx);
    ctx.ground={heightAt:()=>1.75};
    build();
    return ctx;
}

test('Village Museum roofs close each saved footprint and face the sky across both hips',()=>{
    const {groups,skipBuildings,solids,exclude,data}=prepare();
    assert.deepEqual(skipBuildings,new Set(Object.keys(roofs)));
    assert.equal(solids.length,skipBuildings.size);
    assert.deepEqual(exclude,solids.map(s=>s.poly));
    assert.equal(groups.length,2);
    for(const g of groups) {
        assert.ok(g.children.length<=4);
        for(const m of g.children) {
            for(const attr of Object.values(m.geometry.attributes)) assert.ok(attr.array.every(Number.isFinite));
        }
    }
    for(const {source,poly,y1} of solids) {
        assert.deepEqual(poly,data.buildings.find(b=>b.id===source).poly);
        assert.equal(y1,roofs[source]+1.75);
        const g=groups.find(group=>group.userData.sourceIds.includes(source));
        const hull=poly.length===8?[poly[0],poly[1],poly[2],poly[7]]:poly;
        const centre=hull.reduce((v,[x,z])=>[v[0]+x/4,v[1]+z/4],[0,0]);
        // Include both triangular and trapezoidal faces. Avoid the exact
        // centre line where a float32 vertex can fall either side of a ray.
        for(let i=0;i<4;i++) for(const k of [.05,.57,.93]) {
            const a=hull[i], b=hull[(i+1)%4];
            const [x,z]=centre.map((v,j)=>v+k*(a[j]*.363+b[j]*.637-v));
            const cast=new Raycaster(new Vector3(x,18,z),new Vector3(0,-1,0));
            const hit=cast.intersectObject(g)[0];
            assert.equal(hit?.object.material.name,'roofs',source);
            assert.ok(hit.face.normal.y>0 && hit.point.y<y1+.01 && hit.point.y>1.75+1.8,source);
            if (k<.1) assert.ok(y1-hit.point.y<.42,source);
        }
        if(poly.length===8) {
            const cast=new Raycaster(new Vector3(-25.46,18,-324.4),new Vector3(0,-1,0));
            assert.equal(cast.intersectObject(g)[0].object.material.name,'roofs','school portico');
        }
        if(source==='w525462864') {
            // The triangular gable used to show the sky between the rafters.
            const [a,b]=poly, dx=b[0]-a[0], dz=b[1]-a[1];
            const out=new Vector3(dz,0,-dx).normalize();
            for(const u of [.2,.32,.5,.63,.78]) {
                const point=new Vector3(a[0]+dx*u,1.75+2.97+Math.min(u,1-u)*7.5,a[1]+dz*u);
                const ray=new Raycaster(point.addScaledVector(out,2),out.clone().negate(),0,2.3);
                assert.ok(ray.intersectObject(g).length,'gable infill');
            }
        }
    }
    groups.forEach(disposeTree);
});

test('new OSM geometry, survey tags, active parts or another scene builder take precedence',()=>{
    const sites=scene.buildings.filter(b=>roofs[b.id]);
    for(const patch of [{h:6},{lv:1},{holes:[[]]},{part:true},{hasParts:true},{minH:2},{minLv:1},
        {roofH:2},{roof:'hipped'},{roofTags:{}},{rc:'#887755'},{c:'#abcabc'},{mat:'brick'}]) {
        assert.equal(prepare(sites.map(b=>({...b,...patch}))).solids.length,0);
    }
    assert.equal(prepare(sites.map(b=>({...b,poly:b.poly.slice().reverse()}))).solids.length,0);
    assert.equal(prepare(sites,new Set(Object.keys(roofs))).solids.length,0);
});
