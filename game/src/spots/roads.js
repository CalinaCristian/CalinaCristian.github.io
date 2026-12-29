// ============================================================================
//  Streets of a visit as geometry (spec 15 R15.13): carriageways with crisp edges, kerbs with their height, raised
//  sidewalks, lane / centre / edge lines, stop lines, zebra crossings and tram rails, from the visit's OSM ways
//  (`highway`, `lanes`, `oneway`, `surface`, `width`, `sidewalk`, `footway=crossing`, `railway=tram`).
//  Drawn with the district road materials, grain tile, paint colours and marking sizes (../road-surface.js), so a
//  visit's street reads like a district street and takes the same weather.
//
//  planSpotRoads(data, o)   2D, no terrain: every carriageway / kerb / sidewalk as convex pieces that do not overlap
//                           (a junction is one surface), the markings, and `lift(x, z)`: how far the walking surface
//                           is above the terrain there (carriageway film, kerb, sidewalk).
//  buildSpotRoads(plan, …)  drapes the plan on the rendered terrain: two meshes (surfaces, markings).
//  The splat painting of the same ways (osm.js paintOSM) stays under it and is all there is beyond `far`.
// ============================================================================
import * as THREE from '../../vendor/three.module.min.js';
import { isMotorRoad, roadWidth, onGround } from './osm.js';
import { subtractConvex } from '../building-overlap.js';
import { clipMarkingHalfPlane } from '../road-markings.js';
import { roadSurfaceMaterials, KERB_M, MARK, ASPHALT } from '../road-surface.js';
import { GROUND_DETAIL_GLSL } from './ground.js';

/** drawn carriageway above the terrain mesh; markings above the carriageway; sidewalk top above the carriageway */
export const ROAD_Y = 0.03, MARK_Y = 0.04, KERB_W = 0.15, SIDEWALK_W = 2.6;
const RANK = { motorway: 9, trunk: 8, primary: 7, secondary: 6, tertiary: 5, motorway_link: 4, trunk_link: 4, primary_link: 4, secondary_link: 4, tertiary_link: 4, unclassified: 3, residential: 3, road: 2, living_street: 2, service: 1, construction: 0 };
const THROUGH = new Set(['motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'motorway_link', 'trunk_link', 'primary_link', 'secondary_link', 'tertiary_link']); // (kerbed whatever their paving)
const NO_WALK = new Set(['service', 'trunk', 'motorway', 'trunk_link', 'motorway_link', 'construction']); // (as paintOSM: no inferred sidewalk)
const _col = new THREE.Color(), hex = (c) => { _col.set(c); return [Math.round(_col.r * 255), Math.round(_col.g * 255), Math.round(_col.b * 255)]; }; // (linear, as vertex colours expect)
const shade = (c, k) => c.map((v) => Math.max(0, Math.min(255, Math.round(v * k))));

// ---------------------------------------------------------------------------- 2D helpers (rings of [x, z])
const area2 = (p) => { let a = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) a += p[j][0] * p[i][1] - p[i][0] * p[j][1]; return a; };
const boxOf = (p) => { let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (const q of p) { if (q[0] < x0) x0 = q[0]; if (q[0] > x1) x1 = q[0]; if (q[1] < z0) z0 = q[1]; if (q[1] > z1) z1 = q[1]; } return [x0, z0, x1, z1]; };
const isConvexRing = (p) => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], c = p[(i + 2) % p.length], v = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]); if (Math.abs(v) < 1e-9) continue; if (s && Math.sign(v) !== s) return false; s = Math.sign(v); } return s !== 0; };
/** do two convex rings overlap by more than `eps` m (separating axis)? */
function convexOverlap(A, B, eps = 2e-3) {
    for (const P of [A, B]) for (let i = 0; i < P.length; i++) {
        const a = P[i], b = P[(i + 1) % P.length]; let nx = b[1] - a[1], nz = a[0] - b[0]; const L = Math.hypot(nx, nz); if (L < 1e-9) continue; nx /= L; nz /= L;
        let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9;
        for (const q of A) { const d = q[0] * nx + q[1] * nz; if (d < a0) a0 = d; if (d > a1) a1 = d; }
        for (const q of B) { const d = q[0] * nx + q[1] * nz; if (d < b0) b0 = d; if (d > b1) b1 = d; }
        if (a1 - b0 < eps || b1 - a0 < eps) return false;
    }
    return true;
}
const inConvex = (x, z, p) => { let s = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const v = (p[i][0] - p[j][0]) * (z - p[j][1]) - (p[i][1] - p[j][1]) * (x - p[j][0]); if (v > 1e-9) { if (s < 0) return false; s = 1; } else if (v < -1e-9) { if (s > 0) return false; s = -1; } } return true; };
const distSeg = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz, t = L > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L)) : 0; return Math.hypot(x - ax - dx * t, z - az - dz * t); };
const disc = (x, z, r, n = 14) => { const p = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; p.push([x + Math.cos(a) * r, z + Math.sin(a) * r]); } return p; };

class Grid {
    constructor(cell) { this.cell = cell; this.m = new Map(); }
    add(bb, v) { const c = this.cell; for (let i = Math.floor(bb[0] / c); i <= Math.floor(bb[2] / c); i++) for (let j = Math.floor(bb[1] / c); j <= Math.floor(bb[3] / c); j++) { const k = i * 100003 + j; let b = this.m.get(k); if (!b) this.m.set(k, b = []); b.push(v); } }
    at(x, z) { return this.m.get(Math.floor(x / this.cell) * 100003 + Math.floor(z / this.cell)) || EMPTY; }
    /** every value whose box may touch `bb` (each once) */
    near(bb) { const c = this.cell, i0 = Math.floor(bb[0] / c), i1 = Math.floor(bb[2] / c), j0 = Math.floor(bb[1] / c), j1 = Math.floor(bb[3] / c); if (i0 === i1 && j0 === j1) return this.m.get(i0 * 100003 + j0) || EMPTY; const s = new Set(); for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) for (const v of this.m.get(i * 100003 + j) || EMPTY) s.add(v); return s; }
}
const EMPTY = [];

