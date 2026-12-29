// ============================================================================
//  The Fremont Troll's sculpt and the parts of it that move.
//  Modelled in 3-D from public descriptions and dimensions (R15.7: no photo textures; the artists are credited on the
//  plaque): head, shoulders and two hands rising from the ground, the viewer-left hand splayed flat, the viewer-right
//  hand on a Volkswagen Beetle, one hubcap eye, the other under the hair.
//
//  The movement is a fantasy the owner asked for (a real troll is 2 tons of ferro-cement that has never moved): it is
//  kept slow and small, and every moving piece is a rigid block that turns about a joint buried in the piece next to
//  it, so nothing stretches and no gap opens:
//   • the eight finger segments and the thumb of the open hand (hinges at the knuckles, ball ends inside the palm);
//   • the right arm from the elbow down (forearm, the hand on the car, its four fingers) together with the Beetle;
//   • the left shoulder with the upper arm (turns about the elbow; the rest of him stays whole beneath it);
//   • a concrete eyelid that turns down from under the brow, and the hubcap in its socket.
//  Troll-local frame: origin at the base centre, +z toward the viewer (south), +x the viewer's right, y up.
//  rig.to.<channel> is where a part should go; rig.update(dt) takes it there on a damped spring.
// ============================================================================
import * as THREE from '../../../vendor/three.module.min.js';
import { GeoBatch, clamp, canvas, canvasTexture } from '../kit.js';
import { meshSDF, sdfHeightmap, sdEllipsoid, sdCapsule, sdSphere, sdBox, smin, smax, noise3, fbm3 } from '../sdf.js';

/** places on him (troll-local metres) */
export const TROLL = {
    hairCenter: [0.15, 4.36, -0.12],
    eye: [0.64, 4.3, 1.3], lid: [0.64, 4.3, 1.06], mouth: [0.15, 3.3, 1.7], nostril: [0.15, 3.52, 1.95], headTop: [0.15, 5.74, -0.1],
    palm: [-3.42, 0.87, 2.42], elbowL: [-3.3, 1.2, 0.7], shoulderL: [-2.0, 2.45, -0.55], elbowR: [3.7, 2.4, 0.35], wristR: [3.0, 2.0, 1.95],
    beetle: { x: 3.3, y: 0.04, z: 1.7, yaw: 0.32, pitch: -0.05 },
    /** in the Beetle's own frame (front +z, the driver's side +x): the eye of someone in what is left of the driver's seat */
    seat: [0.3, 1.22, -0.46], wheel: [0.3, 0.93, 0.12], glovebox: [-0.3, 0.86, 0.3],
};
// The crown is uneven, with hair reaching 5.86 m. The mesher needs at
// least one complete row of exterior samples above it to close the shell.
export const TROLL_BODY_GRID = { min: [-5, -.25, -4.1], max: [4.9, 6, 3.9], cell: .07 };
export const TROLL_WALK_GRID = { min: [-5.4, -.2, -4.1], max: [4.9, 5.9, 5], cell: .2, step: .06 };
/** how far each part goes at 1 (rad) */
export const REACH = { shrug: 0.17, lift: 0.085, grip: 0.1, tap: 0.5, curl0: 0.2, curl1: 0.36, thumb: 0.3, lid: 2.22 };
const FL = [[-4.3, -0.55], [-3.68, -0.24], [-3.08, 0.06], [-2.52, 0.34]].map(([xb, dx]) => ({ k1: [xb + dx * 0.15, 0.55, 3.0], k2: [xb + dx * 0.55, 0.55, 3.8], k3: [xb + dx, 0.24, 4.55] }));
const FR = [2.02, 2.48, 2.94, 3.4].map((xf) => ({ k1: [xf, 1.82, 2.74], k2: [xf + 0.04, 1.36, 3.1], k3: [xf + 0.08, 0.88, 3.22] }));
const THUMB_L = [[-2.75, 0.42, 2.25], [-2.1, 0.36, 2.75], [-1.62, 0.17, 3.12]];
/** the finger of the hand on the car that drums (the one nearest the middle of the bonnet) */
export const DRUM_FINGER = 3;

