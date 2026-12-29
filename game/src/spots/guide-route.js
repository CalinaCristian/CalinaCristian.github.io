// The guiding path's route (no three.js, no DOM): a walking route from the player to the one marked destination of a
// visit, planned in slices with the walkability the player has (tour.js: walls, props, water, steps, the visit's edge),
// and the player's progress along it. guide-path.js draws it; guide-route.test.mjs covers it.
import { walkPathJob, walkHeight, walkSegment } from './tour.js';
import { parkGuideGround } from './park-guide.js';

/** how far a route may be: the longest walk inside one visit */
export const GUIDE_MAX_M = 600;
/** off the line by more than this, the route is planned again from where the player stands */
export const STRAY_M = 4;

/** A route as flat arrays with the distance walked at each corner, and the player's place on it. Reused between
 *  routes: `set` only allocates when a route has more corners than any before it. */
export class RouteTrack {
    constructor() { this.n = 0; this.x = new Float64Array(32); this.z = new Float64Array(32); this.at = new Float64Array(32); this.length = 0; this.s = 0; this.off = 0; this.seg = 0; }
    set(path) {
        const n = path ? path.length : 0;
        if (n > this.x.length) { const size = Math.max(n, this.x.length * 2); this.x = new Float64Array(size); this.z = new Float64Array(size); this.at = new Float64Array(size); }
        let walked = 0;
        for (let i = 0; i < n; i++) { this.x[i] = path[i][0]; this.z[i] = path[i][1]; if (i) walked += Math.hypot(this.x[i] - this.x[i - 1], this.z[i] - this.z[i - 1]); this.at[i] = walked; }
        this.n = n; this.length = walked; this.s = 0; this.off = 0; this.seg = 0;
    }
    get remaining() { return Math.max(0, this.length - this.s); }
    /** The player's place: the nearest point of the line no further than `window` metres of walking past the last
     *  place (a route that doubles back past the player does not jump ahead). Sets `s` (metres walked), `off` (metres
     *  beside the line) and `seg`. */
    advance(x, z, window = 25) {
        if (this.n < 2) { this.off = Infinity; return this; }
        let best = Infinity, bestS = this.s, bestSeg = this.seg;
        for (let i = Math.max(0, this.seg - 1); i < this.n - 1; i++) {
            if (this.at[i] > this.s + window) break;
            const ax = this.x[i], az = this.z[i], dx = this.x[i + 1] - ax, dz = this.z[i + 1] - az, L2 = dx * dx + dz * dz;
            let t = L2 > 1e-9 ? ((x - ax) * dx + (z - az) * dz) / L2 : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
            const d = Math.hypot(x - ax - dx * t, z - az - dz * t);
            if (d < best - 1e-6) { best = d; bestS = this.at[i] + Math.sqrt(L2) * t; bestSeg = i; }
        }
        this.off = best; this.s = bestS; this.seg = bestSeg; return this;
    }
    /** the point `s` metres along the line, written into out[0], out[1] */
    pointAt(s, out) {
        if (!this.n) { out[0] = out[1] = 0; return out; }
        let i = 0; while (i < this.n - 2 && this.at[i + 1] < s) i++;
        const L = this.at[i + 1] - this.at[i], t = this.n < 2 || L <= 0 ? 0 : Math.max(0, Math.min(1, (s - this.at[i]) / L)), j = Math.min(this.n - 1, i + 1);
        out[0] = this.x[i] + (this.x[j] - this.x[i]) * t; out[1] = this.z[i] + (this.z[j] - this.z[i]) * t; return out;
    }
}

/** A place the body can stand on at or right beside (x, z): the player's own collision radius is a little smaller than
 *  the planner's clearance, so somebody leaning on a wall still gets a route. Null: nothing walkable within reach. */
export function standingPlace(ground, colliders, x, z) {
    if (Number.isFinite(walkHeight(ground, colliders, x, z))) return [x, z];
    for (const r of [0.15, 0.3, 0.5, 0.8, 1.2]) for (let k = 0; k < 8; k++) {
        const px = x + Math.cos(k * Math.PI / 4) * r, pz = z + Math.sin(k * Math.PI / 4) * r;
        if (Number.isFinite(walkHeight(ground, colliders, px, pz))) return [px, pz];
    }
    return null;
}

