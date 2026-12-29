// The player's own hands and arms in first person (spec 17 "Driver's hands", spec 15 "Rented bikes"): one mesh, one draw
// call, for both arms. The hand is one continuous skin (hand-skin.js: palm, four fingers, thumb and wrist as a single
// smooth surface) that follows sixteen bones; the sleeve runs from a cuff on the forearm to the shoulder. Every
// first-person hand in the game uses PLAYER_ARM and this skin (the steering wheel, the bike's handlebar, what a venue
// activity puts in the hand).
//
// A pose says where the hand touches what it holds and how big that is; the fingers then close joint by joint until
// each phalanx lies on it (never through it), the thumb wraps the other way, lies along it or tucks in beside the
// index finger. The skin is placed on the CPU each frame (no allocation). The forearm runs from the wrist toward an
// elbow point, the upper arm from there to the shoulder. Outside the car that end is just under and behind the camera,
// behind the camera plane at every look angle, and the vertex shader keeps the arm from being cut open by the near
// plane (handsDepthPatch). In the car the driver has a body (first-person-body.js): there the upper arm joins its
// shoulder instead, over an elbow at fixed arm lengths.
import * as THREE from '../vendor/three.module.min.js';
import { handSkin, FINGERS, FINGER_Y, FINGER_FLAT, THUMB, BONES, WRIST_Z } from './hand-skin.js';

/** the player's arm: skin as the hand that holds a glass in the visits, a slate sleeve that reads against a dark dash */
export const PLAYER_ARM = { skin: '#c38d68', sleeve: '#5a5d63', cuff: '#46484d' };

const SEG = 12;                                 // sides of the sleeve
const WRIST = { y: 0.0165, z: WRIST_Z + 0.004 }; // the wrist's pivot (hand space)
const FOREARM = 0.27, CUFF = 0.014;             // wrist → elbow; where the sleeve starts on the forearm
// sleeve: [distance along the forearm from the wrist | −1 elbow | −2 past the elbow | −3 shoulder end, radius, cuff colour]
const ARM_RINGS = [[CUFF, 0.0305, 1], [CUFF + 0.022, 0.0325, 1], [CUFF + 0.03, 0.031, 0], [0.13, 0.037, 0], [FOREARM - 0.055, 0.041, 0], [-1, 0.043, 0], [-2, 0.044, 0], [-3, 0.052, 0]];
const ELBOW_OUT = 0.065, SHOULDER_CAP = 0.045;  // (the cap: how far the rounded end of the shoulder stands out)
const ARM_VERTS = ARM_RINGS.length * SEG + 2;
const GRIP = 0.012;                             // m behind the knuckle joints where a closed hand's palm lies on what it holds
const PINCH_BEND = [[0.95, 0.9, 0.4], [0.12, 0.1, 0.05]]; // the fingers of a hand that pinches at the fingertip, on the flat of the fingers
const MAX_BEND = [1.45, 1.8, 1.25];             // rad: how far a knuckle, a middle joint and an end joint bend
const TUCK = [[-0.42, 0.06, -0.9], [-0.12, -0.06, -0.99], [0.1, -0.22, -0.97]]; // the thumb's bones when it lies in beside the index finger
const PEN_CURL = [1, 1.12, 1.5, 1.75];            // a pinching hand's other fingers curl in further, index → little
const THUMB_X = -0.045;                         // m: where a thumb that wraps a tube crosses it (hand x)
for (const d of TUCK) { const l = Math.hypot(d[0], d[1], d[2]); d[0] /= l; d[1] /= l; d[2] /= l; }

/** one pose of an arm: the hand's frame (o = where the palm touches what it holds, x / y / z = the hand axes in the
 *  mesh's space: x across the palm, y out of the back of the hand, z toward the wrist), what it holds, where the arm goes.
 *  curl 0 … 1 = flat … closed round a tube of radius `tube` whose axis lies along x under o; thumb −1 = closes with the
 *  fingers, else 0 … 1 = how far it wraps the tube from the wrist's side. Optional: grip = m from the knuckle joints to
 *  o (−1: by the curl), spread 0 … 1 = fingers together … apart (−1: by the curl), bend = [knuckle, middle, end] the
 *  most each joint bends (rad), fingers = [index … little] share of the bend each finger takes, tuck 0 … 1 = the thumb
 *  lies in beside the index finger, along 0 … 1 = the thumb lies along the tube on the wrist's side, bowY / bowZ = how
 *  the tube's axis curves away from o (m per m² along x, hand space: a wheel's rim). pinch ≥ 0 = no tube: the thumb
 *  and the fingers hold something that thick between their pads (o = its middle; the fingers bend by `bend`), pinchAt
 *  0 = at the index fingertip (a pen, a fork), 1 = on the flat of the fingers (a book, a slice of bread). point 0 … 1 =
 *  the fingers take `bend` × `fingers` whatever lies under them (a hand that points or presses with the index finger).
 *  slant (rad) = the tube runs diagonally across the palm, from the base of the index finger to the heel of the hand on
 *  the little finger's side (a power grip): its axis is x turned that far toward +z (bowY / bowZ then count along it). */
function newPose() {
    return { o: new THREE.Vector3(), x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1),
        curl: 1, thumb: -1, tube: 0.02, elbow: new THREE.Vector3(), shoulder: new THREE.Vector3(),
        grip: -1, spread: -1, bend: null, fingers: null, tuck: 0, along: 0, bowY: 0, bowZ: 0, slant: 0, pinch: -1, pinchAt: 0, point: 0 };
}

const _f = new THREE.Vector3(), _u = new THREE.Vector3(), _n = new THREE.Vector3(), _t = new THREE.Vector3(), _U = new THREE.Vector3(), _c = new THREE.Vector3(),
    _w = new THREE.Vector3(), _e = new THREE.Vector3();
const smooth = (v) => { const t = Math.max(0, Math.min(1, v)); return t * t * (3 - 2 * t); };

// ---- bone matrices: 3 × 4, row-major, in hand space
/** M[o] = the turn by `ang` about the axis (ax, ay, az) through (px, py, pz) */
function setTurn(M, o, ax, ay, az, ang, px, py, pz) {
    const c = Math.cos(ang), s = Math.sin(ang), t = 1 - c;
    M[o] = t * ax * ax + c; M[o + 1] = t * ax * ay - s * az; M[o + 2] = t * ax * az + s * ay;
    M[o + 4] = t * ax * ay + s * az; M[o + 5] = t * ay * ay + c; M[o + 6] = t * ay * az - s * ax;
    M[o + 8] = t * ax * az - s * ay; M[o + 9] = t * ay * az + s * ax; M[o + 10] = t * az * az + c;
    M[o + 3] = px - (M[o] * px + M[o + 1] * py + M[o + 2] * pz); M[o + 7] = py - (M[o + 4] * px + M[o + 5] * py + M[o + 6] * pz); M[o + 11] = pz - (M[o + 8] * px + M[o + 9] * py + M[o + 10] * pz);
}
/** M[o] = the shortest turn that takes direction a to direction b, carrying the point p to the point q */
function setArc(M, o, a, b, p, q) {
    let vx = a[1] * b[2] - a[2] * b[1], vy = a[2] * b[0] - a[0] * b[2], vz = a[0] * b[1] - a[1] * b[0]; const c = a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    if (c < -0.9999) { vx = 0; vy = 0; vz = 0; }
    const k = 1 / (1 + Math.max(c, -0.9999));
    M[o] = 1 - k * (vy * vy + vz * vz); M[o + 1] = -vz + k * vx * vy; M[o + 2] = vy + k * vx * vz;
    M[o + 4] = vz + k * vx * vy; M[o + 5] = 1 - k * (vx * vx + vz * vz); M[o + 6] = -vx + k * vy * vz;
    M[o + 8] = -vy + k * vx * vz; M[o + 9] = vx + k * vy * vz; M[o + 10] = 1 - k * (vx * vx + vy * vy);
    M[o + 3] = q[0] - (M[o] * p[0] + M[o + 1] * p[1] + M[o + 2] * p[2]); M[o + 7] = q[1] - (M[o + 4] * p[0] + M[o + 5] * p[1] + M[o + 6] * p[2]); M[o + 11] = q[2] - (M[o + 8] * p[0] + M[o + 9] * p[1] + M[o + 10] * p[2]);
}
const _tmp = new Float32Array(24), _pt = [0, 0, 0];
const carry = (M, o, p, out) => { const x = p[0], y = p[1], z = p[2]; out[0] = M[o] * x + M[o + 1] * y + M[o + 2] * z + M[o + 3]; out[1] = M[o + 4] * x + M[o + 5] * y + M[o + 6] * z + M[o + 7]; out[2] = M[o + 8] * x + M[o + 9] * y + M[o + 10] * z + M[o + 11]; return out; };

// ---- closing on a tube: everything happens in the plane across the tube (y, z); an angle 0 points along −z (the
// fingers' way), a growing one turns toward −y (into the palm)
let _kz = 1; // (a slanted tube: the fingers' plane cuts it in an ellipse; z is scaled so distances are to its axis)
function segDist(py, pz, ay, az, by, bz) {
    pz *= _kz; az *= _kz; bz *= _kz;
    const dy = by - ay, dz = bz - az; let t = ((py - ay) * dy + (pz - az) * dz) / (dy * dy + dz * dz); t = t < 0 ? 0 : t > 1 ? 1 : t;
    return Math.hypot(py - ay - dy * t, pz - az - dz * t);
}
/** from angle `from` toward `to`: the last angle at which a bone of length L from (jy, jz) stays `need` clear of (cy, cz) */
function closeOn(cy, cz, need, jy, jz, L, from, to) {
    const ok = (a) => segDist(cy, cz, jy, jz, jy - Math.sin(a) * L, jz - Math.cos(a) * L) >= need;
    if (!ok(from)) return from;
    const step = to > from ? 0.09 : -0.09; let a = from;
    for (let i = 0; i < 40 && a !== to; i++) {
        const b = step > 0 ? Math.min(to, a + step) : Math.max(to, a + step);
        if (!ok(b)) { let u = a, v = b; for (let k = 0; k < 6; k++) { const m = (u + v) / 2; if (ok(m)) u = m; else v = m; } return u; }
        a = b;
    }
    return to;
}