// ============================================================================
//  SDF sculpt
// ============================================================================
export function trollSDF() {
    const E = sdEllipsoid, C = sdCapsule, S = sdSphere;
    const hairStrand = (x, y, z) => { const w = noise3(x * 1.1, y * 0.45, z * 1.1) * 1.8; return 0.65 * noise3(x * 5.2 + w, y * 0.9, z * 5.2 - w) + 0.35 * noise3(x * 11 - w, y * 1.6, z * 11 + w); };
    // bounding-sphere gate: a group is evaluated only when it can affect the result (no creases at gate borders)
    const far = (x, y, z, cx, cy, cz, R, d) => { const dx = x - cx, dy = y - cy, dz = z - cz; return Math.sqrt(dx * dx + dy * dy + dz * dz) - R > d + 0.7; };
    const knob = (h, x, y, z) => (h < 0.3 ? h - 0.03 * noise3(x * 6, y * 6, z * 6) : h); // knobbly ferro-cement
    // head: skull + face, brow, cheeks, nose, lips
    const head = (x, y, z) => {
        if (far(x, y, z, 0.15, 4.0, 0.6, 2.2, 0.8)) return 1e9;
        let h = E(x, y, z, 0.15, 4.08, 0.12, 1.34, 1.42, 1.2);
        h = smin(h, E(x, y, z, 0.18, 3.78, 0.7, 1.08, 1.0, 0.75), 0.3);
        h = smin(h, C(x, y, z, -0.75, 4.55, 0.98, 0.95, 4.58, 0.98, 0.21), 0.18);
        h = smin(h, S(x, y, z, -0.62, 3.72, 1.05, 0.42), 0.2);
        h = smin(h, S(x, y, z, 0.88, 3.72, 1.05, 0.42), 0.2);
        h = smax(h, -S(x, y, z, -0.45, 4.3, 1.2, 0.2), 0.08);
        h = smax(h, -S(x, y, z, 0.64, 4.3, 1.24, 0.24), 0.08);
        let n = C(x, y, z, 0.14, 4.38, 1.18, 0.15, 3.8, 1.82, 0.2, 0.27); // nose: long drooping bulb
        n = smin(n, S(x, y, z, 0.15, 3.66, 1.9, 0.36), 0.18);
        n = smin(n, S(x, y, z, -0.14, 3.6, 1.72, 0.2), 0.1);
        n = smin(n, S(x, y, z, 0.45, 3.6, 1.72, 0.2), 0.1);
        h = smin(h, n, 0.12);
        h = smin(h, C(x, y, z, -0.38, 3.12, 1.24, 0.66, 3.12, 1.24, 0.13), 0.1); // lips + mouth groove
        h = smax(h, -C(x, y, z, -0.32, 3.25, 1.39, 0.6, 3.25, 1.39, 0.055), 0.04);
        return h;
    };
    // viewer-left hand (the troll's right), the open one: the palm with a socket bump for every knuckle
    const palmL = (x, y, z) => {
        if (far(x, y, z, -3.3, 0.5, 2.6, 1.9, 0.8)) return 1e9;
        let h = E(x, y, z, -3.42, 0.45, 2.42, 0.98, 0.42, 0.82);
        for (const f of FL) h = smin(h, S(x, y, z, ...f.k1, 0.3), 0.12);
        h = smin(h, S(x, y, z, ...THUMB_L[0], 0.27), 0.12);
        return knob(h, x, y, z);
    };
    /** a finger of the open hand: seg 0 knuckle → middle joint, seg 1 middle joint → tip; each ends in a ball */
    const fingerL = (i, seg) => { const { k1, k2, k3 } = FL[i];
        return seg === 0
            ? (x, y, z) => { let f = C(x, y, z, ...k1, ...k2, 0.3, 0.27); f = smin(f, S(x, y, z, ...k2, 0.31), 0.08); f = smin(f, S(x, y, z, ...k1, 0.32), 0.08); return knob(f, x, y, z); }
            : (x, y, z) => { let f = C(x, y, z, ...k2, ...k3, 0.27, 0.23); f = smin(f, S(x, y, z, ...k2, 0.3), 0.08); f = smin(f, S(x, y, z, k3[0], 0.25, k3[2], 0.23), 0.06); return knob(f, x, y, z); }; };
    const thumbL = (x, y, z) => { let t = C(x, y, z, ...THUMB_L[0], ...THUMB_L[1], 0.27, 0.24); t = smin(t, C(x, y, z, ...THUMB_L[1], ...THUMB_L[2], 0.24, 0.2), 0.08); return knob(t, x, y, z); };
    // viewer-right hand (the troll's left) on the Beetle: the back of the hand with its thumb and knuckle balls
    const handR = (x, y, z) => {
        let h = E(x, y, z, 2.78, 1.86, 2.3, 0.9, 0.42, 0.56);
        h = smin(h, C(x, y, z, 3.55, 1.86, 1.95, 4.0, 1.5, 2.3, 0.29, 0.25), 0.12);
        for (const f of FR) h = smin(h, S(x, y, z, ...f.k1, 0.26), 0.06);
        return knob(h, x, y, z);
    };
    const fingerR = (i) => { const { k1, k2, k3 } = FR[i];
        return (x, y, z) => { let f = C(x, y, z, ...k1, ...k2, 0.25, 0.235); f = Math.min(f, C(x, y, z, ...k2, ...k3, 0.235, 0.205)); f = smin(f, S(x, y, z, ...k2, 0.26), 0.05); f = smin(f, S(x, y, z, ...k1, 0.27), 0.05); return knob(f, x, y, z); }; };
    const [hairX, hairY, hairZ] = TROLL.hairCenter;
    const hair = (x, y, z) => {
        // body mass rising from the ground: torso, shoulders, neck
        let d = E(x, y, z, 0.1, 1.15, -1.05, 3.25, 2.45, 2.45);
        d = smin(d, E(x, y, z, -2.1, 2.3, -0.4, 1.55, 1.25, 1.45), 0.5);
        d = smin(d, E(x, y, z, 2.25, 2.5, -0.5, 1.55, 1.25, 1.5), 0.5);
        d = smin(d, E(x, y, z, 0.15, 3.2, -0.62, 1.95, 1.6, 1.6), 0.5);
        // hair cap over the skull (face carved out) + side locks + fringe over the left eye
        if (!far(x, y, z, 0.15, 3.7, 0.0, 3.1, d)) {
            let hc = E(x, y, z, hairX, hairY, hairZ, 1.52, 1.42, 1.45);
            hc = smax(hc, -E(x, y, z, 0.28, 3.86, 1.36, 1.0, 1.18, 1.12), 0.15);
            hc = smin(hc, C(x, y, z, -1.22, 4.4, 0.3, -1.65, 1.9, 0.62, 0.48, 0.62), 0.3);
            hc = smin(hc, C(x, y, z, 1.45, 4.4, 0.3, 1.85, 1.9, 0.6, 0.48, 0.62), 0.3);
            hc = smin(hc, C(x, y, z, -0.1, 5.05, 0.75, -0.72, 4.02, 1.3, 0.32, 0.26), 0.25);
            d = smin(d, hc, 0.3);
        }
        // moustache + beard flowing down the chest to the ground
        if (!far(x, y, z, 0.15, 2.0, 1.1, 2.4, d)) {
            let b = C(x, y, z, 0.15, 3.36, 1.42, -0.72, 2.9, 1.22, 0.17, 0.2);
            b = smin(b, C(x, y, z, 0.15, 3.36, 1.42, 0.98, 2.9, 1.22, 0.17, 0.2), 0.1);
            b = smin(b, E(x, y, z, 0.15, 2.45, 0.98, 1.0, 1.05, 0.6), 0.2);
            b = smin(b, C(x, y, z, 0.15, 2.5, 1.12, 0.22, 0.45, 1.55, 0.78, 0.52), 0.35);
            d = smin(d, b, 0.25);
        }
        // arms (hair flows over them)
        { let a = C(x, y, z, -2.3, 2.55, -0.35, -3.3, 1.2, 0.7, 0.78, 0.62);
            a = smin(a, C(x, y, z, -3.3, 1.2, 0.7, -3.48, 0.55, 2.0, 0.62, 0.5), 0.25);
            d = smin(d, a, 0.35); }
        { let a = C(x, y, z, 2.4, 2.8, -0.6, 3.7, 2.4, 0.35, 0.8, 0.68);
            a = smin(a, C(x, y, z, 3.7, 2.4, 0.35, 3.0, 2.0, 1.95, 0.66, 0.55), 0.25);
            d = smin(d, a, 0.35); }
        // strands: vertical grooves + lumpy ferro-cement
        return d - 0.085 * hairStrand(x, y, z) - 0.02;
    };
    // the Beetle (its own frame: front +z), under the right hand, nose slightly down, rear buried under the arm / body
    const BP = TROLL.beetle;
    const cy = Math.cos(BP.yaw), sy = Math.sin(BP.yaw), cp = Math.cos(BP.pitch), sp = Math.sin(BP.pitch);
    const toBeetle = (x, y, z) => {
        const dx = x - BP.x, dy = y - BP.y, dz = z - BP.z;
        const lx = dx * cy - dz * sy, lz0 = dx * sy + dz * cy;
        return [lx, dy * cp - lz0 * sp, dy * sp + lz0 * cp];
    };
    const fromBeetle = (lx, ly, lz) => { const dy = ly * cp + lz * sp, lz0 = -ly * sp + lz * cp; return [BP.x + lx * cy + lz0 * sy, BP.y + dy, BP.z - lx * sy + lz0 * cy]; };
    const beetle = (x, y, z) => {
        const [lx, ly, lz] = toBeetle(x, y, z);
        // body: rounded dome, slab sides; cabin; front fenders with headlights; rear fenders; bumper; front wheel
        let d = E(lx, ly, lz, 0, 0.72, -0.1, 0.78, 0.62, 2.02);
        d = smax(d, Math.abs(lx) - 0.7, 0.12);
        d = smin(d, E(lx, ly, lz, 0, 1.1, -0.42, 0.6, 0.47, 1.05), 0.22);
        d = smax(d, -sdBox(lx, ly, lz, 0, 1.24, 0.48, 0.48, 0.2, 0.06, 0.02), 0.03); // windscreen recess
        for (const s of [-1, 1]) {
            d = smin(d, E(lx, ly, lz, s * 0.6, 0.6, 1.2, 0.27, 0.37, 0.72), 0.2);
            d = smin(d, E(lx, ly, lz, s * 0.6, 0.6, -1.3, 0.28, 0.38, 0.66), 0.2);
        }
        d = smax(d, -C(lx, ly, lz, 0, 1.02, 0.62, 0, 0.66, 1.92, 0.025), 0.02); // trunk-lid seam
        d = smax(d, -C(lx, ly, lz, -0.5, 1.0, 0.6, 0.5, 1.0, 0.6, 0.02), 0.02);
        d = smax(d, -(ly - 0.26), 0.05); // flat floor pan
        d = Math.min(d, C(lx, ly, lz, -0.72, 0.33, 1.2, -0.62, 0.33, 1.2, 0.31));
        d = Math.min(d, C(lx, ly, lz, 0.62, 0.33, 1.2, 0.72, 0.33, 1.2, 0.31));
        return d - 0.008 * noise3(lx * 7, ly * 7, lz * 7);
    };
    const skin = (x, y, z) => Math.min(head(x, y, z), palmL(x, y, z));
    /** everything of him that never moves: head, hair, torso, both arms to the wrist, the open palm */
    const body = (x, y, z) => smin(skin(x, y, z), hair(x, y, z), 0.22);
    // the two blocks that ride on the body: the same surface inside a rounded region, a finger's width proud of it
    const regionS = (x, y, z) => C(x, y, z, ...TROLL.elbowL, ...TROLL.shoulderL, 0.92, 1.36);
    const shoulderL = (x, y, z) => smax(body(x, y, z), regionS(x, y, z), 0.08) - 0.02;
    const regionF = (x, y, z) => C(x, y, z, ...TROLL.elbowR, ...TROLL.wristR, 0.86, 0.8);
    const forearmR = (x, y, z) => smax(body(x, y, z), regionF(x, y, z), 0.06) - 0.02;
    const fl = FL.map((_, i) => [fingerL(i, 0), fingerL(i, 1)]), fr = FR.map((_, i) => fingerR(i));
    /** the whole sculpture at rest (what the walker stands on, and what shades every part) */
    const rest = (x, y, z) => {
        let d = Math.min(body(x, y, z), beetle(x, y, z));
        if (!far(x, y, z, -3.3, 0.5, 3.4, 2.4, d)) { for (const f of fl) d = Math.min(d, f[0](x, y, z), f[1](x, y, z)); d = Math.min(d, thumbL(x, y, z)); }
        if (!far(x, y, z, 2.9, 1.4, 2.7, 2.1, d)) { d = Math.min(d, handR(x, y, z)); for (const f of fr) d = Math.min(d, f(x, y, z)); }
        return d;
    };
    return { sdf: rest, rest, body, skin, hair, head, palmL, thumbL, handR, fingerL: fl, fingerR: fr, shoulderL, forearmR, beetle, hairStrand, BP, toBeetle, fromBeetle };
}