/** whether anything inside the destination's reach can be stood on at all (a quick "no" instead of a long search) */
export function reachHasGround(ground, colliders, x, z, radius) {
    for (let r = 0; r <= radius + 1e-6; r += 0.3) {
        const n = r ? Math.max(6, Math.ceil(r * 2 * Math.PI / 0.3)) : 1;
        for (let k = 0; k < n; k++) if (Number.isFinite(walkHeight(ground, colliders, x + Math.cos(k / n * 2 * Math.PI) * r, z + Math.sin(k / n * 2 * Math.PI) * r))) return true;
    }
    return false;
}

/**
 * Plan a route in slices. `goal` { x, z, radius, floorY? }; `from` { x, z }. Returns { done, path, reason, run(ms) }:
 * `path` is a list of [x, z] from the player's place to within the goal's reach, or null with a `reason`
 * ('far' | 'level' | 'start' | 'closed' | 'none').
 */
export function planGuideRoute(ground, colliders, from, goal, { maxLength = GUIDE_MAX_M, ctx } = {}) {
    const plan = { done: true, path: null, reason: 'none', run: () => true }, radius = goal.radius ?? 1.5;
    if (Math.hypot(goal.x - from.x, goal.z - from.z) > maxLength + radius) { plan.reason = 'far'; return plan; }
    if (Number.isFinite(goal.floorY)) {
        const endY = ground.groundAt(goal.x, goal.z, ground.heightAt(goal.x, goal.z) + 1.2);
        if (!Number.isFinite(endY) || Math.abs(endY - goal.floorY) > 0.55) { plan.reason = 'level'; return plan; }
    }
    const start = standingPlace(ground, colliders, from.x, from.z);
    if (!start) { plan.reason = 'start'; return plan; }
    if (!reachHasGround(ground, colliders, goal.x, goal.z, radius)) { plan.reason = 'closed'; return plan; }
    // (the end stands on the place's own floor: a wide reach also covers the street above a sunken lane)
    const preferred = parkGuideGround(ground, ctx, ...start, goal.x, goal.z);
    const options = { radius, maxLength, endY: goal.floorY, endTolerance: sameFloorTolerance(radius) };
    const search = (g, opts) => walkPathJob(g, colliders, ...start, goal.x, goal.z, opts);
    // One bounded alley search. Blocked paths and disconnected steps must
    // still offer the ordinary safe walking route if one exists.
    let job = preferred ? search(preferred, { ...options, cell: 1.25, greed: 1.2 }) : search(ground, options);
    let tryingAlleys = !!preferred;
    const finish = () => {
        if (tryingAlleys && !job.path) {
            tryingAlleys = false;
            job = search(ground, options);
            if (!job.done) return;
        }
        plan.done = true; plan.path = job.path;
        if (plan.path && (start[0] !== from.x || start[1] !== from.z)) plan.path.unshift([from.x, from.z]);
        if (plan.path) plan.reason = '';
    };
    plan.done = false;
    plan.run = (ms = Infinity) => {
        while (!plan.done && job.run(ms)) {
            finish();
            if (ms !== Infinity) break; // a fallback starts on its own slice
        }
        return plan.done;
    };
    if (job.done) finish();
    return plan;
}

/** how far above or below the place its reach still counts as the same floor, `d` metres from it (a sloping lane, a
 *  plinth under a plaque: not another storey) */
export const sameFloorTolerance = (d) => 1.6 + 0.15 * d;

/** the stretch of the line just ahead of the player is still open (a door that closed, a barrier that came up) */
export function routeOpenAhead(ground, colliders, track, ahead = 12) {
    const a = [0, 0], b = [0, 0]; track.pointAt(track.s, a);
    for (let i = track.seg + 1; i < track.n; i++) {
        const far = track.at[i] > track.s + ahead; if (far) track.pointAt(track.s + ahead, b); else { b[0] = track.x[i]; b[1] = track.z[i]; }
        if (Math.hypot(b[0] - a[0], b[1] - a[1]) > 0.05 && !walkSegment(ground, colliders, a, b)) return false;
        if (far) break; a[0] = b[0]; a[1] = b[1];
    }
    return true;
}

/** what the UI says when there is no route */
export function noRouteText(reason) {
    return reason === 'far' ? 'Too far to walk from here' : reason === 'level' ? 'No walking route on this level: use the stairs' : reason === 'closed' ? 'Nothing to stand on there' : reason === 'start' ? 'No walking route from where you stand' : 'No walking route from here';
}