// In one-hand driving the selector hand stays put while head bob moves the
// forearm. The last bone turns the wrist. Find the skin suffix it can affect,
// then include the neighbouring vertices whose smooth normals depend on it.
function driverSkinCache(hands) {
    const { bone, idx } = hands.skin, wrist = Math.max(0, bone.indexOf(BONES - 1) >> 2);
    let normal = wrist;
    for (let i = 0; i < idx.length; i += 3) {
        if (idx[i] >= wrist || idx[i + 1] >= wrist || idx[i + 2] >= wrist)
            normal = Math.min(normal, idx[i], idx[i + 1], idx[i + 2]);
    }
    const first = Math.floor(idx.findIndex(v => v >= normal) / 3) * 3;
    // Some of those triangles also touch earlier, unchanged normals. Save
    // that narrow seam during a partial update to keep the hot loop branchless.
    let seam = normal;
    for (let i = first; i < idx.length; i++) seam = Math.min(seam, idx[i]);
    const border = [0, hands.SIDE].map(base => hands.nor.subarray((base + seam) * 3, (base + normal) * 3));
    const saved = new Float32Array(border[0].length);
    const values = new Float64Array(12 + hands.M.length + 9);
    return { wrist, normal, first, values, previous: [null, null], border, saved };
}

// Compare the exact inputs to skinning after all grip, horn, body and joint
// animation has advanced. The shared bone array alone cannot identify a pose.
function firstMovedVertex(hands, side, ox, oy, oz, wrist, forearm) {
    const cache = hands.driverCache, next = cache.values, prev = cache.previous[side], q = hands.pose[side];
    next[0] = ox; next[1] = oy; next[2] = oz;
    q.x.toArray(next, 3); q.y.toArray(next, 6); q.z.toArray(next, 9);
    next.set(hands.M, 12);
    const sleeve = 12 + hands.M.length;
    wrist.toArray(next, sleeve); forearm.toArray(next, sleeve + 3); q.shoulder.toArray(next, sleeve + 6);
    if (!prev) { cache.previous[side] = next.slice(); return 0; }
    let i = 0;
    while (i < next.length && Object.is(next[i], prev[i])) i++;
    if (i === next.length) return hands.SIDE;
    prev.set(next);
    if (i < sleeve - 12) return 0;
    return i < sleeve ? cache.wrist : hands.NV;
}

function uploadArms(attr, size, left, right) {
    // Multiple updates before the next render (e.g. looking back) must
    // include all earlier changes without accumulating unbounded ranges.
    if (attr.updateRanges.length || (!left && !right)) {
        attr.clearUpdateRanges();
        attr.addUpdateRange(0, attr.array.length);
    } else {
        if (left < size) attr.addUpdateRange(left * 3, (size - left) * 3);
        if (right < size) attr.addUpdateRange((size + right) * 3, (size - right) * 3);
    }
    attr.needsUpdate = true;
}

/**
 * Both arms as one mesh. `material` needs vertex colours; with `aMat` the geometry also carries the cockpit material's
 * per-vertex (emissive, roughness, metalness, layer). Set the two poses (hands.pose[0] left, [1] right), then write().
 */
