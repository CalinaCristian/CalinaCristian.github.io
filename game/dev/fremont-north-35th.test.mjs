import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spotMapData } from '../src/explore.js';
import { loadSpot } from '../src/spots/index.js';
import { Raycaster, Vector3 } from '../vendor/three.module.min.js';
import { distPolyline, inPoly, polyArea } from '../src/spots/kit.js';
import { roadWidth } from '../src/spots/osm.js';
import { north35Apron, north35Home } from '../src/spots/scenes/fremont-north-35th.js';
import { localAssets } from './spot-test-assets.mjs';

const former = 'w234934554', south = 'w1267615566', current = 'seattle-2023:1270261431';
const garage = 'w234934639';
const read = () => JSON.parse(readFileSync(new URL('../data/spots/fremont-troll.json', import.meta.url)));
const find = (data, id) => data.buildings.find(b => b.id === id);

test('north home correction applies only to the superseded 926 record', () => {
    const data = read(), old = find(data, former);
    const pair = { id: data.id, buildings: [old, find(data, south)] };
    const home = north35Home(pair);
    assert.equal(home.id, current);
    assert.equal(spotMapData({ data }), data);
    assert.equal(north35Home({ ...pair, buildings: [old] }), undefined);
    assert.equal(north35Home({ ...pair, id: 'pike-place' }), undefined);
    for (const change of [{ h: 7 }, { lv: 3 }, { roof: 'gabled' }, { addr: home.addr }, { part: true },
        { poly: old.poly.map(([x, z]) => [x, z + .2]) }]) {
        assert.equal(north35Home({ ...pair, buildings: [{ ...old, ...change }, pair.buildings[1]] }), undefined);
    }
    const replacement = { id: 'w1', k: 'house', poly: home.poly.map(([x, z]) => [x + .2, z]) };
    assert.equal(north35Home({ ...pair, buildings: [...pair.buildings, replacement] }), undefined);
});

test('the apron replaces only the unmodified garage with no overlapping replacement at 930', () => {
    const data = read(), old = find(data, garage);
    const site = { id: data.id, buildings: [old] };
    assert.equal(north35Apron(site), old);
    assert.equal(north35Apron({ ...site, id: 'pike-place' }), undefined);
    for (const change of [{ h: 2 }, { lv: 1 }, { k: 'garage' }, { part: true }, { addr: '930' },
        { c: '#ffffff' }, { roofTags: {} }, { poly: old.poly.map(([x, z]) => [x + .2, z]) }]) {
        assert.equal(north35Apron({ ...site, buildings: [{ ...old, ...change }] }), undefined);
    }
    const replacement = { id: 'w1', k: 'garage', poly: old.poly.map(([x, z]) => [x + 1, z]) };
    assert.equal(north35Apron({ ...site, buildings: [old, replacement] }), undefined);
});

