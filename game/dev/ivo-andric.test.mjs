import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ivoAndricYard } from '../src/spots/scenes/ivo-andric.js';
import { spotHeightData, spotWallData } from '../src/spots/wall-review.js';
import { loadSpot } from '../src/spots/index.js';
import { localAssets } from './spot-test-assets.mjs';

const read = () => JSON.parse(readFileSync(new URL('../data/spots/buc-old-town.json', import.meta.url), 'utf8'));
const id = 'w1071303658';
const house = data => data.buildings.find(b => b.id === id);

test('Ivo Andric 8 drops custom joinery if the source, inventory match or use changes', () => {
    const profile = house(spotHeightData(read()));
    const poly = profile.poly.map(([x,z], i) => [x + (i === 1 ? .1 : 0), z]);
    const omit = (patch, pois = []) => {
        const data = { id: 'buc-old-town', buildings: [{ ...profile, ...patch }], pois };
        ivoAndricYard({ data, skipBuildings: new Set(), ground: { heightAt: () => 0 },
            add: () => assert.fail('stale courtyard on changed building') });
    };
    for (const patch of [{ poly }, { h: 8 }, { lv: 3 }, { part: true }, { hasParts: true },
        { minH: 0 }, { minLv: 0 }, { roof: 'flat' }, { roofH: 2 }, { roofTags: {} },
        { inventoryPin: 4099 }, { estimatedHeight: 7 }, { reviewedFloors: 3 },
        { c: '#aabbcc' }, { shop: 'books' }, { backdrop: false }]) omit(patch);
    omit({}, [{ x: 581, z: -314, amenity: 'cafe' }]);
});

test('The two-storey house keeps a single cached solid and its OSM outline', async t => {
    localAssets(t);
    const data = read(), source = house(data);
    const facade = house(spotWallData(spotHeightData(data)));
    assert.equal(source.k, 'yes');
    assert.equal(source.h, undefined);
    assert.equal(facade.k, 'residential');
    assert.equal(facade.reviewedFloors, 2);
    assert.equal(facade.inventoryPin, 4081);
    assert.equal(facade.c, '#d1b795');
    const visit = await loadSpot('old-town-lipscani', null, { data });
    try {
        const built = visit.ctx.extras.buildings;
        assert.ok(built.sourceGeometry.cacheHit);
        assert.equal(built.geometryCache, data.buildingGeometry);
        const volumes = built.geometryCache.volumes.filter(v => v.source === id);
        assert.equal(volumes.length, 1);
        const { datum, roofTop } = volumes[0];
        assert.ok(Math.abs(roofTop - datum - 9) < .001);
        const solids = built.colliders.filter(c => c.sources?.includes(id));
        assert.equal(solids.length, 1);
        assert.deepEqual(solids[0].poly, source.poly);
        assert.ok(Math.abs(solids[0].y1 - roofTop) < .001);
        const yard = visit.scene.getObjectByName('ivo-andric-yard');
        assert.equal(yard.userData.noFloor, true);
        const meshes = [];
        yard.traverse(o => { if (o.isMesh) meshes.push(o); });
        assert.equal(meshes.length, 1);
        const g = meshes[0].geometry;
        assert.ok((g.index || g.attributes.position).count / 3 < 4500);
    } finally {
        visit.dispose();
    }
});
