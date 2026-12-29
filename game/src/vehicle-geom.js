// Vehicle geometry basics (spec 22): the batch builder with per-vertex aMat = (emissive code, roughness, metalness,
// painted), profile helpers, the shared palette and the wheel / number-plate parts every vehicle kind uses.
// forward = -z, ground at y = 0. vehicle-body.js builds car bodies on top of this, vehicle-models.js holds the kinds.
import * as THREE from '../vendor/three.module.min.js';

export const BOX = new THREE.BoxGeometry(1, 1, 1);
const _v = new THREE.Vector3(), _n = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _e = new THREE.Euler();
export const M = (x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) =>
    new THREE.Matrix4().compose(_v.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz));
export const IDENT = new THREE.Matrix4();

// ---------------------------------------------------------------------------
//  Batch builder with per-vertex material params
// ---------------------------------------------------------------------------
export class Batch {
    constructor() { this.pos = []; this.nor = []; this.col = []; this.mat = []; this.idx = []; this.n = 0; }
    /** opts: e = emissive, r = roughness, m = metalness, p = painted (takes the vehicle's body colour), l = depth layer
     *  (0 = solid; 1..3 = a patch lying on the body, drawn in front of the layers under it). aMat.w = p + 2 l */
    add(geo, matrix = IDENT, color = '#ffffff', { e = 0, r = 0.6, m = 0, p = 0, l = 0 } = {}) {
        const pa = geo.attributes.position, nr = geo.attributes.normal;
        const nm = new THREE.Matrix3().getNormalMatrix(matrix);
        const c = color instanceof THREE.Color ? color : new THREE.Color(color);
        for (let i = 0; i < pa.count; i++) {
            _v.fromBufferAttribute(pa, i).applyMatrix4(matrix); this.pos.push(_v.x, _v.y, _v.z);
            _n.fromBufferAttribute(nr, i).applyMatrix3(nm).normalize(); this.nor.push(_n.x, _n.y, _n.z);
            this.col.push(c.r, c.g, c.b); this.mat.push(e, r, m, p + 2 * l);
        }
        if (geo.index) for (let i = 0; i < geo.index.count; i++) this.idx.push(geo.index.getX(i) + this.n);
        else for (let i = 0; i < pa.count; i++) this.idx.push(i + this.n);
        this.n += pa.count;
        return this;
    }
    /** triangle soup: pos / nor = flat xyz arrays, three vertices per triangle */
    tris(pos, nor, color = '#ffffff', { e = 0, r = 0.6, m = 0, p = 0, l = 0 } = {}) {
        const c = color instanceof THREE.Color ? color : new THREE.Color(color), n = pos.length / 3;
        for (let i = 0; i < n; i++) {
            this.pos.push(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]); this.nor.push(nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]);
            this.col.push(c.r, c.g, c.b); this.mat.push(e, r, m, p + 2 * l); this.idx.push(this.n + i);
        }
        this.n += n;
        return this;
    }
    /** weld: merge vertices that agree in position, normal, colour and material (soup input → indexed output) */
    build(withMat = true, weld = false) {
        // repair degenerate normals (zero-area slivers from clipped / extruded profiles give 0-length normals → NaN after
        // normalize() in the shader → NaN pixels that the bloom pass smears into a full-screen grey veil)
        for (let i = 0; i < this.nor.length; i += 3) {
            const l = Math.hypot(this.nor[i], this.nor[i + 1], this.nor[i + 2]);
            if (!(l > 1e-6)) { this.nor[i] = 0; this.nor[i + 1] = 1; this.nor[i + 2] = 0; }
        }
        let { pos, nor, col, mat, idx } = this, n = this.n, remap;
        if (weld) {
            const map = new Map(), P = [], N = [], Cc = [], Mm = []; let k = 0;
            remap = new Uint32Array(n);
            for (let i = 0; i < n; i++) {
                const key = Math.round(pos[i * 3] * 5000) + ',' + Math.round(pos[i * 3 + 1] * 5000) + ',' + Math.round(pos[i * 3 + 2] * 5000) + ',' +
                    Math.round(nor[i * 3] * 60) + ',' + Math.round(nor[i * 3 + 1] * 60) + ',' + Math.round(nor[i * 3 + 2] * 60) + ',' +
                    Math.round(col[i * 3] * 255) + ',' + Math.round(col[i * 3 + 1] * 255) + ',' + Math.round(col[i * 3 + 2] * 255) + ',' +
                    mat[i * 4] + ',' + mat[i * 4 + 1] + ',' + mat[i * 4 + 2] + ',' + mat[i * 4 + 3];
                let j = map.get(key);
                if (j === undefined) {
                    j = k++; map.set(key, j);
                    P.push(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]); N.push(nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]);
                    Cc.push(col[i * 3], col[i * 3 + 1], col[i * 3 + 2]); Mm.push(mat[i * 4], mat[i * 4 + 1], mat[i * 4 + 2], mat[i * 4 + 3]);
                }
                remap[i] = j;
            }
            const I = [];
            for (let i = 0; i < idx.length; i += 3) { const a = remap[idx[i]], c = remap[idx[i + 1]], d = remap[idx[i + 2]]; if (a !== c && c !== d && a !== d) I.push(a, c, d); }
            pos = P; nor = N; col = Cc; mat = Mm; idx = I; n = k;
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
        g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
        if (withMat) g.setAttribute('aMat', new THREE.Float32BufferAttribute(mat, 4));
        // Store exact hubs for the shared moving-car vertex shader. Tag only
        // wheel geometry, never nearby arches, brakes on the body or trim.
        if (this.hubs) {
            const hubs = new THREE.BufferAttribute(new Float32Array(n * 4), 4);
            const front = Math.min(...this.hubs.map(w => w.z));
            for (const w of this.hubs) for (let i = w.start; i < w.end; i++)
                hubs.setXYZW(remap ? remap[i] : i, w.x, w.wr, w.z, w.z === front ? 1 : 0);
            g.setAttribute('aHub', hubs);
            g.userData.wheelRadius = this.hubs[0].wr;
        }
        g.setIndex(n > 65535 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1));
        g.computeBoundingSphere(); g.computeBoundingBox();
        return g;
    }
}

