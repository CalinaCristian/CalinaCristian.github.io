// ============================================================================
//  A salmon for the Pike Place Fish toss: one lofted body (dark back, silver flank, white belly), dorsal / adipose /
//  pelvic / anal / pectoral fins, a forked tail and an eye; about 270 triangles. Local frame: nose at +z, back at +y.
//   • salmonKit(): the shared geometries and the wet-skin material (build once per scene);
//   • createSalmon(kit): a flying fish in three rigid pieces (head and shoulders, flank, tail) so the tail can flex;
//   • kit.whole: the same fish in one piece (instances: the ones that get dropped); kit.laid: the same with fins drawn
//     on both faces, for baking the ones laid out on the ice into a static single-sided batch.
//  A model, not a species key: proportions after a Chinook (king) salmon, 0.84 m nose to tail tips.
// ============================================================================
import * as THREE from '../../vendor/three.module.min.js';

export const FISH_SCALE = 0.88; // the size the thrown ones are drawn at: 0.74 m nose to tail tips
const LEN = 0.72, TAIL = 0.13; // body to the tail root, tail fin
// stations along the body (0 nose … 1 tail root): [t, half height, belly sag]
const RINGS = [[0, 0.006, 0], [0.03, 0.03, 0.002], [0.08, 0.052, 0.004], [0.14, 0.07, 0.008], [0.22, 0.086, 0.012], [0.32, 0.096, 0.014], [0.42, 0.098, 0.014], [0.5, 0.094, 0.012], [0.6, 0.082, 0.008], [0.7, 0.064, 0.004], [0.78, 0.048, 0.002], [0.86, 0.035, 0], [0.93, 0.027, 0], [1, 0.024, 0]];
const SEG = 8, CUT = [0.5, 0.78]; // radial segments; where the three pieces join
const zAt = (t) => LEN / 2 - t * LEN;
const BACK = new THREE.Color('#22323b'), FLANK = new THREE.Color('#aab6bd'), BELLY = new THREE.Color('#f3f3ee'), FIN = new THREE.Color('#4b5a61'), EYE = new THREE.Color('#0d0f10'), BLUSH = new THREE.Color('#d9b7ae');

function build(t0, t1, pivot, lead, bothSides = false) {
    const pos = [], col = [], idx = [], c = new THREE.Color(), zp = zAt(pivot);
    const v = (x, y, z, k) => { pos.push(x, y, z - zp); col.push(k.r, k.g, k.b); return pos.length / 3 - 1; };
    const ring = (t, hy, sag, s = 1) => {
        const first = pos.length / 3;
        for (let j = 0; j < SEG; j++) {
            const a = j / SEG * Math.PI * 2, up = Math.cos(a), side = Math.sin(a);
            // back → flank → belly, with the faint rose band of a fresh fish low on the flank
            if (up > 0.3) c.copy(BACK).lerp(FLANK, Math.max(0, (0.75 - up) / 0.45) * 0.6); else if (up > -0.5) c.copy(FLANK).lerp(BLUSH, up < -0.1 ? 0.35 : 0); else c.copy(BELLY);
            if (t < 0.12) c.lerp(BACK, 0.25);
            v(side * hy * 0.5 * s, (up * hy - sag) * s, zAt(t), c);
        }
        return first;
    };
    const rows = [];
    if (lead) { const r = RINGS.find((q) => q[0] === t0); rows.push(ring(t0 - 0.06, r[1], r[2], 0.9)); } // tucked inside the piece ahead: no gap when the tail bends
    for (const [t, hy, sag] of RINGS) if (t >= t0 - 1e-6 && t <= t1 + 1e-6) rows.push(ring(t, hy, sag));
    for (let r = 0; r + 1 < rows.length; r++) for (let j = 0; j < SEG; j++) { const a = rows[r] + j, b = rows[r] + (j + 1) % SEG, d = rows[r + 1] + j, e = rows[r + 1] + (j + 1) % SEG; idx.push(a, b, d, b, e, d); }
    // flat fins and the eye: [t, y, x] corners
    const flat = (pts, k = FIN) => { const i0 = pos.length / 3; for (const [t, y, x = 0] of pts) v(x, y, zAt(t), k); for (let i = 1; i + 1 < pts.length; i++) { idx.push(i0, i0 + i, i0 + i + 1); if (bothSides) idx.push(i0, i0 + i + 1, i0 + i); } };
    const has = (t) => t >= t0 && t < t1;
    if (has(0.44)) flat([[0.4, 0.09], [0.47, 0.155], [0.56, 0.13], [0.585, 0.078]]);                                   // dorsal
    if (has(0.6)) flat([[0.54, -0.086], [0.6, -0.135], [0.64, -0.08]]);                                               // pelvic
    if (has(0.8)) { flat([[0.8, 0.044], [0.845, 0.075], [0.86, 0.036]]); flat([[0.74, -0.056], [0.8, -0.105], [0.86, -0.036]]);   // adipose, anal
        flat([[0.985, 0.02], [1 + TAIL / LEN * 1.25, 0.115], [1 + TAIL / LEN * 0.72, 0], [0.985, -0.02]]); flat([[0.985, -0.02], [1 + TAIL / LEN * 0.72, 0], [1 + TAIL / LEN * 1.25, -0.115]]); } // the forked tail
    if (has(0.2)) for (const s of [-1, 1]) { flat([[0.2, -0.03, s * 0.043], [0.3, -0.085, s * 0.075], [0.27, -0.03, s * 0.047]]);                 // pectorals
        const e = [], ex = s * 0.0215; for (let j = 0; j < 6; j++) { const a = j / 6 * Math.PI * 2; e.push([0.062 + Math.cos(a) * 0.014, 0.012 + Math.sin(a) * 0.01, ex]); } flat(e, EYE); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    return g;
}

/** shared geometries + material; dispose() when the scene goes */
export function salmonKit() {
    const material = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.15, roughness: 0.3, side: THREE.DoubleSide }); // wet skin: a tight highlight
    const kit = { material, whole: build(0, 1.01, 0.5), laid: build(0, 1.01, 0.5, false, true), front: build(0, CUT[0], 0.5), mid: build(CUT[0], CUT[1], CUT[0], true), tail: build(CUT[1], 1.01, CUT[1], true), length: LEN + TAIL,
        midZ: zAt(CUT[0]) - zAt(0.5), tailZ: zAt(CUT[1]) - zAt(CUT[0]),
        dispose() { for (const g of [kit.whole, kit.laid, kit.front, kit.mid, kit.tail]) g.dispose(); material.dispose(); } };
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
