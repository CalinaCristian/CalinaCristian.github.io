// ============================================================================
//  A salmon for the Pike Place Fish toss: one lofted body (dark back, silver flank, white belly), dorsal / adipose /
//  pelvic / anal / pectoral fins, a forked tail and inset eyes. Local frame: nose at +z, back at +y.
//   • salmonKit(): the shared geometries and the wet-skin material (build once per scene);
//   • createSalmon(kit): a flying fish in three rigid pieces (head and shoulders, flank, tail) so the tail can flex;
//   • kit.whole: the same fish in one piece for drops and the counter. Two UV bands
//     for Chinook and sockeye, scaled on the ice. Full length before scaling 0.85 m.
// ============================================================================
import * as THREE from '../../vendor/three.module.min.js';
import { salmonMaterial } from './seattle-shaders.js';

export const FISH_SCALE = 0.88; // the size the thrown ones are drawn at: 0.74 m nose to tail tips
const LEN = 0.72, TAIL = 0.13; // body to the tail root, tail fin
// stations along the body (0 nose … 1 tail root): [t, half height, belly sag]
const RINGS = [[0, 0.006, 0], [0.03, 0.03, 0.002], [0.08, 0.052, 0.004], [0.14, 0.07, 0.008], [0.22, 0.086, 0.012], [0.32, 0.096, 0.014], [0.42, 0.098, 0.014], [0.5, 0.094, 0.012], [0.6, 0.082, 0.008], [0.7, 0.064, 0.004], [0.78, 0.048, 0.002], [0.86, 0.035, 0], [0.93, 0.027, 0], [1, 0.024, 0]];
const SEG = 12, CUT = [0.5, 0.78]; // radial segments; where the three pieces join
const zAt = (t) => LEN / 2 - t * LEN;
const WHITE = new THREE.Color('#ffffff'), FIN = new THREE.Color('#48595e'), RAY = new THREE.Color('#8f9f9c');
const EYE = new THREE.Color('#080e11'), IRIS = new THREE.Color('#cec199');

