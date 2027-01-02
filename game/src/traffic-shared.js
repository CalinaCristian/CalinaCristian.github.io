// Traffic helpers shared by the Traffic / Pedestrians classes and their method modules (split from traffic.js, spec 22):
// edge geometry (lane / tram offsets, medians, sidewalk widths), hour profiles, body overlap tests and the spatial grid.
import { canTravel, canTravelBus } from './nav.js';
import { ambientTrafficAccess } from './road-access.js';
import { canTravelTram } from './tram-path.js';

const TYPE_MUL = {
    motorway: 0.6, trunk: 0.9, primary: 1.6, secondary: 1.2, tertiary: 0.9, unclassified: 0.4, residential: 0.35,
    living_street: 0.08, service: 0.08, motorway_link: 0.3, trunk_link: 0.35, primary_link: 0.4, secondary_link: 0.3, tertiary_link: 0.25,
};
export const trafficMulOf = (e) => e.trafficMul ?? TYPE_MUL[e.type] ?? 0.5;
// Source sides are relative to edge a→b, independently of travel direction.
// Keep scalar-only fixture/legacy fallbacks byte-for-byte compatible.
export const sidewalkWidthOf = (world, e, side, fallback = 3) => {
    const native = world?.sidewalkWidth?.(e, side);
    if (Number.isFinite(native)) return Math.max(0, native);
    const explicit = side > 0 ? e.sidewalkRightM : e.sidewalkLeftM;
    return Number.isFinite(explicit) ? Math.max(0, explicit) : e.sidewalk ?? fallback;
};
export const sourceSideWidth = (world, e, side) => Number.isFinite(world?.sidewalkWidth?.(e, side)) || Number.isFinite(side > 0 ? e.sidewalkRightM : e.sidewalkLeftM);
// ---- traffic volume by local hour (relative to midday = 1). Used when the world has no trafficProfile(hour).
//      Bucharest: TomTom-style peaks 07–10 and 16–19 (×1.6), quiet nights 22–05 (×0.25). Seattle: flatter.
export const HOUR_PROFILE = {
    ro: [[0, 0.25], [5, 0.25], [6, 0.7], [7, 1.6], [10, 1.6], [11, 1.0], [15.5, 1.0], [16, 1.6], [19, 1.6], [20, 1.0], [22, 0.25], [24, 0.25]],
    us: [[0, 0.2], [5, 0.2], [6, 0.6], [7, 1.35], [9.5, 1.35], [10.5, 0.85], [15, 0.85], [16, 1.35], [18.5, 1.35], [19.5, 0.8], [22, 0.2], [24, 0.2]],
};
export function hourDensity(table, h) {
    h = ((h % 24) + 24) % 24;
    for (let i = 1; i < table.length; i++) {
        const [h1, v1] = table[i]; if (h > h1) continue;
        const [h0, v0] = table[i - 1]; const k = (h - h0) / Math.max(1e-6, h1 - h0);
        return v0 + (v1 - v0) * k;
    }
    return table[table.length - 1][1];
}
export function bandOf(density) { return density >= 1.3 ? 'rush' : density <= 0.45 ? 'night' : 'normal'; }
/** vehicles at (x,z) on the street level (not on a deck above / in a tunnel below) */
export const streetLevel = (v) => Math.abs((v.y ?? 0.24) - 0.24) < 2;
/** a vehicle at the level of a walker at deck level y (bridge-walkways.js; y null: street level) */
export const walkerLevel = (v, y) => y == null ? streetLevel(v) : Math.abs((v.y ?? 0.24) - y) < 2;
/** width of the median (tram tracks / divider) */
export function medianOf(e) {
    if (e.median != null) return e.median;
    return e.tram ? 4.4 : (e.type === 'highway' ? 1.2 : 0);
}
// Basarab width runs store the minimum on each side separately. Those minima
// can occur at opposite ends, so laneW alone may describe no actual section.
export function deckSideExtra(edge, side, s) {
    if (!edge.widthRun || !edge.kerbTaper) return 0;
    const pair = side > 0 ? edge.taperR : edge.taperL;
    return pair ? pair[0] + (pair[1] - pair[0]) * Math.min(1, Math.max(0, s / edge.len)) : 0;
}
/** Offset to the right of travel, lane 0 innermost. s is metres from the travel start. */
export function laneOffset(edge, lane, dir = 1, s) {
    if (s != null && dir > 0 && edge.widthRun && edge.kerbTaper) {
        // Divide the same physical cross-section as road-markings.js laneDividers.
        const left = edge.wL + deckSideExtra(edge, -1, s), right = edge.wR + deckSideExtra(edge, 1, s);
        return (edge.laneCenterShiftM || 0) - left + (left + right) * (lane + .5) / edge.lanesF;
    }
    return (edge.sharedLane ? 0 : medianOf(edge) / 2 + (edge.laneW ?? 3.3) * (lane + 0.5)) + dir * (edge.laneCenterShiftM || 0);
}
export const tramBaseOffset = e => Math.max(1.45, medianOf(e) / 4);
export const tramOffset = (e, dir = 1) => e.rail ? 0 : tramBaseOffset(e) + dir * (e.laneCenterShiftM || 0);
export const layerOf = (e) => e.modelLayer ?? ((e.bridge ? 1 : 0) + (e.tunnel ? -1 : 0) + (e.layer | 0));
export const isJunction = (n) => n.edges.length >= 3 || n.hasLight;
/** a road cut at the district boundary (closure at its map-end node, spec R10.9): never routed into, never spawned on */
export const closedEdge = (e) => e.rail ? !e.usable : !!(e.a.mapEnd || e.b.mapEnd || !ambientTrafficAccess(e));
export const actorCanTravel = (e, dir, v) => e.rail ? !!v.tram && canTravelTram(e, dir) : v?.bus ? canTravelBus(e, dir) : canTravel(e, dir);
// long vehicles (buses, trams, trucks ≥ 8.5 m): the body follows the lane path — front and rear axle points on the
// path, the junction pad crossed as the chord entry lane → exit lane — instead of pivoting on its centre (note 4:
// an 18 m bus turning on its centre swept broadside across the junction mouth, and froze like that when stopped)
export const LONG_LEN = 8.5;
// (switch for the body placement below; false = placed like a car. Round-5 QA: the Bellevue finale stalls the same with
//  it off and with the round-4 traffic.js — not the cause)
export const LONG_BODY = true;
/** pad half-length used to blend lane paths across node n (junction pad, or a few metres at a bend) */
export const padOf = (n, e) => Math.min(Math.max(n.radius ?? 0, 3), e.len * 0.45);
export const PED_R = 0.3; // pedestrian body radius (vehicles and static obstacles keep this clear)
// (h-sim) a signal head of the controller a car left less than this far back is part of the same movement (no new red)
export const SAME_CONTROLLER_M = 40;
export function pedestrianPen(v, p, x = v.x, z = v.z, heading = v.heading) {
    if (p.deckY != null && Math.abs((v.y ?? 0.24) - p.deckY) > 2) return -Infinity; // (a walker on a deck walkway above or below the vehicle)
    const fx = -Math.sin(heading), fz = -Math.cos(heading), dx = p.x - x, dz = p.z - z;
    return PED_R - Math.max(Math.abs(dx * fx + dz * fz) - v.length / 2, Math.abs(-dx * fz + dz * fx) - v.width / 2);
}
export function pointInPoly(x, z, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const xi = poly[i][0], zi = poly[i][1], xj = poly[j][0], zj = poly[j][1];
        if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) inside = !inside;
    }
    return inside;
}
/** distance (m) from position s (a→b frame) on edge e to the nearest junction along the road, both ways (capped at `cap`) */
export function junctionDist(e, s, cap = 60) {
    const walk = (edge, node, d) => {
        let cur = edge, n = node, acc = d, guard = 0;
        while (acc < cap && guard++ < 12) {
            if (isJunction(n)) return acc;
            if (n.edges.length < 2) return Infinity; // dead end
            const nx = n.edges.find(x => x !== cur); if (!nx) return Infinity;
            acc += nx.len; n = nx.a === n ? nx.b : nx.a; cur = nx;
        }
        return acc;
    };
    return Math.min(walk(e, e.b, e.len - s), walk(e, e.a, s));
}
/** extents of the player's rectangle projected on an axis (ux,uz) */
export function playerExtent(P, ux, uz) {
    const pl = (P.length || 4.4) / 2, pw = (P.width || 1.8) / 2;
    return Math.abs(P.fx * ux + P.fz * uz) * pl + Math.abs(-P.fz * ux + P.fx * uz) * pw;
}
/** SAT penetration depth between a vehicle and the player (>0 = overlapping, <0 = separation) */
export function playerPen(v, P, x = v.x, z = v.z, fx = v.fx, fz = v.fz) {
    const rx = -fz, rz = fx, prx = -P.fz, prz = P.fx;
    const vl = v.length / 2, vw = v.width / 2;
    const co = ((P.front ?? 2.2) - (P.rear ?? 2.2)) / 2; // (the player's body centre sits ahead of the eye: player.js)
    const dx = P.x + P.fx * co - x, dz = P.z + P.fz * co - z;
    let min = Infinity;
    for (const [ux, uz] of [[fx, fz], [rx, rz], [P.fx, P.fz], [prx, prz]]) {
        const ra = Math.abs(fx * ux + fz * uz) * vl + Math.abs(rx * ux + rz * uz) * vw;
        const pen = ra + playerExtent(P, ux, uz) - Math.abs(dx * ux + dz * uz);
        if (pen < min) min = pen;
    }
    return min;
}

