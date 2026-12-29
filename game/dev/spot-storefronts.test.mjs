import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { businesses, marketSignStyle } from '../src/spots/scenes/pike-place-shops.js';
import { poiSigns } from '../src/spots/buc-streetscape.js';
import { Ground } from '../src/spots/ground.js';

function load(spot) {
    return JSON.parse(readFileSync(new URL('../data/spots/' + spot + '.json', import.meta.url), 'utf8'));
}

test('Pike Place lettering follows the mapped node and the matching business only', () => {
    const shops = businesses(load('pike-place'));
    for (const [id, label, bg, font] of [
        ['n2169065768', 'SALT & STRAW', '#213739', /Georgia/],
        ['n2397461025', 'SEATTLE CUTLERY', '#eee6d6', /Arial Narrow/],
    ]) {
        const shop = shops.find(b => b.id === id);
        const style = marketSignStyle(shop);
        assert.equal(style.text, label);
        assert.equal(style.bg, bg);
        assert.match(style.font(24), font);
        assert.notEqual(marketSignStyle({ ...shop, name: 'Another shop' }).bg, bg);
        assert.notEqual(marketSignStyle({ ...shop, id: 'elsewhere' }).bg, bg);
    }
    assert.ok(!shops.some(b => b.id === 'n2169065769')); // deleted Subway
});

test('Old Town photo colours preserve the venue text, placement and neighbouring signs', () => {
    const data = load('buc-old-town'), ground = new Ground(data.terrain);
    const run = pois => poiSigns({ data: { ...data, pois }, ground }, { seed: 9, streets: data.ways.filter(w =>
        ['pedestrian', 'living_street', 'residential', 'tertiary'].includes(w.k) && !w.tunnel && w.pts.length > 1) }).signs;
    const ids = ['n1731040881', 'n4659051792', 'n1656755038'];
    const pois = ids.map(id => data.pois.find(p => p.id === id));
    const after = run(pois);
    const before = run(pois.map((p, i) => i < 2 ? { ...p, id: 'unreviewed' + i } : p));
    assert.equal(after.length, 3);
    assert.deepEqual(after.slice(0, 2).map(s => [s.source, s.text, s.bg]), [
        ['n1731040881', 'Dristor Kebap', '#f8d43a'], ['n4659051792', 'The Urbanist', '#242321'],
    ]);
    const placements = signs => signs.map(s => [s.text, s.x, s.y, s.z, s.yaw, s.w, s.h]);
    assert.deepEqual(placements(after), placements(before));
    assert.deepEqual(after[2], before[2]);
});
