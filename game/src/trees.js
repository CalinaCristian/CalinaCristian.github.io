import * as THREE from '../vendor/three.module.min.js';

// ============================================================================
//  Species trees. Crowns of foliage clumps round a dark core, shaded in the
//  vertex colour (plane / linden / dome / umbrella / conifer), tapered stems with limbs,
//  a lumpy one-lobe far crown, instanced, with a dynamic near/far LOD.
//  Shared: world.js (district vegetation) and, optionally, spots.
//
//  Crown geometries are authored with their volume centre at local (0, 5, 0):
//  render.js's season patch shrinks bare crowns toward uCrownC = (0, 5, 0) and
//  reads the local position (vCrownL) for its twig pattern.
// ============================================================================

const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const vnoise = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};
const fbm = (x, y) => vnoise(x, y) * 0.55 + vnoise(x * 2.1 + 5.3, y * 2.1 + 1.7) * 0.3 + vnoise(x * 4.3 + 9.1, y * 4.3 + 3.3) * 0.15;

const rnd = (seed) => { let a = (seed * 2654435761) >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** indexed geometry with position, normal and a vertex colour (the crown / bark shade: materials use vertexColors) */
function makeGeo(pos, nor, col, idx) {
    const o = new THREE.BufferGeometry();
    o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    o.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); o.setIndex(idx); o.computeBoundingSphere();
    return o;
}
/** a plain geometry with a constant vertex colour (it shares a vertexColors material) */
function shaded(g, v = 1) { const n = g.attributes.position.count, c = new Float32Array(n * 3).fill(v); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g; }
/**
 * A broadleaf crown as foliage clumps: rings of noise-displaced blobs round a dark core, inside the envelope
 * (rx, ry, rx) centred on local (0, 5, 0). Each clump is a 6 × 4 sphere whose pole points out of the crown and whose
 * inward cap is left out (30 triangles; the cap is hidden by the core and the neighbouring clumps). The shade is in the
 * vertex colour: light at the top and on the clump tips, dark underneath, in the crevices between clumps and on the
 * core, with a small tint per clump. Normals lean toward the crown's radial direction (soft foliage light).
 *   rings: [n clumps, height (× ry), distance from the axis (× rx), clump radius (× envelope), phase (turns)]
 */