export class FirstPersonHands {
    constructor(material, { aMat = false, name = 'first-person-hands', arm = PLAYER_ARM } = {}) {
        const S = handSkin(), NV = S.pos.length / 3, SIDE = NV + ARM_VERTS, nv = SIDE * 2;
        this.skin = S; this.NV = NV; this.SIDE = SIDE;
        this.pos = new Float32Array(nv * 3); this.nor = new Float32Array(nv * 3); this.M = new Float32Array(BONES * 12); this.at = [0, 0, 0]; this.tip = [0, 0, 0];
        const col = new Float32Array(nv * 3), idx = [], sleeve = new THREE.Color(arm.sleeve), cuff = new THREE.Color(arm.cuff), tone = new THREE.Color();
        // (another person's arm: the skin's tones scaled by their skin over the player's)
        const own = new THREE.Color(PLAYER_ARM.skin), tint = new THREE.Color(arm.skin || PLAYER_ARM.skin), tr = tint.r / own.r, tg = tint.g / own.g, tb = tint.b / own.b;
        const am = aMat ? new Float32Array(nv * 4) : null;
        for (let side = 0; side < 2; side++) {
            const base = side * SIDE, flip = side === 0; // (the left hand is the mirrored skin: its triangles turn the other way)
            for (let i = 0; i < S.idx.length; i += 3) { if (flip) idx.push(base + S.idx[i], base + S.idx[i + 2], base + S.idx[i + 1]); else idx.push(base + S.idx[i], base + S.idx[i + 1], base + S.idx[i + 2]); }
            const armTri = (a, b, c) => idx.push(base + a, base + b, base + c); // (the sleeve is placed, not mirrored)
            const ab = NV, last = ab + 1 + (ARM_RINGS.length - 1) * SEG, capV = ab + ARM_VERTS - 1; // sleeve: the cuff's face point, the rings wrist → shoulder, the point that closes the shoulder
            for (let i = 0; i < SEG; i++) { armTri(ab, ab + 1 + (i + 1) % SEG, ab + 1 + i); armTri(capV, last + i, last + (i + 1) % SEG); }
            for (let k = 0; k < ARM_RINGS.length - 1; k++) for (let i = 0; i < SEG; i++) { const a = ab + 1 + k * SEG + i, b = ab + 1 + k * SEG + (i + 1) % SEG; armTri(a, b, a + SEG); armTri(b, b + SEG, a + SEG); }
            for (let v = 0; v < SIDE; v++) {
                const o = (base + v) * 3;
                if (v < NV) { tone.setRGB(S.col[v * 3], S.col[v * 3 + 1], S.col[v * 3 + 2], THREE.SRGBColorSpace); col[o] = tone.r * tr; col[o + 1] = tone.g * tg; col[o + 2] = tone.b * tb; if (am) am[(base + v) * 4 + 1] = 0.62; continue; }
                const ring = v > ab ? Math.min(ARM_RINGS.length - 1, Math.floor((v - ab - 1) / SEG)) : 0, c = (v === ab || ARM_RINGS[ring][2]) ? cuff : sleeve;
                const k = v === ab ? 0.5 : 1; // (the cuff's opening is in its own shade)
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
        this.index = g.index.array; this.skinTris = S.idx.length / 3; this.sideTris = idx.length / 6;
        this.mesh = new THREE.Mesh(g, material); this.mesh.name = name;
        this.mesh.frustumCulled = false; this.mesh.castShadow = false; this.mesh.receiveShadow = true;
        this.triangles = idx.length / 3;
        this.pose = [newPose(), newPose()];
    }
    /** place every vertex of both arms from the poses */
    write() {
        const left = this.side(0), right = this.side(1);
        if (!this.driverCache) { this.posAttr.needsUpdate = true; this.norAttr.needsUpdate = true; return; }
        if (left === this.SIDE && right === this.SIDE) return;
        uploadArms(this.posAttr, this.SIDE, left, right);
        uploadArms(this.norAttr, this.SIDE, left === this.driverCache.wrist ? this.driverCache.normal : left,
            right === this.driverCache.wrist ? this.driverCache.normal : right);
    }
    /** how far behind the knuckle joints a pose's hand touches what it holds (m) */
    gripOf(q) { return q.grip >= 0 ? q.grip : GRIP * smooth(q.curl * 1.4); }
    /** the hand-space point of a pose that lies on q.o → this.at; for a pinch also where the thumb's tip goes → this.tip */
    anchor(q, side) {
        const A = this.at;
        if (q.pinch < 0) { A[0] = 0; A[1] = 0; A[2] = this.gripOf(q); return A; }
        const F = FINGERS[0], flat = q.pinchAt >= 0.5, K = flat ? 1 : 2, bend = q.bend || PINCH_BEND[flat ? 1 : 0], share = q.fingers ? q.fingers[0] : 1;
        let jy = FINGER_Y, jz = F.z, acc = 0;
        for (let k = 0; k <= K; k++) { acc += bend[k] * share; const l = k === K ? F.len[k] * 0.55 : F.len[k]; jy -= Math.sin(acc) * l; jz -= Math.cos(acc) * l; }
        const ny = -Math.cos(acc), nz = Math.sin(acc), r = F.r[K + 1] * FINGER_FLAT, x = flat ? -0.02 : F.x + 0.003, far = r + q.pinch + THUMB.r[3] * 0.85;
        A[0] = x; A[1] = jy + ny * (r + q.pinch / 2); A[2] = jz + nz * (r + q.pinch / 2);
        this.tip[0] = x - 0.004; this.tip[1] = jy + ny * far; this.tip[2] = jz + nz * far;
        return A;
    }
    /** the wrist's pivot of a pose → out */
    wrist(q, out, side = 1) { const A = this.anchor(q), mx = side === 0 ? -1 : 1; return out.copy(q.o).addScaledVector(q.x, -mx * A[0]).addScaledVector(q.y, WRIST.y - A[1]).addScaledVector(q.z, WRIST.z - A[2]); }
    /** the bones of one hand (hand space) from its pose; fd = the forearm's direction in hand space */
    bones(q, fx, fy, fz) {
        const M = this.M, S = this.skin, curl = Math.max(0, Math.min(1, q.curl)), rho = q.tube / Math.max(curl, 0.02), g = this.gripOf(q);
        const cy0 = -rho, cz0 = g, spread = q.spread >= 0 ? q.spread : 0.45 * (1 - smooth(curl / 0.6));
        const pinch = q.pinch >= 0, cs = Math.cos(q.slant), sn = Math.sin(q.slant), tn = sn / cs;
        setTurn(M, 0, 1, 0, 0, 0, 0, 0, 0);
        if (!pinch) _kz = cs;
        // ---- fingers: each phalanx in turn bends until it lies on the tube
        for (let i = 0; i < 4; i++) {
            const F = FINGERS[i], J = S.fingers[i].joints, a = F.shut + (F.open - F.shut) * spread, sa = Math.sin(a), ca = Math.cos(a);
            const t2 = F.x * F.x / (cs * cs), cy = cy0 + q.bowY * t2, cz = cz0 + tn * F.x + q.bowZ * t2, share = q.fingers ? q.fingers[i] : 1;
            let jy = FINGER_Y, jz = F.z, acc = 0; const o = (1 + i * 3) * 12;
            setTurn(M, o, 0, 1, 0, F.open - a, J[0][0], J[0][1], J[0][2]); // the finger's own direction in the palm's plane
            for (let k = 0; k < 3; k++) {
                const need = rho + (F.r[k] + F.r[k + 1]) * 0.5 * FINGER_FLAT - 0.0004, most = (q.bend ? q.bend[k] : MAX_BEND[k]) * share;
                let b = pinch ? (q.bend || PINCH_BEND[q.pinchAt >= 0.5 ? 1 : 0])[k] * share * (q.pinchAt >= 0.5 ? 1 : PEN_CURL[i]) : closeOn(cy, cz, need, jy, jz, F.len[k], acc, acc + most) - acc;
                if (!pinch && q.point > 0) b += (most - b) * q.point;
                acc += b; jy -= Math.sin(acc) * F.len[k]; jz -= Math.cos(acc) * F.len[k];
                // the joint's turn about the finger's cross axis, through where the joint is now
                const prev = k === 0 ? o : o + (k - 1) * 12, at = carry(M, prev, J[k], _pt);
                setTurn(_tmp, 0, ca, 0, sa, -b, at[0], at[1], at[2]);
                for (let n = 0; n < 12; n++) _tmp[12 + n] = M[prev + n];
                mulTmp(M, o + k * 12);
            }
        }
        // ---- thumb: three directions (metacarpal, two phalanges)
        const T = S.thumb, D = THUMB.dir, L = THUMB.len, wrap = q.thumb >= 0 ? q.thumb : curl;
        const d0 = _d[0], d1 = _d[1], d2 = _d[2];
        for (let k = 0; k < 3; k++) for (let n = 0; n < 3; n++) _d[k][n] = D[k][n];
        if (pinch) { // the thumb's pad meets the fingers' through what is held
            const X = this.tip, C0 = T[0]; let ex = X[0] - C0[0], ey = X[1] - C0[1], ez = X[2] - C0[2]; const el = Math.hypot(ex, ey, ez); ex /= el; ey /= el; ez /= el;
            const ix = X[0] - ex * L[2] * 0.55 - C0[0], iy = X[1] - ey * L[2] * 0.55 - C0[1], iz = X[2] - ez * L[2] * 0.55 - C0[2], far0 = Math.hypot(ix, iy, iz), d = Math.min(far0, L[0] + L[1] - 0.001), ux = ix / far0, uy = iy / far0, uz = iz / far0;
            const al = (L[0] * L[0] - L[1] * L[1] + d * d) / (2 * d), out = Math.sqrt(Math.max(0, L[0] * L[0] - al * al));
            let px = -1, py = 0.5, pz = 0.4; const pd = px * ux + py * uy + pz * uz; px -= ux * pd; py -= uy * pd; pz -= uz * pd; const pl = Math.hypot(px, py, pz) || 1; px /= pl; py /= pl; pz /= pl;
            const mx = ux * al + px * out, my = uy * al + py * out, mz = uz * al + pz * out;
            blendDir(d0, mx, my, mz, 1); blendDir(d1, ux * d - mx, uy * d - my, uz * d - mz, 1); blendDir(d2, ex, ey, ez, 1);
        } else if (wrap > 0.01) { // round the tube from the wrist's side, the other way than the fingers; worked out across the
            // tube (its own frame: a slanted tube turned back onto x), the tube's axis where the thumb crosses it bowing
            // away from the palm as a rim does
            _kz = 1; const t0y = T[0][1], t0z = -T[0][0] * sn + T[0][2] * cs;
            const xm = -0.5 - 0.6 * sn, need = q.tube / Math.max(wrap, 0.3) + THUMB.r[1] + 0.001, c0 = Math.sqrt(1 - xm * xm), c1 = 0.954, c2 = 0.989, xb = THUMB_X * THUMB_X, cyT = -q.tube / Math.max(wrap, 0.3) + q.bowY * xb, czT = cz0 * cs + q.bowZ * xb;
            const a0 = closeOn(cyT, czT, need + 0.002, t0y, t0z, L[0] * c0, 0.1, 0.95);
            const my = t0y - Math.sin(a0) * L[0] * c0, mz = t0z - Math.cos(a0) * L[0] * c0;
            let s1 = a0; for (let n = 0; n < 16 && segDist(cyT, czT, my, mz, my - Math.sin(s1) * L[1] * c1, mz - Math.cos(s1) * L[1] * c1) < need - 0.001; n++) s1 += 0.1;
            const a1 = closeOn(cyT, czT, need - 0.001, my, mz, L[1] * c1, s1, a0 - 1.0);
            const iy = my - Math.sin(a1) * L[1] * c1, iz = mz - Math.cos(a1) * L[1] * c1, need2 = need - THUMB.r[1] + THUMB.r[2] - 0.001;
            let s2 = a1; for (let n = 0; n < 8 && segDist(cyT, czT, iy, iz, iy - Math.sin(s2) * L[2] * c2, iz - Math.cos(s2) * L[2] * c2) < need2; n++) s2 += 0.1;
            const a2 = closeOn(cyT, czT, need2, iy, iz, L[2] * c2, s2, a1 - 1.25);
            const fist = smooth((0.03 - q.tube) / 0.018); // round something thin the thumb turns in across the fingers
            const turn = (d, x, y, z) => blendDir(d, x * cs - z * sn, y, x * sn + z * cs, wrap);
            turn(d0, xm, -c0 * Math.sin(a0), -c0 * Math.cos(a0)); turn(d1, -0.3 + 0.55 * fist, -c1 * Math.sin(a1), -c1 * Math.cos(a1)); turn(d2, -0.15 + 0.75 * fist, -c2 * Math.sin(a2), -c2 * Math.cos(a2));
        }
        _kz = 1;
        if (q.tuck > 0.01) for (let k = 0; k < 3; k++) blendDir(_d[k], TUCK[k][0], TUCK[k][1], TUCK[k][2], q.tuck);
        if (q.along > 0.01) { // along the tube on the wrist's side: the end joint and the tip lie on it, the base reaches there
            const far = q.tube + THUMB.r[2] * 0.95, ang = 0.85, xi = -0.07, xt = xi - L[2];
            const iy = -q.tube + far * Math.cos(ang) + q.bowY * xi * xi, iz = g + far * Math.sin(ang) + q.bowZ * xi * xi;
            const ty = -q.tube + far * Math.cos(ang) + q.bowY * xt * xt, tz = g + far * Math.sin(ang) + q.bowZ * xt * xt;
            let ux = xi - T[0][0], uy = iy - T[0][1], uz = iz - T[0][2]; const far0 = Math.hypot(ux, uy, uz), d = Math.min(far0, L[0] + L[1] - 0.001); ux /= far0; uy /= far0; uz /= far0;
            const al = (L[0] * L[0] - L[1] * L[1] + d * d) / (2 * d), out = Math.sqrt(Math.max(0, L[0] * L[0] - al * al));
            let px = -1, py = -0.35, pz = 0.2; const pd = px * ux + py * uy + pz * uz; px -= ux * pd; py -= uy * pd; pz -= uz * pd; const pl = Math.hypot(px, py, pz) || 1; px /= pl; py /= pl; pz /= pl;
            const mx = ux * al + px * out, my = uy * al + py * out, mz = uz * al + pz * out; // (metacarpal: base → knuckle)
            blendDir(d0, mx / L[0], my / L[0], mz / L[0], q.along);
            blendDir(d1, (ux * d - mx) / L[1], (uy * d - my) / L[1], (uz * d - mz) / L[1], q.along);
            const tl = Math.hypot(xt - xi, ty - iy, tz - iz); blendDir(d2, (xt - xi) / tl, (ty - iy) / tl, (tz - iz) / tl, q.along);
        }
        setArc(M, 13 * 12, D[0], d0, T[0], T[0]);
        _q[0] = T[0][0] + d0[0] * L[0]; _q[1] = T[0][1] + d0[1] * L[0]; _q[2] = T[0][2] + d0[2] * L[0];
        setArc(M, 14 * 12, D[1], d1, T[1], _q);
        _q[0] += d1[0] * L[1]; _q[1] += d1[1] * L[1]; _q[2] += d1[2] * L[1];
        setArc(M, 15 * 12, D[2], d2, T[2], _q);
        // ---- the forearm's end of the skin turns about the wrist
        _q[0] = 0; _q[1] = WRIST.y; _q[2] = WRIST.z; _z[0] = fx; _z[1] = fy; _z[2] = fz;
        setArc(M, 16 * 12, Z_AXIS, _z, _q, _q);
    }
    side(side) {
        const q = this.pose[side], S = this.skin, P = this.pos, N = this.nor, mx = side === 0 ? -1 : 1, O = q.o, X = q.x, Y = q.y, Z = q.z, M = this.M;
        const base = side * this.SIDE, NV = this.NV;
        // ---- arm first: the forearm's direction turns the wrist end of the skin
        const W = this.wrist(q, _w, side);
        _f.subVectors(q.elbow, W).normalize();
        this.bones(q, mx * _f.dot(X), _f.dot(Y), _f.dot(Z)); const A = this.anchor(q);
        // ---- skin: every vertex follows its bones
        const SP = S.pos, SB = S.bone, SW = S.weight, ox = O.x - X.x * mx * A[0] - Y.x * A[1] - Z.x * A[2], oy = O.y - X.y * mx * A[0] - Y.y * A[1] - Z.y * A[2], oz = O.z - X.z * mx * A[0] - Y.z * A[1] - Z.z * A[2];
        const start = this.driverCache ? firstMovedVertex(this, side, ox, oy, oz, W, _f) : 0;
        if (start === this.SIDE) return start;
        for (let v = start; v < NV; v++) {
            const x = SP[v * 3], y = SP[v * 3 + 1], z = SP[v * 3 + 2]; let lx = 0, ly = 0, lz = 0;
            for (let k = 0; k < 4; k++) {
                const w = SW[v * 4 + k]; if (w === 0) break; const b = SB[v * 4 + k] * 12;
                lx += w * (M[b] * x + M[b + 1] * y + M[b + 2] * z + M[b + 3]); ly += w * (M[b + 4] * x + M[b + 5] * y + M[b + 6] * z + M[b + 7]); lz += w * (M[b + 8] * x + M[b + 9] * y + M[b + 10] * z + M[b + 11]);
            }
            lx *= mx; const o = (base + v) * 3;
            P[o] = ox + X.x * lx + Y.x * ly + Z.x * lz; P[o + 1] = oy + X.y * lx + Y.y * ly + Z.y * lz; P[o + 2] = oz + X.z * lx + Y.z * ly + Z.z * lz;
        }
        // smooth normals from the placed skin
        const I = this.index, i0 = side * this.sideTris * 3;
        const partial = start > 0 && start < NV, cache = this.driverCache;
        const normal = partial ? cache.normal : start;
        const first = partial ? cache.first : start === NV ? this.skinTris * 3 : 0;
        if (partial) cache.saved.set(cache.border[side]);
        const from = (base + normal) * 3;
        N.fill(0, from, (base + NV) * 3);
        for (let i = i0 + first, e = i0 + this.skinTris * 3; i < e; i += 3) {
            const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3;
            const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
            const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
            N[a] += nx; N[a + 1] += ny; N[a + 2] += nz; N[b] += nx; N[b + 1] += ny; N[b + 2] += nz; N[c] += nx; N[c + 1] += ny; N[c + 2] += nz;
        }
        if (partial) cache.border[side].set(cache.saved);
        for (let v = normal; v < NV; v++) { const o = (base + v) * 3, l = Math.hypot(N[o], N[o + 1], N[o + 2]) || 1; N[o] /= l; N[o + 1] /= l; N[o + 2] /= l; }
        // ---- sleeve: cuff → forearm → elbow → upper arm, one skin bent in the plane of the three points
        const E = _e.copy(W).addScaledVector(_f, FOREARM);
        _u.subVectors(q.shoulder, E); const upper = _u.length() || 1; _u.multiplyScalar(1 / upper);
        _n.crossVectors(_f, _u); if (_n.lengthSq() < 1e-5) _n.crossVectors(_f, X); _n.normalize();
        const ab = base + NV; let o = ab * 3;
        P[o] = W.x + _f.x * CUFF; P[o + 1] = W.y + _f.y * CUFF; P[o + 2] = W.z + _f.z * CUFF; N[o] = -_f.x; N[o + 1] = -_f.y; N[o + 2] = -_f.z;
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
        return start;
    }
}
const _d = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], _q = [0, 0, 0], _z = [0, 0, 0], Z_AXIS = [0, 0, 1];
/** d ← the direction a share t of the way from d to (x, y, z) */
function blendDir(d, x, y, z, t) {
    const l0 = Math.hypot(x, y, z) || 1; d[0] += (x / l0 - d[0]) * t; d[1] += (y / l0 - d[1]) * t; d[2] += (z / l0 - d[2]) * t;
    const l = Math.hypot(d[0], d[1], d[2]) || 1; d[0] /= l; d[1] /= l; d[2] /= l;
}
/** M[o] = _tmp[0] · _tmp[12] */
function mulTmp(M, o) {
    for (let r = 0; r < 3; r++) {
        const x = _tmp[r * 4], y = _tmp[r * 4 + 1], z = _tmp[r * 4 + 2];
        M[o + r * 4] = x * _tmp[12] + y * _tmp[16] + z * _tmp[20]; M[o + r * 4 + 1] = x * _tmp[13] + y * _tmp[17] + z * _tmp[21];
        M[o + r * 4 + 2] = x * _tmp[14] + y * _tmp[18] + z * _tmp[22]; M[o + r * 4 + 3] = x * _tmp[15] + y * _tmp[19] + z * _tmp[23] + _tmp[r * 4 + 3];
    }
}

/** Material patch: the arms run back to the camera, so the near plane must not cut them open. Chain after any other
 *  onBeforeCompile; `key` names the program. */
export function handsDepthPatch(material, key) {
    const prev = material.onBeforeCompile;
    material.onBeforeCompile = (sh, r) => {
        prev?.call(material, sh, r);
        sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\ngl_Position.z = max(gl_Position.z, -0.999 * gl_Position.w);');
    };
    material.customProgramCacheKey = () => key;
    return material;
}
/** the arms' material outside the car (the bike, a visit): lit by the scene like everything else in it */
export function handsMaterial() {
    return handsDepthPatch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0 }), 'firstPersonHands1');
}

