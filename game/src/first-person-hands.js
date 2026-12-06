// The player's own hands and arms in first person (spec 17 "Driver's hands", spec 15 "Rented bikes"): one mesh, one draw
// call, for both arms. Every first-person hand in the game uses PLAYER_ARM and these shapes (the steering wheel, the
// bike's handlebar, what a venue activity puts in the hand: heldHandGeometry).
//
// The hand is a palm, four fingers of three bending segments each on a knuckle arc, a two-segment thumb on its own base
// at the wrist with a web to the index finger, nails, and a sleeve from the cuff to a closed shoulder end. The vertices
// are placed on the CPU each frame (≈ 690 of them, no allocation): each finger bends joint by joint until its segments
// lie against the tube the hand holds (rim, grip, glass), so a hand closes round it without a gap and never cuts into
// it; neighbouring segments share the ring at their joint, so a bent joint has no crack. The forearm runs from the wrist
// toward an elbow point, the upper arm from there to the shoulder point; the vertex shader keeps the arm from being cut
// open by the near plane (handsDepthPatch).
import * as THREE from '../vendor/three.module.min.js';

/** the player's arm: skin as the hand that holds a glass in the visits, a slate sleeve that reads against a dark dash */
export const PLAYER_ARM = { skin: '#c38d68', sleeve: '#5a5d63', cuff: '#46484d' };

const SEG = 8, FSEG = 8, PSEG = 10;             // sides of the arm skin, of a finger / the thumb, of the palm
// Hand space (right hand; the left is its mirror): x across the palm (thumb side −x), y out of the back of the hand,
// z toward the wrist. The palm skin is y = 0, the middle knuckles lie on z = 0. Sizes: an adult hand 190 mm long and
// 85 mm across the knuckles; finger segments shorten toward the tip by about 1 : 0.6 : 0.5, the middle finger is the
// longest, the little finger the shortest and its knuckle sits 8 mm nearer the wrist (the knuckle arc).
// palm rings [z, half width, half thickness]
const PALM_RINGS = [[0.152, 0.0262, 0.0185], [0.126, 0.026, 0.018], [0.1, 0.0285, 0.0175], [0.07, 0.035, 0.0165], [0.035, 0.0405, 0.0142], [0.004, 0.042, 0.0132], [-0.008, 0.0405, 0.0124]];
// fingers index → little: knuckle (x, z), the joint's height in the palm, segment lengths, half width, how it fans out
const FINGERS = [
    { x: -0.0305, z: 0, y: 0.0115, L: [0.045, 0.026, 0.023], r: 0.0093, fan: -1 },
    { x: -0.01, z: -0.005, y: 0.0125, L: [0.049, 0.03, 0.024], r: 0.0096, fan: -0.3 },
    { x: 0.0105, z: -0.001, y: 0.012, L: [0.045, 0.028, 0.023], r: 0.0091, fan: 0.35 },
    { x: 0.03, z: 0.008, y: 0.0105, L: [0.036, 0.021, 0.021], r: 0.0081, fan: 1 }];
const JOINT_MAX = [1.5, 1.85, 1.2];             // rad a finger's three joints can bend
const CASCADE = [-0.25, 0, 0.25, 0.5];          // a loose hand closes more toward the little finger
const GRIP = 0.014;                             // m behind the knuckles where a held tube lies in the palm (pose.grip)
const THUMB = { base: [-0.017, 0.01, 0.094], joint: [-0.047, -0.004, 0.058], L: [0.034, 0.03], r: [0.0175, 0.0148, 0.0122, 0.0104],
    open: [[-0.047, 0.006, 0.052], [-0.064, 0.002, 0.024], [-0.072, -0.002, -0.004]] };
const CUFF_Z = 0.134, CUFF_Y = 0.017;          // where the sleeve starts on the wrist (hand space)
const FOREARM = 0.25;
// arm skin: [distance along the forearm from the cuff | −1 elbow | −2 past the elbow | −3 shoulder, radius, cuff colour]
const ARM_RINGS = [[0, 0.0345, 1], [0.022, 0.035, 1], [0.03, 0.0305, 0], [0.13, 0.035, 0], [FOREARM - 0.055, 0.04, 0], [-1, 0.043, 0], [-2, 0.044, 0], [-3, 0.054, 0]];
const ELBOW_OUT = 0.065, SHOULDER_CAP = 0.045;
const PALM_VERTS = PALM_RINGS.length * PSEG + 2, FINGER_VERTS = 5 * FSEG + 5, THUMB_VERTS = 4 * FSEG + 5, WEB_VERTS = 8;
const HAND_VERTS = PALM_VERTS + 4 * FINGER_VERTS + THUMB_VERTS + WEB_VERTS, ARM_VERTS = ARM_RINGS.length * SEG + 2;
const SIDE_VERTS = HAND_VERTS + ARM_VERTS;
const PALM_P = 0.75, BACK_P = 1.15, BACK_H = 1.12; // the palm's cross-section: a rounded box under a domed back
const CUP = 0.009, CUP_W = 0.042;               // m the sides of a closed hand drop under its middle (the knuckle arch)

