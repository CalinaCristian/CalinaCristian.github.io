import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PerspectiveCamera, Raycaster, Vector3 } from '../vendor/three.module.min.js';
import { countTris, disposeTree, inPoly, polyArea } from '../src/spots/kit.js';
import { prepareBloc110 } from '../src/spots/scenes/bloc-110.js';

const outlines=['w244021404','w53238150'];
const parts=['w1473714483','w1473714484','w1473714485','w1473714486','w1473714487'];
function site(id) {
    const { buildings,ways }=JSON.parse(readFileSync(new URL('../data/spots/'+id+'.json',import.meta.url)));
    const volumes=[], paving=[];
    return {data:{id,ways,buildings:buildings.filter(b=>[...parts,...outlines].includes(b.id))},
        ground:{heightAt:(x,z)=>.4+.002*x+.004*z},skipBuildings:new Set(),exclude:[],volumes,paving,
        add(g){this.mesh=g;},onUpdate(fn){this.update=fn;},poly(poly,o){volumes.push({poly,...o});},
        painter:{poly(p){paving.push(p);}}};
}
for(const id of ['buc-old-town','buc-parliament']){
    test(id+' uses the five tagged heights across the two outlines of Block 110',()=>{
        const ctx=site(id), input=structuredClone(ctx.data.buildings);
        const finish=prepareBloc110(ctx);
        assert.deepEqual(ctx.skipBuildings,new Set([...parts,...outlines]));
        assert.equal(ctx.exclude.length,2);
        assert.equal(ctx.volumes.length,0);
        finish();
        assert.deepEqual(ctx.data.buildings,input);
        assert.deepEqual(ctx.volumes.map(v=>v.source),parts);
        const area=r=>Math.abs(polyArea(r));
        const covered=ctx.volumes.reduce((a,v)=>a+area(v.poly),0);
        // The western outline has one straight boundary and the eastern
        // one has a kink on it. Compare against their outside perimeter.
        const [west,east]=ctx.exclude;
        const perimeter=west.slice(1).concat(east.slice(1,-1));
        assert.ok(Math.abs(covered-area(perimeter))<1e-7);
        const {datum}=ctx.mesh.userData, ray=new Raycaster(new Vector3(),new Vector3(0,-1,0));
        ctx.mesh.updateMatrixWorld();
        const sample=[[-496,180],[-477,177],[-500,173],[-517,175],[-469,180]];
        const camera=new PerspectiveCamera(), geometry=ctx.mesh.children[0].geometry;
        const move=d=>{
            camera.position.copy(geometry.boundingSphere.center);
            camera.position.x+=d;
            ctx.update(.016,{camera});
        };
        move(500);
        const shell=geometry.drawRange.count;
        assert.ok(shell>0 && shell<600 && shell%3===0);
        move(400);
        assert.equal(geometry.drawRange.count,shell);
        for(const [i,v] of ctx.volumes.entries()){
            const b=input.find(b=>b.id===v.source);
            assert.deepEqual(v.poly,b.poly);
            assert.equal(v.y1,datum+b.h);
            assert.ok(v.sources.includes(b.id));
            const x=sample[i][0]+(id==='buc-old-town'?0:716.62);
            const z=sample[i][1]-(id==='buc-old-town'?0:438.96);
            assert.deepEqual(ctx.volumes.filter(c=>inPoly(x,z,c.poly)),[v]);
            ray.ray.origin.set(x,50,z);
            const [hit]=ray.intersectObject(ctx.mesh);
            assert.ok(hit && Math.abs(hit.point.y-v.y1)<.0001,b.id);
        }
        move(370);
        assert.equal(geometry.drawRange.count,Infinity);
        move(400);
        assert.equal(geometry.drawRange.count,Infinity);
        assert.equal(ctx.mesh.children.length,1);
        assert.ok(countTris(ctx.mesh)<16000);
        assert.ok(ctx.mesh.children[0].geometry.attributes.position.array.every(Number.isFinite));
        assert.equal(ctx.paving.length,4);
        assert.ok(ctx.paving.every(p=>area(p)>1 && p.flat().every(Number.isFinite)));
        disposeTree(ctx.mesh);
    });
}
test('remapped or already replaced pieces fall back as a unit without consuming other members',()=>{
    const sample=site('buc-old-town');
    for(const change of [b=>{b.h=19;},b=>{b.minH=2;},b=>{b.roof='hipped';},b=>{b.poly[1][0]+=.06;},
        b=>{b.poly[3][0]-=1;},b=>{b.lv=4;},b=>{b.holes=[b.poly];}]){
        const data=structuredClone(sample.data);
        change(data.buildings.find(b=>b.id===parts[0]));
        assert.equal(prepareBloc110({...sample,data}),undefined);
        assert.equal(sample.skipBuildings.size,0);
        assert.equal(sample.exclude.length,0);
    }
    sample.skipBuildings.add(parts[2]);
    assert.equal(prepareBloc110(sample),undefined);
    assert.equal(sample.skipBuildings.size,1);
});