// ---------------------------------------------------------------------------------------------------- colours
function trollColours(T) {
    const lit = new THREE.Color('#c9c6bd'), mid = new THREE.Color('#aeaba3'), shadow = new THREE.Color('#84847f'), patch = new THREE.Color('#9aa2ae'), dirt = new THREE.Color('#8a7058');
    const bee = new THREE.Color('#b4b9c0'), beeShadow = new THREE.Color('#878d94'), chalk = new THREE.Color('#d8d6cf'), rust = new THREE.Color('#8a4a3a');
    const concrete = (hairy) => (x, y, z, nx, ny, nz, ao, out) => {
        out.copy(shadow).lerp(mid, clamp(0.35 + 0.5 * ny + 0.25 * nz, 0, 1)).lerp(lit, clamp(ny * 0.6 + 0.1 * nz, 0, 1) * 0.6);
        const pn = fbm3(x * 0.55, y * 0.55, z * 0.55, 3); if (pn > 0.55) out.lerp(patch, Math.min(0.5, (pn - 0.55) * 2.5));
        if (hairy && T.hair(x, y, z) < T.skin(x, y, z)) { const s = T.hairStrand(x, y, z); out.multiplyScalar(0.8 + 0.36 * s); }
        else out.multiplyScalar(0.95 + 0.1 * noise3(x * 4, y * 4, z * 4));
        // polished where people sit and climb (hand, nose)
        if ((y < 1.0 && z > 2.0 && x < -1.5) || (z > 1.6 && y > 3.4 && y < 4.0 && Math.abs(x - 0.15) < 0.45)) out.lerp(lit, 0.25);
        if (y < 0.35) out.lerp(dirt, (0.35 - y) * 1.6);
        return out.multiplyScalar(0.62 + 0.38 * ao);
    };
    const beetle = (x, y, z, nx, ny, nz, ao, out) => {
        out.copy(beeShadow).lerp(bee, clamp(0.55 + 0.45 * ny, 0, 1));
        const [bx, by, bz] = T.toBeetle(x, y, z);
        if (by < 0.62 && Math.abs(bx) > 0.6 && Math.abs(bz - 1.2) < 0.36) out.set('#55595d'); // tyre + rusty rim
        else if (Math.abs(bz - 0.48) < 0.1 && by > 1.05 && by < 1.45) out.multiplyScalar(0.72);  // windscreen
        const p = noise3(x * 2.1, y * 2.1, z * 2.1); if (p > 0.62) out.lerp(chalk, (p - 0.62) * 1.6);
        if (noise3(x * 5 + 9, y * 5, z * 5) > 0.8) out.lerp(rust, 0.35); // rust spots
        if (y < 0.35) out.lerp(dirt, (0.35 - y) * 1.6);
        return out.multiplyScalar(0.62 + 0.38 * ao);
    };
    return { body: concrete(true), skin: concrete(false), beetle };
}

