// Skating on a rink outline (pure: positions and velocities only; skate-rink.js draws it). Ice has momentum: a push adds
// speed along the skates in strokes (right, left, right: the speed builds in surges), the edges only slowly turn the
// glide to where the skates point, and nothing but the snow-plough stops it. Laps are counted anticlockwise seen from above (the way the other skaters circle); touching the
// boards at speed, or another skater, is a fall, and the lap in progress starts again.
import { inPoly, distPolyline } from './kit.js';

export const SKATE = { push: 2.4, top: 7.2, glide: 0.1, grip: 1.9, plough: 1.7, turn: 1.55, boardFall: 3.4, boardHit: 1.6, body: 0.45, down: 2.2, laps: 3, cadence: 0.42, spray: 2.2 };
const TAU = Math.PI * 2;

/**
 * @param ring the rink outline [[x, z]]  @param start { x, z, yaw } (forward = (sin yaw, cos yaw))
 * step(dt, { push: -1..1, turn: -1..1 }, others: [{ x, z }]) → events: 'fall-boards' | 'fall-skater' | 'lap' | 'done' | 'up' |
 *   'stroke' (a push begins: the blade bites) | 'spray' (a hard stop or a skidding turn throws ice)
 *
 * `body` is what a first-person body needs to pose its legs and arms on the skates (read-only, refreshed by step):
 *   { phase   the stroke, rad: the right leg pushes out and back while sin(phase) > 0, the left while it is < 0
 *     stride  0 … 1: 0 = a two-foot glide (feet together, knees a little bent), 1 = full strokes
 *     lean    −1 … 1: leaning into a turn (+ = turning right), eased; the camera rolls with it
 *     speed   m/s over the ice;  slip  m/s sideways across the blades (a skid)
 *     plough  0 … 1: the snow-plough stop (toes in, feet wide)
 *     down    0 … 1: fallen on the ice (1 = flat), easing in and out
 *     yaw     the skates' heading, rad (forward = (sin yaw, cos yaw)) }
 * It is the same convention as the crowd's 'skate' pose (crowd.js: phase, stride k, style).
 */
