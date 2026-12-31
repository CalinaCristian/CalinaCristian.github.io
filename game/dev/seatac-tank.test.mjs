import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyBuildingReview } from '../src/building-review.js';
import { MeshBuilder, rgb } from '../src/geobuild.js';
import { pointInPolygon } from '../src/util.js';
import { emitSeatacTank } from '../src/seatac-tank.js';

const data = readDistrictData(new URL('../data/seattle-seatac.bin.gz', import.meta.url));
const sourceId = 'w1036137850', i = data.buildingIds.indexOf(sourceId);
const ring = data.buildingFootprints[i], roofProfile = data.buildingRoofProfiles[i];
const c = [0, 1].map(k => ring.reduce((sum, p) => sum + p[k], 0) / ring.length);
const tank = { i, sourceId, ring, c, roofProfile, h:roofProfile.totalM, minH:0, holes:[],
    heightSourceCode:data.buildingInfo[i * 5 + 4], flags:data.buildings[i][5] };
applyBuildingReview({ key:'seattle-seatac', bRecs:[tank] });
const colour = rgb('#e0e0dc');

test('SeaTac tank fits its original footprint and keeps a flat 2.7 m collision envelope', () => {
    const solid = new MeshBuilder(true), detail = new MeshBuilder();
    const roof = emitSeatacTank(tank, solid, detail, colour);
    assert.equal(tank.ring, ring);
    assert.equal(roof.faces.length + roof.walls.length, 0);
    for (const p of [...ring, c]) assert.equal(roof.heightAt(...p), 2.7);
    let high = 0, curved = 0;
    for (const m of [solid, detail]) {
        assert.ok(m.vc > 0 && m.ic > 0);
        for (let k = 0; k < m.vc * 3; k += 3) {
            const [x, y, z] = m.p.subarray(k, k + 3);
            const [nx, ny, nz] = m.n.subarray(k, k + 3);
            assert.ok(pointInPolygon(x, z, ring) && y >= 0 && y <= 2.701);
            assert.ok(Math.abs(Math.hypot(nx, ny, nz) - 1) < .001);
            if (m === solid && Math.abs(nx) < .02 && Math.abs(ny * nz) > .1) curved++;
            high = Math.max(high, y);
        }
    }
    assert.ok(curved >= 32 && Math.abs(high - 2.7) < .001);
    assert.ok((solid.ic + detail.ic) / 3 < 900);
});

test('A measured height, altered footprint or mapped opening disables the tank without emitting geometry', () => {
    const solid = new MeshBuilder(true), detail = new MeshBuilder();
    const changed = ring.map(p => p.slice());
    changed[2][1] += .4;
    for (const change of [{ sourceId:'w1' }, { reviewedHeight:false }, { h:3 }, { minH:1 },
        { roofProfile:{ ...tank.roofProfile, heightSource:'OSM height' } }, { ring:changed },
        { passages:[{}] }, { assembly:true }, { overlapCut:true }]) {
        assert.equal(emitSeatacTank({ ...tank, ...change }, solid, detail, colour), null);
    }
    assert.equal(solid.ic + detail.ic, 0);
});
