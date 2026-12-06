// ============================================================================
//  The tour guide's bike (owner, 2026-12-06: "i would also like the tour to get on the bike and move fast as i am when
//  i get the bike"). While a guided tour runs and the player rides a rented bike, the guide rides one too:
//
//    foot ── the player rides, a leg is ahead ──▶ fetch (walks to the bike: the stand's end slot, or where it was left)
//         ──▶ mount (steps over the saddle, 0.7 s) ──▶ ride (leads at about the player's speed, waits with a foot down)
//         ──▶ dismount (the player walks or handed the bike back, the stop is an activity on foot, the tour ended)
//         ──▶ foot, the bike stood on its stand where the guide got off, with a collider.
//
//  The bike is the rental model of bike.js (one mesh + spokes + pedals); the guide is the crowd's figure in the 'ride'
//  pose of crowd.js (hips on the saddle, fists on the grips, feet on the pedals at the crank's angle). Nothing is
//  teleported: the guide walks to the bike, the bike rolls on its wheels, and every step is tested like a walker's
//  (tour.js walkSegment: the static world, levels, the visit's edge, people) plus the bike's nose and tail.
//  SpotSession owns the tour; it asks `mounted` / `busy`, and calls `rideStep` for a leg and `update` every frame.
// ============================================================================
import { GeoBatch } from './kit.js';
import { bikeBatch, pedalBatch, CRANK } from './bike.js';
import { walkHeight, walkSegment, withMovingBodies, pathLength } from './tour.js';
import { collide } from './walker.js';

/** speeds (m/s) and distances (m) of the guide on a bike; the player's bike cruises at 5.5 and sprints at 11 (bike.js) */
export const GUIDE_RIDE = { fast: 11.5, catchUp: 6.5, roll: 2.2, accel: 3.2, brake: 5.5, waitAt: 18, goAt: 12, arrive: 0.9, reach: 0.9, lane: 0.62,
    side: 0.68, mountS: 0.7, fetchMax: 45, fetchPace: 3.0, minLeg: 18, offAfter: 0.8, kickstand: 0.09, footLean: 0.17 };
const R = GUIDE_RIDE, HALF = 0.7, WHEEL = 0.18; // (the wheels: test points ahead of and behind the bike's middle, and their radius; the middle is tested as a walker)
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (k) => k * k * (3 - 2 * k);

/** the lead speed: ahead of the rider by a gap that grows with their speed; faster than them when they are in front */
export function leadSpeed(playerSpeed, gap, playerAhead) {
    if (playerAhead) return Math.min(R.fast, Math.max(R.catchUp, playerSpeed + 2.5));
    return clamp(playerSpeed + (5 + 0.7 * playerSpeed - gap) * 0.9, R.roll, R.fast);
}
/** how fast a bike may take a corner of `turn` radians (a walking-pace turn on the spot, the full speed on a straight) */
export function cornerSpeed(turn) { const a = Math.abs(turn); return a < 0.15 ? R.fast : Math.max(1.5, 2.6 / a); }