/** the height of the back of the palm over the palm skin at (x, z) */
function palmTop(x, z) {
    let k = 0; while (k < PALM_RINGS.length - 2 && z < PALM_RINGS[k + 1][0]) k++;
    const A = PALM_RINGS[k], B = PALM_RINGS[k + 1], t = Math.max(0, Math.min(1, (A[0] - z) / (A[0] - B[0])));
    const hw = A[1] + (B[1] - A[1]) * t, ht = A[2] + (B[2] - A[2]) * t, e = Math.min(1, Math.abs(x) / hw);
    return ht + ht * BACK_H * Math.pow(Math.sqrt(1 - e * e), BACK_P);
}
/** the palm's skin (right hand) → { pos, nor, idx }, smooth normals */
function palmTemplate() {
    const pos = [], idx = [], P = PALM_P, flat = Math.pow(Math.cos(Math.PI / PSEG), P), n = PALM_RINGS.length;
    for (const [z, hw, ht] of PALM_RINGS) for (let i = 0; i < PSEG; i++) {
        const a = (i + 0.5) / PSEG * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
        pos.push(hw * Math.sign(c) * Math.pow(Math.abs(c), P) / flat, ht + (s > 0 ? ht * BACK_H * Math.pow(s, BACK_P) : -ht * Math.min(1, Math.pow(-s, P) / flat)), z);
    }
    const wristCap = n * PSEG, tipCap = wristCap + 1;
    pos.push(0, PALM_RINGS[0][2], PALM_RINGS[0][0], 0, PALM_RINGS[n - 1][2], PALM_RINGS[n - 1][0] - 0.002);
    for (let k = 0; k < n - 1; k++) for (let i = 0; i < PSEG; i++) {
        const a = k * PSEG + i, b = k * PSEG + (i + 1) % PSEG, c = a + PSEG, d = b + PSEG;
        idx.push(a, c, b, b, c, d);
    }
    for (let i = 0; i < PSEG; i++) { idx.push(wristCap, i, (i + 1) % PSEG); const o = (n - 1) * PSEG; idx.push(tipCap, o + (i + 1) % PSEG, o + i); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const out = { pos: Float32Array.from(pos), nor: Float32Array.from(g.attributes.normal.array), idx };
    g.dispose();
    return out;
}

/** one pose of an arm: the hand's frame (o = the point of the palm skin that lies on what the hand holds, `grip` behind
 *  the knuckle line; x / y / z = the hand axes in the mesh's space), what it holds, and where the arm goes.
 *  curl 0…1 closes the four fingers round a tube of radius `tube` lying across the palm under o; `fingers` (four values,
 *  index → little) closes each finger on its own; `spread` fans them (rad, default: a little when open); thumb −1 goes
 *  with the fingers, 0 lies open beside the palm, 1 closes on the tube against the fingers (its pad up to `thumbAt` rad
 *  round the tube from the palm), 2 lies along the tube. */
function newPose() {
    return { o: new THREE.Vector3(), x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1),
        curl: 1, fingers: null, spread: null, thumb: -1, thumbAt: 2, tube: 0.02, grip: GRIP, elbow: new THREE.Vector3(), shoulder: new THREE.Vector3() };
}

const _f = new THREE.Vector3(), _u = new THREE.Vector3(), _n = new THREE.Vector3(), _t = new THREE.Vector3(), _U = new THREE.Vector3(), _c = new THREE.Vector3(),
    _w = new THREE.Vector3(), _e = new THREE.Vector3(), _D = new THREE.Vector3(), _V = new THREE.Vector3(),
    _T = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
const _jw = new Float64Array(4), _jy = new Float64Array(4), _jt = new Float64Array(5);

/**
 * Both arms as one mesh. `material` needs vertex colours; with `aMat` the geometry also carries the cockpit material's
 * per-vertex (emissive, roughness, metalness, layer). Set the two poses (hands.pose[0] left, [1] right), then write().
 */
