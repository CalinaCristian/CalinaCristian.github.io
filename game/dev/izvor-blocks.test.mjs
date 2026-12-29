import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { IZVOR_BLOCKS } from '../src/spots/izvor-blocks.js';
import { sourceBuildingProfile } from '../src/spots/source-buildings.js';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const rows = read('../research/izvor-blocks.md').split(/\r?\n/)
    .filter(line => line.startsWith('| ['))
    .map(line => line.split('|').slice(1, -1).map(s => s.trim()));

test('Izvor estimates match the individual RIEVA records and include the ground floor once', () => {
    assert.equal(rows.length, 10);
    assert.deepEqual(Object.keys(IZVOR_BLOCKS).sort(), rows.map(row => row[2]).sort());
    for (const [source, , id, sections, count, metres] of rows) {
        assert.match(source, /\(https:\/\/rieva\.ro\/cladire\/\d+-/);
        const upper = sections.split(' / ').map(s => Number(/^P\+(\d+)E$/.exec(s)?.[1]));
        assert.equal(+count, 1 + Math.max(...upper), id);
        assert.deepEqual(IZVOR_BLOCKS[id], { k: 'apartments', h: +metres, floors: +count }, id);
    }
});

test('Izvor estimates match whole apartment blocks without mapped heights or levels', () => {
    const { buildings } = JSON.parse(read('../data/spots/buc-parliament.json'));
    for (const [, block, id] of rows) {
        const b = buildings.find(item => item.id === id);
        const { k, h } = IZVOR_BLOCKS[id];
        assert.ok(b, id);
        assert.deepEqual([b.name, b.k], ['Bl. ' + block, k], id);
        assert.ok(!b.part && !b.hasParts, id);
        for (const field of ['h', 'lv', 'minH', 'minLv', 'estimatedHeight', 'estimatedLevels'])
            assert.ok(b[field] == null, id + ' ' + field);
        const { profile } = sourceBuildingProfile({ ...b, estimatedHeight: h });
        assert.deepEqual([profile.totalM, profile.heightSource], [h, 'scene massing estimate'], id);
    }
});