/** where the upper arms end: a point under and a little behind the camera, in the camera's own frame (m) */
const SHOULDER = { x: 0.16, y: -0.27, z: 0.06 };

/**
 * Where each hand holds the steering wheel's rim, turn by turn: hand over hand at a big turn, the hands back home when
 * the wheel is straight again (pure logic, no three.js; game/dev/rim-grips.test.mjs). Angles: A = the wheel group's
 * rotation.z (+ = anticlockwise as the driver sees it); a hand's own angle s = how far round the rim from the outer
 * three / nine o'clock toward twelve on its own side (the right hand s = ψ, the left hand s = π − ψ, ψ = the rim
 * point's angle from three o'clock, anticlockwise). Ten and two = s π/6 for both hands.
 * A holding hand (mode 'hold') keeps its point g of the rim (ψ = g + A) and rides with it.
 * Ten and two (Seattle): past what its wrist and arm reach comfortably (s < lo: down past four o'clock on its own side;
 * s > hi: over the top to about ten / two o'clock on the other side) a hand lets go, lifts off the rim and travels
 * (mode 'move', a short eased arc) to a point upstream: over the other arm toward the top (s ≈ high, `cross`: its arm
 * is the one over) after going down, back to its own side (s ≈ low) after going over the top, never closer than `gap`
 * to the other hand where it arrives (`land`), and grips again; the other hand keeps holding and turning the wheel
 * meanwhile. Once the hand that crossed over the other arm holds, the hand under it lets go and goes back to its own
 * side (pose `arc`: over the other arm on a high arc, or out from under it low). While the wheel unwinds, a hand grips
 * again at its own home point of the rim (as near as it reaches), so the hands arrive home with the wheel. A hand lets
 * go only while the other one holds (never both off); a hand that would be carried past its reach while the other is
 * off lets the rim slide through its grip at the edge of its reach instead, and the other one, once close, too; back
 * near straight ahead with the wheel still, the hands go home one at a time (a grip near home slides there).
 * One hand (Bucharest): the right hand rests on the gear selector (mode 'rest') and never leaves it; the left one steers
 * alone (`oneHand`): past its reach (`one.lo` / `one.hi`), with the wheel off centre (`one.band`) and still turning
 * that way for `one.dwell` s after a grip of at least `one.held` s, it lets go and grips again further back on the left
 * of the rim (`one.high` / `one.low`) at no more than `one.speed` rad/s, the wheel unheld for that short move; while the wheel unwinds the rim slides back
 * through the loose fist, which at straight ahead slides (or from far round moves) back to twelve.
 * Small corrections never move a grip. Deterministic for a given series of (dt, A); thresholds in time and angle, so
 * the frame rate does not change what the hands do.
 */