// ---------------------------------------------------------------------------------------------------- springs
const spring = (w) => ({ v: 0, vel: 0, w });
function stepSpring(s, to, dt) { // critically damped: starts and stops slowly, never overshoots
    let left = dt; while (left > 1e-6) { const h = Math.min(left, 0.25 / s.w); left -= h; s.vel += (s.w * s.w * (to - s.v) - 2 * s.w * s.vel) * h; s.v += s.vel * h; }
    return s.v;
}

// ============================================================================
//  The Beetle's inside: what is left of it once a troll has leaned on it for decades. Only ever seen from the driver's
//  seat (it lies wholly inside the car's outer shell, whose own inside faces are not drawn). Everything here is a
//  guess at a wreck, not a record of the real car's cabin; the time capsule in the glovebox is the local legend.
// ============================================================================
function beetleInterior(T) {
    const g = new THREE.Group(); g.name = 'troll-beetle-interior';
    const b = new GeoBatch(), shell = '#8b9096', dark = '#33373b', seat = '#5a4a3d', dash = '#74797f', dust = (x, y, z) => new THREE.Color(shell).multiplyScalar(0.8 + 0.3 * noise3(x * 9, y * 9, z * 9));
    b.box(0, 0.27, -0.45, 1.14, 0.04, 1.9, dust);                                                   // floor
    for (const s of [-1, 1]) b.box(s * 0.58, 0.3, -0.45, 0.04, 0.72, 1.9, dust);                    // door panels up to the sills
    b.box(0, 0.3, -1.4, 1.14, 1.08, 0.05, dust); b.box(0, 0.3, -1.16, 1.1, 0.3, 0.42, seat);        // the back of the cabin, the rear bench
    b.box(0.3, 0.32, -0.42, 0.44, 0.14, 0.46, seat); b.boxC(0.3, 0.8, -0.72, 0.42, 0.62, 0.1, seat, 'concrete', 0, -0.2); // the driver's seat
    b.box(-0.3, 0.32, -0.42, 0.44, 0.14, 0.46, seat); b.boxC(-0.3, 0.62, -0.5, 0.42, 0.52, 0.1, seat, 'concrete', 0, 0.55); // the other one, its back folded forward
    b.box(0, 0.3, 0.43, 1.14, 0.46, 0.04, dust);                                                    // firewall
    b.box(0.21, 0.76, 0.28, 0.72, 0.23, 0.16, dash); b.box(-0.54, 0.76, 0.28, 0.06, 0.23, 0.16, dash); // the dash, open where the glovebox is
    b.box(-0.3, 0.76, 0.28, 0.42, 0.025, 0.16, dash); b.box(-0.3, 0.965, 0.28, 0.42, 0.025, 0.16, dash); b.box(-0.3, 0.78, 0.425, 0.42, 0.19, 0.012, dark);
    b.cyl(0.3, 0.875, 0.275, 0.07, 0.012, '#d9d5c8', 'concrete', 16, 1, Math.PI / 2);                // the one round gauge
    b.box(0, 0.985, 0.36, 1.14, 0.03, 0.16, dust);                                                  // the scuttle under the windscreen
    for (const s of [-1, 1]) b.rod([s * 0.56, 1.0, 0.44], [s * 0.27, 1.37, 0.3], 0.028, shell, 'concrete', 6); // bent A-pillars
    b.rod([-0.3, 1.37, 0.3], [0.3, 1.35, 0.3], 0.026, shell, 'concrete', 6);                          // windscreen header
    // the roof: only the driver's half is left; the other half was torn off long ago and lets his hand and face in
    b.boxC(0.24, 1.4, 0.02, 0.5, 0.02, 0.6, dust, 'concrete', 0, 0.14); b.boxC(0.24, 1.445, -0.72, 0.5, 0.02, 1.0, dust, 'concrete'); b.boxC(-0.24, 1.44, -1.02, 0.5, 0.02, 0.4, dust, 'concrete', 0, 0, 0.04);
    for (const [x, z, r] of [[0.3, -0.25, 0.13], [0.12, -0.6, 0.1], [0.36, -0.85, 0.09]]) b.sphere(x, 1.44, z, r, 0.035, r, dust, 'concrete', 10, 6); // dents pressed into it from above
    for (const [x, z] of [[0.0, -0.1], [-0.03, -0.4], [0.02, -0.66]]) b.boxC(x, 1.425, z, 0.09, 0.02, 0.2, dust, 'concrete', 0.5, 0, 0.5);           // the torn edge
    // the steering column and what is left of the wheel: most of the rim, one spoke, the horn button
    const W = TROLL.wheel, ax = new THREE.Vector3(0, 0.47, -0.88).normalize(), u = new THREE.Vector3(1, 0, 0), v = new THREE.Vector3().crossVectors(u, ax).multiplyScalar(-1);
    const rimAt = (a, r = 0.18) => [W[0] + r * (Math.cos(a) * u.x + Math.sin(a) * v.x), W[1] + r * (Math.cos(a) * u.y + Math.sin(a) * v.y), W[2] + r * (Math.cos(a) * u.z + Math.sin(a) * v.z)];
    b.rod([W[0], W[1] - 0.13, W[2] + 0.24], W, 0.022, dark, 'concrete', 8);
    { const pts = []; for (let a = -0.45; a <= 4.75; a += 0.2) pts.push(rimAt(a)); b.tube(pts, 0.014, '#24262a', 'concrete', 7); }
    b.rod(W, rimAt(3.5), 0.011, '#24262a', 'concrete', 6); b.rod(W, rimAt(5.4, 0.1), 0.011, '#24262a', 'concrete', 6);
    const built = b.build('troll-beetle-cabin', { castShadow: false }); g.add(built);
    const horn = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.03, 16), new THREE.MeshStandardMaterial({ color: '#c9c3b2', roughness: 0.6 }));
    horn.position.set(...W); horn.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), ax.clone().negate()); g.add(horn);
    // the bonnet as seen from the seat: the outer shell's own surface, a little below it
    {
        const x0 = -0.76, z0 = 0.44, d = 0.08, nx = 20, nz = 20, P = [], I = [], Cc = [], id = new Int32Array(nx * nz).fill(-1), c = new THREE.Color();
        for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
            const lx = x0 + i * d, lz = z0 + j * d; let y = NaN;
            for (let ly = 1.5; ly > 0.4; ly -= 0.02) { const [wx, wy, wz] = T.fromBeetle(lx, ly, lz); if (T.beetle(wx, wy, wz) < 0) { y = ly; break; } }
            if (Number.isNaN(y) || y < 0.5) continue;
            { const k = Math.max(0, Math.min(1, (lz - 0.9) / 0.5)); y = Math.min(y, 1.0 + 0.09 * k * k * (3 - 2 * k)); } // (the crushed roof ahead of the screen is left out: the seat looks over the scuttle at his fingers)
            id[i + j * nx] = P.length / 3; P.push(lx, y - 0.045, lz); c.set('#a9aeb4').multiplyScalar(0.78 + 0.3 * noise3(lx * 7, 3, lz * 7)); Cc.push(c.r, c.g, c.b);
        }
        for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = id[i + j * nx], q = id[i + 1 + j * nx], r = id[i + (j + 1) * nx], s = id[i + 1 + (j + 1) * nx]; if (a < 0 || q < 0 || r < 0 || s < 0) continue; I.push(a, r, q, q, r, s); }
        const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3)); geo.setIndex(I); geo.computeVertexNormals();
        const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide })); m.name = 'troll-beetle-bonnet-inside'; m.receiveShadow = true; g.add(m);
    }
    // the glovebox: a door hinged along its lower edge, and the capsule behind it
    const G = TROLL.glovebox, door = new THREE.Group(); door.position.set(G[0], 0.785, 0.276);
    { const m = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.18, 0.014), new THREE.MeshStandardMaterial({ color: dash, roughness: 0.85 })); m.position.set(0, 0.09, 0); door.add(m);
        const knob = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), new THREE.MeshStandardMaterial({ color: '#c9c3b2', roughness: 0.5, metalness: 0.4 })); knob.position.set(0, 0.15, -0.012); door.add(knob); }
    g.add(door);
    const capsule = new THREE.Group(); capsule.name = 'troll-time-capsule-legend'; capsule.position.set(G[0], 0.787, 0.345);
    { const tin = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.06, 0.08), new THREE.MeshStandardMaterial({ color: '#7f8b94', roughness: 0.45, metalness: 0.6 })); tin.position.set(0.07, 0.03, 0.02); capsule.add(tin);
        // a cassette and a postcard, drawn (no brand, no real cover)
        const cv = canvas(256, 128), x = cv.getContext('2d');
        x.fillStyle = '#26282c'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#e9e2cf'; x.fillRect(10, 12, 108, 44); x.fillStyle = '#b3472e'; x.fillRect(10, 12, 108, 9);
        x.fillStyle = '#3d3f44'; x.fillRect(22, 68, 84, 40); x.fillStyle = '#d8d4c8'; for (const cx of [44, 84]) { x.beginPath(); x.arc(cx, 88, 12, 0, 7); x.fill(); } x.fillStyle = '#26282c'; for (const cx of [44, 84]) { x.beginPath(); x.arc(cx, 88, 5, 0, 7); x.fill(); }
        x.fillStyle = '#e8dcc0'; x.fillRect(128, 0, 128, 128); x.fillStyle = '#9fb7c9'; x.fillRect(136, 8, 112, 62); x.fillStyle = '#8f8f88'; x.fillRect(136, 30, 112, 9); for (const px of [150, 190, 230]) x.fillRect(px, 39, 8, 31); // a bridge on columns
        x.fillStyle = '#6f7f55'; x.fillRect(136, 62, 112, 8); x.fillStyle = '#5a4a3a'; x.font = '700 34px Georgia, serif'; x.textAlign = 'center'; x.fillText('1990', 192, 108);
        const tex = canvasTexture(cv), uvs = (m, u0, u1) => { const a = m.geometry.attributes.uv; for (let i = 0; i < a.count; i++) a.setX(i, u0 + a.getX(i) * (u1 - u0)); return m; };
        const face = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8, side: THREE.DoubleSide });
        const cas = uvs(new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.064), face), 0, 0.5); cas.position.set(-0.1, 0.036, 0.0); cas.rotation.set(-0.25, Math.PI, 0); capsule.add(cas);
        const card = uvs(new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.09), face), 0.5, 1); card.position.set(0.02, 0.05, 0.05); card.rotation.set(-0.12, Math.PI + 0.12, 0.05); capsule.add(card);
    }
    g.add(capsule);
    g.traverse((o) => { o.userData.noFloor = true; if (o.isMesh) o.castShadow = false; });
    return { group: g, door, capsule, horn, rimAt, axis: ax };
}