export class GuideBike {
    constructor(session, rental) {
        this.s = session; this.G = session.guide; this.rental = rental; this.mode = 'foot';
        const sp = rental.spare, scale = this.G.look?.scale || 1;
        this.b = { x: sp.x, y: sp.y, z: sp.z, h: sp.yaw, v: 0, roll: 0, pitch: 0, crank: 0, k: 0, foot: 0 };
        this.collider = sp.collider; this.stats = { mounts: 0, dismounts: 0, noCollider: 0, relaxed: 0, gaveUp: 0 };
        this.t = { want: 0, off: 0, cool: 0, stuck: 0, jam: 0, relax: 0, anim: 0 }; this.waiting = false; this.stepped = false;
        // the bike: the stand's spare, as one body mesh with its turning parts
        const body = new GeoBatch(); bikeBatch(body, 0, 0, 0, 0, sp.colour, true, 0, 'paint');
        // (sized to its rider: the figure's height and build scale its saddle, bar and pedals, so the bike takes the same)
        const obj = this.obj = body.build('guide-bike'); obj.userData.noFloor = true; obj.scale.set(scale * (this.G.build?.[0] || 1), scale, scale * (this.G.build?.[1] || 1));
        this.wheels = [-0.52, 0.52].map((z) => { const w = new GeoBatch(); w.rod([0, -0.3, 0], [0, 0.3, 0], 0.006, '#aaa', 'paint', 4); w.rod([0, 0, -0.3], [0, 0, 0.3], 0.006, '#aaa', 'paint', 4); const m = w.build('guide-bike-spokes'); m.position.set(0, 0.34, z); obj.add(m); return m; });
        const pb = new GeoBatch(); pedalBatch(pb, 'paint'); this.pedals = pb.build('guide-bike-pedals'); this.pedals.position.set(0, ...CRANK); obj.add(this.pedals);
        // the guide's flag rides on the back of the bike while they hold the bar
        const fb = new GeoBatch(); fb.rod([0, 0.62, 0.74], [0, 1.9, 0.8], 0.008, '#d6d3d1', 'paint', 5); fb.boxC(0, 1.78, 0.96, 0.012, 0.2, 0.3, '#f59e0b', 'paint');
        this.flag = fb.build('guide-bike-flag'); this.flag.visible = false; obj.add(this.flag);
        sp.mesh.removeFromParent(); sp.mesh.traverse((m) => m.geometry?.dispose()); session.spot.scene.add(obj);
        this._place();
    }
    /** on the saddle (the tour moves the guide with rideStep) */
    get mounted() { return this.mode === 'ride'; }
    /** walking to the bike, getting on or getting off: the tour leaves the guide to this module */
    get busy() { return this.mode === 'fetch' || this.mode === 'mount' || this.mode === 'dismount'; }
    get onBike() { return this.b.k > 0; }
    /** the stood bike's collider: solid for everybody but the guide's own walk (session._navColliders) */
    get ownCollider() { return this.collider; }
    state() { const b = this.b; return { mode: this.mode, x: b.x, y: b.y, z: b.z, heading: b.h, speed: b.v, k: b.k, foot: b.foot, crank: b.crank, roll: b.roll, waiting: this.waiting, collider: this.collider.x < 1e8, ...this.stats }; }

    _fwd(h = this.b.h) { return [-Math.sin(h), -Math.cos(h)]; }
    /** is (x, z) in front of the bike (past its front wheel, along its heading) */
    inFront(p) { const [fx, fz] = this._fwd(); return (p.x - this.b.x) * fx + (p.z - this.b.z) * fz > 0.9; }
    _place() {
        const b = this.b, o = this.obj; o.position.set(b.x, b.y, b.z); o.rotation.set(b.pitch, b.h, b.roll, 'YXZ');
        this.pedals.rotation.x = b.crank; this.flag.visible = b.k > 0.5;
    }
    _setCollider(on) {
        const c = this.collider, b = this.b;
        if (on) { c.x = b.x; c.z = b.z; c.y = b.y; c.angle = b.h; this.s.spot.colliders.move?.(c); } else c.x = c.z = 1e9;
    }
    /** the world the guide moves in: the static colliders, the crowd, the scene's moving bodies and the player */
    _cols(p, b = this.mounted ? this.b : this.G, range = 14) {
        if (this.mounted && this.t.stuck > 1) p = null; // (held up for a second: the rider beside the guide must not pin it; people and the world still do)
        const s = this.s, bodies = [...(s.spot.crowd?.obstacles(b.x, b.z, range) || []), ...(s.spot.ctx.extras.obstacles?.() || [])];
        // (the player counts while ahead of the guide, not a rider who bumps it from behind)
        if (p) { const h = s.ctl.heading ?? 0, [fx, fz] = this._fwd(); if (!this.mounted || (p.x - b.x) * fx + (p.z - b.z) * fz > 0.5) bodies.push({ x: p.x, z: p.z, y: p.y, fx: -Math.sin(h), fz: -Math.cos(h), length: s.riding ? 1.8 : 0.4, width: 0.6 }); }
        return withMovingBodies(s.spot.colliders, bodies, this.G);
    }
    _ground(y = this.b.y) { return this.s._navigationGround(this.b.x, this.b.z, y); }
    /** may the bike stand at (x, z) heading h: its middle walkable from where it is, nose and tail clear */
    _fits(ground, cols, x, z, h, relaxed) {
        const b = this.b; if (!walkSegment(ground, cols, [b.x, b.z], [x, z])) return NaN;
        const y = walkHeight(ground, cols, x, z); if (relaxed) return y;
        // (an end that already touches something where the bike stands, like the tail at its stand's post, may leave it)
        const [fx, fz] = this._fwd(h), [ox, oz] = this._fwd();
        for (const k of [HALF, -HALF]) if (collide(cols, x + fx * k, z + fz * k, WHEEL, y + 0.3) && !collide(cols, b.x + ox * k, b.z + oz * k, WHEEL, b.y + 0.3)) return NaN;
        return y;
    }

