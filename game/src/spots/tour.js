// Short guided walks use the same clearance for planning, smoothing and movement.
import { collide, colliderIndex } from './walker.js';

// The whole guided walk, all legs together. The activities of one visit stand up to 290 m of walking apart (Old Town:
// Freddo, Caru' cu Bere, Cărturești Carusel; Pike Place: the fish stall, the Starbucks line, the Gum Wall down the
// ramp), so three stops and a bike stand need up to about 725 m.
export const TOUR_WALK_LIMIT_M = 800;

/** A planar walking route may remain on an actual raised floor, but cannot
 * silently switch to the terrain below its void. Inter-storey routing needs a
 * separate connected-surface graph; refuse it instead of drawing a false path.
 * Ordinary ground/terrain routes retain their existing height queries. */
export function walkingLevelGround(ground, x, z, feetY) {
    if (![x, z, feetY].every(Number.isFinite)) return ground;
    const base = ground.heightAt(x, z), lower = ground.groundAt(x, z, base + 1.2);
    if (Number.isFinite(lower) && Math.abs(lower - feetY) <= .55) return ground;
    const view = Object.create(ground);
    view.groundAt = (px, pz) => {
        const top = ground.groundAt(px, pz, feetY);
        return Number.isFinite(top) && Math.abs(top - feetY) <= .55 ? top : NaN;
    };
    return view;
}

/** Read-only overlay of the actual pedestrian/vehicle body dimensions. Static
 * collider objects keep their original index; rebuilding an index over shared
 * objects would make its query stamps interfere with the native walker. */
export function withMovingBodies(staticColliders, bodies, ignorePed = null) {
    const dynamic=bodies.filter(o=>o.ped!==ignorePed&&Number.isFinite(o.x)&&Number.isFinite(o.z)&&o.width>0&&o.length>0).map(o=>({x:o.x,z:o.z,angle:Math.atan2(o.fx,o.fz),hw:o.width/2,hd:o.length/2,r:Math.hypot(o.width,o.length)/2,...(Number.isFinite(o.y)?{y0:o.y,y1:o.y+1.8}:{})}));
    if(!dynamic.length)return staticColliders;
    const index=colliderIndex(dynamic);
    return {query(x,z,r,cb){if(staticColliders.query)staticColliders.query(x,z,r,cb);else for(const c of staticColliders)cb(c);index.query(x,z,r,cb);}};
}

/** `body`: the radius kept clear of the colliders (a walker's 0.34 m; wider for a route a rented bike can follow) */
export function walkHeight(ground, colliders, x, z, body = ground.walkRadius ?? 0.34) {
    if(ground.walkInside&&!ground.walkInside(x,z))return NaN;
    const base = ground.heightAt(x, z), y = ground.groundAt(x, z, base + 1.2);
    // (`body`: the radius the route keeps clear; `ground.walkRadius` sets it for a whole view of the ground: a rented bike is wider than a walker)
    if (!Number.isFinite(y) || y > base + 40 || (ground.waterY != null && y < ground.waterY + 0.03) || collide(colliders || [], x, z, body, y + 0.25)) return NaN; // (0.25: a prop is in the way from the height the walker cannot step onto, onfoot.js)
    return y;
}
export function walkSegment(ground, colliders, a, b, body = ground.walkRadius ?? 0.34) {
    const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.3));
    let y = walkHeight(ground, colliders, ...a, body);
    if (!Number.isFinite(y)) return false;
    for (let i = 1; i <= n; i++) {
        const h = walkHeight(ground, colliders, a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n, body);
        if (!Number.isFinite(h) || Math.abs(h - y) > 0.55) return false;
        y = h;
    }
    return true;
}
export function pathLength(path) { return path.slice(1).reduce((n, p, i) => n + Math.hypot(p[0] - path[i][0], p[1] - path[i][1]), 0); }

/** A* with a strict interaction radius. Never substitutes a distant point or an untested straight line.
 * The 1.5 m grid is tried first; a narrow public walkway (a 2 m lock-gate deck between railings leaves a 1.3 m band
 * for a 0.34 m walker) can fall between its cell centres, so a failed search is repeated once on a 0.75 m grid.
 * `body`: the clearance kept along the route (default the ground view's `walkRadius`, else a walker's); the start itself
 * is tested with the ground view's own. */
export function findWalkPath(ground, colliders, ax, az, bx, bz, opts = {}) {
    const job = walkPathJob(ground, colliders, ax, az, bx, bz, opts);
    job.run(Infinity); return job.path;
}
/** The same search in slices, for a caller that must not hold a frame: `run(ms)` works for about that long and returns
 *  true once the search is over; `path` is then the route or null. For a walk across a whole scene: `cells` (the grids
 *  to try, coarsest first), `greed` (> 1 leans the search toward the goal: far fewer cells, a route that may be a
 *  little longer than the shortest) and `effort` (a multiple of the search budget). `endY` / `endTolerance`: the route
 *  has to end on that floor (a wide reach also covers the street above a sunken lane). */