/** per vertex of a polyline: the mitre direction to its right and the scale that keeps an offset parallel to both legs */
function mitres(pts) {
    const n = pts.length, closed = n > 3 && Math.hypot(pts[0][0] - pts[n - 1][0], pts[0][1] - pts[n - 1][1]) < 1e-6, seg = [];
    for (let i = 0; i < n - 1; i++) { const dx = pts[i + 1][0] - pts[i][0], dz = pts[i + 1][1] - pts[i][1], L = Math.hypot(dx, dz) || 1e-9; seg.push([-dz / L, dx / L, L]); }
    const out = [];
    for (let i = 0; i < n; i++) {
        const a = seg[i - 1] || (closed ? seg[n - 2] : null), b = seg[i] || (closed ? seg[0] : null);
        if (!a || !b) { const s = a || b; out.push([s[0], s[1], 1]); continue; }
        let mx = a[0] + b[0], mz = a[1] + b[1]; const L = Math.hypot(mx, mz);
        if (L < 0.2) { out.push([b[0], b[1], 1]); continue; } // a hairpin: no mitre
        mx /= L; mz /= L; out.push([mx, mz, Math.min(2.5, 1 / Math.max(0.2, mx * a[0] + mz * a[1]))]);
    }
    return { seg, mit: out };
}
/** the quad of segment i of a polyline between lateral offsets o0 < o1 (positive = right of travel), mitred to its neighbours */
function bandQuad(pts, M, i, o0, o1) {
    const P = (k, o) => [pts[k][0] + M.mit[k][0] * M.mit[k][2] * o, pts[k][1] + M.mit[k][1] * M.mit[k][2] * o];
    let q = [P(i, o0), P(i + 1, o0), P(i + 1, o1), P(i, o1)];
    if (!isConvexRing(q) || Math.abs(area2(q)) < 1e-4) { const s = M.seg[i], B = (k, o) => [pts[k][0] + s[0] * o, pts[k][1] + s[1] * o]; q = [B(i, o0), B(i + 1, o0), B(i + 1, o1), B(i, o1)]; q.square = true; } // (a tight bend: square ends, which overlap the neighbours)
    return q;
}

// ---------------------------------------------------------------------------- what a way is
/** asphalt / setts / brick / concrete of a way: vertex colour and the paving pattern of the ground shader (`pat`: brick 1, setts 0.47 | slab joints) */
export function roadSurface(w, US) {
    const s = w.surface || '';
    if (/sett|cobblestone|unhewn/.test(s)) return { c: '#85817a', pat: [0.47, 0] };
    if (/^bricks?$/.test(s)) return { c: '#8c4b39', pat: [1, 0] };
    if (/paving_stones/.test(s)) return { c: '#a38f7a', pat: [1, 0] };
    if (/concrete/.test(s)) return { c: '#a29e96', pat: [0, 1] };
    if (/gravel|compacted|unpaved|ground|dirt/.test(s)) return { c: '#8a8072', pat: [0, 0] };
    return { c: US ? ASPHALT.US : ASPHALT.RO, pat: [0, 0] };
}
/** [left, right] of a way: 'walk' (kerb and sidewalk), 'kerb' (a kerb stone against the verge) or null (flush edge) */
export function roadSides(w) {
    const t = w.sidewalk_both ? (w.sidewalk_both === 'yes' ? 'both' : w.sidewalk_both) : w.sidewalk;
    if (NO_WALK.has(w.k)) return t === 'both' || t === 'yes' ? ['walk', 'walk'] : t === 'left' ? ['walk', null] : t === 'right' ? [null, 'walk'] : [null, null];
    if (t === 'left') return ['walk', 'kerb'];
    if (t === 'right') return ['kerb', 'walk'];
    if (t === 'no' || t === 'none' || t === 'separate') return ['kerb', 'kerb'];
    return ['walk', 'walk'];
}
/**
 * The lanes of a way as its markings draw them: `off` = lateral offset of each lane's centre (m, positive = right of
 * the way's direction), `dir` = +1 along the way / -1 against it. Traffic of a visit drives on these.
 */
export function roadLanes(w, W = roadWidth(w)) {
    const n = parseInt(w.lanes, 10) || 0, one = w.oneway === 'yes';
    if (n < 1 || (!one && n < 2)) return one ? [{ off: 0, dir: 1 }] : [{ off: W / 4, dir: 1 }, { off: -W / 4, dir: -1 }];
    const m = W >= n * 3.3 + 2.6 - 0.01 ? 1.3 : 0.3, lw = (W - 2 * m) / n, out = [];
    if (one) { for (let i = 0; i < n; i++) out.push({ off: -(W - 2 * m) / 2 + (i + 0.5) * lw, dir: 1 }); return out; }
    const per = Math.floor(n / 2);
    for (let i = 0; i < per; i++) out.push({ off: (i + 0.5) * lw, dir: 1 }, { off: -(i + 0.5) * lw, dir: -1 });
    return out;
}

// ---------------------------------------------------------------------------- the 2D plan
/**
 * @param {object} data scene data (ways, furniture.traffic_signals)
 * @param {{ skipWays?:Set, detail:{x0,z0,x1,z1}, far:{x0,z0,x1,z1}, US?:boolean,
 *   skip?:(w)=>boolean, width?:(w)=>number|null, surface?:(w)=>({c,pat})|null, sides?:(w)=>[string|null,string|null]|null,
 *   detailWays?:Set<string>, markings?:(w)=>boolean, continuousPaving?:(w)=>boolean, apron?:(w)=>number[][]|null, flat?:number[][][] }} o
 *   detail: where kerbs and sidewalks are built; far: where carriageways and markings are. `flat`: rings inside which
 *   nothing is raised (a square that is level with its street).
 *   `apron`: convex paving adjoining a way. Clip it like a junction disc, keeping traffic on the mapped lanes.
 */