function clumpCrown({ rx, ry, rings, seed = 1, amp = 0.2, jitter = 0.12, core = 0.5, bend = 0.55, squash = 0.8 }) {
    const R = rnd(seed), pos = [], nor = [], col = [], idx = [], clumps = [];
    for (const [n, y, d, r, ph = 0] of rings) for (let i = 0; i < n; i++) {
        const a = (i / n + ph + (R() - 0.5) * jitter) * Math.PI * 2, dd = d * (1 + (R() - 0.5) * jitter * 2), rr = r * (1 + (R() - 0.5) * jitter * 2);
        clumps.push({ x: Math.cos(a) * dd, y: y + (R() - 0.5) * jitter, z: Math.sin(a) * dd, r: rr, tint: R(), lum: 0.93 + R() * 0.16, spin: R() * 6.28 });
    }
    // envelope space (unit sphere) → vertices; normalised to the envelope afterwards
    const V = [], up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion(), v = new THREE.Vector3(), ax = new THREE.Vector3();
    for (const c of clumps) {
        const g = new THREE.SphereGeometry(1, 6, 4), P = g.attributes.position, base = V.length, I = g.index.array;
        ax.set(c.x, c.y * 0.6 + 0.12, c.z); if (ax.lengthSq() < 1e-4) ax.set(0, 1, 0); ax.normalize(); q.setFromUnitVectors(up, ax);
        const south = []; for (let i = 0; i < P.count; i++) south.push(P.getY(i) < -0.999);
        for (let i = 0; i < P.count; i++) {
            const t = P.getY(i); v.set(P.getX(i) * 1.12, t * (t < 0 ? 1.1 : 0.84), P.getZ(i) * 1.12).applyAxisAngle(up, c.spin).applyQuaternion(q); if (t < -0.5) v.addScaledVector(ax, -0.1).multiplyScalar(0.86); // a pad on the envelope, wider than deep, its rim tucked in
            const px = c.x + v.x * c.r, py = c.y + v.y * c.r, pz = c.z + v.z * c.r;
            const k = 1 + amp * (fbm(px * 3.1 + seed * 7.1, pz * 3.1 + py * 2.3) - 0.5) * 2;
            V.push({ x: c.x + v.x * c.r * k, y: c.y + v.y * c.r * k * squash, z: c.z + v.z * c.r * k, tip: t, c, nx: v.x, ny: v.y, nz: v.z });
        }
        for (let i = 0; i < I.length; i += 3) { if (south[I[i]] || south[I[i + 1]] || south[I[i + 2]]) continue; idx.push(base + I[i], base + I[i + 1], base + I[i + 2]); }
        g.dispose();
    }
    if (core > 0) { // the dark inside of the crown, seen through the gaps between clumps and from underneath
        const g = new THREE.IcosahedronGeometry(core, 0), P = g.attributes.position, base = V.length, seen = new Map(), cc = { tint: 0.5, lum: 1, core: true };
        for (let i = 0; i < P.count; i++) {
            const key = P.getX(i).toFixed(3) + ',' + P.getY(i).toFixed(3) + ',' + P.getZ(i).toFixed(3); let j = seen.get(key);
            if (j == null) { j = V.length - base; seen.set(key, j); const l = Math.hypot(P.getX(i), P.getY(i), P.getZ(i)); V.push({ x: P.getX(i), y: P.getY(i) * 0.9 + 0.05, z: P.getZ(i), tip: 0, c: cc, nx: P.getX(i) / l, ny: P.getY(i) / l, nz: P.getZ(i) / l }); }
            idx.push(base + j);
        }
        g.dispose();
    }
    // fit the envelope: the mean outline radius (12 sectors) is rx, the height spans ± ry
    let y0 = 9, y1 = -9; const sect = new Array(12).fill(0);
    for (const p of V) { y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); const s = Math.floor((Math.atan2(p.z, p.x) / (2 * Math.PI) + 0.5) * 12) % 12; sect[s] = Math.max(sect[s], Math.hypot(p.x, p.z)); }
    const kh = 12 / sect.reduce((a, b) => a + b, 0), ym = (y0 + y1) / 2, kv = 2 / (y1 - y0);
    for (const p of V) { p.x *= kh; p.z *= kh; p.y = (p.y - ym) * kv; }
    // smooth clump normals from the displaced surface
    const acc = V.map(() => [0, 0, 0]), e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
    for (let i = 0; i < idx.length; i += 3) {
        const a = V[idx[i]], b = V[idx[i + 1]], c = V[idx[i + 2]];
        e1.set((b.x - a.x) * rx, (b.y - a.y) * ry, (b.z - a.z) * rx); e2.set((c.x - a.x) * rx, (c.y - a.y) * ry, (c.z - a.z) * rx); e1.cross(e2);
        for (const j of [idx[i], idx[i + 1], idx[i + 2]]) { acc[j][0] += e1.x; acc[j][1] += e1.y; acc[j][2] += e1.z; }
    }
    V.forEach((p, i) => {
        const d = Math.hypot(p.x, p.y, p.z) || 1, n = acc[i], nl = Math.hypot(n[0], n[1], n[2]) || 1;
        let nx = n[0] / nl * (1 - bend) + p.x / d * bend, ny = n[1] / nl * (1 - bend) + p.y / d * bend + 0.08, nz = n[2] / nl * (1 - bend) + p.z / d * bend; const l = Math.hypot(nx, ny, nz) || 1;
        pos.push(p.x * rx, 5 + p.y * ry, p.z * rx); nor.push(nx / l, ny / l, nz / l);
        // shade: height in the crown, depth below the envelope, tip of the clump against its rim
        let s = (0.64 + 0.44 * sstep(-1, 0.9, p.y)) * (0.6 + 0.4 * sstep(0.35, 0.95, d)) * (0.8 + 0.26 * sstep(-0.5, 0.9, p.tip)) * p.c.lum;
        if (p.c.core) s = 0.34 + 0.1 * sstep(-0.5, 0.5, p.y);
        const t = (p.c.tint - 0.5) * 2; // warm (yellow-green) ↔ cool (blue-green) per clump
        col.push(s * (1 + 0.07 * t), s, s * (1 - 0.1 * t));
    });
    return makeGeo(pos, nor, col, idx);
}
/** far broadleaf crown: one lumpy unit lobe (36 triangles) with a flatter, darker underside and the clumps' light and
 *  dark painted into its vertex colours; centre (0, 5, 0), instances scale it to the crown radii */
function farCrown(seed = 4) {
    const R = rnd(seed), g = new THREE.SphereGeometry(1, 6, 4), P = g.attributes.position, pos = [], nor = [], col = [], lump = [], key = new Map();
    for (let i = 0; i < P.count; i++) { // (the sphere's seam and pole vertices are duplicates: one displacement per place)
        const k = P.getX(i).toFixed(3) + ',' + P.getY(i).toFixed(3) + ',' + P.getZ(i).toFixed(3); if (!key.has(k)) key.set(k, [0.84 + R() * 0.32, 0.8 + R() * 0.34, R()]); lump.push(key.get(k));
    }
    for (let i = 0; i < P.count; i++) {
        const ux = P.getX(i), uy = P.getY(i), uz = P.getZ(i), [k, lum, tint] = lump[i], pole = Math.abs(uy) > 0.999;
        const kk = pole ? 1 : k, y = uy < 0 ? uy * 0.78 : uy * (pole ? 0.96 : 1);
        pos.push(ux * kk, 5 + y * (pole ? 1 : 0.94 + (k - 1) * 0.5), uz * kk);
    }
    const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setIndex([...g.index.array]); o.computeVertexNormals();
    // (seam / pole duplicates share a position: average their normals)
    const N = o.attributes.normal, sum = new Map();
    for (let i = 0; i < P.count; i++) { const k = pos[i * 3].toFixed(3) + ',' + pos[i * 3 + 1].toFixed(3) + ',' + pos[i * 3 + 2].toFixed(3); const a = sum.get(k) || sum.set(k, [0, 0, 0]).get(k); a[0] += N.getX(i); a[1] += N.getY(i); a[2] += N.getZ(i); lump[i].key = k; }
    for (let i = 0; i < P.count; i++) {
        const a = sum.get(lump[i].key), x = pos[i * 3], y = pos[i * 3 + 1] - 5, z = pos[i * 3 + 2], d = Math.hypot(x, y, z) || 1, al = Math.hypot(...a) || 1, b = 0.45;
        let nx = a[0] / al * (1 - b) + x / d * b, ny = a[1] / al * (1 - b) + y / d * b + 0.08, nz = a[2] / al * (1 - b) + z / d * b; const l = Math.hypot(nx, ny, nz) || 1; nor.push(nx / l, ny / l, nz / l);
        const pole = Math.abs(P.getY(i)) > 0.999, s = (0.6 + 0.42 * sstep(-0.8, 0.9, y)) * (pole ? 1 : lump[i][1]) * 0.93, t = pole ? 0 : (lump[i][2] - 0.5) * 2;
        col.push(s * (1 + 0.06 * t), s, s * (1 - 0.09 * t));
    }
    g.dispose(); const idx = [...o.index.array]; o.dispose();
    return makeGeo(pos, nor, col, idx);
}
/** conifer (spruce / fir): stacked skirts whose rims alternate between branch tips and the gaps between them; dark
 *  under each skirt and toward the stem, lighter on the tips. tiers: [base y, radius, height]; sides even. */