export const REGRIP = {
    lo: -0.6, hi: 2.6, over: 0.3,   // rad (own s): where a holding hand lets go; how far past that the rim may carry it before it slides through the grip
    high: 2.2, low: 0.15,           // rad (own s): where a hand grips again, over the top / back on its own side
    gap: 1.1,                       // rad: the least room between the two hands on the rim (more than a hand's width: the arm over the other one comes back across it)
    travel: [0.16, 0.3], rest: 0.34, // s: a move on the rim (shorter when the wheel turns fast); between the selector and the rim
    room: 2.3, make: 6,           // rad of rim the hand crossed over makes between itself and the arriving one, sliding along the rim at rad/s
    hold: 0.1,                      // s: the least time a hand holds before it, or the other one, lets go
    one: { lo: 0.35, hi: 2.3, high: 1.45, low: 0.45, slide: 0.25, far: 0.6, band: 0.45, dwell: 0.12, held: 0.3, speed: 5 }, // one-hand style (left s, rad): where the left hand lets go, down its side (≈ twenty to ten) / over the top (≈ half past one); where it grips again, just left of twelve to pull down / ≈ half past nine to pull up and over; rad/s toward straight ahead that slides the rim through the loose fist; how far from twelve it lifts off to go home rather than slide; rad of wheel either side of straight ahead in which it never lets go; s it must be past its reach, still turning on, and s it must have held, before it lets go; rad/s (along the rim) the hand travels at most on average
    centre: 0.35, still: 0.45, calm: 0.6, // rad: "straight ahead" for going home; s the wheel must be still; rad/s that counts as still
    home: 0.1,                      // rad: a grip this close to its home point is home
};
export function rimGrips(style = 'ten-two') {
    const R = REGRIP, PI = Math.PI, H = [0, 1].map((side) => ({ side, mode: 'hold', g: 0, home: 0, held: 1, t: 0, dur: 0, s0: 0, gT: 0, to: '', cross: false, pass: false, keep: 0 }));
    let one = false, lastA = null, omega = 0, still = 0, lo = R.lo, hi = R.hi;
    const sOf = (side, psi) => side ? psi : PI - psi; // (also ψ from s)
    const hard = (s) => Math.max(lo - R.over, Math.min(hi + R.over, s));
    const ease = (t) => { const u = Math.max(0, Math.min(1, t)); return u * u * (3 - 2 * u); };
    const reset = (name) => {
        one = name === 'one-hand'; lo = one ? R.one.lo : R.lo; hi = one ? R.one.hi : R.hi;
        H[0].home = one ? PI / 2 : PI - PI / 6; H[1].home = PI / 6;
        for (const h of H) { h.mode = 'hold'; h.g = h.home; h.held = 1; h.t = 0; h.cross = false; }
        if (one) H[1].mode = 'rest';
        lastA = null; omega = 0; still = 0; past1 = 0;
    };
    /** where a moving hand grips the rim (own s): its target point of the rim, but never closer than `gap` to the other
     *  hand on the side it set out for, and within reach */
    const land = (h, A) => {
        let sT = Math.max(lo, Math.min(hi, sOf(h.side, h.gT + A))); const o = H[1 - h.side]; // (it grips within its comfortable reach even if the rim has turned on past it)
        if (h.keep && o.mode === 'hold') { const so = sOf(h.side, o.g + A); sT = hard(h.keep > 0 ? Math.max(sT, so + R.gap) : Math.min(sT, so - R.gap)); }
        return sT;
    };
    /** the hand's own s now (a moving hand: where its arc has got to) */
    const sNow = (h, A) => {
        if (h.mode === 'hold') return sOf(h.side, h.g + A);
        if (h.mode === 'move') { const sT = land(h, A); return h.to === 'rest' ? h.s0 : h.s0 === null ? sT : h.s0 + (sT - h.s0) * ease(h.t); }
        return null;
    };
    const holding = (h) => h.mode === 'hold' && h.held >= R.hold;
    /** start a move of hand h: to the rim point of own angle s (or 'rest'), from the rim (or from the selector) */
    const go = (h, A, s, to = 'rim') => {
        const from = h.mode === 'rest' ? null : sOf(h.side, h.g + A);
        h.s0 = from; h.to = to; h.t = 0; h.mode = 'move'; if (to === 'rest') h.cross = false;
        h.dur = to === 'rest' || from === null ? R.rest : Math.max(R.travel[0], Math.min(R.travel[1], R.travel[1] - 0.015 * Math.abs(omega)));
        if (to === 'rim') h.gT = sOf(h.side, s) - A;
        if (one && to === 'rim' && from !== null) h.dur = Math.max(h.dur, Math.abs(s - from) / R.one.speed); // (one hand: never faster than a hand moves along the rim)
        const o = H[1 - h.side]; h.keep = to === 'rim' && o.mode === 'hold' ? Math.sign(s - sOf(h.side, o.g + A)) : 0; // (which side of the other hand it grips on)
        h.pass = to === 'rim' && from !== null && o.mode === 'hold' && (o.g - h.g) * (o.g - h.gT) < 0; // (its way along the rim passes the other hand)
    };
    /** where hand h grips again: 'high' = toward the top (over the other arm), 'low' = back on its own side */
    const target = (h, A, kind) => {
        const o = H[1 - h.side], so = o.mode === 'rest' ? null : sOf(h.side, sOf(o.side, sNow(o, A)) /* ψ of the other hand */);
        const ds = (h.side ? omega : -omega);
        let s = kind === 'high' ? R.high : R.low;
        s -= ds * (h.mode === 'rest' ? R.rest : R.travel[0]) * 0.5; // (the rim moves on while the hand travels)
        if (A * omega < 0) s = sOf(h.side, h.home + A); // (unwinding: the point of the rim that brings it home at straight ahead)
        s = Math.max(R.lo + 0.1, Math.min(R.hi - 0.05, s));
        // keep the gap to the other hand where this one arrives: the other one rides on with the rim, but only up to the
        // edge of its reach, where the rim slides through it and it stays put while this one's point comes on
        if (so !== null && o.mode === 'hold') {
            const dur = h.mode === 'rest' ? R.rest : R.travel[1], os = sOf(o.side, o.g + A), dso = o.side ? omega : -omega;
            const oA = sOf(h.side, sOf(o.side, hard(os + dso * dur))), sA = s + ds * dur;
            if (Math.abs(sA - oA) < R.gap) { const up = oA + R.gap, dn = oA - R.gap; s += (kind === 'high' ? (up - ds * dur <= R.hi ? up : dn) : (dn - ds * dur >= R.lo ? dn : up)) - sA; }
        } else if (so !== null && Math.abs(s - so) < R.gap) {
            const up = so + R.gap, dn = so - R.gap;
            s = kind === 'high' ? (up <= R.hi ? up : dn) : (dn >= R.lo ? dn : up);
        }
        return s;
    };
    /** the one-hand style: only the left hand steers (the right one stays on the selector); past its reach it lets go
     *  and grips again further back on the left of the rim (shuffling), no other hand holding meanwhile */
    let past1 = 0; // (one-hand: s the left hand has been past its reach and still carried on)
    const oneHand = (dt, A) => {
        const h = H[0], O = R.one; if (h.mode !== 'hold') { past1 = 0; return; }
        const s = sOf(0, h.g + A), ds = -omega; // (ds: how fast the rim carries the hand on, own s per s)
        const out = s < O.lo ? -1 : s > O.hi ? 1 : 0;
        // lets go only after a sustained turn: past its reach, still carried on further, for a while, well away from
        // straight ahead, having held a while (small or quick corrections never move the grip: the hand rides the rim)
        past1 = out && Math.sign(ds) === out && Math.abs(ds) > R.calm * 0.5 && Math.abs(A) > O.band ? past1 + dt : 0;
        if (past1 >= O.dwell && h.held >= O.held) { // over the top → back down to ≈ half past nine; down the side → back up to just left of twelve
            const want = (out > 0 ? O.low : O.high) - ds * R.travel[1] * 0.7; // (the rim moves on while the hand travels)
            go(h, A, Math.max(O.lo, Math.min(O.hi - 0.1, want))); past1 = 0; return;
        }
        if (still < R.still || Math.abs(A) > R.centre) return;
        const d = h.home - h.g; if (Math.abs(d) < 1e-9) return;
        if (Math.abs(d) > O.far && h.held >= R.hold) { go(h, A, sOf(0, h.home + A)); return; } // (far from twelve: lifts off and goes there)
        h.g += Math.sign(d) * Math.min(Math.abs(d), 1.6 * dt); // (near: the loose fist slides the last bit along the rim)
    };
    const step = (dt, A) => {
        dt = Math.max(0, dt);
        if (lastA === null) lastA = A;
        const dA = A - lastA, w = dt > 0 ? dA / dt : 0; lastA = A;
        omega += (w - omega) * (1 - Math.exp(-dt * 25));
        still = Math.abs(omega) < R.calm ? still + dt : 0;
        const near = H[0].mode === 'hold' && H[1].mode === 'hold' ? Math.abs(H[0].g - H[1].g) : Infinity; // (rad of rim between two holding hands)
        for (const h of H) {
            h.g0 = h.g;
            if (h.mode === 'move') {
                h.t += dt / h.dur;
                if (h.t >= 1) { if (h.to === 'rest') h.mode = 'rest'; else { h.mode = 'hold'; h.g = sOf(h.side, land(h, A)) - A; } h.held = 0; h.t = 0; }
            } else if (h.mode === 'hold') {
                h.held += dt;
                if (one && A * omega < 0 && Math.abs(omega) > R.one.slide && Math.abs(h.g - dA - h.home) < Math.abs(h.g - h.home)) h.g -= dA; // (one-hand style, the wheel unwinding: it slides back through the loose fist, the hand stays)
                const o = H[1 - h.side];
                if (!one && o.mode === 'move' && o.cross && o.to === 'rim') { // (making room: the hand the other one crosses over slides on along the rim, away from where that one grips)
                    const d = h.g - o.gT, need = R.room - Math.abs(d); if (need > 0) h.g += Math.sign(d || 1) * Math.min(need, R.make * dt);
                }
                const s = sOf(h.side, h.g + A), c = hard(s); if (c !== s) h.g = sOf(h.side, c) - A; // (the rim slides through the grip at the edge of the reach)
            }
        }
        // two holding hands never close in on each other: when one is held at the edge of its reach (the rim slides
        // through it), the rim slides through the other one too once they are this close
        if (H[0].mode === 'hold' && H[1].mode === 'hold' && dA !== 0) {
            const d = Math.abs(H[0].g - H[1].g);
            if (d < R.gap * 1.2 && d < near) for (const h of H) if (Math.abs(h.g - h.g0) < 1e-12) h.g -= dA;
        }
        for (const h of H) { const o = H[1 - h.side]; if (h.cross && h.mode === 'hold' && o.mode === 'hold' && sOf(0, H[0].g + A) + sOf(1, H[1].g + A) < PI - 0.1) h.cross = false; } // (the arms no longer crossed)
        if (H[0].mode === 'move' || H[1].mode === 'move') return;
        if (one) { oneHand(dt, A); return; }
        // a hand past its reach lets go (the one further past first) when the other one holds (at once if the rim
        // already slides through its grip at the edge of its reach)
        const past = (h) => { if (h.mode !== 'hold') return 0; const s = sOf(h.side, h.g + A); return s < R.lo ? R.lo - s : s > R.hi ? s - R.hi : 0; };
        const order = past(H[0]) >= past(H[1]) ? [H[0], H[1]] : [H[1], H[0]];
        for (const h of order) {
            if (past(h) <= 0 || h.held < R.hold) continue;
            const o = H[1 - h.side], s = sOf(h.side, h.g + A);
            if (holding(o) || (o.mode === 'hold' && past(h) >= R.over - 1e-6)) { go(h, A, target(h, A, s < R.lo ? 'high' : 'low')); if (s < R.lo) { h.cross = true; o.cross = false; } return; } // (going high = over the other arm)
        }
        // arms crossed (the right hand left of the left one) as soon as the hand that crossed over grips: the hand under
        // it lets go and goes back to its own side
        if (H[0].mode === 'hold' && H[1].mode === 'hold' && sOf(0, H[0].g + A) + sOf(1, H[1].g + A) > PI + 0.05) {
            const h = H[0].held >= H[1].held ? H[0] : H[1]; if (h.held >= R.hold) { go(h, A, target(h, A, 'low')); return; } // (as soon as the other one grips)
        }
        // home: wheel straight and still, one hand at a time
        if (still < R.still || Math.abs(A) > R.centre) return;
        for (const h of H) if (h.mode === 'hold' && Math.abs(h.g - h.home) <= R.home) { const d = h.home - h.g; h.g += Math.sign(d) * Math.min(Math.abs(d), 0.5 * dt); } // (a grip near home slides the last bit)
        for (const h of H) {
            const o = H[1 - h.side];
            if (h.mode === 'hold' && Math.abs(h.g - h.home) > R.home && holding(o) && h.held >= R.hold) { go(h, A, sOf(h.side, h.home + A)); return; }
        }
    };
    /** what hand `side` does now: psi = the rim point it is at (or comes from / goes to), rim 1 = at the rim … 0 = on
     *  the selector, lift 0 … 1 = how far off the rim on its arc, open 0 … 1 = how far its fingers have let go, span =
     *  rad of rim the arc covers */
    const pose = (side, A, out = {}) => {
        const h = H[side], o = H[1 - side];
        out.over = h.cross ? 1 : o.cross ? -1 : 0; // (1 = this arm crosses over the other one, −1 = the other one crosses over it)
        out.arc = h.mode !== 'move' || h.to !== 'rim' || h.s0 === null ? 0 : h.cross ? 1 : o.cross ? -1 : h.pass ? 1 : 0; // (a move over the other arm, under it, or past the other hand: over it)
        if (h.mode === 'rest') { out.psi = PI / 6 + A; out.rim = 0; out.lift = 0; out.open = 0; out.span = 0; return out; }
        const s = h.mode === 'hold' ? sOf(side, h.g + A) : h.s0 === null || h.to === 'rest' ? (h.s0 === null ? land(h, A) : h.s0) : sNow(h, A);
        out.psi = sOf(side, s);
        out.span = h.mode === 'move' && h.s0 !== null && h.to === 'rim' ? Math.abs(land(h, A) - h.s0) : 0;
        if (h.mode === 'hold') { out.rim = 1; out.lift = 0; out.open = 0; return out; }
        const t = Math.max(0, Math.min(1, h.t)), e = ease(t);
        out.rim = h.s0 === null ? e : h.to === 'rest' ? 1 - e : 1;
        out.lift = Math.sin(PI * t); out.open = ease(Math.min(t, 1 - t) / 0.18);
        return out;
    };
    reset(style);
    return { hands: H, reset, step, pose, sOf, get omega() { return omega; } };
}