export function planSpotRoads(data, o) {
    const US = !!o.US, skip = o.skipWays || new Set(), inBox = (b, x, z) => x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1;
    const roads = [];
    // A scene may supply individual surveyed ways beyond the regular road
    // radius. Preserve the source pack and prefer any newer imported record.
    const source = data.ways || [];
    const extra = o.extraWays?.filter(w => !source.some(v => v.id === w.id));
    for (const w of extra?.length ? source.concat(extra) : source) {
        if (skip.has(w.id) || !isMotorRoad(w.k) || !onGround(w) || w.area === 'yes' || !w.pts || w.pts.length < 2 || o.skip?.(w)) continue;
        const pts = w.pts.filter((p, i) => !i || Math.hypot(p[0] - w.pts[i - 1][0], p[1] - w.pts[i - 1][1]) > 0.05); if (pts.length < 2) continue;
        // Only explicit mapped approaches extend the crop. A patch of paving
        // at a junction does not change which lanes exist.
        const detailed = !!o.detailWays?.has(w.id);
        if (!detailed && !pts.some((p) => inBox(o.far, p[0], p[1])) && !extra?.includes(w)) continue;
        const W = o.width?.(w) || roadWidth(w), surf = o.surface?.(w) || roadSurface(w, US);
        const sides = o.sides?.(w) || roadSides(w).map((s) => (s === 'kerb' && surf.pat[0] > 0 && !THROUGH.has(w.k) ? null : s)); // (a brick / setts side street with separately mapped sidewalks: paved flush, no lone kerb stone; a through road keeps its kerb)
        const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
        roads.push({ w, pts, cum, W, hw: W / 2, rank: RANK[w.k] ?? 2, continuous: !!o.continuousPaving?.(w), surf, sides, lanes: roadLanes(w, W), M: mitres(pts), n: roads.length, detailed });
    }
    // ---- way ends (junction nodes)
    const nodes = new Map(), nk = (p) => Math.round(p[0] * 20) + ',' + Math.round(p[1] * 20);
    for (const r of roads) for (const p of [r.pts[0], r.pts[r.pts.length - 1]]) { const k = nk(p); let n = nodes.get(k); if (!n) nodes.set(k, n = { x: p[0], z: p[1], ends: [] }); n.ends.push(r); }
    // ---- centre-line segments (markings stop inside a crossing road; point tests)
    const segGrid = new Grid(24);
    for (const r of roads) for (let i = 0; i < r.pts.length - 1; i++) { const a = r.pts[i], b = r.pts[i + 1], s = r.M.seg[i]; segGrid.add([Math.min(a[0], b[0]) - r.hw - 1, Math.min(a[1], b[1]) - r.hw - 1, Math.max(a[0], b[0]) + r.hw + 1, Math.max(a[1], b[1]) + r.hw + 1], { r, ax: a[0], az: a[1], bx: b[0], bz: b[1], tx: s[1], tz: -s[0] }); }
    const inCarriage = (x, z, m = 0) => { for (const s of segGrid.at(x, z)) if (distSeg(x, z, s.ax, s.az, s.bx, s.bz) < s.r.hw + m) return s.r; return null; };
    const flat = (o.flat || []).map((p) => ({ p, bb: boxOf(p) })), inFlat = (x, z) => flat.some((f) => x >= f.bb[0] && x <= f.bb[2] && z >= f.bb[1] && z <= f.bb[3] && inPolyAny(x, z, f.p));

    // ---- shapes: carriageway (C), kerb stone (K), sidewalk slab (S); all convex
    const shapes = { C: [], K: [], S: [] }, push = (cls, poly, r, i, extra = null) => { if (Math.abs(area2(poly)) < 1e-3) return; shapes[cls].push({ poly, bb: boxOf(poly), r, i, cls, ...extra }); };
    for (const r of roads) {
        const apron = o.apron?.(r.w);
        if (apron?.length >= 3 && isConvexRing(apron)) push('C', apron, r, -1);
        for (let i = 0; i < r.pts.length - 1; i++) {
            const a = r.pts[i], b = r.pts[i + 1], mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
            if (!r.detailed && !inBox(o.far, mx, mz) && !inBox(o.far, a[0], a[1]) && !inBox(o.far, b[0], b[1]) && !extra?.includes(r.w)) continue;
            push('C', bandQuad(r.pts, r.M, i, -r.hw, r.hw), r, i);
            if ((!r.detailed || apron) && !inBox(o.detail, mx, mz)) continue;
            for (const side of [-1, 1]) {
                const mode = r.sides[side < 0 ? 0 : 1]; if (!mode) continue;
                const k0 = r.hw, k1 = r.hw + KERB_W, s1 = r.hw + SIDEWALK_W;
                push('K', side > 0 ? bandQuad(r.pts, r.M, i, k0, k1) : bandQuad(r.pts, r.M, i, -k1, -k0), r, i, { side });
                if (mode === 'walk') push('S', side > 0 ? bandQuad(r.pts, r.M, i, k1, s1) : bandQuad(r.pts, r.M, i, -s1, -k1), r, i, { side });
            }
        }
    }
    // a junction node: the carriageway and sidewalk between way ends that meet at an angle
    for (const n of nodes.values()) {
        const detailed = n.ends.some(r => r.detailed);
        if (!detailed && !inBox(o.far, n.x, n.z)) continue;
        const top = n.ends.reduce((a, r) => (r.hw > a.hw ? r : a), n.ends[0]);
        if (n.ends.length > 1) push('C', disc(n.x, n.z, top.hw), top, -1);
        if (n.ends.length > 1 && (detailed || inBox(o.detail, n.x, n.z)) && top.sides.includes('walk')) push('S', disc(n.x, n.z, top.hw + SIDEWALK_W, 18), top, -1);
    }
    // ---- pieces: later shapes give way to earlier ones (higher class first), so nothing overlaps
    // A continuous paved street keeps its whole width where the mapped
    // centreline of a side street ends. This never changes lane priority.
    const order = (a, b) => (a.i < 0) - (b.i < 0) || b.r.continuous - a.r.continuous || b.r.rank - a.r.rank || a.r.n - b.r.n || a.i - b.i;
    const grids = { C: new Grid(20), K: new Grid(20), S: new Grid(20) }, pieces = { C: [], K: [], S: [] };
    const own = (a, b) => a.r === b.r && a.i >= 0 && b.i >= 0 && Math.abs(a.i - b.i) === 1 && a.side === b.side && !a.poly.square && !b.poly.square; // mitred neighbours abut exactly
    const cut = (sh, against) => {
        let ps = [sh.poly];
        for (const g of against) for (const e of g.near(sh.bb)) {
            if (e === sh || own(e, sh) || e.bb[0] > sh.bb[2] || e.bb[2] < sh.bb[0] || e.bb[1] > sh.bb[3] || e.bb[3] < sh.bb[1]) continue;
            const next = []; for (const p of ps) { if (convexOverlap(p, e.poly)) next.push(...subtractConvex(p, e.poly)); else next.push(p); } ps = next; if (!ps.length) return ps;
        }
        return ps.filter((p) => Math.abs(area2(p)) > 4e-3);
    };
    for (const cls of ['C', 'K', 'S']) {
        const prior = cls === 'C' ? [] : cls === 'K' ? [grids.C] : [grids.C, grids.K];
        for (const sh of shapes[cls].sort(order)) {
            for (const p of cut(sh, [...prior, grids[cls]])) {
                if (cls !== 'C' && flat.length) { const c = p.reduce((a, q) => [a[0] + q[0] / p.length, a[1] + q[1] / p.length], [0, 0]); if (inFlat(c[0], c[1])) continue; }
                pieces[cls].push({ poly: p, bb: boxOf(p), r: sh.r, i: sh.i, cls });
            }
            grids[cls].add(sh.bb, sh);
        }
    }
    // ---- the walking surface above the terrain
    const liftGrid = new Grid(8);
    for (const cls of ['C', 'K', 'S']) for (const p of pieces[cls]) liftGrid.add(p.bb, p);
    const pieceAt = (x, z) => { for (const p of liftGrid.at(x, z)) if (x >= p.bb[0] && x <= p.bb[2] && z >= p.bb[1] && z <= p.bb[3] && inConvex(x, z, p.poly)) return p; return null; };
    const lift = (x, z) => { const p = pieceAt(x, z); return !p ? 0 : p.cls === 'C' ? ROAD_Y : ROAD_Y + KERB_M; };

    // ---- markings
    const marks = [], rails = [];
    const white = hex(MARK.white), yellow = hex(MARK.yellow), dash = US ? MARK.dashUS : MARK.dashRO;
    /** inside the carriageway of a road that crosses this one (a junction): no lane paint there */
    const crossing = (r, x, z, tx, tz) => { for (const s of segGrid.at(x, z)) { if (s.r === r || s.r.rank < 2) continue; if (Math.abs(tx * s.tz - tz * s.tx) > 0.38 && distSeg(x, z, s.ax, s.az, s.bx, s.bz) < s.r.hw + 0.4) return true; } return false; };
    const line = (r, off, col, { hw = MARK.halfW, d = null } = {}) => {
        const P = r.pts.map((p, k) => [p[0] + r.M.mit[k][0] * r.M.mit[k][2] * off, p[1] + r.M.mit[k][1] * r.M.mit[k][2] * off]);
        let s = 0; const per = d ? d[0] + d[1] : 0;
        for (let i = 0; i < P.length - 1; i++) {
            const a = P[i], b = P[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.05) { s += L; continue; }
            const tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L, nx = -tz * hw, nz = tx * hw;
            // spans [u0, u1] along this leg: the dashes that fall on it, or pieces of the solid line
            const spans = [];
            if (d) { for (let k = Math.floor((s - d[1] / 2) / per); ; k++) { const u0 = k * per + d[1] / 2 - s, u1 = u0 + d[0]; if (u0 >= L) break; if (u1 > 0.2 && Math.min(L, u1) - Math.max(0, u0) > 0.4) spans.push([Math.max(0, u0), Math.min(L, u1)]); } }
            else { const n = Math.max(1, Math.ceil(L / 4)); for (let k = 0; k < n; k++) spans.push([L * k / n, L * (k + 1) / n]); }
            for (const [u0, u1] of spans) {
                const mx = a[0] + tx * (u0 + u1) / 2, mz = a[1] + tz * (u0 + u1) / 2;
                if ((!r.detailed && !inBox(o.far, mx, mz)) || crossing(r, mx, mz, tx, tz)) continue;
                const p0 = [a[0] + tx * u0, a[1] + tz * u0], p1 = [a[0] + tx * u1, a[1] + tz * u1];
                marks.push({ q: [[p0[0] - nx, p0[1] - nz], [p1[0] - nx, p1[1] - nz], [p1[0] + nx, p1[1] + nz], [p0[0] + nx, p0[1] + nz]], c: col });
            }
            s += L;
        }
    };
    for (const r of roads) {
        const w = r.w; if (w.k === 'service' || w.k === 'living_street' || w.k === 'construction' || r.surf.pat[0] > 0 || o.markings?.(w) === false) continue; // (no lane paint on setts / brick)
        const n = parseInt(w.lanes, 10) || (w.k === 'residential' || w.k === 'unclassified' || w.k === 'road' ? 0 : 2), one = w.oneway === 'yes';
        const m = n > 0 && r.W >= n * 3.3 + 2.6 - 0.01 ? 1.3 : 0.3, lw = n > 0 ? (r.W - 2 * m) / n : 0;
        if (one) {
            for (let i = 1; i < n; i++) line(r, -(r.W - 2 * m) / 2 + i * lw, white, { d: dash });
            if (US && n >= 2) { line(r, -r.hw + 0.3, yellow); line(r, r.hw - 0.3, white); } // (yellow left / white right edge of a one-way carriageway)
        } else if (n >= 2) {
            const per = Math.floor(n / 2);
            if (US) { line(r, 0.13, yellow); line(r, -0.13, yellow); }
            else if (n >= 4) { line(r, 0.12, white); line(r, -0.12, white); }
            else if (n >= 3) line(r, 0, white);
            else line(r, 0, white, { d: dash });
            for (let i = 1; i < per; i++) for (const s of [-1, 1]) line(r, s * i * lw, white, { d: dash });
        }
    }
    // ---- zebra crossings (bars along the traffic, kerb to kerb) and the stop lines of signalled ones
    const signals = data.furniture?.traffic_signals || [], zebras = [], painted = [];
    for (const w of data.ways || []) {
        if (!(w.footway === 'crossing' || (w.k === 'footway' && w.crossing)) || !onGround(w) || !w.pts || w.pts.length < 2 || skip.has(w.id)) continue;
        if (w.crossing === 'unmarked' || w.crossing === 'no' || w.crossing_markings === 'no') continue;
        // samples along the crossing, grouped into runs over one carriageway
        const samples = [];
        for (let i = 0; i < w.pts.length - 1; i++) { const a = w.pts[i], b = w.pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / 0.2)); for (let k = i ? 1 : 0; k <= n; k++) samples.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n, (b[0] - a[0]) / (L || 1), (b[1] - a[1]) / (L || 1)]); }
        // the carriageway a sample crosses: the one it runs most squarely across (at a junction two overlap)
        const crossed = (p) => { let best = null, bs = 0.5; for (const sg of segGrid.at(p[0], p[1])) { if (distSeg(p[0], p[1], sg.ax, sg.az, sg.bx, sg.bz) >= sg.r.hw) continue; const c = Math.abs(p[2] * sg.tz - p[3] * sg.tx); if (c > bs) { bs = c; best = sg.r; } } return best; };
        let run = null; const runs = [];
        for (const p of samples) { const r = inBox(o.far, p[0], p[1]) ? crossed(p) : null; if (r && run && run.r === r) run.pts.push(p); else { run = r ? { r, pts: [p] } : null; if (run) runs.push(run); } }
        for (const R of runs) {
            const r = R.r, mid = R.pts[R.pts.length >> 1]; if (R.pts.length < 10 || r.surf.pat[0] > 0 && !o.zebraOnPaving) continue;
            // the road's direction where the crossing meets it
            let best = null; for (const s of segGrid.at(mid[0], mid[1])) { if (s.r !== r) continue; const d = distSeg(mid[0], mid[1], s.ax, s.az, s.bx, s.bz); if (!best || d < best.d) best = { d, s }; } if (!best) continue;
            const { tx, tz, ax, az } = best.s, lat = (p) => -(p[0] - ax) * tz + (p[1] - az) * tx, along = (p) => (p[0] - ax) * tx + (p[1] - az) * tz; // (lateral: positive = right)
            const l0 = lat(R.pts[0]), l1 = lat(R.pts[R.pts.length - 1]); if (Math.abs(l1 - l0) < 2.4) continue; // (a footway running along the road is not a crossing of it)
            const at = (l) => { for (let k = 1; k < R.pts.length; k++) { const a = lat(R.pts[k - 1]), b = lat(R.pts[k]); if ((a - l) * (b - l) <= 0 && a !== b) { const u = (l - a) / (b - a); return [R.pts[k - 1][0] + (R.pts[k][0] - R.pts[k - 1][0]) * u, R.pts[k - 1][1] + (R.pts[k][1] - R.pts[k - 1][1]) * u]; } } return null; };
            const lo = Math.max(-r.hw + MARK.zebraInset, Math.min(l0, l1) - 0.2), hi = Math.min(r.hw - 0.3, Math.max(l0, l1) + 0.2), H = MARK.zebraLen / 2, bars = [];
            for (let l = lo; l + MARK.zebraBar <= hi + 1e-6; l += MARK.zebraPitch) {
                const c = at(l + MARK.zebraBar / 2); if (!c) continue;
                const bx = -tz * MARK.zebraBar / 2, bz = tx * MARK.zebraBar / 2;
                const q = [[c[0] - tx * H - bx, c[1] - tz * H - bz], [c[0] + tx * H - bx, c[1] + tz * H - bz], [c[0] + tx * H + bx, c[1] + tz * H + bz], [c[0] - tx * H + bx, c[1] - tz * H + bz]];
                if (!painted.some((e) => convexOverlap(e, q, 0.02))) bars.push(q); // (two crossings of one corner never paint over each other)
            }
            if (bars.length < 3) continue;
            for (const q of bars) { marks.push({ q, c: white, zebra: true }); painted.push(q); }
            const sc = along(mid), z = { way: w.id, road: r.w.id, x: mid[0], z: mid[1], tx, tz, bars: bars.length, stops: [] }; zebras.push(z);
            // stop lines: the crossing is signalled (its own tag, or a mapped signal on this carriageway within 14 m)
            const sig = signals.filter(([x, y]) => Math.hypot(x - mid[0], y - mid[1]) < 14 && inCarriage(x, y, 0.5) === r);
            if (w.crossing !== 'traffic_signals' && !sig.length) continue;
            const stop = (dir, a, b) => { // across lateral [a, b], before the bars for traffic heading `dir` along the way
                let s = sc - dir * (H + 1.0); for (const [x, y] of sig) { const u = (x - ax) * tx + (y - az) * tz; if ((sc - u) * dir > H + 0.6 && (sc - u) * dir < 14) s = u; }
                const P = (u, l) => [ax + tx * u - tz * l, az + tz * u + tx * l], h = MARK.stop / 2, q = [P(s - h, a), P(s + h, a), P(s + h, b), P(s - h, b)];
                if ([0.1, 0.5, 0.9].some((f) => { const m = P(s, a + (b - a) * f); return crossing(r, m[0], m[1], tx, tz) || inCarriage(m[0], m[1]) == null; }) || painted.some((e) => convexOverlap(e, q, 0.02))) return; // (not inside the junction it guards)
                marks.push({ q, c: white, stop: true }); painted.push(q); z.stops.push({ x: +P(s, (a + b) / 2)[0].toFixed(2), z: +P(s, (a + b) / 2)[1].toFixed(2), dir });
            };
            if (r.w.oneway === 'yes') stop(1, -r.hw + 0.3, r.hw - 0.3); else { stop(1, 0.15, r.hw - 0.3); stop(-1, -r.hw + 0.3, -0.15); }
        }
    }
    // ---- tram rails (1.435 m gauge): steel in the carriageway, on a ballast bed away from it
    for (const w of data.ways || []) {
        if (w.k !== 'tram' || !onGround(w) || skip.has(w.id) || !w.pts || w.pts.length < 2) continue;
        const M = mitres(w.pts);
        for (let i = 0; i < w.pts.length - 1; i++) {
            const a = w.pts[i], b = w.pts[i + 1], mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2; if (!inBox(o.far, mx, mz)) continue;
            for (const g of [-0.7175, 0.7175]) rails.push({ q: bandQuad(w.pts, M, i, g - 0.035, g + 0.035), bed: !inCarriage(mx, mz) });
            if (!inCarriage(mx, mz) && !inCarriage(a[0], a[1]) && !inCarriage(b[0], b[1])) rails.push({ q: bandQuad(w.pts, M, i, -1.25, 1.25), ballast: true });
        }
    }
    /**
     * Moves traffic lane polylines ({ pts }) onto the lanes drawn here: each stretch inside a carriageway takes the
     * nearest lane of its direction (one lane per polyline and street, so two never share one); a stretch drawn beside
     * its street moves onto it. Points with no street within reach stay.
     */
    const snapLanes = (lanes) => {
        const used = new Set(), REACH = 10;
        for (const l of lanes) {
            if (!l.pts || l.pts.length < 2) continue;
            // a point every 6 m, so a lane drawn with a few vertices follows the street's own curve
            const pts = []; for (let i = 0; i < l.pts.length - 1; i++) { const a = l.pts[i], b = l.pts[i + 1], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6)); for (let k = i ? 1 : 0; k <= n; k++) pts.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); }
            const n = pts.length;
            const info = pts.map((p, i) => { // the street this point drives on: the one it is in, or the nearest within reach, heading its way
                const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L;
                let best = null, bc = REACH, bdir = 0;
                for (const sg of segGrid.near([p[0] - REACH, p[1] - REACH, p[0] + REACH, p[1] + REACH])) {
                    const dir = ux * sg.tx + uz * sg.tz; if (Math.abs(dir) < 0.6 || !sg.r.lanes.some((x) => x.dir === Math.sign(dir))) continue;
                    const d = distSeg(p[0], p[1], sg.ax, sg.az, sg.bx, sg.bz), c = Math.max(0, d - sg.r.hw) + d * 0.01; if (c < bc) { bc = c; best = sg; bdir = Math.sign(dir); }
                }
                return best && { sg: best, lat: -(p[0] - best.ax) * best.tz + (p[1] - best.az) * best.tx, dir: bdir };
            });
            const by = new Map(); for (const q of info) if (q) { let g = by.get(q.sg.r); if (!g) by.set(q.sg.r, g = { sum: 0, n: 0, dir: 0, off: null }); g.sum += q.lat; g.n++; g.dir += q.dir; }
            for (const [r, g] of by) {
                const mean = g.sum / g.n, dir = g.dir >= 0 ? 1 : -1; let best = null, bc = Infinity;
                r.lanes.forEach((x, k) => { if (x.dir !== dir) return; const c = Math.abs(x.off - mean) + (used.has(r.n + ':' + k) ? 50 : 0); if (c < bc) { bc = c; best = k; } });
                if (best !== null) { used.add(r.n + ':' + best); g.off = r.lanes[best].off; }
            }
            // An isolated sample can snap across a divided boulevard and straight back
            // (the east side of Piața Constituției). Reject reversals over 120° created
            // by snapping, keeping any turn already present in the source route.
            const reversal = (a, b, c) => {
                const x = b[0] - a[0], z = b[1] - a[1], u = c[0] - b[0], v = c[1] - b[1];
                return x * u + z * v < -0.5 * Math.hypot(x, z) * Math.hypot(u, v);
            };
            const out = [], source = [];
            pts.forEach((p, i) => {
                const q = info[i], off = q ? by.get(q.sg.r).off : null, k = off === null ? 0 : off - q.lat;
                const v = off === null ? p : [p[0] - q.sg.tz * k, p[1] + q.sg.tx * k];
                if (out.length > 1 && reversal(out.at(-2), out.at(-1), v) && !reversal(source.at(-2), source.at(-1), p)) {
                    out.pop(); source.pop();
                }
                const last = out.at(-1);
                if (!last || Math.hypot(v[0] - last[0], v[1] - last[1]) > 0.5) { out.push(v); source.push(p); }
            });
            if (out.length > 1) l.pts = out;
        }
        return lanes;
    };
    return { roads, pieces, marks, rails, zebras, lift, pieceAt, inCarriage, snapLanes, US, detail: o.detail, far: o.far,
        stats: { roads: roads.length, carriage: pieces.C.length, kerb: pieces.K.length, sidewalk: pieces.S.length, marks: marks.length, zebras: zebras.length, stops: zebras.reduce((n, z) => n + z.stops.length, 0), rails: rails.length } };
}
function inPolyAny(x, z, p) { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; }