// ============================================================================
//  buildTrollRig(ctx, { x, y, z }) → the troll in the scene, with its moving parts
// ============================================================================
// The pieces are rigid. Compute each surface in the same local coordinates
// on either thread. The joint pivots and all animation stay with the scene.
export function trollShapes(T = trollSDF()) {
    const col = trollColours(T);
    const box = (points, radius, cell = .06) => ({
        min: [0,1,2].map(i => Math.min(...points.map(p => p[i] - radius))),
        max: [0,1,2].map(i => Math.max(...points.map(p => p[i] + radius))), cell,
    });
    const part = (sdf, grid, color) => () => meshSDF(sdf, {...grid, color, ao: .42, aoSdf: T.rest});
    const shapes = {
        body: part(T.body, TROLL_BODY_GRID, col.body),
        'thumb-l': part(T.thumbL, box(THUMB_L,.42), col.skin),
        'shoulder-l': part(T.shoulderL, box([TROLL.elbowL,TROLL.shoulderL],1.5,.08), col.body),
        'forearm-r': part(T.forearmR, box([TROLL.elbowR,TROLL.wristR],1,.08), col.body),
        'hand-r': part(T.handR, {min:[1.6,1.2,1.3], max:[4.5,2.5,3.2], cell:.07}, col.skin),
        beetle: part(T.beetle, {min:[1.6,-.2,-1.2], max:[4.9,1.9,4], cell:.07}, col.beetle),
    };
    FL.forEach(({k1,k2,k3}, i) => {
        shapes[`finger-l${i}a`] = part(T.fingerL[i][0], box([k1,k2],.44), col.skin);
        shapes[`finger-l${i}b`] = part(T.fingerL[i][1], box([k2,k3],.42), col.skin);
    });
    FR.forEach(({k1,k2,k3}, i) => {
        shapes[`finger-r${i}`] = part(T.fingerR[i], box([k1,k2,k3],.36), col.skin);
    });
    return shapes;
}

// One task for the large body grid and one for all the smaller pieces.
// Only typed arrays cross the worker boundary. No extra asset download.
export function sculptTroll(bodyOnly) {
    const meshes = {}, buffers = [];
    for (const [key, build] of Object.entries(trollShapes())) {
        if ((key === 'body') !== bodyOnly) continue;
        const g = build(), { position, normal, color } = g.attributes;
        const arrays = [position.array, normal.array, color.array, g.index.array];
        meshes[key] = { arrays, stats: g.userData.stats };
        for (const a of arrays) buffers.push(a.buffer);
    }
    return { meshes, buffers };
}

