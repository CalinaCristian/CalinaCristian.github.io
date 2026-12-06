// Car bodies (spec 22): every passenger car, van and pickup is one lofted hull (cross-sections along the car carry a
// crowned bonnet / roof, rounded shoulders, a side that tucks in at the sill and leans in above the wheels, tumblehome,
// wheel-arch openings, and glass that is part of the cabin surface), plus fittings laid onto that surface: lamps,
// grille, intakes, plates, shut lines, handles, mirrors. One spec gives three levels of detail: 0 = parked (a few
// hundred triangles), 1 = standard, 2 = close-up. forward = -z, ground at y = 0.
import * as THREE from '../vendor/three.module.min.js';
import { BOX, Batch, C, DRL, GLASS, HEAD, M, PAINT, RIMM, TAIL, TYREM, axleWheels, lightPair, profileZ, soupNormals, spanY, wheels } from './vehicle-geom.js';

const cl = THREE.MathUtils.clamp, sat = (v) => cl(v, 0, 1), lerp = (a, b, t) => a + (b - a) * t;
const ramp = (v, a, b) => { const t = sat((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const CH_Z = 0.6; // the body narrows and its corners sweep back over this length at both ends

/** round the corners of a side profile [[z,y]] (radius r, n segments per corner); open profiles keep their end points */
function fillet(pts, r, n, closed) {
    const N = pts.length, out = [];
    for (let i = 0; i < N; i++) {
        const p = pts[i];
        if (!closed && (i === 0 || i === N - 1)) { out.push(p); continue; }
        const a = pts[(i - 1 + N) % N], c = pts[(i + 1) % N], la = Math.hypot(a[0] - p[0], a[1] - p[1]), lc = Math.hypot(c[0] - p[0], c[1] - p[1]);
        const d = Math.min(r, la * 0.45, lc * 0.45);
        if (!(d > 0.004)) { out.push(p); continue; }
        const A = [p[0] + (a[0] - p[0]) * d / la, p[1] + (a[1] - p[1]) * d / la], B = [p[0] + (c[0] - p[0]) * d / lc, p[1] + (c[1] - p[1]) * d / lc];
        for (let k = 0; k <= n; k++) { const t = k / n, u = 1 - t; out.push([u * u * A[0] + 2 * u * t * p[0] + t * t * B[0], u * u * A[1] + 2 * u * t * p[1] + t * t * B[1]]); }
    }
    return out;
}
/** rounding cuts the extreme corners: stretch the result back to the source profile's length (z) and top (y above y0) */
function refit(pts, src, y0 = null) {
    const ext = (q, k) => [Math.min(...q.map(p => p[k])), Math.max(...q.map(p => p[k]))];
    const [a0, a1] = ext(src, 0), [b0, b1] = ext(pts, 0), [, t0] = ext(src, 1), [, t1] = ext(pts, 1);
    const sz = (a1 - a0) / (b1 - b0), base = y0 ?? 0, sy = y0 === null ? 1 : (t0 - base) / Math.max(1e-6, t1 - base);
    return pts.map(([z, y]) => [a0 + (z - b0) * sz, y > base ? base + (y - base) * sy : y]);
}

/** the parked model's profile: the nose and the tail end in one upright face each (the points within 7 cm of either end) */
function flatEnds(pts) {
    const z0 = Math.min(...pts.map(p => p[0])), z1 = Math.max(...pts.map(p => p[0]));
    return pts.map(([z, y]) => [z < z0 + 0.07 ? z0 : z > z1 - 0.07 ? z1 : z, y]);
}
/** the hull surface as triangle soups per material key + a caster to lay fittings on it */
function carHull(o, d) {
    const { W, L, belt, top } = o, hw = W / 2, cheap = d === 0, lite = d === 1, trim = cheap ? (o.trim || 0) : 0; // trim: how far the parked model is simplified (0 … 7)
    const low = cheap ? flatEnds(o.low) : refit(fillet(o.low, o.noseR ?? 0.1, d > 2 ? 4 : lite ? 1 : 2, true), o.low);
    const gh = o.gh ? (cheap ? o.gh : refit(fillet(o.gh, o.roofRound ?? 0.2, d > 2 ? 4 : lite ? 2 : 3, false), o.gh, belt)) : null;
    const ghC = gh && [...gh, [gh[gh.length - 1][0], gh[gh.length - 1][1] - 0.15], [gh[0][0], gh[0][1] - 0.15]];
    const zMin = Math.min(...low.map(p => p[0])), zMax = Math.max(...low.map(p => p[0])), yLow = Math.min(...low.map(p => p[1]));
    const zA = -L / 2 + CH_Z, zB = L / 2 - CH_Z, kPlan = (o.chamfer ?? 0.09) * 1.5 / hw, bowK = o.bow ?? 0.11;
    const endT = (z) => sat(Math.max((zA - z) / CH_Z, (z - zB) / CH_Z));
    const plan = (z) => { const t = endT(z); return 1 - kPlan * t * t; };
    const bowZ = (x, z) => z + (z < zA ? 1 : z > zB ? -1 : 0) * bowK * endT(z) * x * x / (hw * hw);
    const ra = o.wr + (o.archGap ?? 0.045);
    const archAt = (z) => { let e = -1; if (!cheap) for (const wz of o.wz) { const dz = Math.abs(z - wz); if (dz < ra) e = Math.max(e, o.wr + Math.sqrt(ra * ra - dz * dz)); } return e; };
    const yW = Math.min(2 * o.wr + 0.04, belt - 0.15), tuck = cheap ? 0 : (o.tuck ?? 0.035), leanK = o.lean ?? 0.022;
    const sideW = (y, z) => hw * plan(z) * (1 - tuck * sat((yW - y) / (yW - yLow)) ** 2 - leanK * sat((y - yW) / (belt - yW)) ** 2);
    const flare = (y, z, e) => { if (cheap) return 0; let f = 0; for (const wz of o.wz) f = Math.max(f, sat(1 - Math.abs(z - wz) / (ra + 0.22))); return (o.flare ?? 0.014) * f * sat(1 - (y - e) / 0.28); };
    // windscreen / rear window: curved in plan (the centre line runs ahead of / behind the pillars)
    const wsZ = o.ws ? [o.ws[0][0], o.ws[1][0]] : null, rwZ = o.rw ? [o.rw[0][0], o.rw[1][0]] : null;
    const wsBow = cheap ? 0 : (o.wsBow ?? 0.1), rwBow = cheap || !rwZ || zMax - rwZ[1] < 0.4 ? 0 : (o.rwBow ?? 0.06); // (a tailgate is bowed by the tail itself)
    const topShift = (z) => (wsZ ? -wsBow * ramp(z, wsZ[0] - 0.35, wsZ[0]) * (1 - ramp(z, wsZ[1], wsZ[1] + 0.5)) : 0) + (rwZ ? rwBow * ramp(z, rwZ[0] - 0.4, rwZ[0]) * (1 - ramp(z, rwZ[1], rwZ[1] + 0.3)) : 0);
    const wsG = wsZ && [wsZ[0] + 0.07, wsZ[1] - (cheap ? 0.03 : 0.09)], rwG = rwZ && [rwZ[0] + (cheap ? 0.03 : 0.08), rwZ[1] - 0.05];
    const wins = (o.side || []).map(poly => ({ poly: poly.map(([z, y]) => [z, y - 0.03]), za: Math.min(...poly.map(q => q[0])), zb: Math.max(...poly.map(q => q[0])), tint: poly.tint }));
    const clad = !cheap && o.clad;

    /** cross-section at z: named points [x, y, w] (w = share of the windscreen bow) from the roof centre to the lower edge */
    const sec = (z) => {
        const sl = spanY(low, z); if (!sl) return null;
        const y0 = sl[0], y1 = sl[1], yS = gh ? y1 : Math.min(y1, belt);
        let yR = y1; if (ghC) { const sg = spanY(ghC, z); if (sg && sg[1] > yR) yR = sg[1]; }
        const hc = Math.max(0, yR - yS), H = yS - y0, pl = plan(z);
        const cS = cheap ? 0 : (o.crownB ?? 0.03) * pl * sat(H / 0.3), c = cheap ? 0 : lerp(cS, o.crownR ?? 0.035, sat(hc / 0.25));
        const yE = yS - cS, e = Math.min(Math.max(y0, archAt(z)), yE - 0.01);
        const rs = Math.min(o.shoulderR ?? 0.055, 0.45 * (yE - e)), y7 = yE - rs, x7 = sideW(y7, z);
        const xc0 = x7 - rs - (cheap ? 0 : 0.012), cabW = (y) => xc0 * (1 - o.taper * sat((y - yE) / Math.max(0.05, top - belt)));
        const rr = Math.min(o.roofR ?? 0.07, 0.4 * hc), y4 = yR - c - rr, x4 = cabW(y4), x2 = Math.max(0.02, x4 - rr * 0.9);
        const P = [];
        if (!cheap) P.push(['t0', 0, yR, 1], ['t1', 0.55 * x2, yR - 0.22 * c, 0.7]);
        P.push(['t2', x2, yR - c, 0]);
        if (d > 2) P.push(['t3', x4 - 0.3 * rr, y4 + 0.68 * rr, 0]);
        P.push(['p4', x4, y4, 0], ['p5', xc0, yE, 0]);
        if (d > 1) P.push(['p6', x7 - rs, yE - 0.003, 0]);
        if (d > 2) P.push(['p6m', x7 - 0.3 * rs, yE - 0.3 * rs, 0]);
        if (trim < 4) P.push(['p7', x7, y7, 0]); // (4: no shoulder row)
        if (!cheap) {
            let y8 = e + 0.55 * (y7 - e);
            if (clad || d > 2) { const y9 = Math.min(e + (o.cladH ?? 0.085), e + 0.5 * (y7 - e)); y8 = Math.max(y8, y9 + 0.3 * (y7 - y9)); P.push(['p8', sideW(y8, z) + flare(y8, z, e), y8, 0], ['p9', sideW(y9, z) + flare(y9, z, e) + (clad ? 0.006 : 0), y9, 0]); }
            else P.push(['p8', sideW(y8, z) + flare(y8, z, e), y8, 0]);
        }
        P.push(['p10', sideW(e, z) + flare(e, z, e) + (clad ? 0.006 : 0), e, 0]);
        return { z, P, y0, yE, y4, yR, hc, e, mid: (y0 + yR) / 2, arch: e > y0 + 0.004, xb: sideW(y0, z), cabW, sh: topShift(z) };
    };
    // ---- stations: profile corners, arches, glass edges; long straight runs stay long ----
    const st = [[zMin + 0.001, 9], [zMax - 0.001, 9]], add = (z, p) => { if (z > zMin + 0.003 && z < zMax - 0.003) st.push([z, p]); };
    for (const p of low) add(p[0], 2);
    if (gh) for (const p of gh) add(p[0], 3);
    if (cheap) { if (trim < 2) { add(zA, 1); add(zB, 1); } if (!gh) for (const w of wins) { add(w.za, 3); add(w.zb, 3); } }
    else {
        const n = d > 2 ? 12 : lite ? 6 : 8;
        for (const wz of o.wz) { for (let i = 0; i <= n; i++) add(wz + ra * 0.999 * Math.cos(Math.PI * i / n), 5); add(wz - ra - 0.015, 4); add(wz + ra + 0.015, 4); }
        for (const w of wins) for (const q of w.poly) add(q[0], 6);
        for (const g of [wsG, rwG, o.roofGlass, o.topDark]) if (g) { add(g[0], 6); add(g[1], 6); }
        if (wsZ) add(wsZ[0] - 0.02, 6);
    }
    st.sort((p, q) => p[0] - q[0]);
    const zs = [], gap = cheap ? [0.012, 0.08, 0.08, 0.08, 0.08, 0.08, 0.16, 0.16][trim] : d > 2 ? 0.012 : lite ? 0.05 : 0.024;
    for (const s of st) { const l = zs[zs.length - 1]; if (l && s[0] - l[0] < gap) { if (s[1] > l[1]) zs[zs.length - 1] = s; } else zs.push(s); }
    const Z = [];
    for (let i = 0; i < zs.length; i++) {
        Z.push(zs[i][0]);
        if (cheap || i + 1 === zs.length) continue;
        const a = zs[i][0], c = zs[i + 1][0], max = endT((a + c) / 2) > 0 ? (d > 2 ? 0.07 : lite ? 0.17 : 0.11) : (d > 2 ? 0.22 : lite ? 0.8 : 0.42), n = Math.ceil((c - a) / max);
        for (let k = 1; k < n; k++) Z.push(a + (c - a) * k / n);
    }
    const S = Z.map(sec).filter(Boolean);
    // ---- skin ----
    const soup = new Map(), put = (key) => { let l = soup.get(key); if (!l) soup.set(key, l = []); return l; };
    const V = (x, y, z, sh = 0) => [x, y, bowZ(x, cl(z + sh, zMin, zMax))];
    const quad = (key, p0, p1, p2, p3, ref) => { // wound to face `ref` (a direction)
        const l = put(key), ux = p2[0] - p0[0], uy = p2[1] - p0[1], uz = p2[2] - p0[2], vx = p3[0] - p1[0], vy = p3[1] - p1[1], vz = p3[2] - p1[2];
        const f = (uy * vz - uz * vy) * ref[0] + (uz * vx - ux * vz) * ref[1] + (ux * vy - uy * vx) * ref[2] >= 0;
        for (const [a, c, e] of f ? [[p0, p1, p2], [p0, p2, p3]] : [[p0, p2, p1], [p0, p3, p2]]) {
            const ax = c[0] - a[0], ay = c[1] - a[1], az = c[2] - a[2], bx = e[0] - a[0], by = e[1] - a[1], bz = e[2] - a[2];
            if (Math.hypot(ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx) > 2e-7) l.push(...a, ...c, ...e);
        }
    };
    const inR = (r, z) => r && z > r[0] && z < r[1];
    const topKey = (zm) => inR(wsG, zm) ? 'glass' : inR(rwG, zm) ? 'glassR' : inR(o.roofGlass, zm) ? 'glassR' : inR(o.topDark, zm) ? 'cover' : (!cheap && wsZ && zm > wsZ[0] - 0.02 && zm < wsG[0]) ? 'cowl' : 'paint';
    const pillarZone = (zm) => wins.length > 1 && zm > wins[0].za && zm < wins[wins.length - 1].zb;
    const at = (s, name) => s.P.find(q => q[0] === name);
    for (let i = 0; i + 1 < S.length; i++) {
        const A = S[i], B = S[i + 1], zm = (A.z + B.z) / 2, n = A.P.length, cy = (A.mid + B.mid) / 2;
        const win = wins.find(w => zm > w.za && zm < w.zb);
        for (const s of [1, -1]) {
            const pa = A.P.map(q => V(s * q[1], q[2], A.z, A.sh * q[3])), pb = B.P.map(q => V(s * q[1], q[2], B.z, B.sh * q[3]));
            for (let k = 0; k + 1 < n; k++) {
                const name = A.P[k][0], ref = [(pa[k][0] + pb[k + 1][0]) / 2, (pa[k][1] + pb[k + 1][1]) / 2 - cy, 0];
                if (name === 't0' || name === 't1') ref[0] = 0, ref[1] = 1;
                if (name !== 'p4') { quad(name === 't0' || name === 't1' ? topKey(zm) : name === 'p9' && clad ? 'clad' : 'paint', pa[k], pa[k + 1], pb[k + 1], pb[k], ref); continue; }
                // cabin side: frame, glass, frame
                const frame = pillarZone(zm) && !win ? 'pillar' : 'paint';
                const gl = (S0, z) => {
                    const lo = S0.yE + 0.018, hi = S0.y4 - 0.014; if (hi - lo < 0.03) return null;
                    if (cheap) return [hi + 0.014, lo - 0.018];
                    const sp = win && spanY(win.poly, z); if (!sp) return null;
                    const t = cl(sp[1], lo, hi), bt = cl(sp[0], lo, hi); return t - bt > 0.01 ? [t, bt] : null;
                };
                const on = (S0, z, y) => V(s * S0.cabW(y), y, z);
                const cab = cheap ? (A.hc > 0.12 || B.hc > 0.12) && (gh || win) : !!win;
                const ga = cab && gl(A, A.z + 0.0015), gb = cab && gl(B, B.z - 0.0015);
                if (!ga && !gb) { quad(frame, pa[k], pa[k + 1], pb[k + 1], pb[k], ref); continue; }
                const mA = (A.y4 + A.yE) / 2, mB = (B.y4 + B.yE) / 2, a = ga || [mA, mA], c = gb || [mB, mB];
                const a0 = on(A, A.z, a[0]), a1 = on(A, A.z, a[1]), b0 = on(B, B.z, c[0]), b1 = on(B, B.z, c[1]);
                quad(frame, pa[k], a0, b0, pb[k], ref); quad(win?.tint ? 'glassR' : 'glass', a0, a1, b1, b0, ref); quad(frame, a1, pa[k + 1], pb[k + 1], b1, ref);
            }
        }
        if (cheap) quad(topKey(zm), V(-A.P[0][1], A.P[0][2], A.z), V(A.P[0][1], A.P[0][2], A.z), V(B.P[0][1], B.P[0][2], B.z), V(-B.P[0][1], B.P[0][2], B.z), [0, 1, 0]);
    }
    // belly: the lower fascia at both ends (rows across the car), flat dark panels between (narrow between the wheels of an axle)
    if (!cheap) {
        const belly = (A, B, nar, m, key, rz) => {
            const xa = A.xb - (nar ? 0.3 : 0), xc = B.xb - (nar ? 0.3 : 0);
            for (let j = 0; j < m; j++) { const u0 = -1 + 2 * j / m, u1 = -1 + 2 * (j + 1) / m; quad(key, V(u0 * xa, A.y0, A.z), V(u1 * xa, A.y0, A.z), V(u1 * xc, B.y0, B.z), V(u0 * xc, B.y0, B.z), [0, -1, rz]); }
        };
        let run = -1, runNar = false;
        for (let i = 0; i + 1 < S.length; i++) {
            const A = S[i], B = S[i + 1], nar = A.arch && B.arch, end = endT((A.z + B.z) / 2) > 0 || Math.abs(B.y0 - A.y0) > 0.002;
            if (run >= 0 && (end || nar !== runNar)) { belly(S[run], A, runNar, 1, 'under', 0); run = -1; }
            if (end) belly(A, B, nar, cheap ? 1 : lite ? 2 : 4, Math.abs(B.y0 - A.y0) / (B.z - A.z) > 0.12 ? 'paint' : 'under', B.y0 > A.y0 ? 0.5 : -0.5);
            else if (run < 0) { run = i; runNar = nar; }
        }
        if (run >= 0) belly(S[run], S[S.length - 1], runNar, 1, 'under', 0);
    }
    // end caps: rows across the car between the two halves of the end section
    for (const [E, dir] of [[S[0], -1], [S[S.length - 1], 1]]) {
        const m = trim > 2 ? 1 : cheap || lite ? 2 : 4, P = E.P;
        for (let k = 0; k + 1 < P.length; k++) for (let j = 0; j < m; j++) {
            const u0 = -1 + 2 * j / m, u1 = -1 + 2 * (j + 1) / m;
            quad('paint', V(u0 * P[k][1], P[k][2], E.z, E.sh * P[k][3]), V(u1 * P[k][1], P[k][2], E.z, E.sh * P[k][3]), V(u1 * P[k + 1][1], P[k + 1][2], E.z, E.sh * P[k + 1][3]), V(u0 * P[k + 1][1], P[k + 1][2], E.z, E.sh * P[k + 1][3]), [0, 0, dir]);
        }
    }
    // smooth normals over the whole hull, then the wheel housings (their own surfaces)
    const keys = [...soup.keys()], all = [].concat(...keys.map(k => soup.get(k))), nor = soupNormals(all, 50), parts = [];
    let off = 0; for (const k of keys) { const p = soup.get(k); parts.push({ key: k, pos: p, nor: nor.subarray(off, off + p.length) }); off += p.length; }
    if (!cheap) {
        const lin = [];
        for (const wz of o.wz) for (const s of [1, -1]) {
            const ring = S.filter(q => Math.abs(q.z - wz) < ra + 0.02).map(q => { const p = at(q, 'p10'), v = V(s * p[1], p[2], q.z); return [v, [v[0] - s * 0.3, v[1], v[2]]]; });
            if (ring.length < 3) continue;
            const cz = (ring[0][0][2] + ring[ring.length - 1][0][2]) / 2, xi = ring[Math.floor(ring.length / 2)][1][0], yb = Math.min(ring[0][0][1], ring[ring.length - 1][0][1]);
            const tri = (a, c, e, ref) => { const ux = c[0] - a[0], uy = c[1] - a[1], uz = c[2] - a[2], vx = e[0] - a[0], vy = e[1] - a[1], vz = e[2] - a[2]; if ((uy * vz - uz * vy) * ref[0] + (uz * vx - ux * vz) * ref[1] + (ux * vy - uy * vx) * ref[2] >= 0) lin.push(...a, ...c, ...e); else lin.push(...a, ...e, ...c); };
            for (let i = 0; i + 1 < ring.length; i++) {
                const [o0, i0] = ring[i], [o1, i1] = ring[i + 1], ref = [0, o.wr - (o0[1] + o1[1]) / 2, cz - (o0[2] + o1[2]) / 2];
                tri(o0, i0, i1, ref); tri(o0, i1, o1, ref);
                tri([xi, yb, cz], [xi, i0[1], i0[2]], [xi, i1[1], i1[2]], [s, 0, 0]);
            }
        }
        parts.push({ key: 'under', pos: lin, nor: soupNormals(lin, 50) });
    }
    return { parts, cast: new Caster(all), sec, sideW, plan, zMin, zMax, ra, low, S };
}

/** finds the hull surface along an axis: the base every fitting is laid on */
class Caster {
    constructor(pos) { this.p = pos; this.grid = [null, null, null]; }
    /** triangles bucketed along the first cross axis (most lines only meet a few of them) */
    buckets(axis) {
        if (this.grid[axis]) return this.grid[axis];
        const p = this.p, a = (axis + 1) % 3, N = 48; let lo = Infinity, hi = -Infinity;
        for (let i = a; i < p.length; i += 3) { if (p[i] < lo) lo = p[i]; if (p[i] > hi) hi = p[i]; }
        const k = N / Math.max(1e-6, hi - lo), cells = Array.from({ length: N }, () => []);
        for (let i = 0; i < p.length; i += 9) {
            const u0 = Math.min(p[i + a], p[i + 3 + a], p[i + 6 + a]), u1 = Math.max(p[i + a], p[i + 3 + a], p[i + 6 + a]);
            for (let c = Math.max(0, Math.floor((u0 - lo) * k - 1e-6)); c <= Math.min(N - 1, Math.floor((u1 - lo) * k + 1e-6)); c++) cells[c].push(i);
        }
        return (this.grid[axis] = { lo, k, N, cells });
    }
    /** extreme coordinate along `axis` (0 x, 1 y, 2 z) on the line through (u, v) in the two other axes (cyclic order);
     *  dir +1 = largest, −1 = smallest; null when the line misses the hull */
    hit(axis, u, v, dir) {
        const p = this.p, a = (axis + 1) % 3, b = (axis + 2) % 3, g = this.buckets(axis), ci = Math.floor((u - g.lo) * g.k); let best = null;
        if (ci < -1 || ci > g.N) return null;
        for (const i of g.cells[Math.min(g.N - 1, Math.max(0, ci))]) {
            const ax = p[i + a], ay = p[i + b], bx = p[i + 3 + a], by = p[i + 3 + b], cx = p[i + 6 + a], cy = p[i + 6 + b];
            if ((u < ax && u < bx && u < cx) || (u > ax && u > bx && u > cx) || (v < ay && v < by && v < cy) || (v > ay && v > by && v > cy)) continue;
            const den = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy); if (Math.abs(den) < 1e-12) continue;
            const l1 = ((by - cy) * (u - cx) + (cx - bx) * (v - cy)) / den, l2 = ((cy - ay) * (u - cx) + (ax - cx) * (v - cy)) / den, l3 = 1 - l1 - l2;
            if (l1 < -1e-4 || l2 < -1e-4 || l3 < -1e-4) continue;
            const w = l1 * p[i + axis] + l2 * p[i + 3 + axis] + l3 * p[i + 6 + axis];
            if (best === null || (dir > 0 ? w > best : w < best)) best = w;
        }
        return best;
    }
}

const BOXR = (() => { // a box shaded as a rounded pod (normals from the centre)
    const g = BOX.clone(), p = g.attributes.position, n = g.attributes.normal, v = new THREE.Vector3(), f = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); f.fromBufferAttribute(n, i); v.lerp(f, 0.35).normalize(); n.setXYZ(i, v.x, v.y, v.z); }
    return g;
})();