    /** one riding step along the leg's path toward its waypoint `wi` at up to `want` m/s. Returns whether it moved. */
    rideStep(dt, want, path, wi, p) {
        const b = this.b, G = this.G; this.stepped = true;
        const [tx, tz] = path[wi], dT = Math.hypot(tx - b.x, tz - b.z), last = wi >= path.length - 1;
        // slow for the corner at this waypoint and stop at the end of the leg; slow while the bar is still turning to it
        const err = wrap(Math.atan2(-(tx - b.x), -(tz - b.z)) - b.h);
        let cap = this.t.off > 0.3 ? 0 : want; // (about to get off: brake)
        if (last) cap = Math.min(cap, cap > 0 ? Math.max(0.8, Math.sqrt(2 * 3.5 * dT)) : 0);
        else { const [ux, uz] = path[wi + 1], turn = wrap(Math.atan2(ux - tx, uz - tz) - Math.atan2(tx - b.x, tz - b.z)); cap = Math.min(cap, Math.sqrt(cornerSpeed(turn) ** 2 + 2 * 4 * dT)); }
        cap = Math.min(cap, cornerSpeed(err * 0.8));
        const ground = this._ground(), cols = this._cols(p), relaxed = this.t.relax > 0, [fx, fz] = this._fwd();
        // somebody or something on the way ahead (within the stopping distance, not past the waypoint): ease off
        const look = Math.min(dT + 0.4, b.v * b.v / (2 * R.brake) + 2.2);
        for (let d = 1.3; d <= look; d += 0.6) { const x = b.x + fx * d, z = b.z + fz * d; if (collide(cols, x, z, 0.34, b.y + 0.3)) { cap = Math.min(cap, Math.max(1.2, (d - 1.3) * 1.6)); break; } }
        b.v += clamp(cap - b.v, -R.brake * dt, (cap > 7 ? R.accel + 0.6 : R.accel) * dt);
        const pedalling = cap >= b.v - 0.3 && b.v > 0.15;
        // steer toward the waypoint as fast as the speed allows; if that is shut, the way round it; else brake
        const omega = Math.min(3.2, 5 / Math.max(b.v, 0.6)), turnTo = clamp(err, -omega * dt, omega * dt), x0 = b.x, z0 = b.z;
        let moved = false, dh = 0;
        for (const t of [turnTo, omega * dt, -omega * dt, 0]) {
            const h = b.h + t, [gx, gz] = this._fwd(h), x = b.x + gx * b.v * dt, z = b.z + gz * b.v * dt, y = this._fits(ground, cols, x, z, h, relaxed);
            if (Number.isFinite(y)) { b.x = x; b.z = z; b.h = h; b.y += (y - b.y) * Math.min(1, dt * 12); dh = t; moved = b.v > 0.05; break; }
        }
        if (!moved) { // held: stop, and turn on the spot toward the nearest free way out
            b.v = Math.max(0, b.v - 9 * dt);
            for (const off of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.4, -2.4, Math.PI]) {
                const h = b.h + err + off, [gx, gz] = this._fwd(h);
                if (!Number.isFinite(this._fits(ground, cols, b.x + gx * 0.3, b.z + gz * 0.3, h, relaxed))) continue;
                const t = clamp(wrap(h - b.h), -2.5 * dt, 2.5 * dt), y = this._fits(ground, cols, b.x, b.z, b.h + t, relaxed);
                if (Number.isFinite(y)) { b.h += t; dh = t; if (Math.abs(wrap(h - b.h)) < 0.3) b.v = Math.max(b.v, 0.9); }
                break;
            }
            this.t.jam += dt; this.t.stuck += dt; if (this.t.stuck > 2 && !relaxed) { this.t.relax = 2.5; this.t.stuck = 0; this.stats.relaxed++; this.stats.relaxedAt = [+b.x.toFixed(1), +b.z.toFixed(1)]; } // (wedged nose or tail: the walker's own clearance for a moment)
        } else { this.t.stuck = Math.max(0, this.t.stuck - dt * 2); this.t.jam = Math.max(0, this.t.jam - dt); }
        this._roll(dt, dh, pedalling, Math.hypot(b.x - x0, b.z - z0));
        this.waiting = false; G.headTo = null;
        return moved;
    }
    /** lean, pitch, wheels and crank for this frame's motion; then the guide sits on it */
    _roll(dt, dh, pedalling, dist) {
        const b = this.b, G = this.G, g = this.s.spot.ground, [fx, fz] = this._fwd();
        const stopped = this.mode === 'ride' && b.v < 0.25;
        b.foot += clamp((stopped ? 1 : 0) - b.foot, -4 * dt, 3 * dt);
        const lean = clamp((dh / Math.max(dt, 1e-4)) * b.v / 9.8, -0.3, 0.3) + R.footLean * b.foot;
        b.roll += (lean - b.roll) * Math.min(1, dt * 6);
        const yn = g.groundAt(b.x + fx * 0.52, b.z + fz * 0.52, b.y + 0.6), yt = g.groundAt(b.x - fx * 0.52, b.z - fz * 0.52, b.y + 0.6);
        const pitch = Number.isFinite(yn) && Number.isFinite(yt) && Math.abs(yn - yt) < 0.6 ? Math.atan2(yn - yt, 1.04) : 0; b.pitch += (pitch - b.pitch) * Math.min(1, dt * 8);
        for (const w of this.wheels) w.rotation.x -= dist / 0.33;
        if (pedalling) b.crank -= dt * clamp(1 + 1.1 * b.v, 0, 9.5);
        G.x = b.x; G.z = b.z; G.y = b.y; G.yaw = G.tyaw = b.h + Math.PI; G.speed = b.v;
    }

    /** the place to stand beside the bike to get on or off (left first), walkable with the bike's collider in place */
    _sidePoint(p) {
        const b = this.b, s = this.s, cols = this._cols(p, b), ground = s._navigationGround(b.x, b.z, b.y), lx = -Math.cos(b.h), lz = Math.sin(b.h);
        for (const k of [R.side, -R.side]) { const x = b.x + lx * k, z = b.z + lz * k, y = walkHeight(ground, cols, x, z); if (Number.isFinite(y) && Math.abs(y - b.y) < 0.3) return { x, z, y }; }
        return null;
    }
    _wantRide(p) {
        const s = this.s, T = s.tour, st = T?.stops[T.i];
        return !!(s.riding && T && T.state === 'walk' && st && Number.isFinite(st.tx) && st !== this.onFootLeg);
    }

    update(dt, p) {
        const s = this.s, G = this.G, b = this.b, T = s.tour, t = this.t; if (!(dt > 0)) return;
        t.cool = Math.max(0, t.cool - dt); t.relax = Math.max(0, t.relax - dt);
        const want = this._wantRide(p);
        if (this.mode === 'foot') {
            t.want = want ? t.want + dt : 0;
            const st = T?.stops[T.i];
            if (t.want > 0.3 && t.cool <= 0 && Math.hypot(st.tx - G.x, st.tz - G.z) > R.minLeg) {
                t.cool = 3; // (asked again in a moment if there is no way to the bike now)
                const side = this._sidePoint(p), path = side && s._navPath(G.x, G.z, side.x, side.z, { radius: 0.8, maxLength: R.fetchMax, startY: G.y, targetY: side.y, clearOf: [G.x, G.z] });
                if (path) { if (Math.hypot(path.at(-1)[0] - side.x, path.at(-1)[1] - side.z) > 0.05) path.push([side.x, side.z]); // (the last step to the bike's side is tested as it is walked)
                    this.mode = 'fetch'; this.fetch = { path, wi: 1, side, best: Infinity, held: 0 }; }
            }
        } else if (this.mode === 'fetch') {
            const f = this.fetch;
            if (!want) { this.mode = 'foot'; G.speed = 0; this._leg(); } // the player got off: back to the walk
            else {
                while (f.wi < f.path.length - 1 && Math.hypot(f.path[f.wi][0] - G.x, f.path[f.wi][1] - G.z) < 0.35) f.wi++;
                const [tx, tz] = f.path[f.wi], d = Math.hypot(tx - G.x, tz - G.z);
                if (f.wi >= f.path.length - 1 && d < 0.2) { this.mode = 'mount'; t.anim = 0; this.from = { x: G.x, z: G.z, yaw: G.yaw }; G.speed = 0; this._setCollider(false); this.stats.mounts++; }
                else {
                    const r = s._guideStep(tx, tz, Math.min(R.fetchPace, 0.6 + d * 3), dt);
                    G.speed = r.moved ? R.fetchPace : 0; G.phase += r.moved ? dt * R.fetchPace * 4.6 : 0; G.yaw = G.tyaw = Math.atan2(r.dx, r.dz);
                    if (d < f.best - 0.05) { f.best = d; f.held = 0; } else if ((f.held += dt) > 3) { this.mode = 'foot'; G.speed = 0; t.cool = 4; this._leg(); }
                    if (f.wi !== f.seen) { f.seen = f.wi; f.best = Infinity; }
                }
            }
        } else if (this.mode === 'mount') {
            t.anim += dt; b.k = Math.min(1, t.anim / R.mountS); const e = ease(b.k);
            b.roll += (0 - b.roll) * Math.min(1, dt * 8);
            G.x = this.from.x + (b.x - this.from.x) * e; G.z = this.from.z + (b.z - this.from.z) * e; G.y = b.y; G.speed = 0;
            G.yaw = G.tyaw = this.from.yaw + wrap(b.h + Math.PI - this.from.yaw) * Math.min(1, e * 1.5);
            if (b.k >= 1) { this.mode = 'ride'; b.v = 0; t.off = 0; this._leg(); }
        } else if (this.mode === 'ride') {
            if (Math.hypot(G.x - b.x, G.z - b.z) > 0.5) { b.x = G.x; b.z = G.z; b.y = G.y; b.v = 0; } // (the guide was placed elsewhere: a restarted tour)
            const st = T?.stops[T.i], onFoot = T?.state === 'arrive' && st?.kind === 'activity';
            // no way on for a bike here (furniture, a narrow passage): the guide walks this leg and leaves the bike
            if (t.jam > 3.5 && st) { this.onFootLeg = st; t.jam = 0; st.stuckFor = 0; this.stats.gaveUp++; this.stats.gaveUpAt = [+b.x.toFixed(1), +b.z.toFixed(1)]; }
            t.off = s.riding && T && T.state !== 'done' && T.state !== 'blocked' && !onFoot && st !== this.onFootLeg ? 0 : t.off + dt;
            if (!this.stepped) { // not led on this frame (waiting, arrived, the tour held): brake along the heading
                const x0 = b.x, z0 = b.z; b.v = Math.max(0, b.v - R.brake * dt);
                if (b.v > 0) { const [fx, fz] = this._fwd(), x = b.x + fx * b.v * dt, z = b.z + fz * b.v * dt, y = this._fits(this._ground(), this._cols(p), x, z, b.h, false); if (Number.isFinite(y)) { b.x = x; b.z = z; b.y += (y - b.y) * Math.min(1, dt * 12); } else b.v = 0; }
                this._roll(dt, 0, false, Math.hypot(b.x - x0, b.z - z0));
                this.waiting = b.v < 0.3; if (this.waiting && p) G.headTo = Math.atan2(p.x - G.x, p.z - G.z); // looks back for the rider
            }
            if (t.off > (T && T.state === 'arrive' ? 0.2 : R.offAfter) && b.v < 0.15) {
                this._setCollider(true); const side = this._sidePoint(p);
                if (!side) { this._setCollider(false); this.stats.noCollider++; } // (no free place beside it: the guide stands over the bike, which then cannot be solid)
                this.mode = 'dismount'; t.anim = 0; this.to = side || { x: b.x, z: b.z, y: b.y }; G.headTo = null; this.waiting = false; this.stats.dismounts++;
            }
        } else if (this.mode === 'dismount') {
            t.anim += dt; b.k = Math.max(0, 1 - t.anim / R.mountS); const e = ease(1 - b.k);
            b.foot = Math.min(b.foot, b.k); b.roll += (R.kickstand - b.roll) * Math.min(1, dt * 6); b.v = 0;
            G.x = b.x + (this.to.x - b.x) * e; G.z = b.z + (this.to.z - b.z) * e; G.y = b.y + (this.to.y - b.y) * e; G.speed = 0;
            if (b.k <= 0) { this.mode = 'foot'; t.cool = 1; t.want = 0; b.roll = R.kickstand; b.foot = 0; this._leg(); }
        }
        this.stepped = false;
        G.ride = b.k > 0 ? { k: b.k, foot: b.foot, crank: b.crank, roll: b.roll, pitch: b.pitch } : null;
        this._place();
    }
    /** the tour's leg starts again from where the guide is now (on the bike, or back on foot) */
    _leg() { const T = this.s.tour; if (T && T.state === 'walk') this.s._replanTourLeg?.(); }
    dispose() { this.obj.removeFromParent(); this.obj.traverse((m) => m.geometry?.dispose()); this.G.ride = null; }
}
