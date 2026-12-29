import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { target, wallTagModule } from './dossier-colours.mjs';
import { WALL_TAGS } from '../../game/src/district-wall-tags.js';
import { applySourceColours } from '../../game/src/building-colours.js';

test('legacy OSM wall tags match a dossier and an identical packed swatch in that district', () => {
    assert.equal(fs.readFileSync(target, 'utf8').replaceAll('\r\n', '\n'), wallTagModule());
    const sky = WALL_TAGS['bucharest-pipera'].w219622660;
    assert.equal(sky, '#3960da');
    assert.equal(WALL_TAGS['bucharest-floreasca']?.w219622660, undefined);
    assert.equal(WALL_TAGS['seattle-bellevue'].w1223091245, '#d4d4d4');
    const b = {};
    applySourceColours(b, null, null, sky);
    assert.equal(b.sourceColour, sky);
    applySourceColours(b, null, { 'building:colour': '#eeeeee' }, sky);
    assert.equal(b.sourceColour, '#eeeeee');
});
