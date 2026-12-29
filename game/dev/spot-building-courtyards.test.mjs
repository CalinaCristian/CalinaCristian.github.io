import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { convert } from '../src/spots/tools/fetch-buc.mjs';
import { compactBuilding, projector } from '../src/spots/tools/build-data.mjs';
import { sourceRecord } from '../src/spots/source-buildings.js';

const town = JSON.parse(readFileSync(new URL('../data/spots/buc-old-town.json', import.meta.url)));
const P = projector(town.origin.lat, town.origin.lon);
const core = { s: 44, n: 45, w: 26, e: 27 };
const palace = town.buildings.find(b => b.id === 'r14862831_0');
const curved = town.buildings.find(b => b.id === 'r14862831_1');
const dome = town.buildings.find(b => b.id === 'w1159208931');

function member(ref, role, poly) {
    const geometry = [...poly, poly[0]].map(([x,z]) => {
        const [lat,lon] = P.ll(x,z);
        return { lat, lon };
    });
    return { type: 'way', ref, role, geometry };
}

test('Palatul Nifon retains both outlines, the two actual courts and the separately mapped dome', () => {
    // OSM relation 14862831 v6. The second outer is also way 1159208931,
    // an independently tagged domed part. No courtyard is under the dome.
    assert.deepEqual(palace.holes.map(h => h.length), [7,7]);
    assert.equal(palace.poly.length, 32);
    assert.equal(curved.poly.length, 17);
    assert.equal(curved.holes, undefined);
    assert.deepEqual(curved.poly, dome.poly);
    assert.equal(dome.part, true);
    assert.equal(dome.roof, 'dome');
    const records = [palace, curved, dome].map((b,i) => sourceRecord(b, i, { heightAt: () => 0 }));
    assert.deepEqual(records.map(r => r.holes.length), [2,0,0]);
    assert.deepEqual(records.map(r => r.source.id), ['r14862831_0','r14862831_1','w1159208931']);
});

test('Old Town relation ownership survives fresh extraction and legacy cached imports', () => {
    const members = [
        member(1111594373, 'outer', palace.poly),
        member(1111594374, 'inner', palace.holes[0]),
        member(1111594375, 'inner', palace.holes[1]),
        member(1159208931, 'outer', dome.poly),
    ];
    const relation = { type:'relation', id:14862831, tags:{ type:'multipolygon', building:'yes' }, members };
    const { buildings } = convert({ elements:[relation] }, { core }, 'buc-old-town');
    assert.deepEqual(buildings.map(b => b.id), [palace.id, curved.id]);
    assert.equal(buildings[0].holes.length, 2);
    assert.equal(buildings[1].holes, undefined);
    assert.deepEqual(compactBuilding(buildings[0], P).holes, palace.holes);
    const stale = { ...buildings[1], holes:buildings[0].holes };
    assert.equal(compactBuilding(stale, P).holes, undefined);
    assert.deepEqual(compactBuilding(stale, P).poly, dome.poly);
    assert.equal(stale.holes.length, 2);
});

test('Two separated wings each keep only their own court, even with overlapping bounds', () => {
    const members = [
        member(1, 'outer', [[0,0],[12,0],[12,4],[4,4],[4,12],[0,12]]),
        member(2, 'outer', [[6,6],[11,6],[11,11],[6,11]]),
        member(3, 'inner', [[7,7],[8,9],[9,8]]),
        member(4, 'inner', [[0,12],[1,10],[2,11]]),
    ];
    const relation = { type:'relation', id:123, tags:{ type:'multipolygon', 'building:part':'yes' }, members };
    const rows = convert({ elements:[relation] }, { core }, 'fixture').buildings.map(b => compactBuilding(b,P));
    assert.deepEqual(rows.map(b => b.holes), [[[[0,12],[1,10],[2,11]]], [[[7,7],[8,9],[9,8]]]]);
});