function coniferCrown(tiers, sides, seed, { droop = 0.22, gap = 0.7, centre = true } = {}) {
    const R = rnd(seed), pos = [], nor = [], col = [], idx = [];
    tiers.forEach(([y, r, h], ti) => {
        const base = pos.length / 3, ph = R() * 6.28, top = ti === tiers.length - 1;
        pos.push(0, y + h, 0); col.push(...(top ? [0.86, 0.9, 0.8] : [0.5, 0.53, 0.5]));
        for (let i = 0; i < sides; i++) {
            const a = ph + i / sides * Math.PI * 2, tip = i % 2 === 0, rr = r * (tip ? 1 : gap) * (0.94 + R() * 0.12), s = tip ? 0.98 + R() * 0.1 : 0.66 + R() * 0.08;
            pos.push(Math.cos(a) * rr, y + (tip ? -droop * r * 0.5 : droop * r * 0.6), Math.sin(a) * rr); col.push(s * 0.97, s, s * 0.97);
        }
        for (let i = 0; i < sides; i++) idx.push(base, base + 1 + (i + 1) % sides, base + 1 + i);
    });
    const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setIndex(idx); o.computeVertexNormals();
    const cy = 7.125, n = pos.length / 3; // crown centre height of the authored tiers (the instance transform's reference)
    if (centre) for (let i = 0; i < n; i++) pos[i * 3 + 1] += 5 - cy;
    nor.push(...o.attributes.normal.array); o.dispose();
    return { geo: makeGeo(pos, nor, col, idx), cy };
}
function mergeGeos(list) {
    const pos = [], nor = [], col = [], idx = []; let base = 0;
    for (const g of list) {
        const P = g.attributes.position, N = g.attributes.normal, C = g.attributes.color, tone = g.userData.tone;
        for (let i = 0; i < P.count; i++) {
            pos.push(P.getX(i), P.getY(i), P.getZ(i)); nor.push(N.getX(i), N.getY(i), N.getZ(i));
            if (C) col.push(C.getX(i), C.getY(i), C.getZ(i)); else { const s = tone ? tone(P.getX(i), P.getY(i), P.getZ(i)) : 1; col.push(s, s, s); }
        }
        if (g.index) for (const i of g.index.array) idx.push(base + i); else for (let i = 0; i < P.count; i++) idx.push(base + i); base += P.count;
    }
    return makeGeo(pos, nor, col, idx);
}
/** a tapered rod from p0 to p1 (radius r0 → r1), open ends */
function rod(p0, p1, r0, r1, sides = 5) {
    const d = new THREE.Vector3().subVectors(p1, p0), L = d.length(), g = new THREE.CylinderGeometry(r1, r0, L, sides, 1, true);
    g.translate(0, L / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); g.translate(p0.x, p0.y, p0.z);
    return g;
}
/** branch skeleton for a broadleaf crown (round 6 note 21: bare winter crowns read as branches + twig haze, not as
 *  see-through scribbles): a leader from the stem top `y0` to the crown `top`, five limbs out to ≈ 0.4 R around the
 *  crown centre height `yc`, each forking into three branches reaching ≈ 0.6–0.95 R and up toward the top.
 *  Radii from the stem radius r0. Returns geometries to merge with the stem. */
