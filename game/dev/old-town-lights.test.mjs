import test from 'node:test';
import assert from 'node:assert/strict';
import { Group, Matrix4, Vector3 } from '../vendor/three.module.min.js';
import { countTris, disposeTree } from '../src/spots/kit.js';
import { hangLights } from '../src/spots/scenes/old-town-lights.js';

test('Old Town keeps sockets on the real cable chords, even on long diagonal spans',()=>{
    const spans=[
        {A:{x:21,z:-17},B:{x:12,z:-3},y:4.87},
        {A:{x:212,z:236},B:{x:216,z:236},y:5.6},
    ];
    const scene=new Group(), ctx={extras:{},add:o=>scene.add(o),onUpdate(fn){this.update=fn;}};
    hangLights(ctx,[]);
    assert.equal(scene.children.length,0);
    hangLights(ctx,spans);
    const [cables,lamps]=scene.children;
    const [first,,last]=lamps.children;
    assert.equal(first.geometry,last.geometry);
    assert.equal(first.material,last.material);
    assert.equal(first.material.userData.nightGlow,3.2);
    let releases=0, total=0;
    for(const [k,{A,B,y}] of spans.entries()){
        const [bulbs,sockets]=lamps.children.slice(k*2,k*2+2);
        const dx=B.x-A.x, dz=B.z-A.z, len=Math.hypot(dx,dz);
        const n=Math.round(len/.55);
        total+=n-1;
        const wire=cables.children[k].children[0].geometry;
        assert.ok(wire.attributes.normal.array.every(Number.isFinite));
        for(const m of [bulbs,sockets]){
            assert.equal(m.count,n-1);
            m.addEventListener('dispose',()=>releases++);
            for(let i=1;i<n;i++){
                const mat=new Matrix4();
                m.getMatrixAt(i-1,mat);
                const p=new Vector3().setFromMatrixPosition(mat);
                const t=i/n, q=Math.floor(t*8);
                const top=j=>wire.attributes.position.getY(j*3)-.008;
                assert.ok(Math.abs(p.y-(top(q)+(top(q+1)-top(q))*(8*t-q)))<1e-5);
                assert.ok(Math.hypot(p.x-A.x-dx*t,p.z-A.z-dz*t)<2e-5);
                assert.ok(p.y<y && p.y>=y-.18-len*.035-1e-5);
                assert.ok(m.boundingSphere.containsPoint(p));
            }
        }
    }
    assert.equal(countTris(scene),72*spans.length+14*total);
    const camera=new Group();
    ctx.update(0,{camera});
    assert.deepEqual(lamps.children.map(m=>m.visible),[true,true,false,false]);
    assert.deepEqual(cables.children.map(m=>m.visible),[true,false]);
    first.material.emissiveIntensity=3.2;
    ctx.update(0,{camera});
    assert.deepEqual(lamps.children.map(m=>m.visible),[true,true,true,false]);
    assert.ok(cables.children.every(m=>m.visible));
    camera.position.set(215,1.7,236);
    ctx.update(0,{camera});
    assert.deepEqual(lamps.children.map(m=>m.visible),[true,false,true,true]);
    ctx.extras.sceneCleanups.forEach(fn=>fn());
    assert.equal(releases,4);
    disposeTree(scene);
});