export function createSkating(ring, start, { margin = 0.55, laps = SKATE.laps } = {}) {
    const closed = [...ring, ring[0]], cx = ring.reduce((a, p) => a + p[0], 0) / ring.length, cz = ring.reduce((a, p) => a + p[1], 0) / ring.length;
    const inner = Math.min(...ring.map((p) => Math.hypot(p[0] - cx, p[1] - cz))) * 0.25; // (circling the centre spot is not a lap)
    const free = (x, z) => inPoly(x, z, ring) && distPolyline(x, z, closed).d >= margin;
    const st = { x: start.x, z: start.z, yaw: start.yaw, vx: 0, vz: 0, lapAngle: 0, laps: 0, falls: 0, down: 0, done: false, lean: 0, wrongWay: 0, cause: null, stroke: 0, stride: 0, plough: 0, slip: 0, sprayT: 0 };
    const body = { phase: 0, stride: 0, lean: 0, speed: 0, slip: 0, plough: 0, down: 0, yaw: start.yaw };
    const pub = () => { body.phase = st.stroke; body.stride = st.stride; body.lean = st.lean; body.speed = Math.hypot(st.vx, st.vz); body.slip = st.slip; body.plough = st.plough; body.down = st.down > 0 ? Math.min(1, (SKATE.down - st.down) / .35, st.down / .5) : 0; body.yaw = st.yaw; };
    let theta = Math.atan2(st.z - cz, st.x - cx);
    const fall = (cause, events) => { st.down = SKATE.down; st.vx = st.vz = 0; st.falls++; st.lapAngle = 0; st.cause = cause; events.push('fall-' + cause); };
    return {
        state: st, body, centre: { x: cx, z: cz }, free,
        get speed() { return Math.hypot(st.vx, st.vz); },
        step(dt, { push = 0, turn = 0 } = {}, others = []) {
            const events = []; if (!(dt > 0)) return events;
            if (st.down > 0) { st.down -= dt; st.stride = st.plough = st.slip = 0; if (st.down <= 0) { st.down = 0; events.push('up'); } pub(); return events; }
            st.yaw -= turn * SKATE.turn * dt; st.lean += (turn - st.lean) * Math.min(1, dt * 5);
            const fx = Math.sin(st.yaw), fz = Math.cos(st.yaw); let f = st.vx * fx + st.vz * fz, lx = st.vx - fx * f, lz = st.vz - fz * f;
            // the stroke: while pushing, the legs alternate and the thrust comes in surges (its mean is SKATE.push); letting go
            // finishes the push in hand and brings the feet together
            const k0 = Math.floor(st.stroke / Math.PI), rate = TAU * (SKATE.cadence + .05 * Math.abs(f));
            if (push > 0) { st.stroke += rate * dt; if (Math.floor(st.stroke / Math.PI) !== k0 || st.stride < .05) events.push('stroke'); }
            else { const rem = Math.PI - (((st.stroke % Math.PI) + Math.PI) % Math.PI); if (rem > .02 && rem < Math.PI - .02) st.stroke += Math.min(rem, rate * dt); }
            st.stride += ((push > 0 ? Math.max(.35, push) : .06) - st.stride) * Math.min(1, dt * 3.5);
            if (push > 0) f = Math.min(SKATE.top, f + SKATE.push * push * (.45 + .864 * Math.abs(Math.sin(st.stroke))) * dt);
            else if (push < 0) { f *= Math.exp(-SKATE.plough * dt); if (Math.abs(f) < 0.15) f = 0; }
            f *= Math.exp(-SKATE.glide * dt); const side = Math.exp(-SKATE.grip * (push < 0 ? 2 : 1) * dt); lx *= side; lz *= side;
            st.vx = fx * f + lx; st.vz = fz * f + lz;
            st.slip = Math.hypot(lx, lz); const ploughing = push < 0 && Math.abs(f) > .3; st.plough += ((ploughing ? 1 : 0) - st.plough) * Math.min(1, dt * 7);
            st.sprayT -= dt; if (st.sprayT <= 0 && ((ploughing && Math.abs(f) > SKATE.spray) || st.slip > SKATE.spray)) { st.sprayT = .12; events.push('spray'); }
            let nx = st.x + st.vx * dt, nz = st.z + st.vz * dt;
            if (!free(nx, nz)) {
                // the boards: the inward normal at the nearest point of the outline
                const q = distPolyline(st.x, st.z, closed); let ux = st.x - q.cx, uz = st.z - q.cz; const l = Math.hypot(ux, uz) || 1; ux /= l; uz /= l;
                const into = -(st.vx * ux + st.vz * uz), speed = Math.hypot(st.vx, st.vz);
                if (speed > SKATE.boardFall && into > SKATE.boardHit) { fall('boards', events); pub(); return events; }
                if (into > 0) { st.vx += ux * into; st.vz += uz * into; } st.vx *= 0.85; st.vz *= 0.85; // slow enough: a hand on the boards, sliding along them
                nx = st.x + st.vx * dt; nz = st.z + st.vz * dt; if (!free(nx, nz)) { nx = st.x; nz = st.z; }
            }
            for (const o of others) if (Math.hypot(o.x - nx, o.z - nz) < SKATE.body * 2) { st.x = nx; st.z = nz; fall('skater', events); pub(); return events; }
            st.x = nx; st.z = nz;
            // laps: the angle swept round the rink's centre, anticlockwise from above (x east, z south: the angle falls)
            const t = Math.atan2(st.z - cz, st.x - cx); let d = t - theta; d = Math.atan2(Math.sin(d), Math.cos(d)); theta = t;
            if (Math.hypot(st.x - cx, st.z - cz) > inner) { st.lapAngle = Math.max(-Math.PI, st.lapAngle - d); st.wrongWay = d > 1e-5 ? st.wrongWay + dt : 0; }
            if (!st.done && st.lapAngle >= Math.PI * 2) { st.lapAngle -= Math.PI * 2; st.laps++; events.push('lap'); if (st.laps >= laps) { st.done = true; events.push('done'); } }
            pub(); return events;
        },
    };
}

/** a closed skating lane inside the rink: the outline pulled toward the centre by `k` (0 = centre, 1 = boards), anticlockwise from above */
export function skatingLane(ring, k = 0.7) {
    const cx = ring.reduce((a, p) => a + p[0], 0) / ring.length, cz = ring.reduce((a, p) => a + p[1], 0) / ring.length;
    let pts = ring.map(([x, z]) => [cx + (x - cx) * k, cz + (z - cz) * k]);
    let area = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; area += a[0] * b[1] - b[0] * a[1]; }
    if (area > 0) pts = pts.reverse(); // (positive area in x/z = the angle rising = clockwise from above)
    return [...pts, pts[0]];
}
