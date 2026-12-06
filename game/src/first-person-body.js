// The driver's own body in first person (spec 17 "Driver's hands"): torso, lap, thighs, knees, shins, shoes on the
// pedals, the seat belt, and the two pedals the right foot works. One mesh, one draw call, drawn with the material of
// the hands (first-person-hands.js) and carried by the player's rig next to them. The arms end at this body's
// shoulders (makeDriverHands takes it as `body`).
//
// The vertices are placed on the CPU each frame (≈ 400 of them, no allocation). The hips stay on the seat; the top of
// the torso stays under the camera, follows its lean and turns a little with the look, so the shoulders never part
// from the arms. Nothing is drawn above the collar: the camera is the head.
import * as THREE from '../vendor/three.module.min.js';
import { PLAYER_ARM } from './first-person-hands.js';

/** what the driver wears: the jacket is the sleeve of the arms */
export const PLAYER_BODY = { jacket: PLAYER_ARM.sleeve, collar: PLAYER_ARM.cuff, trousers: '#2c3644', shoe: '#24252b', sole: '#c9c5bb', belt: '#17181b', pedal: '#34383d' };

const TN = 12, LN = 8;
// torso rings [t along the spine (0 hips, 1 shoulder line), half width, half depth to the front, to the back]
const TORSO = [[-0.2, 0.15, 0.1, 0.1], [0, 0.175, 0.118, 0.11], [0.3, 0.165, 0.122, 0.1], [0.6, 0.175, 0.115, 0.1], [0.85, 0.19, 0.11, 0.1],
    [1, 0.185, 0.095, 0.095], [1.1, 0.11, 0.08, 0.08], [1.17, 0.062, 0.06, 0.06]];
const NECK = { down: 0.25, back: 0.07 };        // the shoulder line under and behind the eye (m)
const SHOULDER_T = 0.97, SHOULDER_X = 0.172, TWIST = 0.45; // where the arms join; how far the shoulders turn with the look (rad at 90°)
const THIGH = 0.43, SHIN = 0.44;
// leg rings [part 0 thigh / 1 knee / 2 shin, fraction along it, radius]
const LEG = [[0, 0, 0.088], [0, 0.35, 0.078], [0, 0.8, 0.064], [1, 0, 0.058], [2, 0.25, 0.054], [2, 0.7, 0.047], [2, 1, 0.043]];
// shoe rings [distance from the heel, half width, height], heel on the sole's back edge
const SHOE = [[0, 0.032, 0.055], [0.045, 0.04, 0.08], [0.12, 0.046, 0.068], [0.2, 0.048, 0.05], [0.262, 0.038, 0.034]];
const BALL = 0.2, ANKLE_F = 0.05, ANKLE_U = 0.085; // the ball of the foot and the ankle in the shoe (m from the heel)
// the belt over the torso [t, angle round the torso in degrees: 0 right, 90 front, 180 left]
const BELT = [[1.06, 150], [0.93, 118], [0.75, 100], [0.55, 84], [0.35, 66], [0.15, 48], [0, 30]], BELT_HALF = 0.024;
const PRESS = new THREE.Vector3(0, -0.35, -0.94).normalize(), TRAVEL = 0.04; // a pedal's way down (m)

const TORSO_VERTS = TORSO.length * TN + 1, LEG_VERTS = LEG.length * LN, SHOE_VERTS = SHOE.length * LN + 2, BOX_VERTS = 8, BELT_VERTS = (BELT.length + 2) * 2;
const SIDE_VERTS = LEG_VERTS + SHOE_VERTS;
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _t = new THREE.Vector3(), _U = new THREE.Vector3(), _V = new THREE.Vector3(),
    _n = new THREE.Vector3(), _p = new THREE.Vector3(), _q = new THREE.Vector3(), _k = new THREE.Vector3(), _h = new THREE.Vector3(), _bp = new THREE.Vector3(), _pn = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);