/** Extrude a side profile [[z,y],...] across x from x0 to x1. taper(x,y,z) => x scale (optional). Flat-shaded. */
export function extrude(points, x0, x1, taper = null) {
    const shape = new THREE.Shape(points.map(([z, y]) => new THREE.Vector2(z, y)));
    const g = new THREE.ExtrudeGeometry(shape, { depth: x1 - x0, bevelEnabled: false, curveSegments: 1 });
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
        const sx = p.getX(i), sy = p.getY(i), sz = p.getZ(i);
        let x = x1 - sz; const y = sy, z = sx;
        if (taper) x *= taper(x, y, z);
        p.setXYZ(i, x, y, z);
    }
    g.deleteAttribute('uv');
    g.computeVertexNormals();
    return g;
}
/** Smooth normals for a triangle soup (flat xyz array, three vertices per triangle): faces that meet at a vertex within
 *  `crease` degrees are averaged, so curved runs shade smooth and real edges stay hard. Coplanar triangles count once so
 *  big faces do not outweigh thin strips. Returns the normals (same layout). */
export function soupNormals(pos, crease = 40) {
    const nT = pos.length / 9, fn = new Float32Array(nT * 3), cos = Math.cos(crease * Math.PI / 180), map = new Map(), out = new Float32Array(pos.length);
    const key = i => Math.round(pos[i * 3] * 2000) + '_' + Math.round(pos[i * 3 + 1] * 2000) + '_' + Math.round(pos[i * 3 + 2] * 2000);
    for (let t = 0; t < nT; t++) {
        const o = t * 9, ux = pos[o + 3] - pos[o], uy = pos[o + 4] - pos[o + 1], uz = pos[o + 5] - pos[o + 2], vx = pos[o + 6] - pos[o], vy = pos[o + 7] - pos[o + 1], vz = pos[o + 8] - pos[o + 2];
        let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const l = Math.hypot(x, y, z);
        if (l > 1e-12) { x /= l; y /= l; z /= l; } else { x = y = z = 0; }
        fn[t * 3] = x; fn[t * 3 + 1] = y; fn[t * 3 + 2] = z;
        if (!l) continue;
        for (let k = 0; k < 3; k++) {
            const kk = key(t * 3 + k); let q = map.get(kk); if (!q) map.set(kk, q = []);
            if (!q.some(f => f[0] * x + f[1] * y + f[2] * z > 0.9995)) q.push([x, y, z]);
        }
    }
    for (let t = 0; t < nT; t++) {
        const x = fn[t * 3], y = fn[t * 3 + 1], z = fn[t * 3 + 2];
        for (let k = 0; k < 3; k++) {
            let sx = 0, sy = 0, sz = 0;
            for (const f of map.get(key(t * 3 + k)) || []) if (f[0] * x + f[1] * y + f[2] * z >= cos) { sx += f[0]; sy += f[1]; sz += f[2]; }
            const l = Math.hypot(sx, sy, sz), o = (t * 3 + k) * 3;
            if (l > 1e-6) { out[o] = sx / l; out[o + 1] = sy / l; out[o + 2] = sz / l; } else { out[o] = x; out[o + 1] = y; out[o + 2] = z; }
        }
    }
    return out;
}
/** Average the normals of faces that meet at a vertex within `crease` degrees (non-indexed geometry): curved runs
 *  shade smooth, real edges stay hard. Coplanar triangles count once so big caps do not outweigh thin strips. */