test('928 and the 930 parking apron agree in scene, both maps and collision on warm and fresh Fremont loads', async t => {
    localAssets(t);
    for (const warm of [true, false]) {
        const data = read(), original = structuredClone(find(data, former)), southRing = find(data, south).poly;
        if (!warm) delete data.buildingGeometry;
        const visit = await loadSpot('fremont-troll', null, { data });
        try {
            const { ctx } = visit, B = ctx.extras.buildings;
            assert.equal(B.sourceGeometry.cacheHit, warm);
            if (warm) assert.ok(B.geometryCache === data.buildingGeometry);
            // Street trees memoize a bounding box on each loaded source.
            const { _bb, ...retained } = find(data, former);
            assert.deepEqual(retained, original);
            const retired = new Set([former, garage]);
            assert.deepEqual(new Set(B.sourceGeometry.retiredSourceIds), retired);
            assert.equal(B.sourceGeometry.retiredVolumes, 2);
            assert.deepEqual(B.sourceMembers.map(m => m.source),
                B.geometryCache.volumes.filter(v => !retired.has(v.source)).map(v => v.source));
            const map = spotMapData(visit), home = find(map, current);
            assert.equal(find(map, former), undefined);
            assert.equal(find(map, garage), undefined);
            assert.equal(map.buildings.length, data.buildings.length - 1);
            assert.ok(ctx.painter.ops.some(o => o.poly === find(data, garage).poly));
            assert.ok(!ctx.colliders.some(c => c.sources?.includes(garage) || c.source === garage ||
                (c.poly && inPoly(100.85, 34.67, c.poly))));
            // The open carport at 919 is tested with its own roof and screens.
            for (const [id, height] of [['w234934654', 2.75], ['w234934702', 3]]) {
                const { datum, roofTop } = B.geometryCache.volumes.find(v => v.source === id);
                assert.ok(Math.abs(roofTop - datum - height) < .001, id);
                assert.ok(B.colliders.some(c => c.sources?.includes(id) && Math.abs(c.y1 - roofTop) < .001), id);
                assert.equal(find(ctx.data, id).reviewedFloors, 1);
                assert.equal(find(ctx.data, id).c, undefined);
            }
            assert.equal(find(map, south).poly, southRing);
            assert.equal(home.c, undefined);
            assert.ok(Math.abs(Math.abs(polyArea(home.poly)) - 65.52) < .02);
            assert.ok(ctx.painter.ops.some(o => o.poly === home.poly));
            assert.ok(!ctx.painter.ops.some(o => o.poly === find(data, former).poly));
            assert.ok(!ctx.colliders.some(c => c.sources?.includes(former)));
            assert.ok(ctx.colliders.some(c => c.sources?.includes(south) && c.poly === southRing));
            const walls = ctx.colliders.filter(c => c.source === current);
            assert.equal(walls.length, 1);
            assert.equal(walls[0].poly, home.poly);
            assert.ok(inPoly(84, 42, original.poly) && !inPoly(84, 42, home.poly));
            const mesh = visit.scene.getObjectByName('fremont-928');
            checkNorthHome(ctx, mesh, home, walls[0].y1);
            const roof = mesh.getObjectByName('osm-buildings:roofs').geometry.attributes.position;
            assert.equal(roof.count, 6);
            for (let i = 0; i < roof.count; i++) {
                assert.ok(Math.abs(roof.getY(i) - walls[0].y1) < .001);
                assert.ok(home.poly.some(([x,z]) => Math.hypot(roof.getX(i) - x, roof.getZ(i) - z) < .001));
            }
        } finally { visit.dispose(); }
    }
});

function checkNorthHome(ctx, mesh, home, top) {
    const skin = mesh.getObjectByName('fremont-928-walls:paint');
    assert.ok(skin && skin.geometry.index.count / 3 < 1200);
    assert.equal(mesh.getObjectByName('osm-buildings:f-house'), undefined);
    // Measure the projection from the actual triangles on both load paths.
    const [nw,ne,se,sw] = home.poly;
    function distance(a,b,t,y) {
        const dx=b[0]-a[0], dz=b[1]-a[1];
        const inward=new Vector3(dz,0,-dx).normalize();
        const ray=new Vector3(a[0]+dx*t,top-home.estimatedHeight+y,a[1]+dz*t);
        ray.addScaledVector(inward,-2);
        return new Raycaster(ray,inward).intersectObject(skin)[0]?.distance;
    }
    for (const y of [.72,3.71]) assert.ok(Math.abs(distance(ne,nw,.24,y)-2.914)<.03);
    for (const y of [5.87,9.22]) assert.ok(Math.abs(distance(ne,nw,.24,y)-2)<.02);
    assert.equal(distance(ne,nw,.24,9.5),undefined);
    assert.ok(distance(sw,se,.08,2)>3.7);
    assert.ok(Math.abs(distance(sw,se,.08,6)-2)<.02);
    const alley=ctx.data.ways.find(w=>w.id==='w6325231');
    const pad=ctx.painter.ops.find(o=>o.mask==='slab' && o.poly && inPoly(90,32.5,o.poly));
    assert.ok(pad);
    for (const p of pad.poly) assert.ok(distPolyline(...p,alley.pts).d>=roadWidth(alley)/2-.001);
}
