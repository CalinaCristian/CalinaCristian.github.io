// ============================================================================
//  BUILDING FINE DETAIL — roof edges (eaves with fascia and soffit on pitched roofs, a coping on flat ones), chimneys
//  and the street entrance of an ordinary building (spec 12 → "Roof edges, chimneys and entrances").
//  Drawn into the cell's `fine` layer: its own near mesh, shown only on the medium and higher quality tiers of
//  non-touch devices (render.js, camera layer 3), so the cheaper tiers draw exactly the frame they drew without it.
//  Nothing here moves a wall, a height or a roof face: every piece hangs on the unchanged source outline.
// ============================================================================
import { pointInPolygon } from './util.js';
import { mixRgb } from './world-shared.js';
import { rgb, shadeRgb } from './geobuild.js';

const DOORS = { wood: ['#5b3d2a', '#4a3324', '#6b4a2f', '#2f4a3c', '#5a2f2a', '#3d4650'], steel: ['#7a7d80', '#5f6569', '#8a8f93'] };
const GLASS = rgb('#27323b'), STEP = rgb('#a9a69f'), CAP = rgb('#8f8d88'), BRICK = ['#8a5a44', '#7a4b3a', '#9a6a52'];

/** which outline edges of a pitched roof are eaves (true) and which are gable ends (false) */
export function eaveEdges(ring, eavesM, roofFaces, gabledQuad) {
    const n = ring.length, out = new Array(n).fill(true);
    if (gabledQuad) { // the shorter pair of a four-sided gabled plan carries the gables
        const len = (k) => Math.hypot(ring[(k + 1) % n][0] - ring[k][0], ring[(k + 1) % n][1] - ring[k][1]);
        const longFirst = len(0) >= len(1);
        for (let k = 0; k < 4 && k < n; k++) out[k] = (k % 2 === 0) === longFirst;
        return out;
    }
    if (!roofFaces) return out;
    const high = [];
    for (const f of roofFaces) for (const p of f) if (p[1] > eavesM + 0.3) high.push(p);
    for (let k = 0; k < n; k++) {
        const [ax, az] = ring[k], [bx, bz] = ring[(k + 1) % n], dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz; if (L2 < 1e-6) continue;
        for (const p of high) { // a roof point above the eaves standing on this edge: the wall under it is a gable
            const t = ((p[0] - ax) * dx + (p[2] - az) * dz) / L2; if (t < 0.02 || t > 0.98) continue;
            if (Math.hypot(ax + dx * t - p[0], az + dz * t - p[2]) < 0.06) { out[k] = false; break; }
        }
    }
    return out;
}

/**
 * @param fb    MeshBuilder of the cell's fine layer
 * @param b     building record (ring, holes, c, area, style, h, i)
 * @param o     { ccw, eavesM, baseM, wallCol, roofCol, pitched, flat, roofTopM, roofFaces, gabledQuad, bayW, shopFaces,
 *                streetFaces, rng, US, blocked(x, z), polyDist(x, z, ring), coping, chimneys, door }
 * @returns {{eaves:number, coping:number, chimneys:number, door:number}} what was emitted
 */