export class FirstPersonHands {
    constructor(material, { aMat = false, name = 'first-person-hands' } = {}) {
        const T = palmTemplate(), nv = SIDE_VERTS * 2;
        this.template = T;
        this.pos = new Float32Array(nv * 3); this.nor = new Float32Array(nv * 3);
        this.O = new THREE.Vector3();
        const col = new Float32Array(nv * 3), idx = [], skin = new THREE.Color(PLAYER_ARM.skin), sleeve = new THREE.Color(PLAYER_ARM.sleeve), cuff = new THREE.Color(PLAYER_ARM.cuff);
        const am = aMat ? new Float32Array(nv * 4) : null;
        const lit = aMat ? 0.74 : 1, warm = aMat ? 0.95 : 1; // (the cabin's light is tuned for near-black trim: skin takes this share of it, or it bleaches)
        const tone = (v, k, red = 0, rough = 0.6) => { const o = v * 3; const d = aMat ? (k - 1) * 0.6 : 0; // (the cabin's flat light: deeper shade in the creases, warmer skin)
            col[o] = skin.r * (k + d + red) * lit; col[o + 1] = skin.g * (k + d - red * 0.5) * lit * warm; col[o + 2] = skin.b * (k + d - red * 0.6) * lit * warm * warm; if (am) am[v * 4 + 1] = rough; };
        const nail = (v) => { const o = v * 3; col[o] = (skin.r * 0.55 + 0.36) * lit; col[o + 1] = (skin.g * 0.55 + 0.25) * lit; col[o + 2] = (skin.b * 0.55 + 0.22) * lit; if (am) am[v * 4 + 1] = 0.3; };
        for (let side = 0; side < 2; side++) {
            const base = side * SIDE_VERTS, flip = side === 0; // (the left hand is the mirrored right one: its triangles turn the other way)
            const tri = (a, b, c) => { if (flip) idx.push(base + a, base + c, base + b); else idx.push(base + a, base + b, base + c); };
            const armTri = (a, b, c) => idx.push(base + a, base + b, base + c); // (the arm is placed, not mirrored)
            // a skin of `rings` rings of FSEG points from vertex v0, a point closing its far end, a nail of four points after it
            const skinOf = (v0, rings) => {
                for (let k = 0; k < rings - 1; k++) for (let i = 0; i < FSEG; i++) { const a = v0 + k * FSEG + i, b = v0 + k * FSEG + (i + 1) % FSEG; tri(a, a + FSEG, b); tri(b, a + FSEG, b + FSEG); }
                const o = v0 + (rings - 1) * FSEG, cap = v0 + rings * FSEG; for (let i = 0; i < FSEG; i++) tri(cap, o + (i + 1) % FSEG, o + i);
                tri(cap + 1, cap + 2, cap + 3); tri(cap + 2, cap + 4, cap + 3);
                for (let i = 1; i <= 4; i++) nail(base + cap + i);
            };
            // ---- palm: darker between the tendons on its back, warmer on the palm side
            for (let i = 0; i < T.idx.length; i += 3) tri(T.idx[i], T.idx[i + 1], T.idx[i + 2]);
            for (let v = 0; v < PALM_VERTS; v++) { const back = T.nor[v * 3 + 1]; const z = T.pos[v * 3 + 2], ax = Math.abs(T.pos[v * 3]); // the back: lighter over the knuckles and the wrist's top, shaded down its sides and in the cuff
                tone(base + v, back > 0.3 ? (z < 0.02 ? 1.03 : z > 0.12 ? 0.84 : 0.96) - (ax > 0.03 ? 0.1 : ax > 0.02 ? 0.04 : 0) : back < -0.3 ? 0.98 : 0.84, back < -0.3 ? 0.03 : 0.01); }
            // ---- fingers: lighter knuckles, a darker line between neighbours, redder tips
            for (let f = 0; f < 4; f++) {
                const v0 = PALM_VERTS + f * FINGER_VERTS; skinOf(v0, 5);
                for (let k = 0; k < 5; k++) for (let i = 0; i < FSEG; i++) {
                    const s = Math.sin((i + 0.5) / FSEG * Math.PI * 2), v = base + v0 + k * FSEG + i;
                    if (k === 4) tone(v, s > 0.5 ? 0.98 : 0.96, 0.07);
                    else if (s > 0.5) tone(v, k === 0 ? 1 : k === 1 ? 1.13 : 1.06, k === 0 ? 0.01 : 0.035);
                    else if (s < -0.5) tone(v, 1.03, 0.04);
                    else tone(v, k === 0 ? 0.93 : 0.8, 0.02);
                }
                tone(base + v0 + 5 * FSEG, 0.97, 0.08);
            }
            // ---- thumb on its base, and the web between it and the index finger
            const tb = PALM_VERTS + 4 * FINGER_VERTS; skinOf(tb, 4);
            for (let k = 0; k < 4; k++) for (let i = 0; i < FSEG; i++) { const s = Math.cos(i / FSEG * Math.PI * 2), v = base + tb + k * FSEG + i; tone(v, k === 3 ? 0.97 : s > 0.3 ? (k === 0 ? 0.93 : 1.08) : s < -0.3 ? 1.03 : 0.9, k === 3 ? 0.07 : 0.02); }
            tone(base + tb + 4 * FSEG, 0.97, 0.08);
            const wb = tb + THUMB_VERTS; tri(wb, wb + 1, wb + 2); tri(wb, wb + 2, wb + 3); tri(wb + 4, wb + 6, wb + 5); tri(wb + 4, wb + 7, wb + 6);
            for (let i = 0; i < WEB_VERTS; i++) tone(base + wb + i, 0.74, 0.02);
            // ---- arm: the cuff's face point, the rings wrist → shoulder, the point that closes the shoulder
            const ab = HAND_VERTS, last = ab + 1 + (ARM_RINGS.length - 1) * SEG, capV = ab + ARM_VERTS - 1;
            for (let i = 0; i < SEG; i++) { armTri(ab, ab + 1 + (i + 1) % SEG, ab + 1 + i); armTri(capV, last + i, last + (i + 1) % SEG); }
            for (let k = 0; k < ARM_RINGS.length - 1; k++) for (let i = 0; i < SEG; i++) { const a = ab + 1 + k * SEG + i, b = ab + 1 + k * SEG + (i + 1) % SEG; armTri(a, b, a + SEG); armTri(b, b + SEG, a + SEG); }
            for (let v = ab; v < SIDE_VERTS; v++) {
                const ring = v > ab && v < capV ? Math.floor((v - ab - 1) / SEG) : v === capV ? ARM_RINGS.length - 1 : 0;
                const c = (v === ab || ARM_RINGS[ring][2]) ? cuff : sleeve, o = (base + v) * 3;
                const k = v === ab ? 0.55 : 1; // (the cuff's opening is in its own shade)
                col[o] = c.r * k; col[o + 1] = c.g * k; col[o + 2] = c.b * k;
                if (am) am[(base + v) * 4 + 1] = 0.9;
            }
        }
        const g = new THREE.BufferGeometry();
        this.posAttr = new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage); this.norAttr = new THREE.BufferAttribute(this.nor, 3).setUsage(THREE.DynamicDrawUsage);
        g.setAttribute('position', this.posAttr); g.setAttribute('normal', this.norAttr); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
        if (am) g.setAttribute('aMat', new THREE.BufferAttribute(am, 4));
        g.setIndex(idx);
        g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e3);
        this.mesh = new THREE.Mesh(g, material); this.mesh.name = name;
        this.mesh.frustumCulled = false; this.mesh.castShadow = false; this.mesh.receiveShadow = true;
        this.triangles = idx.length / 3;
        this.pose = [newPose(), newPose()];
        // where each finger's tendon starts on the back of the palm, and how high its knuckle stands
        this.ridge = FINGERS.map((F) => { const z = F.z + 0.015; return { w: F.z - z, y: palmTop(F.x, z) + 0.0008 - 0.002, top: palmTop(F.x, F.z + 0.004) + 0.0026 - F.y }; });
    }
    /** place every vertex of both arms from the poses */
    write() { this.side(0); this.side(1); this.posAttr.needsUpdate = true; this.norAttr.needsUpdate = true; }
    /** the wrist end of the sleeve for a pose → out (the mesh's space) */
    wrist(q, out) { return out.copy(q.o).addScaledVector(q.z, CUFF_Z - (q.grip ?? GRIP)).addScaledVector(q.y, CUFF_Y); }
    /** a hand-space point and normal → the mesh's space */
    put(q, v, lx, ly, lz, nx, ny, nz) {
        const P = this.pos, N = this.nor, O = this.O, X = q.x, Y = q.y, Z = q.z, o = v * 3;
        P[o] = O.x + X.x * lx + Y.x * ly + Z.x * lz; P[o + 1] = O.y + X.y * lx + Y.y * ly + Z.y * lz; P[o + 2] = O.z + X.z * lx + Y.z * ly + Z.z * lz;
        N[o] = X.x * nx + Y.x * ny + Z.x * nz; N[o + 1] = X.y * nx + Y.y * ny + Z.y * nz; N[o + 2] = X.z * nx + Y.z * ny + Z.z * nz;
    }
    /** one ring of a finger: centre (w along the open finger, y) in the finger's plane, leaned th; half width rw, height rd over / rp under the centre */
    fingerRing(q, v, mx, F, cs, sn, w, y, th, rw, rd, rp) {
        const st = Math.sin(th), ct = Math.cos(th);
        for (let i = 0; i < FSEG; i++) {
            const a = (i + 0.5) / FSEG * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), n = (sa > 0 ? rd : rp) * sa * 1.08, s = rw * ca * 1.08, wv = w + n * st, nw = sa * st; // (a flat side up: a round back, not a ridge)
            this.put(q, v + i, mx * (F.x + sn * wv + cs * s), y + n * ct, F.z - cs * wv + sn * s, mx * (sn * nw + cs * ca), sa * ct, -cs * nw + sn * ca);
        }
    }
    /** one ring of the thumb round centre c (hand space), along t, its back toward D */
    thumbRing(q, v, mx, c, t, D, r) {
        _U.copy(D).addScaledVector(t, -D.dot(t)); if (_U.lengthSq() < 1e-8) _U.set(0, 1, 0); _U.normalize(); _V.crossVectors(_U, t);
        for (let i = 0; i < FSEG; i++) {
            const a = i / FSEG * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), nx = _U.x * ca + _V.x * sa, ny = _U.y * ca + _V.y * sa, nz = _U.z * ca + _V.z * sa;
            this.put(q, v + i, mx * (c.x + nx * r), c.y + ny * r, c.z + nz * r, mx * nx, ny, nz);
        }
    }
    side(side) {
        const q = this.pose[side], T = this.template, P = this.pos, N = this.nor, mx = side === 0 ? -1 : 1, X = q.x, Y = q.y, Z = q.z;
        const base = side * SIDE_VERTS, curl = Math.max(0, Math.min(1, q.curl)), grip = q.grip ?? GRIP, rho = q.tube;
        this.O.copy(q.o).addScaledVector(Z, -grip); // the hand's origin: the knuckle line on the palm skin
        // ---- palm
        const cup = CUP * (q.fingers ? (q.fingers[0] + q.fingers[1] + q.fingers[2] + q.fingers[3]) / 4 : curl);
        for (let v = 0; v < PALM_VERTS; v++) { const o = v * 3, lx = T.pos[o], lz = T.pos[o + 2], k = lx / CUP_W, drop = cup * k * k * Math.max(0, Math.min(1, (0.09 - lz) / 0.08));
            this.put(q, base + v, mx * lx, T.pos[o + 1] - drop, lz, mx * T.nor[o], T.nor[o + 1], T.nor[o + 2]); }
        // ---- fingers: each joint bends until its segment lies on the tube (centre rho under the palm skin, `grip` behind the knuckles)
        const fan = q.spread ?? (0.03 + 0.08 * (1 - curl));
        for (let f = 0; f < 4; f++) {
            const F = FINGERS[f], R = this.ridge[f], sp = fan * F.fan, cs = Math.cos(sp), sn = Math.sin(sp), r = rho + F.r * 0.92;
            const c = q.fingers ? Math.max(0, Math.min(1, q.fingers[f])) : Math.min(1, curl * (1 + (1 - curl) * CASCADE[f]));
            const dy = -cup * (F.x / CUP_W) * (F.x / CUP_W), Cw = F.z - grip, Cy = -rho; let w = 0, y = F.y + dy, th = 0; _jt[0] = 0;
            for (let i = 0; i < 3; i++) {
                const vw = Cw - w, vy = Cy - y, d = Math.hypot(vw, vy); let tt = Math.atan2(vw, vy) + Math.PI + (d > r ? Math.acos(r / d) : 0);
                tt -= Math.PI * 2 * Math.round((tt - th) / (Math.PI * 2));
                th += Math.max(0, Math.min(JOINT_MAX[i], tt - th)) * c;
                _jw[i] = w; _jy[i] = y; _jt[i + 1] = th; w += F.L[i] * Math.cos(th); y -= F.L[i] * Math.sin(th);
            }
            const v0 = base + PALM_VERTS + f * FINGER_VERTS, r3 = F.r * 0.8, ct = Math.cos(th), st = Math.sin(th);
            const b0 = Math.min(1.1, 1 / Math.cos(_jt[1] / 2)), b1 = Math.min(1.3, 1 / Math.cos((_jt[2] - _jt[1]) / 2)), b2 = Math.min(1.3, 1 / Math.cos((_jt[3] - _jt[2]) / 2));
            this.fingerRing(q, v0, mx, F, cs, sn, R.w, R.y + dy * 0.85, 0, 0.0065, 0.002, 0.004);                                 // the tendon on the back of the palm
            this.fingerRing(q, v0 + FSEG, mx, F, cs, sn, 0, F.y + dy, _jt[1] / 2, F.r * 1.12, R.top * b0, F.r * 0.95);      // knuckle
            this.fingerRing(q, v0 + 2 * FSEG, mx, F, cs, sn, _jw[1], _jy[1], (_jt[1] + _jt[2]) / 2, F.r * 1.05, F.r * 0.98 * b1, F.r * 0.92);
            this.fingerRing(q, v0 + 3 * FSEG, mx, F, cs, sn, _jw[2], _jy[2], (_jt[2] + _jt[3]) / 2, F.r * 0.96, F.r * 0.9 * b2, F.r * 0.86);
            this.fingerRing(q, v0 + 4 * FSEG, mx, F, cs, sn, w - 0.75 * r3 * ct, y + 0.75 * r3 * st, th, F.r * 0.82, r3, r3);
            this.put(q, v0 + 5 * FSEG, mx * (F.x + sn * w), y, F.z - cs * w, mx * sn * ct, -st, -cs * ct);
            // the nail: a flat patch on the back of the last segment
            const L3 = F.L[2];
            for (let i = 0; i < 4; i++) {
                const far = i > 1, s = (i & 1 ? 1 : -1) * F.r * (far ? 0.5 : 0.62), along = far ? L3 - 0.5 * r3 : L3 * 0.42, h = (far ? r3 * 0.82 : F.r * 0.9) + 0.0005;
                const wv = _jw[2] + along * ct + h * st, yv = _jy[2] - along * st + h * ct;
                this.put(q, v0 + 5 * FSEG + 1 + i, mx * (F.x + sn * wv + cs * s), yv, F.z - cs * wv + sn * s, mx * sn * st, ct, -cs * st);
            }
        }
        // ---- thumb: base (at the wrist) → joint → joint → tip. Open beside the palm; closed, its pad presses on the tube
        // from the side the fingers do not cover; along, it lies on the tube.
        const g = q.thumb >= 0 ? q.thumb : curl, rt = rho + THUMB.r[2], T0 = _T[0], T1 = _T[1], T2 = _T[2], T3 = _T[3], J = THUMB.joint, OP = THUMB.open;
        T0.set(THUMB.base[0], THUMB.base[1], THUMB.base[2]);
        { // closed: the joint beside the palm, the tip on the tube as far round as the thumb reaches, the middle joint bent outward
            const jy = Math.max(J[1], -rho + rt * 0.55), jr = Math.hypot(jy + rho, J[2] - grip), reach = THUMB.L[0] + THUMB.L[1] - 0.004;
            const phi = Math.min(q.thumbAt ?? 2, Math.atan2(J[2] - grip, jy + rho) + 2 * Math.asin(Math.min(1, reach / (jr + rt))));
            T1.set(J[0], jy, J[2]); T3.set(J[0] - 0.003, -rho + rt * Math.cos(phi), grip + rt * Math.sin(phi));
            _u.subVectors(T3, T1); let far = _u.length() || 1e-4; _u.multiplyScalar(1 / far);
            if (far < 0.044) { T1.addScaledVector(_u, far - 0.044); far = 0.044; } // (a tube close to the thumb's base: the base gives way, the thumb does not fold up)
            far = Math.min(reach, far);
            const along = (THUMB.L[0] * THUMB.L[0] - THUMB.L[1] * THUMB.L[1] + far * far) / (2 * far), out = Math.sqrt(Math.max(0, THUMB.L[0] * THUMB.L[0] - along * along));
            _c.copy(T1).addScaledVector(_u, along); _n.set(0, _c.y + rho, _c.z - grip); _n.addScaledVector(_u, -_n.dot(_u)); if (_n.lengthSq() < 1e-8) _n.set(0, 0, 1); _n.normalize();
            T2.copy(_c).addScaledVector(_n, out);
        }
        if (g < 1) { const k = Math.max(0, g), h = 1 - k; T1.multiplyScalar(k); T2.multiplyScalar(k); T3.multiplyScalar(k);
            T1.x += OP[0][0] * h; T1.y += OP[0][1] * h; T1.z += OP[0][2] * h; T2.x += OP[1][0] * h; T2.y += OP[1][1] * h; T2.z += OP[1][2] * h; T3.x += OP[2][0] * h; T3.y += OP[2][1] * h; T3.z += OP[2][2] * h; }
        else if (g > 1) { const k = Math.min(1, g - 1); // along the tube: on its upper side, pointing away from the fingers' side of the hand
            T1.x += (-0.041 - T1.x) * k; T1.y += (-rho + rt * Math.cos(1.05) - T1.y) * k; T1.z += (grip + rt * Math.sin(1.05) - T1.z) * k;
            T2.x += (-0.064 - T2.x) * k; T2.y += (-rho + rt * Math.cos(0.8) - T2.y) * k; T2.z += (grip + rt * Math.sin(0.8) - T2.z) * k;
            T3.x += (-0.089 - T3.x) * k; T3.y += (-rho + rt * Math.cos(0.68) - T3.y) * k; T3.z += (grip + rt * Math.sin(0.68) - T3.z) * k; }
        const tb = base + PALM_VERTS + 4 * FINGER_VERTS, kc = Math.min(1, Math.max(0, g)), ko = 1 - kc;
        _t.subVectors(T1, T0).normalize(); this.thumbRing(q, tb, mx, T0, _t, _D.set(-0.6, 0.8, 0), THUMB.r[0]);
        _t.subVectors(T2, T0).normalize(); this.thumbRing(q, tb + FSEG, mx, T1, _t, _D.set(-0.5 * ko, 0.85 * ko + kc * (T1.y + rho), kc * (T1.z - grip)).normalize(), THUMB.r[1]);
        _t.subVectors(T3, T1).normalize(); this.thumbRing(q, tb + 2 * FSEG, mx, T2, _t, _D.set(-0.5 * ko, 0.85 * ko + kc * (T2.y + rho), kc * (T2.z - grip)).normalize(), THUMB.r[2]);
        _t.subVectors(T3, T2).normalize(); _c.copy(T3).addScaledVector(_t, -0.8 * THUMB.r[3]);
        this.thumbRing(q, tb + 3 * FSEG, mx, _c, _t, _D.set(-0.5 * ko, 0.85 * ko + kc * (T3.y + rho), kc * (T3.z - grip)).normalize(), THUMB.r[3]);
        this.put(q, tb + 4 * FSEG, mx * T3.x, T3.y, T3.z, mx * _t.x, _t.y, _t.z);
        for (let i = 0; i < 4; i++) { // the thumb's nail (thumbRing left its back in _U, its side in _V)
            const far = i > 1, s = (i & 1 ? -1 : 1) * (far ? 0.0052 : 0.0064), k = far ? 0.84 : 0.36, h = (far ? THUMB.r[3] * 0.86 : THUMB.r[2] * 0.93) + 0.0005;
            this.put(q, tb + 4 * FSEG + 1 + i, mx * (T2.x + (T3.x - T2.x) * k + _U.x * h + _V.x * s), T2.y + (T3.y - T2.y) * k + _U.y * h + _V.y * s, T2.z + (T3.z - T2.z) * k + _U.z * h + _V.z * s, mx * _U.x, _U.y, _U.z);
        }
        { // the web: a sheet of skin from the index knuckle and the palm's edge to the thumb
            const wv = tb + THUMB_VERTS, ax = FINGERS[0].x - 0.007, ay = 0.011, az = 0.008, bx = -0.035, by = 0.011, bz = 0.056;
            const cx = T1.x + (T2.x - T1.x) * 0.8, cy = T1.y + (T2.y - T1.y) * 0.8, cz = T1.z + (T2.z - T1.z) * 0.8;
            _u.set(bx - ax, by - ay, bz - az); _n.set(T1.x - ax, T1.y - ay, T1.z - az).cross(_u).normalize();
            for (let s = 0; s < 2; s++) {
                const k = s ? 1 : -1, o = wv + s * 4, nx = mx * _n.x * k, ny = _n.y * k, nz = _n.z * k;
                this.put(q, o, mx * ax, ay, az, nx, ny, nz); this.put(q, o + 1, mx * bx, by, bz, nx, ny, nz);
                this.put(q, o + 2, mx * T1.x, T1.y, T1.z, nx, ny, nz); this.put(q, o + 3, mx * cx, cy, cz, nx, ny, nz);
            }
        }
        // ---- arm: cuff → forearm → elbow → upper arm → shoulder, one skin bent in the plane of the three points
        const O = this.O, W = _w.copy(O).addScaledVector(Y, CUFF_Y).addScaledVector(Z, CUFF_Z);
        _f.subVectors(q.elbow, W).normalize();
        const E = _e.copy(W).addScaledVector(_f, FOREARM);
        _u.subVectors(q.shoulder, E); const upper = _u.length() || 1; _u.multiplyScalar(1 / upper);
        _n.crossVectors(_f, _u); if (_n.lengthSq() < 1e-5) _n.crossVectors(_f, X); _n.normalize();
        const ab = base + HAND_VERTS; let o = ab * 3;
        P[o] = W.x; P[o + 1] = W.y; P[o + 2] = W.z; N[o] = -_f.x; N[o + 1] = -_f.y; N[o + 2] = -_f.z;
        for (let k = 0; k < ARM_RINGS.length; k++) {
            const s = ARM_RINGS[k][0], r = ARM_RINGS[k][1]; let wide = 1;
            if (s >= 0) { _c.copy(W).addScaledVector(_f, s); _t.copy(_f); }
            else if (s === -1) { _t.addVectors(_f, _u).normalize(); const cosH = Math.max(0.1, _t.dot(_f)); wide = Math.min(1.2, 1 / cosH); // (the corner ring sits inside the bend: a rounded elbow)
                _c.subVectors(_u, _f).normalize().multiplyScalar(0.03 * Math.sqrt(Math.max(0, 1 - cosH * cosH))).add(E); }
            else if (s === -2) { _c.copy(E).addScaledVector(_u, Math.min(ELBOW_OUT, upper * 0.5)); _t.copy(_u); }
            else { _c.copy(q.shoulder); _t.copy(_u); }
            _U.crossVectors(_n, _t).normalize();
            for (let i = 0; i < SEG; i++) {
                const a = i / SEG * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), nx = _U.x * ca + _n.x * sa, ny = _U.y * ca + _n.y * sa, nz = _U.z * ca + _n.z * sa;
                o = (ab + 1 + k * SEG + i) * 3;
                P[o] = _c.x + (_U.x * ca * wide + _n.x * sa) * r; P[o + 1] = _c.y + (_U.y * ca * wide + _n.y * sa) * r; P[o + 2] = _c.z + (_U.z * ca * wide + _n.z * sa) * r;
                N[o] = nx; N[o + 1] = ny; N[o + 2] = nz;
            }
        }
        o = (ab + ARM_VERTS - 1) * 3; // the shoulder's rounded end
        P[o] = q.shoulder.x + _u.x * SHOULDER_CAP; P[o + 1] = q.shoulder.y + _u.y * SHOULDER_CAP; P[o + 2] = q.shoulder.z + _u.z * SHOULDER_CAP; N[o] = _u.x; N[o + 1] = _u.y; N[o + 2] = _u.z;
    }
}

