import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Vector3 } from '../vendor/three.module.min.js';
import { loadSpot } from '../src/spots/index.js';
import { hyattSource } from '../src/spots/scenes/seattle-center-hyatt.js';
import { localAssets } from './spot-test-assets.mjs';

const read = () => JSON.parse(readFileSync(new URL('../data/spots/seattle-center.json', import.meta.url)));
const id = 'w359861671';

test('Hyatt fitting requires the surveyed hotel, outline and use', () => {
    const data = read(), b = data.buildings.find(b => b.id === id);
    assert.equal(hyattSource(data), b);
    assert.equal(hyattSource({ ...data, id: 'pike-place' }), undefined);
    for (const change of [{ id: 'w1' }, { h: 25 }, { lv: 6 }, { k: 'commercial' }, { tourism: null },
        { addr: '' }, { part: true }, { holes: [b.poly] }, { poly: b.poly.map(([x,z]) => [x+.1,z]) }]) {
        assert.equal(hyattSource({ ...data, buildings: [{ ...b, ...change }] }), undefined);
    }
    assert.equal(hyattSource({ ...data, pois: [...data.pois, { x: 97, z: 42, shop: 'bakery' }] }), undefined);
});

test('Hyatt keeps its native solid, six upstairs window rows and six real lounge bays', async t => {
    localAssets(t);
    const data = read(), way = hyattSource(data), original = structuredClone(way.poly);
    const visit = await loadSpot('space-needle', null, { data });
    try {
        const b = visit.ctx.extras.buildings;
        assert.ok(b.sourceGeometry.cacheHit && b.geometryCache === data.buildingGeometry);
        const volume = b.geometryCache.volumes.find(v => v.source === id);
        const walls = b.colliders.filter(c => c.sources?.includes(id));
        assert.equal(walls.length, 1);
        assert.equal(walls[0].y1, volume.roofTop);
        assert.deepEqual(walls[0].poly, original);
        assert.deepEqual(way.poly, original);
        const group = visit.scene.getObjectByName('broad-hotel');
        let triangles = 0, meshes = 0;
        group.traverse(m => {
            if (!m.isMesh) return;
            meshes++;
            triangles += m.geometry.index.count / 3;
        });
        t.diagnostic(`Hyatt detail group has ${meshes} meshes, ${triangles} triangles`);
        assert.ok(meshes <= 4 && triangles < 11500);

        function ray(i, x, h) {
            const [ax,az] = original[i], [bx,bz] = original[(i+1)%4];
            const along = new Vector3(bx-ax,0,bz-az).normalize();
            const out = new Vector3(-along.z,0,along.x);
            const eye = new Vector3(ax,volume.roofTop-way.h+h,az).addScaledVector(along,x).addScaledVector(out,2);
            return new Raycaster(eye, out.negate(), 0, 3);
        }
        // Trace the first column above each pavement. The windows should
        // cover the previous flat openings without burying the new blinds.
        for (const [i,x] of [1.5,2.25,1.73,1.95].entries()) {
            for (let row = 0; row < 6; row++) {
                const hit = ray(i,x,4.4+row*3.17).intersectObject(group)[0];
                assert.ok(Math.abs(hit.distance-1.758)<.001);
            }
        }
        const glass = group.getObjectByName('broad-hotel:pp-shop');
        const shops = visit.scene.getObjectByName('osm-buildings:f-shop');
        assert.equal(glass.geometry.index.count, 6*6);
        const fifthLength = Math.hypot(114.4-114.2,75.1-8.6);
        for (const [i,from,to,n,bays] of [[0,.41,35.34,7,[1,2,4,5]], [3,51.28,fifthLength-.42,3,[0,1]]]) {
            for (const bay of bays) {
                const probe = ray(i,from+(bay+.5)*(to-from)/n,1.5);
                const hit = probe.intersectObject(group)[0];
                assert.equal(hit.object.name, glass.name);
                assert.ok(Math.abs(hit.distance-1.842) < .001);
                assert.equal(probe.intersectObject(shops).length, 0);
            }
        }
    } finally {
        visit.dispose();
    }
});
