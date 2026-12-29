import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { evidenceURL, outputURL, extract, query, readPacks, render, supplement } from './building-tag-supplement.mjs';
import { BUILDING_TAG_SUPPLEMENT } from '../../game/src/building-tag-supplement.js';

test('the reduced Overpass evidence reproduces every supplement and holds the original tags verbatim', () => {
    const evidence = JSON.parse(fs.readFileSync(evidenceURL, 'utf8'));
    assert.equal(evidence.query, query);
    const {records,counts,rejected} = supplement(readPacks(),evidence);
    assert.deepEqual(records, BUILDING_TAG_SUPPLEMENT);
    assert.equal(render(records), fs.readFileSync(outputURL, 'utf8').replaceAll('\r\n', '\n'));
    assert.deepEqual(rejected, ['bucharest-unirii/w1472246149']);
    assert.equal(counts.bucharest.supplemented, 1003);
    assert.equal(counts.seattle.supplemented, 2);
    assert.equal(counts.bucharest['building unresolved'], 1);
    assert.equal(counts.bucharest['roof unresolved'], 30);
    assert.deepEqual(records['bucharest-floreasca'], {});
    assert.deepEqual(records['seattle-seatac'], {});
    assert.deepEqual(records['bucharest-unirii'].w129321564, { 'building:colour':'#d1d1c9ff', 'roof:colour':'#817f8aff' });
    for (const district of Object.values(records)) for (const [id,tags] of Object.entries(district)) {
        for (const [k,v] of Object.entries(tags)) assert.equal(evidence.entries[id][1][k], v);
    }
});

test('an ID alone, a matching swatch alone or an unrelated nearby alias cannot grant a new colour', () => {
    const pack = {
        city:'sample', proj:{ lat0:0, lon0:0, scale:1, mPerLat:1000, mPerLon:1000 },
        buildingIds:['r1','w1','w2','w3'], buildingFootprints:Array(4).fill([[0,0],[5,0],[5,5],[0,5]]),
        strings:['#abcdef', 'glass'], buildings:Array(4).fill({7:0}), buildingInfo:{3:1},
        buildingRoofProfiles:[{originalOSM:{'roof:color':'red'}}], buildingSourceTags:{r1:{'building:colour':'beige'}},
    };
    const bounds = { minlat:-.005, minlon:0, maxlat:0, maxlon:.005 };
    const original = { type:'relation', id:1, bounds, tags:{ building:'yes', 'roof:colour':'gray', 'building:color':'red', 'building:material':'glass' } };
    const same = { type:'way', id:1, bounds, tags:{ building:'yes', 'building:colour':'#abcdef', name:'Not a material' } };
    const moved = { ...same, id:2, bounds:{ ...bounds, minlon:.003 } };
    const packs = {district:pack};
    const raw = {osm3s:{timestamp_osm_base:'2026-12-28T00:00:00Z'}, elements:[original,same,moved]};
    const evidence = extract(raw, packs);
    assert.throws(() => extract({...raw,remark:'timed out'}, packs), /Incomplete/);
    const {records,rejected} = supplement(packs,evidence);
    assert.deepEqual(rejected,['district/w2']);
    assert.deepEqual(records.district, { w1:{'building:colour':'#abcdef'} });
});
