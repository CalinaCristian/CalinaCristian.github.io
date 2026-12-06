// The other people on a rink (pure: positions, speeds and the stroke; skate-rink.js draws them with the crowd's
// 'skate' pose). Everyone circles anticlockwise seen from above on a lane of their own: beginners along the rail,
// faster skaters further in. A skater is a point (s, o) on its lane: s metres along it, o metres off it toward the
// centre, so nobody can leave the ice or stall against the boards. Speed comes from the stroke only (a push adds
// speed, a glide loses it slowly, a snow-plough brakes), and nobody is closer to anybody (or to a visitor standing on
// the ice) than their radii: a slower skater ahead is passed on the side that has room, or followed at their speed.
//
//   createRinkSkaters(ring, { seed, cast, railOff }) → { bodies, units, lanes, step(dt, visitor?), t }
//   body: { x, z, yaw (forward = (sin, cos)), speed, r, kid, unit, skate: { phase, k, style, roll } }
//   visitor: { x, z, vx, vz, r } (the player on the ice) or null
import { inPoly, distSeg, clamp } from './kit.js';

export const RINK = { r: 0.5, kidR: 0.4, pair: 0.4, railOff: 0.72, gap: 0.35, pass: 0.55, plough: 3.5, glide: 0.05, lateral: 3.2, railReach: 0.3 };
/** arms / legs of the crowd's 'skate' pose (crowd.js SKATE_STYLE) */
export const STYLE = { swing: 0, behind: 1, rail: 2, handLeft: 3, handRight: 4, stumble: 5, plough: 6 };

// role: lane (0 = the rail, else the share of the way from the centre to the boards), pace m/s, stride 0-1, push m/s²
export const RINK_CAST = [
    { role: 'beginner', lane: 0, pace: 1.0, stride: .3, push: .7, persona: 'local_young', at: .08 },
    { role: 'beginner', lane: 0, pace: 1.25, stride: .34, push: .7, persona: 'local_parent', at: .55 },
    { role: 'rester', lane: .9, pace: 2.2, stride: .6, push: 1.0, persona: 'local_elder', at: .3, rest: [35, 60] },
    { role: 'child', lane: .9, pace: 2.1, stride: .7, push: 1.1, persona: 'kid', at: .7, kid: true, rest: [70, 120] },
    { role: 'couple', lane: .82, pace: 2.6, stride: .7, push: 1.2, persona: ['local_young', 'local_young'], at: .15 },
    { role: 'regular', lane: .8, pace: 3.3, stride: .85, push: 1.5, persona: 'local_parent', at: .62, rest: [80, 140] },
    { role: 'regular', lane: .7, pace: 3.7, stride: .9, push: 1.6, persona: 'local_young', at: .4, rest: [100, 170] },
    { role: 'child', lane: .72, pace: 2.6, stride: .75, push: 1.2, persona: 'kid', at: .9, kid: true },
    { role: 'regular', lane: .6, pace: 4.2, stride: .95, push: 1.7, persona: 'local_young', at: .05 },
    { role: 'fast', lane: .5, pace: 5.6, stride: 1, push: 2.1, persona: 'local_young', at: .5, behind: true },
];

