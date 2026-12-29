import test from 'node:test';
import assert from 'node:assert/strict';
import { sameFascia } from '../src/facade-sign-layout.js';
import { SignAtlas } from '../src/world-materials.js';
import { reviewBrands } from '../src/brand-review.js';

test('separate tenants of mapped buildings keep separate names in both cities', () => {
    for (const pair of [
        ['SEATAC Coffee & Deli', 'SEATAC Airport Grocery'],
        ['SEATAC Coffee & Deli', 'SeaTac Spine & Wellness'],
        ['Dristor Exchange', 'Dristor Kebab Apaca'],
        ['Art Implant', 'Art Estetic'],
        ['Carrefour România', 'Carrefour Express'],
        ['Mega', 'Megaron'],
    ]) assert.equal(sameFascia(...pair), false);
    assert.equal(sameFascia('POKE HOUSE', 'Poke House Floreasca'), true);
    assert.equal(sameFascia('Cărturești', 'Carturesti'), true);
    assert.equal(sameFascia(' ', ' '), false);
});

test('only local signs adopt the new palette and existing sign text stays intact', () => {
    const pack = { coco: ['#000000', '#FFFFFF', null, 'CoCo'] };
    const out = reviewBrands('seattle-bellevue', pack);
    assert.deepEqual(out.coco, ['#D5520D', '#FFFFFF', '#FFFFFF', 'CoCo']);
    assert.equal(pack.coco[0], '#000000');
    assert.equal(reviewBrands('bucharest-pipera', pack).coco[0], '#000000');
    assert.equal(reviewBrands('bucharest-floreasca', { dona: [] }).dona[3], 'Farmacia DONA');
});

test('fascia letters retain their proportions for short names and two-line boards', () => {
    const atlas = new SignAtlas();
    const ctx = { fillRect() {}, fillText() {}, measureText(t) { return { width: t.length * Number(this.font.split(' ')[1].slice(0, -2)) * 0.6 }; } };
    atlas.pages.push({ ctx, n: 0 });
    for (const text of ['M', 'Froo', 'SEATAC Coffee & Deli']) {
        const cell = atlas.get(text, '#123456', '#ffffff', null, false, true);
        assert.ok(Math.abs((cell.u1 - cell.u0) / (cell.v1 - cell.v0) - cell.aspect) < 1e-10);
    }
    assert.equal(atlas.pages.length, 1);
});
