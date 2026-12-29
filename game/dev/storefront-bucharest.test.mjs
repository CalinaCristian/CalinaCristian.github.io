import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { BUCHAREST_SIGNS } from '../src/storefront-bucharest.js';

const lower = name => name?.toLowerCase();

for (const [district, rows] of Object.entries(BUCHAREST_SIGNS)) {
    test(`${district} sign colours have a mapped business and a photo reference`, () => {
        const data = readDistrictData(new URL(`../data/${district}.bin.gz`, import.meta.url));
        const research = JSON.parse(readFileSync(new URL(`../research/businesses-${district}.json`, import.meta.url), 'utf8'));
        for (const [key, row] of Object.entries(rows)) {
            const { colours, evidence } = row;
            assert.equal(colours.length, 3, 'keep existing lettering');
            for (const c of colours) assert.match(c, /^#[0-9A-F]{6}$/);
            assert.notEqual(colours[0], colours[1]);
            assert.match(evidence, /https:\/\//);
            const id = evidence.match(/^OSM ((?:node|way|relation)\/\d+)\./)?.[1];
            assert.ok(id, key);
            const positions = data.pois.flatMap((p, i) =>
                lower(data.strings[p[4]] || data.strings[p[3]]) === key ? [i] : []);
            assert.ok(positions.length, `no mapped shop for ${key}`);
            assert.ok(positions.some(i => data.poiSources?.[i] === id)
                || research.some(p => p.osm === id && [lower(p.name), lower(p.brand)].includes(key)),
            `no source for ${key} at ${id}`);
            if (!data.brands[key]) assert.equal(row.add, true);
        }
    });
}
