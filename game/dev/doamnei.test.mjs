import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Vector3 } from '../vendor/three.module.min.js';
import { prepareDoamnei } from '../src/spots/scenes/doamnei.js';
import { spotHeightData } from '../src/spots/wall-review.js';
import { countTris, disposeTree, inPoly, polyArea } from '../src/spots/kit.js';

const ids=['w1473336239','w1473336237','w658271486','w658271490','w658271485','w658271492','w1444480727','w1472869050'];
const {buildings,ways}=JSON.parse(readFileSync(new URL('../data/spots/buc-old-town.json',import.meta.url)));
function site(){
    const data=spotHeightData({id:'buc-old-town',buildings:structuredClone(ids.map(id=>buildings.find(b=>b.id===id))),ways});
    return {data,ground:{heightAt:(x,z)=>.004*x-.001*z},skipBuildings:new Set(),exclude:[],extras:{},walls:[],
        poly(p,o){this.walls.push({p,...o});},add(g){this.mesh=g;},painter:{poly(){}}};
}
test('Doamnei retains eight plans, roof pitches and separate public display windows',()=>{
    const ctx=site(),initial=structuredClone(ctx.data.buildings);
    const finish=prepareDoamnei(ctx);
    assert.deepEqual(ctx.skipBuildings,new Set(ids));
    assert.deepEqual(ctx.exclude,initial.map(b=>b.poly));
    finish();
    assert.deepEqual(ctx.data.buildings,initial);
    assert.equal(ctx.mesh.children.length,4);
    assert.ok(countTris(ctx.mesh)<27000);
    assert.equal(ctx.extras.shopBays.length,8);
    const {elevations}=ctx.mesh.userData;
    const area=p=>Math.abs(polyArea(p));
    ctx.mesh.updateMatrixWorld();
    for(const [i,b] of initial.entries()){
        const {id,height,eave,datum}=elevations[i];
        assert.equal(b.id,id);
        assert.ok(height>eave&&height<=9.4);
        const volumes=ctx.walls.filter(w=>w.source===id);
        const top=volumes.at(-1);
        assert.deepEqual(top.p,b.poly);
        assert.ok(Math.abs(top.y1-datum-height)<1e-6);
        if(i)assert.equal(volumes.length,1);
        else {
            assert.equal(volumes.length,3);
            const opening=area(b.poly)-area(volumes[0].p)-area(volumes[1].p);
            assert.ok(Math.abs(opening-60.237)<.001);
        }
        const [x,z]=b.poly.reduce(([x,z],[u,v])=>[x+u/b.poly.length,z+v/b.poly.length],[0,0]);
        assert.ok(inPoly(x,z,b.poly),id);
        const ray=new Raycaster(new Vector3(x,50,z),new Vector3(0,-1,0));
        const roof=ray.intersectObject(ctx.mesh)[0];
        assert.equal(roof?.object.name,'doamnei:roofs',id);
        assert.ok(roof.point.y>=datum+eave-.001 && roof.point.y<=datum+height+.001,id);
    }
    disposeTree(ctx.mesh);
});
test('The Göbl carriageway clears both the collision bodies and rendered walls at walking height',()=>{
    const ctx=site();
    prepareDoamnei(ctx)();
    const [east,west,upper]=ctx.walls;
    const [front,back]=[[east.p[1],west.p[0]],[east.p[2],west.p[1]]].map(([a,b])=>a.map((v,i)=>(v+b[i])*.5));
    ctx.mesh.updateMatrixWorld();
    const y=ctx.mesh.userData.elevations[0].datum+1.72;
    assert.ok(upper.y0-y>1);
    for(let n=1;n<20;n++){
        const [x,z]=front.map((v,i)=>v+(back[i]-v)*n/20);
        assert.ok(inPoly(x,z,upper.p));
        for(const w of ctx.walls)assert.ok(w.y0>y || !inPoly(x,z,w.p));
    }
    const dir=new Vector3(back[0]-front[0],0,back[1]-front[1]);
    const dist=dir.length();
    const ray=new Raycaster(new Vector3(front[0],y,front[1]).addScaledVector(dir.normalize(),-1),dir,0,dist+2);
    assert.equal(ray.intersectObject(ctx.mesh).length,0);
    disposeTree(ctx.mesh);
});
test('Edited plans and new height, occupancy or roof information defer to the source builder',()=>{
    for(const [i,b] of site().data.buildings.entries())for(const override of [{lv:2},{h:8},{minLv:0},{part:true},
        {poly:b.poly.slice().reverse()},{shop:'hardware'},{roofTags:{'roof:shape':'flat'}},{estimatedHeight:9}]){
        const ctx=site();
        Object.assign(ctx.data.buildings[i],override);
        assert.equal(prepareDoamnei(ctx),undefined);
        assert.equal(ctx.skipBuildings.size,0);
    }
});
