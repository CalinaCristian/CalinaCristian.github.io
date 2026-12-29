import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { NORTH_REVIEW } from '../src/building-review-north.js';
import { BUILDING_REVIEW, applyBuildingReview } from '../src/building-review.js';
import { WALL_TAGS } from '../src/district-wall-tags.js';
import { applySourceColours } from '../src/building-colours.js';

const text = file => readFileSync(new URL('../research/'+file,import.meta.url),'utf8');
const evidence = text('building-review-north.md');
const count = {'bucharest-floreasca':11, 'bucharest-pipera':41, 'bucharest-otopeni':6};
for (const [key,n] of Object.entries(count)) test(key+' reviewed finishes match source footprints, preserve tags and leave geometry intact',()=>{
    const rows = NORTH_REVIEW[key];
    assert.equal(Object.keys(rows).length,n);
    const data = readDistrictData(new URL('../data/'+key+'.bin.gz',import.meta.url));
    const dossier = new Map(JSON.parse(text(key+'.json')).buildings.map(b=>[b.osm,b]));
    const records = Object.keys(rows).map(id=>{
        const i = data.buildingIds.indexOf(id), source = dossier.get(id);
        assert.ok(i >= 0 && source && evidence.includes(id),id);
        assert.ok(!source.building_colour && !WALL_TAGS[key]?.[id],id+' already has a recorded wall colour');
        const row = rows[id], b = data.buildings[i], material = data.strings[data.buildingInfo[i*5+3]];
        assert.equal(BUILDING_REVIEW[key][id]?.colour,row.colour,id+' integrated finish');
        assert.ok(row.note.length>25);
        assert.match(row.colour,/^#[a-f0-9]{6}$/i);
        assert.ok(Object.keys(row).every(k=>['style','colour','note'].includes(k)));
        if (material) assert.ok(!row.style,id+' already has an OSM material');
        if (row.style) assert.equal(data.styles[b[0]],'bloc',id);
        return {sourceId:id,ring:data.buildingFootprints[i],h:b[1]/10,levels:b[6],flags:b[5],material,
            roofProfile:data.buildingRoofProfiles[i],colour:data.strings[b[7]],style:data.styles[b[0]]};
    });
    // Exercise just these rows, independent of the rest of the assembled district table.
    const fixture = 'test-north-'+key;
    BUILDING_REVIEW[fixture]=rows;
    const before = structuredClone(records);
    try {
        const audit = applyBuildingReview({key:fixture,bRecs:records});
        assert.deepEqual(audit.applied,Object.keys(rows));
        for (const [i,b] of records.entries()) {
            const row = rows[b.sourceId];
            assert.deepEqual(b,{...before[i],colour:row.colour,reviewedColour:true,style:row.style||before[i].style});
            applySourceColours(b,{'building:colour':'#432123'},b.roofProfile?.originalOSM);
            assert.equal(b.sourceColour,'#432123');
            assert.equal(b.colour,'#432123');
        }
    } finally { delete BUILDING_REVIEW[fixture]; }
});

test('named projects exclude their neighbours, service buildings and later phases',()=>{
    const rows = NORTH_REVIEW['bucharest-pipera'];
    for (const id of ['w1198250017','w1238689138','w41506373','w757263469','w1289605671','w1453910008']) assert.ok(!rows[id],id);
    const grouped = Object.values(NORTH_REVIEW).flatMap(Object.values);
    assert.equal(grouped.filter(r=>r.style).length,9);
    assert.equal(grouped.filter(r=>grouped.some(other=>r!==other && r.note===other.note)).length,42);
});