/** Fittings on a hull. T.z / T.x / T.y lay a patch on the front or rear (dir −1 / +1), a side (s) or the top. */
function fittings(b, o, d, hull) {
    const { cast } = hull, cheap = d === 0;
    // a patch follows the hull through its own vertices only; its depth layer (aMat, see vehicle-materials.js) keeps it
    // in front of the hull between them, and in front of the patches under it
    const patch = (axis, dir, grid, layer, color, mat, crease = 60) => {
        const a = (axis + 1) % 3, c = (axis + 2) % 3, flat = grid.flat(), cu = flat.reduce((s, q) => s + q[0], 0) / flat.length, cv = flat.reduce((s, q) => s + q[1], 0) / flat.length;
        const memo = new Map(), pull = layer * (cheap ? 3 : lite ? 2 : 1); // coarse patches cut deeper under the hull: pulled further
        const lay = (p) => { const k = p[0] + ',' + p[1]; let r = memo.get(k); if (r === undefined) memo.set(k, r = lay0(p)); return r; };
        const lay0 = ([u, v]) => {
            let w = null;
            for (let k = 0; k < 16 && w === null; k++) { w = cast.hit(axis, u, v, dir); if (w !== null && axis !== 1 && w * dir < 0.15) w = null; if (w === null) { u += (cu - u) * 0.07; v += (cv - v) * 0.07; } }
            if (w === null) return null;
            const q = [0, 0, 0]; q[axis] = w + dir * 0.0015 * layer; q[a] = u; q[c] = v; return q;
        };
        // refine where the hull bulges through the middle of a cell (rows / columns are split where it does)
        for (let pass = 0; pass < Math.max(1, d - 1) && !cheap; pass++) {
            let eu = 0, ev = 0;
            const mid = (p, q) => { const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], P = lay(p), Q = lay(q), Mm = lay(m); return P && Q && Mm ? ((P[axis] + Q[axis]) / 2 - Mm[axis]) * -dir : 0; };
            for (let j = 0; j < grid.length; j++) for (let i = 0; i + 1 < grid[j].length; i++) eu = Math.max(eu, mid(grid[j][i], grid[j][i + 1]));
            for (let j = 0; j + 1 < grid.length; j++) for (let i = 0; i < grid[j].length; i++) ev = Math.max(ev, mid(grid[j][i], grid[j + 1][i]));
            const tol = lite ? 0.012 : 0.006;
            if (eu <= tol && ev <= tol) break;
            const half = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
            if (eu > tol) grid = grid.map(row => row.flatMap((p, i) => i + 1 < row.length ? [p, half(p, row[i + 1])] : [p]));
            if (ev > tol) grid = grid.flatMap((row, j) => j + 1 < grid.length ? [row, row.map((p, i) => half(p, grid[j + 1][i]))] : [row]);
        }
        const pts = grid.map(row => row.map(lay));
        const pos = [];
        for (let j = 0; j + 1 < pts.length; j++) for (let i = 0; i + 1 < pts[j].length; i++) {
            const p0 = pts[j][i], p1 = pts[j][i + 1], p2 = pts[j + 1][i + 1], p3 = pts[j + 1][i]; if (!p0 || !p1 || !p2 || !p3) continue;
            const ux = p2[0] - p0[0], uy = p2[1] - p0[1], uz = p2[2] - p0[2], vx = p3[0] - p1[0], vy = p3[1] - p1[1], vz = p3[2] - p1[2];
            const nrm = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
            if (nrm[axis] * dir >= 0) pos.push(...p0, ...p1, ...p2, ...p0, ...p2, ...p3); else pos.push(...p0, ...p2, ...p1, ...p0, ...p3, ...p2);
        }
        if (pos.length) b.tris(pos, soupNormals(pos, crease), color, { ...mat, l: pull });
    };
    /** front / rear band between x0 and x1; top(u) / bot(u) give its edges (u = 0 at x0 … 1 at x1); n columns, r rows */
    const zBand = (dir, x0, x1, top, bot, n, r, layer, color, mat) => {
        const grid = [];
        for (let j = 0; j <= r; j++) { const row = []; for (let i = 0; i <= n; i++) { const u = i / n; row.push([lerp(x0, x1, u), lerp(top(u), bot(u), j / r)]); } grid.push(row); }
        patch(2, dir, grid, layer, color, mat);
    };
    const zPair = (dir, x0, x1, top, bot, n, r, layer, color, mat) => { for (const s of [1, -1]) zBand(dir, s * x0, s * x1, top, bot, n, r, layer, color, mat); };
    /** side band between z0 and z1 on side s */
    const xBand = (s, z0, z1, top, bot, n, r, layer, color, mat) => {
        const grid = [];
        for (let j = 0; j <= r; j++) { const row = []; for (let i = 0; i <= n; i++) { const u = i / n; row.push([lerp(top(u), bot(u), j / r), lerp(z0, z1, u)]); } grid.push(row); }
        patch(0, s, grid, layer, color, mat);
    };
    const xPair = (z0, z1, top, bot, n, r, layer, color, mat) => { for (const s of [1, -1]) xBand(s, z0, z1, top, bot, n, r, layer, color, mat); };
    /** band on the top surface between z0 and z1, from x0(u) to x1(u) */
    const yBand = (z0, z1, x0, x1, n, r, layer, color, mat) => {
        const grid = [];
        for (let j = 0; j <= r; j++) { const row = []; for (let i = 0; i <= n; i++) { const u = i / n; row.push([lerp(z0, z1, u), lerp(x0(u), x1(u), j / r)]); } grid.push(row); }
        patch(1, 1, grid, layer, color, mat);
    };
    const K = (v) => () => v;
    const T = { d, cast, zBand, zPair, xBand, xPair, yBand, K, hull };
    const { W, belt, top } = o, hw = W / 2;
    const lh = o.lightH || 0.13, th = lh + 0.03, hW = o.headW || 0.36, tW = o.tailW || 0.32, by = o.bumperY || 0.38;
    const zF = hull.zMin, zR = hull.zMax, us = o.plate === 'us';
    // lamps stay on the upright face of the nose / tail: below where the profile turns into the bonnet / the deck
    const face = (dir) => { let y = by; while (y < top && Math.abs(profileZ(hull.low, y + 0.02, dir) - (dir < 0 ? zF : zR)) < 0.13) y += 0.02; return y; };
    const hy = Math.min(o.headY, face(-1) - lh * (o.headShape === 'block' ? 0.5 : 0.75)), ty = Math.min(o.tailY, face(1) - th * 0.56);
    const sideAt = (y, z) => cast.hit(0, y, z, 1) ?? hw;
    // ---- lamps: outer end wraps round the corner, inner end stops short of the grille ----
    const hOut = sideAt(hy, zF + (o.headWrap ?? 0.3)) - 0.012, hIn = Math.max(0.12, hw * hull.plan(zF) - hW - 0.07);
    const tOut = sideAt(ty, zR - (o.tailWrap ?? 0.26)) - 0.012, tIn = Math.max(0.12, hw * hull.plan(zR) - tW - 0.06);
    const HS = { wedge: [(u) => hy + lh * (0.42 + 0.3 * u), (u) => hy - lh * (0.42 - 0.25 * u)], slim: [(u) => hy + lh * (0.5 + 0.25 * u), (u) => hy - lh * (0.5 - 0.4 * u)], block: [K(hy + lh / 2), K(hy - lh / 2)] }[o.headShape || 'wedge'];
    const TS = { wedge: [(u) => ty + th * (0.42 + 0.14 * u), (u) => ty - th * (0.42 + 0.05 * u)], slim: [(u) => ty + th * (0.3 + 0.2 * u), (u) => ty - th * (0.3 - 0.1 * u)], block: [K(ty + th / 2), K(ty - th / 2)] }[o.tailShape || 'wedge'];
    const grow = (f, g, m) => [(u) => f(u) + m, (u) => g(u) - m];
    const sub = (f, g, a, c) => [(u) => lerp(g(u), f(u), c), (u) => lerp(g(u), f(u), a)]; // a band between two heights of a lamp (0 = bottom, 1 = top)
    const part = (x0, x1, a, c) => [lerp(x0, x1, a), lerp(x0, x1, c)];
    if (cheap) { // one quad each, kept on the flat end faces (bands across the centre line get a vertex on it)
        const fo = Math.min(hOut, hw * hull.plan(zF) - 0.075), ro = Math.min(tOut, hw * hull.plan(zR) - 0.075);
        zPair(-1, hIn, fo, HS[0], HS[1], 1, 1, 2, C.head, { r: 0.15 });
        if (!o.noTail) zPair(1, Math.min(tIn, ro - 0.1), ro, TS[0], TS[1], 1, 1, 2, C.tail, { r: 0.2 });
        if (o.grille !== false) zBand(-1, -hIn + 0.05, hIn - 0.05, K(hy + lh * 0.3), K(hy - lh * 0.9), 2, 1, 1, C.grille, { r: 0.5 });
        zBand(-1, -hw * 0.6, hw * 0.6, K(by - 0.02), K(by - 0.14), 2, 1, 1, C.grille, { r: 0.6 });
        const pw = us ? 0.155 : 0.26, ph = us ? 0.078 : 0.057;
        zBand(1, -pw, pw, K((by + ty) / 2 + ph), K((by + ty) / 2 - ph), 1, 1, 2, C.plate, { r: 0.45 });
        return T;
    }
    const lite = d === 1, nL = d > 2 ? 7 : lite ? 3 : 4, rL = d > 2 ? 2 : 1;
    {
        const [f, g] = HS, bz = grow(f, g, 0.014);
        zPair(-1, hIn - 0.014, hOut + 0.008, bz[0], bz[1], nL, rL, 1, '#0c0d0f', { r: 0.3, m: 0.3 });           // dark housing
        zPair(-1, hIn, hOut, f, g, nL, rL, 2, '#aeb4bb', { r: 0.12, m: 0.9 });                                    // reflector
        const main = part(hIn, hOut, 0.3, 0.68), ms = sub(f, g, 0.2, 0.86);
        zPair(-1, main[0], main[1], ms[0], ms[1], 2, 1, 3, C.head, HEAD);                                          // main beam unit
        const dr = part(hIn, hOut, 0.04, 0.9), ds = o.headShape === 'block' ? sub(f, g, 0.03, 0.14) : sub(f, g, 0.84, 0.99);
        zPair(-1, dr[0], dr[1], ds[0], ds[1], nL - 1, 1, 3, C.drl, DRL);                                           // daytime light blade
        const am = part(hIn, hOut, 0.74, 0.98), as = sub(f, g, 0.12, 0.62);
        zPair(-1, am[0], am[1], as[0], as[1], 2, 1, 3, C.amber, { e: 0.08, r: 0.3 });                              // indicator at the corner
    }
    if (!o.noTail) {
        const [f, g] = TS, bz = grow(f, g, 0.01);
        zPair(1, tIn - 0.01, tOut + 0.006, bz[0], bz[1], nL, rL, 1, '#16090a', { r: 0.3 });
        zPair(1, tIn, tOut, f, g, nL, rL, 2, C.tailDark, { e: 10.06, r: 0.1 });                                    // red lens
        const s1 = sub(f, g, 0.58, 0.92), s2 = sub(f, g, 0.1, 0.26), lit = part(tIn, tOut, 0.06, 0.97);
        zPair(1, lit[0], lit[1], s1[0], s1[1], nL - 1, 1, 3, C.tail, TAIL);                                         // light signature: upper blade…
        zPair(1, lit[0], lit[1], s2[0], s2[1], nL - 1, 1, 3, C.tail, TAIL);                                         // …and lower line
        const rv = part(tIn, tOut, 0.08, 0.36), rs = sub(f, g, 0.32, 0.52), am = part(tIn, tOut, 0.42, 0.74);
        zPair(1, rv[0], rv[1], rs[0], rs[1], 1, 1, 3, C.reverse, { e: 0.05, r: 0.2 });
        if (!us) zPair(1, am[0], am[1], rs[0], rs[1], 1, 1, 3, C.amber, { e: 0.06, r: 0.3 });
    }
    if (o.lightBar) zBand(1, -tIn, tIn, K(ty + 0.03), K(ty - 0.005), 4, 1, 2, C.tail, TAIL);
    if (o.cHMSL !== false && o.rw) { const p = o.rw[0]; zBand(1, -0.15, 0.15, K(p[1] - 0.075), K(p[1] - 0.1), 2, 1, 2, C.tail, TAIL); }
    // ---- grille, intakes, bumper trim ----
    const gw = Math.max(0.2, hIn - 0.06);
    if (o.chromeGrille) zBand(-1, -gw - 0.03, gw + 0.03, K(hy + lh * 0.75), K(hy - lh * 0.95), 4, 1, 1, C.chrome, { r: 0.15, m: 1 });
    if (o.grille !== false) {
        const gt = hy + lh * (o.chromeGrille ? 0.6 : 0.34), gb = hy - lh * (o.grilleH || 0.85) - 0.03;
        const side = (u) => 1 - 0.14 * Math.abs(u * 2 - 1) ** 2;
        zBand(-1, -gw, gw, (u) => gt - 0.012 * (1 - side(u)), (u) => lerp(gt, gb, side(u)), 6, 1, 1, C.grille, { r: 0.42, m: 0.3 });
        const bars = d > 2 ? 4 : 2;
        for (let i = 1; i <= bars; i++) { const y = lerp(gt, gb, i / (bars + 1)); zBand(-1, -gw * 0.9, gw * 0.9, K(y + 0.007), K(y - 0.007), 4, 1, 2, o.chromeGrille ? C.chrome : '#3a3f46', { r: 0.25, m: 0.8 }); }
    }
    const yb0 = hull.sec(zF + 0.12)?.y0 ?? by - 0.15;
    zBand(-1, -hw * 0.5, hw * 0.5, K(by - 0.015), (u) => by - 0.13 + 0.03 * Math.abs(u * 2 - 1), 4, 1, 1, C.grille, { r: 0.55, m: 0.2 }); // lower intake
    if (d > 2) for (const y of [by - 0.055, by - 0.09]) zBand(-1, -hw * 0.46, hw * 0.46, K(y + 0.005), K(y - 0.005), 4, 1, 2, '#30343a', { r: 0.3, m: 0.7 });
    zPair(-1, hw * 0.6, hw * 0.86, (u) => by - 0.02 + 0.02 * u, (u) => by - 0.1 + 0.03 * u, 2, 1, 1, C.grille, { r: 0.6 });               // corner intakes
    if (d > 2) zPair(-1, hw * 0.66, hw * 0.78, K(by - 0.045), K(by - 0.07), 1, 1, 2, C.drl, { e: 0.25, r: 0.2 });
    zBand(-1, -hw * 0.82, hw * 0.82, K(yb0 + 0.06), K(yb0 + 0.012), 6, 1, 1, C.plastic, { r: 0.75 });                                     // front lip
    const yr0 = hull.sec(zR - 0.12)?.y0 ?? by - 0.15;
    zBand(1, -hw * 0.8, hw * 0.8, (u) => yr0 + 0.13 - 0.03 * Math.abs(u * 2 - 1), K(yr0 + 0.012), 6, 1, 1, C.plastic, { r: 0.78 });       // rear valance
    zPair(1, hw * 0.52, hw * 0.8, K(yr0 + 0.2), K(yr0 + 0.165), 2, 1, 2, '#7a1014', { r: 0.35 });                                           // reflectors
    if (d > 2 && o.grille !== false) zBand(1, hw * 0.34, hw * 0.5, K(yr0 + 0.1), K(yr0 + 0.045), 2, 1, 2, '#8d9197', { r: 0.2, m: 1 });  // tailpipe trim
    // ---- shut lines: bumper covers, boot / tailgate ----
    {
        const line = (dir, x0, x1, y, n) => zBand(dir, x0, x1, K(y + 0.005), K(y - 0.005), n, 1, 1, C.seal, { r: 0.6 });
        const fy = Math.max(by + 0.17, hy - lh * 1.9), ry = Math.max(by + 0.12, ty - th * 0.5 - 0.12);
        if (o.grille !== false || d > 2) line(-1, hIn + 0.02, hOut - 0.02, fy, 3), line(-1, -hOut + 0.02, -hIn - 0.02, fy, 3);
        line(1, -tOut + 0.03, tOut - 0.03, ry, 8);
        if (o.rw && !o.noTail) for (const s of [-1, 1]) zBand(1, s * (tIn - 0.03), s * (tIn - 0.02), K(ty - th * 0.5), K(ry), 1, 2, 1, C.seal, { r: 0.6 });
    }
    // ---- number plates ----
    const plateAt = (dir, y) => {
        const pw = us ? 0.155 : 0.26, ph = us ? 0.078 : 0.057;
        zBand(dir, -pw - 0.012, pw + 0.012, K(y + ph + 0.01), K(y - ph - 0.01), 2, 1, 1, '#101113', { r: 0.6 });
        zBand(dir, -pw, pw, K(y + ph), K(y - ph), 2, 1, 2, C.plate, { r: 0.45 });
        const ch = (x0, x1, y0, y1) => zBand(dir, x0, x1, K(y1), K(y0), 1, 1, 3, us ? C.waText : C.plateText, { r: 0.5 });
        if (us) { ch(-0.115, -0.015, y - 0.045, y + 0.025); ch(0.015, 0.115, y - 0.045, y + 0.025); zBand(dir, -0.1, 0.1, K(y + 0.066), K(y + 0.05), 1, 1, 3, '#8aa0c8', { r: 0.5 }); }
        else { zBand(dir, -dir * 0.26, -dir * 0.215, K(y + ph), K(y - ph), 1, 1, 3, C.euBlue, { r: 0.45 }); for (const [x0, x1] of [[-0.17, -0.13], [-0.09, 0.045], [0.085, 0.215]]) ch(x0 + (dir > 0 ? -0.02 : -0.025) * 0, x1, y - 0.03, y + 0.03); }
    };
    plateAt(-1, by + 0.08);
    plateAt(1, o.plateY ?? (by + ty) / 2 - (us ? 0.02 : 0));
    // ---- sides: shut lines, handles, mirrors ----
    const mid = hull.sec((o.wz[0] + o.wz[1]) / 2), ySill = mid.e + 0.03, yDoor = mid.yE - 0.075;
    for (const z of o.seams || []) xPair(z - 0.005, z + 0.005, K(yDoor), K(ySill), 1, d > 2 ? 6 : 4, 1, C.seal, { r: 0.6 });
    if (d > 2 && o.seams?.length > 1) xPair(o.seams[0], o.seams[o.seams.length - 1], K(ySill + 0.01), K(ySill), 8, 1, 1, C.seal, { r: 0.6 });
    for (const z of o.handles || []) for (const s of [-1, 1]) {
        const y = belt - 0.115, x = sideAt(y, z);
        if (d > 2) xBand(s, z - 0.1, z + 0.1, K(y + 0.03), K(y - 0.03), 2, 1, 1, C.seal, { r: 0.5 });
        b.add(BOXR, M(s * (x + 0.008), y, z, 0.034, 0.032, 0.16), o.handleColor || '#ffffff', o.handleColor ? { r: 0.3, m: 0.6 } : (o.paintOpts || PAINT));
    }
    if (o.mirror) for (const s of [-1, 1]) { // housing on a foot on the door shoulder at the base of the pillar; glass faces back
        const mz = o.mirror[0], S0 = hull.sec(mz), my = S0.yE, xo = hw + 0.19, xi = S0.P.find(q => q[0] === 'p5')[1], pm = o.paintOpts || PAINT;
        b.add(BOXR, M(s * (xo - 0.105), my + 0.085, mz + 0.01, 0.21, 0.13, 0.1, 0, s * 0.15, 0), '#ffffff', pm);
        b.add(BOXR, M(s * (xi + xo - 0.17) / 2, my + 0.035, mz, xo - 0.17 - xi + 0.05, 0.07, 0.085), C.seal, { r: 0.45 });
        b.add(BOX, M(s * (xo - 0.1), my + 0.085, mz + 0.062, 0.165, 0.09, 0.004, 0, s * 0.15, 0), C.chrome, { r: 0.05, m: 1 });
        if (d > 2) b.add(BOX, M(s * (xo - 0.04), my + 0.085, mz - 0.044, 0.1, 0.02, 0.004, 0, s * 0.15, 0), C.amber, { e: 0.06, r: 0.3 });
    }
    // ---- roof ----
    const roofY = (x, z) => cast.hit(1, z, x, 1) ?? top;
    if (o.roofRails) for (const s of [-1, 1]) {
        const [z0, z1] = o.roofRails, x = (hull.sec((z0 + z1) / 2).P.find(q => q[0] === 't2')[1]) * 0.97, y = Math.max(roofY(s * x, z0 + 0.1), roofY(s * x, z1 - 0.1));
        const yT = Math.max(y + 0.045, o.H || 0); // (the rails are the top of a car whose height counts them)
        b.add(BOXR, M(s * x, yT - 0.015, (z0 + z1) / 2, 0.035, 0.03, z1 - z0), C.trim, { r: 0.35, m: 0.5 });
        for (const z of [z0 + 0.06, (z0 + z1) / 2, z1 - 0.06]) b.add(BOX, M(s * x, (y + yT) / 2 - 0.02, z, 0.03, yT - y + 0.01, 0.09), C.trim, { r: 0.4, m: 0.4 });
    }
    if (o.antenna) b.add(BOXR, M(0, roofY(0, o.antenna) + 0.022, o.antenna, 0.045, 0.06, 0.15, -0.25), C.trim, { r: 0.4 });
    if (d > 2 && o.ws) { // wipers parked along the base of the windscreen
        const zc = o.ws[0][0];
        for (const [x0, x1] of [[-0.62, -0.05], [0.0, 0.55]]) yBand(zc + 0.07, zc + 0.1, K(x0), K(x1), 1, 4, 3, '#0a0a0b', { r: 0.6 });
    }
    return T;
}