/**
 * seat = { x, top, hip } the cushion's centre line, its top and where the hips are (z); floor = the carpet's top;
 * gas / brake / dead = where the ball of the foot lies on each pedal; heel = the heels' x and z [left, right];
 * anchor / buckle = the belt's ends. All in the cockpit's coordinates.
 * update(dt, head, pedal): head = the camera holder; pedal −1 … 1 = brake … accelerator (omit to keep the last).
 * shoulder[0 | 1] = where the left / right arm joins (updated by update()).
 */
export function makeDriverBody(material, { seat, floor, gas, brake, dead, heel, anchor, buckle }) {
    const nv = TORSO_VERTS + 2 * SIDE_VERTS + 4 * BOX_VERTS + BELT_VERTS;
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3), am = new Float32Array(nv * 4), idx = [];
    const C = (hex, k = 1) => { const c = new THREE.Color(hex); return [c.r * k, c.g * k, c.b * k]; };
    const paint = (v, c, rough = 0.95) => { col[v * 3] = c[0]; col[v * 3 + 1] = c[1]; col[v * 3 + 2] = c[2]; am[v * 4 + 1] = rough; };
    const jacket = C(PLAYER_BODY.jacket), collar = C(PLAYER_BODY.collar, 0.8), trousers = C(PLAYER_BODY.trousers), shoe = C(PLAYER_BODY.shoe), sole = C(PLAYER_BODY.sole), belt = C(PLAYER_BODY.belt), pedal = C(PLAYER_BODY.pedal);
    /** rings of n points from v0: `out` = the first axis × the second points along the skin */
    const skin = (v0, rings, n, out) => { for (let k = 0; k < rings - 1; k++) for (let i = 0; i < n; i++) { const a = v0 + k * n + i, b = v0 + k * n + (i + 1) % n;
        if (out) idx.push(a, b, a + n, b, b + n, a + n); else idx.push(a, a + n, b, b, a + n, b + n); } };
    // ---- torso (hem in the trousers' colour, collar on top)
    skin(0, TORSO.length, TN, true);
    { const top = (TORSO.length - 1) * TN, cap = TORSO.length * TN; for (let i = 0; i < TN; i++) idx.push(cap, top + i, top + (i + 1) % TN);
        for (let k = 0; k < TORSO.length; k++) for (let i = 0; i < TN; i++) paint(k * TN + i, k === 0 ? trousers : k === TORSO.length - 1 ? collar : jacket); paint(cap, collar); }
    // ---- legs and shoes
    const legAt = (s) => TORSO_VERTS + s * SIDE_VERTS, shoeAt = (s) => legAt(s) + LEG_VERTS;
    for (let s = 0; s < 2; s++) {
        skin(legAt(s), LEG.length, LN, true); for (let v = 0; v < LEG_VERTS; v++) paint(legAt(s) + v, trousers);
        const v0 = shoeAt(s), last = v0 + (SHOE.length - 1) * LN, heelCap = v0 + SHOE.length * LN, toeCap = heelCap + 1;
        skin(v0, SHOE.length, LN, false);
        for (let i = 0; i < LN; i++) { idx.push(heelCap, v0 + i, v0 + (i + 1) % LN, toeCap, last + (i + 1) % LN, last + i); }
        for (let k = 0; k < SHOE.length; k++) for (let i = 0; i < LN; i++) paint(v0 + k * LN + i, Math.sin(i / LN * Math.PI * 2) < -0.5 ? sole : shoe, 0.7);
        paint(heelCap, shoe, 0.7); paint(toeCap, shoe, 0.7);
    }
    // ---- pedals: the accelerator's and the brake's pad, and the arm each hangs on
    const boxAt = (i) => TORSO_VERTS + 2 * SIDE_VERTS + i * BOX_VERTS;
    for (let b = 0; b < 4; b++) { const v = boxAt(b); for (const f of [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]]) idx.push(v + f[0], v + f[2], v + f[1], v + f[0], v + f[3], v + f[2]);
        for (let i = 0; i < 8; i++) paint(v + i, pedal, 0.6); }
    // ---- belt (seen from both sides)
    const beltAt = boxAt(4);
    for (let k = 0; k < BELT.length + 1; k++) { const a = beltAt + k * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2, a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    for (let i = 0; i < BELT_VERTS; i++) paint(beltAt + i, belt, 0.8);

    const g = new THREE.BufferGeometry();
    const posAttr = new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage), norAttr = new THREE.BufferAttribute(nor, 3).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', posAttr); g.setAttribute('normal', norAttr); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aMat', new THREE.BufferAttribute(am, 4));
    g.setIndex(idx); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e3);
    const mesh = new THREE.Mesh(g, material); mesh.name = 'driver-body'; mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = true;

    const put = (v, p, n) => { pos[v * 3] = p.x; pos[v * 3 + 1] = p.y; pos[v * 3 + 2] = p.z; nor[v * 3] = n.x; nor[v * 3 + 1] = n.y; nor[v * 3 + 2] = n.z; };
    const hipC = new THREE.Vector3(seat.x, seat.top + 0.1, seat.hip), neck = new THREE.Vector3(), spine = new THREE.Vector3(), shoulder = [new THREE.Vector3(), new THREE.Vector3()];
    const right = new THREE.Vector3(), front = new THREE.Vector3();
    let twist = 0, foot = 0, gasK = 0, brakeK = 0, want = 0;
    /** the torso's frame at t: centre → _c, right → right, front → front (square to the spine) */
    const frame = (t) => {
        const a = twist * Math.max(0, Math.min(1, t)), ca = Math.cos(a), sa = Math.sin(a);
        _c.copy(hipC).addScaledVector(spine, t); right.set(ca, 0, -sa); front.set(-sa, 0, -ca);
        _d.copy(spine).normalize(); front.addScaledVector(_d, -front.dot(_d)).normalize();
    };
    /** the torso's size at t → [half width, half depth front, back] in _s */
    const _s = [0, 0, 0];
    const size = (t) => { let k = 0; while (k < TORSO.length - 2 && t > TORSO[k + 1][0]) k++; const A = TORSO[k], B = TORSO[k + 1], u = Math.max(0, Math.min(1, (t - A[0]) / (B[0] - A[0])));
        _s[0] = A[1] + (B[1] - A[1]) * u; _s[1] = A[2] + (B[2] - A[2]) * u; _s[2] = A[3] + (B[3] - A[3]) * u; };
    /** a point on the torso's skin at (t, angle), lifted `lift` off it → _p, its normal → _n (needs frame(t), size(t)) */
    const onTorso = (ang, lift) => {
        const c = Math.cos(ang), s = Math.sin(ang), P = 0.8, cx = Math.sign(c) * Math.pow(Math.abs(c), P), sy = Math.sign(s) * Math.pow(Math.abs(s), P), hd = s > 0 ? _s[1] : _s[2];
        _n.copy(right).multiplyScalar(c / _s[0]).addScaledVector(front, s / hd).normalize();
        _p.copy(_c).addScaledVector(right, cx * _s[0]).addScaledVector(front, sy * hd).addScaledVector(_n, lift);
    };
    /** a round ring of LN points about c, along t, its first axis toward ref */
    const ring = (v, c, t, ref, r) => {
        _U.copy(ref).addScaledVector(t, -ref.dot(t)).normalize(); _V.crossVectors(t, _U);
        for (let i = 0; i < LN; i++) { const a = i / LN * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
            _n.copy(_U).multiplyScalar(ca).addScaledVector(_V, sa); _p.copy(c).addScaledVector(_n, r); put(v + i, _p, _n); }
    };
    /** a leg from hip H to ankle A (its knee up), then the shoe from heel `hl` along `fd` */
    const leg = (s, H, A, hl, fd) => {
        _d.subVectors(A, H); const far = Math.min(THIGH + SHIN - 0.004, _d.length()); _d.normalize();
        const along = (THIGH * THIGH - SHIN * SHIN + far * far) / (2 * far), out = Math.sqrt(Math.max(0, THIGH * THIGH - along * along));
        _a.copy(UP).addScaledVector(_d, -UP.dot(_d)).normalize(); _k.copy(H).addScaledVector(_d, along).addScaledVector(_a, out); // knee
        const v0 = legAt(s);
        for (let k = 0; k < LEG.length; k++) { const [part, f, r] = LEG[k];
            if (part === 0) { _t.subVectors(_k, H); _b.copy(H).addScaledVector(_t, f); _t.normalize(); }
            else if (part === 2) { _t.subVectors(A, _k); _b.copy(_k).addScaledVector(_t, f); _t.normalize(); }
            else { _t.subVectors(_k, H).normalize(); _q.subVectors(A, _k).normalize(); _t.add(_q).normalize(); _b.copy(_k); }
            ring(v0 + k * LN, _b, _t, UP, r); }
        // shoe: flat sole, the upper rounded over it
        const sv = shoeAt(s); _U.crossVectors(fd, UP).normalize(); _V.crossVectors(_U, fd);
        for (let k = 0; k < SHOE.length; k++) { const [d, hw, h] = SHOE[k];
            for (let i = 0; i < LN; i++) { const a = i / LN * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), x = hw * Math.sign(ca) * Math.pow(Math.abs(ca), 0.7), y = h * (0.5 + 0.5 * Math.sign(sa) * Math.pow(Math.abs(sa), 0.6));
                _p.copy(hl).addScaledVector(fd, d).addScaledVector(_U, x).addScaledVector(_V, y); _n.copy(_U).multiplyScalar(ca).addScaledVector(_V, sa).normalize(); put(sv + k * LN + i, _p, _n); } }
        _n.copy(fd).negate(); _p.copy(hl).addScaledVector(fd, -0.012).addScaledVector(_V, 0.03); put(sv + SHOE.length * LN, _p, _n);
        _p.copy(hl).addScaledVector(fd, 0.285).addScaledVector(_V, 0.014); put(sv + SHOE.length * LN + 1, _p, fd);
    };
    /** a box about c with half sizes (hx along x, hy along `along`, hz along `face`) */
    const box = (v, c, along, face, hx, hy, hz) => {
        for (let i = 0; i < 8; i++) { const sx = i & 1 ? 1 : -1, sy = i & 2 ? 1 : -1, sz = i & 4 ? 1 : -1;
            _p.copy(c).addScaledVector(along, sy * hy).addScaledVector(face, sz * hz); _p.x += sx * hx; _n.copy(along).multiplyScalar(sy * 0.4).addScaledVector(face, sz); _n.x += sx * 0.6; _n.normalize(); put(v + i, _p, _n); }
    };
    /** one cross line of the belt at p (skin normal n), toward nextP; _q keeps the point before */
    let beltV = 0;
    const station = (p, n, nextP) => { _b.subVectors(nextP, _q); _a.crossVectors(n, _b).normalize().multiplyScalar(BELT_HALF); _h.copy(p).add(_a); put(beltV, _h, n); _h.copy(p).sub(_a); put(beltV + 1, _h, n); beltV += 2; _q.copy(p); };
    const hipR = new THREE.Vector3(), hipL = new THREE.Vector3(), heelP = new THREE.Vector3(), fd = new THREE.Vector3(), ankle = new THREE.Vector3(), contact = new THREE.Vector3(), pivot = new THREE.Vector3();
    const padAlong = new THREE.Vector3(0, 0.46, -0.888).normalize(), padFace = new THREE.Vector3(0, 0.888, 0.46).normalize();
    const footOn = (s, hx, hz, lift, target) => { // heel on the floor at (hx, hz) (lifted `lift`), the ball of the foot on `target`
        heelP.set(hx, floor + 0.002 + lift, hz); fd.subVectors(target, heelP).normalize(); heelP.copy(target).addScaledVector(fd, -BALL); if (heelP.y < floor + 0.002) heelP.y = floor + 0.002;
        fd.subVectors(target, heelP).normalize();
        _U.crossVectors(fd, UP).normalize(); _V.crossVectors(_U, fd); ankle.copy(heelP).addScaledVector(fd, ANKLE_F).addScaledVector(_V, ANKLE_U);
        leg(s, s ? hipR : hipL, ankle, heelP, fd);
    };
    const update = (dt, head, pedalIn) => {
        if (pedalIn != null) want = Math.max(-1, Math.min(1, pedalIn));
        const e = (r) => 1 - Math.exp(-r * dt);
        // the right foot goes over to the brake before it presses, and comes off a pedal before it leaves it
        const toBrake = want < -0.02 ? 1 : 0; foot += (toBrake - foot) * e(12);
        gasK += ((foot < 0.25 && want > 0 ? want : 0) - gasK) * e(14); brakeK += ((foot > 0.75 && want < 0 ? -want : 0) - brakeK) * e(14);
        // ---- torso: hips on the seat, the shoulder line under the camera, turned a little with the look
        twist = TWIST * Math.sin(head.rotation.y);
        neck.set(head.position.x, head.position.y - NECK.down, head.position.z + NECK.back); spine.subVectors(neck, hipC);
        for (let k = 0; k < TORSO.length; k++) { frame(TORSO[k][0]); size(TORSO[k][0]);
            for (let i = 0; i < TN; i++) { onTorso(i / TN * Math.PI * 2, 0); put(k * TN + i, _p, _n); } }
        frame(TORSO[TORSO.length - 1][0] + 0.02); _n.copy(spine).normalize(); put(TORSO.length * TN, _c, _n);
        frame(SHOULDER_T); for (let s = 0; s < 2; s++) shoulder[s].copy(_c).addScaledVector(right, s ? SHOULDER_X : -SHOULDER_X);
        // ---- belt: pillar → left shoulder → across the chest → buckle
        { beltV = beltAt;
            frame(BELT[0][0]); size(BELT[0][0]); onTorso(BELT[0][1] * Math.PI / 180, 0.006); _q.copy(anchor); _pn.copy(_n);
            _bp.copy(_p); station(anchor, _pn, _bp); // (the first span hangs from the pillar)
            for (let k = 0; k < BELT.length; k++) { frame(BELT[k][0]); size(BELT[k][0]); onTorso(BELT[k][1] * Math.PI / 180, 0.006); _bp.copy(_p); _pn.copy(_n);
                if (k + 1 < BELT.length) { frame(BELT[k + 1][0]); size(BELT[k + 1][0]); onTorso(BELT[k + 1][1] * Math.PI / 180, 0.006); _k.copy(_p); } else _k.copy(buckle);
                station(_bp, _pn, _k); }
            station(buckle, _pn, buckle); }
        // ---- legs: the left foot on the dead pedal, the right one on the accelerator or the brake
        hipL.set(seat.x - 0.095, seat.top + 0.075, seat.hip - 0.04); hipR.set(seat.x + 0.095, seat.top + 0.075, seat.hip - 0.04);
        footOn(0, heel[0].x, heel[0].z, 0, dead);
        const f = foot * foot * (3 - 2 * foot);
        contact.lerpVectors(gas, brake, f).addScaledVector(PRESS, TRAVEL * (gasK * (1 - f) + brakeK * f)); contact.y += 0.035 * Math.sin(Math.PI * f); // (the foot lifts over between the pedals)
        footOn(1, heel[1].x + (brake.x - gas.x) * 0.25 * f, heel[1].z, 0.02 * f, contact);
        // ---- pedals: pad under the ball of the foot, arm up to its pivot under the dash
        for (let b = 0; b < 2; b++) { const rest = b ? brake : gas, k = b ? brakeK : gasK, hx = b ? 0.055 : 0.027, hy = b ? 0.03 : 0.062;
            _c.copy(rest).addScaledVector(PRESS, TRAVEL * k).addScaledVector(padFace, -0.008); box(boxAt(b * 2), _c, padAlong, padFace, hx, hy, 0.007);
            pivot.set(rest.x, rest.y + 0.2, rest.z - 0.1); _t.subVectors(pivot, _c); const len = _t.length(); _t.normalize(); _a.set(1, 0, 0).cross(_t).normalize(); if (_a.dot(padFace) < 0) _a.negate();
            _b.copy(_c).addScaledVector(_t, len / 2).addScaledVector(padFace, -0.008); box(boxAt(b * 2 + 1), _b, _t, _a, 0.011, len / 2, 0.006); }
        posAttr.needsUpdate = true; norAttr.needsUpdate = true;
    };
    return { mesh, update, shoulder, triangles: idx.length / 3, get pedals() { return { foot, gas: gasK, brake: brakeK }; } };
}