export function branchSkeleton(y0, yc, R, top, r0, lite = false) {
    const V = (x, y, z) => new THREE.Vector3(x, y, z), parts = [], N = lite ? 3 : 5;
    parts.push(rod(V(0, y0 - 0.3, 0), V(0.1 * R / 3, top - (top - yc) * 0.4, -0.05 * R / 3), r0 * 0.5, r0 * 0.12, lite ? 3 : 5));
    for (let i = 0; i < N; i++) {
        const a = i / N * Math.PI * 2 + 0.4 * Math.sin(i * 2.3), ys = y0 - 0.25 * (i % 3) - 0.2, r1 = R * (0.38 + 0.08 * (i % 2)), y1 = yc - (yc - y0) * 0.25 + (top - yc) * 0.12 * (i % 3);
        const p1 = V(Math.cos(a) * r1, y1, Math.sin(a) * r1);
        parts.push(rod(V(0, ys, 0), p1, r0 * 0.36, r0 * 0.16, lite ? 3 : 5));
        if (lite) { parts.push(rod(p1, V(Math.cos(a) * R * 0.7, y1 + (top - y1) * 0.45, Math.sin(a) * R * 0.7), r0 * 0.16, r0 * 0.06, 3)); continue; }
        for (const [da, rr, yy] of [[-0.5, 0.72, 0.3], [0.45, 0.66, 0.5], [0.05, 0.45, 0.7]]) {
            const b = a + da; parts.push(rod(p1, V(Math.cos(b) * R * rr, y1 + (top - y1) * yy * (0.85 + 0.07 * (i % 3)), Math.sin(b) * R * rr), r0 * 0.15, r0 * 0.05, 4));
        }
    }
    return parts;
}
/** bark shade of a stem / limb vertex: darker at the foot, streaked round the stem, greyer and lighter up the limbs */
const barkTone = (seed) => (x, y, z) => (0.78 + 0.2 * sstep(0, 1.2, y) + 0.12 * sstep(4, 7.5, y)) * (0.88 + 0.24 * hash(Math.round(Math.atan2(z, x) * 3) + seed, Math.round(y * 1.3)));
/** the near stem (authored 5 m tall, base radius r0; instances scale it to the species' clear stem): a flared foot, a
 *  slight lean, taper, then the main limbs leaving the stem below the crown and forking inside it (the bare winter
 *  tree). Near crowns sit at local y ≈ 6.3 with ≈ 3.3–4.8 m horizontal radius once instanced. */
function trunkWithLimbs(h, r0) {
    const V = (x, y, z) => new THREE.Vector3(x, y, z), parts = [], tone = barkTone(3), add = (g) => { g.userData.tone = tone; parts.push(g); };
    const rings = [[0, 1.3, 0, 0], [0.7, 1.0, 0.015, 0], [h * 0.5, 0.84, 0.07, -0.04], [h * 0.86, 0.68, 0.03, 0.03]];
    { // one lofted tube through the rings (shared vertices: no seams), open ends
        const S = 6, pos = [], nor = [], idx = [];
        rings.forEach(([y, r, x, z], k) => { for (let i = 0; i < S; i++) { const a = i / S * Math.PI * 2 + k * 0.2; pos.push(x + Math.cos(a) * r0 * r, y, z + Math.sin(a) * r0 * r); nor.push(Math.cos(a), 0.08, Math.sin(a)); } });
        for (let k = 0; k + 1 < rings.length; k++) for (let i = 0; i < S; i++) { const a = k * S + i, b = k * S + (i + 1) % S; idx.push(a, a + S, b, b, a + S, b + S); }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); add(g);
    }
    const y0 = h * 0.86, yc = 6.3, top = 8.0, R = 3.0;
    add(rod(V(0.03, y0, 0.03), V(0.18, top - 0.5, -0.1), r0 * 0.62, r0 * 0.12, 4)); // leader
    for (let i = 0; i < 5; i++) {
        const a = i / 5 * Math.PI * 2 + 0.4 * Math.sin(i * 2.3), ys = y0 - 0.5 * (i % 3) - 0.1, r1 = R * (0.4 + 0.08 * (i % 2)), y1 = yc - (yc - y0) * 0.3 + (top - yc) * 0.12 * (i % 3);
        const p1 = V(Math.cos(a) * r1, y1, Math.sin(a) * r1);
        add(rod(V(Math.cos(a) * r0 * 0.3, ys, Math.sin(a) * r0 * 0.3), p1, r0 * 0.46, r0 * 0.2, 5));
        for (const [da, rr, yy] of [[-0.5, 0.74, 0.3], [0.45, 0.68, 0.5], [0.05, 0.45, 0.72]]) {
            const b = a + da; add(rod(p1, V(Math.cos(b) * R * rr, y1 + (top - y1) * yy * (0.85 + 0.07 * (i % 3)), Math.sin(b) * R * rr), r0 * 0.19, r0 * 0.05, 4));
        }
        // a side shoot half way up the limb
        const m = V(Math.cos(a) * r1 * 0.55, ys + (y1 - ys) * 0.55, Math.sin(a) * r1 * 0.55), b2 = a + (i % 2 ? 1.1 : -1.1);
        add(rod(m, V(m.x + Math.cos(b2) * R * 0.34, m.y + 0.9, m.z + Math.sin(b2) * R * 0.34), r0 * 0.13, r0 * 0.04, 3));
    }
    return mergeGeos(parts);
}

/**
 * Crown shapes (near) and their nominal geometry: crown centre height `cy` (m), clear stem `stem`, nominal top `top`,
 * envelope radii `rx` / `ry`. Species map onto shapes; colour palettes are summer greens (render tints the seasons per
 * instance). Silhouettes: plane = broad, open, irregular on a tall clear stem; linden = dense, taller than wide, widest
 * below the middle; round (chestnut / oak / maple) = a broad dome; small (cherry) = a low, wide umbrella.
 */