/**
 * How far the cockpit's steering wheel is turned (player.js), from the steering input: a driver turns the wheel at a
 * hand's pace, not at once. The wheel follows the input (−1 … 1, + = right) with its turning speed and its speeding up /
 * slowing down limited (a time-optimal ramp, no overshoot), so a quick keyboard tap is a small, smooth movement and a
 * held key turns it to full lock in about 0.9 s; `scale` 0 … 1 = how much of the full lock the car has at its speed
 * (player.js: the speed-sensitive steering lock over the lock at a standstill), so the same tap turns the wheel less at
 * speed. angle = the wheel group's rotation.z (rad, − = clockwise). Sub-stepped: the same at any frame rate.
 */
export const STEER_WHEEL = { lock: 1.6, rate: 1.5, accel: 6, step: 1 / 240 }; // rad of wheel at full lock; full locks / s at most; full locks / s² at most; s per sub-step
export function steerWheel() {
    const W = STEER_WHEEL; let u = 0, v = 0, k = 1; // (u: share of full lock, v: its speed, k: the lock scale, eased)
    return {
        step(dt, input, scale = 1) {
            const n = Math.max(1, Math.ceil(Math.max(0, dt) / W.step)), h = Math.max(0, dt) / n;
            for (let i = 0; i < n; i++) {
                k += (scale - k) * (1 - Math.exp(-4 * h));
                const d = Math.max(-1, Math.min(1, input)) - u, want = Math.sign(d) * Math.min(W.rate, Math.sqrt(2 * W.accel * Math.abs(d)));
                v += Math.max(-W.accel * h, Math.min(W.accel * h, want - v)); u += v * h;
            }
            return this.angle;
        },
        reset() { u = 0; v = 0; k = 1; },
        get angle() { return -u * k * W.lock; },
    };
}

/**
 * The driver's hands on the steering wheel (vehicle-cockpit.js). Coordinates = the cockpit's; `wheel` = { pos, tilt, r,
 * tube } of the cockpit's wheel, `rest` = where a hand lies on the centre console (the gear selector), `body` = the
 * driver's body (first-person-body.js): the arms then join its shoulders and bend at an elbow of their own.
 * setStyle(name): 'ten-two' = both hands grip the rim at ten and two, the thumbs round it on the driver's side;
 * 'one-hand' = the left hand as a loose fist over the top of the rim at twelve, the right one resting on the gear
 * selector, the index finger out on its buttons (DRIVER_HOLD picks one per city).
 * update(dt, wheelAngle, head, pedal): wheelAngle = the wheel group's rotation.z; head = the camera holder (position +
 * rotation in cockpit space); pedal −1 … 1 = brake … accelerator for the body's right foot. Where each hand holds the
 * rim, and when it lets go and grips again (hand over hand), is rimGrips' (above); a hand that travels lifts off the
 * rim on a short arc with its fingers open. A hand on the rim holds it in a power grip (the rim diagonally across the
 * palm, from the base of the index finger to the heel of the hand, the thumb round it the other way): the grip turns
 * with the rim and gives in a
 * little to the forearm, the back of the hand stays toward the driver's eye, the wrist bends within its range and the
 * elbow follows the hand (out and up for a hand that crosses over the wheel, down and in for one that goes down its
 * side, never in across the chest). Arms crossed (hand over hand): the crossing hand travels on an arc lifted toward
 * the driver; the arm under it drops its elbow, grips more from outside and leaves low across the wheel's face (XARM),
 * so the arms do not pass through each other (game/dev/driver-arms-clear.test.mjs). honk(): the right palm goes
 * to the hub pad and back.
 */