export function restoreTrollMesh({ arrays, stats }) {
    const g = new THREE.BufferGeometry();
    for (const [i,key] of ['position','normal','color'].entries())
        g.setAttribute(key, new THREE.BufferAttribute(arrays[i], 3));
    g.setIndex(new THREE.BufferAttribute(arrays[3], 1));
    g.computeBoundingSphere();
    g.computeBoundingBox();
    g.userData.stats = stats;
    return g;
}

export function buildTrollRig(ctx, at, prepared) {
    const T = trollSDF(), t0 = performance.now();
    const parts = trollShapes(T);
    const root = new THREE.Group(); root.name = 'troll'; root.position.set(at.x, at.y, at.z);
    const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.94, metalness: 0 });
    let tris = 0;
    /** a rigid piece: a group at its joint, the mesh inside it still in troll-local coordinates */
    const piece = (name, pivot, parent) => {
        const geo = prepared?.[name] ? restoreTrollMesh(prepared[name]) : parts[name]();
        const g = new THREE.Group(); g.name = 'troll-' + name; g.userData.pivot = pivot;
        const pp = parent?.userData.pivot || [0, 0, 0]; g.position.set(pivot[0] - pp[0], pivot[1] - pp[1], pivot[2] - pp[2]);
        const m = new THREE.Mesh(geo, material); m.name = 'troll-' + name + '-mesh'; m.position.set(-pivot[0], -pivot[1], -pivot[2]); m.castShadow = true; m.receiveShadow = true; g.add(m);
        (parent || root).add(g); tris += geo.userData.stats.tris; g.userData.mesh = m; return g;
    };
    // ---- the body
    const body = piece('body', [0, 0, 0]);
    body.userData.mesh.name = 'troll';
    // ---- the open hand: two segments per finger and the thumb
    const fingersL = FL.map(({k1,k2}, i) => {
        const dx = k2[0] - k1[0], dz = k2[2] - k1[2], l = Math.hypot(dx, dz), axis = new THREE.Vector3(-dz / l, 0, dx / l);
        const a = piece(`finger-l${i}a`, k1), bb = piece(`finger-l${i}b`, k2, a);
        return { a, b: bb, axis };
    });
    const thumbL = piece('thumb-l', THUMB_L[0]);
    { const dx = THUMB_L[2][0] - THUMB_L[0][0], dz = THUMB_L[2][2] - THUMB_L[0][2], l = Math.hypot(dx, dz); thumbL.userData.axis = new THREE.Vector3(-dz / l, 0, dx / l); }
    // ---- the left shoulder: turns about the elbow
    const shoulder = piece('shoulder-l', TROLL.elbowL);
    { const v = new THREE.Vector3(TROLL.shoulderL[0] - TROLL.elbowL[0], 0, TROLL.shoulderL[2] - TROLL.elbowL[2]).normalize(); shoulder.userData.axis = new THREE.Vector3(-v.z, 0, v.x); }
    // ---- the right arm from the elbow: forearm, hand, fingers, and the car it holds
    const arm = new THREE.Group(); arm.name = 'troll-arm-r'; arm.userData.pivot = TROLL.elbowR; arm.position.set(...TROLL.elbowR); root.add(arm);
    { const v = new THREE.Vector3(TROLL.wristR[0] - TROLL.elbowR[0], 0, TROLL.wristR[2] - TROLL.elbowR[2]).normalize(); arm.userData.axis = new THREE.Vector3(-v.z, 0, v.x); }
    piece('forearm-r', TROLL.elbowR, arm);
    piece('hand-r', TROLL.elbowR, arm);
    const fingersR = FR.map(({k1}, i) => piece(`finger-r${i}`, k1, arm));
    const car = piece('beetle', TROLL.elbowR, arm);
    // (the car's own frame, for what is inside it and for whoever sits there)
    const cabin = new THREE.Group(); cabin.name = 'troll-beetle-frame'; cabin.rotation.order = 'YXZ';
    cabin.position.set(T.BP.x - TROLL.elbowR[0], T.BP.y - TROLL.elbowR[1], T.BP.z - TROLL.elbowR[2]); cabin.rotation.set(-T.BP.pitch, T.BP.yaw, 0); arm.add(cabin);
    const inside = beetleInterior(T); cabin.add(inside.group);
    // where the drumming finger comes down on the bonnet, in the car's frame: a dent, and a ring that flashes with each tap
    const tip = T.toBeetle(FR[DRUM_FINGER].k3[0], FR[DRUM_FINGER].k3[1] - 0.2, FR[DRUM_FINGER].k3[2]);
    { let y = tip[1]; for (let ly = 1.5; ly > 0.4; ly -= 0.01) { const w = T.fromBeetle(tip[0], ly, tip[2]); if (T.beetle(...w) < 0) { y = ly; break; } } tip[1] = y; }
    const flash = new THREE.Mesh(new THREE.RingGeometry(0.12, 0.19, 28), new THREE.MeshBasicMaterial({ color: '#ffe9a8', transparent: true, opacity: 0, depthWrite: false, depthTest: false, side: THREE.DoubleSide, fog: false, toneMapped: false })); // (no depth test: the beat must show from the seat, where the crushed roof stands before the dent)
    flash.name = 'troll-drum-flash'; flash.rotation.x = -Math.PI / 2; flash.position.set(tip[0], tip[1] + 0.03, tip[2]); flash.userData.noFloor = true; flash.renderOrder = 18; cabin.add(flash);
    // ---- the hubcap eye in its socket, and the lid of concrete over it
    const socket = new THREE.Group(); socket.name = 'troll-eye'; socket.position.set(...TROLL.eye); socket.rotation.y = 0.2; root.add(socket);
    const eye = new THREE.Group(); eye.rotation.order = 'YXZ'; socket.add(eye);
    const cap = new THREE.Group(); cap.name = 'troll-hubcap'; eye.add(cap);
    const chrome = new THREE.MeshStandardMaterial({ color: '#dadde0', metalness: 1, roughness: 0.18, emissive: '#fff4d8', emissiveIntensity: 0 });
    { const dish = new THREE.Mesh(new THREE.SphereGeometry(0.24, 24, 8, 0, Math.PI * 2, 0, 0.6), chrome); dish.rotation.x = Math.PI / 2; dish.scale.set(1, 0.55, 1);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.025, 6, 24), new THREE.MeshStandardMaterial({ color: '#b9bec4', metalness: 1, roughness: 0.25 }));
        const face = new THREE.Mesh(new THREE.RingGeometry(0.12, 0.2, 28), chrome); face.position.z = 0.104;
        const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.04, 0.02, 12), new THREE.MeshStandardMaterial({ color: '#2a2c30', metalness: 0.6, roughness: 0.4 })); hub.rotation.x = Math.PI / 2; hub.position.z = 0.136;
        cap.add(dish, ring, face, hub);
        // five cooling slots in the flat of the rim, and one painted valve mark: they show which way the cap is turned, and that it spins
        const slotGeo = new THREE.BoxGeometry(0.034, 0.05, 0.008), slotMat = new THREE.MeshStandardMaterial({ color: '#17181a', roughness: 0.7 });
        for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2, m = new THREE.Mesh(slotGeo, slotMat); m.position.set(Math.sin(a) * 0.162, Math.cos(a) * 0.162, 0.106); m.rotation.z = -a; cap.add(m); }
        const mark = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.06, 0.006), new THREE.MeshStandardMaterial({ color: '#b3372c', roughness: 0.7 })); mark.position.set(Math.sin(0.63) * 0.16, Math.cos(0.63) * 0.16, 0.106); mark.rotation.z = -0.63; cap.add(mark); }
    // the glint under the bridge lights at night: a small star on the dish that turns with the eye
    const glint = new THREE.Mesh(new THREE.CircleGeometry(0.05, 4), new THREE.MeshBasicMaterial({ color: '#fff6dc', transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false, blending: THREE.AdditiveBlending }));
    glint.name = 'troll-eye-glint'; glint.position.set(-0.07, 0.08, 0.125); glint.userData.noFloor = true; eye.add(glint);
    const lidPivot = new THREE.Group(); lidPivot.name = 'troll-eyelid'; lidPivot.position.set(...TROLL.lid); root.add(lidPivot);
    { // a slice of a thick shell: resting up under the brow, it turns forward and down over the hubcap
        const R0 = 0.405, R1 = 0.46, nu = 12, nv = 14, e0 = 75 * Math.PI / 180, e1 = 185 * Math.PI / 180, f0 = -64 * Math.PI / 180, f1 = 64 * Math.PI / 180;
        const P = [], N = [], Cc = [], I = [], c = new THREE.Color(), at2 = (R, i, j) => { const f = f0 + (f1 - f0) * i / nu, e = e0 + (e1 - e0) * j / nv; return [R * Math.sin(f), R * Math.cos(f) * Math.sin(e), R * Math.cos(f) * Math.cos(e)]; };
        const grid = (R, sign) => { const base = P.length / 3;
            for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const p = at2(R, i, j); P.push(...p); N.push(sign * p[0] / R, sign * p[1] / R, sign * p[2] / R); c.set('#a9a69e').multiplyScalar(0.82 + 0.3 * noise3(p[0] * 14 + 3, p[1] * 14, p[2] * 14)); Cc.push(c.r, c.g, c.b); }
            for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = base + i + j * (nu + 1), q = a + 1, r = a + nu + 1, s = r + 1; if (sign > 0) I.push(a, q, r, q, s, r); else I.push(a, r, q, q, r, s); } };
        grid(R1, 1); grid(R0, -1);
        const edge = (pts0, pts1, n) => { const base = P.length / 3; for (let k = 0; k < pts0.length; k++) { P.push(...pts0[k], ...pts1[k]); N.push(...n, ...n); c.set('#8f8c85'); Cc.push(c.r, c.g, c.b, c.r, c.g, c.b); }
            for (let k = 0; k < pts0.length - 1; k++) { const a = base + k * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2, a, a + 2, a + 1, a + 1, a + 2, a + 3); } };
        const row = (R, j) => Array.from({ length: nu + 1 }, (_, i) => at2(R, i, j)), colm = (R, i) => Array.from({ length: nv + 1 }, (_, j) => at2(R, i, j));
        edge(row(R0, 0), row(R1, 0), [0, -1, 0]); edge(row(R0, nv), row(R1, nv), [0, 0, -1]); edge(colm(R0, 0), colm(R1, 0), [-1, 0, 0]); edge(colm(R0, nu), colm(R1, nu), [1, 0, 0]);
        const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3)); geo.setIndex(I);
        const m = new THREE.Mesh(geo, material); m.name = 'troll-eyelid-mesh'; m.castShadow = true; m.receiveShadow = true; lidPivot.add(m); tris += I.length / 3; }
    // ---- the party hat of 31 October (hidden on every other day)
    const hat = new THREE.Group(); hat.name = 'troll-party-hat'; hat.visible = false; hat.position.set(TROLL.headTop[0] + 0.25, TROLL.headTop[1] - 0.12, TROLL.headTop[2] + 0.1); hat.rotation.set(0.12, 0, -0.2);
    { const cone = new THREE.ConeGeometry(0.62, 1.5, 20, 6, true), P = cone.attributes.position, Cc = new Float32Array(P.count * 3), a = new THREE.Color('#d6362e'), bq = new THREE.Color('#f3e7c4');
        for (let i = 0; i < P.count; i++) { const k = Math.floor((P.getY(i) / 1.5 + 0.5) * 5.999 + Math.atan2(P.getZ(i), P.getX(i)) / Math.PI * 2.5 + 8) % 2 ? a : bq; Cc.set([k.r, k.g, k.b], i * 3); }
        cone.setAttribute('color', new THREE.BufferAttribute(Cc, 3)); cone.translate(0, 0.75, 0);
        const m = new THREE.Mesh(cone, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide })); m.castShadow = true; hat.add(m);
        const pom = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), new THREE.MeshStandardMaterial({ color: '#f2c230', roughness: 0.9 })); pom.position.y = 1.52; hat.add(pom);
        const band = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.05, 6, 24), pom.material); band.rotation.x = Math.PI / 2; band.position.y = 0.02; hat.add(band); }
    hat.traverse((o) => { o.userData.noFloor = true; }); root.add(hat);
    ctx.add(root);

    // ---- dust and grit: one instanced mesh, a fixed pool
    const DUST = 220, dp = new Float32Array(DUST * 8), dustGeo = new THREE.IcosahedronGeometry(1, 0);
    const dustMesh = new THREE.InstancedMesh(dustGeo, new THREE.MeshBasicMaterial({ color: '#b3aa98', transparent: true, opacity: 0.55, depthWrite: false }), DUST);
    dustMesh.name = 'troll-dust'; dustMesh.frustumCulled = false; dustMesh.userData.noFloor = true; dustMesh.castShadow = false; dustMesh.renderOrder = 5; ctx.add(dustMesh);
    { const A = dustMesh.instanceMatrix.array; A.fill(0); for (let i = 0; i < DUST; i++) A[i * 16 + 15] = 1; }
    let dustNext = 0, dustLive = 0, seed = 12345;
    const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
    /** grit at a world point: n grains, thrown `spread` m/s sideways and `up` m/s upwards, of about `size` m; grit = 1 falls like stone, 0 hangs like dust */
    const dust = (x, y, z, n = 10, spread = 0.6, up = 0.6, size = 0.05, grit = 0.4, box = 0) => {
        for (let k = 0; k < n; k++) { const o = (dustNext++ % DUST) * 8, a = rnd() * Math.PI * 2, r = spread * (0.3 + 0.7 * rnd());
            dp[o] = x + (rnd() - 0.5) * box; dp[o + 1] = y; dp[o + 2] = z + (rnd() - 0.5) * box; dp[o + 3] = Math.cos(a) * r; dp[o + 4] = up * (0.4 + 0.6 * rnd()); dp[o + 5] = Math.sin(a) * r;
            dp[o + 6] = 0.9 + rnd() * 0.9; dp[o + 7] = (size * (0.5 + rnd())) * (grit > rnd() ? -0.6 : 1); } // (negative size: a heavy grain)
        dustLive = 2.2;
    };
    const stepDust = (dt) => {
        if (dustLive <= 0) return; dustLive -= dt;
        const A = dustMesh.instanceMatrix.array;
        for (let i = 0; i < DUST; i++) { const o = i * 8, m = i * 16; let life = dp[o + 6];
            if (life <= 0) { if (A[m] !== 0) { A[m] = A[m + 5] = A[m + 10] = 0; } continue; }
            life -= dt * (dp[o + 7] < 0 ? 0.9 : 0.55); dp[o + 6] = life; dustLive = Math.max(dustLive, 0.2);
            const heavy = dp[o + 7] < 0, drag = Math.exp(-dt * (heavy ? 0.6 : 2.4));
            dp[o + 3] *= drag; dp[o + 5] *= drag; dp[o + 4] = dp[o + 4] * drag - (heavy ? 7 : 0.9) * dt;
            dp[o] += dp[o + 3] * dt; dp[o + 1] += dp[o + 4] * dt; dp[o + 2] += dp[o + 5] * dt;
            const s = life <= 0 ? 0 : Math.abs(dp[o + 7]) * (heavy ? 1 : 1 + (1.8 - life) * 0.9) * Math.min(1, life * 2.5);
            A[m] = A[m + 5] = A[m + 10] = s; A[m + 12] = dp[o]; A[m + 13] = dp[o + 1]; A[m + 14] = dp[o + 2];
        }
        dustMesh.instanceMatrix.needsUpdate = true;
    };

    // ---- channels
    const S = { lid: spring(6.5), shrug: spring(3.2), lift: spring(2.1), grip: spring(4), curl: spring(2.6), offer: spring(2.2), eyeYaw: spring(5), eyePitch: spring(5), door: spring(5) };
    const to = { lid: 0, shrug: 0, lift: 0, grip: 0, curl: 0, offer: 0, eyeYaw: 0, eyePitch: 0, door: 0 };
    const rig = {
        root, T, to, tris, ms: 0, cabin, inside, eye: socket, glint, hat, material,
        /** set directly: the drumming finger's lift (0 down … 1 up), the hubcap's spin (rad), the flash of a tap (1 → 0), a tremor (m), night (0 … 1) and the sparkle of a spinning cap (0 … 1) */
        tap: 0, spin: 0, flash: 0, tremor: 0, night: 0, sparkle: 0,
        value: (k) => S[k].v,
        dust,
        /** jump every channel to where it should be (leaving the visit, tests) */
        settle() { for (const k in S) { S[k].v = to[k]; S[k].vel = 0; } rig.tap = 0; rig.tremor = 0; apply(0); },
        update(dt) { for (const k in S) stepSpring(S[k], to[k], dt); rig.flash = Math.max(0, rig.flash - dt * 2.6); rig.clock += dt; apply(dt); stepDust(dt); },
        clock: 0,
        /** a point of the troll (troll-local) → world, into `out` */
        world(p, out) { return out.set(p[0], p[1], p[2]).applyMatrix4(root.matrixWorld); },
    };
    const X = new THREE.Vector3(1, 0, 0);
    function apply() {
        const curl = S.curl.v + S.offer.v * 0.3, wave = S.offer.v * Math.sin(rig.clock * 1.6);
        fingersL.forEach((f, i) => { const k = 1 + (i - 1.5) * 0.08, w = wave * 0.03 * Math.sin(rig.clock * 1.6 - i * 0.7);
            f.a.quaternion.setFromAxisAngle(f.axis, (curl * REACH.curl0 + w) * k); f.b.quaternion.setFromAxisAngle(f.axis, curl * REACH.curl1 * k + w); });
        thumbL.quaternion.setFromAxisAngle(thumbL.userData.axis, curl * REACH.thumb);
        shoulder.quaternion.setFromAxisAngle(shoulder.userData.axis, S.shrug.v * REACH.shrug);
        arm.quaternion.setFromAxisAngle(arm.userData.axis, S.lift.v * REACH.lift);
        // (a tremor: the whole arm and the car shiver a few millimetres while the metal creaks)
        arm.position.set(TROLL.elbowR[0], TROLL.elbowR[1] + rig.tremor * Math.sin(rig.clock * 61), TROLL.elbowR[2] + rig.tremor * 0.6 * Math.sin(rig.clock * 47));
        fingersR.forEach((f, i) => f.quaternion.setFromAxisAngle(X, S.grip.v * REACH.grip * (1 + i * 0.12) - (i === DRUM_FINGER ? rig.tap * REACH.tap : 0)));
        eye.rotation.set(-S.eyePitch.v, S.eyeYaw.v, 0); cap.rotation.z = rig.spin;
        lidPivot.rotation.x = S.lid.v * REACH.lid;
        inside.door.rotation.x = -S.door.v * 1.5;
        flash.material.opacity = rig.flash * 0.9; flash.scale.setScalar(1 + (1 - rig.flash) * 1.2); flash.visible = rig.flash > 0.01;
        const n = Math.max(rig.night, rig.sparkle); chrome.emissiveIntensity = 0.1 * n; glint.material.opacity = n * (0.55 + 0.35 * Math.sin(rig.clock * (2.3 + rig.sparkle * 9) + S.eyeYaw.v * 9)); glint.visible = n > 0.02; glint.rotation.z = rig.clock * 0.4 + rig.spin * 0.5;
    }
    apply();
    rig.parts = { body, fingersL, thumbL, shoulder, arm, fingersR, car, cabin, lid: lidPivot, cap, eyeBall: eye, flash };
    rig.fingerTip = tip;
    rig.tris = tris; rig.ms = Math.round(performance.now() - t0);
    // the walkable top surface (hand, Beetle, shoulders, head) at rest → Ground surface with steep cells as walls
    const hm = sdfHeightmap(T.rest, TROLL_WALK_GRID);
    ctx.ground.addHeightmap(hm, at.x, at.y, at.z, 0, { maxSlope: 1.6, bottom: at.y - 0.5 });
    return rig;
}
