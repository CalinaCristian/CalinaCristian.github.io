import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GeoBatch, polyArea } from '../src/spots/kit.js';
import { railing } from '../src/spots/props.js';
import { podulDeNuc } from '../src/spots/scenes/podul-de-nuc.js';

const data = JSON.parse(readFileSync(new URL('../data/spots/cismigiu.json', import.meta.url)));
const way = data.ways.find(w => w.id === 'w80943953');
const outline = data.areas.find(a => a.id === 'w1478446295');

test('only the mapped Podul de Nuc crossing receives the cast branch railings', () => {
    assert.equal(way.surface, 'asphalt');
    assert.equal(outline.name, 'Podul de Nuc');
    assert.ok(podulDeNuc.matches(way, outline));
    assert.ok(!podulDeNuc.matches(way, null));
    assert.ok(!podulDeNuc.matches(data.ways.find(w => w.id === 'w80943960'), outline));
    assert.ok(!podulDeNuc.matches(way, data.areas.find(a => a.id === 'w1447243273')));
});

test('both cement rails stay outside the 3.60 m opening and within the original geometry budget', () => {
    const [[x, z], [endX, endZ]] = way.pts, L = Math.hypot(endX - x, endZ - z);
    const nx = (z - endZ) / L, nz = (endX - x) / L, hw = Math.abs(polyArea(outline.poly)) / L / 2;
    const n = Math.ceil(L / .6), samples = Array.from({ length: n + 1 }, (_, i) => ({
        x: x + (endX - x) * i / n, z: z + (endZ - z) * i / n,
        s: L * i / n, nx, nz, y: .06 + .3 * Math.sin(Math.PI * i / n),
    }));
    const old = new GeoBatch(), cast = new GeoBatch();
    const P = (p, sd, dy) => [p.x + nx * hw * sd, p.y + dy, p.z + nz * hw * sd];
    const across = (X, Z) => (X - x) * nx + (Z - z) * nz;
    for (let i = 1; i <= n; i++) podulDeNuc.curb(cast, samples[i - 1], samples[i], hw, P);
    const { pos, nor } = cast.parts.get('concrete');
    for (let i = 0; i < pos.length; i += 3) {
        const offset = across(pos[i], pos[i + 2]);
        assert.ok(Math.abs(offset) >= 1.8 - 1e-5);
        assert.ok(nor[i + 1] > .99 || offset * (nx * nor[i] + nz * nor[i + 2]) < -1.79);
    }
    for (const sd of [-1, 1]) {
        const rail = samples.map(p => [p.x + nx * sd * (hw - .08), p.z + nz * sd * (hw - .08)]);
        railing(old, rail, () => 0, { h: 1.05, post: 1.2, color: '#1f2a26', r: .025 });
        const start = pos.length;
        podulDeNuc.railing(cast, rail, samples, sd);
        assert.ok(pos.length > start);
        for (let i = start; i < pos.length; i += 3) {
            const offset = sd * across(pos[i], pos[i + 2]);
            assert.ok(offset >= 1.8 && offset <= hw * 1.04);
            assert.ok(Number.isFinite(pos[i + 1]));
        }
    }
    assert.equal(cast.parts.size, 1);
    assert.ok(cast.tris <= old.tris);
});