const TAU = Math.PI * 2;
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const centreOf = (ring) => [ring.reduce((a, p) => a + p[0], 0) / ring.length, ring.reduce((a, p) => a + p[1], 0) / ring.length];
/** a closed loop resampled every `step` m and rounded with a moving average `win` m wide (twice), anticlockwise from above */
function smoothLoop(pts, step, win) {
    const closed = [...pts, pts[0]], cum = [0]; for (let i = 1; i < closed.length; i++) cum.push(cum[i - 1] + Math.hypot(closed[i][0] - closed[i - 1][0], closed[i][1] - closed[i - 1][1]));
    const L = cum[cum.length - 1], n = Math.max(12, Math.round(L / step)); let out = [];
    for (let k = 0, i = 1; k < n; k++) { const s = k / n * L; while (cum[i] < s) i++; const t = (s - cum[i - 1]) / (cum[i] - cum[i - 1] || 1); out.push([closed[i - 1][0] + (closed[i][0] - closed[i - 1][0]) * t, closed[i - 1][1] + (closed[i][1] - closed[i - 1][1]) * t]); }
    const h = Math.max(0, Math.round(win / 2 / (L / n)));
    for (let pass = 0; pass < 2 && h > 0; pass++) out = out.map((_, k) => { let x = 0, z = 0; for (let q = -h; q <= h; q++) { const p = out[((k + q) % n + n) % n]; x += p[0]; z += p[1]; } return [x / (2 * h + 1), z / (2 * h + 1)]; });
    let area = 0; for (let i = 0; i < n; i++) { const a = out[i], b = out[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
    if (area > 0) out.reverse(); // (positive area in x/z = clockwise from above)
    return out;
}
/** the outline moved `d` m toward the inside */
function insetLoop(ring, d) {
    const n = ring.length, [cx, cz] = centreOf(ring);
    return ring.map((p, i) => { const a = ring[(i + n - 1) % n], b = ring[(i + 1) % n]; let nx = -(b[1] - a[1]), nz = b[0] - a[0]; const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l; if (nx * (cx - p[0]) + nz * (cz - p[1]) < 0) { nx = -nx; nz = -nz; } return [p[0] + nx * d, p[1] + nz * d]; });
}
function makeLane(loop, centre) {
    const pts = [...loop, loop[0]], cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const L = cum[cum.length - 1], n = loop.length;
    // (the direction turns smoothly along a segment, from one vertex to the next: a skater off the lane does not jump at a vertex)
    const dir = pts.map((_, i) => { const a = loop[((i - 1) % n + n) % n], b = loop[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; });
    const lane = {
        pts, L,
        /** point, tangent and the normal toward the centre at s */
        at(s) { s = ((s % L) + L) % L; let lo = 1, hi = pts.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] < s) lo = m + 1; else hi = m; }
            const a = pts[lo - 1], b = pts[lo], l = cum[lo] - cum[lo - 1] || 1, t = (s - cum[lo - 1]) / l, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t;
            let tx = dir[lo - 1][0] + (dir[lo][0] - dir[lo - 1][0]) * t, tz = dir[lo - 1][1] + (dir[lo][1] - dir[lo - 1][1]) * t; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
            let nx = -tz, nz = tx; if (nx * (centre[0] - x) + nz * (centre[1] - z) < 0) { nx = -nx; nz = -nz; } return { x, z, tx, tz, nx, nz }; },
        /** (s, o) of a point */
        project(x, z) { let best = 1e9, bs = 0, bo = 0; for (let i = 1; i < pts.length; i++) { const r = distSeg(x, z, pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]); if (r.d < best) { best = r.d; bs = cum[i - 1] + (cum[i] - cum[i - 1]) * r.t; } }
            // (the lane's direction turns smoothly, so the foot of the perpendicular is found by stepping: the point comes out exactly where it was)
            for (let k = 0; k < 12; k++) { const q = lane.at(bs), al = (x - q.x) * q.tx + (z - q.z) * q.tz; bo = (x - q.x) * q.nx + (z - q.z) * q.nz; if (Math.abs(al) < 1e-4) break; bs += al * .6; }
            return { s: ((bs % L) + L) % L, o: bo }; },
        /** how sharply the lane turns at s (1/m), over the next `look` m */
        bend(s, look = 3) { const a = lane.at(s), b = lane.at(s + look); return Math.abs(Math.atan2(a.tx * b.tz - a.tz * b.tx, a.tx * b.tx + a.tz * b.tz)) / look; },
    };
    return lane;
}