/** Material patch: the arms run back to the camera, so the near plane must not cut them open. Chain after any other
 *  onBeforeCompile; `key` names the program. */
export function handsDepthPatch(material, key) {
    const prev = material.onBeforeCompile;
    material.onBeforeCompile = (sh, r) => {
        prev?.call(material, sh, r);
        sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n'
            // nearer than the near plane, depth is squeezed into the last slice before it instead of cut (or flattened onto
            // one depth, where the palm would draw over the fingers in front of it): what is nearer stays nearer
            + 'if (gl_Position.w > 0.0) { float zn = gl_Position.z / gl_Position.w; if (zn < -0.9) gl_Position.z = (-0.9 - 0.099 * (1.0 - exp((zn + 0.9) * 0.35))) * gl_Position.w; }\n'
            + 'else gl_Position.z = max(gl_Position.z, -0.999 * gl_Position.w);');
    };
    material.customProgramCacheKey = () => key;
    return material;
}
/** the arms' material outside the car (the bike, a visit): lit by the scene like everything else in it */
export function handsMaterial() {
    return handsDepthPatch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0 }), 'firstPersonHands1');
}

/** where the upper arms end: a point under and a little behind the camera, in the camera's own frame (m) */
const SHOULDER = { x: 0.16, y: -0.27, z: 0.06 };
const smooth = (v) => { const t = Math.max(0, Math.min(1, v)); return t * t * (3 - 2 * t); };