export function smoothNormals(g, crease = 40) {
    const p = g.attributes.position, n = g.attributes.normal, cos = Math.cos(crease * Math.PI / 180), map = new Map();
    const key = i => Math.round(p.getX(i) * 2000) + '_' + Math.round(p.getY(i) * 2000) + '_' + Math.round(p.getZ(i) * 2000);
    for (let i = 0; i < p.count; i++) {
        const k = key(i), x = n.getX(i), y = n.getY(i), z = n.getZ(i);
        if (!(x * x + y * y + z * z > 0.5)) continue;
        let l = map.get(k); if (!l) map.set(k, l = []);
        if (!l.some(q => q[0] * x + q[1] * y + q[2] * z > 0.9995)) l.push([x, y, z]);
    }
    const out = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
        const x = n.getX(i), y = n.getY(i), z = n.getZ(i); let sx = 0, sy = 0, sz = 0;
        for (const q of map.get(key(i)) || []) if (q[0] * x + q[1] * y + q[2] * z >= cos) { sx += q[0]; sy += q[1]; sz += q[2]; }
        const l = Math.hypot(sx, sy, sz);
        if (l > 1e-6) { out[i * 3] = sx / l; out[i * 3 + 1] = sy / l; out[i * 3 + 2] = sz / l; } else { out[i * 3] = x; out[i * 3 + 1] = y; out[i * 3 + 2] = z; }
    }
    n.array.set(out); n.needsUpdate = true;
    return g;
}
/** Body shell: a side profile [[z,y],...] extruded across x with its two long edges rounded (`size` m down the
 *  profile, `thick` m in from each side) and smooth shading across gentle bends. warp(x,y,z) => [x,y,z] (optional). */