export function emitFineDetail(fb, b, o) {
    const ring = b.ring, n = ring.length, h = o.eavesM, st = b.style, done = { eaves: 0, coping: 0, chimneys: 0, door: 0 };
    const E = [];
    for (let k = 0; k < n; k++) {
        const [ax, az] = ring[k], [bx, bz] = ring[(k + 1) % n], L = Math.hypot(bx - ax, bz - az);
        if (L < 0.05) { E.push(null); continue; }
        const ux = (bx - ax) / L, uz = (bz - az) / L; let nx = uz, nz = -ux; if (!o.ccw) { nx = -nx; nz = -nz; }
        E.push({ k, ax, az, bx, bz, L, ux, uz, nx, nz });
    }
    const convexAt = (e, f) => !f || (e.ux * f.nx + e.uz * f.nz) > 0.05; // walking on past the corner leaves the building
    const prev = (k) => { for (let j = 1; j < n; j++) { const e = E[(k - j + n) % n]; if (e) return e; } return null; };
    const next = (k) => { for (let j = 1; j < n; j++) { const e = E[(k + j) % n]; if (e) return e; } return null; };
    // a strip standing `out` proud of the wall between y0 and y1, with its top and (soffit) underside
    const strip = (e, y0, y1, out, front, top, soffit, drop = 0) => {
        if (e.L < 0.5) return;
        const p = prev(e.k), q = next(e.k), e0 = p && convexAt(p, e) ? out : 0, e1 = q && convexAt(e, q) ? out : 0;
        const x0 = e.ax - e.ux * e0, z0 = e.az - e.uz * e0, x1 = e.bx + e.ux * e1, z1 = e.bz + e.uz * e1, ox = e.nx * out, oz = e.nz * out;
        fb.wall(x0 + ox, z0 + oz, x1 + ox, z1 + oz, y0, y1 - drop, e.nx, e.nz, front);
        fb.face4([e.ax, y1, e.az], [e.bx, y1, e.bz], [x1 + ox, y1 - drop, z1 + oz], [x0 + ox, y1 - drop, z0 + oz], top, [0, 1, 0]);
        if (soffit) fb.face4([e.ax, y0, e.az], [e.bx, y0, e.bz], [x1 + ox, y0, z1 + oz], [x0 + ox, y0, z0 + oz], soffit, [0, -1, 0]);
    };
    if (o.pitched) {
        const eave = eaveEdges(ring, h, o.roofFaces, o.gabledQuad), light = (o.wallCol[0] + o.wallCol[1] + o.wallCol[2]) / 3 > 150;
        const fascia = st === 'house' && o.US ? rgb('#e8e6e0') : light ? rgb('#5a4a3e') : rgb('#d9d4c8'), soffit = shadeRgb(mixRgb(o.wallCol, [235, 232, 225], 0.5), 0.62);
        for (const e of E) { if (!e || !eave[e.k]) continue; strip(e, h - 0.2, h + 0.03, 0.42, fascia, o.roofCol, soffit, 0.1); done.eaves++; }
    } else if (o.coping) {
        const cap = mixRgb(o.wallCol, [206, 204, 198], 0.62);
        for (const e of E) { if (!e) continue; strip(e, h - 0.22, h, 0.09, cap, shadeRgb(cap, 1.06), shadeRgb(cap, 0.55)); done.coping++; }
    }
    if (o.chimneys && o.pitched && !b.holes.length && o.roofTopM - h > 0.8 && o.roofTopM - h < 6.5) {
        const long = E.filter(Boolean).sort((p, q) => q.L - p.L)[0];
        const count = o.rng() < 0.82 ? (b.area > 170 ? 2 : 1) : 0, span = Math.sqrt(b.area);
        const body = st === 'house' && o.US ? rgb(BRICK[Math.floor(o.rng() * BRICK.length)]) : o.rng() < 0.5 ? rgb(BRICK[Math.floor(o.rng() * BRICK.length)]) : shadeRgb(o.wallCol, 0.9);
        for (let q = 0; q < count && long; q++) {
            const along = (q ? -1 : 1) * (0.12 + o.rng() * 0.16) * span, across = (o.rng() - 0.5) * 0.12 * span;
            const x = b.c[0] + long.ux * along + long.nx * across, z = b.c[1] + long.uz * along + long.nz * across;
            if (!pointInPolygon(x, z, ring) || o.polyDist(x, z, ring) < 1.1) continue;
            const rot = Math.atan2(long.ux, long.uz), top = o.roofTopM + 0.55;
            fb.box(x, h, z, 0.62, top - h, 0.88, rot, body);
            fb.box(x, top, z, 0.78, 0.09, 1.04, rot, CAP);
            done.chimneys++;
        }
    }
    if (o.door) {
        const bay = (e) => Math.round(e.L / o.bayW);
        let best = null, score = -1;
        for (const e of E) {
            if (!e || e.L < 3.4 || (o.shopFaces && o.shopFaces[e.k])) continue;
            const nb = bay(e); if (nb < 1 || (nb === 1 && e.L < 4.6)) continue;
            const s = nb >= 2 ? Math.round(nb / 2) * e.L / nb : Math.max(0.85, e.L * 0.1);
            const x = e.ax + e.ux * s, z = e.az + e.uz * s;
            if (o.blocked(x + e.nx * 0.7, z + e.nz * 0.7) || o.blocked(x + e.nx * 1.6, z + e.nz * 1.6)) continue;
            const sc = (o.streetFaces?.[e.k] ? 100 : 0) + Math.min(e.L, 24) + (nb >= 2 ? 5 : 0);
            if (sc > score) { score = sc; best = { e, s }; }
        }
        if (best) {
            const { e, s } = best, y = o.baseM, grand = st === 'eclectic' || st === 'civic', steel = st === 'plain' || st === 'bloc';
            const w = grand ? 1.5 : 1.0, dh = grand ? 2.55 : 2.08, tr = st === 'plain' ? 0 : grand ? 0.5 : 0.32, fw = 0.13;
            const pal = steel ? DOORS.steel : DOORS.wood, leaf = rgb(pal[Math.floor(o.rng() * pal.length)]);
            const trim = steel ? shadeRgb(o.wallCol, 0.7) : mixRgb(o.wallCol, [240, 236, 226], 0.7);
            const P = (a, d) => [e.ax + e.ux * a + e.nx * d, e.az + e.uz * a + e.nz * d];
            const quad = (a0, a1, y0, y1, d, col) => { const p = P(a0, d), q = P(a1, d); fb.wall(p[0], p[1], q[0], q[1], y0, y1, e.nx, e.nz, col); };
            const slab = (a0, a1, y0, y1, d, col) => { // front, top, underside and both cheeks
                quad(a0, a1, y0, y1, d, col);
                const p = P(a0, d), q = P(a1, d), p0 = P(a0, 0.02), q0 = P(a1, 0.02);
                fb.face4([p0[0], y1, p0[1]], [q0[0], y1, q0[1]], [q[0], y1, q[1]], [p[0], y1, p[1]], shadeRgb(col, 1.06), [0, 1, 0]);
                fb.face4([p0[0], y0, p0[1]], [q0[0], y0, q0[1]], [q[0], y0, q[1]], [p[0], y0, p[1]], shadeRgb(col, 0.6), [0, -1, 0]);
                fb.wall(p0[0], p0[1], p[0], p[1], y0, y1, -e.ux, -e.uz, shadeRgb(col, 0.85)); fb.wall(q[0], q[1], q0[0], q0[1], y0, y1, e.ux, e.uz, shadeRgb(col, 0.85));
            };
            const top = y + dh + tr;
            slab(s - w / 2 - fw, s + w / 2 + fw, y, top + fw, 0.07, trim);                 // surround
            quad(s - w / 2, s + w / 2, y, top, 0.075, shadeRgb(leaf, 0.45));               // the reveal behind the leaf
            if (grand) { quad(s - w / 2 + 0.03, s - 0.015, y + 0.04, y + dh, 0.085, leaf); quad(s + 0.015, s + w / 2 - 0.03, y + 0.04, y + dh, 0.085, leaf); } // two leaves
            else quad(s - w / 2 + 0.03, s + w / 2 - 0.03, y + 0.04, y + dh, 0.085, leaf);
            if (st === 'bloc') quad(s - w / 2 + 0.16, s + w / 2 - 0.16, y + 0.95, y + dh - 0.18, 0.09, GLASS); // glazed upper panel
            else if (st !== 'plain') for (const [p0, p1] of grand ? [[-w / 2 + 0.14, -0.13], [0.13, w / 2 - 0.14]] : [[-w / 2 + 0.16, w / 2 - 0.16]]) { // sunk panels
                quad(s + p0, s + p1, y + 0.22, y + 0.92, 0.09, shadeRgb(leaf, 0.8)); quad(s + p0, s + p1, y + 1.06, y + dh - 0.18, 0.09, shadeRgb(leaf, 0.8));
            }
            if (tr) quad(s - w / 2 + 0.03, s + w / 2 - 0.03, y + dh + 0.06, top - 0.03, 0.085, GLASS); // fanlight
            slab(s - w / 2 - 0.3, s + w / 2 + 0.3, y - 0.1, y + 0.1, 0.42, STEP);          // door step
            if (st === 'bloc') slab(s - w / 2 - 0.55, s + w / 2 + 0.55, top + 0.22, top + 0.34, 1.15, shadeRgb(o.wallCol, 0.88)); // concrete canopy
            else if (grand) slab(s - w / 2 - 0.3, s + w / 2 + 0.3, top + fw, top + fw + 0.2, 0.3, trim); // cornice over the door
            done.door = 1;
        }
    }
    return done;
}
