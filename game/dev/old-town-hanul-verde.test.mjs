import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spotMapData } from '../src/explore.js';
import { loadSpot } from '../src/spots/index.js';
import { prepareHanulVerde } from '../src/spots/scenes/old-town-hanul-verde.js';
import { inPoly } from '../src/spots/kit.js';
import { collideBuildings } from '../src/world-collide.js';
import { localAssets } from './spot-test-assets.mjs';

const read = () => JSON.parse(readFileSync(new URL('../data/spots/buc-old-town.json', import.meta.url)));
const ids = ['w658253592','w658253593','w658253594','w658253595'];
const find = (d,id) => d.buildings.find(b => b.id === id);

test('only the reviewed Șelari outlines qualify for the terrace', () => {
    const data = read(), first = find(data,ids[0]);
    const declined = d => {
        const ctx = { data:d, extras:{} };
        assert.equal(prepareHanulVerde(ctx), undefined);
        assert.equal(ctx.retiredSourceIds, undefined);
        assert.deepEqual(ctx.extras,{});
    };
    declined({ ...data, id:'cismigiu' });
    declined({ ...data, pois:data.pois.filter(p => p.id !== 'n6163869655') });
    declined({ ...data, pois:data.pois.filter(p => p.id !== 'n1416623901') });
    declined({ ...data, buildings:data.buildings.filter(b => b.id !== ids[1]) });
    for (const delta of [{h:4},{lv:1},{roof:'flat'},{part:true},{addr:'52'},{k:'retail'},
        {poly:first.poly.map(([x,z]) => [x+.1,z])}]) {
        declined({ ...data, buildings:data.buildings.map(b => b === first ? {...b,...delta} : b) });
    }
    declined({ ...data, buildings:[...data.buildings, {id:'w1',poly:[[69,173],[69,174],[70,174],[70,173]]}] });
});

test('the pub forecourt is open on cached and fresh Old Town loads', async t => {
    localAssets(t);
    for (const warm of [true,false]) {
        const data = read(), original = ids.map(id => structuredClone(find(data,id).poly));
        if (!warm) delete data.buildingGeometry;
        const visit = await loadSpot('old-town-lipscani',null,{data});
        try {
            const {ctx,scene,colliders,ground} = visit;
            const {sourceGeometry:stats,sourceMembers,geometryCache} = ctx.extras.buildings;
            assert.equal(stats.cacheHit,warm);
            // Both the Șelari forecourt and the fenced Vânători lot keep
            // their original outlines in the cache only.
            const retired = new Set([...ids, 'w198264174']);
            assert.deepEqual(new Set(stats.retiredSourceIds),retired);
            assert.equal(stats.retiredVolumes,retired.size);
            assert.deepEqual(sourceMembers.map(m => m.source),
                geometryCache.volumes.filter(v => !retired.has(v.source)).map(v => v.source));
            const map = spotMapData(visit);
            assert.equal(map.buildings.length,data.buildings.length - retired.size);
            assert.equal(find(map,'w198264174'),undefined);
            for (const [i,id] of ids.entries()) {
                const b = find(data,id);
                assert.deepEqual(b.poly,original[i]);
                assert.equal(find(map,id),undefined);
                assert.ok(!colliders.some(c => c.source === id || c.sources?.includes(id)));
                assert.ok(ctx.painter.ops.some(o => o.poly === b.poly && o.mask === 'cobble'));
            }
            for (const id of ['w658253587','w658253589']) assert.ok(colliders.some(c => c.source === id));
            assert.ok(find(map,'r19817073'));
            const pub = ctx.extras.outerVenueSigns.signs.filter(s => s.source === 'n1416623901');
            assert.equal(pub.length,1);
            assert.equal(pub[0].bg,'#222229');
            for (const [x,z] of [[77,180],[66,194]]) {
                assert.ok(ctx.painter.ops.some(o => o.mask === 'cobble' && o.poly && inPoly(x,z,o.poly)));
            }
            const terrace = scene.getObjectByName('selari-big-ben-terrace');
            assert.ok(terrace && terrace.children.length <= 4);
            for (const piece of terrace.children) {
                const p = piece.geometry.attributes.position;
                for (let i=0;i<p.count;i++) {
                    const y = p.getY(i)-ground.walkTop(p.getX(i),p.getZ(i));
                    assert.ok(y > -.06 && y < 3.3, piece.name + ' ' + y);
                }
            }
            // Sample the full walking lane, the old western wall line, and
            // the aisle between the tables. Physical posts and tables stop feet.
            const length = Math.hypot(11.7,38.4);
            function hit(u,v) {
                const x = 68.4+(38.4*v-11.7*u)/length, z = 155+(38.4*u+11.7*v)/length;
                return collideBuildings(colliders,x,z,.34,ground.walkTop(x,z));
            }
            for (const v of [-2,0,2,4.6,9.6]) for (let u=5;u<32;u+=.25) {
                assert.equal(hit(u,v), null, 'walkable at ' + [u,v]);
            }
            assert.ok(hit(18.5,5.45));
            assert.ok(hit(13.6,7.35));
        } finally { visit.dispose(); }
    }
});