export function shell(points, x0, x1, warp = null, { size = 0.05, thick = 0.06, segs = 2, crease = 50 } = {}) {
    const shape = new THREE.Shape(points.map(([z, y]) => new THREE.Vector2(z, y)));
    const g = new THREE.ExtrudeGeometry(shape, { depth: x1 - x0 - 2 * thick, bevelEnabled: true, bevelSize: size, bevelOffset: -size, bevelThickness: thick, bevelSegments: segs, curveSegments: 1 });
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
        const x = x1 - thick - p.getZ(i), y = p.getY(i), z = p.getX(i);
        if (warp) { const w = warp(x, y, z); p.setXYZ(i, w[0], w[1], w[2]); } else p.setXYZ(i, x, y, z);
    }
    g.deleteAttribute('uv');
    g.computeVertexNormals();
    return smoothNormals(g, crease);
}
/** front-most (side=-1) or rear-most (side=1) z of a profile polygon at height y */
export function profileZ(points, y, side) {
    let best = side < 0 ? Infinity : -Infinity;
    for (let i = 0; i < points.length; i++) {
        const [z0, y0] = points[i], [z1, y1] = points[(i + 1) % points.length];
        if ((y0 - y) * (y1 - y) > 0 || y0 === y1) continue;
        const z = z0 + (z1 - z0) * (y - y0) / (y1 - y0);
        best = side < 0 ? Math.min(best, z) : Math.max(best, z);
    }
    if (!Number.isFinite(best)) best = side < 0 ? Math.min(...points.map(p => p[0])) : Math.max(...points.map(p => p[0])); // y outside the profile
    return best;
}
/** [min, max] y of a side profile [[z,y]] on the vertical line at z, or null outside it */
export function spanY(poly, z) {
    let lo = Infinity, hi = -Infinity;
    for (let i = 0; i < poly.length; i++) {
        const a = poly[i], c = poly[(i + 1) % poly.length];
        if ((a[0] - z) * (c[0] - z) > 0 || a[0] === c[0]) continue;
        const y = a[1] + (c[1] - a[1]) * (z - a[0]) / (c[0] - a[0]);
        lo = Math.min(lo, y); hi = Math.max(hi, y);
    }
    return hi > lo ? [lo, hi] : null;
}
/** box between two points (beam) */
export function beamM(a, b, w, h) {
    const d = new THREE.Vector3().subVectors(b, a); const len = d.length();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), d.normalize());
    return new THREE.Matrix4().compose(new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5), q, new THREE.Vector3(w, h, len));
}
export function mergeGeos(a, b) {
    const out = new Batch();
    for (const g of [a, b]) {
        const p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color, m = g.attributes.aMat;
        for (let i = 0; i < p.count; i++) {
            out.pos.push(p.getX(i), p.getY(i), p.getZ(i)); out.nor.push(n.getX(i), n.getY(i), n.getZ(i));
            out.col.push(c.getX(i), c.getY(i), c.getZ(i)); out.mat.push(m.getX(i), m.getY(i), m.getZ(i), m.getW(i));
        }
        for (let i = 0; i < g.index.count; i++) out.idx.push(g.index.getX(i) + out.n);
        out.n += p.count;
    }
    return out.build();
}

// ---------------------------------------------------------------------------
//  Shared palette + material params
// ---------------------------------------------------------------------------
export const C = {
    glass: '#1b242c', glassDark: '#11171c', tyre: '#141517', rim: '#a3a8ae', rimDark: '#3a3d42', trim: '#18191c', plastic: '#232529', head: '#f4f1e6',
    drl: '#fffaf0', tail: '#b0121a', tailDark: '#5a0a0e', amber: '#ff8a1c', reverse: '#e8e8e8', chrome: '#c9ced4', grille: '#0d0e10',
    plate: '#f2f2f2', euBlue: '#1f3d99', plateText: '#2a2d33', waText: '#26407a', seal: '#0b0c0e',
};
// aMat = (emissive, roughness, metalness, paint). Emissive codes: < 10 = plain (headlights/markers, ×light),
// 10..19 = tail lamp (base e − 10; brighter when braking), 20..29 = always-lit sign (base e − 20, not affected by lights)
export const GLASS = { r: 0.04, m: 0.6 }, HEAD = { e: 0.5, r: 0.12 }, DRL = { e: 0.8, r: 0.2 }, TAIL = { e: 10.42, r: 0.18 }, TYREM = { r: 0.92 }, RIMM = { r: 0.32, m: 0.85 };
export const PAINT = { r: 0.32, m: 0.3, p: 1 };
export const SIGN = (e = 0.9) => ({ e: 20 + e, r: 0.3 });

