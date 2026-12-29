import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ringArea } from '../src/building-parts.js';
import { spotHeightData } from '../src/spots/wall-review.js';
import { sourceBuildingPlan, sourceRecord } from '../src/spots/source-buildings.js';
import { facadeStoreys } from '../src/spots/facade-finish.js';

const park = JSON.parse(readFileSync(new URL('../data/spots/cismigiu.json', import.meta.url)));
const sites = [
    // OSM way, above-ground total, main façade rows, roof profile
    ['w1158251739', 7, 7, 'flat'],
    ['w163639742', 8, 7, 'mansard'],
    ['w170814776', 6, 5, 'mansard'],
];

test('Cișmigiu counts occupied roof levels once and keeps the OSM rings and dimensions intact', () => {
    const model = spotHeightData(park);
    assert.equal(spotHeightData(model), model);
    const records = sites.map(([id, levels, rows, shape], i) => {
        const raw = park.buildings.find(b => b.id === id), b = model.buildings.find(b => b.id === id);
        assert.equal(b.poly, raw.poly);
        assert.equal(raw.estimatedLevels, undefined);
        assert.deepEqual([b.estimatedLevels, b.reviewedFloors], [levels, rows]);
        for (const key of ['h','lv','roof','roofH','roofTags','estimatedHeight']) assert.equal(b[key], undefined);
        const record = sourceRecord(b, i, { heightAt: () => 0 });
        const p = record.profile;
        assert.deepEqual(p.raw, {});
        assert.equal(p.heightSource, 'scene massing estimate');
        assert.equal(p.shape, shape);
        assert.equal(p.riseM > 0, levels > rows);
        assert.equal(facadeStoreys(p.eavesM, 3.5, rows), rows);
        return record;
    });
    const { volumes, stats } = sourceBuildingPlan(records);
    assert.deepEqual(stats.issues, []);
    assert.equal(volumes.length, sites.length);
    for (const v of volumes) {
        const area = v.visibleRoof.faces.reduce((n, face) =>
            n + Math.abs(ringArea(face.map(([x,,z]) => [x,z]))), 0);
        assert.ok(Math.abs(area - Math.abs(ringArea(v.ring))) < .001, v.source.id);
    }
});

test('Cișmigiu floor counts yield to mapped changes, competing profiles and small building parts', () => {
    for (const [id] of sites) {
        const b = park.buildings.find(row => row.id === id);
        const untouched = (buildings, scene = park.id) => {
            const input = { id: scene, buildings };
            assert.equal(spotHeightData(input), input, id);
        };
        untouched([b], 'buc-old-town');
        for (const patch of [
            { h: 20 }, { lv: 4 }, { minH: 0 }, { minLv: 0 }, { roofH: 1 }, { roof: 'hipped' },
            { roofTags: { 'roof:levels': '1' } }, { estimatedHeight: 18 }, { estimatedRoof: 'flat' },
            { estimatedLevels: 3 }, { reviewedFloors: 4 }, { part: true }, { hasParts: true },
            { holes: [b.poly] }, { k: 'retail' }, { name: 'Other' }, { tourism: 'hostel' },
            { addr: '1 Strada Ostașilor' }, { shop: 'bakery' }, { amenity: 'restaurant' },
            { poly: b.poly.map(([x,z],i) => [x + (i === 3 ? .1 : 0), z]) },
        ]) untouched([{ ...b, ...patch }]);

        // A contained part can be too small to set the extract's hasParts flag.
        const [x,z] = b.poly.reduce(([x,z],[u,v]) => [x+u/b.poly.length, z+v/b.poly.length], [0,0]);
        untouched([b, {id: 'annex', part: true, poly: [[x,z],[x+.5,z],[x+.5,z+.5],[x,z+.5]]}]);
    }
});
