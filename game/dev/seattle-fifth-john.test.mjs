import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadSpot } from '../src/spots/index.js';
import { inPoly, distPolyline } from '../src/spots/kit.js';
import { indexShopTenants, visitShopBays } from '../src/spots/shop-pane.js';
import { localAssets } from './spot-test-assets.mjs';

const file = new URL('../data/spots/seattle-center.json', import.meta.url);
const removed = ['w231714830', 'w1125131333', 'w1125131334'];
const retained = ['w231714824', 'w231714831', 'w231714825'];

test('Fifth and John clears the three former volumes, preserving their neighbours on cached and fresh loads', async t => {
    localAssets(t);
    for (const warm of [true, false]) {
        const data = JSON.parse(readFileSync(file));
        if (!warm) delete data.buildingGeometry;
        const shipped = data.buildingGeometry;
        const visit = await loadSpot('space-needle', null, { data });
        try {
            const { ctx } = visit;
            const { buildings: B, sourceContext: city, mixedShops } = ctx.extras;
            const stats = B.sourceGeometry, plan = B.geometryCache;
            assert.equal(stats.cacheHit, warm);
            if (warm) assert.ok(plan === shipped);
            assert.deepEqual(stats.retiredSourceIds, removed);
            assert.equal(stats.retiredVolumes, removed.length);
            assert.deepEqual(B.sourceMembers.map(m => m.source), plan.volumes.map(v => v.source).filter(id => !removed.includes(id)));
            const tenants = indexShopTenants(ctx.data), bays = visitShopBays(ctx, tenants);
            for (const id of removed) {
                assert.equal(plan.volumes.filter(v => v.source === id).length, 1, id);
                assert.ok(!stats.assemblies.some(a => a.source === id || a.parts.includes(id)), id);
                assert.ok(city.nativeIds.has(id) && city.modelOmitIds.has(id) && city.visualOmitIds.has(id), id);
                assert.ok(!city.renderedSourceIds.includes(id), id);
                assert.ok(!ctx.colliders.some(c => c.source === id || c.sources?.includes(id)), id);
                const local = ctx.data.buildings.find(b => b.id === id).poly;
                const far = city.localData.buildings.find(b => b.id === id).poly;
                assert.ok(!ctx.painter.ops.some(o => o.poly === local || o.poly === far), id);
                assert.ok(!city.surfaceOps.some(o => o.poly === far), id);
                const ring = [...local, local[0]];
                const onSite = ({ x, z }) => inPoly(x, z, local) || distPolyline(x, z, ring).d < .25;
                assert.ok(!ctx.data.pois.some(onSite), id);
                assert.ok(!tenants.tenants.some(t => t.hosts.some(b => b.id === id)), id);
                assert.ok(!mixedShops.some(s => s.source === id || onSite(s)), id);
                assert.ok(!bays.some(onSite), id);
            }
            for (const id of retained) {
                assert.ok(B.sourceMembers.some(m => m.source === id), id);
                assert.ok(B.colliders.some(c => c.sources.includes(id)), id);
            }
        } finally {
            visit.dispose();
        }
    }
});
