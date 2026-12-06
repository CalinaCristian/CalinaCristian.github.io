// The player's own body outside the car, seen in first person: a torso without a head (the camera is the head), two
// legs that bend at the knee, shoes (with blades on the ice). One mesh, one draw call, placed on the CPU each frame from
// a pose: where the hips and the neck are and where each sole stands. Same clothes as the driver in the car
// (first-person-body.js: PLAYER_BODY). The rider on a rented bike (spots/bike.js) and the walker on foot or on skates
// (first-person-walk.js) pose it; the arms are the shared first-person hands (first-person-hands.js) and join
// `shoulder`. The material keeps the near plane from cutting the body open (handsDepthPatch), the torso is closed on
// top, it casts no shadow and has no collider.
import * as THREE from '../vendor/three.module.min.js';
import { handsDepthPatch } from './first-person-hands.js';
import { PLAYER_BODY } from './first-person-body.js';

const TN = 12, LN = 8;
// torso: [share of the way hips → neck, half width, half depth to the front, to the back] (m)
const TORSO = [[-0.14, 0.15, 0.1, 0.11], [0, 0.165, 0.108, 0.115], [0.13, 0.162, 0.112, 0.112], [0.36, 0.152, 0.116, 0.104], [0.62, 0.168, 0.12, 0.104], [0.84, 0.186, 0.112, 0.1], [0.96, 0.176, 0.092, 0.094], [1.02, 0.115, 0.066, 0.078]];
const HEM = 2;                                  // rings below this one are trousers
const SHOULDER_T = 0.9, SHOULDER_X = 0.178, HIP_X = 0.095;
export const FIGURE = { thigh: 0.43, shin: 0.43, ankleUp: 0.085, ankleForward: 0.05, ball: 0.2, shoe: 0.27, blade: 0.045 };
// leg: [part 0 thigh | 1 knee | 2 shin, share along the part, radius]
const LEG = [[0, 0, 0.085], [0, 0.35, 0.076], [0, 0.8, 0.062], [1, 0, 0.057], [2, 0.25, 0.055], [2, 0.7, 0.047], [2, 1, 0.043]];
// shoe: [m from the heel, half width, height]
const SHOE = [[0, 0.032, 0.058], [0.045, 0.041, 0.085], [0.12, 0.047, 0.07], [0.2, 0.049, 0.05], [0.262, 0.038, 0.034]];
const TORSO_VERTS = TORSO.length * TN + 1, LEG_VERTS = LEG.length * LN, SHOE_VERTS = SHOE.length * LN + 2, BLADE_VERTS = 8, SIDE_VERTS = LEG_VERTS + SHOE_VERTS + BLADE_VERTS;

/** the body's material: lit by the scene, vertex colours */
export function figureMaterial() { return handsDepthPatch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, metalness: 0 }), 'firstPersonFigure1'); }

/**
 * makeFigure({ name, material }) → { mesh, shoulder: [left, right], hip: [left, right], pose(p), triangles }.
 * pose({ pelvis, neck, right, feet: [left, right], blades }): pelvis = the middle of the hips, neck = the base of the
 * neck, right = the body's right (unit); a foot = { heel, dir, up, knee }: the heel's point on the sole, the foot's
 * direction and the sole's normal (unit), the way the knee points (any length). All in the mesh's own space.
 */
