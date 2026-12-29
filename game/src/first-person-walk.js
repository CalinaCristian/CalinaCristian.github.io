// The player's own body on foot, seen when looking down: chest, hips, legs and shoes that step with the distance
// walked, arms at the sides that swing and come up when running, the hands of first-person-hands.js. Both walkers carry
// one (onfoot.js in the districts, spots/walker.js in the visits) and call step() each frame; on the ice
// (spots/skate-rink.js) skate() poses the same body on blades. Two draw calls (the body, the arms), no shadow, no
// collider. The body stands in the scene under the camera, turned with the walker's heading; it is hidden while the
// walker is not in control (a camera ride, the bike, a boat, the car have their own rigs), while the camera is away
// from the walker's eye, and its arms are hidden while a visit shows hands of its own (a held glass, the fish, a dance).
import * as THREE from '../vendor/three.module.min.js';
import { FirstPersonHands, handsMaterial, jointElbow } from './first-person-hands.js';
import { makeFigure, FIGURE } from './first-person-figure.js';

/** the walk: the ground covered by one full cycle (two steps) at speed v, the share of a cycle a foot stands, how far
 *  ahead of the hips it lands (share of its stance travel), how high it lifts */
export const GAIT = {
    cycle: (v) => 0.8 + 0.48 * v,
    // Shorten ground contact for a shuffle or a backpedal so a planted foot
    // still travels at full ground speed. The ellipse blends diagonal reaches.
    duty(v, x = 0, z = -1) {
        const reach = 1 / Math.max(1 / 0.91, Math.hypot(x / 0.29, z / (z > 0 ? 0.58 : 0.91)));
        return Math.min(0.55 - 0.25 * Math.max(0, Math.min(1, (v - 2.2) / 1.6)), reach / GAIT.cycle(v));
    },
    ahead: 0.36, lift: (v) => 0.06 + 0.17 * Math.max(0, Math.min(1, (v - 2) / 2.5)),
};
const HIP_Y = 0.9, STANCE_X = 0.1, REST_Z = 0.1; // the hips above the ground; a foot's distance from the middle; the heels behind the eye when standing
/** the walker's arm (first-person-hands.js: FOREARM, UPPER_ARM) and the wrist's pivot in hand space (WRIST) */
const UPPER = 0.33, FORE = 0.27, WRIST_AT = { y: 0.0165, z: 0.1 };
/** the fingers' joints (knuckle, middle, end; rad) of a relaxed hand and of a loose fist; index … little take a growing share */
const MAX_BEND = [1.45, 1.8, 1.25], RELAXED = [0.5, 0.8, 0.4], FIST = [1.32, 1.71, 0.96], SHARE = [[0.88, 0.95, 1.02, 1.1], [0.95, 1, 1.02, 1.05]];
const smooth = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
/** names of first-person rigs a visit shows for itself: `arms` hide the walk arms, `body` hides the whole body */
const OTHER = { arms: new Set(['held-hands', 'fish-catch-hands']), body: new Set(['first-person-limbs']) };

/**
 * where a foot is in its cycle → out { z: the heel's place ahead (−) or behind (+) of the hips' line along the way
 * walked, y: the heel above the ground, tilt: toes up (+) or down (−), rad }. p = the foot's phase 0 … 1 (0 = it
 * lands), v = ground speed (m/s). While it stands, the point of the sole on the ground moves back exactly as fast as
 * the walker moves forward (no sliding): first the heel, then, as the foot rolls onto its toes, the ball.
 */