/** far LOD (~150 triangles): painted lower box + tinted greenhouse + roof, wheels, light blocks */
export function farCar(o) {
    const b = new Batch();
    const { W, belt, top } = o, gW = (o.gW || W - 0.08) * (1 - o.taper * 0.5);
    const zf = profileZ(o.low, belt - 0.05, -1), zr = profileZ(o.low, belt - 0.05, 1);
    const lowTop = belt, lowBot = o.wr * 0.55;
    b.add(BOX, M(0, (lowTop + lowBot) / 2, (zf + zr) / 2, W - 0.04, lowTop - lowBot, zr - zf), '#ffffff', PAINT);
    const nose = profileZ(o.low, o.headY, -1), tail = profileZ(o.low, o.tailY, 1);
    b.add(BOX, M(0, (o.headY + lowBot) / 2 + 0.02, (nose + zf) / 2, W - 0.14, o.headY - lowBot + 0.1, Math.max(0.05, zf - nose)), '#ffffff', PAINT);
    b.add(BOX, M(0, (o.tailY + lowBot) / 2 + 0.02, (tail + zr) / 2, W - 0.14, o.tailY - lowBot + 0.1, Math.max(0.05, tail - zr)), '#ffffff', PAINT);
    if (o.gh || o.farCabin) {
        const g = o.farCabin || [o.gh[0][0], o.gh[o.gh.length - 1][0]];
        const rz0 = o.gh ? Math.min(...o.gh.filter(p => p[1] > top - 0.05).map(p => p[0])) : g[0] + 0.5;
        const rz1 = o.gh ? Math.max(...o.gh.filter(p => p[1] > top - 0.05).map(p => p[0])) : g[1] - 0.3;
        b.add(BOX, M(0, (belt + top) / 2 - 0.02, (rz0 + rz1) / 2, gW, top - belt - 0.04, rz1 - rz0), C.glass, GLASS);
        b.add(BOX, M(0, (belt + top) / 2 - 0.03, (g[0] + rz0) / 2 + 0.05, gW - 0.1, (top - belt) * 0.8, rz0 - g[0] - 0.1), C.glass, GLASS);
        if (g[1] - rz1 > 0.15) b.add(BOX, M(0, (belt + top) / 2 - 0.03, (rz1 + g[1]) / 2 - 0.05, gW - 0.1, (top - belt) * 0.8, g[1] - rz1 - 0.1), C.glassDark, GLASS);
        b.add(BOX, M(0, top - 0.01, (rz0 + rz1) / 2, gW - 0.06, 0.04, rz1 - rz0 + 0.04), '#ffffff', PAINT);
    }
    for (const z of o.wz) b.add(BOX, M(0, o.wr, z, W - 0.02, o.wr * 1.8, o.wr * 1.8), C.tyre, TYREM);
    const hw = o.headW || 0.36, tw = o.tailW || 0.32;
    lightPair(b, nose + 0.03, o.headY, W / 2 - hw / 2 - 0.08, hw, o.lightH || 0.13, C.head, HEAD, 0.08);
    lightPair(b, tail - 0.03, o.tailY, W / 2 - tw / 2 - 0.06, tw, (o.lightH || 0.13) + 0.03, C.tail, TAIL, 0.08);
    return b.build();
}

