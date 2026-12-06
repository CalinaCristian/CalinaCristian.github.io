// The first-person hand skin (game/src/hand-skin.js): one closed, smooth surface with sane proportions and bone weights.
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildHandSkin, BONES, SKIN_END } from '../src/hand-skin.js';

const S = buildHandSkin(), nv = S.pos.length / 3;

test('the hand is one surface, open only at the sleeve end', () => {
    const edges = new Map();
    for (let i = 0; i < S.idx.length; i += 3) for (const [a, b] of [[S.idx[i], S.idx[i + 1]], [S.idx[i + 1], S.idx[i + 2]], [S.idx[i + 2], S.idx[i]]]) { const k = Math.min(a, b) + ':' + Math.max(a, b); edges.set(k, (edges.get(k) || 0) + 1); }
    let open = 0, loose = 0;
    for (const [k, n] of edges) { if (n !== 1) continue; open++; const [a, b] = k.split(':').map(Number); if (S.pos[a * 3 + 2] < SKIN_END - 0.012 || S.pos[b * 3 + 2] < SKIN_END - 0.012) loose++; }
    assert.ok(open > 20 && open < 120, `open edges ${open}`);
    assert.equal(loose, 0, 'an open edge away from the sleeve end');
    // one connected piece
    const parent = Array.from({ length: nv }, (_, i) => i), find = (i) => { while (parent[i] !== i) i = parent[i] = parent[parent[i]]; return i; };
    for (let i = 0; i < S.idx.length; i += 3) { parent[find(S.idx[i])] = find(S.idx[i + 1]); parent[find(S.idx[i + 1])] = find(S.idx[i + 2]); }
    const roots = new Set(); for (let v = 0; v < nv; v++) roots.add(find(v));
    assert.equal(roots.size, 1);
});

test('proportions: about 19 cm from wrist crease to fingertip, 8 to 9 cm across the knuckles', () => {
    let tip = 0, lo = 1, hi = -1;
    for (let v = 0; v < nv; v++) { const x = S.pos[v * 3], z = S.pos[v * 3 + 2]; tip = Math.min(tip, z); if (z > 0.008 && z < 0.02 && x > -0.05) { lo = Math.min(lo, x); hi = Math.max(hi, x); } }
    assert.ok(0.096 - tip > 0.18 && 0.096 - tip < 0.205, `length ${0.096 - tip}`);
    assert.ok(hi - lo > 0.078 && hi - lo < 0.105, `width ${hi - lo}`);
});

test('every vertex follows bones whose weights sum to one; every bone carries skin', () => {
    const used = new Array(BONES).fill(0);
    for (let v = 0; v < nv; v++) { let sum = 0; for (let k = 0; k < 4; k++) { sum += S.weight[v * 4 + k]; if (S.weight[v * 4 + k] > 0.5) used[S.bone[v * 4 + k]]++; } assert.ok(Math.abs(sum - 1) < 1e-4); }
    for (let b = 0; b < BONES; b++) assert.ok(used[b] > 20, `bone ${b}: ${used[b]}`);
});

test('normals are unit length and the triangles face outward', () => {
    let wrong = 0;
    for (let i = 0; i < S.idx.length; i += 3) {
        const a = S.idx[i] * 3, b = S.idx[i + 1] * 3, c = S.idx[i + 2] * 3;
        const ux = S.pos[b] - S.pos[a], uy = S.pos[b + 1] - S.pos[a + 1], uz = S.pos[b + 2] - S.pos[a + 2], vx = S.pos[c] - S.pos[a], vy = S.pos[c + 1] - S.pos[a + 1], vz = S.pos[c + 2] - S.pos[a + 2];
        if ((uy * vz - uz * vy) * S.nor[a] + (uz * vx - ux * vz) * S.nor[a + 1] + (ux * vy - uy * vx) * S.nor[a + 2] < 0) wrong++;
    }
    assert.ok(wrong < 8, `inward triangles ${wrong}`);
    for (let v = 0; v < nv; v++) assert.ok(Math.abs(Math.hypot(S.nor[v * 3], S.nor[v * 3 + 1], S.nor[v * 3 + 2]) - 1) < 1e-3);
});