/** SAT penetration of two oriented boxes (centre, unit forward, half length, half width); > 0 = overlapping */
function boxPen(ax, az, afx, afz, al, aw, bx, bz, bfx, bfz, bl, bw, fullGap = false) {
    let m = Infinity;
    const dx = bx - ax, dz = bz - az;
    for (let k = 0; k < 4; k++) {
        const ux = k === 0 ? afx : k === 1 ? -afz : k === 2 ? bfx : -bfz, uz = k === 0 ? afz : k === 1 ? afx : k === 2 ? bfz : bfx;
        const ra = Math.abs(afx * ux + afz * uz) * al + Math.abs(-afz * ux + afx * uz) * aw;
        const rb = Math.abs(bfx * ux + bfz * uz) * bl + Math.abs(-bfz * ux + bfx * uz) * bw;
        const p = ra + rb - Math.abs(dx * ux + dz * uz); if (p < m) { m = p; if (m <= 0 && !fullGap) return m; }
    }
    return m;
}
/** Signed SAT separation of two drawn vehicle bodies: > 0 penetration, < 0 the widest separating gap. */
export function vvClearance(a, b) {
    return boxPen(a.x, a.z, -Math.sin(a.heading), -Math.cos(a.heading), a.length / 2, a.width / 2,
        b.x, b.z, -Math.sin(b.heading), -Math.cos(b.heading), b.length / 2, b.width / 2, true);
}
/** Is a's nose pointing into b's body (b ahead of a and across a's own width band)? In a T-bone exactly one car is. */
export function noseInto(a, b) {
    const fx = -Math.sin(a.heading), fz = -Math.cos(a.heading), dx = b.x - a.x, dz = b.z - a.z;
    if (dx * fx + dz * fz <= 0) return false;
    const bfx = -Math.sin(b.heading), bfz = -Math.cos(b.heading), rx = -fz, rz = fx; // a's lateral axis
    const extent = Math.abs(bfx * rx + bfz * rz) * b.length / 2 + Math.abs(-bfz * rx + bfx * rz) * b.width / 2;
    return Math.abs(dx * rx + dz * rz) - extent < a.width / 2;
}
/** A knot that has been opened keeps being opened to this real gap, so the struck car's next step is not refused again. */
export const KNOT_OPEN_GAP = 0.3, KNOT_HOLD_S = 1.5;
/** A vehicle farther than this from every active camera is not "in view" for recovery: a 4.4 m car at 700 m subtends
 *  what a 1.8 m person does at the pedestrian recovery limit of 300 m (about 6 mrad, under 10 px at 1080p / 72 degrees). */