const KEYS = (o) => ({
    paint: ['#ffffff', o.paintOpts || PAINT], glass: [C.glass, GLASS], glassR: [o.rearTint || C.glassDark, GLASS], pillar: [C.seal, { r: 0.22, m: 0.25 }],
    cowl: [C.plastic, { r: 0.7 }], clad: [C.plastic, { r: 0.8 }], cover: ['#141517', { r: 0.85 }], under: [C.seal, { r: 0.95 }],
});
/** one car geometry at a level of detail (0 parked, 1 standard, 2 detailed, 3 close-up) */
export function carGeo(o, d) {
    const b = new Batch(), hull = carHull(o, d), keys = KEYS(o);
    for (const p of hull.parts) if (p.pos.length) b.tris(p.pos, p.nor, keys[p.key][0], keys[p.key][1]);
    const half = o.W / 2 * hull.plan(o.wz[0]);
    if (d === 0) {
        axleWheels(b, { wr: o.wr, wz: o.wz, half: half + 0.014, rim: o.rim || C.rim, disc: [8, 8, 8, 8, 8, 6, 6, 0][o.trim || 0] });
        // dark arch behind each wheel
        const ra = o.wr + 0.05, pos = [];
        for (const wz of o.wz) for (const s of [1, -1]) {
            const x = s * (half + 0.005), q = [[x, o.wr * 0.5, wz - ra], [x, o.wr + ra * 0.72, wz - ra * 0.72], [x, o.wr + ra * 0.72, wz + ra * 0.72], [x, o.wr * 0.5, wz + ra]];
            if (s > 0) pos.push(...q[0], ...q[2], ...q[1], ...q[0], ...q[3], ...q[2]); else pos.push(...q[0], ...q[1], ...q[2], ...q[0], ...q[2], ...q[3]);
        }
        b.tris(pos, soupNormals(pos, 30), C.seal, { r: 0.95 });
    } else wheels(b, { W: 2 * half, wr: o.wr, wz: o.wz, tw: o.tw || 0.22, inset: 0.03, rim: o.rim || C.rim, spokes: o.spokes || 5, twin: !!o.twin, detail: d });
    const T = fittings(b, o, d, hull);
    for (const fn of [o.extra, o.livery]) if (fn) fn(b, o, T);
    return b.build(true, true);
}
/**
 * o: { L, W, H, wr, wz, low (lower-body side profile [[z,y]], the centre line), gh (greenhouse profile) or null, belt, top,
 *      taper (tumblehome), chamfer (plan-view corner rounding, m), ws / rw windscreen / rear window segments, side: side
 *      windows, headY, tailY, headW, tailW, lightH, headShape / tailShape ('wedge' | 'slim' | 'block'), handles, seams,
 *      mirror, plate: 'eu'|'us', bumperY, clad (dark sill / arch cladding), roofRails, antenna, roofGlass / topDark
 *      [z0, z1], extra(b, o, T) / livery(b, o, T) (T = patch tools, see fittings), wheel / rim options }
 * → { geo (standard), hi (close-up, built on first use), parked, far, length, width, height }
 */
export function buildCar(o) {
    const m = { geo: carGeo(o, 1), length: o.L, width: o.W, height: o.H || o.top, far: farCar(o), parked: parkedCar(o) };
    let hi = null;
    Object.defineProperty(m, 'hi', { get: () => hi || (hi = carGeo(o, 2)) });
    return m;
}
/** the parked model stays within the kind's triangle budget: simplified one step at a time until it fits */
export function parkedCar(o) {
    const tris = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3;
    let g = null;
    for (let trim = 0; trim < 8; trim++) { g = carGeo(trim ? { ...o, trim } : o, 0); if (tris(g) <= (o.parkedMax || PARKED_MAX)) break; }
    return g;
}
/** triangles of a parked car unless its spec says otherwise (`parkedMax`); the parked-car caps in
 *  world-parking-lights.js count on it */
export const PARKED_MAX = 280;
