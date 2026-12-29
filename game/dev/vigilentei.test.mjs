import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Raycaster,Vector3} from '../vendor/three.module.min.js';
import {countTris,disposeTree,inPoly} from '../src/spots/kit.js';
import {prepareVigilentei} from '../src/spots/scenes/vigilentei.js';

const ids=['w172051235','w1270144063','w49480880'];
const scenes=['buc-old-town','buc-parliament'].map(id=>{
    const data=JSON.parse(readFileSync(new URL('../data/spots/'+id+'.json',import.meta.url)));
    return {id:data.id,buildings:ids.map(id=>data.buildings.find(b=>b.id===id))};
});
function setup(data){
    const shells=[],columns=[];
    return {
        data:structuredClone(data),skipBuildings:new Set(),exclude:[],shells,columns,
        ground:{heightAt:()=>.33}, add(mesh){this.mesh=mesh;},
        poly(ring,o){shells.push({ring,...o});},
        box(x,z,hw,hd,yaw,o){columns.push({x,z,hw,hd,yaw,...o});}
    };
}
for(const scene of scenes)test(scene.id+' retains the three Vigilenței footprints and an open ground floor',()=>{
    const ctx=setup(scene);
    const finish=prepareVigilentei(ctx);
    assert.deepEqual(ctx.skipBuildings,new Set(ids));
    assert.deepEqual(ctx.exclude,scene.buildings.map(b=>b.poly));
    finish();
    assert.deepEqual(ctx.data,scene);
    const [house,wing,villa]=scene.buildings;
    assert.deepEqual(ctx.shells.map(s=>s.source),[house.id,wing.id,wing.id,wing.id,villa.id]);
    const [base,lower,main,setback,last]=ctx.shells;
    assert.equal(base.y1,7.65+.33);
    assert.equal(lower.y1,main.y0);
    assert.equal(main.y1,setback.y0);
    assert.deepEqual([base.ring,main.ring,last.ring],ctx.exclude);
    assert.equal(ctx.columns.length,3);
    assert.ok(ctx.columns.every(c=>c.y1===main.y0&&c.source===wing.id));
    const a=wing.poly[3],b=wing.poly[2],dx=b[0]-a[0],dz=b[1]-a[1],span=Math.hypot(dx,dz);
    const x=a[0]+.25*dx+dz/span,z=a[1]+.25*dz-dx/span;
    assert.ok(inPoly(x,z,main.ring)&&!inPoly(x,z,lower.ring)&&!inPoly(x,z,setback.ring));
    const ray=new Raycaster(new Vector3(x,1,z),new Vector3(0,1,0));
    assert.ok(Math.abs(ray.intersectObject(ctx.mesh)[0].point.y-main.y0)<1e-4);
    assert.equal(ctx.mesh.children.length,1);
    assert.ok(countTris(ctx.mesh)<4100);
    disposeTree(ctx.mesh);
});

test('new source profiles or shifted footprints release all three buildings to the native builder',()=>{
    for(const patch of [{h:6},{lv:4},{minH:2},{part:true},{hasParts:true},{roof:'flat'},{roofH:2},
        {estimatedHeight:13},{holes:[[[1,1],[2,2],[1,2]]]},{poly:scenes[0].buildings[0].poly.toReversed()}]){
        const ctx=setup(scenes[0]);
        Object.assign(ctx.data.buildings[0],patch);
        assert.equal(prepareVigilentei(ctx),undefined);
        assert.equal(ctx.skipBuildings.size,0);
        assert.equal(ctx.exclude.length,0);
    }
});