/**
 * The driver's hands on the steering wheel (vehicle-cockpit.js). Coordinates = the cockpit's; `wheel` = { pos, tilt, r,
 * tube } of the cockpit's wheel, `rest` = where a hand lies on the centre console (the gear selector), `body` = the
 * driver's body (first-person-body.js): the arms then join its shoulders and bend at an elbow of their own.
 * setStyle(name): 'ten-two' = both hands grip the rim from outside at ten and two, backs toward the driver, thumbs along its near face; 'one-hand' = the left hand closed
 * over the top of the rim at twelve (knuckles on top, the thumb along the rim's near face), the right
 * one lying on the gear selector (DRIVER_HOLD picks one per city).
 * update(dt, wheelAngle, head, pedal): wheelAngle = the wheel group's rotation.z; head = the camera holder (position +
 * rotation in cockpit space); pedal −1 … 1 = brake … accelerator for the body's right foot (omit to keep the last).
 * The hands turn with the rim up to ±40° and then let it slide through, so they stay on their own side of the wheel
 * at full lock. honk(): the right palm goes to the hub pad and back.
 */
export const DRIVER_HOLD = { bucharest: 'one-hand', seattle: 'ten-two' };
const TEN_TWO = Math.PI / 6;                    // rad above the wheel's horizontal: ten and two on a clock face
const UPPER_ARM = 0.31, REACH = 0.06;           // m shoulder → elbow; how far a shoulder comes forward for a far hand
export function makeDriverHands(material, wheel, { rest = null, body = null } = {}) {
    const hands = new FirstPersonHands(material, { aMat: true, name: 'driver-hands' });
    const C = wheel.pos, R = wheel.r, tube = wheel.tube + 0.0012;
    const ax = new THREE.Vector3(0, -Math.sin(wheel.tilt), Math.cos(wheel.tilt)), up = new THREE.Vector3(0, Math.cos(wheel.tilt), Math.sin(wheel.tilt)), ex = new THREE.Vector3(1, 0, 0);
    const rad = new THREE.Vector3(), restO = [new THREE.Vector3(), new THREE.Vector3()], elbow0 = [new THREE.Vector3(), new THREE.Vector3()];
    const hO = new THREE.Vector3(), hX = new THREE.Vector3(), hY = new THREE.Vector3(), hZ = new THREE.Vector3(), wr = new THREE.Vector3(), dir = new THREE.Vector3(), pole = new THREE.Vector3();
    // rad: the hands follow the rim this far, the furthest they go, how far the back of the hand faces the driver (at ten and two, at twelve)
    const TURN = 0.7, SLIDE = 1.15, ROLL = 0.85, ROLL_TOP = 1.12, YAW_TOP = 0.25;
    const follow = (a) => { const m = Math.abs(a); return m <= TURN ? a : Math.sign(a) * (TURN + (SLIDE - TURN) * Math.tanh((m - TURN) / (SLIDE - TURN))); };
    const restZ = new THREE.Vector3(0.3, 0.1, 0.95).normalize(); // the resting hand's wrist: back and a little outboard
    let horn = 0, hornT = 0, ready = false, style = '', at = [Math.PI - TEN_TWO, TEN_TWO], lying = false;
    const grip = (side, angle, q) => {
        q.fingers = null;
        if (side === 1 && lying) { // on the gear selector, palm down: the fingers a little apart and arched, the thumb apart
            q.z.copy(restZ); q.x.set(0, 1, 0).cross(q.z).normalize(); q.y.crossVectors(q.z, q.x);
            q.o.copy(rest); q.curl = 0.3; q.tube = 0.035; q.thumb = 0.1; q.thumbAt = 2; q.spread = 0.11; q.grip = 0.014;
            return;
        }
        const top = side === 0 && lying, roll = top ? ROLL_TOP : ROLL, psi = at[side] + angle;
        rad.copy(ex).multiplyScalar(Math.cos(psi)).addScaledVector(up, Math.sin(psi));
        q.y.copy(rad).multiplyScalar(Math.cos(roll)).addScaledVector(ax, Math.sin(roll));
        q.z.copy(ax).multiplyScalar(Math.cos(roll)).addScaledVector(rad, -Math.sin(roll));
        if (top) q.z.addScaledVector(ex, -YAW_TOP).normalize(); // (the forearm comes up from the lower left: the hand lies a little across the rim)
        q.x.crossVectors(q.y, q.z);
        q.o.copy(C).addScaledVector(rad, R).addScaledVector(q.y, tube);
        // closed round the rim; at twelve the rim lies deeper in the fist; the thumb lies along the rim's near face, the fingers press together
        q.curl = 1; q.tube = tube; q.spread = -0.03; q.grip = top ? 0.02 : 0.014; q.thumb = 2; q.thumbAt = 2;
    };
    const setStyle = (name) => {
        const one = name === 'one-hand' && !!rest; if (style === (one ? 'one-hand' : 'ten-two')) return;
        style = one ? 'one-hand' : 'ten-two'; lying = one;
        at = one ? [Math.PI / 2, TEN_TWO] : [Math.PI - TEN_TWO, TEN_TWO];
        elbow0[0].set(C.x - (one ? 0.2 : 0.27), C.y + (one ? (body ? -0.26 : 0.07) : 0.03), C.z + 0.36);
        if (one) elbow0[1].copy(rest).addScaledVector(restZ, 0.36).setY(rest.y + 0.09); else elbow0[1].set(C.x + 0.27, C.y + 0.03, C.z + 0.36);
        for (const side of [0, 1]) { grip(side, 0, hands.pose[side]); restO[side].copy(hands.pose[side].o); }
    };
    setStyle('ten-two');
    const update = (dt, wheelAngle, head, pedal) => {
        const turn = follow(wheelAngle);
        hornT = Math.max(0, hornT - dt); horn += ((hornT > 0 ? 1 : 0) - horn) * (1 - Math.exp(-14 * dt)); if (horn < 1e-3 && hornT <= 0) horn = 0;
        body?.update(dt, head, pedal);
        for (let side = 0; side < 2; side++) {
            const q = hands.pose[side];
            grip(side, turn, q);
            if (side === 1 && horn > 0) { // the palm on the hub pad: a flat hand lying across it, fingers together, the wrist to the right
                const h = smooth(horn), psi = -0.35, c0 = q.curl;
                hY.copy(ax); hZ.copy(ex).multiplyScalar(Math.cos(psi)).addScaledVector(up, Math.sin(psi)); hX.crossVectors(hY, hZ);
                hO.copy(C).addScaledVector(ax, 0.049).addScaledVector(hZ, 0.03); // (the fingertips end at the pad's far edge, clear of the other arm)
                q.o.lerp(hO, h).addScaledVector(ax, 0.05 * Math.sin(Math.PI * h));
                q.y.lerp(hY, h).normalize(); q.z.lerp(hZ, h).addScaledVector(q.y, -q.z.dot(q.y)).normalize(); q.x.crossVectors(q.y, q.z);
                q.curl = c0 + (0.05 - c0) * h; q.tube = tube; q.thumb += (0.25 - q.thumb) * h; q.spread += (0.01 - q.spread) * h;
            }
            // the elbow goes half the way with the hand
            q.elbow.copy(elbow0[side]); q.elbow.x += (q.o.x - restO[side].x) * 0.5; q.elbow.y += (q.o.y - restO[side].y) * 0.7;
            if (!body) { q.shoulder.set(side ? SHOULDER.x : -SHOULDER.x, SHOULDER.y, SHOULDER.z).applyQuaternion(head.quaternion).add(head.position); continue; } // (no body: the upper arm ends under the camera)
            // with a body: the upper arm starts at its shoulder, which comes forward a little for a hand that is far away;
            // the elbow lies where a forearm and an upper arm of fixed length meet, on the side of the point above
            hands.wrist(q, wr); q.shoulder.copy(body.shoulder[side]); dir.subVectors(q.shoulder, wr);
            let far = dir.length(); const over = far - (FOREARM + UPPER_ARM - 0.012);
            if (over > 0) { const k = Math.min(REACH, over); q.shoulder.addScaledVector(dir, -k / far); far -= k; }
            dir.multiplyScalar(1 / dir.length());
            const span = Math.min(FOREARM + UPPER_ARM - 0.002, far), along = (FOREARM * FOREARM - UPPER_ARM * UPPER_ARM + span * span) / (2 * span), out = Math.sqrt(Math.max(0, FOREARM * FOREARM - along * along));
            pole.subVectors(q.elbow, wr); pole.addScaledVector(dir, -pole.dot(dir)); if (pole.lengthSq() < 1e-8) pole.set(0, -1, 0); pole.normalize();
            q.elbow.copy(wr).addScaledVector(dir, along).addScaledVector(pole, out);
        }
        hands.write(); ready = true;
    };
    return { mesh: hands.mesh, meshes: body ? [hands.mesh, body.mesh] : [hands.mesh], hands, body, update, setStyle, get style() { return style; }, honk(seconds = 0.42) { hornT = seconds; }, get ready() { return ready; },
        get triangles() { return hands.triangles + (body ? body.triangles : 0); } };
}

