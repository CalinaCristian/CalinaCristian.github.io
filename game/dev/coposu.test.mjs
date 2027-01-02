import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MeshStandardMaterial } from '../vendor/three.module.min.js';
import { prepareCoposu } from '../src/spots/scenes/coposu.js';
import { spotHeightData } from '../src/spots/wall-review.js';

const source=JSON.parse(readFileSync(new URL('../data/spots/buc-old-town.json',import.meta.url)));
const ids=Array.from({length:7},(_,i)=>'w'+(658582909+i));
const data={id:source.id,buildings:spotHeightData(source).buildings.filter(b=>ids.includes(b.id))};
const volumes=source.buildingGeometry.volumes.filter(v=>ids.includes(v.source));
const parent=ids[0], datum=volumes.find(v=>v.source===parent).datum;

function visit(){
    const material=new MeshStandardMaterial();
    return {
        data:structuredClone(data),skipBuildings:new Set(),
        extras:{buildings:{geometryCache:{volumes:structuredClone(volumes)}}},
        scene:{getObjectByName:name=>name==='elisabeta-south:finish'?{material}:null},
        add(g){this.group=g;},onUpdate(fn){this.tick=fn;}
    };
}

test('Coposu upper relief leaves Old Town shops, roof and source volumes intact',()=>{
    const ctx=visit(), plan=prepareCoposu(ctx);
    assert.equal(plan.id,parent);
    const g=plan.finish();
    assert.equal(ctx.group,g);
    assert.ok(g.userData.noFloor);
    assert.deepEqual(g.userData.ids,[parent]);
    assert.deepEqual(ctx.data,data);
    assert.deepEqual(ctx.extras.buildings.geometryCache.volumes,volumes);
    assert.equal(ctx.skipBuildings.size,0);
    assert.equal(g.children.length,2);
    assert.equal(g.getObjectByName('coposu:finish').material,ctx.scene.getObjectByName('elisabeta-south:finish').material);
    const tris=new Set();
    for(const m of g.children) {
        const {index,attributes:{position:p}}=m.geometry;
        const points=[];
        for(let j=0;j<p.count;j++) {
            const v=[p.getX(j),p.getY(j),p.getZ(j)];
            assert.ok(v.every(Number.isFinite));
            assert.ok(v[1]>=datum+4.3-.00001 && v[1]<=datum+28+.00001);
            points.push(v.map(x=>Math.round(x*1000)).join(','));
        }
        for(let i=0;i<index.count;i+=3) {
            const key=[0,1,2].map(j=>points[index.getX(i+j)]).sort().join('|');
            assert.ok(!tris.has(key),'duplicate triangle '+key);
            tris.add(key);
        }
    }
    assert.ok(tris.size<9500);
    const look=(x,z)=>ctx.tick(0,{camera:{getWorldPosition:v=>v.set(x,0,z)}});
    look(0,0);
    assert.equal(g.visible,false);
    look(535,148);
    assert.equal(g.visible,true);
});

test('both end parapets and the middle balcony bands follow the parent OSM arc through each join',()=>{
    const p=prepareCoposu(visit()).finish().getObjectByName('coposu:paint').geometry.attributes.position;
    const poly=data.buildings.find(b=>b.id===parent).poly;
    function check(a,b,y,d) {
        const points=[];
        for(let j=0;j<p.count;j++) if(Math.abs(p.getY(j)-datum-y)<.00001)
            points.push([p.getX(j),p.getZ(j)]);
        function offset(i,u,v) {
            const [x,z]=poly[i], dx=poly[i+1][0]-x, dz=poly[i+1][1]-z, len=Math.hypot(dx,dz);
            return ((u-x)*dz-(v-z)*dx)/len;
        }
        const corners=[];
        for(let i=a;i<=b+1;i++) {
            const left=i===34 ? .213 : d;
            const corner=points.find(([u,v])=>Math.abs(offset(i-1,u,v)-left)<.00005 &&
                Math.abs(offset(i,u,v)-d)<.00005);
            assert.ok(corner,'vertex '+i+' at '+y+' m');
            const prev=corners.at(-1);
            if(prev) {
                const dx=poly[i][0]-poly[i-1][0], dz=poly[i][1]-poly[i-1][1];
                assert.ok((corner[0]-prev[0])*dx+(corner[1]-prev[1])*dz>0,'fold at '+i);
            }
            corners.push(corner);
        }
    }
    check(7,18,28,.554);
    check(34,43,28,.554);
    check(34,43,4.3+2.8*6,.715);
    for(let i=3;i<8;i++) check(24,27,4.3+2.8*i,.584);
    check(23,28,27.74,.7);
});

test('a revised outline, measured part, or unreviewed block opts out before styling',()=>{
    for(const change of [
        c=>c.data.id='buc-other',
        c=>c.skipBuildings.add(ids[2]),
        c=>c.data.buildings.pop(),
        (c,b)=>delete b.estimatedHeight,
        (c,b)=>b.h=27,
        (c,b)=>b.poly[33][0]+=.1,
        (c,b)=>b.roof='gabled',
        (c,b)=>b.c='#000000',
        (c,b,p)=>p.lv=1,
        (c,b,p)=>p.mat='brick',
        (c,b,p)=>p.poly[1][1]-=.1
    ]) {
        const c=visit(), byId=id=>c.data.buildings.find(b=>b.id===id);
        change(c,byId(parent),byId(ids[3]));
        assert.equal(prepareCoposu(c),undefined);
    }
});

test('changed roof, part exposure or shop wall plan retains only the normal backdrop',()=>{
    for(const change of [
        c=>delete c.extras.buildings.geometryCache,
        (c,v)=>v.pop(),
        (c,v,m)=>m.roofTop+=1,
        (c,v,m)=>m.surface.walls[24]=[],
        (c,v,m,p)=>p.surface.walls[0]=[[0,1,0,8]],
        (c,v,m,p)=>p.visibleRoof.faces.push([0,1,2])
    ]) {
        const c=visit(), plan=prepareCoposu(c), v=c.extras.buildings.geometryCache.volumes;
        change(c,v,v.find(i=>i.source===parent),v.find(i=>i.source===ids[4]));
        assert.equal(plan.finish(),undefined);
        assert.equal(c.group,undefined);
    }
});
