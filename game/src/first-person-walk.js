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
    duty: (v) => 0.55 - 0.25 * Math.max(0, Math.min(1, (v - 2.2) / 1.6)),
    ahead: 0.36, lift: (v) => 0.06 + 0.17 * Math.max(0, Math.min(1, (v - 2) / 2.5)),
};
const HIP_Y = 0.9, STANCE_X = 0.1, REST_Z = 0.1; // the hips above the ground; a foot's distance from the middle; the heels behind the eye when standing
const smooth = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
/** names of first-person rigs a visit shows for itself: `arms` hide the walk arms, `body` hides the whole body */
const OTHER = { arms: new Set(['held-hands', 'fish-catch-hands']), body: new Set(['first-person-limbs']) };

/**
 * where a foot is in its cycle → out { z: the heel's place ahead (−) or behind (+) of the hips' line along the way
 * walked, y: the heel above the ground, tilt: toes up (+) or down (−), rad }. p = the foot's phase 0 … 1 (0 = it
 * lands), v = ground speed (m/s). While it stands, the point of the sole on the ground moves back exactly as fast as
 * the walker moves forward (no sliding): first the heel, then, as the foot rolls onto its toes, the ball.
 */
export function footAt(p, v, out = {}) {
    const L = GAIT.cycle(v), duty = GAIT.duty(v), travel = duty * L, f = GAIT.ahead * travel, b = travel - f;
    let c, tilt, lift = 0;
    if (p < duty) { const q = p / duty; c = f - travel * q; tilt = q < 0.18 ? 0.3 * (1 - q / 0.18) : q > 0.5 ? -0.95 * smooth((q - 0.5) / 0.5) : 0; }
    else { const q = (p - duty) / (1 - duty), e = smooth(q); c = -b + travel * e; tilt = -0.95 + 1.25 * e; lift = GAIT.lift(v) * Math.sin(Math.PI * q) * (1 - 0.35 * q); }
    const down = Math.max(0, -tilt); // toes down: the foot turns about its ball, which stays where it is
    out.z = -(c + FIGURE.ball * (1 - Math.cos(down))); out.y = lift + FIGURE.ball * Math.sin(down); out.tilt = tilt; out.ground = c;
    return out;
}

/**
 * makeWalkBody() → { group, step(dt, walker), skate(dt, o), idle(), feet }.
 * step(dt, walker): walker = { x, y, z, jumpY, heading, pitch, vx, vz, vel, rig, camera } (a walker in control).
 * skate(dt, { x, y, z, heading, speed, push, pitch, down }): on the ice at y, push −1 … 1 = the stroke asked for, down
 * 0 … 1 = fallen. idle(): the walker is not in control this frame (hides the body unless skate() posed it).
 */