export function makeFigure({ name = 'first-person-figure', material = figureMaterial() } = {}) {
    const nv = TORSO_VERTS + 2 * SIDE_VERTS, pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3), idx = [];
    const C = (hex, k = 1) => { const c = new THREE.Color(hex); return [c.r * k, c.g * k, c.b * k]; };
    const paint = (v, c) => { col[v * 3] = c[0]; col[v * 3 + 1] = c[1]; col[v * 3 + 2] = c[2]; };
    const jacket = C(PLAYER_BODY.jacket), collar = C(PLAYER_BODY.collar, 0.8), trousers = C(PLAYER_BODY.trousers), shoe = C(PLAYER_BODY.shoe), sole = C(PLAYER_BODY.sole), steel = C('#c9ced2');
    const skin = (v0, rings, n, out) => { for (let k = 0; k < rings - 1; k++) for (let i = 0; i < n; i++) { const a = v0 + k * n + i, b = v0 + k * n + (i + 1) % n;
        if (out) idx.push(a, b, a + n, b, b + n, a + n); else idx.push(a, a + n, b, b, a + n, b + n); } };
    skin(0, TORSO.length, TN, true);
    { const top = (TORSO.length - 1) * TN, cap = TORSO.length * TN; for (let i = 0; i < TN; i++) idx.push(cap, top + i, top + (i + 1) % TN);
        for (let k = 0; k < TORSO.length; k++) for (let i = 0; i < TN; i++) paint(k * TN + i, k < HEM ? trousers : k === TORSO.length - 1 ? collar : jacket); paint(cap, collar); }
    const torsoIdx = idx.length;
    const legAt = (s) => TORSO_VERTS + s * SIDE_VERTS, shoeAt = (s) => legAt(s) + LEG_VERTS, bladeAt = (s) => shoeAt(s) + SHOE_VERTS;
    for (let s = 0; s < 2; s++) {
        skin(legAt(s), LEG.length, LN, true); for (let v = 0; v < LEG_VERTS; v++) paint(legAt(s) + v, trousers);
        const v0 = shoeAt(s), last = v0 + (SHOE.length - 1) * LN, heelCap = v0 + SHOE.length * LN, toeCap = heelCap + 1;
        skin(v0, SHOE.length, LN, false);
        for (let i = 0; i < LN; i++) idx.push(heelCap, v0 + i, v0 + (i + 1) % LN, toeCap, last + (i + 1) % LN, last + i);
        for (let k = 0; k < SHOE.length; k++) for (let i = 0; i < LN; i++) paint(v0 + k * LN + i, Math.sin(i / LN * Math.PI * 2) < -0.5 ? sole : shoe);
        paint(heelCap, shoe); paint(toeCap, shoe);
        const b = bladeAt(s); for (const f of [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]]) idx.push(b + f[0], b + f[2], b + f[1], b + f[0], b + f[3], b + f[2], b + f[0], b + f[1], b + f[2], b + f[0], b + f[2], b + f[3]);
        for (let i = 0; i < 8; i++) paint(b + i, steel);
    }
    const g = new THREE.BufferGeometry();
    const posAttr = new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage), norAttr = new THREE.BufferAttribute(nor, 3).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', posAttr); g.setAttribute('normal', norAttr); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setIndex(idx); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e3);
    const mesh = new THREE.Mesh(g, material); mesh.name = name; mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = true;

    const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _t = new THREE.Vector3(), _U = new THREE.Vector3(), _V = new THREE.Vector3(),
        _n = new THREE.Vector3(), _p = new THREE.Vector3(), _k = new THREE.Vector3(), _q = new THREE.Vector3(), ankle = new THREE.Vector3();
    const spine = new THREE.Vector3(), R = new THREE.Vector3(), F = new THREE.Vector3(), shoulder = [new THREE.Vector3(), new THREE.Vector3()], hip = [new THREE.Vector3(), new THREE.Vector3()];
    const put = (v, p, n) => { pos[v * 3] = p.x; pos[v * 3 + 1] = p.y; pos[v * 3 + 2] = p.z; nor[v * 3] = n.x; nor[v * 3 + 1] = n.y; nor[v * 3 + 2] = n.z; };
    const ring = (v, c, t, ref, r) => {
        _U.copy(ref).addScaledVector(t, -ref.dot(t)); if (_U.lengthSq() < 1e-8) _U.set(1, 0, 0); _U.normalize(); _V.crossVectors(t, _U);
        for (let i = 0; i < LN; i++) { const a = i / LN * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
            _n.copy(_U).multiplyScalar(ca).addScaledVector(_V, sa); _p.copy(c).addScaledVector(_n, r); put(v + i, _p, _n); }
    };
    const leg = (s, H, f, blades) => {
        const fd = f.dir, up = f.up;
        _U.crossVectors(fd, up).normalize(); _V.crossVectors(_U, fd);
        ankle.copy(f.heel).addScaledVector(fd, FIGURE.ankleForward).addScaledVector(_V, FIGURE.ankleUp);
        _d.subVectors(ankle, H); const far0 = _d.length() || 1e-4, far = Math.max(0.12, Math.min(FIGURE.thigh + FIGURE.shin - 0.004, far0)); _d.multiplyScalar(1 / far0);
        const along = (FIGURE.thigh * FIGURE.thigh - FIGURE.shin * FIGURE.shin + far * far) / (2 * far), out = Math.sqrt(Math.max(0, FIGURE.thigh * FIGURE.thigh - along * along));
        _a.copy(f.knee).addScaledVector(_d, -f.knee.dot(_d)); if (_a.lengthSq() < 1e-8) _a.set(0, 0, -1); _a.normalize();
        _k.copy(H).addScaledVector(_d, along).addScaledVector(_a, out); _q.copy(H).addScaledVector(_d, far); // knee; the ankle the leg reaches
        const v0 = legAt(s);
        for (let k = 0; k < LEG.length; k++) { const [part, sh, r] = LEG[k];
            if (part === 0) { _t.subVectors(_k, H); _b.copy(H).addScaledVector(_t, sh); _t.normalize(); }
            else if (part === 2) { _t.subVectors(_q, _k); _b.copy(_k).addScaledVector(_t, sh); _t.normalize(); }
            else { _t.subVectors(_k, H).normalize(); _c.subVectors(_q, _k).normalize(); _t.add(_c).normalize(); _b.copy(_k); }
            ring(v0 + k * LN, _b, _t, _a, r); }
        // the shoe hangs on the ankle the leg reached (a foot too far for the leg comes with it)
        _c.subVectors(_q, ankle); _U.crossVectors(fd, up).normalize(); _V.crossVectors(_U, fd);
        const sv = shoeAt(s);
        for (let k = 0; k < SHOE.length; k++) { const [d, hw, h] = SHOE[k];
            for (let i = 0; i < LN; i++) { const a = i / LN * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), x = hw * Math.sign(ca) * Math.pow(Math.abs(ca), 0.7), y = h * (0.5 + 0.5 * Math.sign(sa) * Math.pow(Math.abs(sa), 0.6));
                _p.copy(f.heel).add(_c).addScaledVector(fd, d).addScaledVector(_U, x).addScaledVector(_V, y); _n.copy(_U).multiplyScalar(ca).addScaledVector(_V, sa).normalize(); put(sv + k * LN + i, _p, _n); } }
        _n.copy(fd).negate(); _p.copy(f.heel).add(_c).addScaledVector(fd, -0.012).addScaledVector(_V, 0.03); put(sv + SHOE.length * LN, _p, _n);
        _p.copy(f.heel).add(_c).addScaledVector(fd, 0.285).addScaledVector(_V, 0.014); put(sv + SHOE.length * LN + 1, _p, fd);
        // the blade under the sole (nothing when not on skates)
        const bv = bladeAt(s), hx = blades ? 0.003 : 0, hy = blades ? FIGURE.blade / 2 : 0;
        for (let i = 0; i < 8; i++) { const sx = i & 1 ? 1 : -1, sy = i & 2 ? 1 : -1, sz = i & 4 ? 1 : -1;
            _p.copy(f.heel).add(_c).addScaledVector(fd, blades ? 0.135 + sz * 0.16 : 0.1).addScaledVector(_V, -hy + sy * hy).addScaledVector(_U, sx * hx);
            _n.copy(_U).multiplyScalar(sx).addScaledVector(_V, sy * 0.3).normalize(); put(bv + i, _p, _n); }
    };
    const pose = ({ pelvis, neck, right, feet, blades = false }) => {
        spine.subVectors(neck, pelvis); _d.copy(spine).normalize();
        R.copy(right).addScaledVector(_d, -right.dot(_d)).normalize(); F.crossVectors(_d, R); // (front: the way the chest faces)
        for (let k = 0; k < TORSO.length; k++) {
            const [t, hw, df, db] = TORSO[k]; _c.copy(pelvis).addScaledVector(spine, t);
            for (let i = 0; i < TN; i++) { const a = i / TN * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), P = 0.8, cx = Math.sign(c) * Math.pow(Math.abs(c), P), sy = Math.sign(s) * Math.pow(Math.abs(s), P), hd = s > 0 ? df : db;
                _n.copy(R).multiplyScalar(c / hw).addScaledVector(F, s / hd).normalize(); _p.copy(_c).addScaledVector(R, cx * hw).addScaledVector(F, sy * hd); put(k * TN + i, _p, _n); }
        }
        _c.copy(pelvis).addScaledVector(spine, TORSO[TORSO.length - 1][0] + 0.025); put(TORSO.length * TN, _c, _d);
        for (let s = 0; s < 2; s++) {
            shoulder[s].copy(pelvis).addScaledVector(spine, SHOULDER_T).addScaledVector(R, s ? SHOULDER_X : -SHOULDER_X);
            hip[s].copy(pelvis).addScaledVector(R, s ? HIP_X : -HIP_X).addScaledVector(_d, -0.02);
            leg(s, hip[s], feet[s], blades);
        }
        // the torso's normals from its placed surface (sloping shoulders catch the light from above)
        for (let v = 0; v < TORSO_VERTS * 3; v++) nor[v] = 0;
        for (let i = 0; i < torsoIdx; i += 3) { const a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3;
            const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
            const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
            nor[a] += nx; nor[a + 1] += ny; nor[a + 2] += nz; nor[b] += nx; nor[b + 1] += ny; nor[b + 2] += nz; nor[c] += nx; nor[c + 1] += ny; nor[c + 2] += nz; }
        for (let v = 0; v < TORSO_VERTS; v++) { const l = Math.hypot(nor[v * 3], nor[v * 3 + 1], nor[v * 3 + 2]) || 1; nor[v * 3] /= l; nor[v * 3 + 1] /= l; nor[v * 3 + 2] /= l; }
        posAttr.needsUpdate = true; norAttr.needsUpdate = true;
    };
    return { mesh, shoulder, hip, pose, triangles: idx.length / 3 };
}