export function footAt(p, v, out = {}, duty = GAIT.duty(v), side = 0) {
    const L = GAIT.cycle(v), travel = duty * L, f = GAIT.ahead * travel, b = travel - f;
    const running = smooth((v - 2) / 2.5), strike = 0.23 - 0.11 * running, push = 0.62 + 0.22 * running;
    let c, tilt, lift = 0, flex = 1;
    if (p < duty) {
        const q = p / duty;
        c = f - travel * q;
        tilt = strike * (1 - smooth(q / 0.24)) - push * smooth((q - 0.44) / 0.56);
    } else {
        const q = (p - duty) / (1 - duty), e = smooth(q);
        // Match the velocity at both ends of contact. The heel folds up behind
        // the knee first, then reaches ahead and sweeps back into the next plant.
        const sweep = q * (1 - q) * (1 - 2 * q);
        // Keep sideways follow-through under 4 cm so the shoes cannot cross.
        const follow = L * (1 - duty) * sweep * (1 - 3 * q * (1 - q));
        c = -b + travel * e - follow / (1 + Math.abs(follow * side) / 0.04);
        tilt = -push + (push + strike) * smooth((q - 0.16) / 0.66);
        lift = GAIT.lift(v) * Math.sin(Math.PI * q) ** 2 * (1.3 - 0.8 * q);
        flex = 1 - smooth((q - 0.12) / 0.28);
    }
    const down = Math.max(0, -tilt);
    out.z = -(c + FIGURE.ball * (1 - Math.cos(down))); out.y = lift + FIGURE.ball * Math.sin(down);
    out.tilt = tilt; out.flex = flex * down; out.ground = c; out.lift = lift;
    return out;
}

/**
 * makeWalkBody() → { group, step(dt, walker), skate(dt, o), idle(), feet }.
 * step(dt, walker): walker = { x, y, z, jumpY, heading, pitch, vx, vz, vel, rig, camera } (a walker in control).
 * skate(dt, { x, y, z, heading, speed, push, pitch, down }): on the ice at y, push −1 … 1 = the stroke asked for, down
 * 0 … 1 = fallen. idle(): the walker is not in control this frame (hides the body unless skate() posed it).
 */
