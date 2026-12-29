import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from '../vendor/three.module.min.js';
import { buildBuildings } from '../src/spots/osm.js';
import { finishContextFacades } from '../src/spots/facade-finish.js';
import { civicWallData, sourceFacadeFrame } from '../src/spots/source-facade.js';
import { indexShopTenants, streetTenant, visitShopBays } from '../src/spots/shop-pane.js';
import { alignShopSigns, openMixedShops } from '../src/spots/mixed-shops.js';
import { spotHeightData } from '../src/spots/wall-review.js';
import { GRILL, DESSERT_CASE, SHAWARMA, GROCERY } from '../src/shop-furniture.js';

const source = name => JSON.parse(readFileSync(new URL('../data/spots/'+name+'.json',import.meta.url)));
const near = (x,y) => assert.ok(Math.abs(x-y)<.001, x+' vs '+y);
const shop = { id:'remote', k:'commercial', h:10, poly:[[500,500],[520,500],[520,510],[500,510]] };
function scene(t, data, heightAt = () => 0, options = {}) {
    const previous = globalThis.document;
    t.after(() => { if (previous) globalThis.document = previous; else delete globalThis.document; });
    const paint = { beginPath(){},moveTo(){},lineTo(){},ellipse(){},closePath(){},fill(){},stroke(){},fillRect(){},
        createLinearGradient: () => ({addColorStop(){}}) };
    globalThis.document = { createElement: () => ({ getContext: () => paint }) };
    const ground = { heightAt };
    const B = buildBuildings(civicWallData(data),ground,options);
    B.urban = true;
    const ctx = { ground,data,scene:B.group,extras:{ buildings:B } };
    finishContextFacades(ctx.scene,data.buildings);
    const tenants=indexShopTenants(data);
    return {ctx,B,tenants};
}

test('shops replace exact ground cells and keep continuous walls, native winding, colours and colliders', t => {
    const d = source('fremont-troll'), host = d.buildings.find(b => b.id === 'w969320413');
    const {ctx,B,tenants} = scene(t,{...d,buildings:[host,shop]}, (x,z) => .017*x+.016*z);
    const before = JSON.stringify(B.colliders), wall=B.group.children.find(m => m.material.name==='facade-apartment');
    const maxV = Math.max(...wall.geometry.attributes.uv.array.filter((_,i)=>i%2===1));
    near(4*maxV,5);
    const openings=openMixedShops(ctx,tenants);
    assert.equal(openings.length,2);
    assert.equal(JSON.stringify(B.colliders),before);
    const bays=visitShopBays(ctx,tenants).filter(p=>p.x<0);
    assert.deepEqual(bays.map(p=>p.slot).sort(),[GRILL,GRILL,DESSERT_CASE,DESSERT_CASE].sort());
    for (const o of openings) {
        assert.ok(o.nz < -.95 && o.width > 6 && o.height > 3.5);
        near(o.base,ctx.ground.heightAt(o.x+o.nx*.15,o.z+o.nz*.15)+.04);
        // Shoot rays at the plinth, shop, first upper window and top wall.
        // A single hit excludes cracks as well as overlapping surfaces.
        for (const h of [-.12,.51,o.height-.05,o.height+.12,o.height+13.9]) {
            const ray=new THREE.Raycaster(new THREE.Vector3(o.x+o.nx*.9+.21,o.base+h,o.z+o.nz*.9),
                new THREE.Vector3(-o.nx,0,-o.nz),0,1.3);
            const hits=ray.intersectObjects(B.group.children);
            assert.equal(hits.length,1,'unique surface at '+h);
            const {object,face}=hits[0];
            assert.ok(face.normal.dot(ray.ray.direction)<-.99);
            assert.equal(object.material.name,h>0 && h<o.height?'facade-shop':'facade-apartment');
        }
    }
    for(const m of B.group.children) for(const attr of Object.values(m.geometry.attributes)) {
        assert.equal(attr.count,m.geometry.attributes.position.count);
        assert.ok(attr.array.every(Number.isFinite));
    }
});

test('Monique and Caly retain their full displays and a strip of wall under the shared low eave', t => {
    const d = spotHeightData(source('buc-old-town'));
    const buildings = d.buildings.filter(b=>['w658009165','w658009167'].includes(b.id));
    const pois = d.pois.filter(p=>['n10775260919','n10775260920'].includes(p.id));
    const {ctx,tenants,B} = scene(t,{...d,buildings:[...buildings,shop],pois});
    const openings = openMixedShops(ctx,tenants);
    assert.deepEqual(openings.map(o=>o.source).sort(),['w658009165','w658009167']);
    for (const o of openings) {
        assert.ok(o.nz>.99 && o.width>5.9 && o.height>2.7);
        for (const [h,glass] of [[1.5,true],[o.height+.1,false]]) {
            const ray = new THREE.Raycaster(new THREE.Vector3(o.x+o.nx+.31,o.base+h,o.z+o.nz),
                new THREE.Vector3(-o.nx,0,-o.nz),0,1.4);
            const hits=ray.intersectObjects(B.group.children);
            assert.equal(hits.length,1);
            assert.equal(hits[0].object.material.name==='facade-shop',glass);
        }
    }
    assert.ok(visitShopBays(ctx,tenants).filter(b=>b.x<450).length>=2);
});

