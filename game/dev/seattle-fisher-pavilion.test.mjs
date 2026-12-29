import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Vector3 } from '../vendor/three.module.min.js';
import { loadSpot } from '../src/spots/index.js';
import { insideInterior } from '../src/spots/precip-shelter.js';
import { collide } from '../src/spots/walker.js';
import { localAssets } from './spot-test-assets.mjs';

test('Fisher Pavilion has a street-level roof and five recessed doors facing the lower lawn', async t => {
    localAssets(t);
    const data = JSON.parse(readFileSync(new URL('../data/spots/seattle-center.json', import.meta.url)));
    const ids = ['w394955902', 'w1220369177', 'w1220369181'];
    const rings = ids.map(id => structuredClone(data.buildings.find(b => b.id === id).poly));
    const visit = await loadSpot('space-needle', null, { data });
    try {
        const { ctx } = visit, { ground } = ctx, { buildings, sourceContext, interiors } = ctx.extras;
        const pavilion = visit.scene.getObjectByName('fisher-pavilion');
        pavilion.updateMatrixWorld(true);
        assert.deepEqual(pavilion.userData.sourceIds, ids);
        for (const [i, id] of ids.entries()) {
            const deck = ground.surfaces.find(s => s.source === id);
            assert.deepEqual(deck.poly, rings[i]);
            assert.ok(!buildings.sourceMembers.some(m => m.source === id));
            assert.ok(!sourceContext.renderedSourceIds.includes(id));
            assert.ok(sourceContext.modelOmitIds.has(id) && sourceContext.visualOmitIds.has(id));
        }
        for (const id of ['w231764943', 'w1220369176']) assert.ok(buildings.sourceMembers.some(m => m.source === id));

        const ray = (x, y, z, dy, dz) => new Raycaster(new Vector3(x, y, z), new Vector3(0, dy, dz)).intersectObject(pavilion)[0];
        const hit = (x, z, y) => collide(visit.colliders, x, z, .3, y + .2);
        // Follow two routes over the deck, including one that crosses the intermediate tread.
        for (const x of [-218, -221.3]) {
            let y = ground.terrainHeightAt(x, -46);
            for (let z = -46; z >= -86; z -= .125) {
                const next = ground.groundAt(x, z, y);
                assert.ok(Math.abs(next - y) < .35 && !hit(x, z, next), `blocked at ${x},${z}`);
                if (z < -56) assert.ok(Math.abs(ray(x, 15, z, -1, 0).point.y - next) < .001);
                y = next;
            }
            assert.ok(hit(x, -86.45, y), 'north guard stops a walker on the roof');
        }
        // On the same plan coordinates at lawn grade, the guard must be overhead.
        for (const x of [-232, -226.5, -218, -210, -203]) {
            const y = ground.groundAt(x, -85.5, -1);
            assert.ok(!hit(x, -86.45, y) && !hit(x, -85.5, y));
            assert.ok(insideInterior(interiors, x, y + 1.65, -85.5));
            const clear = ray(x, y, -85.5, 1, 0).point.y - y;
            assert.ok(clear > 5.1 && clear < 5.9);
            const door = ray(x, y + 1.65, -89, 0, 1);
            assert.equal(door.object.name, 'fisher-pavilion:darkglass');
            assert.ok(hit(x, door.point.z, y));
        }
    } finally {
        visit.dispose();
    }
});
