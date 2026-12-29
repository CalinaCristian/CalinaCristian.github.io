import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { localAssets } from './spot-test-assets.mjs';
import { loadSpot } from '../src/spots/index.js';
import { inPoly } from '../src/spots/kit.js';
import { SURVEY, profile } from '../src/spots/scenes/pike-place-streets.js';
import { trianglePlan, gradeTriangle, triangleSign } from '../src/spots/scenes/pike-triangle.js';

const data = JSON.parse(readFileSync(new URL('../data/spots/pike-place.json', import.meta.url)));
const plan = trianglePlan(data);
const p = plan.roof.poly, pp = profile(SURVEY.pikePlace);

test('the restaurant requires the joined Triangle parts and the open, unmeasured Pike Place roof', () => {
    assert.equal(plan.wing.id, 'w421508941');
    assert.equal(plan.roof.id, 'w1275882973');
    assert.equal(trianglePlan({...data, id:'fremont'}), undefined);
    for (const [item, patch] of [
        [plan.roof,{k:'yes'}], [plan.roof,{h:6}], [plan.roof,{minH:3}],
        [plan.roof,{poly:[...p].reverse()}], [plan.wing,{lv:3}], [plan.wing,{part:false}],
        [data.buildings.find(b => b.id==='w1190291980'),{hasParts:false}],
    ]) {
        const buildings = data.buildings.map(b => b===item ? {...b,...patch} : b);
        assert.equal(trianglePlan({id:data.id,buildings}), undefined);
    }
    assert.equal(triangleSign({deckY:2},'w1190291980',{id:'n2397497102',name:'new tenant'}), undefined);
});

test('grading the covered walk leaves both surveyed streets and the alley unchanged', () => {
    let grade;
    gradeTriangle({mod:fn=>{grade=fn;}},plan);
    for (const line of [SURVEY.pikePlace, SURVEY.pikeSt, SURVEY.postAlleyN]) {
        const q = profile(line);
        for (let i=0; i+1<q.pts.length; i++) {
            const [x,z]=q.pts[i], [a,b]=q.pts[i+1];
            for (let j=0; j<=50; ++j) assert.equal(grade(x+(a-x)*j/50,z+(b-z)*j/50,42),42);
        }
    }
    assert.ok(inPoly(-105,-26,p));
    assert.ok(Math.abs(grade(-105,-26,7)-pp.at(-105,-26).y)<1e-6);
});

test('one post line follows the deck edge, keeping the walk clear and the two signs on their own storeys', async t => {
    localAssets(t);
    const spot = await loadSpot('pike-place', null, { data });
    try {
        const { extras, colliders, ground } = spot.ctx, { deckY, posts } = extras.facades.triangle;
        const [ax,az] = p[5], dx = p[6][0]-ax, dz = p[6][1]-az, L = Math.hypot(dx,dz);
        const columns = colliders.filter(c => c.prop && c.h>=3 && c.r<=.2 && inPoly(c.x,c.z,p));
        assert.equal(columns.length,8);
        assert.equal(columns.length,posts);
        for (const c of columns) {
            assert.ok(Math.abs(((c.x-ax)*dz-(c.z-az)*dx)/L+.17)<.001);
            assert.equal(c.y,ground.heightAt(c.x,c.z));
            assert.ok(Math.abs(c.h+c.y-deckY)<.001);
        }
        for (let i=0; i<=28; ++i) {
            const x = p[0][0]+(p[9][0]-p[0][0])*i/28+1.35*dz/L;
            const z = p[0][1]+(p[9][1]-p[0][1])*i/28-1.35*dx/L;
            assert.ok(Math.abs(ground.heightAt(x,z)-pp.at(x,z).y)<.01);
            assert.ok(deckY-.32-ground.heightAt(x,z)>3);
        }
        const signs = extras.shops.rows.filter(r=>r.host==='w1190291980');
        for (const [name,lv] of [["Mr. D's Greek Delicacies",0],['Copacabana',1]]) {
            const matches = signs.filter(r=>r.name===name);
            assert.equal(matches.length,1);
            assert.equal(matches[0].level,lv);
            assert.ok(lv ? matches[0].y>deckY+2 : matches[0].y<deckY-.4);
        }
    } finally { spot.dispose(); }
});