export function makeWalkBody() {
    const fig = makeFigure({ name: 'walker-body' }), hands = new FirstPersonHands(handsMaterial(), { name: 'walker-hands' });
    const group = new THREE.Group(); group.name = 'first-person-walk'; group.add(fig.mesh, hands.mesh); group.visible = false;
    const V = () => new THREE.Vector3(), pelvis = V(), neck = V(), right = new THREE.Vector3(1, 0, 0), wr = V(), zr = V(), zw = V();
    const feet = [0, 1].map(() => ({ heel: V(), dir: V(), up: V(), knee: V() })), fa = {};
    let phase = 0, moving = 0, air = 0, run = 0, dirX = 0, dirZ = -1, skateT = 0, keep = 0, glide = 0, stroke = 0;
    const others = (root) => { let arms = false, body = false; root?.traverse((o) => { if (!o.visible || !o.name) return; if (OTHER.arms.has(o.name)) arms = true; else if (OTHER.body.has(o.name)) body = true; }); return body ? 2 : arms ? 1 : 0; };
    const place = (x, y, z, heading) => { group.position.set(x, y, z); group.rotation.set(0, heading, 0); };
    const torso = (eyeY, pitch, hipY, lean) => {
        const nod = Math.max(0, Math.min(1, -pitch / 1.2));
        pelvis.set(0, hipY, 0.05 + 0.05 * lean + 0.12 * nod * nod); // (looking down at the feet the hips go back a little, as a person's do)
        neck.set(0, eyeY - 0.2 - 0.02 * nod, 0.1 + 0.1 * nod * nod - 0.06 * lean); // (the eyes are ahead of and above the top of the chest; a head that looks down comes forward of it)
    };
    const arm = (side, x, y, z, swing, bent, out) => {
        const q = hands.pose[side], sx = side ? 1 : -1;
        q.grip = -1; q.spread = -1; q.bend = null; q.fingers = null; q.tuck = 0; q.along = 0; q.bowY = 0; q.bowZ = 0; q.thumb = -1; q.pinch = -1; q.pinchAt = 0;
        q.o.set(sx * x, y, z); q.curl = 0.55 + 0.4 * bent; q.tube = 0.03;
        // hanging: the wrist above the hand, the palm toward the thigh; bent (running): the forearm level, the hand ahead of the elbow
        q.elbow.set(sx * (0.3 + out - 0.04 * bent), y + 0.25 - 0.5 * bent, z + 0.35 + 0.05 * bent); // (a bent arm's elbow is down and back, by the ribs)
        zr.set(sx * (0.06 + out), 1, 0.12 + swing * 1.2).normalize(); zw.subVectors(q.elbow, q.o).normalize(); q.z.copy(zr).lerp(zw, bent).normalize(); // (the hand in line with its forearm)
        q.y.set(sx * (0.5 + 0.5 * bent), 0, -0.85 * (1 - bent)); q.y.addScaledVector(q.z, -q.y.dot(q.z)).normalize(); // (a hanging hand's back faces forward and out, its thumb toward the thigh) q.x.crossVectors(q.y, q.z);
        q.shoulder.copy(fig.shoulder[side]);
        hands.wrist(q, wr, side); jointElbow(q, wr, 0.02);
    };
    const show = (c, otherRoot) => {
        const o = Math.max(others(c?.rig), others(otherRoot));
        fig.mesh.visible = o < 2; hands.mesh.visible = o < 1; group.visible = true;
    };
    const step = (dt, c) => {
        if (c.camera && c.camera.parent !== c.rig) { group.visible = false; return; }
        const v = c.vel || 0, h = c.heading, sh = Math.sin(h), ch = Math.cos(h), lvx = c.vx * ch - c.vz * sh, lvz = c.vx * sh + c.vz * ch, want = Math.hypot(lvx, lvz);
        if (want > 0.2 && v > 0.2) { const k = 1 - Math.exp(-10 * dt); dirX += (lvx / want - dirX) * k; dirZ += (lvz / want - dirZ) * k; const l = Math.hypot(dirX, dirZ) || 1; dirX /= l; dirZ /= l; }
        const airborne = c.jumpY > 0.02;
        moving += ((v > 0.25 && !airborne ? 1 : 0) - moving) * (1 - Math.exp(-9 * dt)); air += ((airborne ? 1 : 0) - air) * (1 - Math.exp(-12 * dt));
        run += (smooth((v - 2.4) / 1.6) - run) * (1 - Math.exp(-8 * dt));
        if (!airborne) phase = (phase + v * dt / GAIT.cycle(v)) % 1;
        place(c.x, c.y + c.jumpY, c.z, h);
        const m = smooth(moving), a = smooth(air), eyeY = c.rig.position.y - (c.y + c.jumpY);
        torso(eyeY, c.pitch, HIP_Y - 0.025 * run + 0.012 * m * Math.cos(phase * 4 * Math.PI) - 0.03 * a, run * m);
        for (let s = 0; s < 2; s++) {
            const sx = s ? 1 : -1, f = feet[s]; footAt((phase + s * 0.5) % 1, v, fa);
            // along the way walked (forward, back or sideways), blended with standing and with hanging in a jump
            let along = -fa.z * m, y = fa.y * m, tilt = fa.tilt * m;
            y += a * (0.1 - y); tilt += a * (-0.45 - tilt); along *= 1 - 0.6 * a;
            const hx = sx * STANCE_X + dirX * along, hz = REST_Z * (1 - m * 0.6) + dirZ * along;
            f.dir.set(sx * 0.1 * (1 - m * 0.5), Math.sin(tilt), -Math.cos(tilt)).normalize(); f.up.set(0, Math.cos(tilt), Math.sin(tilt));
            f.heel.set(hx, y, hz); f.knee.set(sx * 0.12, 0.25, -1);
        }
        fig.pose({ pelvis, neck, right, feet });
        // the arms: at the sides, swinging against the legs; up and bent when running
        const sw = Math.sin(phase * 2 * Math.PI) * m;
        for (let s = 0; s < 2; s++) { const sx = s ? 1 : -1, swing = sx * sw * 0.13 * (dirZ < 0.3 ? 1 : 0.4);
            arm(s, 0.25 - 0.05 * run, 0.8 + 0.33 * run + 0.05 * a, 0.03 - 0.27 * run - swing, swing, run * m, 0.08 * a); }
        hands.write(); show(c, null); keep = 0;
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
            // push: the foot goes out to the side and back with its toe turned out, then comes in under the hips and glides
            const out = p < 0.45 ? Math.sin(Math.PI * p / 0.45) : 0, lift = p > 0.45 && p < 0.7 ? Math.sin(Math.PI * (p - 0.45) / 0.25) : 0, e = out * k * (1 - back);
            const turn = sx * (0.12 + 0.5 * e) + (back ? -sx * 0.45 * k : 0), tilt = -0.2 * lift * k;
            f.dir.set(Math.sin(turn), Math.sin(tilt), -Math.cos(turn) * Math.cos(tilt)).normalize(); f.up.set(-sx * 0.1 * e, 1, 0).normalize();
            f.heel.set(sx * (0.11 + 0.2 * e) + (back ? sx * 0.1 * k * out : 0), FIGURE.blade + 0.06 * lift * k, -0.1 + 0.32 * e + 0.03 * sx * (1 - k));
            f.knee.set(sx * (0.2 + 0.25 * e), 0.2, -1);
        }
        fig.pose({ pelvis, neck, right, feet, blades: true });
        const sw = Math.sin(glide * 2 * Math.PI) * k;
        for (let s = 0; s < 2; s++) { const sx = s ? 1 : -1; arm(s, 0.36, 0.86, -0.1 - sx * sw * 0.1, sx * sw * 0.1, 0.35, 0.2); }
        hands.write(); show(null, o.rig);
    };
    const idle = () => { if (keep > 0) { keep--; return; } group.visible = false; };
    return { group, step, skate, idle, feet, fig, hands, get phase() { return phase; }, get triangles() { return fig.triangles + hands.triangles; } };
}