let GEO = null;
export function treeGeometries() {
    if (GEO) return GEO;
    const plane = clumpCrown({ rx: 4.3, ry: 3.6, seed: 11, jitter: 0.2, amp: 0.24, rings: [[4, -0.34, 0.56, 0.5, 0.05], [3, 0.1, 0.46, 0.5, 0.2], [2, 0.5, 0.24, 0.48, 0.1]] });
    const linden = clumpCrown({ rx: 3.3, ry: 4.4, seed: 23, jitter: 0.1, amp: 0.17, rings: [[3, -0.42, 0.44, 0.56, 0], [3, 0.08, 0.4, 0.52, 0.17], [1, 0.58, 0, 0.46, 0]] });
    const round = clumpCrown({ rx: 3.8, ry: 3.1, seed: 31, jitter: 0.14, amp: 0.2, rings: [[4, -0.3, 0.55, 0.5, 0.1], [3, 0.3, 0.38, 0.5, 0.25]] });
    const small = clumpCrown({ rx: 3.0, ry: 2.0, seed: 47, jitter: 0.14, amp: 0.22, core: 0.45, rings: [[5, -0.12, 0.6, 0.42, 0], [2, 0.4, 0.26, 0.5, 0.15]] });
    const conifer = coniferCrown([[2.4, 2.4, 3.6], [4.6, 1.9, 3.4], [6.7, 1.4, 3.0], [8.5, 0.85, 2.6]], 8, 5);
    const low = { geo: farCrown(4), cy: 5 }; // (36 tris: thousands of these) unit far lobe, centre (0,5,0)
    const conLow = (() => { const c = coniferCrown([[2.64, 1, 2.6], [4.5, 0.6, 2.49]], 6, 9, { droop: 0.12, gap: 0.78, centre: false }); return { geo: c.geo, cy: 5 }; })(); // two skirts (12 tris); instances scale it × 2 in height: the near crown's span about its centre
    // one shared stem with limbs (authored 5 m tall; instances scale it to the species' clear stem)
    const trunk = trunkWithLimbs(5, 0.3);
    const lowTone = (g) => { g.userData.tone = (x, y) => 0.8 + 0.24 * sstep(0, 5, y); return g; };
    const stemGeo = () => { const t = new THREE.CylinderGeometry(0.15, 0.27, 5, 3, 1, true); t.translate(0, 2.5, 0); return lowTone(t); };
    const trunkLow = mergeGeos([stemGeo(), ...branchSkeleton(4.75, 6.3, 3.0, 8.0, 0.25, true).map(lowTone)]); // open, ≈ 50 tris (stem + 3 limbs): the far trunk of leafless trees
    const stemLow = mergeGeos([stemGeo()]); // trunkLow without its limbs (6 tris): the far trunk under a leafed crown, and beyond opts.stemLod
    GEO = {
        shapes: {
            plane: { geo: plane, cy: 10.193, stem: 7.0, top: 15, rx: 4.3, ry: 3.6, cols: ['#6a9a45', '#5f9140', '#74a14c'] },
            linden: { geo: linden, cy: 8.472, stem: 4.8, top: 13.4, rx: 3.3, ry: 4.4, cols: ['#4f8436', '#5a8c3b', '#4a7c33'] },
            round: { geo: round, cy: 7.449, stem: 4.2, top: 11.2, rx: 3.8, ry: 3.1, cols: ['#4a7d32', '#55893a', '#5e8e3c'] },
            small: { geo: small, cy: 4.944, stem: 2.8, top: 7.2, rx: 3.0, ry: 2.0, cols: ['#62963f', '#6b9a46', '#5b8c3c'] },
            conifer: { ...conifer, stem: 2.2, top: 11.1, rx: 2.4, ry: 4.6, cols: ['#2f5d3a', '#356640', '#2b5434', '#3a6b45'], conifer: true },
        },
        low, conLow, trunk, trunkLow, stemLow,
    };
    return GEO;
}