/**
 * The hands that hold what a visit's activity puts in them (spots/venue-activities.js): a glass, a bottle, a mug's
 * handle. The mesh lives in the camera's space, next to the held things.
 * hold(side, thing, { x, y, z, r, turn }): side 0 left / 1 right closes round an upright cylinder of radius r whose
 * axis passes (x, y, z) in the thing's own space, from the outer side turned `turn` rad toward the camera; the thing's
 * position and rotation carry the hand. rest(side): that hand is down, out of view. Then write().
 */
export function makeHeldHands() {
    const hands = new FirstPersonHands(handsMaterial(), { name: 'held-hands' });
    const rest = (side) => {
        const q = hands.pose[side], sx = side ? 1 : -1;
        q.o.set(sx * 0.35, -0.7, 0.5); q.x.set(1, 0, 0); q.y.set(0, 1, 0); q.z.set(0, 0, 1); q.curl = 0.5; q.tube = 0.03;
        q.elbow.set(sx * 0.35, -0.7, 0.9); q.shoulder.set(sx * 0.3, -0.5, 1.2);
    };
    const hold = (side, thing, { x = 0, y = 0, z = 0, r = 0.05, turn = 0.7 }) => {
        const q = hands.pose[side], sx = side ? 1 : -1, c = Math.cos(turn), s = Math.sin(turn);
        thing.updateMatrix(); const m = thing.matrix;
        q.x.set(0, -sx, 0).transformDirection(m); q.y.set(sx * c, 0, s).transformDirection(m); q.z.set(-sx * s, 0, c).transformDirection(m); // thumb up
        q.o.set(x, y, z).applyMatrix4(m).addScaledVector(q.y, r + 0.001);
        q.tube = r; q.curl = 1;
        q.elbow.set(sx * 0.27, -0.5, -0.26); q.shoulder.set(sx * 0.22, -0.36, 0.1);
    };
    rest(0); rest(1); hands.write();
    return { mesh: hands.mesh, hands, hold, rest, write: () => hands.write() };
}

