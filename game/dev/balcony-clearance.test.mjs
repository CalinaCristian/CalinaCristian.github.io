import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { balconyClearance } from '../src/world-facade-detail.js';
import { buildExtrusion } from '../src/world-extrusion.js';
import { MeshBuilder } from '../src/geobuild.js';
import { PALETTES, ROOF_COL } from '../src/world-shared.js';

test('a fitted vacancy board clears the balcony and AC, preserving adjoining bays and floors', () => {
    const data = readDistrictData(new URL('../data/bucharest-floreasca.bin.gz', import.meta.url));
    const i = data.buildingIds.indexOf('w183889434');
    const j = data.vacant.findIndex((v, k) => k % 3 === 2 && v === i);
    assert.ok(j >= 2);
    const b = { style: data.styles[data.buildings[i][0]] };
    const [[ax, az], [bx, bz]] = data.buildingFootprints[i];
    const dx = bx - ax, dz = bz - az;
    const u = ((data.vacant[j - 2] / 10 - ax) * dx + (data.vacant[j - 1] / 10 - az) * dz) / Math.hypot(dx, dz);
    const clear = balconyClearance();
    const blocked = (owner = b, edge = 0, centre = u, y = 3.035) =>
        clear.overlaps(owner, edge, centre, 2.8, y - .1, y + .97);
    assert.equal(blocked(), false);
    // The vacancy sign has no POI. Reserve the opaque board including its
    // border, once the fitter has chosen its final width and height.
    clear.reserve(b, 0, u, 3.6, 2.9, 3.8);
    assert.equal(blocked(), true);
    assert.equal(clear.overlaps(b, 0, u + .8, .75, 3.28, 3.78), true);
    assert.equal(blocked({ ...b }), false);
    assert.equal(blocked(b, 1), false);
    assert.equal(blocked(b, 0, u - 6.2), false);
    assert.equal(blocked(b, 0, u, 5.89), false);
    clear.reserve(b, 0, u - 6.2, .04, 3.25, 4.12);
    assert.equal(blocked(b, 0, u - 6.2), true, 'a blade bracket also keeps its space');
});

test('late details clip only their own newly appended range for low, tall and scenery blocks', () => {
    for (const [h, flags, expected] of [[11.6, 0, ['near']], [44, 0, ['far', 'near']], [11.6, 32, ['far']]]) {
        const b = { i:0, style:'bloc', h, flags, roof:'flat', c:[6,6], minH:0, area:144, holes:[],
            x0:0, z0:0, x1:12, z1:12, ring:[[0,0],[12,0],[12,12],[0,12]], cv:true };
        const cell = { solid:new MeshBuilder(true), roof:new MeshBuilder(), detail:new MeshBuilder(true) };
        const calls = [], clips = [];
        const append = mb => mb.wall(0, 0, 1, 0, 1, 2, 0, -1, [120,120,120]);
        const emitter = tag => (owner, mb) => { assert.equal(owner, b); calls.push(tag); append(mb); };
        const result = buildExtrusion({ bRecs:[b], wallTris:0, cellOf:() => cell, carParkOutlines:[], collision:[],
            city:{ id:'bucharest' }, distId:'floreasca', data:{}, palette:PALETTES.RO, roofCols:ROOF_COL.RO,
            addDetail:emitter('far'), addNearDetail:emitter('near'),
            clipBuildingDetails(mb, start, owner) {
                assert.equal(owner, b);
                assert.equal(mb.ic - start.ic, 6);
                assert.equal(mb.vc - start.vc, 4);
                clips.push(mb);
            } });
        calls.length = clips.length = 0;
        // Simulate the later signs and adjoining buildings sharing these buffers.
        append(cell.detail); append(cell.solid);
        result.finishBalconies();
        assert.deepEqual(calls, expected);
        assert.equal(clips.length, expected.length);
        assert.equal(clips[0], h > 40 ? cell.solid : cell.detail);
        result.finishBalconies();
        assert.deepEqual(calls, expected);
        for (const mb of Object.values(cell)) mb.release();
    }
});
