import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { localAssets } from './spot-test-assets.mjs';
import { loadSpot } from '../src/spots/index.js';
import { inPoly } from '../src/spots/kit.js';
import { sanitaryPlan } from '../src/spots/scenes/pike-sanitary.js';

const data=JSON.parse(readFileSync(new URL('../data/spots/pike-place.json',import.meta.url)));
const plan=sanitaryPlan(data);

test('the roof and the four POIs must still match their market frontage',()=>{
    assert.equal(plan.host.id,'w206858888');
    assert.equal(plan.roof.id,'w1275882971');
    assert.equal(sanitaryPlan({...data,id:'elsewhere'}),undefined);
    const u=Object.values(plan.shops).map(s=>[s.edge,Number(s.u.toFixed(2))]);
    assert.deepEqual(u,[[2,3.52],[3,5.23],[4,4.68],[4,15.14]]);
    const pois=data.pois.filter(p=>p.id!=='n4331174951');
    assert.equal(sanitaryPlan({...data,pois}),undefined);
    for (const patch of [{k:'yes'},{h:6},{poly:[...plan.roof.poly].reverse()}]) {
        const buildings=data.buildings.map(b=>b===plan.roof?{...b,...patch}:b);
        assert.equal(sanitaryPlan({...data,buildings}),undefined);
    }
});

test('Sanitary Market has one inscription, collidable posts, and a separate fish display',async t=>{
    localAssets(t);
    const visit=await loadSpot('pike-place',null,{data});
    try {
        const {scene,extras,colliders}=visit.ctx;
        const {balconies,tray}=extras.facades.sanitary;
        assert.equal(balconies,6);
        assert.equal(scene.getObjectsByProperty('name','letters:SANITARY PUBLIC MARKET').length,1);
        assert.ok(colliders.some(c=>c.solid && c.poly?.length===plan.host.poly.length &&
            plan.host.poly.every(([x,z])=>c.poly.some(p=>p[0]===x && p[1]===z))));
        const posts=colliders.filter(c=>c.prop && c.h>=3 && c.r<=.2 && inPoly(c.x,c.z,plan.roof.poly));
        assert.equal(posts.length,4);
        assert.equal(tray.pendants,true);
        assert.ok(colliders.some(c=>c.prop && Math.hypot(c.x-tray.x,c.z-tray.z)<.01));
        const fish=scene.getObjectByName('fish-wrap-counter:fish').geometry.attributes.position;
        let trayVertices=0;
        for (let i=0;i<fish.count;i++) {
            if (Math.hypot(fish.getX(i)-tray.x,fish.getZ(i)-tray.z)<1.7) trayVertices++;
        }
        assert.ok(trayVertices>1000,'Jack’s includes actual fish and ice in the shared salmon batch');
        assert.equal(extras.fishStalls.length,2);
        assert.ok(extras.fishStalls.every(s=>Math.hypot(s.x-tray.x,s.z-tray.z)>10));
        for (const {id,edge,u} of Object.values(plan.shops)) {
            const poi=data.pois.find(p=>p.id===id);
            const signs=extras.shops.rows.filter(row=>row.name===poi.name && row.host===plan.host.id && row.placed);
            assert.equal(signs.length,1,poi.name);
            const a=plan.host.poly[edge],c=plan.host.poly[edge+1];
            const dx=c[0]-a[0],dz=c[1]-a[1];
            const pos=((signs[0].x-a[0])*dx+(signs[0].z-a[1])*dz)/Math.hypot(dx,dz);
            assert.ok(Math.abs(pos-u)<.08,poi.name);
        }
    } finally { visit.dispose(); }
});