export function makeWalkBody() {
    const fig = makeFigure({ name: 'walker-body', walking: true }), hands = new FirstPersonHands(handsMaterial(), { name: 'walker-hands' });
    const group = new THREE.Group(); group.name = 'first-person-walk'; group.add(fig.mesh, hands.mesh); group.visible = false;
    const V = () => new THREE.Vector3(), pelvis = V(), neck = V(), right = new THREE.Vector3(1, 0, 0), wr = V(), wr2 = V(), up = V(), fore = V(), back = V();
    for (const q of hands.pose) { q.bend = [0, 0, 0]; q.fingers = [1, 1, 1, 1]; }
    const feet = [0, 1].map(() => ({ heel: V(), dir: V(), up: V(), knee: V() })), fa = {};
    let phase = 0, moving = 0, air = 0, run = 0, dirX = 0, dirZ = -1, skateT = 0, keep = 0, glide = 0, stroke = 0;
    const others = (root) => { let arms = false, body = false; root?.traverse((o) => { if (!o.visible || !o.name) return; if (OTHER.arms.has(o.name)) arms = true; else if (OTHER.body.has(o.name)) body = true; }); return body ? 2 : arms ? 1 : 0; };
    const place = (x, y, z, heading) => { group.position.set(x, y, z); group.rotation.set(0, heading, 0); };
    const torso = (eyeY, pitch, hipY, lean) => {
        const nod = Math.max(0, Math.min(1, -pitch / 1.2));
        pelvis.set(0, hipY, 0.05 + 0.05 * lean + 0.12 * nod * nod); // (looking down at the feet the hips go back a little, as a person's do)
        neck.set(0, eyeY - 0.2 - 0.02 * nod, 0.1 + 0.1 * nod * nod - 0.06 * lean); // (the eyes are ahead of and above the top of the chest; a head that looks down comes forward of it)
    };
    // an arm from its shoulder: the upper arm turned forward by `swing` (rad, back −) and out by `abd`, the elbow bent by
    // `bend` in the same plane, the forearm turned in across the body by `cross`; `fist` 0 … 1 = a relaxed open hand …
    // a loose fist; `palm` 0 … 1 = the palm toward the thigh, the back of the hand a little forward … toward the body
    // with the thumb up (a runner's hand)
    const arm = (side, swing, bend, abd, cross, fist, palm) => {
        const q = hands.pose[side], sx = side ? 1 : -1, S = fig.shoulder[side], sa = Math.sin(abd), ca = Math.cos(abd);
        // the fingers take the joints' bend (point); a fist's thumb closes over them round a thin core, a relaxed one lies by the index finger
        q.grip = 0; q.spread = 0.04 * (1 - fist); q.curl = 0.4 + 0.6 * fist; q.tube = 0.03 - 0.018 * fist; q.thumb = 0.9 * fist; q.tuck = 0.84 - 0.4 * fist;
        q.pinch = -1; q.pinchAt = 0; q.along = 0; q.bowY = 0; q.bowZ = 0; q.slant = 0; q.point = 1;
        for (let k = 0; k < 3; k++) q.bend[k] = RELAXED[k] + (FIST[k] - RELAXED[k]) * fist;
        for (let k = 0; k < 4; k++) q.fingers[k] = SHARE[0][k] + (SHARE[1][k] - SHARE[0][k]) * fist;
        q.shoulder.copy(S);
        up.set(sx * sa, -ca * Math.cos(swing), -ca * Math.sin(swing)); q.elbow.copy(S).addScaledVector(up, UPPER);
        const t = swing + bend; fore.set(sx * (sa * 0.7 - cross), -Math.cos(t), -Math.sin(t)).normalize(); wr.copy(q.elbow).addScaledVector(fore, FORE);
        // the hand in line with its forearm, the wrist a little flexed toward the palm; its back turned out
        back.set(sx * 0.8, 0.54 * palm, -0.73 * (1 - palm)); back.addScaledVector(fore, -back.dot(fore)).normalize();
        q.z.copy(fore).negate().addScaledVector(back, 0.16).normalize(); q.y.copy(back).addScaledVector(q.z, -back.dot(q.z)).normalize(); q.x.crossVectors(q.y, q.z);
        // the pose's point (the palm under the knuckles) from the wrist's pivot
        q.o.copy(wr).addScaledVector(q.y, -WRIST_AT.y).addScaledVector(q.z, -WRIST_AT.z);
        hands.wrist(q, wr2, side); jointElbow(q, wr2, 0.02);
    };
    const show = (c, otherRoot) => {
        const o = Math.max(others(c?.rig), others(otherRoot));
        fig.mesh.visible = o < 2; hands.mesh.visible = o < 1; group.visible = true;
    };
    let bob = 0;
    const reset = () => { phase = moving = air = run = dirX = bob = 0; dirZ = -1; };
    // dx/dz are the actual motion after collision resolution. Callers place the
    // eye at its standing height + body.bob after the pose for this frame.
    const step = (dt, c, eyeHeight, dx = c.vx, dz = c.vz) => {
        if (c.camera && c.camera.parent !== c.rig) { group.visible = false; bob = 0; return false; }
        const v = Math.min(6.4, c.vel || 0), h = c.heading, sh = Math.sin(h), ch = Math.cos(h), dist = Math.hypot(dx, dz);
        if (dist > 1e-6 && v > 0.2) {
            // Blend through zero on a reversal. Renormalising every frame used
            // to trap the stride pointing forwards even when going backwards.
            const k = moving < 0.05 ? 1 : 1 - Math.exp(-14 * dt);
            dirX += ((dx * ch - dz * sh) / dist - dirX) * k;
            dirZ += ((dx * sh + dz * ch) / dist - dirZ) * k;
        }
        const airborne = c.jumpY > 0.02, previous = phase;
        moving += ((v > 0.25 && !airborne ? 1 : 0) - moving) * (1 - Math.exp(-9 * dt)); air += ((airborne ? 1 : 0) - air) * (1 - Math.exp(-12 * dt));
        run += (smooth((v - 2.4) / 1.6) - run) * (1 - Math.exp(-8 * dt));
        if (!airborne) phase = (phase + v * dt / GAIT.cycle(v)) % 1;
        place(c.x, c.y + c.jumpY, c.z, h);
        const m = smooth(moving), a = smooth(air), R = run * m, angle = phase * 2 * Math.PI;
        const duty = GAIT.duty(v, dirX, dirZ), weight = -Math.cos(2 * angle - duty * 2 * Math.PI);
        bob = c.jumpY > 0 ? 0 : m * weight * (0.009 + 0.006 * run);
        const eyeY = eyeHeight == null ? c.rig.position.y - (c.y + c.jumpY) : eyeHeight + bob;
        // Stand tall at rest. Keeping the running crouch at a stop brings both
        // knees so far forward they cover the shoes when looking down.
        const downLook = smooth(-c.pitch / 1.25);
        const hip = HIP_Y + 0.043 * (1 - m) - 0.038 * m - 0.016 * R + m * (0.012 + 0.01 * run) * weight - 0.03 * a;
        // Incline the neck as the head turns down. Only the upper body follows
        // the gaze. The heels and hips must not slide when the player looks up.
        pelvis.set(-0.014 * m * Math.sin(angle + 0.55 * run), hip, 0.219 + 0.027 * R);
        neck.set(0, eyeY - 0.2 - 0.02 * downLook, 0.135 - 0.06 * R + (0.135 + 0.027 * R) * downLook);
        const forward = Math.max(0, -dirZ), stride = duty * GAIT.cycle(v), movement = m * (1 - a);
        const width = STANCE_X + Math.abs(dirX) * stride * 0.5 * movement;
        const base = REST_Z + (pelvis.z + 0.025 - REST_Z) * m;
        for (let s = 0; s < 2; s++) {
            const sx = s ? 1 : -1, f = feet[s]; footAt((phase + s * 0.5) % 1, v, fa, duty, dirX);
            const tilt = fa.tilt * m * forward * (1 - a) - 0.45 * a, down = Math.max(0, -tilt);
            const yaw = sx * (0.16 - 0.135 * m), sin = Math.sin(yaw), cos = Math.cos(yaw);
            const roll = FIGURE.ball * (1 - Math.cos(down));
            // Centre flat steps under the hips. The leading shoe reaches out
            // and the trailing shoe closes the gap without crossing the other.
            const centred = fa.ground + (0.5 - GAIT.ahead) * stride;
            const hx = sx * width + dirX * centred * movement + sin * roll;
            const hz = base + dirZ * (dirZ > 0 ? centred : fa.ground) * movement - cos * roll;
            const y = fa.lift * movement * (0.6 + 0.4 * forward) + FIGURE.ball * Math.sin(down) + 0.1 * a;
            f.dir.set(sin * Math.cos(tilt), Math.sin(tilt), -cos * Math.cos(tilt));
            f.up.set(-sin * Math.sin(tilt), Math.cos(tilt), cos * Math.sin(tilt));
            f.flex = fa.flex * m * forward * (1 - a);
            f.heel.set(hx, y, hz); f.knee.set(sx * 0.12, 0.25, -1);
        }
        // A continuous shoulder sweep, with the elbow trailing the stride.
        const amp = m * Math.min(1, v / 1.7) * (0.4 + 0.6 * forward);
        const sweep = Math.cos(angle + 0.32 * run);
        const turn = amp * (0.058 + 0.088 * R) * sweep;
        fig.pose({ pelvis, neck, right, feet, turn });
        for (let s = 0; s < 2; s++) {
            const sign = (s ? 1 : -1) * amp, f = sign * sweep;
            const swing = (0.29 * f + 0.04 * downLook) * (1 - R) + (0.42 * f - 0.24) * R + 0.15 * a;
            const bend = (0.34 + 0.32 * Math.max(0, f)) * (1 - R) + (1.46 + 0.23 * sign * Math.cos(angle)) * R + 0.5 * a;
            arm(s, swing, bend, 0.15 + 0.14 * R + 0.3 * a, 0.025 + R * (0.36 + 0.17 * f), 0.4 + 0.59 * R, R);
        }
        c.carryPose?.(hands, fig, eyeY, c.pitch, R, angle);
        hands.write(); show(c, null); keep = 0;
        return !c.jumpY && v > 0.5 && (previous < 0.5) !== (phase < 0.5);
    };
    const skate = (dt, o) => {
        skateT += dt; keep = 2;
        if (o.down > 0.25) { group.visible = false; return; }
        const pushing = Math.abs(o.push) > 0.15 ? 1 : 0;
        stroke += (pushing - stroke) * (1 - Math.exp(-6 * dt)); if (pushing) glide = (glide + dt * 0.62) % 1; // one push with each foot in about 1.6 s
        place(o.x, o.y, o.z, o.heading);
        const k = smooth(stroke), back = o.push < -0.15 ? 1 : 0;
        torso(1.62, o.pitch, 0.88 - 0.02 * k, 0.5);
        for (let s = 0; s < 2; s++) {
            const sx = s ? 1 : -1, f = feet[s], p = (glide + s * 0.5) % 1;
            f.flex = 0;
            // push: the foot goes out to the side and back with its toe turned out, then comes in under the hips and glides
            const out = p < 0.45 ? Math.sin(Math.PI * p / 0.45) : 0, lift = p > 0.45 && p < 0.7 ? Math.sin(Math.PI * (p - 0.45) / 0.25) : 0, e = out * k * (1 - back);
            const turn = sx * (0.12 + 0.5 * e) + (back ? -sx * 0.45 * k : 0), tilt = -0.2 * lift * k;
            f.dir.set(Math.sin(turn), Math.sin(tilt), -Math.cos(turn) * Math.cos(tilt)).normalize(); f.up.set(-sx * 0.1 * e, 1, 0).normalize();
            f.heel.set(sx * (0.11 + 0.2 * e) + (back ? sx * 0.1 * k * out : 0), FIGURE.blade + 0.06 * lift * k, -0.1 + 0.32 * e + 0.03 * sx * (1 - k));
            f.knee.set(sx * (0.2 + 0.25 * e), 0.2, -1);
        }
        fig.pose({ pelvis, neck, right, feet, blades: true });
        const sw = Math.sin(glide * 2 * Math.PI) * k;
        for (let s = 0; s < 2; s++) { const sx = s ? 1 : -1; arm(s, 0.25 + sx * sw * 0.2, 0.45, 0.35, 0, 0.3, 0.2); }
        hands.write(); show(null, o.rig);
    };
    // a hand closed round a tube (an oar's handle, a paddle's shaft): `at` = a point on the tube's axis, `axis` its direction
    // (both in the body's space), the back of the hand up, the knuckles away from the body, the thumb toward the middle
    const gripTube = (side, at, axis, tube) => {
        const q = hands.pose[side], sx = side ? 1 : -1;
        q.grip = -1; q.spread = -1; q.curl = 1; q.tube = tube; q.thumb = -1; q.tuck = 0; q.pinch = -1; q.pinchAt = 0; q.along = 0; q.bowY = 0; q.bowZ = 0; q.slant = 0; q.point = 0;
        for (let k = 0; k < 3; k++) q.bend[k] = MAX_BEND[k]; q.fingers.fill(1); // (the fingers close until they lie on the tube)
        q.x.copy(axis).normalize(); if (q.x.x < 0) q.x.negate();
        q.y.set(0, 1, -0.15).addScaledVector(q.x, -q.x.y + 0.15 * q.x.z).normalize(); q.z.crossVectors(q.x, q.y); q.x.crossVectors(q.y, q.z);
        q.o.copy(at).addScaledVector(q.y, tube);
        q.shoulder.copy(fig.shoulder[side]); q.elbow.set(sx * 0.4, q.o.y - 0.15, q.o.z + 0.35);
        hands.wrist(q, wr2, side); jointElbow(q, wr2, 0.06);
    };
    // a relaxed hand lying on the thigh, palm down, the fingers toward the knee
    const onThigh = (side, at) => {
        const q = hands.pose[side], sx = side ? 1 : -1;
        q.grip = 0; q.spread = 0.06; q.curl = 0.4; q.tube = 0.03; q.thumb = 0; q.tuck = 0.5; q.pinch = -1; q.pinchAt = 0; q.along = 0; q.bowY = 0; q.bowZ = 0; q.slant = 0; q.point = 1;
        for (let k = 0; k < 3; k++) q.bend[k] = [0.25, 0.45, 0.2][k]; for (let k = 0; k < 4; k++) q.fingers[k] = SHARE[0][k];
        q.y.set(sx * 0.25, 1, 0).normalize(); back.set(-sx * 0.15, 0, 1); q.z.copy(back).addScaledVector(q.y, -back.dot(q.y)).normalize(); q.x.crossVectors(q.y, q.z);
        q.o.copy(at); q.shoulder.copy(fig.shoulder[side]); q.elbow.set(sx * 0.3, at.y + 0.05, at.z + 0.35);
        hands.wrist(q, wr2, side); jointElbow(q, wr2, 0.02);
    };
    const _inv = new THREE.Matrix4(), gripAt = [V(), V()], gripAxis = [V(), V()], seatTo = V();
    /**
     * sit(dt, o): seated, the eye at the rig. o = { x, y, z: the floor under the hips, heading: the way the body faces,
     * seat: the seat's height above the floor (0: on the floor, legs out), pitch, rig, otherRoot, grips: null (hands on the
     * thighs) or two { at, axis (world), tube } (each hand takes the one on its side) }. Hidden again by idle() once nobody calls it.
     */
    const sit = (dt, o) => {
        keep = 2; place(o.x, o.y, o.z, o.heading);
        const eyeY = o.rig.position.y - o.y, floor = o.seat < 0.15, hipY = o.seat + 0.1;
        pelvis.set(0, hipY, 0.12); neck.set(0, Math.max(hipY + 0.45, eyeY - 0.2), 0.1 + 0.08 * smooth(-o.pitch / 1.2));
        for (let s = 0; s < 2; s++) {
            const sx = s ? 1 : -1, f = feet[s];
            f.flex = 0;
            if (floor) { f.heel.set(sx * 0.13, 0, -0.68); f.dir.set(sx * 0.15, 0.75, -0.65).normalize(); f.up.set(0, 0.65, 0.75).normalize(); f.knee.set(sx * 0.15, 1, -0.4); }
            else { f.heel.set(sx * 0.14, 0, -0.42); f.dir.set(sx * 0.08, 0, -1).normalize(); f.up.set(0, 1, 0); f.knee.set(sx * 0.1, 0.3, -1); }
        }
        fig.pose({ pelvis, neck, right, feet });
        group.updateMatrixWorld(true);
        const G = o.grips;
        if (G) for (let s = 0; s < 2; s++) group.worldToLocal(gripAt[s].copy(G[s].at));
        const swap = G && gripAt[0].x > gripAt[1].x; // each hand takes the grip on its own side, whichever way the caller listed them
        if (swap) { seatTo.copy(gripAt[0]); gripAt[0].copy(gripAt[1]); gripAt[1].copy(seatTo); }
        for (let s = 0; s < 2; s++) {
            const g = G?.[swap ? 1 - s : s];
            if (g) { seatTo.copy(g.axis).transformDirection(_inv.copy(group.matrixWorld).invert()); gripTube(s, gripAt[s], seatTo, g.tube); }
            else onThigh(s, gripAt[s].set((s ? 1 : -1) * 0.13, hipY + 0.1, floor ? -0.3 : -0.24));
        }
        hands.write(); show(null, o.otherRoot || o.rig);
    };
    const idle = () => { if (keep > 0) { keep--; return; } group.visible = false; };
    return { group, step, skate, sit, idle, reset, get bob() { return bob; }, feet, fig, hands, get phase() { return phase; }, get triangles() { return fig.triangles + hands.triangles; } };
}
