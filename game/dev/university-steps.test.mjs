import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Vector3 } from '../vendor/three.module.min.js';
import { countTris, disposeTree, inPoly } from '../src/spots/kit.js';
import { prepareUniversitySteps } from '../src/spots/scenes/university-steps.js';

const scene = JSON.parse(readFileSync(new URL('../data/spots/buc-old-town.json',import.meta.url)));
const id = 'w952798546';
function site() {
    const data = structuredClone({ id:scene.id, buildings:scene.buildings.filter(b=>b.id===id),
        ways:scene.ways.filter(w=>/^w9527985/.test(w.id)) });
    const ground = { heightAt:(x,z)=>.003*x+.004*z, walkTop(x,z){ return this.heightAt(x,z)+.08; } };
    const apron=[];
    return {data,ground,skipBuildings:new Set(),exclude:[],walls:[],apron,painter:{poly(p){apron.push(p);}},
        add(g){this.mesh=g;},poly(p,o){this.walls.push({p,...o});}};
}

test('Toma Caragiu keeps the entrance and both mapped paths open between three low walls',()=>{
    const ctx=site(), before=structuredClone(ctx.data);
    const finish=prepareUniversitySteps(ctx);
    assert.deepEqual(ctx.skipBuildings,new Set([id]));
    assert.deepEqual(ctx.exclude,[before.buildings[0].poly]);
    assert.equal(ctx.walls.length,0);
    assert.equal(prepareUniversitySteps(ctx),undefined);
    finish();
    assert.deepEqual(ctx.data,before);
    assert.equal(ctx.walls.length,3);
    assert.equal(ctx.mesh.children.length,1);
    assert.equal(ctx.apron.length,1);
    for (const p of ctx.data.ways.find(w=>w.id==='w952798548').pts)
        assert.ok(inPoly(p[0],p[1],ctx.apron[0]));
    assert.ok(countTris(ctx.mesh)<500);
    assert.ok(ctx.mesh.children[0].geometry.attributes.position.array.every(Number.isFinite));
    const {datum}=ctx.mesh.userData;
    const ray = new Raycaster(new Vector3(),new Vector3(0,-1,0));
    ctx.mesh.updateMatrixWorld();
    function hit(x,z){
        ray.ray.origin.set(x,50,z);
        return ray.intersectObject(ctx.mesh)[0]?.point.y;
    }
    for (const w of ctx.walls) {
        assert.equal(w.source,id);
        assert.equal(w.y1,datum+1.1);
        const x=w.p.reduce((n,v)=>n+v[0]/4,0), z=w.p.reduce((n,v)=>n+v[1]/4,0);
        assert.ok(w.y0<ctx.ground.heightAt(x,z));
        assert.ok(Math.abs(hit(x,z)-w.y1)<1e-4);
    }
    for (const w of ctx.data.ways.filter(w=>['w952798547','w952798548','w952798552','w952798553'].includes(w.id))) {
        for (let j=1;j<w.pts.length;j++) for(let t=0;t<=20;t++) {
            const [x,z]=w.pts[j].map((n,i)=>n+(w.pts[j-1][i]-n)*t/20);
            assert.ok(!ctx.walls.some(o=>inPoly(x,z,o.p)),w.id);
            const y=hit(x,z);
            if(y!=null)assert.ok(Math.abs(y-ctx.ground.walkTop(x,z))<.04,w.id);
        }
    }
    const y=hit(137.35,-362.35);
    assert.ok(Math.abs(y-ctx.ground.walkTop(137.35,-362.35)-.026)<1e-4);
    disposeTree(ctx.mesh);
});

test('remaps and new height tags leave the general renderer in charge',()=>{
    for (const change of [
        d=>{d.id='buc-parliament';},d=>{d.buildings=[];},d=>{d.buildings[0].h=3;},
        d=>{d.buildings[0].poly[1][0]+=.1;},d=>{d.buildings[0].hasParts=true;},
        d=>{d.ways=[];},d=>{d.ways.find(w=>w.k==='steps').pts.reverse();},
        d=>{d.ways.find(w=>w.id==='w952798548').pts.pop();}
    ]) {
        const ctx=site();
        change(ctx.data);
        assert.equal(prepareUniversitySteps(ctx),undefined);
        assert.equal(ctx.skipBuildings.size+ctx.exclude.length+ctx.walls.length,0);
    }
});