/** Bake once into each finished model, after welding and before splitting it into tram sections or classic meshes.
 *  On painted vertices the colour is a multiplier for that car's paint. The other parts already carry their albedo.
 *  Work in the car's own frame so a hill, a turn or a reflection pass can't slide the shading across the body. */
export function bakeFleetFinish(g) {
    const { position, normal, color, aMat } = g.attributes;
    const smooth = THREE.MathUtils.smoothstep;
    const glassR = Math.fround(GLASS.r), glassM = Math.fround(GLASS.m), rimM = Math.fround(RIMM.m);
    const glass = i => aMat.getY(i) === glassR && aMat.getZ(i) === glassM;
    let sill = Infinity, lintel = -Infinity;
    for (let i = 0; i < position.count; i++) if (glass(i)) {
        const y = position.getY(i);
        sill = Math.min(sill, y); lintel = Math.max(lintel, y);
    }
    for (let i = 0; i < position.count; i++) {
        if (aMat.getX(i) !== 0) continue; // keep lamps and destination signs calibrated
        const y = position.getY(i), up = normal.getY(i);
        if (glass(i)) {
            // Dark lower seal and a cooler, clearer upper edge. Keep each model's darker privacy glass.
            const t = smooth(y, sill, lintel);
            color.setXYZ(i, color.getX(i) * (0.62 + 0.78 * t), color.getY(i) * (0.66 + 1.04 * t), color.getZ(i) * (0.72 + 1.16 * t));
            aMat.setY(i, GLASS.r + (1 - t) * 0.075);
            continue;
        }
        const film = 1 - smooth(y, 0.12, 0.54);
        let k = 1 - 0.24 * film;
        if (aMat.getW(i) % 2 === 1) {
            // Light catches the rolled shoulder. The sill, lower valance and underside pick up road dust.
            const roll = Math.max(0, 4 * up * (1 - up));
            k *= 1 + 0.09 * roll - 0.24 * Math.max(0, -up);
            aMat.setY(i, aMat.getY(i) + 0.105 * film - 0.035 * roll);
        } else if (aMat.getZ(i) === rimM || aMat.getY(i) === Math.fround(TYREM.r)) {
            // The upper wheel sits in the arch's shade. A brighter machined edge remains around the spokes.
            k *= 1 - 0.43 * smooth(y, 0.36, 0.65);
            if (aMat.getZ(i) === rimM) {
                const face = Math.abs(normal.getX(i));
                k *= 0.65 + 0.39 * face;
                aMat.setY(i, 0.41 - 0.14 * face);
            }
        }
        color.setXYZ(i, color.getX(i) * k, color.getY(i) * k, color.getZ(i) * k);
    }
    return g;
}

// ---------------------------------------------------------------------------
//  Wheels: a surface of revolution about the axle (x), built only where it can be seen
// ---------------------------------------------------------------------------
/** Revolve a profile [[r, x], ...] (x = outward along the axle) about the axle into `out` (flat xyz soup). The profile
 *  runs from the inner side to the outer side, so the faces point away from the axle / outward. */
function revolve(out, pts, segs) {
    for (let k = 0; k + 1 < pts.length; k++) {
        const [r0, x0] = pts[k], [r1, x1] = pts[k + 1];
        for (let i = 0; i < segs; i++) {
            const a0 = i / segs * Math.PI * 2, a1 = (i + 1) / segs * Math.PI * 2, c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
            const A = [x0, r0 * c0, r0 * s0], B = [x0, r0 * c1, r0 * s1], Cc = [x1, r1 * c1, r1 * s1], D = [x1, r1 * c0, r1 * s0];
            if (r0 > 1e-6) out.push(...A, ...B, ...D);
            if (r1 > 1e-6) out.push(...B, ...Cc, ...D);
        }
    }
    return out;
}
const WHEEL_PARTS = new Map();
/** unit wheel (radius 1, width 1, outer face toward +x) as soups per part; detail 0 = parked (two wheels on one
 *  barrel are built by the caller), 1 = standard, 2 = detailed, 3 = close-up */