export const RECOVERY_VIEW_FAR_M = 700;
/** Converging noses (a merge corner): one car keeps yielding at this gap until the other has pulled clear. */
export const KNOT_YIELD_GAP = 1.2, KNOT_YIELD_S = 4;
// Neighbour queries reuse the same drawn headings many times. The hash only
// picks a slot: the full angle must match. Keep positions and dimensions live
// because an earlier pair can roll a car back or respawn it in this same pass.
const SLOTS = 2048, angles = new Float64Array(SLOTS).fill(NaN);
const forwardX = new Float64Array(SLOTS), forwardZ = new Float64Array(SLOTS);
function headingSlot(h) {
    const i = (h * 1000003) & (SLOTS - 1);
    if (angles[i] !== h) {
        angles[i] = h;
        forwardX[i] = -Math.sin(h);
        forwardZ[i] = -Math.cos(h);
    }
    return i;
}
/** penetration between two vehicles as drawn (mesh heading) */
export function vvPen(a, b, ax = a.x, az = a.z, ah = a.heading) {
    // Read both components before the second lookup can replace this slot.
    const i = headingSlot(ah), fx = forwardX[i], fz = forwardZ[i];
    const j = headingSlot(b.heading);
    return boxPen(ax, az, fx, fz, a.length / 2, a.width / 2,
        b.x, b.z, forwardX[j], forwardZ[j], b.length / 2, b.width / 2);
}
/** Player guards compare negative clearances too. A small bumper gap can
 * coincide with a clear lane beside the player, so check all four axes. */