// ---------------------------------------------------------------------------- 3D: the plan draped on the terrain
// An adaptive fan can still cross a change of grade inside a triangle. On
// steep streets explicitly requested by the scene, intersect each convex top
// with the same grid cells and / diagonal that buildTerrain() emits. Every
// resulting triangle lies on a single terrain plane, at the normal road lift.
function splitByTerrain(poly, box, step, emit) {
    const W = box.x1 - box.x0, H = box.z1 - box.z0;
    const dx = W / Math.round(W / step), dz = H / Math.round(H / step);
    const strips = (p, axis, origin, d, visit) => {
        const b = boxOf(p), lo = Math.floor((b[axis] - origin) / d), hi = Math.ceil((b[axis + 2] - origin) / d);
        for (let i = lo; i < hi; i++) {
            const a = origin + i * d;
            const slice = clipMarkingHalfPlane(clipMarkingHalfPlane(p, q => q[axis] - a), q => a + d - q[axis]);
            if (slice.length) visit(slice, a);
        }
    };
    strips(poly, 0, box.x0, dx, (col, x) => strips(col, 1, box.z0, dz, (cell, z) => {
        const side = p => (p[0] - x) / dx + (p[1] - z) / dz - 1;
        for (const sign of [1, -1]) {
            const part = clipMarkingHalfPlane(cell, p => sign * side(p));
            if (part.length) emit(part);
        }
    }));
}

