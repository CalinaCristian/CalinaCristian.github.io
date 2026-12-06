// The player's own hands and arms in first person (spec 17 "Driver's hands", spec 15 "Rented bikes"): one mesh, one draw
// call, for both arms. Same figure language as the crowd (crowd.js): a mitten hand whose fingers close as one, a thumb,
// a wrist, and a sleeve to the cuff. Every first-person hand in the game uses PLAYER_ARM and these shapes
// (the steering wheel, the bike's handlebar, what a venue activity puts in the hand: heldHandGeometry).
//
// The vertices are placed on the CPU each frame (≈ 330 of them, no allocation): fingers bend around the tube they hold
// (rim, grip), so a hand lies on it without a gap and never cuts into it; the forearm runs from the wrist toward an
// elbow point fixed in the vehicle, the upper arm from there to a point just under and behind the camera. That end is
// behind the camera plane at every look angle, so no shoulder or arm end can ever come into view, and the vertex shader
// keeps the arm from being cut open by the near plane (handsDepthPatch). In the car the driver has a body
// (first-person-body.js): there the upper arm joins its shoulder instead, over an elbow at fixed arm lengths.
import * as THREE from '../vendor/three.module.min.js';

/** the player's arm: skin as the hand that holds a glass in the visits, a slate sleeve that reads against a dark dash */
export const PLAYER_ARM = { skin: '#c38d68', sleeve: '#5a5d63', cuff: '#46484d' };

const SEG = 8, TSEG = 6;                        // sides of the hand / arm skins, of the thumb
// hand (right hand; the left is its mirror): x across the palm (thumb side −x), y out of the back of the hand, z toward
// the wrist. The palm skin is y = 0, the knuckle line z = 0, the fingers run to z = −0.08. Rings [z, half width, half thickness].
const HAND_RINGS = [[0.128, 0.0245, 0.0175], [0.098, 0.026, 0.0175], [0.07, 0.034, 0.017], [0.035, 0.0415, 0.016], [0, 0.042, 0.014],
    [-0.016, 0.042, 0.0125], [-0.032, 0.0415, 0.0115], [-0.048, 0.041, 0.0105], [-0.064, 0.04, 0.0098], [-0.078, 0.038, 0.009], [-0.085, 0.032, 0.0065]];
const FINGER_MID = 0.009;                       // finger half thickness: the arc length is kept on the finger's middle
const THUMB_R = [0.012, 0.0108, 0.0095];
const CUFF_Z = 0.112, CUFF_Y = 0.016;          // where the sleeve starts on the wrist (hand space)
const FOREARM = 0.25;
// arm skin: [distance along the forearm from the cuff | −1 elbow | −2 past the elbow | −3 shoulder end, radius, cuff colour]
const ARM_RINGS = [[0, 0.0315, 1], [0.022, 0.033, 1], [0.03, 0.031, 0], [0.13, 0.037, 0], [FOREARM - 0.055, 0.041, 0], [-1, 0.043, 0], [-2, 0.044, 0], [-3, 0.052, 0]];
const ELBOW_OUT = 0.065, SHOULDER_CAP = 0.045; // (the cap: how far the rounded end of the shoulder stands out)
const HAND_VERTS = HAND_RINGS.length * SEG + 2, THUMB_VERTS = THUMB_R.length * TSEG + 2, ARM_VERTS = ARM_RINGS.length * SEG + 2;
const SIDE_VERTS = HAND_VERTS + THUMB_VERTS + ARM_VERTS;

/** the hand skin in its flat rest pose → { pos, nor } (right hand), smooth normals */
function handTemplate() {
    const pos = [], idx = [], P = 0.75, top = Math.pow(Math.sin(Math.PI * 3 / 8), P);
    for (const [z, hw, ht] of HAND_RINGS) for (let i = 0; i < SEG; i++) {
        const a = (i + 0.5) / SEG * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
        pos.push(hw * Math.sign(c) * Math.pow(Math.abs(c), P) / top, ht + ht * Math.sign(s) * Math.pow(Math.abs(s), P) / top, z);
    }
    const n = HAND_RINGS.length, wristCap = n * SEG, tipCap = wristCap + 1;
    pos.push(0, HAND_RINGS[0][2], HAND_RINGS[0][0], 0, HAND_RINGS[n - 1][2], HAND_RINGS[n - 1][0] - 0.003);
    for (let k = 0; k < n - 1; k++) for (let i = 0; i < SEG; i++) {
        const a = k * SEG + i, b = k * SEG + (i + 1) % SEG, c = a + SEG, d = b + SEG;
        idx.push(a, c, b, b, c, d);
    }
    for (let i = 0; i < SEG; i++) { idx.push(wristCap, i, (i + 1) % SEG); const o = (n - 1) * SEG; idx.push(tipCap, o + (i + 1) % SEG, o + i); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const out = { pos: Float32Array.from(pos), nor: Float32Array.from(g.attributes.normal.array), idx };
    g.dispose();
    return out;
}

/** one pose of an arm: the hand's frame (o = the knuckle line on the palm skin, x / y / z = the hand axes in the mesh's
 *  space), what it holds, and where the arm goes */
function newPose() {
    return { o: new THREE.Vector3(), x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1),
        curl: 1, thumb: -1, tube: 0.02, elbow: new THREE.Vector3(), shoulder: new THREE.Vector3() };
}