export function walkPathJob(ground, colliders, ax, az, bx, bz, { radius = 1.5, maxLength = 180, cell = null, cells = null, greed = 1, effort = 1, endY = null, endTolerance = 0.75, body = ground.walkRadius ?? 0.34 } = {}) {
    const job = { done: true, path: null, run: () => true };
    if (Math.hypot(bx - ax, bz - az) > maxLength + radius || !Number.isFinite(walkHeight(ground, colliders, ax, az))) return job; // (the start as a walker: a wide body may set off from a tight place, like a bike from its stand)
    if (walkSegment(ground, colliders, [ax, az], [bx, bz], body)) { if (Math.hypot(bx - ax, bz - az) <= maxLength) job.path = [[ax, az], [bx, bz]]; return job; }
    const floor = Number.isFinite(endY) ? (y) => Math.abs(y - endY) <= endTolerance : null;
    cells = cells || (cell ? [cell] : [1.5, 0.75]); let k = 0, search = gridWalkSteps(ground, colliders, ax, az, bx, bz, radius, maxLength, cells[0], greed, effort, floor, body);
    job.done = false;
    job.run = (ms = Infinity) => {
        const until = ms === Infinity ? Infinity : performance.now() + ms;
        while (!job.done) {
            const r = search.next();
            if (r.done) { if (r.value || ++k >= cells.length) { job.path = r.value || null; job.done = true; } else search = gridWalkSteps(ground, colliders, ax, az, bx, bz, radius, maxLength, cells[k], greed, effort, floor, body); }
            else if (performance.now() >= until) break;
        }
        return job.done;
    };
    return job;
}
function* gridWalkSteps(ground, colliders, ax, az, bx, bz, radius, maxLength, C, greed = 1, effort = 1, floor = null, body = ground.walkRadius ?? 0.34) {
    const start = [ax, az], goal = [bx, bz], margin = Math.min(90, maxLength / 2);
    const x0 = Math.min(ax, bx) - margin, z0 = Math.min(az, bz) - margin;
    const nx = Math.ceil((Math.abs(ax - bx) + margin * 2) / C), nz = Math.ceil((Math.abs(az - bz) + margin * 2) / C);
    if (nx * nz > 260000 * (1.5 / C) ** 2 * effort) return null;
    const point = (k) => [x0 + (Math.floor(k / nz) + 0.5) * C, z0 + (k % nz + 0.5) * C];
    const heights = new Map(), at = (k) => { if (!heights.has(k)) heights.set(k, walkHeight(ground, colliders, ...point(k), body)); return heights.get(k); };
    const prev = new Map(), costs = new Map(), done = new Set(), heap = [];
    const push = (e) => { heap.push(e); let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => { const first = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = i * 2 + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return first; };
    const si = Math.floor((ax - x0) / C), sj = Math.floor((az - z0) / C);
    // A valid exact start can lie beside a blocked grid centre: seed only reachable neighbours.
    for (let i = si - 1; i <= si + 1; i++) for (let j = sj - 1; j <= sj + 1; j++) {
        if (i < 0 || j < 0 || i >= nx || j >= nz) continue;
        const k = i * nz + j, p = point(k), d = Math.hypot(p[0] - ax, p[1] - az);
        if (Number.isFinite(at(k)) && walkSegment(ground, colliders, start, p)) { costs.set(k, d); push([d + greed * Math.hypot(p[0] - bx, p[1] - bz), k]); }
    }
    let end = null, count = 0;
    const budget = Math.round(50000 * (1.5 / C) ** 2 * effort);
    while (heap.length && count++ < budget) {
        if (!(count & 15)) yield;
        const [, k] = pop(); if (done.has(k)) continue; done.add(k);
        const p = point(k), cost = costs.get(k), dist = Math.hypot(p[0] - bx, p[1] - bz);
        if (dist <= radius && (!floor || floor(at(k)))) { end = k; break; }
        const i = Math.floor(k / nz), j = k % nz;
        for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
            const ii = i + di, jj = j + dj; if (ii < 0 || jj < 0 || ii >= nx || jj >= nz) continue;
            const kk = ii * nz + jj, q = point(kk), next = cost + Math.hypot(di, dj) * C;
            if (next > maxLength || next >= (costs.get(kk) ?? Infinity) || !Number.isFinite(at(kk)) || !walkSegment(ground, colliders, p, q, body)) continue;
            costs.set(kk, next); prev.set(kk, k); push([next + greed * Math.hypot(q[0] - bx, q[1] - bz), kk]);
        }
    }
    if (end == null) return null;
    const points = []; for (let k = end; k != null; k = prev.get(k)) points.push(point(k)); points.reverse(); points.unshift(start);
    // Append the exact target only if its final segment is walkable (plaques/activities can have colliders at their centre).
    if (walkSegment(ground, colliders, points.at(-1), goal, body) && pathLength(points) + Math.hypot(points.at(-1)[0] - bx, points.at(-1)[1] - bz) <= maxLength) points.push(goal);
    const out = [start]; let a = 0;
    while (a < points.length - 1) { let b = points.length - 1; while (b > a + 1 && !walkSegment(ground, colliders, points[a], points[b], body)) b--; out.push(points[b]); a = b; }
    return pathLength(out) <= maxLength ? out : null;
}
