import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { BUCHAREST_FACADES, bucharestFacade } from '../src/bucharest-facades.js';
import { MeshBuilder, rgb } from '../src/geobuild.js';
import { PALETTES, ROOF_COL, TILE_GRID } from '../src/world-shared.js';
import { buildExtrusion } from '../src/world-extrusion.js';
import { materialFinish } from '../src/facade-materials.js';

test('each researched finish matches an actual district way, its mapped building use and tagged levels', () => {
    for (const [district, table] of Object.entries(BUCHAREST_FACADES)) {
        const data = readDistrictData(new URL('../data/bucharest-' + district + '.bin.gz', import.meta.url));
        for (const [id, row] of Object.entries(table)) {
            const i = data.buildingIds.indexOf(id);
            assert.ok(i >= 0, district + ' ' + id);
            const metadata = data.buildingInfo.slice(5 * i, 5 * i + 5);
            const b = { type: data.strings[metadata[0]], levels: data.buildings[i][6], material: data.strings[metadata[3]] };
            assert.equal(Number(data.buildingRoofProfiles[i].originalOSM['building:levels']), row.levels, id);
            assert.equal(bucharestFacade(district, id, b, data.buildingSourceTags[id]), row, id);
            assert.equal(TILE_GRID[row.tile][1], 2, id);
        }
    }
});

test('an unreviewed neighbour, a changed record or a factual finish wins over the type estimate', () => {
    const b = { type: 'dormitory', levels: 6 };
    assert.equal(bucharestFacade('grozavesti', 'w153452091', b), null); // P24
    for (const changed of [{ type: 'office' }, { levels: 5 }, { material: 'brick' }, { reviewedColour: true },
        { sourceColour: '#222222' }, { spec: { flags: 4 } }]) {
        assert.equal(bucharestFacade('grozavesti', 'w153452104', { ...b, ...changed }), null);
    }
    for (const key of ['building:colour', 'building:material', 'facade:material', 'building:facade']) {
        assert.equal(bucharestFacade('grozavesti', 'w153452104', b, { [key]: 'mapped' }), null);
    }
});

// Exercise the real wall emitter on an outlined courtyard, with no near-detail or sign passes.
function courtyard(extra = {}, city = 'bucharest', id = 'w153452104') {
    const b = { i: 0, c: [6, 6], x0: 0, x1: 12, z0: 0, z1: 12, h: 17.4, minH: 0, area: 128, assembly: true,
        ring: [[0, 0], [12, 0], [12, 12], [0, 12]], holes: [[[4, 4], [4, 8], [8, 8], [8, 4]]],
        type: 'dormitory', levels: 6, roof: 'flat', style: 'bloc', colour: '#d9d2c3', ...extra };
    const solid = new MeshBuilder(true), roof = new MeshBuilder(), collision = [];
    buildExtrusion({ bRecs: [b], wallTris: 0, cellOf: () => ({ solid, roof }), carParkOutlines: [], collision,
        city: { id: city }, distId: 'grozavesti', data: { buildingIds: [id] }, palette: PALETTES.RO, roofCols: ROOF_COL.RO });
    const result = { tile: solid.t[0], colour: [...solid.c.slice(0, 3)], v: solid.u[5], positions: solid.p.slice(0, solid.vc * 3),
        indices: solid.i.slice(0, solid.ic), roof: roof.p.slice(0, roof.vc * 3), collision };
    solid.release(); roof.release();
    return result;
}

test('only wall appearance changes, with full storeys, identical triangles, roof, courtyard and collider', () => {
    const { tile, colour, v, ...after } = courtyard();
    const { tile: other, colour: otherColour, v: oldV, ...before } = courtyard({}, 'seattle');
    assert.ok(other < 16);
    assert.equal(tile, 2 * 16 + 11);
    assert.deepEqual(colour, rgb('#e8c575'));
    assert.equal(v, 3); // two storeys per atlas tile
    assert.equal(v, oldV);
    assert.deepEqual(after, before);
});

test('a literal colour remains exact even on dark walls, glass and CV buildings', () => {
    for (const style of ['bloc', 'glass']) {
        const { colour, tile } = courtyard({ style, cv: 'test', sourceColour: '#0e1920' });
        assert.deepEqual(colour, rgb('#0e1920'));
        assert.equal(tile % 8, style === 'bloc' ? 3 : 4);
        assert.ok(tile < 16);
    }
});

test('mapped finishes cross both district atlases without changing the verified tint, roof, collider or triangle positions', () => {
    for (const city of ['bucharest', 'seattle']) {
        for (const [material, finish] of Object.entries({ plaster:6, stucco:6, concrete:7, brick:city === 'seattle' ? 15 : 8,
            masonry:9, wood:10, metal:11, granite:12, glass:13, mirror:14 })) {
            // Exercise both directions of a disagreement between an estimated
            // atlas and an explicit wall material.
            const style = ['glass','mirror'].includes(material) ? 'bloc' : 'glass';
            const sourceColour = '#4b5056';
            const {tile, colour, v, ...after} = courtyard({ material, style, sourceColour },city);
            const {tile:base, colour:tint, v:oldV, ...before} = courtyard({ style, sourceColour },city);
            assert.equal(Math.floor(tile/16),finish);
            assert.equal(tile%8, style === 'bloc' ? 4 : 3);
            assert.deepEqual(colour, rgb(sourceColour));
            assert.deepEqual(after,before);
            assert.equal(v * TILE_GRID[tile%16][1],oldV * TILE_GRID[base][1]);
        }
    }
    const wa = courtyard({ material:'brick', reviewedColour:true, colour:'#a26750' }, 'seattle');
    assert.deepEqual(wa.colour, rgb('#a26750'));
    const pier = courtyard({ material:'metal', area:2.1, levels:0, style:'eclectic' });
    assert.equal(pier.tile, 11 * 16 + 7); // solid metal with no window tile
    assert.notEqual(courtyard({ material:'metal', area:2.1, levels:1, style:'eclectic' }).tile % 8, 7);
});

test('reviewed Bellevue fronts replace palette tints without changing the footprint or overwriting mapped colour', () => {
    for (const [id, tint, finish] of [['w604031695', '#b4bdbc', 17], ['w100354134', '#bf9165', 9]]) {
        const style = 'glass';
        const { colour, tile, v, ...review } = courtyard({ style }, 'seattle', id);
        const { colour: old, tile: oldTile, v: oldV, ...baseline } = courtyard({ style }, 'seattle', 'w0');
        assert.equal(Math.floor(tile / 16), finish);
        assert.deepEqual(colour, rgb(tint));
        assert.deepEqual(review, { ...baseline, collision: baseline.collision.map(c => ({ ...c, sourceId: id })) });
        const mapped = courtyard({ style, sourceColour: '#015598' }, 'seattle', id);
        assert.deepEqual(mapped.colour, rgb('#015598'));
    }
});

test('specific exterior treatments and unsupported materials cannot acquire generic mortar lines', () => {
    assert.equal(materialFinish({material:'brick'},'r19803024','bucharest'),6); // white render over brick
    assert.equal(materialFinish({material:'metal'},'w418863779','seattle'),16); // horizontal panels
    for (const b of [{material:'unknown'}, {material:'constructor'}, {material:'concrete',spec:{flags:4}},
        {material:'brick',reviewedFrame:true}, {material:'wood',style:'shop'}, {material:'metal',type:'roof'}]) {
        assert.equal(materialFinish(b,'w1','seattle'),0);
    }
});