test('the Colței 22 mini market keeps its one street bay under the reviewed lower roof', t => {
    const d = spotHeightData(source('buc-old-town'));
    const host = d.buildings.find(b=>b.id==='w1069684982');
    const p = d.pois.find(p=>p.id==='n14028218100');
    assert.equal(host.estimatedHeight,6.4);
    assert.equal(p.shop,'convenience');
    const {ctx,tenants,B} = scene(t,{...d,buildings:[host,shop],pois:[p]});
    const openings = openMixedShops(ctx,tenants);
    assert.equal(openings.length,1);
    const [o] = openings;
    assert.equal(o.id,p.id);
    assert.ok(o.nz<-.97);
    near(o.height,3.2);
    const bays = visitShopBays(ctx,tenants).filter(b=>b.x<450);
    assert.deepEqual(bays.map(b=>b.slot),[GROCERY]);
    assert.equal(bays[0].fixedLayout,true);
    for (const y of [1.5,4.8]) {
        const ray=new THREE.Raycaster(new THREE.Vector3(o.x+o.nx,o.base+y,o.z+o.nz),
            new THREE.Vector3(-o.nx,0,-o.nz),0,1.3);
        const hits=ray.intersectObjects(B.group.children);
        assert.equal(hits.length,1);
        assert.equal(hits[0].object.material.name==='facade-shop',y<3.2);
    }
});

test('a street address selects the exposed Șelari wall and retains the assigned takeaway even if a neighbour is closer', t => {
    const d = source('buc-old-town'), host = d.buildings.find(b=>b.id==='w658197208');
    const p = d.pois.find(p=>p.id==='n10775253377');
    const {ctx,tenants}=scene(t,{...d,buildings:[host,shop],pois:[p]});
    const [o] = openMixedShops(ctx,tenants);
    assert.equal(o.id,p.id);
    assert.ok(o.nx<-.98);
    tenants.slotAt = () => 2;
    const bays = visitShopBays(ctx,tenants).filter(b=>b.x<200);
    assert.equal(bays.length,1);
    assert.equal(bays[0].slot,SHAWARMA);
    near(o.x,bays[0].x);
    const old = {source:o.id,x:110,z:-1,w:4,h:.6,y:3.9};
    const [sign] = alignShopSigns([old],[o]);
    near(sign.x,o.x+o.nx*.14);
    assert.ok(sign.w<o.width && sign.y+sign.h/2<o.base+o.height && sign.y-sign.h/2>o.base+.78*o.height);
    assert.deepEqual(alignShopSigns([old],[o],[sign]),[]);
    assert.equal(alignShopSigns([old],[])[0],old);
});

test('civic façades stay out of the retail batches without mutating their source tags or active volume', t => {
    for (const [name,id] of [['buc-old-town','w23491319'],['fremont-troll','w117861644'],['seattle-center','w108121486']]) {
        const sourceBuilding=source(name).buildings.find(b=>b.id===id);
        const data={ buildings:[sourceBuilding], ways:[], pois:[] }, original=structuredClone(data);
        const {ctx,B}=scene(t,data);
        assert.equal(visitShopBays(ctx).length,0);
        assert.ok(B.sourceMembers.some(x=>x.source===id));
        assert.equal(sourceFacadeFrame(sourceBuilding,{height:12,minHeight:0,datum:0}).shop,false);
        assert.deepEqual(data,original);
    }
    const record={id:'church',k:'yes',amenity:'place_of_worship'};
    const [plain]=civicWallData({buildings:[record]}).buildings;
    assert.ok(plain.k!=='yes' && !plain.amenity);
});

test('a separate ground floor leaves exactly three upper levels on mapped four-storey Lipscani shops',t => {
    const d = source('buc-old-town');
    for (const id of ['w658009192','w658009196','w658009198','w658012746','w658012750','w658012753','w1456740759']) {
        const b=d.buildings.find(b=>b.id===id);
        const {ctx}=scene(t,{...d,buildings:[b]},undefined,{style:()=> 'eclectic'});
        const g=ctx.scene.children.find(m=>m.material.name==='facade-eclectic').geometry;
        near(4*Math.max(...g.attributes.uv.array.filter((_,i)=>i%2)),b.lv-1);
    }
});

test('above-ground and indoor tenants, holes, unmapped uses and non-urban scenes cannot create a window',t => {
    for (const [name,id] of [['pike-place','n5818837455'],['buc-old-town','n8987690384']]) {
        const rooftop = source(name).pois.find(p=>p.id===id);
        assert.equal(streetTenant(rooftop),false);
    }
    assert.equal(streetTenant({shop:'books','addr:floor':'2'}),false);
    const b={ id:'home',k:'apartments',poly:[[0,0],[12,0],[12,9],[0,9]],holes:[[[5,2],[5,5],[7,5],[7,2]]] };
    const p={id:'books',x:2,z:1,shop:'books'};
    const data={buildings:[b,shop],ways:[{k:'pedestrian',pts:[[-5,-3],[20,-3]]}],
        pois:[{...p,level:1},{...p,indoor:'room'},{...p,x:6,z:3},{...p,shop:'vacant'}]};
    const {ctx,B,tenants}=scene(t,data);
    assert.deepEqual(openMixedShops(ctx,tenants),[]);
    data.pois=[p];
    B.urban=false;
    assert.deepEqual(openMixedShops(ctx,indexShopTenants(data)),[]);
    B.urban=true;
    assert.equal(openMixedShops(ctx,indexShopTenants(data)).length,1);
});