class Soup {
    constructor() { this.pos = []; this.col = []; this.uv = []; this.pat = []; this.nrm = []; this.run = []; this.idx = []; this.n = 0; this.cache = new Map(); this.runFn = null; }
    /** a vertex of a top surface, shared by position within one colour */
    top(x, y, z, c, pat, key, T) {
        const k = key + '|' + Math.round(x * 400) + ',' + Math.round(z * 400); let i = this.cache.get(k);
        if (i === undefined) { const gx = T(x - 0.6, z) - T(x + 0.6, z), gz = T(x, z - 0.6) - T(x, z + 0.6), L = Math.hypot(gx, 1.2, gz); i = this.v(x, y, z, c, pat, gx / L, 1.2 / L, gz / L); this.cache.set(k, i); } // (the terrain's own slope: the street takes the light as its ground does)
        return i;
    }
    v(x, y, z, c, pat, nx, ny, nz) {
        this.pos.push(x, y, z); this.col.push(c[0], c[1], c[2]);
        const w = this.wear;
        if (w) this.uv.push(((x - w.a[0]) * w.sg[0] + (z - w.a[1]) * w.sg[1]) / w.width + w.n / 2, w.n);
        else this.uv.push(0, 0);
        this.pat.push(pat[0] * 255, pat[1] * 255); this.nrm.push(nx, ny, nz);
        if (this.runFn) this.run.push(...this.runFn(x, z)); else this.run.push(x, z);
        return this.n++;
    }
    geometry(withPat) {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
        g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nrm, 3));
        g.setAttribute('color', new THREE.Uint8BufferAttribute(this.col, 3, true));
        g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
        if (withPat) { g.setAttribute('aPat', new THREE.Uint8BufferAttribute(this.pat, 2, true)); g.setAttribute('aRun', new THREE.Float32BufferAttribute(this.run, 2)); }
        g.setIndex(this.n > 65535 ? new THREE.Uint32BufferAttribute(this.idx, 1) : new THREE.Uint16BufferAttribute(this.idx, 1));
        return g;
    }
}
/**
 * @param {object} plan planSpotRoads result
 * @param {{ heightAt:(x,z)=>number, brickAngle?:number, sidewalk?:string, kerb?:string, cell?:number, followGrid?:(way)=>boolean, gridStep?:number, outer?:object, outerStep?:number }} o heightAt = the rendered terrain
 * @returns {{ group:THREE.Group, surfaces:THREE.Mesh[], marks:THREE.Mesh[], tris:number, materials:THREE.Material[], dispose():void }}
 */