function wheelParts(detail, spokes, twin) {
    const key = detail + '|' + spokes + '|' + twin; let w = WHEEL_PARTS.get(key); if (w) return w;
    const lite = detail < 2, N = detail > 2 ? 24 : lite ? 12 : 14, tyre = [], lip = [], well = [], face = [], disc = [];
    // tyre: flat inner face, tread, rounded outer shoulder, sidewall down to the rim
    revolve(tyre, detail > 2
        ? [[0, -0.5], [0.94, -0.5], [1, -0.4], [1, 0.36], [0.985, 0.44], [0.93, 0.5], [0.8, 0.52], [0.675, 0.49]]
        : lite ? [[0, -0.5], [1, -0.5], [1, 0.4], [0.675, 0.5]] : [[0, -0.5], [1, -0.5], [1, 0.38], [0.94, 0.5], [0.675, 0.5]], N);
    revolve(lip, lite ? [[0.675, 0.5], [0.63, 0.48], [0.6, 0.34]] : [[0.675, 0.49], [0.66, 0.5], [0.62, 0.47], [0.6, 0.34]], N); // bright rim flange
    revolve(well, lite ? [[0.6, 0.34], [0, 0.12]] : [[0.6, 0.34], [0.58, 0.1], [0, 0.1]], N);    // dark barrel behind the spokes
    if (detail > 2) revolve(disc, [[0.5, 0.16], [0.5, 0.2], [0.2, 0.2]], N);                      // brake disc
    // spokes: tapered blades from the hub to the flange, standing proud of the barrel; hub cap in the middle
    const tri = (A, B, Cc, ref) => { // wound to face `ref`
        const ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = Cc[0] - A[0], vy = Cc[1] - A[1], vz = Cc[2] - A[2];
        if ((uy * vz - uz * vy) * ref[0] + (uz * vx - ux * vz) * ref[1] + (ux * vy - uy * vx) * ref[2] >= 0) face.push(...A, ...B, ...Cc); else face.push(...A, ...Cc, ...B);
    };
    const blade = (a, w0, w1, x0, x1) => {
        const c = Math.cos(a), s = Math.sin(a), P = (r, w, x) => [x, r * c - w * s, r * s + w * c];
        const A = P(0.14, -w0, x1), B = P(0.14, w0, x1), Cc = P(0.61, w1, x0), D = P(0.61, -w1, x0);
        tri(A, B, Cc, [1, 0, 0]); tri(A, Cc, D, [1, 0, 0]);
        if (detail > 2) {
            const A2 = P(0.14, -w0, 0.12), B2 = P(0.14, w0, 0.12), C2 = P(0.61, w1, 0.12), D2 = P(0.61, -w1, 0.12), t = [0, -s, c], u = [0, s, -c];
            tri(B, B2, C2, t); tri(B, C2, Cc, t); tri(A, A2, D2, u); tri(A, D2, D, u);
        }
    };
    for (let i = 0; i < spokes; i++) for (const d of twin ? [-0.15, 0.15] : [0]) blade(i / spokes * Math.PI * 2 + d, twin ? 0.05 : 0.085, twin ? 0.035 : 0.06, 0.36, 0.42);
    revolve(face, lite ? [[0.17, 0.37], [0, 0.45]] : [[0.17, 0.36], [0.15, 0.44], [0, 0.45]], detail > 2 ? 12 : lite ? 6 : 8);
    w = { tyre: [tyre, soupNormals(tyre, 50)], lip: [lip, soupNormals(lip, 60)], well: [well, soupNormals(well, 40)], face: [face, soupNormals(face, 30)], disc: disc.length ? [disc, soupNormals(disc, 30)] : null };
    WHEEL_PARTS.set(key, w);
    return w;
}
function placed(b, part, x, y, z, sx, sr, color, mat) {
    const [pos, nor] = part, P = new Array(pos.length), Nn = new Array(pos.length), flip = sx < 0;
    for (let i = 0; i < pos.length; i += 9) for (let k = 0; k < 3; k++) {
        const s = i + k * 3, d = i + (flip ? [0, 2, 1][k] : k) * 3; // mirrored wheels keep their winding
        P[d] = x + pos[s] * sx; P[d + 1] = y + pos[s + 1] * sr; P[d + 2] = z + pos[s + 2] * sr;
        Nn[d] = nor[s] * Math.sign(sx); Nn[d + 1] = nor[s + 1]; Nn[d + 2] = nor[s + 2];
    }
    b.tris(P, Nn, color, mat);
}
/** one wheel: centre (x, wr, z), s = side (+1 right, −1 left), tw = tyre width */
export function wheel(b, x, wr, z, s, tw, { detail = 2, rim = C.rim, spokes = 5, twin = false } = {}) {
    const w = wheelParts(detail, spokes, twin), start = b.n;
    placed(b, w.tyre, x, wr, z, s * tw, wr, C.tyre, TYREM);
    placed(b, w.lip, x, wr, z, s * tw, wr, rim, RIMM);
    placed(b, w.well, x, wr, z, s * tw, wr, '#1c1d20', { r: 0.6, m: 0.5 });
    if (w.disc) placed(b, w.disc, x, wr, z, s * tw, wr, '#8d9197', { r: 0.4, m: 0.9 });
    placed(b, w.face, x, wr, z, s * tw, wr, rim, RIMM);
    (b.hubs ??= []).push({ start, end: b.n, x, wr, z });
}
/** wheels of a vehicle: each tyre's outer face `inset` m inside the half-width W / 2 */
export function wheels(b, { W, wr, wz, tw = 0.22, inset = 0.04, rim = C.rim, spokes = 5, twin = false, detail = 2 }) {
    for (const z of wz) for (const s of [-1, 1]) wheel(b, s * (W / 2 - tw / 2 - inset), wr, z, s, tw, { detail, rim, spokes, twin });
}
/** parked-car wheels: one barrel per axle (both tyres and the dark space between them), 10 sides shaded round, and a
 *  rim disc on each outer face */