/** species → crown shape (and palette override) */
export const SPECIES = {
    plane: { shape: 'plane' }, linden: { shape: 'linden' }, chestnut: { shape: 'round', cols: ['#456f2c', '#4c7a31', '#3f6a29'] },
    maple: { shape: 'round', cols: ['#5b8f3b', '#679a44', '#527f35'] }, cherry: { shape: 'small', cols: ['#5f8f3e', '#6b9846', '#5a8a3a'] },
    oak: { shape: 'round', cols: ['#4d7c33', '#567f36'] }, generic: { shape: 'round' }, small: { shape: 'small' }, conifer: { shape: 'conifer' },
};
/** OSM species / genus / leaf_type text → SPECIES key (null: unknown) */
export function speciesFromOSM(txt = '') {
    const t = String(txt).toLowerCase();
    if (/platan|plane/.test(t)) return 'plane';
    if (/tilia|linden|tei\b|lime/.test(t)) return 'linden';
    if (/aesculus|chestnut|castan/.test(t)) return 'chestnut';
    if (/acer|maple|arțar|artar/.test(t)) return 'maple';
    if (/prunus|cherry|cireș|cires|malus|apple/.test(t)) return 'cherry';
    if (/quercus|oak|stejar/.test(t)) return 'oak';
    if (/pinus|picea|abies|pseudotsuga|thuja|cedrus|needle|conifer|fir|pine|spruce|cedar|brad|molid/.test(t)) return 'conifer';
    return null;
}
/** street-type defaults per city: one species per street row (key = road id), conifers never on streets */
const STREET_MIX = { bucharest: [['linden', 0.42], ['plane', 0.3], ['chestnut', 0.28]], seattle: [['maple', 0.36], ['cherry', 0.28], ['plane', 0.36]] };
const PARK_MIX = { bucharest: [['linden', 0.3], ['chestnut', 0.25], ['oak', 0.2], ['plane', 0.15], ['generic', 0.1]], seattle: [['maple', 0.4], ['oak', 0.2], ['generic', 0.25], ['cherry', 0.15]] };
const pickMix = (mix, h) => { let a = 0; for (const [k, p] of mix) { a += p; if (h < a) return k; } return mix[mix.length - 1][0]; };
export function defaultSpecies(cityId, kind, key, h) {
    const c = cityId === 'seattle' ? 'seattle' : 'bucharest';
    if (kind === 'street') return pickMix(STREET_MIX[c], hash(key * 0.37 + 1.3, 7.7));
    if (kind === 'garden') return h < 0.55 ? 'small' : pickMix(PARK_MIX[c], h);
    return pickMix(PARK_MIX[c], h);
}

/**
 * Instanced species trees with a dynamic near/far LOD.
 *   trees: [{x, z, y?, s (scale vs the species' nominal size), species, sh? (narrow toward a road), rot?, col?}]
 *   opts: { near = 110, maxNear = 520, chunk = 750, cull, castShadow = true, rng, stemLod }
 *   stemLod (metres, optional): far trunks are drawn as the bare stem (6 triangles) wherever their limbs cannot be
 *      seen: under leafed crowns at every distance, and beyond stemLod when the crowns are bare (setLeafless(true):
 *      the limbed far trunk is the winter tree; past stemLod its limbs are thinner than a pixel). Every tree keeps
 *      its trunk and crown. Needs update() to be called.
 * Near: one InstancedMesh per crown shape + one trunk mesh (global, refilled when the viewer moves 20 m).
 * Far: per chunk one deciduous low-lobe crown mesh, one conifer low crown mesh, one low trunk mesh; trees that are near
 *      are hidden in the far meshes (zero scale). All crowns are named 'treeCrowns …' (render season hooks), conifers flagged.
 * @returns {{ group, crownMeshes[], trunkMeshes[], update(x, z, eyeY?), setLeafless(on), mirrorLod(on), count }}
 */
