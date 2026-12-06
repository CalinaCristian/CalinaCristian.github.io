// Tree geometry budget and envelope (trees.js): thousands of trees are drawn per frame, so no LOD may grow, and the
// crowns must keep the envelope the placement code scales to source heights and measured crown radii.
import test from 'node:test';
import assert from 'node:assert/strict';
import { treeGeometries, buildSpeciesTrees } from '../src/trees.js';

const tris = g => g.index.count / 3;
// triangles per piece: the ceiling for every tree LOD
const BUDGET = { plane: 320, linden: 256, round: 256, small: 256, conifer: 36, low: 36, conLow: 12, trunk: 268, trunkLow: 48, stemLow: 6 };

test('no tree LOD exceeds its triangle budget', () => {
    const G = treeGeometries();
    for (const [name, sh] of Object.entries(G.shapes)) assert.ok(tris(sh.geo) <= BUDGET[name], `${name} crown ${tris(sh.geo)} > ${BUDGET[name]}`);
    assert.ok(tris(G.low.geo) <= BUDGET.low); assert.ok(tris(G.conLow.geo) <= BUDGET.conLow);
    for (const k of ['trunk', 'trunkLow', 'stemLow']) assert.ok(tris(G[k]) <= BUDGET[k], `${k} ${tris(G[k])} > ${BUDGET[k]}`);
});

test('every tree geometry carries the vertex colour its material reads', () => {
    const G = treeGeometries();
    for (const g of [...Object.values(G.shapes).map(s => s.geo), G.low.geo, G.conLow.geo, G.trunk, G.trunkLow, G.stemLow]) {
        const c = g.attributes.color; assert.ok(c && c.count === g.attributes.position.count);
        for (let i = 0; i < c.count; i++) assert.ok(c.getX(i) > 0.2 && c.getY(i) > 0.2 && c.getZ(i) > 0.2 && c.getY(i) < 1.4);
    }
});

test('broadleaf crowns fill the envelope the placement scales (rx, ry about local y = 5)', () => {
    const G = treeGeometries();
    for (const [name, sh] of Object.entries(G.shapes)) {
        if (sh.conifer) continue;
        const p = sh.geo.attributes.position; let y0 = 99, y1 = -99, r = 0;
        for (let i = 0; i < p.count; i++) { y0 = Math.min(y0, p.getY(i)); y1 = Math.max(y1, p.getY(i)); r = Math.max(r, Math.hypot(p.getX(i), p.getZ(i))); }
        assert.ok(Math.abs(y1 - 5 - sh.ry) < 0.02 && Math.abs(5 - y0 - sh.ry) < 0.02, `${name} height`);
        assert.ok(r > sh.rx * 0.95 && r < sh.rx * 1.25, `${name} radius ${r.toFixed(2)} vs rx ${sh.rx}`);
    }
});

test('far trunks draw limbs only when the crowns are bare', () => {
    let seed = 1; const rng = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const trees = Array.from({ length: 40 }, (_, i) => ({ x: (i % 8) * 12, z: Math.floor(i / 8) * 12, s: 1, species: i % 5 ? 'linden' : 'conifer' }));
    const T = buildSpeciesTrees(trees, { rng, near: 20, maxNear: 8, chunk: 250, cull: 480, stemLod: 180 });
    const limbed = T.trunkMeshes.filter(m => / far$/.test(m.name)), stems = T.trunkMeshes.filter(m => /far stem$/.test(m.name));
    assert.ok(limbed.length && stems.length === limbed.length);
    T.update(40, 30);
    assert.ok(limbed.every(m => !m.visible && m.userData.cull < 1) && stems.every(m => m.visible), 'leafed: stems only');
    T.setLeafless(true);
    assert.ok(limbed.every(m => m.visible) && stems.every(m => !m.visible), 'bare: limbed trunks within stemLod');
    T.setLeafless(false);
    assert.ok(limbed.every(m => !m.visible) && stems.every(m => m.visible));
});
