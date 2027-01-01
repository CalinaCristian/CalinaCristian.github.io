import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { Vector3, Raycaster } from '../vendor/three.module.min.js';
import { localAssets } from './spot-test-assets.mjs';
import { loadSpot } from '../src/spots/index.js';
import { data1Courtyard } from '../src/spots/scenes/fremont-data1.js';

const read = () => JSON.parse(readFileSync(new URL('../data/spots/fremont-troll.json',import.meta.url)));
const office = 'w390099393', upper = 'r7296784', terrace = 'w497065170';
const row = (data,id) => data.buildings.find(b => b.id === id);
const near = (got,expected) => assert.ok(Math.abs(got-expected)<.001, got+' vs '+expected);

test('DATA 1 uses the inner way of the relation only for the matching incomplete extract', () => {
    const raw = read(), saved = structuredClone(raw.buildings);
    const restored = data1Courtyard(raw);
    assert.deepEqual(raw.buildings,saved);
    assert.deepEqual(row(restored,upper).holes,[row(raw,terrace).poly]);
    assert.equal(row(restored,upper).h,20.8);
    assert.equal(row(restored,terrace).h,5.2);
    assert.deepEqual(restored.buildings.map(b => b.id),raw.buildings.map(b => b.id));
    assert.deepEqual(restored.buildings.filter((b,i) => b !== raw.buildings[i]).map(b => b.id).sort(),
        [office,upper,terrace].sort());
    assert.equal(data1Courtyard(restored),restored);
    for (const [id,delta] of [[office,{h:18}],[office,{lv:4}],[office,{hasParts:false}],
        [upper,{holes:[row(raw,terrace).poly]}],[upper,{minH:0}],[upper,{h:21.6}],[upper,{roof:'gabled'}],
        [terrace,{lv:2}],[terrace,{h:6.5}],[terrace,{poly:row(raw,terrace).poly.slice(1)}]]) {
        const data = {...raw,buildings:raw.buildings.map(b => b.id === id ? {...b,...delta} : b)};
        assert.equal(data1Courtyard(data),data);
    }
});

test('Fremont has one lower cap, a clear well, four glass walls and supported roof structures', async t => {
    localAssets(t);
    const data = read();
    const visit = await loadSpot('fremont-troll',null,{data});
    try {
        const B = visit.ctx.extras.buildings;
        const member = id => B.sourceMembers.find(m => m.source === id && !m.residual);
        const top = member(upper).top, level = member(terrace).top;
        near(top-level,15.6);
        near(member(upper).minHeight,level);
        near(member(office).top,level);
        for (const id of ['w520073908','w520073909','w520073910']) {
            near(member(id).minHeight,top);
            near(member(id).top,top+4.9);
        }
        const ring = row(data,terrace).poly;
        assert.deepEqual(B.colliders.find(c => c.source === upper).holes,[ring]);
        const cast = (origin,direction) => new Raycaster(new Vector3(...origin),direction).intersectObject(B.group);
        for (const [z,y] of [[111,level],[99,top]]) {
            const hits = cast([-70,35,z],new Vector3(0,-1,0));
            assert.equal(hits.length,1);
            near(hits[0].point.y,y);
        }
        for (const [i,[x,z]] of ring.entries()) {
            const [a,b] = ring[(i+1)%ring.length], dir = new Vector3((x+a)/2+70,0,(z+b)/2-111);
            const distance = dir.length(), [hit] = cast([-70,2,111],dir.normalize());
            assert.equal(hit.object.name,'osm-buildings:f-office');
            near(hit.distance,distance);
        }
        const group = visit.scene.getObjectByName('fremont-data1');
        assert.equal(group.userData.source,terrace);
        assert.equal(group.children.length,1);
        const geo = group.children[0].geometry;
        assert.ok(geo.index.count/3<2100);
        geo.computeBoundingBox();
        near(geo.boundingBox.min.y,level);
        near(geo.boundingBox.max.y,top);
    } finally { visit.dispose(); }
});
