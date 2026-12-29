import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Vector3 } from '../vendor/three.module.min.js';
import { loadSpot } from '../src/spots/index.js';
import { doylePlan } from '../src/spots/scenes/pike-doyle.js';
import { localAssets } from './spot-test-assets.mjs';

const id = 'w231361934', shop = 'n2397493430';
const read = () => JSON.parse(readFileSync(new URL('../data/spots/pike-place.json', import.meta.url)));

test('Doyle fitting falls back for changed source geometry, hosts and tenants', () => {
    const data = read(), b = data.buildings.find(b => b.id === id);
    const { roofTop: top } = data.buildingGeometry.volumes.find(v => v.source === id);
    const extras = { buildings: { sourceMembers: [{ source: id, top }] } };
    const plan = (change, pois = data.pois) => doylePlan({
        data: { id: data.id, buildings: [{ ...b, ...change }], pois }, extras,
    });
    assert.equal(plan().base, top - b.h);
    for (const change of [{ h: 14 }, { lv: 5 }, { k: 'office' }, { part: true }, { roof: 'flat' },
        { poly: b.poly.map(([x,z]) => [x+.1,z]) }]) assert.equal(plan(change), undefined);
    assert.equal(plan({}, data.pois.filter(p => p.id !== shop)), undefined);
    assert.equal(plan({}, [...data.pois, { ...plan().shop, id: 'n1' }]), undefined);
    extras.buildings.sourceMembers[0].residual = true;
    assert.equal(plan(), undefined);
});

test('Doyle keeps its source solid and two separate Pendleton displays on Pine', async t => {
    localAssets(t);
    const data = read(), way = data.buildings.find(b => b.id === id);
    const original = structuredClone(way.poly);
    const visit = await loadSpot('pike-place', null, { data });
    try {
        const { ctx } = visit, b = ctx.extras.buildings;
        assert.equal(b.sourceGeometry.cacheHit, true);
        assert.ok(b.geometryCache === data.buildingGeometry);
        assert.deepEqual(way.poly, original);
        const volume = b.geometryCache.volumes.find(v => v.source === id);
        const walls = b.colliders.filter(c => c.sources?.includes(id));
        assert.equal(walls.length, 1);
        assert.equal(walls[0].y1, volume.roofTop);
        assert.deepEqual(walls[0].poly, original);
        assert.ok(ctx.extras.fittedShopIds.has(shop));
        for (const name of ['Pendleton','Gearbox Photography']) {
            assert.deepEqual(ctx.extras.shops.rows.filter(r => r.name === name), [{ name, hero: true }]);
        }
        const group = visit.scene.getObjectByName('doyle');
        let triangles = 0, meshes = 0;
        group.traverse(m => {
            if (!m.isMesh) return;
            meshes++;
            triangles += m.geometry.index.count / 3;
        });
        assert.ok(meshes <= 4 && triangles < 11000, `${meshes} meshes, ${triangles} triangles`);
        t.diagnostic(`Doyle detail group has ${meshes} meshes, ${triangles} triangles`);
        // Probe above the spring line of each sash. The paired arch heads
        // should be visible from the street and separated by a solid pier.
        const paint = group.getObjectByName('doyle:paint');
        for (const [a, end, pairs] of [[original[2], original[1], 10], [original[3], original[2], 8]]) {
            const along = new Vector3(end[0]-a[0],0,end[1]-a[1]);
            const step = (along.length()-.88)/pairs;
            along.normalize();
            const normal = new Vector3(-along.z,0,along.x);
            const depth = u => {
                const eye = new Vector3(a[0],volume.roofTop-way.h+11.71,a[1]);
                eye.addScaledVector(along,u).addScaledVector(normal,2);
                const ray = new Raycaster(eye,normal.clone().negate());
                return 2-ray.intersectObject(paint)[0].distance;
            };
            for (let i=0; i<pairs; i++) {
                const center = .44+(i+.5)*step;
                assert.ok(depth(center)<.1);
                for (const side of [-1,1]) assert.ok(Math.abs(depth(center+side*step/6)-.145)<.002);
            }
        }
        const glass = group.getObjectByName('doyle:pp-shop').geometry;
        assert.equal(glass.index.count, 12);
        const [x,z] = original[2], dx = original[1][0]-x, dz = original[1][1]-z, w = Math.hypot(dx,dz);
        const ranges = [], p = glass.attributes.position;
        for (let i = 0; i < glass.index.count; i += 6) {
            const corners = Array.from(glass.index.array.slice(i,i+6));
            const offsets = corners.map(j => {
                const X = p.getX(j)-x, Z = p.getZ(j)-z;
                assert.ok(Math.abs((dx*Z - dz*X)/w - .157) < .001);
                return (dx*X + dz*Z)/w;
            });
            const sill = Math.min(...corners.map(j => p.getY(j)));
            assert.ok(Math.abs(sill - (volume.roofTop - way.h + .305)) < .001);
            ranges.push([Math.min(...offsets), Math.max(...offsets)]);
        }
        assert.equal(ranges.length, 2);
        ranges.sort((a,b) => a[0]-b[0]);
        assert.ok(ranges[0][0] > w*.6 && ranges[1][1] < w);
        assert.ok(ranges[1][0] > ranges[0][1] + 1, 'leave the separate door clear');
    } finally {
        visit.dispose();
    }
});