export function createRinkSkaters(ring, { seed = 1883, cast = RINK_CAST, railOff = RINK.railOff } = {}) {
    const R = rng(seed), centre = centreOf(ring), closed = [...ring, ring[0]];
    const boards = (x, z) => { let d = 1e9; for (let i = 1; i < closed.length; i++) d = Math.min(d, distSeg(x, z, closed[i - 1][0], closed[i - 1][1], closed[i][0], closed[i][1]).d); return inPoly(x, z, ring) ? d : -d; };
    const rail = makeLane(smoothLoop(insetLoop(ring, railOff), .6, 1.2), centre), lanes = new Map([[0, rail]]);
    const laneOf = (k) => { if (!lanes.has(k)) lanes.set(k, makeLane(smoothLoop(ring.map(([x, z]) => [centre[0] + (x - centre[0]) * k, centre[1] + (z - centre[1]) * k]), .8, 4 + (1 - k) * 22), centre)); return lanes.get(k); };
    const units = [], bodies = [];
    for (const c of cast) {
        const lane = laneOf(c.lane), pair = c.role === 'couple', r = pair ? RINK.r + RINK.pair : c.kid ? RINK.kidR : RINK.r;
        const u = { role: c.role, home: lane, lane, s: c.at * lane.L, o: 0, vo: 0, v: c.role === 'rester' ? 0 : c.pace * .8, pace: c.pace, stride: c.stride, push: c.push, r, kid: !!c.kid, behind: !!c.behind, pair,
            phase: R() * TAU, k: .1, stroking: false, state: c.role === 'rester' ? 'rest' : 'skate', restT: c.role === 'rester' ? 6 + R() * 8 : 0, restAt: c.rest ? c.rest[0] + R() * (c.rest[1] - c.rest[0]) : Infinity, rest: c.rest || null,
            stumble: 0, stumbleAt: c.role === 'beginner' ? 14 + R() * 20 : c.kid ? 40 + R() * 50 : Infinity, wob: R() * TAU, slow: 0, plough: 0, x: 0, z: 0, hx: 0, hz: 1, yaw: 0, roll: 0, vx: 0, vz: 0, bodies: [] };
        if (u.state === 'rest') { u.lane = rail; const q = lane.at(u.s), pr = rail.project(q.x, q.z); u.s = pr.s; u.o = 0; }
        for (let m = 0; m < (pair ? 2 : 1); m++) { const b = { x: 0, z: 0, yaw: 0, speed: 0, r: pair || !c.kid ? RINK.r : RINK.kidR, kid: !!c.kid, unit: u, persona: pair ? c.persona[m] : c.persona, skate: { phase: 0, k: 0, style: 0, roll: 0 } }; u.bodies.push(b); bodies.push(b); }
        units.push(u);
    }
    const place = (u) => { const q = u.lane.at(u.s); u.x = q.x + q.nx * u.o; u.z = q.z + q.nz * u.o; return q; };
    const pose = (u, q, dt) => {
        // heading: where the skater is actually going (along the lane plus the drift across it), eased
        let hx = q.tx * Math.max(u.v, .4) + q.nx * u.vo, hz = q.tz * Math.max(u.v, .4) + q.nz * u.vo; const l = Math.hypot(hx, hz) || 1; hx /= l; hz /= l;
        const yaw = Math.atan2(hx, hz), d = Math.atan2(Math.sin(yaw - u.yaw), Math.cos(yaw - u.yaw)), turn = dt > 0 ? clamp(d, -2.4 * dt, 2.4 * dt) : d;
        u.yaw += turn; u.hx = Math.sin(u.yaw); u.hz = Math.cos(u.yaw);
        if (dt > 0) u.roll += (clamp(turn / dt * u.v / 9.8, -.32, .32) - u.roll) * Math.min(1, dt * 4);
        u.vx = q.tx * u.v + q.nx * u.vo; u.vz = q.tz * u.v + q.nz * u.vo;
        const onRail = u.lane === rail && Math.abs(u.o) < RINK.railReach && u.stumble <= 0;
        const style = u.stumble > 0 ? STYLE.stumble : u.plough > .5 ? STYLE.plough : onRail ? STYLE.rail : u.behind && u.k > .5 && Math.abs(u.roll) < .1 ? STYLE.behind : STYLE.swing;
        u.bodies.forEach((b, m) => {
            const side = u.pair ? (m ? -1 : 1) : 0; // (+1: on the right of the pair: right = (−cos yaw, sin yaw))
            b.x = u.x - Math.cos(u.yaw) * RINK.pair * side; b.z = u.z + Math.sin(u.yaw) * RINK.pair * side; b.yaw = u.yaw; b.speed = Math.hypot(u.vx, u.vz);
            b.skate.phase = u.phase; b.skate.k = u.k; b.skate.roll = u.roll; b.skate.style = u.pair && style === STYLE.swing ? (side > 0 ? STYLE.handLeft : STYLE.handRight) : style;
        });
    };
    for (const u of units) { const q = place(u); u.yaw = Math.atan2(q.tx, q.tz); pose(u, q, 0); }
    const api = {
        units, bodies, lanes, rail, centre, t: 0, boards,
        step(dt, visitor = null) {
            if (!(dt > 0)) return; api.t += dt;
            const others = visitor ? [...units, { visitor: true, x: visitor.x, z: visitor.z, vx: visitor.vx || 0, vz: visitor.vz || 0, r: visitor.r ?? RINK.r }] : units;
            for (const u of units) {
                const q = u.lane.at(u.s); u.wob += dt * .23;
                // ---- the others: who is in the way ahead, who is alongside
                let cap = Infinity, dodge = null, near = Infinity, oLo = -Infinity, oHi = u.lane === rail ? 3.5 : 4.5;
                const bd = boards(u.x, u.z); oLo = Math.max(oLo, u.o - (bd - u.r - .3));
                for (const j of others) {
                    if (j === u) continue;
                    const dx = j.x - u.x, dz = j.z - u.z, along = dx * q.tx + dz * q.tz, lat = dx * q.nx + dz * q.nz, rs = u.r + j.r, vj = j.vx * q.tx + j.vz * q.tz, closing = u.v - vj;
                    if (Math.abs(along) < rs + .5) { if (lat > 0) oHi = Math.min(oHi, u.o + lat - rs - .2); else oLo = Math.max(oLo, u.o + lat + rs + .2); }
                    const look = rs + 1 + Math.max(0, closing) * 1.7;
                    if (along > 0 && along < look && closing > -.2 && Math.abs(lat) < rs + .15) cap = Math.min(cap, Math.max(0, vj) + Math.max(0, along - rs - RINK.gap) * 1.1);
                    // (the way round is held until they are behind: no drifting back into them halfway past)
                    if (along > -(rs + .6) && along < look + 1.5 && closing > -.2 && Math.abs(lat) < rs + RINK.pass + .25 && along < near) { near = along; dodge = { lat, rs, j }; }
                }
                // ---- across the lane: home (with a slow wander), or round whoever is in the way on the side that has room
                let oT = u.lane === rail ? 0 : Math.sin(u.wob) * .5;
                if (dodge) {
                    const inn = u.o + dodge.lat + dodge.rs + RINK.pass, out = u.o + dodge.lat - dodge.rs - RINK.pass, lo = Math.max(oLo, -4.5), okIn = inn <= oHi + .01, okOut = out >= lo - .01 && u.lane !== rail;
                    if (okIn && (!okOut || Math.abs(inn - u.o) <= Math.abs(out - u.o) + .6)) oT = inn; else if (okOut) oT = out; else oT = u.o; // (no room: follow)
                }
                if (oLo <= oHi) oT = clamp(oT, oLo, oHi); else oT = u.o;
                const latMax = Math.min(1.7, .45 + .4 * u.v), voT = clamp((oT - u.o) * 1.8, -latMax, latMax);
                u.vo += clamp(voT - u.vo, -RINK.lateral * dt, RINK.lateral * dt);
                // ---- along the lane: the pace, less into a tight bend, never faster than what is ahead allows
                let vT = u.pace * (1 + .06 * Math.sin(u.wob * 1.7 + u.pace));
                const bend = u.lane.bend(u.s + u.v * .5); if (bend > 1e-3) vT = Math.min(vT, Math.sqrt(3.2 / bend));
                if (u.state === 'toRail') vT = Math.min(vT, 1.6);
                if (u.state === 'stopping' || u.state === 'rest') vT = 0;
                if (u.stumble > 0) vT = Math.min(vT, u.v);
                const limited = cap < vT; vT = Math.min(vT, cap);
                if (u.v < vT - .22) u.stroking = true; else if (u.v > vT + .1) u.stroking = false;
                if (u.stumble > 0 || u.state === 'rest') u.stroking = false;
                const kT = u.stroking ? u.stride : u.state === 'rest' ? 0 : u.role === 'fast' ? .5 : .2;   // (between strokes: a glide on both feet, the fast one tucked)
                u.k += (kT - u.k) * Math.min(1, dt * 3);
                const cadence = TAU * (.42 + .05 * u.v) * (u.kid ? 1.25 : 1);
                if (u.stroking) u.phase += cadence * dt;
                else { const rem = Math.PI - (((u.phase % Math.PI) + Math.PI) % Math.PI); if (rem > .02 && rem < Math.PI - .02) u.phase += Math.min(rem, cadence * dt); } // (the push in hand is finished, then the feet come together)
                // a stroke gives half as much again as the glide loses at this skater's pace (several strokes, then a glide), more from a slow start
                const drag = RINK.glide * u.v + .04, thrust = 2 * (RINK.glide * u.pace + .04) * (1 + u.push * 2.2 * clamp((vT - u.v) / Math.max(vT, .1) - .08, 0, 1));
                if (u.stroking) u.v += thrust * u.k / Math.max(u.stride, .1) * (.3 + .7 * Math.abs(Math.sin(u.phase))) * dt;
                u.v -= drag * dt;
                const over = u.v - vT; let plough = 0;
                if (over > .05 && (limited || vT === 0 || u.state === 'toRail')) { const dec = Math.min(RINK.plough, over * 2.4 + .3); u.v -= Math.min(over, dec * dt); plough = dec > 1 && u.v > .4 ? 1 : 0; }
                u.plough += (plough - u.plough) * Math.min(1, dt * 6);
                if (u.v < 0) u.v = 0;
                // ---- resting at the boards now and then; a beginner's stumble
                if (u.state === 'skate' && api.t > u.restAt) { u.state = 'toRail'; const pr = rail.project(u.x, u.z); u.lane = rail; u.s = pr.s; u.o = pr.o; }
                else if (u.state === 'toRail' && Math.abs(u.o) < .25) u.state = 'stopping';
                else if (u.state === 'stopping' && u.v < .05) { u.state = 'rest'; u.v = 0; u.restT = 9 + R() * 12; }
                else if (u.state === 'rest') { u.restT -= dt; if (u.restT <= 0) { u.state = 'skate'; const pr = u.home.project(u.x, u.z); u.lane = u.home; u.s = pr.s; u.o = pr.o; u.restAt = u.rest ? api.t + u.rest[0] + R() * (u.rest[1] - u.rest[0]) : Infinity; } }
                if (u.stumble > 0) { u.stumble -= dt; u.v -= Math.min(u.v, 1.2 * dt); }
                else if (api.t > u.stumbleAt && u.state === 'skate' && u.v > .5) { u.stumble = .9; u.stumbleAt = api.t + (u.kid ? 50 : 22) + R() * 40; }
                u.slow = u.state === 'skate' && u.v < .25 ? u.slow + dt : 0;
            }
            // ---- move, then keep everybody their radii apart (a last resort: the steering above keeps the gaps)
            // (v is the skater's own speed: off the lane toward the boards a bend is longer, toward the centre shorter)
            for (const u of units) { u.s += u.v / clamp(1 - u.o * u.lane.bend(u.s, 1.5), .5, 2) * dt; u.o += u.vo * dt; }
            for (let pass = 0; pass < 3; pass++) for (const u of units) {
                place(u);
                for (const j of others) {
                    if (j === u) continue; if (!j.visitor) place(j);
                    const dx = u.x - j.x, dz = u.z - j.z, d = Math.hypot(dx, dz), rs = u.r + j.r; if (d >= rs) continue;
                    if (j.visitor && Math.hypot(j.vx, j.vz) > 1.5) continue; // (a visitor skating into somebody is the visitor's fall: skating.js)
                    const q = u.lane.at(u.s), ux = d > 1e-4 ? dx / d : q.nx, uz = d > 1e-4 ? dz / d : q.nz, w = j.visitor ? 1 : .5, push = Math.min(rs - d, 2.5 * dt + (rs - d) * .5) * w;
                    u.s += (ux * q.tx + uz * q.tz) * push; u.o += (ux * q.nx + uz * q.nz) * push;
                    if (!j.visitor) { const qj = j.lane.at(j.s); j.s -= (ux * qj.tx + uz * qj.tz) * push; j.o -= (ux * qj.nx + uz * qj.nz) * push; }
                    u.v = Math.min(u.v, Math.max(0, (j.visitor ? 0 : j.v)) + .3);
                }
                const bd = boards(u.x, u.z), need = u.r + .12 - bd; if (need > 0) { u.o += need; u.vo = Math.max(u.vo, 0); }
            }
            for (const u of units) { u.s = ((u.s % u.lane.L) + u.lane.L) % u.lane.L; const q = place(u); pose(u, q, dt); }
        },
        /** the smallest clearance between two units (or a unit and the visitor), m: negative = overlapping */
        clearance(visitor = null) { let m = Infinity, pair = null; for (let i = 0; i < units.length; i++) { for (let k = i + 1; k < units.length; k++) { const c = Math.hypot(units[i].x - units[k].x, units[i].z - units[k].z) - units[i].r - units[k].r; if (c < m) { m = c; pair = [i, k]; } }
            if (visitor) { const c = Math.hypot(units[i].x - visitor.x, units[i].z - visitor.z) - units[i].r - (visitor.r ?? RINK.r); if (c < m) { m = c; pair = [i, 'visitor']; } } } return { m, pair }; },
    };
    return api;
}