const _f = new THREE.Vector3(), _u = new THREE.Vector3(), _n = new THREE.Vector3(), _t = new THREE.Vector3(), _U = new THREE.Vector3(), _c = new THREE.Vector3(),
    _w = new THREE.Vector3(), _e = new THREE.Vector3(), _p = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];

/**
 * Both arms as one mesh. `material` needs vertex colours; with `aMat` the geometry also carries the cockpit material's
 * per-vertex (emissive, roughness, metalness, layer). Set the two poses (hands.pose[0] left, [1] right), then write().
 */
export class FirstPersonHands {
    constructor(material, { aMat = false, name = 'first-person-hands' } = {}) {
        const T = handTemplate(), nv = SIDE_VERTS * 2;
        this.template = T;
        this.pos = new Float32Array(nv * 3); this.nor = new Float32Array(nv * 3);
        const col = new Float32Array(nv * 3), idx = [], skin = new THREE.Color(PLAYER_ARM.skin), sleeve = new THREE.Color(PLAYER_ARM.sleeve), cuff = new THREE.Color(PLAYER_ARM.cuff);
        const am = aMat ? new Float32Array(nv * 4) : null;
        for (let side = 0; side < 2; side++) {
            const base = side * SIDE_VERTS, flip = side === 0; // (the left arm is the mirrored template: its triangles turn the other way)
            const tri = (a, b, c) => { if (flip) idx.push(base + a, base + c, base + b); else idx.push(base + a, base + b, base + c); };
            const armTri = (a, b, c) => idx.push(base + a, base + b, base + c); // (the arm is placed, not mirrored)
            for (let i = 0; i < T.idx.length; i += 3) tri(T.idx[i], T.idx[i + 1], T.idx[i + 2]);
            const tb = HAND_VERTS; // thumb: rings base → tip, then the base point and the tip point
            for (let k = 0; k < THUMB_R.length - 1; k++) for (let i = 0; i < TSEG; i++) { const a = tb + k * TSEG + i, b = tb + k * TSEG + (i + 1) % TSEG; tri(a, b, a + TSEG); tri(b, b + TSEG, a + TSEG); }
            for (let i = 0; i < TSEG; i++) { const o = tb + (THUMB_R.length - 1) * TSEG; tri(tb + THUMB_VERTS - 1, o + i, o + (i + 1) % TSEG); tri(tb + THUMB_VERTS - 2, tb + (i + 1) % TSEG, tb + i); }
            const ab = HAND_VERTS + THUMB_VERTS, last = ab + 1 + (ARM_RINGS.length - 1) * SEG, capV = ab + ARM_VERTS - 1; // arm: the cuff's face point, the rings wrist → shoulder, the point that closes the shoulder
            for (let i = 0; i < SEG; i++) { armTri(ab, ab + 1 + (i + 1) % SEG, ab + 1 + i); armTri(capV, last + i, last + (i + 1) % SEG); }
            for (let k = 0; k < ARM_RINGS.length - 1; k++) for (let i = 0; i < SEG; i++) { const a = ab + 1 + k * SEG + i, b = ab + 1 + k * SEG + (i + 1) % SEG; armTri(a, b, a + SEG); armTri(b, b + SEG, a + SEG); }
            for (let v = 0; v < SIDE_VERTS; v++) {
                const arm = v >= ab, ring = arm && v > ab ? Math.min(ARM_RINGS.length - 1, Math.floor((v - ab - 1) / SEG)) : 0;
                const c = !arm ? skin : (v === ab || ARM_RINGS[ring][2]) ? cuff : sleeve, o = (base + v) * 3;
                const k = v === ab ? 0.55 : 1; // (the cuff's opening is in its own shade)
                col[o] = c.r * k; col[o + 1] = c.g * k; col[o + 2] = c.b * k;
                if (am) { am[(base + v) * 4 + 1] = arm ? 0.9 : 0.6; }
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
    }
    /** place every vertex of both arms from the poses */
    write() { this.side(0); this.side(1); this.posAttr.needsUpdate = true; this.norAttr.needsUpdate = true; }
    /** a hand-space point and normal → the mesh's space */
    put(q, v, lx, ly, lz, nx, ny, nz) {
        const P = this.pos, N = this.nor, O = q.o, X = q.x, Y = q.y, Z = q.z, o = v * 3;
        P[o] = O.x + X.x * lx + Y.x * ly + Z.x * lz; P[o + 1] = O.y + X.y * lx + Y.y * ly + Z.y * lz; P[o + 2] = O.z + X.z * lx + Y.z * ly + Z.z * lz;
        N[o] = X.x * nx + Y.x * ny + Z.x * nz; N[o + 1] = X.y * nx + Y.y * ny + Z.y * nz; N[o + 2] = X.z * nx + Y.z * ny + Z.z * nz;
    }
    side(side) {
        const q = this.pose[side], T = this.template, P = this.pos, N = this.nor, mx = side === 0 ? -1 : 1, O = q.o, X = q.x, Y = q.y, Z = q.z;
        // ---- hand: the fingers bend as one around the tube under the knuckles (radius q.tube at full curl)
        const base = side * SIDE_VERTS, curl = Math.max(0, Math.min(1, q.curl)), rho = q.tube / Math.max(curl, 0.02);
        for (let v = 0; v < HAND_VERTS; v++) {
            const o = v * 3; let ly = T.pos[o + 1], lz = T.pos[o + 2], ny = T.nor[o + 1], nz = T.nor[o + 2];
            if (lz < 0 && curl > 0.02) {
                const th = Math.min(3.3, -lz / (rho + FINGER_MID)), c = Math.cos(th), s = Math.sin(th), r = rho + ly, y0 = ny;
                ly = -rho + r * c; lz = -r * s; ny = y0 * c + nz * s; nz = -y0 * s + nz * c;
            }
            this.put(q, base + v, mx * T.pos[o], ly, lz, mx * T.nor[o], ny, nz);
        }
        // ---- thumb: three points base → middle → tip, open beside the palm or closed over the near side of what the hand holds
        // (closed: up to 56 mm round the held tube from where the thumb leaves the palm, so it fits a rim and a glass alike)
        const tr = q.tube + 0.012, g = q.thumb >= 0 ? q.thumb : curl, // (q.thumb: how far the thumb closes when it does not go with the fingers)
        a0 = _p[0], a1 = _p[1], a2 = _p[2];
        a0.set(-0.032, 0.012, 0.03);
        const phi = Math.atan2(a0.y + q.tube, a0.z), arc = Math.min(0.056 / tr, 1.25), p1 = phi - arc / 2, p2 = phi - arc;
        a1.set(-0.046, -q.tube + tr * Math.sin(p1), tr * Math.cos(p1)); a2.set(-0.05, -q.tube + tr * Math.sin(p2), tr * Math.cos(p2));
        a1.x = -0.058 + (a1.x + 0.058) * g; a1.y = 0.008 + (a1.y - 0.008) * g; a1.z = 0.03 + (a1.z - 0.03) * g;
        a2.x = -0.078 + (a2.x + 0.078) * g; a2.y = 0.006 + (a2.y - 0.006) * g; a2.z = 0.004 + (a2.z - 0.004) * g;
        const tb = base + HAND_VERTS;
        for (let k = 0; k < 3; k++) {
            if (k === 0) _t.subVectors(a1, a0); else if (k === 1) _t.subVectors(a2, a0); else _t.subVectors(a2, a1);
            _t.normalize(); _U.set(0, 1, 0).cross(_t); if (_U.lengthSq() < 1e-6) _U.set(1, 0, 0); _U.normalize(); _c.crossVectors(_t, _U);
            const C = _p[k], r = THUMB_R[k];
            for (let i = 0; i < TSEG; i++) {
                const a = i / TSEG * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), nx = _U.x * ca + _c.x * sa, ny = _U.y * ca + _c.y * sa, nz = _U.z * ca + _c.z * sa;
                this.put(q, tb + k * TSEG + i, mx * (C.x + nx * r), C.y + ny * r, C.z + nz * r, mx * nx, ny, nz);
            }
            if (k === 0) this.put(q, tb + THUMB_VERTS - 2, mx * (C.x - _t.x * 0.008), C.y - _t.y * 0.008, C.z - _t.z * 0.008, -mx * _t.x, -_t.y, -_t.z);
            if (k === 2) this.put(q, tb + THUMB_VERTS - 1, mx * (C.x + _t.x * 0.011), C.y + _t.y * 0.011, C.z + _t.z * 0.011, mx * _t.x, _t.y, _t.z);
        }
        // ---- arm: cuff → forearm → elbow → upper arm, one skin bent in the plane of the three points
        const W = _w.copy(O).addScaledVector(Y, CUFF_Y).addScaledVector(Z, CUFF_Z);
        _f.subVectors(q.elbow, W).normalize();
        const E = _e.copy(W).addScaledVector(_f, FOREARM);
        _u.subVectors(q.shoulder, E); const upper = _u.length() || 1; _u.multiplyScalar(1 / upper);
        _n.crossVectors(_f, _u); if (_n.lengthSq() < 1e-5) _n.crossVectors(_f, X); _n.normalize();
        const ab = base + HAND_VERTS + THUMB_VERTS; let o = ab * 3;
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
    /** where a pose's sleeve starts on the wrist → out */
    wrist(q, out) { return out.copy(q.o).addScaledVector(q.y, CUFF_Y).addScaledVector(q.z, CUFF_Z); }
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
    return handsDepthPatch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0 }), 'firstPersonHands1');
}

