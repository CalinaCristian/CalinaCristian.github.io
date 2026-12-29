import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Vector3 } from '../vendor/three.module.min.js';
import { loadSpot } from '../src/spots/index.js';
import { prepareGiftShops } from '../src/spots/scenes/seattle-center-gifts.js';
import { localAssets } from './spot-test-assets.mjs';

const west='w231764922', east='w373712573';
const read=()=>JSON.parse(readFileSync(new URL('../data/spots/seattle-center.json',import.meta.url)));

test('Thomas Street shops are bound independently to the mapped tenant and ring', () => {
    const data=read();
    const sites=data.buildings.filter(b=>[west,east].includes(b.id));
    const check=(buildings,extras={})=>prepareGiftShops({...data,buildings,...extras}).openings;
    assert.equal(check(sites).length,14);
    assert.equal(check(sites,{id:'pike-place'}).length,0);
    for (const b of sites) {
        for (const item of [{shop:'book'}, {id:'w1'}, {name:''}, {minH:2}, {h:12}, {lv:1},
            {roof:'gabled'}, {hasParts:true}, {poly:b.poly.map(([x,z])=>[x+.1,z])}]) {
            assert.deepEqual(check([{...b,...item}]),[]);
        }
    }
    const rest=check(sites,{pois:[{x:-18,z:-61,shop:'bakery'}]});
    assert.equal(rest.length,5);
    assert.ok(rest.every(o=>o.source===east && o.relative && o.foundation));
});

test('Both gift shops have physical merchandise behind the source line and keep the native solids', async t=>{
    localAssets(t);
    const data=read(), {buildingGeometry}=data;
    const shapes=[west,east].map(id=>structuredClone(data.buildings.find(b=>b.id===id).poly));
    const visit=await loadSpot('space-needle',null,{data});
    try {
        const {ctx}=visit, B=ctx.extras.buildings;
        assert.equal(B.sourceGeometry.cacheHit,true);
        assert.equal(B.geometryCache,buildingGeometry);
        const shops=ctx.scene.getObjectByName('needle-gift-shops');
        assert.equal(shops.children.length,2);
        const count=shops.children.reduce((n,m)=>n+m.geometry.index.count/3,0);
        t.diagnostic(`${count} static triangles in two meshes`);
        assert.ok(count<8000);
        assert.ok(shops.getObjectByName('needle-gift-shops:print').material.userData.nightGlow>0);
        for(const [index,id] of [west,east].entries()) {
            const ring=shapes[index], vol=buildingGeometry.volumes.find(v=>v.source===id);
            const colliders=B.colliders.filter(c=>c.sources?.includes(id));
            assert.equal(colliders.length,1);
            assert.deepEqual(colliders[0].poly,ring);
            assert.equal(colliders[0].y1,vol.roofTop);
            assert.deepEqual(B.sourceMembers.find(m=>m.source===id).footprint,ring);
            const [x,z]=ring[index], [X,Z]=ring[index===0?8:2];
            function sample(u,v) {
                const along=new Vector3(X-x,0,Z-z).normalize();
                const normal=new Vector3(-along.z,0,along.x);
                const eye=new Vector3(x,vol.datum+v,z).addScaledVector(along,u).addScaledVector(normal,3);
                const ray=new Raycaster(eye,normal.negate(),0,6);
                const hit=ray.intersectObject(shops)[0];
                assert.ok(hit, `${id} open at ${u},${v}`);
                if(v<3) assert.equal(ray.intersectObject(B.group).length,0,'generic room must be removed');
                return {depth:hit.distance-3,key:hit.object.name.split(':')[1]};
            }
            for(let u=.15;u<Math.hypot(X-x,Z-z);u+=.42) {
                for(const v of [.21,1.4,2.84,3.44,4.89,7.35]) sample(u,v);
            }
            if (id===west) {
                assert.equal(sample(6,6.7).key,'print');
                assert.ok(sample(1.63,1.65).depth>1.6,'shirt behind the teal return');
                assert.ok(sample(6.51,.7).depth>1.7,'counter behind the entrance');
            } else {
                assert.equal(sample(6.1,5.7).key,'print');
                for (let j=0;j<6;j++) {
                    const u=.46+j*2.288;
                    assert.ok(sample(u,1.73).depth>.5,'open display bay');
                    assert.ok(sample(u,.52).depth<0,'painted spandrel');
                }
                assert.ok(sample(14.32,1.46).depth>2.3,'clear sightline through framed east door');
                const left=sample(14.32,.2).depth, right=sample(15.07,.2).depth;
                assert.ok(left>.2 && Math.abs(right-left-.75)<1e-5,'diagonal kick plates in the southeast reveal');
            }
        }
    } finally { visit.dispose(); }
});