export function axleWheels(b, { wr, wz, half, rim = C.rim, sides = 10, disc = 8 }) {
    for (const z of wz) {
        const t = [], d = [];
        revolve(t, [[0, -1], [1, -1], [1, 1], [0, 1]], sides);
        if (disc) revolve(d, [[0.62, 1.004], [0, 1.004]], disc);
        const N = soupNormals(t, 50), Nd = soupNormals(d, 30);
        const put = (pos, nor, sx, color, mat) => placed(b, [pos, nor], 0, wr, z, sx, wr, color, mat);
        put(t, N, half, C.tyre, TYREM);
        if (disc) { put(d, Nd, half, rim, RIMM); put(d, Nd, -half, rim, RIMM); }
    }
}
export function lightPair(b, z, y, x, w, h, color, opts, dz = 0.08, rx = 0) {
    for (const s of [-1, 1]) b.add(BOX, M(s * x, y, z, w, h, dz, rx), color, opts);
}
/** number plate: 'eu' = 520×110 mm, blue strip; 'us' = 305×152 mm (Washington: white, dark-blue characters) */
export function plate(b, z, y, dir, style = 'eu', yellow = false) {
    if (style === 'us') {
        b.add(BOX, M(0, y, z, 0.31, 0.155, 0.02), C.plate, { r: 0.45 });
        b.add(BOX, M(0, y - 0.01, z + dir * 0.006, 0.24, 0.06, 0.012), C.waText, { r: 0.5 });
        b.add(BOX, M(0, y + 0.058, z + dir * 0.006, 0.2, 0.012, 0.012), '#8aa0c8', { r: 0.5 });
        return;
    }
    b.add(BOX, M(0, y, z, 0.52, 0.115, 0.02), yellow ? '#f4e9b8' : C.plate, { r: 0.45 });
    b.add(BOX, M(-0.235 * dir, y, z + dir * 0.004, 0.05, 0.115, 0.02), C.euBlue, { r: 0.45 }); // blue strip on the viewer's left
    b.add(BOX, M(0.025 * dir, y, z + dir * 0.006, 0.4, 0.065, 0.012), C.plateText, { r: 0.5 }); // characters (unreadable at game distance)
}