export function buildSpotRoads(plan, o) {
    const T = o.heightAt, det = plan.detail;
    // surfaces in cells, so the streets behind the camera are culled (o.cell = 0: one mesh, where draw calls are scarce)
    const cell = o.cell === 0 ? 0 : (o.cell || 192), soups = new Map(), markSoups = new Map();
    const soupAt = (poly, M = soups) => { const k = cell ? Math.floor(poly[0][0] / cell) + ',' + Math.floor(poly[0][1] / cell) : ''; let q = M.get(k); if (!q) M.set(k, q = new Soup()); return q; };
    const fine = (x, z) => x >= det.x0 - 30 && x <= det.x1 + 30 && z >= det.z0 - 30 && z <= det.z1 + 30;
    /** a convex ring as a fan, split until every edge follows the terrain (and is short enough to take its light) */
    const drape = (soup, poly, yOff, col, pat, key, road) => {
        // Beyond the inner terrain the 16 m grid can easily crest through a
        // 3 cm asphalt layer. Split surveyed approaches on its actual planes.
        if (o.outer && road?.detailed) {
            const [x0,z0,x1,z1] = boxOf(poly);
            if (x0>det.x1 || x1<det.x0 || z0>det.z1 || z1<det.z0) {
                splitByTerrain(poly, o.outer, o.outerStep ?? 8, p => drape(soup, p, yOff, col, pat, key));
                return;
            }
        }
        if (road && o.followGrid?.(road.w)) {
            splitByTerrain(poly, det, o.gridStep ?? 2, p => drape(soup, p, yOff, col, pat, key));
            return;
        }
        const up = area2(poly) > 0; // x east, z south: a ring with positive shoelace area faces down as wound → flip
        const emit = (a, b, c, depth) => {
            const ed = [[a, b], [b, c], [c, a]]; let worst = -1, score = 0;
            for (let e = 0; e < 3; e++) {
                const p = ed[e][0], q = ed[e][1], L = Math.hypot(q[0] - p[0], q[1] - p[1]), near = fine(p[0], p[1]), max = near ? 8 : 24, tol = near ? 0.024 : 0.05; if (L < (near ? 2 : 4)) continue;
                const dev = Math.abs(T((p[0] + q[0]) / 2, (p[1] + q[1]) / 2) - (p[2] + q[2]) / 2), sc = L > max ? 10 + L : dev > tol ? dev * 100 + L * 0.01 : 0;
                if (sc > score) { score = sc; worst = e; }
            }
            if (worst < 0 || depth > 9) { const i = [a, b, c].map((p) => soup.top(p[0], p[2] + yOff, p[1], col, pat, key, T)); if (i[0] !== i[1] && i[1] !== i[2] && i[0] !== i[2] && Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) > 2e-5) soup.idx.push(i[0], i[1], i[2]); return; } // (no sliver triangles)
            const p = ed[worst][0], q = ed[worst][1], r = ed[(worst + 1) % 3][1], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 0]; m[2] = T(m[0], m[1]);
            emit(p, m, r, depth + 1); emit(m, q, r, depth + 1);
        };
        const P = poly.map(([x, z]) => [x, z, T(x, z)]);
        for (let k = 1; k < P.length - 1; k++) { if (up) emit(P[0], P[k + 1], P[k], 0); else emit(P[0], P[k], P[k + 1], 0); }
    };
    // sidewalks: concrete flags with joints across the walk (US); asphalt behind a granite kerb (Bucharest)
    const sidewalk = hex(o.sidewalk || (plan.US ? '#b3afa6' : '#7f7d78')), swPat = o.sidewalkPat || (plan.US ? [0, 1] : [0, 0]), kerb = hex(o.kerb || (plan.US ? '#b7b3aa' : '#aeaba4')), kerbFace = shade(kerb, 0.86), back = shade(sidewalk, 0.8);
    for (const p of plan.pieces.C) {
        const S = soupAt(p.poly), r = p.r, n = r.lanes.length;
        // Lane centres come from the same layout as the moving cars. Leave junction discs, setts,
        // service alleys and streets without an explicit lane count alone.
        if (p.i >= 0 && (r.surf.c === ASPHALT.US || r.surf.c === ASPHALT.RO) && r.w.k !== 'service' &&
            n >= 2 && n === parseInt(r.w.lanes, 10)) {
            const width = Math.abs(r.lanes[1].off - r.lanes[0].off);
            if (width >= 2.5) S.wear = { n, width, a: r.pts[p.i], sg: r.M.seg[p.i] };
        }
        drape(S, p.poly, ROAD_Y, hex(r.surf.c), r.surf.pat, S.wear ? 'lane' + r.n : 'c' + r.surf.c, r);
        S.wear = null;
    }
    for (const p of plan.pieces.K) drape(soupAt(p.poly), p.poly, ROAD_Y + KERB_M, kerb, [0, 0], 'k', p.r);
    for (const p of plan.pieces.S) { // (the joints run along and across the street the sidewalk belongs to)
        const r = p.r, i = p.i, a = i >= 0 ? r.pts[i] : null, sg = i >= 0 ? r.M.seg[i] : null, S = soupAt(p.poly);
        S.runFn = a ? (x, z) => [r.cum[i] + (x - a[0]) * sg[1] - (z - a[1]) * sg[0], (x - a[0]) * sg[0] + (z - a[1]) * sg[1] - r.hw] : null;
        drape(S, p.poly, ROAD_Y + KERB_M, sidewalk, swPat, 's' + r.n + ':' + i, r); S.runFn = null;
    }
    // ---- the faces of the raised pieces: the kerb toward a carriageway, a plain edge toward the verge
    const face = (S, a, b, nx, nz, col, y0, y1) => { // a → b along the top edge, outward normal (nx, nz); lit half as the top, so a shaded kerb is not a black line
        nx *= 0.6; nz *= 0.6;
        const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / 5)); let prev = null;
        const bottom = col === kerbFace ? shade(col, 0.68) : col;
        for (let k = 0; k <= n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, z = a[1] + (b[1] - a[1]) * k / n, t = T(x, z), cur = [S.v(x, t + y1, z, col, [0, 0], nx, 0.8, nz), S.v(x, t + y0, z, bottom, [0, 0], nx, 0.8, nz)];
            if (prev) S.idx.push(prev[0], prev[1], cur[0], cur[0], prev[1], cur[1]); prev = cur; }
    };
    for (const cls of ['K', 'S']) for (const p of plan.pieces[cls]) {
        const P = p.poly, ccw = area2(P) > 0, S = soupAt(P);
        for (let i = 0; i < P.length; i++) {
            const a = P[i], b = P[(i + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.02) continue;
            let nx = (b[1] - a[1]) / L, nz = -(b[0] - a[0]) / L; if (!ccw) { nx = -nx; nz = -nz; } // outward
            // classify along the edge in ≤ 1 m steps, emit runs
            const n = Math.max(1, Math.ceil(L / 1)); let run = null;
            for (let k = 0; k <= n; k++) {
                let kind = null;
                if (k < n) { const u = (k + 0.5) / n, x = a[0] + (b[0] - a[0]) * u + nx * 0.03, z = a[1] + (b[1] - a[1]) * u + nz * 0.03, q = plan.pieceAt(x, z); kind = !q ? 'back' : q.cls === 'C' ? 'kerb' : null; }
                if (run && run.kind !== kind) { const A = [a[0] + (b[0] - a[0]) * run.k / n, a[1] + (b[1] - a[1]) * run.k / n], B = [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n];
                    // wound so the face looks outward
                    const [F, G] = ccw ? [B, A] : [A, B]; // (the face looks to the right of its direction)
                    if (run.kind === 'kerb') face(S, F, G, nx, nz, kerbFace, ROAD_Y - 0.02, ROAD_Y + KERB_M); else face(S, F, G, nx, nz, back, -0.04, ROAD_Y + KERB_M); run = null; }
                if (kind && !run) run = { kind, k };
            }
        }
    }
    // ---- markings, rails
    const quad = (soup, q, yOff, col) => { // a thin convex quad; long ones are cut along their length
        const L = Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]), n = Math.max(1, Math.ceil(L / 3.5)), up = area2(q) > 0; let prev = null;
        for (let k = 0; k <= n; k++) { const u = k / n, A = [q[0][0] + (q[1][0] - q[0][0]) * u, q[0][1] + (q[1][1] - q[0][1]) * u], B = [q[3][0] + (q[2][0] - q[3][0]) * u, q[3][1] + (q[2][1] - q[3][1]) * u];
            const cur = [soup.v(A[0], T(A[0], A[1]) + yOff, A[1], col, [0, 0], 0, 1, 0), soup.v(B[0], T(B[0], B[1]) + yOff, B[1], col, [0, 0], 0, 1, 0)];
            if (prev) { if (up) soup.idx.push(prev[0], prev[1], cur[0], cur[0], prev[1], cur[1]); else soup.idx.push(prev[0], cur[0], prev[1], cur[0], cur[1], prev[1]); } prev = cur; }
    };
    for (const m of plan.marks) quad(soupAt(m.q, markSoups), m.q, ROAD_Y + MARK_Y, m.c);
    const rail = hex(MARK.rail), ballast = hex(MARK.ballast);
    for (const r of plan.rails) { if (r.ballast) drape(soupAt(r.q), r.q, ROAD_Y - 0.01, ballast, [0, 0], 'b'); else quad(soupAt(r.q, markSoups), r.q, ROAD_Y + MARK_Y - (r.bed ? 0 : 0.01), rail); }
    // ---- meshes: the district road and marking materials, plus the paving pattern of the visits' ground shader
    const mats = spotRoadMaterials(o.noise, o.brickAngle), group = new THREE.Group(); group.name = 'spot-roads';
    const mesh = (soup, mat, name, pat) => { if (!soup.idx.length) return null; const m = new THREE.Mesh(soup.geometry(pat), mat); m.name = name; m.receiveShadow = true; m.castShadow = false; m.matrixAutoUpdate = false; m.updateMatrix(); group.add(m); return m; };
    let tris = 0; const surfaces = [], marks = [];
    for (const q of soups.values()) { const m = mesh(q, mats.roadMat, 'road surfaces', true); if (m) { m.renderOrder = 2; surfaces.push(m); tris += q.idx.length / 3; } }
    for (const q of markSoups.values()) { const m = mesh(q, mats.marksMat, 'road markings', false); if (m) { m.renderOrder = 4; m.userData.noFloor = true; marks.push(m); tris += q.idx.length / 3; } }
    return { group, surfaces, marks, tris, materials: [mats.roadMat, mats.marksMat],
        dispose() { mats.noise.dispose(); mats.roadMat.dispose(); mats.marksMat.dispose(); } };
}

