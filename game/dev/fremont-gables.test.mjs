import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Vector3 } from '../vendor/three.module.min.js';
import { loadSpot } from '../src/spots/index.js';
import { spotHeightData } from '../src/spots/wall-review.js';
import { distPolyline } from '../src/spots/kit.js';
import { roadWidth } from '../src/spots/osm.js';
import { north36Gables } from '../src/spots/scenes/fremont-gables.js';
import { localAssets } from './spot-test-assets.mjs';

const read = () => JSON.parse(readFileSync(new URL('../data/spots/fremont-troll.json', import.meta.url)));
const fronts = [
    ['w234934683', 0, .785, 6, .62],
    ['w234934652', 2, .73, 8, 1.1],
    ['w234934553', 10, .73, 7.75, 1.21],
];

test('North 36th details yield to new OSM tags, addresses and front edges', () => {
    const data = spotHeightData(read());
    for (const [id, edge] of fronts) {
        const b = data.buildings.find(r => r.id === id);
        for (const change of [{ h: 8 }, { lv: 2 }, { part: true }, { roof: 'flat' }, { shop: 'bakery' },
            { amenity: 'cafe' }, { addr: '1 Main St' }, { estimatedHeight: 9 },
            { poly: b.poly.map(([x, z], i) => i === edge ? [x, z + .1] : [x, z]) }]) {
            north36Gables({
                data: { id: data.id, buildings: [{ ...b, ...change }], ways: [] },
                extras: { buildings: { sourceMembers: [{ source: id }] } },
                add: () => assert.fail('stale detail on ' + id),
            });
        }
    }
});

test('North 36th has closed native gables, street-facing entries and walkable pavement', async t => {
    localAssets(t);
    const data = read();
    const visit = await loadSpot(data.id, null, { data });
    try {
        const { ctx } = visit, B = ctx.extras.buildings;
        const group = visit.scene.getObjectByName('north-36th-gables');
        assert.ok(group && group.children.length <= 4);
        group.updateMatrixWorld(true);
        let tris = 0;
        for (const { geometry: g } of group.children) {
            tris += g.index.count / 3;
            for (const a of Object.values(g.attributes)) assert.ok(a.array.every(Number.isFinite));
        }
        assert.ok(tris < 6000, tris + ' triangles');
        const street = data.ways.find(w => w.id === 'w980382192');
        const details = ctx.colliders.filter(c => c.detail === 'porch' || c.detail === 'bay');
        assert.equal(details.length, 4);
        assert.equal(details.find(c => c.detail === 'bay').source, fronts[0][0]);
        for (const c of details) {
            assert.ok(c.y1 > c.y0 && c.hw > 0 && c.hd > 0);
            const clearance = distPolyline(c.x, c.z, street.pts).d - roadWidth(street) / 2 - c.r;
            assert.ok(clearance > 2, 'pavement at ' + c.source);
        }
        for (const [id, edge, door, height, step] of fronts) {
            const shell = B.sourceMembers.find(m => m.source === id);
            const b = ctx.data.buildings.find(r => r.id === id);
            assert.deepEqual([b.estimatedRoof, b.estimatedHeight], ['gabled', height]);
            assert.ok(B.colliders.some(c => c.sources?.includes(id) && Math.abs(c.y1 - shell.top) < .001));
            const [x, z] = b.poly[edge], [x1, z1] = b.poly[(edge + b.poly.length - 1) % b.poly.length];
            const width = Math.hypot(x1 - x, z1 - z), u = (x1 - x) / width, v = (z1 - z) / width;
            const landing = details.find(c => c.source === id && c.detail === 'porch');
            assert.ok(Math.abs((landing.x - x) * u + (landing.z - z) * v - door * width) < .001);
            const threshold = shell.top - height + step;
            const ray = new Raycaster(new Vector3(x + door * (x1 - x) - 6 * v, threshold + 1.57,
                z + door * (z1 - z) + 6 * u), new Vector3(v, 0, -u));
            const [hit] = ray.intersectObject(group, true);
            assert.equal(hit?.object.name, 'north-36th-gables:darkglass', id);
            assert.ok(hit.distance > 5.7 && hit.distance < 5.8);
        }
    } finally { visit.dispose(); }
});