export function vpPen(v, P) {
    const co = ((P.front ?? 2.2) - (P.rear ?? 2.2)) / 2;
    return boxPen(v.x, v.z, -Math.sin(v.heading), -Math.cos(v.heading), v.length / 2, v.width / 2,
        P.x + P.fx * co, P.z + P.fz * co, P.fx, P.fz, (P.length || 4.4) / 2, (P.width || 1.8) / 2, true);
}
/** minimum distance between segments p0p1 and q0q1 */
export function segDist(p0x, p0z, p1x, p1z, q0x, q0z, q1x, q1z) {
    const d = (ax, az, bx, bz, px, pz) => { const vx = bx - ax, vz = bz - az, L2 = vx * vx + vz * vz || 1e-9; const t = Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / L2)); return Math.hypot(ax + vx * t - px, az + vz * t - pz); };
    const o = (ax, az, bx, bz, cx, cz) => (bx - ax) * (cz - az) - (bz - az) * (cx - ax);
    const d1 = o(p0x, p0z, p1x, p1z, q0x, q0z), d2 = o(p0x, p0z, p1x, p1z, q1x, q1z), d3 = o(q0x, q0z, q1x, q1z, p0x, p0z), d4 = o(q0x, q0z, q1x, q1z, p1x, p1z);
    if (((d1 > 0) !== (d2 > 0)) && ((d3 > 0) !== (d4 > 0))) return 0;
    return Math.min(d(p0x, p0z, p1x, p1z, q0x, q0z), d(p0x, p0z, p1x, p1z, q1x, q1z), d(q0x, q0z, q1x, q1z, p0x, p0z), d(q0x, q0z, q1x, q1z, p1x, p1z));
}

// ---------- fixed-size spatial hash (no per-frame allocation) ----------
export class Grid {
    constructor(cell, bits = 12, fixed = false) {
        this.fixed = fixed; this.cell = cell; this.mask = (1 << bits) - 1;
        this.head = new Int32Array(1 << bits); this.next = new Int32Array(64); this.items = null;
        this.stride = 0;
    }
    hash(ix, iz) { return ((ix * 92837111) ^ (iz * 689287499)) & this.mask; }
    build(items) {
        this.items = items;
        if (this.next.length < items.length) this.next = new Int32Array(items.length * 2);
        const c = this.cell, next = this.next;
        if (this.fixed) {
            // Static sidewalk props get an exact row-major table. Large sparse maps
            // keep the hash instead. Both use the same per-cell reverse insertion order.
            if (!this.ix || this.ix.length < items.length) {
                this.ix = new Int32Array(items.length);
                this.iz = new Int32Array(items.length);
            }
            let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
            const xs = this.ix, zs = this.iz;
            for (let i = 0; i < items.length; i++) {
                const o = items[i], x = Math.floor(o.x / c), z = Math.floor(o.z / c);
                xs[i] = x; zs[i] = z;
                if (x < x0) x0 = x; if (x > x1) x1 = x;
                if (z < z0) z0 = z; if (z > z1) z1 = z;
            }
            const stride = z1 - z0 + 1, size = (x1 - x0 + 1) * stride;
            this.stride = 0;
            if (items.length && x0 >= -2147483648 && x1 <= 2147483647 && z0 >= -2147483648 && z1 <= 2147483647 &&
                size <= Math.min(1 << 20, items.length * 64)) {
                this.stride = stride;
                this.x0 = x0; this.x1 = x1; this.z0 = z0; this.z1 = z1;
                if (this.head.length < size) this.head = new Int32Array(size);
                const head = this.head;
                head.fill(-1, 0, size);
                for (let i = 0; i < items.length; i++) {
                    const h = (xs[i] - x0) * stride + (zs[i] - z0);
                    next[i] = head[h]; head[h] = i;
                }
                return;
            }
            const head = this.head;
            head.fill(-1, 0, this.mask + 1);
            for (let i = 0; i < items.length; i++) {
                const h = this.hash(xs[i], zs[i]); next[i] = head[h]; head[h] = i;
            }
            return;
        }
        const head = this.head;
        head.fill(-1, 0, this.mask + 1);
        for (let i = 0; i < items.length; i++) {
            const o = items[i], x = Math.floor(o.x / c), z = Math.floor(o.z / c);
            const h = this.hash(x, z); next[i] = head[h]; head[h] = i;
        }
    }
    /** Call fn(item) for items in cells overlapping the square (x±r, z±r). */
    query(x, z, r, fn) {
        const it = this.items;
        if (!it.length) return;
        const c = this.cell, x0 = Math.floor((x - r) / c), x1 = Math.floor((x + r) / c), z0 = Math.floor((z - r) / c), z1 = Math.floor((z + r) / c);
        if ((x1 - x0 + 1) * (z1 - z0 + 1) > 400) { for (const o of it) fn(o); return; }
        const head = this.head, next = this.next;
        if (this.fixed) {
            const stride = this.stride;
            if (stride) {
                const xb = Math.min(x1, this.x1), za = Math.max(z0, this.z0), zb = Math.min(z1, this.z1);
                for (let ix = Math.max(x0, this.x0); ix <= xb; ix++) {
                    const row = (ix - this.x0) * stride - this.z0;
                    for (let iz = za; iz <= zb; iz++) {
                        for (let i = head[row + iz]; i !== -1; i = next[i]) fn(it[i]);
                    }
                }
                return;
            }
            const xs = this.ix, zs = this.iz;
            for (let ix = x0; ix <= x1; ix++) for (let iz = z0; iz <= z1; iz++) {
                for (let i = head[this.hash(ix, iz)]; i !== -1; i = next[i]) {
                    if (xs[i] === ix && zs[i] === iz) fn(it[i]);
                }
            }
            return;
        }
        // Actors can move between build and query, even during a callback.
        // Test their current coordinates against the original bucket each time.
        for (let ix = x0; ix <= x1; ix++) for (let iz = z0; iz <= z1; iz++) {
            for (let i = head[this.hash(ix, iz)]; i !== -1; i = next[i]) {
                const o = it[i];
                if (Math.floor(o.x / c) === ix && Math.floor(o.z / c) === iz) fn(o);
            }
        }
    }
}

