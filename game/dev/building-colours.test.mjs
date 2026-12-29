import test from 'node:test';
import assert from 'node:assert/strict';
import { applySourceColours, buildingColour, retainWayColours } from '../src/building-colours.js';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { BUILDING_TAG_SUPPLEMENT } from '../src/building-tag-supplement.js';

test('literal supplements restore lost swatch provenance without replacing a retained OSM colour', () => {
    const tags = BUILDING_TAG_SUPPLEMENT['bucharest-unirii'].w129321564;
    const b = { colour:'#abc456', reviewedColour:true, roofColour:'#ffaaaa' };
    applySourceColours(b, null, null, '', tags);
    assert.deepEqual(b, { colour:'#d1d1c9', sourceColour:'#d1d1c9', roofColour:'#817f8a', sourceRoofColour:'#817f8a' });
    applySourceColours(b, { 'building:color':'#123456' }, { 'roof:colour':'#fecc99' }, '#cde000', tags);
    assert.equal(b.sourceColour, '#123456');
    assert.equal(b.sourceRoofColour, '#fecc99');
    applySourceColours(b, null, null, '#cde000', tags);
    assert.equal(b.sourceColour, '#cde000');
    assert.equal(b.sourceRoofColour, '#817f8a');
    const custom = { colour:'#e23445', reviewedColour:true, roofColour:'#123abc' };
    const keep = { ...custom };
    applySourceColours(custom, null, null, '', { 'building:colour':'white and purple', 'roof:colour':'clear', material:'metal' });
    assert.deepEqual(custom, keep);
});

test('OSM colour spellings, names and opaque hex use the same palette in packs and at runtime', () => {
    assert.equal(buildingColour({ 'building:color': '  #DeE1E6FF ; white' }, 'building'), '#dee1e6');
    assert.equal(buildingColour({ 'building:colour': '#AbC', 'building:color': 'red' }, 'building'), '#aabbcc');
    assert.equal(buildingColour({ 'roof:colour': '?', 'roof:color': 'Light gray' }, 'roof'), '#c9c8c3');
    for (const value of ['#abc12300', '#1234567', '#abcdef88', 'constructor', 'unknown']) {
        assert.equal(buildingColour({ 'roof:colour': value }, 'roof'), '');
    }
});

test('verified colours take precedence per surface, leaving unrelated reviews and estimates alone', () => {
    const reviewed = { colour: '#114455', reviewedColour: true, roofColour: '#770000' };
    const b = { ...reviewed };
    applySourceColours(b, { 'building:material': 'brick' }, { 'roof:material': 'metal' });
    assert.deepEqual(b, reviewed);
    applySourceColours(b, undefined, { 'roof:color': 'silver' });
    assert.deepEqual(b, { ...reviewed, roofColour: '#b8bcc0', sourceRoofColour: '#b8bcc0' });
    applySourceColours(b, { 'building:colour': '#ffdeaf' }, { 'building:colour': '#cc0000' });
    assert.equal(b.colour, '#ffdeaf');
    assert.equal(b.sourceColour, b.colour);
    assert.equal(b.reviewedColour, undefined);
});

test('future way profiles retain original colours and dimensions without admitting research estimates', () => {
    const way = { raw: { height: '16' } };
    retainWayColours(way, { height: '16', 'building:color': '#def', 'roof:colour': 'brown' });
    assert.deepEqual(way.originalOSM, { height: '16', 'building:color': '#def', 'roof:colour': 'brown' });
    assert.deepEqual(way.raw, { height: '16' });
    const enriched = { raw: { height: '10' }, originalOSM: { 'building:levels': '3' } };
    retainWayColours(enriched, { __originalTags: { 'building:colour': 'red' }, 'building:colour': 'red', 'roof:colour': 'brown' });
    assert.deepEqual(enriched.originalOSM, { 'building:levels': '3', 'building:colour': 'red' });
    const estimate = { raw: {} };
    retainWayColours(estimate, { __originalTags: {}, 'roof:colour': 'green' });
    assert.equal(estimate.originalOSM, undefined);
});

test('Unirii recovers the DGAS relation and a way roof directly from bundled OSM tags', () => {
    const data = readDistrictData(new URL('../data/bucharest-unirii.bin.gz', import.meta.url));
    function source(id) {
        const i = data.buildingIds.indexOf(id);
        assert.ok(i >= 0, id);
        const row = data.buildings[i];
        const b = { colour: data.strings[row[7]], roofColour: data.strings[row[8]] };
        applySourceColours(b, data.buildingSourceTags?.[id], data.buildingRoofProfiles?.[i]?.originalOSM);
        return b;
    }
    const dgas = source('r2192278');
    assert.equal(dgas.colour, '#dee1e6');
    assert.equal(dgas.roofColour, '#c83737');
    assert.equal(dgas.sourceColour, dgas.colour);
    assert.equal(dgas.sourceRoofColour, dgas.roofColour);
    assert.equal(source('w164369112').sourceRoofColour, '#a0892c');
    const manuc = source('r19803024');
    assert.equal(manuc.sourceColour, '#f2f0ea');
    assert.equal(manuc.sourceRoofColour, '#7b5a43');
});