export const DRIVER_HOLD = { bucharest: 'one-hand', seattle: 'ten-two' };
const UPPER_ARM = 0.33, REACH = 0.06;           // m shoulder → elbow; how far a shoulder comes forward for a far hand
const ROLL = { rest: 0.7, min: -0.4, max: 1.2, top: 0.3 }; // rad the wrist lies round the rim from straight toward the driver (+ = over the top, toward the hub)
const SLANT = { rest: 0.45, min: 0.25, max: 0.85 }; // rad the rim runs across the palm from square (a power grip: index base → heel of the hand)
// arms crossed, hand over hand: m the elbow of the arm under drops and goes out; m a hand coming out from under lifts
// toward the driver / dips in across the wheel's face; rad the grip of the arm under rolls down, and how much squarer
// both grips get; m the arc of a hand going over the other arm (up the wheel's face / toward the driver); the least
// share of an elbow's way out to its own side
const XARM = { down: 0.6, out: 0.1, lift: 0.015, dip: 0.1, roll: 1, square: 0.3, arc: 0.04, arcBack: 0.12, elbow: 0.2 };
const BACK_EYE = 0.3, FLEX = 0.85, FOLLOW = 1.5, ADAPT = 0.2; // the least the back of a hand on the rim faces the driver's eye (cos); rad the wrist bends at most; how hard the elbow follows the hand; share of the forearm's pull the grip gives in to
export function makeDriverHands(material, wheel, { rest = null, body = null } = {}) {
    const hands = new FirstPersonHands(material, { aMat: true, name: 'driver-hands' });
    hands.driverCache = driverSkinCache(hands);
    const C = wheel.pos, R = wheel.r, tube = wheel.tube + 0.0012;
    const ax = new THREE.Vector3(0, -Math.sin(wheel.tilt), Math.cos(wheel.tilt)), up = new THREE.Vector3(0, Math.cos(wheel.tilt), Math.sin(wheel.tilt)), ex = new THREE.Vector3(1, 0, 0);
    const rad = new THREE.Vector3(), tan = new THREE.Vector3(), hO = new THREE.Vector3(), hX = new THREE.Vector3(), hY = new THREE.Vector3(), hZ = new THREE.Vector3(), wr = new THREE.Vector3(), dir = new THREE.Vector3(), pole = new THREE.Vector3();
    const restZ = new THREE.Vector3(-0.15, -0.25, 0.95).normalize(); // the resting hand's wrist: back, a little toward the driver (the forearm's way) and down (the heel low on the selector, the knuckles up)
    const roll = [ROLL.rest, ROLL.rest], slant = [SLANT.rest, SLANT.rest], cross = [0, 0]; // cross: −1 … 1 = this arm under … over the other one (eased)
    let horn = 0, hornT = 0, ready = false, style = '', lying = false; const LIFT = 0.035; // (m: how far toward the driver a travelling hand lifts off the rim)
    const grips = rimGrips('ten-two'), st = {}, sel = newPose(), bendMix = [0, 0, 0], shareMix = [0, 0, 0, 0];
    /** the right hand on the console's buttons, palm down: the heel of the hand on the housing, the index finger on a
     *  button, the others loosely curled onto the housing, the thumb in beside them */
    const onSelector = (q) => {
        q.grip = 0.03; q.spread = 0.08; q.bend = POINT_BEND; q.fingers = POINT_SHARE; q.tuck = 1; q.along = 0; q.bowY = 0; q.bowZ = 0; q.thumb = 0; q.point = 1; q.slant = 0;
        q.z.copy(restZ); q.x.set(0, 1, 0).cross(q.z).normalize(); q.y.crossVectors(q.z, q.x);
        q.o.copy(rest).addScaledVector(q.y, REST_LIFT).addScaledVector(q.z, REST_BACK).addScaledVector(q.x, REST_SIDE); q.curl = 0.3; q.tube = 0.035;
    };
    /** a hand gripping the rim at the rim point ψ (rad from three o'clock, anticlockwise as the driver sees it) */
    const grip = (side, psi, q) => {
        q.grip = -1; q.spread = -1; q.bend = null; q.fingers = null; q.tuck = 0; q.along = 0; q.bowY = 0; q.bowZ = 0; q.thumb = -1; q.point = 0; q.slant = 0;
        const r = roll[side], cr = Math.cos(r), sr = Math.sin(r), b = slant[side] * (side ? 1 : -1), cb = Math.cos(b), sb = Math.sin(b);
        rad.copy(ex).multiplyScalar(Math.cos(psi)).addScaledVector(up, Math.sin(psi));
        q.y.copy(rad).multiplyScalar(cr).addScaledVector(ax, sr);
        hZ.copy(ax).multiplyScalar(cr).addScaledVector(rad, -sr); hX.crossVectors(q.y, hZ); // (the hand square across the rim)
        q.z.copy(hZ).multiplyScalar(cb).addScaledVector(hX, sb); q.x.copy(hX).multiplyScalar(cb).addScaledVector(hZ, -sb); // turned so the rim runs diagonally across the palm
        q.o.copy(C).addScaledVector(rad, R).addScaledVector(q.y, tube);
        q.curl = 1; q.tube = tube; q.slant = slant[side]; q.bowY = -cr / (2 * R); q.bowZ = sr * cb / (2 * R);
        if (side === 0 && lying) { q.grip = 0.03; q.bend = DRAPE_BEND; q.tuck = 1; q.thumb = 0; } // a loose fist over the rim: the rim under the palm, the fingers curled down its far side, the thumb in beside them
        else { q.thumb = 1; } // a firm grip from outside: the fingers round the rim, the thumb round it the other way
    };
    const DRAPE_BEND = [1.15, 1.35, 0.8], POINT_BEND = [1.45, 1.75, 1.0], POINT_SHARE = [0.22, 0.2, 0.21, 0.22], REST_LIFT = 0.038, REST_BACK = 0.04, REST_SIDE = -0.03; // (the other fingers curl loosely onto the housing; m: the palm above the console, back from the point so the heel rests on it and the index fingertip is on a button)
    const setStyle = (name) => {
        const one = name === 'one-hand' && !!rest; if (style === (one ? 'one-hand' : 'ten-two')) return;
        style = one ? 'one-hand' : 'ten-two'; lying = one; grips.reset(style);
        roll[0] = one ? ROLL.top : ROLL.rest; roll[1] = ROLL.rest; slant[0] = slant[1] = SLANT.rest;
        for (const side of [0, 1]) place(side, 0, hands.pose[side]);
    };
    /** pose of hand `side` from rimGrips: on the rim, on the selector, or on its way between (lifted off the rim on an
     *  arc toward the driver, the fingers open) */
    const place = (side, wheelAngle, q) => {
        grips.pose(side, wheelAngle, st);
        if (st.rim <= 0) { onSelector(q); return; }
        grip(side, st.psi, q);
        const lift = st.lift, open = st.open;
        if (st.rim < 1) { // between the selector and the rim: the two poses blended
            const h = st.rim; onSelector(sel);
            const g0 = hands.gripOf(q), sp0 = q.spread >= 0 ? q.spread : 0;
            for (let k = 0; k < 3; k++) bendMix[k] = sel.bend[k] + ((q.bend || MAX_BEND)[k] - sel.bend[k]) * h;
            for (let k = 0; k < 4; k++) shareMix[k] = sel.fingers[k] + ((q.fingers ? q.fingers[k] : 1) - sel.fingers[k]) * h;
            q.o.lerpVectors(sel.o, q.o, h); q.y.lerpVectors(sel.y, q.y, h).normalize(); q.z.lerpVectors(sel.z, q.z, h).addScaledVector(q.y, -q.z.dot(q.y)).normalize(); q.x.crossVectors(q.y, q.z);
            q.grip = sel.grip + (g0 - sel.grip) * h; q.spread = sel.spread + (sp0 - sel.spread) * h; q.curl = sel.curl + (q.curl - sel.curl) * h; q.tube = sel.tube + (q.tube - sel.tube) * h;
            q.thumb = sel.thumb + (Math.max(0, q.thumb) - sel.thumb) * h; q.point = sel.point * (1 - h); q.tuck = sel.tuck + (q.tuck - sel.tuck) * h;
            q.slant *= h; q.bowY *= h; q.bowZ *= h; q.bend = bendMix; q.fingers = shareMix;
        }
        if (lift > 0 || open > 0) { // off the rim: lifted toward the driver and out a little, the fingers let go
            rad.copy(ex).multiplyScalar(Math.cos(st.psi)).addScaledVector(up, Math.sin(st.psi));
            const span = Math.min(1, st.span / 1.6); // (a long move, over the other arm: higher and in across the wheel's face)
            if (st.arc < 0) q.o.addScaledVector(ax, XARM.lift * lift).addScaledVector(rad, -XARM.dip * lift); // (out from under the arm that crossed over it: in across the wheel's face, below that forearm)
            else if (st.arc > 0) q.o.addScaledVector(up, XARM.arc * lift).addScaledVector(ax, XARM.arcBack * lift).addScaledVector(rad, 0.012 * lift); // (over the other arm: a high arc toward the driver, clear of the hand and forearm under it)
            else q.o.addScaledVector(ax, (LIFT + 0.05 * span) * lift).addScaledVector(rad, (0.012 - 0.05 * span) * lift);
            q.curl *= 1 - 0.35 * open; if (q.thumb > 0) q.thumb *= 1 - open; q.tuck = Math.max(q.tuck, 0.4 * open);
        }
    };
    setStyle('ten-two');
    const update = (dt, wheelAngle, head, pedal) => {
        hornT = Math.max(0, hornT - dt); horn += ((hornT > 0 ? 1 : 0) - horn) * (1 - Math.exp(-14 * dt)); if (horn < 1e-3 && hornT <= 0) horn = 0;
        body?.update(dt, head, pedal);
        grips.step(dt, wheelAngle);
        for (let side = 0; side < 2; side++) {
            const q = hands.pose[side], sx = side ? 1 : -1;
            place(side, wheelAngle, q); const onRim = st.rim, psi = st.psi;
            cross[side] += (st.over - cross[side]) * (1 - Math.exp(-10 * dt));
            if (side === 1 && horn > 0) { // the palm on the hub pad: flat hand, the wrist toward the lower right
                const h = smooth(horn), psi = -1.05, c0 = q.curl;
                hY.copy(ax); hZ.copy(ex).multiplyScalar(Math.cos(psi)).addScaledVector(up, Math.sin(psi)); hX.crossVectors(hY, hZ);
                hO.copy(C).addScaledVector(ax, 0.049).addScaledVector(hZ, -0.045);
                q.o.lerp(hO, h).addScaledVector(ax, 0.05 * Math.sin(Math.PI * h));
                q.y.lerp(hY, h).normalize(); q.z.lerp(hZ, h).addScaledVector(q.y, -q.z.dot(q.y)).normalize(); q.x.crossVectors(q.y, q.z);
                q.curl = c0 + (0.1 - c0) * h; q.tube = tube; q.point *= 1 - h; q.thumb *= 1 - h; q.tuck = Math.max(q.tuck, 0.5 * h); q.along *= 1 - h; q.bowY *= 1 - h; q.bowZ *= 1 - h; q.spread = 0.3 * h + (1 - h) * 0; q.grip = hands.gripOf(q) * (1 - h) + 0.03 * h;
            }
            hands.wrist(q, wr, side);
            // where the elbow wants to be: out to the arm's own side and below the line shoulder → wrist; a hand that has
            // crossed to the far side of the wheel or climbed over its top lifts the elbow out and up instead
            if (body) q.shoulder.copy(body.shoulder[side]); else q.shoulder.set(side ? SHOULDER.x : -SHOULDER.x, SHOULDER.y, SHOULDER.z).applyQuaternion(head.quaternion).add(head.position);
            const across = smooth((-sx * (q.o.x - C.x) / R + 0.25) / 1.1), high = smooth((q.o.y - C.y) / R), lift = onRim * across * (0.45 + 0.55 * high);
            q.elbow.set(q.shoulder.x + sx * (0.13 + 0.3 * lift), Math.min(q.shoulder.y, wr.y) - 0.3 + 0.5 * lift, (q.shoulder.z + wr.z) * 0.5 + 0.05);
            // arms crossed (hand over hand): the arm under the one that crossed over drops its elbow, so the forearms pass
            // one above the other
            const cd = Math.max(0, -cross[side]);
            q.elbow.y -= XARM.down * cd; q.elbow.x += sx * XARM.out * cd;
            if (!body) { q.elbow.set(wr.x + sx * (0.12 + 0.1 * lift), wr.y - 0.16 + 0.2 * lift, wr.z + 0.36); }
            else {
                // with a body: the shoulder comes forward a little for a hand that is far away; the elbow lies where a
                // forearm and an upper arm of fixed length meet, on the side of the point above
                dir.subVectors(q.shoulder, wr);
                let far = dir.length(); const over = far - (FOREARM + UPPER_ARM - 0.012);
                if (over > -0.06 * lift) { const k = Math.min(REACH + 0.1 * lift, over + 0.06 * lift); q.shoulder.addScaledVector(dir, -k / far); far -= k; }
                dir.multiplyScalar(1 / dir.length());
                const span = Math.min(FOREARM + UPPER_ARM - 0.002, far), along = (FOREARM * FOREARM - UPPER_ARM * UPPER_ARM + span * span) / (2 * span), out = Math.sqrt(Math.max(0, FOREARM * FOREARM - along * along));
                pole.subVectors(q.elbow, wr); pole.addScaledVector(dir, -pole.dot(dir)); if (pole.lengthSq() < 1e-8) pole.set(0, -1, 0); pole.normalize();
                if (onRim > 0) { hO.copy(q.z).addScaledVector(dir, -q.z.dot(dir)); if (hO.lengthSq() > 1e-6) pole.addScaledVector(hO.normalize(), FOLLOW * onRim).normalize(); } // the forearm follows the hand
                if (pole.x * sx < XARM.elbow) { pole.x += sx * (XARM.elbow - pole.x * sx); pole.addScaledVector(dir, -pole.dot(dir)).normalize(); } // (the elbow stays out on its own side, never in across the chest toward the other one)
                q.elbow.copy(wr).addScaledVector(dir, along).addScaledVector(pole, out);
            }
            // the grip on the rim (roll round it, slant across the palm) eases toward the forearm, a little each frame
            if (onRim > 0) {
                rad.copy(ex).multiplyScalar(Math.cos(psi)).addScaledVector(up, Math.sin(psi)); tan.crossVectors(ax, rad);
                dir.subVectors(q.elbow, q.o).normalize(); const along = -dir.dot(tan) * (side ? 1 : -1), across = Math.hypot(dir.dot(rad), dir.dot(ax));
                // toward the forearm, but the back of the hand stays toward the driver's eye (a hand that goes down the side
                // of the wheel bends at the wrist rather than turn its palm up), within what a wrist bends
                const fore = Math.atan2(-dir.dot(rad), dir.dot(ax)); const home = side === 0 && lying ? ROLL.top : ROLL.rest; let want = home + (fore - home) * ADAPT;
                pole.subVectors(head.position, q.o).normalize(); const er = pole.dot(rad), ea = pole.dot(ax), phi = Math.atan2(ea, er), amp = Math.hypot(er, ea);
                if (amp > BACK_EYE) { const half = Math.acos(BACK_EYE / amp); let d = want - phi; d = Math.atan2(Math.sin(d), Math.cos(d)); want = phi + Math.max(-half, Math.min(half, d)); }
                want = Math.max(fore - FLEX, Math.min(fore + FLEX, want));
                want += XARM.roll * Math.max(0, -cross[side]); // (crossed: the arm under grips more from outside, its wrist low)
                want = Math.max(ROLL.min, Math.min(ROLL.max, want));
                roll[side] += (want - roll[side]) * (1 - Math.exp(-12 * dt));
                const lean = Math.max(SLANT.min, Math.min(SLANT.max, SLANT.rest + (Math.atan2(along, across) - SLANT.rest) * ADAPT - XARM.square * Math.abs(cross[side])));
                slant[side] += (lean - slant[side]) * (1 - Math.exp(-12 * dt));
            }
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
 * position and rotation carry the hand. kind 'flat' = instead the thing is `thick` through at (x, y, z) and lies
 * between the flat of the fingers and the thumb (a book, a slice of bread; `lean` rad lowers the wrist); kind 'pen' =
 * it is held between the thumb and the index fingertip, its +y running out past the fingertips (a fork).
 * rest(side): that hand is down, out of view. Then write().
 */
/** q.elbow ← where a forearm and an upper arm of fixed length meet between the wrist `wr` and q.shoulder, on the side
 *  of the q.elbow given (the shoulder comes forward for a wrist too far away) */
const _jd = new THREE.Vector3(), _jp = new THREE.Vector3();
export function jointElbow(q, wr, reach = REACH) {
    _jd.subVectors(q.shoulder, wr); let far = _jd.length() || 1e-4; const over = far - (FOREARM + UPPER_ARM - 0.012);
    if (over > 0) { const k = Math.min(reach, over); q.shoulder.addScaledVector(_jd, -k / far); far -= k; }
    _jd.normalize();
    const span = Math.min(FOREARM + UPPER_ARM - 0.002, far), along = (FOREARM * FOREARM - UPPER_ARM * UPPER_ARM + span * span) / (2 * span), out = Math.sqrt(Math.max(0, FOREARM * FOREARM - along * along));
    _jp.subVectors(q.elbow, wr); _jp.addScaledVector(_jd, -_jp.dot(_jd)); if (_jp.lengthSq() < 1e-8) _jp.set(0, -1, 0); _jp.normalize();
    q.elbow.copy(wr).addScaledVector(_jd, along).addScaledVector(_jp, out);
}

export function makeHeldHands() {
    const hands = new FirstPersonHands(handsMaterial(), { name: 'held-hands' });
    const clear = (q) => { q.grip = -1; q.spread = -1; q.bend = null; q.fingers = null; q.tuck = 0; q.along = 0; q.bowY = 0; q.bowZ = 0; q.thumb = -1; q.pinch = -1; q.pinchAt = 0; q.point = 0; };
    const rest = (side) => {
        const q = hands.pose[side], sx = side ? 1 : -1; clear(q);
        q.o.set(sx * 0.35, -0.7, 0.5); q.x.set(1, 0, 0); q.y.set(0, 1, 0); q.z.set(0, 0, 1); q.curl = 0.5; q.tube = 0.03;
        q.elbow.set(sx * 0.35, -0.7, 0.9); q.shoulder.set(sx * 0.3, -0.5, 1.2);
    };
    const PEN = new THREE.Vector3(0.3, -0.5, -0.81).normalize(), tp = new THREE.Vector3(), up = new THREE.Vector3(), wp = new THREE.Vector3(), U = new THREE.Vector3(), W = new THREE.Vector3();
    const hold = (side, thing, { x = 0, y = 0, z = 0, r = 0.05, turn = 0.7, kind = 'tube', thick = 0.01, lean = 0, bend = null }) => {
        const q = hands.pose[side], sx = side ? 1 : -1, c = Math.cos(turn), s = Math.sin(turn); clear(q);
        thing.updateMatrix(); const m = thing.matrix;
        if (kind === 'pen') { // the thing's +y runs out past the fingertips: the hand-space direction PEN lies along it
            tp.set(sx * PEN.x, PEN.y, PEN.z); up.set(0, 1, 0).addScaledVector(tp, -tp.y).normalize(); wp.crossVectors(tp, up);
            U.set(sx * c, 0, s); W.set(s, 0, -sx * c);
            q.x.set(up.x * U.x + wp.x * W.x, tp.x, up.x * U.z + wp.x * W.z).transformDirection(m);
            q.y.set(up.y * U.x + wp.y * W.x, tp.y, up.y * U.z + wp.y * W.z).transformDirection(m);
            q.z.set(up.z * U.x + wp.z * W.x, tp.z, up.z * U.z + wp.z * W.z).transformDirection(m);
        } else {
            q.x.set(0, -sx, 0).transformDirection(m); q.y.set(sx * c, 0, s).transformDirection(m); q.z.set(-sx * s, 0, c).transformDirection(m); // thumb up
            if (lean) { q.z.applyAxisAngle(q.y, sx * lean); q.x.crossVectors(q.y, q.z); } // (the wrist comes up from below)
        }
        q.o.set(x, y, z).applyMatrix4(m);
        if (kind === 'tube') { q.o.addScaledVector(q.y, r + 0.001); q.tube = r; q.curl = 1; }
        else { q.pinch = thick; q.pinchAt = kind === 'flat' ? 1 : 0; q.bend = bend; q.spread = 0; q.curl = 1; }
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
 * sway = the shoulders' rock with the pedal stroke (m), shoulders = [left, right] of the rider's body in the bike's space
 * (first-person-figure.js): the arms then end there, on an elbow of their own.
 */
export function makeRiderHands({ grip, elbow, tube = 0.017, tilt = 0.4 }) {
    const hands = new FirstPersonHands(handsMaterial(), { name: 'rider-hands' });
    const qi = new THREE.Quaternion(), cy = Math.cos(tilt), sy = Math.sin(tilt), reach = [1, 1, 1, 1];
    let brake = 0;
    const update = (dt, bike, rig, bars, braking = false, sway = 0, shoulders = null) => {
        brake += ((braking ? 1 : 0) - brake) * (1 - Math.exp(-10 * dt));
        qi.copy(bike.quaternion).invert();
        bars.updateMatrix(); const m = bars.matrix;
        reach[0] = reach[1] = 1 - 0.55 * brake; // the index and middle fingers reach out to the brake lever
        for (let side = 0; side < 2; side++) {
            const q = hands.pose[side], sx = side ? 1 : -1;
            // back of the hand up and a little forward, the wrist behind the bar
            q.x.set(1, 0, 0).transformDirection(m); q.y.set(0, cy, -sy).transformDirection(m); q.z.set(0, sy, cy).transformDirection(m);
            q.o.set(sx * grip.x, grip.y, grip.z).applyMatrix4(m).addScaledVector(q.y, tube + 0.001);
            q.tube = tube; q.curl = 1; q.fingers = reach;
            q.elbow.set(sx * elbow.x + sway, elbow.y, elbow.z);
            if (shoulders) { q.shoulder.copy(shoulders[side]); hands.wrist(q, _w, side); jointElbow(q, _w, 0.03); } // the rider's body: the arms join its shoulders
            else q.shoulder.set(sx * SHOULDER.x + sway * 0.5, SHOULDER.y, SHOULDER.z).applyQuaternion(rig.quaternion).add(rig.position).sub(bike.position).applyQuaternion(qi);
        }
        hands.write();
    };
    return { mesh: hands.mesh, hands, update, get triangles() { return hands.triangles; } };
}
