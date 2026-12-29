import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { countTris, disposeTree, inPoly } from '../src/spots/kit.js';
import { sourceRecord } from '../src/spots/source-buildings.js';
import { spotHeightData } from '../src/spots/wall-review.js';
import { izvorHotel } from '../src/spots/scenes/izvor-hotel.js';
import { localAssets } from './spot-test-assets.mjs';

const scene = JSON.parse(readFileSync(new URL('../data/spots/buc-parliament.json', import.meta.url)));
const raw = scene.buildings.find(b => b.id === 'w372655100');
const site = spotHeightData({ id: scene.id, buildings: [raw] }).buildings[0];
const record = sourceRecord(site, 0, { heightAt: (x, z) => 7 + .016 * (x + 810) + .013 * (z + 210) });
const member = { source: site.id, footprint: site.poly, top: record.datum + record.height, minHeight: record.bottom };

function build(b, members = [member]) {
    const out = [];
    izvorHotel({ data: { buildings: [b] }, extras: { buildings: { sourceMembers: members } }, add: o => out.push(o) });
    return out;
}

test('Izvor hotel keeps its native ground + 4 volume and sets both upper masses back inside the east wing', () => {
    assert.equal(site.estimatedHeight, 16);
    assert.equal(site.reviewedFloors, 5);
    assert.equal(site.poly, raw.poly);
    const saved = structuredClone({ site, member });
    const [group] = build(site);
    assert.deepEqual({ site, member }, saved);
    assert.equal(group.children.length, 2);
    assert.ok(countTris(group) < 2000);
    const [x, z] = site.poly[9], [u, v] = site.poly[10];
    const width = Math.hypot(u - x, v - z);
    let arc = false, letters = false, wing = false, hall = false;
    for (const mesh of group.children) {
        const p = mesh.geometry.attributes.position;
        for (let i = 0; i < p.count; ++i) {
            const dx = p.getX(i) - x, dz = p.getZ(i) - z, h = p.getY(i) - record.datum;
            const s = (dx * (u - x) + dz * (v - z)) / width;
            const d = (dx * (v - z) - dz * (u - x)) / width;
            assert.ok(h <= 32.001 && h >= record.bottom - record.datum - .001);
            if (s < -1 && d < -.9 && mesh.name.endsWith(':glass')) arc = true;
            if (s < -1 && h > 16.3) letters = true;
            if (h < 17.2) continue;
            assert.ok(inPoly(p.getX(i), p.getZ(i), raw.poly));
            assert.ok(s > 0 && s < width && d > 4.9);
            if (Math.abs(h - 28.8) < .001 && mesh.name.endsWith(':glass')) wing = true;
            if (h > 28.801) {
                assert.ok(d > 8);
                if (h > 31.999) hall = true;
            }
        }
    }
    assert.deepEqual({ arc, letters, wing, hall }, { arc: true, letters: true, wing: true, hall: true });
    disposeTree(group);
});

test('Izvor estimate requires the original ring, reviewed height and a rendered source', () => {
    assert.deepEqual(build(raw), []);
    assert.deepEqual(build(site, []), []);
    for (const change of [{ h: 22 }, { lv: 7 }, { hasParts: true }, { roof: 'hipped' }, { poly: [...site.poly].reverse() }])
        assert.deepEqual(build({ ...site, ...change }), []);
});

test('the office at 95 stays on the two ground-floor returns and keeps the source geometry intact', t => {
    localAssets(t);
    const block = spotHeightData(scene).buildings.find(b => b.id === 'w167959241');
    const native = {source:block.id, top:38.68, minHeight:15.85};
    const saved = structuredClone({block,native});
    function office(b, members = [member,native]) {
        const out = [];
        izvorHotel({data:{buildings:[site,b]},extras:{buildings:{sourceMembers:members}},add:o => out.push(o)});
        return out;
    }
    const [sign,group] = office(block);
    assert.equal(sign.name,'sign:BIROU NOTARIAL');
    assert.equal(sign.children.length,2);
    assert.equal(group.children.length,2);
    assert.deepEqual({block,native},saved);
    const glass = group.children.find(m => m.name.endsWith(':glass')).geometry.attributes.position;
    let front = 0, side = 0;
    for (let i = 0; i < glass.count; i++) {
        const x = glass.getX(i), z = glass.getZ(i);
        if (x > -920) continue;
        assert.ok(glass.getY(i) > native.top-22 && glass.getY(i) < native.top-19);
        assert.ok(!inPoly(x,z,block.poly));
        if (z < block.poly[4][1]) side++;
        else front++;
    }
    assert.ok(front > 0 && side > 0);
    disposeTree(sign);
    disposeTree(group);
    for (const result of [office(block,[member]),office({...block,c:'#ffffff'}),
        office({...block,poly:[...block.poly].reverse()}),office({...block,h:24})]) {
        assert.deepEqual(result.map(g => g.name),['izvor-hotel']);
        disposeTree(result[0]);
    }
});