/**
 * The rider's hands on a handlebar (spots/bike.js). `grip` = the right grip's centre in the space of the object that
 * carries the handlebar (the left is its mirror in x), `elbow` = the right elbow in the bike's space (forward −z,
 * ground y = 0), `tube` = the grip radius, `tilt` = how far the back of the hand faces forward (rad).
 * update(dt, bike, rig, bars, braking, sway): bike = the ridden bike's group, rig = the camera rig (both in the scene),
 * bars = the object that carries the handlebar (a child of bike), braking = the brake is on (the fingers reach out),
 * sway = the shoulders' rock with the pedal stroke (m).
 */
export function makeRiderHands({ grip, elbow, tube = 0.017, tilt = 0.4 }) {
    const hands = new FirstPersonHands(handsMaterial(), { name: 'rider-hands' });
    const qi = new THREE.Quaternion(), cy = Math.cos(tilt), sy = Math.sin(tilt), FING = [1, 1, 1, 1];
    let brake = 0;
    const update = (dt, bike, rig, bars, braking = false, sway = 0) => {
        brake += ((braking ? 1 : 0) - brake) * (1 - Math.exp(-10 * dt));
        qi.copy(bike.quaternion).invert();
        bars.updateMatrix(); const m = bars.matrix;
        for (let side = 0; side < 2; side++) {
            const q = hands.pose[side], sx = side ? 1 : -1;
            // back of the hand up and a little forward, the wrist behind the bar
            q.x.set(1, 0, 0).transformDirection(m); q.y.set(0, cy, -sy).transformDirection(m); q.z.set(0, sy, cy).transformDirection(m);
            q.o.set(sx * grip.x, grip.y, grip.z).applyMatrix4(m).addScaledVector(q.y, tube + 0.001);
            q.tube = tube; q.curl = 1; q.thumb = 1; q.spread = 0.02; FING[0] = FING[1] = 1 - 0.62 * brake; q.fingers = FING; // (braking: the index and middle fingers reach out to the lever, the others keep the grip)
            q.shoulder.set(sx * SHOULDER.x + sway * 0.5, SHOULDER.y, SHOULDER.z).applyQuaternion(rig.quaternion).add(rig.position).sub(bike.position).applyQuaternion(qi);
            q.elbow.set(sx * elbow.x + sway, elbow.y, elbow.z);
        }
        hands.write();
    };
    return { mesh: hands.mesh, hands, update, get triangles() { return hands.triangles; } };
}
