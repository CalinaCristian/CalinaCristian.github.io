import test from 'node:test';
import assert from 'node:assert/strict';
import { readDistrictData } from '../../tools/osm/district-data.mjs';
import { applyBuildingReview } from '../src/building-review.js';
import { emitPiperaClassroom, piperaHallRoof } from '../src/pipera-halls.js';
import { MeshBuilder, rgb } from '../src/geobuild.js';
import { WALL_TONES } from '../src/building-wall-tones.js';
import { validRoofProfile } from '../src/building-roofs.js';

const key = 'bucharest-pipera';
const data = readDistrictData(new URL('../data/bucharest-pipera.bin.gz', import.meta.url));
function record(sourceId) {
    const i = data.buildingIds.indexOf(sourceId), b = data.buildings[i];
    return { sourceId, i, ring: data.buildingFootprints[i], holes: data.buildingHoleFootprints[i] || [],
        roofProfile: data.buildingRoofProfiles[i], h: data.buildingDimensions?.[i]?.[0] ?? b[1] / 10,
        roof: data.roofs[b[3]], flags: b[5], levels: b[6], style: data.styles[b[0]],
        heightSourceCode: data.buildingInfo[i * 5 + 4] };
}

test('The Pipera halls replace estimates, keeping the original rings and deferring to mapped dimensions', () => {
    for (const [id, height, shape] of [['w256525669', 6, 'gabled'], ['w1454614349', 8, 'round']]) {
        const b = record(id);
        assert.equal(b.roofProfile.heightSource, 'style estimate');
        applyBuildingReview({ key, bRecs: [b] });
        assert.equal(b.ring, data.buildingFootprints[b.i]);
        assert.deepEqual([b.h, b.levels, b.style, b.roofProfile.shape], [height, 1, 'plain', shape]);
        assert.ok(validRoofProfile(b.roofProfile, height));
        for (const tag of ['height','roof:height','roof:shape','building:levels']) {
            const locked = record(id);
            applyBuildingReview({ key, bRecs: [locked], buildingSourceTags: { [id]: { [tag]: '3' } } });
            assert.deepEqual(locked, record(id));
            assert.equal(piperaHallRoof(locked), null);
        }
    }
});

test('The vault and its flat west wing cover one notched footprint with matching roof collisions', () => {
    const b = record('w1454614349');
    applyBuildingReview({ key, bRecs: [b] });
    const m = piperaHallRoof(b);
    const area = ring => Math.abs(ring.reduce((sum, [x,z], i) => {
        const [u,v] = ring[(i+1) % ring.length];
        return sum + x*v-z*u;
    },0)) / 2;
    const areaM2 = m.faces.reduce((a, face) => a + area(face.map(([x,y,z]) => [x,z])), 0);
    assert.ok(Math.abs(areaM2 - area(b.ring)) < .001);
    assert.equal(m.faces.length, m.colours.length);
    assert.equal(m.walls.length, m.wallNormals.length);
    assert.ok(m.walls.length >= 32);
    for (const face of m.faces) {
        const centre = i => face.reduce((s, v) => s+v[i],0) / 3;
        assert.ok(Math.abs(m.heightAt(centre(0), centre(2))-centre(1)) < .0001);
    }
    assert.equal(m.heightAt(-326,256), 5);
    assert.ok(m.heightAt(-306,254) > 7.95);
    assert.equal(m.heightAt(-304,279), null);
    assert.equal(piperaHallRoof({ ...b, sourceRoofColour:'#333333' }).colours, undefined);
    assert.equal(piperaHallRoof({ ...b, holes:[[[0,0],[1,0],[1,1]]] }), null);
    assert.equal(piperaHallRoof({ ...b, ring: b.ring.slice().reverse() }), null);
});

test('The school has a three-level teaching block and a four-level detached wing with a single decorated front', () => {
    const a = record('w256525668'), b = record('w256525670');
    applyBuildingReview({ key, bRecs: [a,b] });
    assert.deepEqual([a.levels,b.levels,a.h,b.h], [3,4,11.1,14.5]);
    const wall = new MeshBuilder(true), detail = new MeshBuilder(), drawn = [];
    const col = rgb(WALL_TONES[b.sourceId]);
    for (const [i,[ax,az]] of b.ring.entries()) {
        const [bx,bz] = b.ring[(i+1) % b.ring.length], L = Math.hypot(bx-ax,bz-az);
        const side = {ax,az,bx,bz,L,nx:(bz-az)/L,nz:(ax-bx)/L,y0:.18,h:b.h};
        if (emitPiperaClassroom(wall,detail,b,side,col)) drawn.push(i);
        assert.equal(emitPiperaClassroom(wall,detail,{...b,sourceColour:'#efeedd'},side,col),false);
        assert.equal(emitPiperaClassroom(wall,detail,a,side,col),false);
    }
    assert.deepEqual(drawn,[2]);
    assert.ok(wall.ic > 0 && detail.ic > 0 && (wall.ic+detail.ic)/3 < 2000);
    for (const m of [wall,detail]) for (let i=0; i<m.vc; i++) {
        const y = m.p[3*i+1];
        assert.ok(y>=.179 && y<=b.h+.001);
    }
});
