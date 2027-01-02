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
    w537327579:6.18,
    w537327577:8.05,
    w537327573:6.92, w525462874:3.57,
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
        if(source==='w525462864' || source==='w537327579') {
            // Check the short ends below the Cut barn ridge and the
            // clipped gable of the house beside it.
            const barn=source==='w525462864';
            const a=poly[barn?1:3], b=poly[barn?2:0], dx=b[0]-a[0], dz=b[1]-a[1];
            const out=new Vector3(dz,0,-dx).normalize().multiplyScalar(barn?1:-1);
            for(const u of [.2,.32,.5,.63,.78]) {
                const y=barn?2.97+Math.min(u,1-u)*7.5:3.12+Math.min(u,1-u)*4.36;
                const point=new Vector3(a[0]+dx*u,1.75+y,a[1]+dz*u);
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

test('Cut has two facing stable doors and a shuttered gable on the gate side of the house',()=>{
    const buildings=scene.buildings.filter(b=>['w525462864','w537327579'].includes(b.id));
    const {groups,solids}=prepare(buildings);
    assert.equal(groups.length,1);
    const timber=(id,edge,t)=>{
        const p=solids.find(s=>s.source===id).poly;
        const [x,z]=p[edge], [xx,zz]=p[(edge+1)%4], dx=xx-x, dz=zz-z;
        const out=new Vector3(dz,0,-dx).normalize().multiplyScalar(id==='w525462864'?1:-1);
        const ray=new Raycaster(new Vector3(x+dx*t,3.15,z+dz*t).addScaledVector(out,1),
            out.clone().negate(),0,1.1);
        return ray.intersectObject(groups[0]).some(hit=>hit.object.material.name==='spot-wood');
    };
    const barn=solids.find(s=>s.source==='w525462864').poly;
    for(let edge=0;edge<4;edge++) {
        const [x,z]=barn[edge], [xx,zz]=barn[(edge+1)%4];
        assert.equal(timber('w525462864',edge,.521),Math.hypot(xx-x,zz-z)>12);
    }
    assert.ok(timber('w537327579',3,.357));
    assert.ok(!timber('w537327579',1,.357));
    groups.forEach(disposeTree);
});

test('the Huțulă porch faces the press and its open gable faces the path',()=>{
    for(const id of ['w537327573','w525462874']) {
        const b=scene.buildings.find(b=>b.id===id);
        const {groups}=prepare([b]);
        assert.equal(groups.length,1);
        assert.equal(prepare([{...b,poly:b.poly.slice(2).concat(b.poly.slice(0,2))}]).solids.length,0);
        const at=(edge,u,h)=>{
            const p=b.poly[edge], q=b.poly[(edge+1)%4];
            const out=new Vector3(p[1]-q[1],0,q[0]-p[0]).normalize();
            const origin=new Vector3(p[0]+(q[0]-p[0])*u,1.75+h,p[1]+(q[1]-p[1])*u);
            const ray=new Raycaster(origin.addScaledVector(out,1),out.clone().negate());
            return ray.intersectObject(groups[0])[0];
        };
        if(id==='w537327573') {
            // Timber below the diamond cutouts on both panels.
            assert.equal(at(2,.505,.425).object.material.name,'spot-wood');
            assert.equal(at(2,.829,.425).object.material.name,'spot-wood');
            assert.ok(at(1,.173,1.33).distance<.9);
        } else {
            assert.ok(at(1,.05,1.3).distance<=1.001);
            for(const u of [.536,.636]) {
                const post=at(1,u,1.3);
                assert.ok(post.distance>3 && post.distance<6);
            }
            assert.ok(at(1,.586,1.3).distance>6);
            assert.ok(at(1,.5,2.85).distance<1);
            assert.ok(at(3,.5,1.3).distance<=1.001);
        }
        groups.forEach(disposeTree);
    }
});

test('Hanul Galben keeps the three dormers facing the northwest approach',()=>{
    const inn=scene.buildings.find(b=>b.id==='w537327577');
    const {groups}=prepare([inn]);
    assert.equal(groups.length,1);
    const [b,c,d,a]=inn.poly;
    const sample=(u,v)=>{
        const point=a.map((_,i)=>(a[i]*(1-u)+b[i]*u)*(1-v)+(d[i]*(1-u)+c[i]*u)*v);
        const cast=new Raycaster(new Vector3(point[0],18,point[1]),new Vector3(0,-1,0));
        return cast.intersectObject(groups[0])[0].point.y-1.75;
    };
    // Compare each projection to the metal slope between the dormers.
    const slope=sample(.33,.20);
    for (const u of [.176,.824]) assert.ok(sample(u,.20)>slope+.6);
    assert.ok(sample(.496,.20)>slope+2.6);
    assert.ok(Math.abs(sample(.496,.8)-sample(.33,.8))<.07);
    for(const [p,q] of [[a,b],[c,d]]) {
        const out=new Vector3(p[1]-q[1],0,q[0]-p[0]).normalize();
        const start=new Vector3(.65*p[0]+.35*q[0],1.75+3.46,.65*p[1]+.35*q[1]);
        const ray=new Raycaster(start.addScaledVector(out,.32),out.clone().negate(),0,.34);
        assert.ok(ray.intersectObject(groups[0]).length,'closed wall above the veranda or rear');
    }
    assert.equal(prepare([{...inn,poly:inn.poly.slice(1).concat([inn.poly[0]])}]).solids.length,0);
    groups.forEach(disposeTree);
});