/**
 * The rider of a bike (spots/bike.js). Coordinates = the bike's own (forward −z, ground y = 0): `crank` = [y, z] of the
 * crank axle, `crankR` = the crank's length, `pedalX` = a pedal's distance from the frame, `saddle` = [y, z] of the
 * saddle's top. update(dt, angle, eye, stopped): angle = the pedals' rotation.x (the right pedal is up at 0), eye = the
 * camera in the bike's space, stopped = the bike stands (the left foot goes down to the ground and comes back to its
 * pedal when the bike moves off). The feet stay on the pedals whatever the cranks do: still cranks = still legs.
 */
export function makeRider({ crank, crankR, pedalX = 0.18, saddle, name = 'rider-body' }) {
    const fig = makeFigure({ name });
    const V = () => new THREE.Vector3(), pelvis = V(), neck = V(), right = new THREE.Vector3(1, 0, 0), ball = V(), ground = V(), gd = V(), gu = V();
    const feet = [0, 1].map(() => ({ heel: V(), dir: V(), up: V(), knee: V() }));
    let down = 0;
    const update = (dt, angle, eye, stopped, lean = 0) => {
        down += ((stopped ? 1 : 0) - down) * (1 - Math.exp(-(stopped ? 4 : 7) * dt)); const d = down * down * (3 - 2 * down);
        // on the saddle; with a foot down the hips slide a little off it toward that foot
        pelvis.set(-0.05 * d, saddle[0] + 0.07 - 0.04 * d, saddle[1] + 0.015 - 0.07 * d);
        neck.set(eye.x * 0.9, eye.y - 0.2, eye.z + 0.1 + 0.1 * lean); // (the eyes are ahead of and above the top of the chest)
        for (let s = 0; s < 2; s++) {
            const sx = s ? 1 : -1, f = feet[s], py = sx * Math.cos(angle), pz = sx * Math.sin(angle);
            // the ankle works with the stroke: the toes point down while the pedal comes up at the back, the heel drops over the top
            const a = 0.2 + 0.24 * pz - 0.06 * py;
            f.dir.set(sx * 0.1, -Math.sin(a), -Math.cos(a)).normalize(); f.up.set(0, Math.cos(a), -Math.sin(a));
            ball.set(sx * (pedalX + 0.03), crank[0] + crankR * py, crank[1] + crankR * pz).addScaledVector(f.up, 0.014);
            if (s === 0 && d > 0) { // the left foot goes down: on its toes beside the bike, lifted in an arc on the way
                const ga = 0.5; gd.set(-0.16, -Math.sin(ga), -Math.cos(ga)).normalize(); gu.set(0, Math.cos(ga), -Math.sin(ga));
                ground.set(-0.3, 0.032, crank[1] - 0.1); // (the ball of the foot: the toes touch the ground)
                ball.lerp(ground, d); ball.y += 0.05 * Math.sin(Math.PI * d); f.dir.lerp(gd, d).normalize(); f.up.lerp(gu, d).normalize();
            }
            f.heel.copy(ball).addScaledVector(f.dir, -FIGURE.ball);
            f.knee.set(sx * (-0.2 + 0.5 * (s === 0 ? d : 0)), 0.45, -1); // (the knees run close to the frame, the feet stand wider on the pedals)
        }
        fig.pose({ pelvis, neck, right, feet });
    };
    return { mesh: fig.mesh, shoulder: fig.shoulder, update, get triangles() { return fig.triangles; }, get down() { return down; } };
}
