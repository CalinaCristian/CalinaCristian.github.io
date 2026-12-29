import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Vector3 } from '../vendor/three.module.min.js';
import { prepareSmardan } from '../src/spots/scenes/smardan-fronts.js';
import { spotHeightData } from '../src/spots/wall-review.js';
import { loadSpot } from '../src/spots/index.js';
import { localAssets } from './spot-test-assets.mjs';

const read = () => JSON.parse(readFileSync(new URL('../data/spots/buc-old-town.json', import.meta.url), 'utf8'));
const heights = { w1560544910: 12, w1560544911: 13, w1560544915: 13, w1553990624: 13 };

test('Smârdan fronts retire independently on source changes and the screen yields to shops', () => {
    const data = spotHeightData(read());
    for (const id of Object.keys(heights)) {
        const b = data.buildings.find(x => x.id === id);
        const poly = b.poly.map(([x,z],i) => [x + (i === 1 ? .1 : 0), z]);
        const omit = (patch, pois = []) => {
            const ctx = { data: { buildings: [{ ...b, ...patch }], pois }, skipBuildings: new Set(),
                add: () => assert.fail('stale elevation for ' + id) };
            assert.equal(prepareSmardan(ctx).fitted.size, 0);
        };
        for (const patch of [{ poly }, { h: 8 }, { lv: 3 }, { part: true }, { hasParts: true },
            { minH: 0 }, { minLv: 0 }, { roof: 'flat' }, { roofH: 2 }, { roofTags: {} },
            { estimatedHeight: 2 }, { inventoryPin: 9999 }, { reviewedFloors: 6 }, { c: '#aabbcc' }]) omit(patch);
        if (id === 'w1560544911') omit({}, [{ x: 29, z: -28, shop: 'books' }]);
    }
});

test('Smârdan repositions only existing signs for POIs still inside the corresponding footprint', () => {
    const data = spotHeightData(read());
    const boards = data.pois.filter(p => ['n1416513554', 'n10775973110'].includes(p.id))
        .map(p => ({ source: p.id, text: p.name }));
    assert.equal(boards.length, 2);
    const place = pois => {
        const ctx = { data: { ...data, pois }, ground: { heightAt: () => 0 }, skipBuildings: new Set(),
            add: group => group.traverse(o => o.geometry?.dispose()) };
        const placed = boards.map(b => ({ ...b }));
        prepareSmardan(ctx).finish(placed);
        return placed;
    };
    const positioned = place(data.pois);
    assert.equal(positioned.length, boards.length);
    for (const [i, b] of positioned.entries()) {
        assert.equal(b.text, boards[i].text);
        assert.ok(b.x > 26 && b.x < 27.5 && b.y > 3.5 && b.y < 4.1);
    }
    assert.deepEqual(place(data.pois.map(p => ({ ...p, x: 0 }))), boards);
});

test('Old Town keeps cached volumes and open shop glazing behind a single Smârdan trim batch', async t => {
    localAssets(t);
    const data = read(), visit = await loadSpot('old-town-lipscani', null, { data });
    try {
        const built = visit.ctx.extras.buildings;
        assert.ok(built.sourceGeometry.cacheHit);
        assert.ok(built.geometryCache === data.buildingGeometry);
        const group = visit.scene.getObjectByName('smardan-facades');
        assert.deepEqual(new Set(group.userData.fronts), new Set(Object.keys(heights)));
        assert.equal(group.userData.noFloor, true);
        const meshes = [];
        group.traverse(o => { if (o.isMesh) meshes.push(o); });
        assert.equal(meshes.length, 1);
        const geo = meshes[0].geometry;
        assert.ok((geo.index || geo.attributes.position).count / 3 < 10000);
        for (const [id, h] of Object.entries(heights)) {
            const vols = data.buildingGeometry.volumes.filter(v => v.source === id);
            assert.equal(vols.length, 1);
            const { datum, roofTop } = vols[0];
            assert.ok(Math.abs(roofTop - datum - h) < .001);
            assert.ok(built.colliders.some(c => c.sources?.includes(id) && Math.abs(c.y1 - roofTop) < .001));
        }
        group.updateMatrixWorld(true);
        const hit = (z, y) => new Raycaster(new Vector3(19,y,z), new Vector3(1,0,0), 0, 10).intersectObject(group);
        for (const z of [-43.6, -28.3, -24.5, -20.7, -6]) assert.ok(hit(z,6).length, 'upper floor at ' + z);
        for (const z of [-43, -24, -20, -6]) assert.equal(hit(z,1.6).length, 0, 'shop at ' + z);
        assert.ok(hit(-28,1.6).length, 'construction hoarding at no. 21');
    } finally {
        visit.dispose();
    }
});