// The menu uses the same shader recipe without constructing a road mesh.
export function spotRoadMaterials(noise, brickAngle = 0) {
    const mats = roadSurfaceMaterials(noise);
    for (const m of [mats.groundMat, mats.padMat]) m.dispose();
    const rot = new THREE.Vector2(Math.cos(brickAngle), Math.sin(brickAngle));
    const street = mats.roadMat.onBeforeCompile;
    mats.roadMat.onBeforeCompile = (sh) => {
        street(sh);
        sh.uniforms.uBrickRot = { value: rot };
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aPat; attribute vec2 aRun; varying vec2 vPat; varying vec2 vRun; varying vec3 vSpotW;')
            .replace('#include <project_vertex>', '#include <project_vertex>\nvPat = aPat; vRun = aRun; vSpotW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vPat; varying vec2 vRun; varying vec3 vSpotW; uniform vec2 uBrickRot;\n${GROUND_DETAIL_GLSL}`)
            .replace('#include <map_fragment>', '#include <map_fragment>\n{ float spotD = length(vSpotW - cameraPosition); diffuseColor.rgb *= spotPaving(vec3(vPat.x, 0.0, 0.0), vSpotW.xz, spotD, uBrickRot) * spotPaving(vec3(0.0, vPat.y, 0.0), vRun, spotD, uBrickRot); }');
    };
    mats.roadMat.customProgramCacheKey = () => 'spotRoad2';
    return mats;
}