/** District level of detail. A district world (about 1 km²) simulated every vehicle and walker at full rate wherever the
 * player was: at the morning peak 485 of 581 vehicles were more than 300 m away. An actor farther than this from the
 * player, the walker and the active camera steps every other frame with twice the time step, as far vehicles on the
 * large legacy maps always have. Beyond the second distance step every fourth frame at 60 Hz.
 * A single long frame must not wake up every distant actor at once. */
export const DISTRICT_LOD_VEHICLE_M = 160, DISTRICT_LOD_VEHICLE_FAR_M = 380, DISTRICT_LOD_WALKER_M = 160, DISTRICT_LOD_WALKER_FAR_M = 320;
// At 20–25 Hz one step every two frames would exceed 80 ms. Skip one
// frame in three instead. With frameDt capped at 50 ms, two steps cover
// 150 ms without falling behind or switching the whole district on.
export const lodStride = (tier, dt) => tier ? Math.max(1.5, Math.min(tier === 2 ? 4 : 2, Math.floor(0.08 / dt + 1e-6))) : 1;

// Base the schedule on sustained cadence. A short overload can otherwise
// turn a quarter-rate district into a full-rate one on the very next frame.
// 120 ms half-life at 60 Hz. Limit the influence of a suspended tab.
export function districtFrameTime(previous, dt) {
    const sample = Math.min(.05, Math.max(.001, dt));
    return previous ? previous + (sample - previous) * .09 : Math.min(sample, 1 / 60);
}

// Integrate elapsed time since the actual previous step, including changes
// in stride and actor tier. Never multiply an isolated long frame by four.
// A hitch can leave at most one extra step to amortize, with no teleport.
export function districtStep(actor, frame, id, stride, dt) {
    const elapsed = (actor._lodElapsed || 0) + dt;
    // When a camera change or cadence change moves an actor between
    // cohorts, service it before a further 50 ms tick could overflow.
    const skip = stride === 1.5 ? (frame + id) % 3 === 0 : stride > 1 && (frame + id) % stride !== 0;
    if (skip && elapsed < .11) {
        actor._lodElapsed = elapsed;
        return 0;
    }
    const step = Math.min(.08, elapsed);
    actor._lodElapsed = Math.min(.08, elapsed - step);
    return step;
}