function build(t0, t1, pivot, lead = false, sockeye = false) {
    const pos = [], col = [], idx = [], uv = [], zp = zAt(pivot);
    const v = (x, y, z, k, u = 0, w = 0) => {
        pos.push(x, y, z - zp); col.push(k.r, k.g, k.b); uv.push(u, w); return pos.length / 3 - 1;
    };
    const ring = (t, hy, sag, s = 1) => {
        const first = pos.length / 3;
        for (let j = 0; j < SEG; j++) {
            const a = j / SEG * Math.PI * 2, up = Math.cos(a), side = Math.sin(a);
            // Mirror the lateral line across both flanks. The atlas reserves
            // white at UV 0,0 for the vertex-coloured eyes and fin rays.
            v(side * hy * 0.55 * s, (up * hy - sag) * s, zAt(t), WHITE,
                (16 + t * 992) / 1024, 1 - ((sockeye ? 384 : 128) - 115 * up) / 1024);
        }
        return first;
    };
    const rows = [];
    if (lead) { const r = RINGS.find((q) => q[0] === t0); rows.push(ring(t0 - 0.06, r[1], r[2], 0.9)); } // tucked inside the piece ahead: no gap when the tail bends
    for (const [t, hy, sag] of RINGS) if (t >= t0 - 1e-6 && t <= t1 + 1e-6) rows.push(ring(t, hy, sag));
    for (let r = 0; r + 1 < rows.length; r++) for (let j = 0; j < SEG; j++) { const a = rows[r] + j, b = rows[r] + (j + 1) % SEG, d = rows[r + 1] + j, e = rows[r + 1] + (j + 1) % SEG; idx.push(a, b, d, b, e, d); }
    if (!t0) for (let i = 1; i < SEG - 1; i++) idx.push(0, i + 1, i);
    if (t1 > 1) { const n = rows.at(-1); for (let i = 1; i < SEG - 1; i++) idx.push(n, n + i, n + i + 1); }
    // A single winding on double-sided membranes. Opposing triangles sharing
    // vertices cancel their normals and produce black fins when batched.
    const flat = pts => {
        const i0 = pos.length / 3;
        for (const [t, y, x = 0, k = FIN] of pts) v(x, y, zAt(t), k);
        for (let i = 1; i + 1 < pts.length; i++) idx.push(i0, i0 + i, i0 + i + 1);
    };
    const has = (t) => t >= t0 && t < t1;
    if (has(0.44)) flat([[0.4, 0.074], [0.49, 0.138], [0.55, 0.12, 0, RAY], [0.614, 0.067]]);
    if (has(0.6)) flat([[0.54, -0.086], [0.64, -0.122, 0, RAY], [0.64, -0.078]]);
    if (has(0.8)) {
        flat([[0.8, 0.036], [0.845, 0.069, 0, RAY], [0.86, 0.03]]);
        flat([[0.74, -0.056], [0.83, -0.09, 0, RAY], [0.86, -0.03]]);
        for (const sign of [-1, 1]) {
            const fan = [[0.958, sign * 0.016], [1.04, sign * 0.059]];
            for (let j = 0; j <= 9; j++) {
                const f = j / 9;
                fan.push([1 + TAIL / LEN * (1 - 0.35 * Math.sin(f * Math.PI / 2)), sign * 0.103 * (1 - f), 0, j % 2 ? RAY : FIN]);
            }
            fan.push([0.985, 0]); flat(fan);
        }
    }
    if (has(0.2)) for (const sign of [-1, 1]) {
        flat([[0.2, -0.025, sign * 0.044], [0.34, -0.089, sign * 0.06], [0.326, -0.047, sign * 0.063, RAY], [0.24, -0.02, sign * 0.053]]);
        // Adjacent rings follow the taper of the cheek. Overlapping discs
        // fight for depth in the wide-range tourist cameras.
        const eye = (outer, inner, colour, glint = false) => {
            const start = pos.length / 3, n = glint ? 6 : 10;
            for (let i = 0; i < n; i++) {
                const a = sign * i * Math.PI * 2 / n;
                for (const r of inner ? [outer, inner] : [outer]) {
                    const z = (glint ? 0.003 : 0) + Math.cos(a) * r, y = (glint ? 0.003 : 0) + Math.sin(a) * r;
                    v(sign * (0.035 - r * 0.22 - z * 0.29 - y * 0.10), 0.008 + y, zAt(0.09) + z, colour);
                }
            }
            if (inner) for (let i = 0; i < n; i++) {
                const a = start + 2 * i, b = start + 2 * ((i + 1) % n);
                idx.push(a, a + 1, b, b, a + 1, b + 1);
            }
            else for (let i = 1; i < n - 1; i++) idx.push(start, start + i + 1, start + i);
        };
        eye(0.013, 0.011, EYE); eye(0.011, 0.007, IRIS); eye(0.007, 0, EYE); eye(0.0027, 0, WHITE, true);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    return g;
}

/** shared geometries + material; dispose() when the scene goes */
export function salmonKit(map = null) {
    const material = salmonMaterial(map);
    const kit = { material, whole: build(0, 1.01, 0.5), sockeye: build(0, 1.01, 0.5, false, true), front: build(0, CUT[0], 0.5), mid: build(CUT[0], CUT[1], CUT[0], true), tail: build(CUT[1], 1.01, CUT[1], true), length: LEN + TAIL,
        midZ: zAt(CUT[0]) - zAt(0.5), tailZ: zAt(CUT[1]) - zAt(CUT[0]),
        dispose() { for (const g of [kit.whole, kit.sockeye, kit.front, kit.mid, kit.tail]) g.dispose(); map?.dispose(); material.dispose(); } };
    return kit;
}

/** a fish that can flex: { group, flex(angle) } — angle in rad at the tail root (the flank follows at half) */
export function createSalmon(kit) {
    const group = new THREE.Group(); group.name = 'salmon';
    const mk = (g) => { const m = new THREE.Mesh(g, kit.material); m.castShadow = true; m.frustumCulled = false; return m; };
    const mid = new THREE.Group(), tail = new THREE.Group();
    group.add(mk(kit.front), mid); mid.position.z = kit.midZ; mid.add(mk(kit.mid), tail); tail.position.z = kit.tailZ; tail.add(mk(kit.tail));
    return { group, flex(a) { mid.rotation.y = a * 0.5; tail.rotation.y = a; } };
}
