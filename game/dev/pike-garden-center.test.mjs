import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadSpot } from '../src/spots/index.js';
import { localAssets } from './spot-test-assets.mjs';
import { SURVEY, profile } from '../src/spots/scenes/pike-place-streets.js';
import { gardenPlan, gradeGarden } from '../src/spots/scenes/pike-garden-center.js';

const data = JSON.parse(readFileSync(new URL('../data/spots/pike-place.json', import.meta.url)));
const plan = gardenPlan(data);

test('the Stewart treatment needs the joined parts and leaves other sites and revised tags alone', () => {
    assert.equal(plan.shop.id,'n2397485955');
    assert.equal(gardenPlan({...data,id:'fremont'}),undefined);
    for (const [item,delta] of [
        [plan.canopy,{layer:0}], [plan.store,{lv:2}], [plan.store,{h:6}],
        [plan.upper,{minH:2}], [plan.lower,{poly:[...plan.lower.poly].reverse()}],
    ]) {
        const buildings = data.buildings.map(b => b === item ? {...item,...delta} : b);
        assert.equal(gardenPlan({ ...data, buildings }), undefined);
    }
    assert.equal(gardenPlan({...data,pois:[]}).shop,undefined);
});

test('the sloped walk follows Stewart without moving any surveyed street centreline', () => {
    let grade;
    gradeGarden({mod:fn=>{grade=fn;}},plan);
    const hill = profile(SURVEY.stewart);
    assert.ok(Math.abs(grade(-146,-91,42)-hill.at(-146,-91).y)<.001);
    for (const pts of Object.values(SURVEY)) {
        for (let i=1; i<pts.length; i++) {
            const [x,z]=pts[i-1], [a,b]=pts[i];
            for (let j=0; j<=50; j++) assert.equal(grade(x+(a-x)*j/50,z+(b-z)*j/50,42),42);
        }
    }
});

function northVertices(mesh,a,b) {
    const dx=b[0]-a[0], dz=b[1]-a[1], len=Math.hypot(dx,dz);
    const pos=mesh.geometry.attributes.position, ys=[];
    for (let i=0; i<pos.count; i++) {
        const x=pos.getX(i)-a[0], z=pos.getZ(i)-a[1];
        const s=(dx*x+dz*z)/len, off=(dz*x-dx*z)/len;
        if (s>=-.001 && s<=len+.001 && Math.abs(off)<.07) ys.push(pos.getY(i));
    }
    return ys;
}

test('the baked scene has one brick return, two level-headed displays, the upper setback and the original shop signs', async t => {
    localAssets(t);
    const visit = await loadSpot('pike-place', null, { data });
    try {
        const { scene, extras, colliders } = visit.ctx;
        const { lower,store,upper } = plan;
        const panes = scene.getObjectByName('market-facades:pp-shop');
        const brick = scene.getObjectByName('market-facades:pp-brick');
        const frames = scene.getObjectByName('market-facades:paint');
        const [junction,,,end] = store.poly;
        assert.equal(northVertices(brick,plan.corner,junction).length,4);
        assert.equal(northVertices(panes,plan.corner,junction).length,0);
        const display = northVertices(panes,junction,end);
        assert.equal(display.length,8);
        assert.equal(display.filter(y=>Math.abs(y-plan.threshold-2.12)<.001).length,4);
        const upperSills = northVertices(frames,upper.poly[3],upper.poly[4])
            .filter(y=>Math.abs(y-(plan.threshold+upper.h-2.98))<.001);
        assert.ok(upperSills.length >= 12);
        for (const part of [lower,store,upper]) {
            const matches = colliders.filter(c=>c.solid && c.poly?.length===part.poly.length &&
                part.poly.every(([x,z])=>c.poly.some(p=>p[0]===x && p[1]===z)));
            assert.equal(matches.length,1);
            if (part!==lower) assert.ok(Math.abs(matches[0].y1-plan.threshold-part.h)<.001);
        }
        const signs = extras.shops.rows.filter(r=>r.host==='w231360587');
        for (const [name,x,z] of [['Sur La Table',-134.2,-72.5],["Beecher's Handmade Cheese",-144.9,-65.7]]) {
            assert.ok(signs.some(r=>r.placed && r.name===name && r.x===x && r.z===z));
        }
        assert.ok(scene.getObjectByName('letters:Sur La Table'));
        assert.ok(scene.getObjectByName("letters:BEECHER'S HANDMADE CHEESE"));
    } finally { visit.dispose(); }
});
