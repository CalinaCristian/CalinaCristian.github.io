import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Vector3 } from '../vendor/three.module.min.js';
import { loadSpot } from '../src/spots/index.js';
import { addCosr, cosrCourt } from '../src/spots/scenes/arcul-cosr.js';
import { arcActiveCarriageway } from '../src/spots/scenes/arcul-layout.js';
import { inPoly } from '../src/spots/kit.js';
import { localAssets } from './spot-test-assets.mjs';

const read=()=>JSON.parse(readFileSync(new URL('../data/spots/arcul-de-triumf.json',import.meta.url)));
const pier='w1480159853', glass='w1480159852', upper='w1480159856', curve='w1480159861';

test('COSR street wall replaces only the matching quads on cold and cached Arcul visits',async t=>{
    localAssets(t);
    for(const warm of [true,false]) {
        const data=read();
        if(!warm)delete data.buildingGeometry;
        const rings=new Map(data.buildings.map(b=>[b.id,structuredClone(b.poly)]));
        const visit=await loadSpot('arcul-de-triumf',null,{data});
        try {
            const {ctx}=visit,B=ctx.extras.buildings, group=visit.scene.getObjectByName('cosr');
            assert.equal(B.sourceGeometry.cacheHit,warm);
            assert.ok(group);
            assert.equal(group.children.length,3);
            assert.ok(group.children.reduce((n,m)=>n+m.geometry.index.count/3,0)<1600);
            for(const mesh of group.children)for(const attr of Object.values(mesh.geometry.attributes))
                assert.ok(attr.array.every(Number.isFinite));
            assert.ok(!ctx.extras.arcBusinessSigns.some(s=>s.id==='n2634652560'));
            const base=B.sourceMembers.find(m=>m.source===pier).top-4;
            for(const id of [pier,glass,upper,curve]){
                const member=B.sourceMembers.find(m=>m.source===id);
                assert.deepEqual(member.footprint,rings.get(id));
                const collider=B.colliders.find(c=>c.sources.includes(id));
                assert.deepEqual(collider.poly,rings.get(id));
                assert.equal(collider.y1,member.top);
            }
            const check=(id,i,y,name,frac=.37)=>{
                const [[x,z],[u,v]]=rings.get(id).slice(i,i+2);
                const dir=new Vector3(v-z,0,x-u).normalize();
                const origin=new Vector3(x+(u-x)*frac,y+base,z+(v-z)*frac).addScaledVector(dir,-.35);
                const ray=new Raycaster(origin,dir,0,.45);
                assert.equal(ray.intersectObject(B.group).length,0,'automatic façade still present');
                const hits=ray.intersectObject(group);
                assert.equal(hits.length,1,id+' at '+y);
                assert.equal(hits[0].object.name,'cosr:'+name);
                assert.ok(Math.abs(hits[0].distance-.35)<.0001);
            };
            check(pier,0,2,'paint');
            check(glass,0,2,'glass');
            check(pier,0,4.5,'panels');
            check(glass,0,10,'panels');
            check(curve,7,7,'panels');
            check(curve,7,12.8,'panels');
            const apron=ctx.extras.cosrCourt, onRoad=arcActiveCarriageway(data);
            const slab=B.sourceMembers.find(m=>m.source==='w1480159863');
            assert.deepEqual(apron.slice(0,13),slab.footprint.slice(1,14));
            assert.ok(ctx.painter.ops.some(o=>o.poly===apron && o.mask==='cobble'));
            assert.ok(inPoly(-149,-165,apron));
            assert.ok(!inPoly(-182,-161,apron),'the lawn in front of the west wing stays green');
            for(const [x,z] of apron.slice(0,13)) {
                assert.ok(Math.abs(slab.top-ctx.ground.heightAt(x,z)-.04)<.001);
                const lip=slab.top-ctx.ground.drawnHeightAt(x,z);
                assert.ok(lip>.01 && lip<.07,'terrain meets the portico without overlapping');
            }
            for(let x=-169;x<-128;x++)for(let z=-179;z<-150;z++)
                if(inPoly(x,z,apron))assert.ok(!onRoad(x,z,4),'court remains clear of the road and sidewalk');
            const ops=ctx.painter.ops.length, mods=ctx.ground.mods.length;
            assert.equal(cosrCourt(ctx,()=>true),undefined,'defer to a new road');
            assert.equal(ctx.painter.ops.length,ops);
            assert.equal(ctx.ground.mods.length,mods);
            assert.equal(addCosr(ctx),undefined,'do not apply twice');
        } finally {visit.dispose();}
    }
});

test('a revised COSR source keeps the automatic frontage, sign and complete wall batch',async t=>{
    localAssets(t);
    const data=read();
    data.buildings.find(b=>b.id===pier).c='#dddddd';
    const visit=await loadSpot('arcul-de-triumf',null,{data});
    try {
        const {ctx}=visit;
        assert.equal(visit.scene.getObjectByName('cosr'),undefined);
        assert.equal(ctx.extras.cosrCourt,undefined);
        assert.ok(ctx.extras.arcBusinessSigns.some(s=>s.id==='n2634652560'));
        const B=ctx.extras.buildings;
        assert.equal(B.tris,B.group.children.reduce((n,m)=>n+m.geometry.index.count/3,0));
    } finally {visit.dispose();}
});