export function buildSpeciesTrees(trees, opts = {}) {
    const G = treeGeometries(), R = opts.rng || Math.random, near = opts.near ?? 110, maxNear = opts.maxNear ?? 520, CH = opts.chunk ?? 750;
    const group = new THREE.Group(); group.name = 'trees';
    const crownMat = new THREE.MeshLambertMaterial({ color: '#ffffff', vertexColors: true }); crownMat.name = 'treeCrowns'; // (vertex colour: the crown's own light and shade, × the instance colour)
    const trunkMat = new THREE.MeshLambertMaterial({ color: '#6e5a48', vertexColors: true }); trunkMat.name = 'treeTrunks';
    const conMat = crownMat.clone(); conMat.name = 'treeCrowns'; // (render swaps conifers to its own clone; keep them separate)
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), pV = new THREE.Vector3(), sV = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
    const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
    // per tree: near crown matrix, far crown matrix, near trunk matrix, far trunk matrix, colour
    let T = trees.map((t) => {
        const sp = SPECIES[t.species] || SPECIES.generic, sh = G.shapes[sp.shape], s = t.s || 1, rot = t.rot ?? R() * 6.28, y = t.y ?? 0.12;
        const w = t.sh || 1;
        q.setFromAxisAngle(up, rot);
        const cyW = y + sh.cy * s; // world height of the crown centre
        const nc = new THREE.Matrix4().compose(pV.set(t.x, cyW - 5 * s, t.z), q, sV.set(s * w, s, s * w));
        const fc = new THREE.Matrix4().compose(pV.set(t.x, cyW - 5 * sh.ry * s, t.z), q, sV.set(sh.rx * s * w, sh.ry * s, sh.rx * s * w));
        if (sh.conifer) fc.compose(pV.set(t.x, cyW - 5 * s * 2.0, t.z), q, sV.set(sh.rx * s * w, s * 2.0, sh.rx * s * w));
        const ts = s * (sh.stem + 1.2) / 5; // stem (limbs reach into the crown)
        const nt = new THREE.Matrix4().compose(pV.set(t.x, y, t.z), q, sV.set(s * 0.9, ts, s * 0.9));
        const ft = new THREE.Matrix4().compose(pV.set(t.x, y, t.z), q, sV.set(s * 0.9, ts, s * 0.9));
        const pal = sp.cols || sh.cols; col.set(t.col || pal[Math.floor(R() * pal.length)]).multiplyScalar(0.9 + R() * 0.16);
        // A finite eyeY selects by the emitted crown's actual transformed centre.
        // The two-argument API deliberately retains its historical trunk-XZ test.
        const centre = sh.geo.boundingSphere.center.clone().applyMatrix4(nc);
        return { t, centre, shape: sp.shape, con: !!sh.conifer, nc, fc, nt, ft, c: col.clone(), chunk: Math.floor(t.x / CH) + ',' + Math.floor(t.z / CH), fi: -1, near: false };
    });
    // Physical source conflicts are removed after RNG-consuming instance generation.
    // Retained trees keep their exact rotations/colours and the caller keeps its stream.
    if (opts.exclude?.size) T = T.filter(r => !opts.exclude.has(r.t));
    // far chunk meshes
    const chunks = new Map();
    for (const r of T) { let c = chunks.get(r.chunk); if (!c) chunks.set(r.chunk, c = { dec: [], con: [] }); (r.con ? c.con : c.dec).push(r); }
    const crownMeshes = [], trunkMeshes = [], farOf = [];
    const cull = opts.cull ?? 1600, stemLod = opts.stemLod > 0 ? Math.max(opts.stemLod, near + 20) : 0, stemMeshes = [];
    for (const [k, c] of chunks) {
        const [ci, cj] = k.split(',').map(Number);
        const all = c.dec.concat(c.con);
        const trunks = new THREE.InstancedMesh(G.trunkLow, trunkMat, all.length); trunks.name = `treeTrunks ${k} far`;
        const mine = [trunks];
        all.forEach((r, i) => trunks.setMatrixAt(i, r.ft));
        for (const [list, con] of [[c.dec, false], [c.con, true]]) {
            if (!list.length) continue;
            const m = new THREE.InstancedMesh(con ? G.conLow.geo : G.low.geo, con ? conMat : crownMat, list.length);
            m.name = `treeCrowns ${k} ${con ? 'conifer' : 'broadleaf'} far`; m.userData.conifer = con; m.renderOrder = 0;
            list.forEach((r, i) => { m.setMatrixAt(i, r.fc); m.setColorAt(i, r.c); r.far = { m, i }; });
            m.userData.deciduousMask = new Float32Array(list.length).fill(con ? 0 : 1);
            crownMeshes.push(m); mine.push(m);
        }
        all.forEach((r, i) => { r.farT = { m: trunks, i }; });
        trunkMeshes.push(trunks);
        for (const m of mine) {
            m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
            m.computeBoundingSphere(); m.castShadow = false; m.receiveShadow = true; m.matrixAutoUpdate = false; if (opts.farLayer != null) m.layers.set(opts.farLayer); // (far LOD: no shadow pass — the near crowns cast; optionally on a main-camera-only layer)
            m.userData.cx = (ci + 0.5) * CH; m.userData.cz = (cj + 0.5) * CH; m.userData.cull = cull + CH * 0.71;
            group.add(m); farOf.push(m);
        }
        if (stemLod) { // limbed far trunks up to stemLod (the caller's distance culling: userData.cull), bare stems from there to the cull distance (update())
            const stems = new THREE.InstancedMesh(G.stemLow, trunkMat, all.length); stems.name = `treeTrunks ${k} far stem`;
            all.forEach((r, i) => { stems.setMatrixAt(i, r.ft); r.farS = { m: stems, i }; }); stems.instanceMatrix.needsUpdate = true; stems.computeBoundingSphere();
            stems.castShadow = false; stems.receiveShadow = true; stems.matrixAutoUpdate = false; if (opts.farLayer != null) stems.layers.set(opts.farLayer);
            Object.assign(stems.userData, { cx: trunks.userData.cx, cz: trunks.userData.cz, always: true, near: 0, far: cull + CH * 0.71, limbed: trunks }); stems.visible = false;
            trunks.userData.cull = 1e-6; trunks.visible = false; // (leafed: no limbed far trunks; setLeafless switches)
            group.add(stems); trunkMeshes.push(stems); stemMeshes.push(stems);
        }
    }
    // near meshes (global, refilled on update)
    const nearM = {};
    for (const [name, sh] of Object.entries(G.shapes)) {
        const n = Math.min(maxNear, T.filter(r => r.shape === name).length); if (!n) continue;
        const m = new THREE.InstancedMesh(sh.geo, sh.conifer ? conMat : crownMat, n); m.count = 0;
        m.name = `treeCrowns near ${name}${sh.conifer ? ' conifer' : ''}`; m.userData.conifer = !!sh.conifer; m.userData.always = true; m.renderOrder = 1; // (after the far LOD)
        m.frustumCulled = false; m.castShadow = opts.castShadow !== false; m.receiveShadow = true; m.matrixAutoUpdate = false;
        m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
        group.add(m); crownMeshes.push(m); nearM[name] = m;
    }
    const nearT = new THREE.InstancedMesh(G.trunk, trunkMat, Math.max(1, Math.min(maxNear * 2, T.length))); nearT.count = 0;
    nearT.name = 'treeTrunks near'; nearT.userData.always = true; nearT.frustumCulled = false; nearT.castShadow = opts.castShadow !== false; nearT.matrixAutoUpdate = false;
    group.add(nearT); trunkMeshes.push(nearT);
    // spatial grid for near queries
    const GS = 50, grid = new Map(), crownGrid = new Map();
    T.forEach((r) => { for (const [g, p] of [[grid, r.t], [crownGrid, r.centre]]) { const k = Math.floor(p.x / GS) + ',' + Math.floor(p.z / GS); let a = g.get(k); if (!a) g.set(k, a = []); a.push(r); } });
    let lx = 1e9, lz = 1e9, ly, cur = [], sx = NaN, sz = NaN;
    const update = (x, z, eyeY) => {
        sx = x; sz = z;
        for (const m of stemMeshes) { const d = Math.hypot(m.userData.cx - x, m.userData.cz - z); m.visible = d >= m.userData.near && d < m.userData.far; } // (same test, same position as the caller's culling of the limbed trunks)
        const spatial = Number.isFinite(eyeY), wasSpatial = Number.isFinite(ly);
        if (spatial === wasSpatial && Math.hypot(x - lx, z - lz, spatial ? eyeY - ly : 0) < 20) return; lx = x; lz = z; ly = spatial ? eyeY : undefined;
        const cand = []; const K = Math.ceil(near / GS);
        const ix = Math.floor(x / GS), iz = Math.floor(z / GS);
        const activeGrid = spatial ? crownGrid : grid;
        for (let i = ix - K; i <= ix + K; i++) for (let j = iz - K; j <= iz + K; j++) { const a = activeGrid.get(i + ',' + j); if (a) for (const r of a) { const p = spatial ? r.centre : r.t, d = (p.x - x) ** 2 + (p.z - z) ** 2 + (spatial ? (p.y - eyeY) ** 2 : 0); if (d < near * near) cand.push([d, r]); } }
        cand.sort((a, b) => a[0] - b[0]);
        const per = {}; const sel = [];
        for (const [, r] of cand) { const m = nearM[r.shape]; if (!m) continue; per[r.shape] = per[r.shape] || 0; if (per[r.shape] >= m.instanceMatrix.count) continue; per[r.shape]++; sel.push(r); if (sel.length >= nearT.instanceMatrix.count) break; }
        const touched = new Set();
        for (const r of cur) { r.near = false; }
        for (const r of sel) r.near = true;
        for (const r of cur) if (!r.near) { r.far.m.setMatrixAt(r.far.i, r.fc); r.farT.m.setMatrixAt(r.farT.i, r.ft); touched.add(r.far.m); touched.add(r.farT.m); if (r.farS) { r.farS.m.setMatrixAt(r.farS.i, r.ft); touched.add(r.farS.m); } }
        for (const r of sel) if (!cur.includes(r)) { r.far.m.setMatrixAt(r.far.i, ZERO); r.farT.m.setMatrixAt(r.farT.i, ZERO); touched.add(r.far.m); touched.add(r.farT.m); if (r.farS) { r.farS.m.setMatrixAt(r.farS.i, ZERO); touched.add(r.farS.m); } }
        for (const m of touched) m.instanceMatrix.needsUpdate = true;
        const k = {}; for (const name in nearM) k[name] = 0; let kt = 0;
        // far → near: bare crowns blend in order
        for (let q = sel.length - 1; q >= 0; q--) { const r = sel[q], m = nearM[r.shape], i = k[r.shape]++; m.setMatrixAt(i, r.nc); m.setColorAt(i, r.c); nearT.setMatrixAt(kt++, r.nt); }
        for (const name in nearM) { const m = nearM[name]; m.count = k[name]; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }
        nearT.count = kt; nearT.instanceMatrix.needsUpdate = true;
        cur = sel;
    };
    // The limbed far trunk is the leafless tree: under a leafed crown its limbs are inside an opaque lobe, so the bare
    // stem is drawn instead at every distance. The season code calls this (render-weather.js); leafed is the default.
    let leafless = false;
    const setLeafless = (on) => {
        on = !!on; if (on === leafless || !stemMeshes.length) return; leafless = on;
        for (const m of stemMeshes) {
            const u = m.userData, t = u.limbed, d = Math.hypot(u.cx - sx, u.cz - sz);
            u.near = on ? stemLod + CH * 0.71 : 0; t.userData.cull = on ? stemLod + CH * 0.71 : 1e-6;
            if (Number.isFinite(d)) { m.visible = d >= u.near && d < u.far; t.visible = d < t.userData.cull; } else t.visible = false; // (the caller's culling takes over on its next pass)
        }
    };
    // (r2-perf-5, Pasajul Unirii worst frame) the rear-view mirror draws the near crowns as low-poly spheres fitted to each
    // shape's bounding sphere (same local frame, so the near instance matrices fit): a small, distant image; the main view
    // and the shadow map keep the full crowns. mirrorLod(true) before the mirror render, mirrorLod(false) after it.
    const mirrorGeos = new Map();
    for (const [name, m] of Object.entries(nearM)) { const bs = G.shapes[name].geo.boundingSphere; const g = shaded(new THREE.IcosahedronGeometry(bs.radius * .92, 1), 0.85); g.translate(bs.center.x, bs.center.y, bs.center.z); g.computeBoundingSphere(); mirrorGeos.set(m, { low: g, full: m.geometry }); }
    const mirrorLod = (on) => { for (const [m, g] of mirrorGeos) m.geometry = on ? g.low : g.full; };
    return { group, crownMeshes, trunkMeshes, update, mirrorLod, setLeafless, count: T.length };
}
