import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadSpot } from '../src/spots/index.js';
import { localAssets } from './spot-test-assets.mjs';

const SILO = 'w232079818';
const PIKE = new URL('../data/spots/pike-place.json', import.meta.url);

test('Pike Place retires only the Western Ave silo on fresh and cached assembly', async t => {
    localAssets(t);
    let plan;
    for (const warm of [false, true]) {
        const data = JSON.parse(readFileSync(PIKE));
        data.buildingGeometry = plan;
        const spot = await loadSpot('pike-place', null, { data });
        try {
            const { ctx } = spot, { buildings: B, sourceContext: city } = ctx.extras;
            const stats = B.sourceGeometry;
            assert.equal(stats.cacheHit, warm);
            if (warm) assert.equal(B.geometryCache, plan);
            plan = B.geometryCache;
            assert.deepEqual(stats.retiredSourceIds, [SILO]);
            assert.equal(stats.retiredVolumes, 1);
            assert.equal(plan.volumes.filter(v => v.source === SILO).length, 1, 'source retained in cache');
            assert.ok(!stats.assemblies.some(a => a.source === SILO || a.parts.includes(SILO)), 'isolated volume');
            assert.deepEqual(B.sourceMembers.map(m => m.source), plan.volumes.map(v => v.source).filter(id => id !== SILO));
            assert.ok(city.nativeIds.has(SILO) && city.modelOmitIds.has(SILO) && city.visualOmitIds.has(SILO));
            assert.ok(!city.renderedSourceIds.includes(SILO));
            assert.ok(!ctx.colliders.some(c => c.source === SILO || c.sources?.includes(SILO)));
            const local = ctx.data.buildings.find(b => b.id === SILO).poly;
            const far = city.localData.buildings.find(b => b.id === SILO).poly;
            assert.ok(!ctx.painter.ops.some(o => o.poly === local || o.poly === far));
            assert.ok(!city.surfaceOps.some(o => o.poly === far));
            for (const id of ['w140628794', 'w363197073']) {
                assert.ok(B.sourceMembers.some(m => m.source === id), id);
                assert.ok(B.colliders.some(c => c.sources.includes(id)), id);
            }
        } finally {
            spot.dispose();
        }
    }
});
