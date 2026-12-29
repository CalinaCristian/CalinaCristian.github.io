import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { SEATTLE_SIGNS } from '../src/storefront-seattle.js';

for (const district of ['seattle-bellevue', 'seattle-seatac']) {
    test(district + ' palettes cite the mapped shop or its attached hotel building', () => {
        const pack = readDistrictData(new URL('../data/' + district + '.bin.gz', import.meta.url));
        const shops = JSON.parse(readFileSync(new URL('../research/businesses-' + district + '.json', import.meta.url), 'utf8'));
        const rows = SEATTLE_SIGNS[district];
        for (const [name, row] of Object.entries(rows)) {
            const source = /^OSM ((node|way|relation)\/(\d+))\. /.exec(row.evidence);
            assert.ok(source, name);
            assert.match(row.evidence, /https:\/\/\S+$/, name);
            const poi = pack.pois.find(p => (pack.strings[p[4]] || pack.strings[p[3]] || '').toLowerCase() === name);
            assert.ok(poi, 'no mapped POI named ' + name);
            const [, osm, type, id] = source;
            if (pack.poiKinds[poi[0]] === 'hotel') {
                assert.equal(pack.buildingIds[poi[6]], type[0] + id, name);
            } else {
                const shop = shops.find(s => s.osm === osm);
                assert.equal(shop?.name, pack.strings[poi[3]], name);
                assert.equal((shop.brand || shop.name).toLowerCase(), name);
            }
            assert.equal(row.colours.length, 3, 'preserve the original name for ' + name);
            for (const colour of row.colours) assert.match(colour, /^#[0-9A-F]{6}$/, name);
            assert.notEqual(row.colours[0], row.colours[1], name);
            assert.ok(pack.brands[name] || row.add, name);
        }
    });
}

test('a photographed sign stays in its district', () => {
    const bellevue = SEATTLE_SIGNS['seattle-bellevue'];
    const seatac = SEATTLE_SIGNS['seattle-seatac'];
    assert.ok(seatac['13 coins']);
    assert.equal(bellevue['13 coins'], undefined); // another location, different frontage
    assert.ok(bellevue.coco);
    assert.equal(seatac.coco, undefined);
});