/** where the upper arms end: a point under and a little behind the camera, in the camera's own frame (m) */
const SHOULDER = { x: 0.16, y: -0.27, z: 0.06 };
const smooth = (v) => { const t = Math.max(0, Math.min(1, v)); return t * t * (3 - 2 * t); };

/**
 * The driver's hands on the steering wheel (vehicle-cockpit.js). Coordinates = the cockpit's; `wheel` = { pos, tilt, r,
 * tube } of the cockpit's wheel, `rest` = where a hand lies on the centre console (the gear selector), `body` = the
 * driver's body (first-person-body.js): the arms then join its shoulders and bend at an elbow of their own.
 * setStyle(name): 'ten-two' = both hands on the rim at ten and two; 'one-hand' = the left hand over the top of the rim
 * at twelve, the right one lying on the gear selector (DRIVER_HOLD picks one per city).
 * update(dt, wheelAngle, head, pedal): wheelAngle = the wheel group's rotation.z; head = the camera holder (position +
 * rotation in cockpit space); pedal −1 … 1 = brake … accelerator for the body's right foot. The hands turn with the rim up to ±40° and then let it slide through, so they stay on
 * their own side of the wheel at full lock. honk(): the right palm goes to the hub pad and back.
 */
export const DRIVER_HOLD = { bucharest: 'one-hand', seattle: 'ten-two' };
const DRAPE = 0.03;                             // m the knuckles of a hand draped over the rim lie beyond it
const TEN_TWO = Math.PI / 6;                    // rad above the wheel's horizontal: ten and two on a clock face
const UPPER_ARM = 0.31, REACH = 0.06;           // m shoulder → elbow; how far a shoulder comes forward for a far hand
export function makeDriverHands(material, wheel, { rest = null, body = null } = {}) {
    const hands = new FirstPersonHands(material, { aMat: true, name: 'driver-hands' });
    const C = wheel.pos, R = wheel.r, tube = wheel.tube + 0.0012;
    const ax = new THREE.Vector3(0, -Math.sin(wheel.tilt), Math.cos(wheel.tilt)), up = new THREE.Vector3(0, Math.cos(wheel.tilt), Math.sin(wheel.tilt)), ex = new THREE.Vector3(1, 0, 0);
    const rad = new THREE.Vector3(), restO = [new THREE.Vector3(), new THREE.Vector3()], elbow0 = [new THREE.Vector3(), new THREE.Vector3()];
    const hO = new THREE.Vector3(), hX = new THREE.Vector3(), hY = new THREE.Vector3(), hZ = new THREE.Vector3(), wr = new THREE.Vector3(), dir = new THREE.Vector3(), pole = new THREE.Vector3();
    const TURN = 0.7, SLIDE = 1.15, ROLL = 0.4; // rad: the hands follow the rim this far, the furthest they go, how far the back of the hand faces the driver
    const follow = (a) => { const m = Math.abs(a); return m <= TURN ? a : Math.sign(a) * (TURN + (SLIDE - TURN) * Math.tanh((m - TURN) / (SLIDE - TURN))); };
    const restZ = new THREE.Vector3(0.3, 0.1, 0.95).normalize(); // the resting hand's wrist: back and a little outboard
    let horn = 0, hornT = 0, ready = false, style = '', at = [Math.PI - TEN_TWO, TEN_TWO], lying = false;
    const grip = (side, angle, q) => {
        if (side === 1 && lying) { // flat on the gear selector, palm down, the fingers loose
            q.z.copy(restZ); q.x.set(0, 1, 0).cross(q.z).normalize(); q.y.crossVectors(q.z, q.x);
            q.o.copy(rest); q.curl = 0.22; q.tube = 0.035; q.thumb = -1;
            return;
        }
        const psi = at[side] + angle;
        rad.copy(ex).multiplyScalar(Math.cos(psi)).addScaledVector(up, Math.sin(psi));
        q.y.copy(rad).multiplyScalar(Math.cos(ROLL)).addScaledVector(ax, Math.sin(ROLL));
        q.z.copy(ax).multiplyScalar(Math.cos(ROLL)).addScaledVector(rad, -Math.sin(ROLL));
        q.x.crossVectors(q.y, q.z);
        q.o.copy(C).addScaledVector(rad, R).addScaledVector(q.y, tube);
        q.curl = 1; q.tube = tube; q.thumb = -1;
        if (side === 0 && lying) { // draped over the top: the palm lies on the rim, the fingers hang loose down its far side, the thumb beside them
            q.o.addScaledVector(q.z, -DRAPE); q.curl = 0.62; q.tube = tube + 0.006; q.thumb = 0.12;
        }
    };
    const setStyle = (name) => {
        const one = name === 'one-hand' && !!rest; if (style === (one ? 'one-hand' : 'ten-two')) return;
        style = one ? 'one-hand' : 'ten-two'; lying = one;
        at = one ? [Math.PI / 2, TEN_TWO] : [Math.PI - TEN_TWO, TEN_TWO];
        elbow0[0].set(C.x - (one ? 0.2 : 0.27), C.y + (one ? (body ? -0.12 : 0.07) : 0.03), C.z + 0.36);
        if (one) elbow0[1].copy(rest).addScaledVector(restZ, 0.36).setY(rest.y + 0.09); else elbow0[1].set(C.x + 0.27, C.y + 0.03, C.z + 0.36);
        for (const side of [0, 1]) { grip(side, 0, hands.pose[side]); restO[side].copy(hands.pose[side].o); }
    };
    setStyle('ten-two');
    const update = (dt, wheelAngle, head, pedal) => {
        const turn = follow(wheelAngle);
        body?.update(dt, head, pedal);
        hornT = Math.max(0, hornT - dt); horn += ((hornT > 0 ? 1 : 0) - horn) * (1 - Math.exp(-14 * dt)); if (horn < 1e-3 && hornT <= 0) horn = 0;
        for (let side = 0; side < 2; side++) {
            const q = hands.pose[side];
            grip(side, turn, q);
            if (side === 1 && horn > 0) { // the palm on the hub pad: flat hand, the wrist toward the lower right
                const h = smooth(horn), psi = -1.05, c0 = q.curl;
                hY.copy(ax); hZ.copy(ex).multiplyScalar(Math.cos(psi)).addScaledVector(up, Math.sin(psi)); hX.crossVectors(hY, hZ);
                hO.copy(C).addScaledVector(ax, 0.049).addScaledVector(hZ, -0.03);
                q.o.lerp(hO, h).addScaledVector(ax, 0.05 * Math.sin(Math.PI * h));
                q.y.lerp(hY, h).normalize(); q.z.lerp(hZ, h).addScaledVector(q.y, -q.z.dot(q.y)).normalize(); q.x.crossVectors(q.y, q.z);
                q.curl = c0 + (0.12 - c0) * h; q.tube = tube;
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
    const qi = new THREE.Quaternion(), cy = Math.cos(tilt), sy = Math.sin(tilt);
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
            q.tube = tube; q.curl = 1 - 0.42 * brake;
            q.shoulder.set(sx * SHOULDER.x + sway * 0.5, SHOULDER.y, SHOULDER.z).applyQuaternion(rig.quaternion).add(rig.position).sub(bike.position).applyQuaternion(qi);
            q.elbow.set(sx * elbow.x + sway, elbow.y, elbow.z);
        }
        hands.write();
    };
    return { mesh: hands.mesh, hands, update, get triangles() { return hands.triangles; } };
}
