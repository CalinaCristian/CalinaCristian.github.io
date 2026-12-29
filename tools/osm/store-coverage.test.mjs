import test from 'node:test';
import assert from 'node:assert/strict';
import { auditStores } from './store-coverage.mjs';
import { reviewCSV } from './facade-coverage.mjs';

test('both cities retain exact IDs and separate legacy leads from proven store matches', () => {
    const { rows, report } = auditStores();
    assert.equal(Object.keys(report.districts).length, 8);
    assert.equal(report.all.pois, report.bucharest.pois + report.seattle.pois);
    assert.equal(rows.length, report.all.pois + report.all.unmatched_research);
    const books = rows.find(r => r.osm_id === 'node/1768905825' && r.label_check);
    assert.equal(books.name, 'Librarul Dulimex');
    assert.equal(books.historical_game_field, 'missing');
    assert.equal(books.osm_url, 'https://www.openstreetmap.org/node/1768905825');
    assert.ok(rows.some(r => r.possible_idless_poi_index && r.poi_index == null && !r.label_check));
    assert.ok(rows.filter(r => !r.osm_id).every(r => !r.osm_url));
    assert.ok(rows.some(r => r.kind === 'shop' && r.unit_sign_gate === 'upper floor excluded'));
    assert.ok(rows.some(r => r.unit_sign_gate === 'ATM excluded'));
    const seattle = rows.find(r => r.district.startsWith('seattle-') && r.kind === 'shop');
    assert.match(reviewCSV([seattle]), /,"-122\.\d+"/);
});
