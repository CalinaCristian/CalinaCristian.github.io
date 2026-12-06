// ============================================================================
//  A car's pose from the ground under its wheels (spec 13 R13.26): the height,
//  pitch and roll of the plane through its four wheel contact points, so a car
//  parked or driving on a slope leans with the street. Pure maths, no three.js:
//  the visits' cars (spots/cars.js) and the districts' kerbside parked cars
//  (world-final-meshes.js) share it.
//  Vehicles face −z at yaw 0 (vehicles.js); x east, z south, y up.
// ============================================================================

/** wheelbase and track of a vehicle model from its length and width (the fleet's models: axles at 29 % from each end) */
export const wheelPoints = (length = 4.5, width = 1.8) => ({ wheelbase: length * 0.58, track: width * 0.82 });

const ok = (h) => typeof h === 'number' && Number.isFinite(h);

/**
 * @param {(x:number, z:number)=>number|null} heightAt the surface the wheels stand on (null / NaN: no surface there)
 * @param {number} x centre of the car
 * @param {number} z
 * @param {number} yaw heading (rotation about y; the car faces −z at 0)
 * @param {{wheelbase?:number, track?:number, patch?:number}} [o] patch: length of the tyre's contact patch (m): a
 *   wheel's ground is the mean over it, so a step in the surface (a kerb) is a short ramp and a moving car never snaps
 * @returns {{ y:number, pitch:number, roll:number, a:number, b:number, twist:number, known:boolean }}
 *   y: height of the plane under the centre; a: rise per metre toward the nose; b: rise per metre toward the right
 *   side; pitch = atan(a) (nose up positive), roll = atan(b) (right side up positive); twist: how far each wheel's
 *   ground lies off that plane (m, the four cannot all touch a warped surface); known: false when no wheel found ground.
 *   A wheel without ground falls back to its axle's centre, then to the centre of the car.
 */
export function groundPose(heightAt, x, z, yaw, o = {}) {
    const wb = o.wheelbase ?? 2.6, tr = o.track ?? 1.5, fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
    const h1 = (u, l) => heightAt(x + fx * u + rx * l, z + fz * u + rz * l), pt = o.patch || 0;
    const at = !pt ? h1 : (u, l) => { let s = 0, n = 0; for (const d of [-pt / 2, 0, pt / 2]) { const h = h1(u + d, l); if (ok(h)) { s += h; n++; } } return n ? s / n : null; };
    let fl = at(wb / 2, -tr / 2), fr = at(wb / 2, tr / 2), rl = at(-wb / 2, -tr / 2), rr = at(-wb / 2, tr / 2);
    if (!(ok(fl) && ok(fr) && ok(rl) && ok(rr))) {
        const c = at(0, 0), f = at(wb / 2, 0), r = at(-wb / 2, 0);
        if (!ok(c) && !ok(f) && !ok(r) && ![fl, fr, rl, rr].some(ok)) return { y: 0, pitch: 0, roll: 0, a: 0, b: 0, twist: 0, known: false };
        const mid = ok(c) ? c : [fl, fr, rl, rr, f, r].find(ok), F = ok(f) ? f : mid, R = ok(r) ? r : mid;
        fl = ok(fl) ? fl : F; fr = ok(fr) ? fr : F; rl = ok(rl) ? rl : R; rr = ok(rr) ? rr : R;
    }
    // the least-squares plane through four points on a rectangle: its mean and the two mean slopes
    const y = (fl + fr + rl + rr) / 4, a = ((fl + fr) - (rl + rr)) / (2 * wb), b = ((fr + rr) - (fl + rl)) / (2 * tr);
    return { y, pitch: Math.atan(a), roll: Math.atan(b), a, b, twist: Math.abs(fl - fr - rl + rr) / 4, known: true };
}

/**
 * The rotation that stands a −z-facing model on a plane with slopes a (toward the nose) and b (toward the right side)
 * at heading yaw: quaternion [x, y, z, w]. Its up axis is the plane's normal, its nose keeps the heading.
 * @param {number[]} [out]
 */
export function poseQuaternion(yaw, a, b, out = [0, 0, 0, 1]) {
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
    // normal of the plane y = a·u + b·l (u along the nose, l to the right)
    let nx = -a * fx - b * rx, ny = 1, nz = -a * fz - b * rz; const nl = Math.hypot(nx, ny, nz); nx /= nl; ny /= nl; nz /= nl;
    // the nose direction on the plane; the model's +z is its tail
    let Fx = fx, Fy = a, Fz = fz; const fl = Math.hypot(Fx, Fy, Fz); Fx /= fl; Fy /= fl; Fz /= fl;
    const Zx = -Fx, Zy = -Fy, Zz = -Fz, Xx = ny * Zz - nz * Zy, Xy = nz * Zx - nx * Zz, Xz = nx * Zy - ny * Zx; // X = Y × Z
    // rotation matrix columns X, Y (= n), Z → quaternion
    const m00 = Xx, m10 = Xy, m20 = Xz, m01 = nx, m11 = ny, m21 = nz, m02 = Zx, m12 = Zy, m22 = Zz, t = m00 + m11 + m22;
    if (t > 0) { const s = 0.5 / Math.sqrt(t + 1); out[3] = 0.25 / s; out[0] = (m21 - m12) * s; out[1] = (m02 - m20) * s; out[2] = (m10 - m01) * s; }
    else if (m00 > m11 && m00 > m22) { const s = 2 * Math.sqrt(1 + m00 - m11 - m22); out[3] = (m21 - m12) / s; out[0] = 0.25 * s; out[1] = (m01 + m10) / s; out[2] = (m02 + m20) / s; }
    else if (m11 > m22) { const s = 2 * Math.sqrt(1 + m11 - m00 - m22); out[3] = (m02 - m20) / s; out[0] = (m01 + m10) / s; out[1] = 0.25 * s; out[2] = (m12 + m21) / s; }
    else { const s = 2 * Math.sqrt(1 + m22 - m00 - m11); out[3] = (m10 - m01) / s; out[0] = (m02 + m20) / s; out[1] = (m12 + m21) / s; out[2] = 0.25 * s; }
    return out;
}

/**
 * A moving car's lean, eased over time so a kink in the height field never snaps it; its height stays the ground's own
 * (an eased height would trail the street on a steady climb). `state` carries { y, a, b } between frames (empty at
 * first: no easing).
 * @returns {{ y:number, a:number, b:number }} state
 */
export function easePose(state, target, dt) {
    if (state.y === undefined || !(dt > 0)) { state.y = target.y; state.a = target.a; state.b = target.b; return state; }
    const k = 1 - Math.exp(-25 * dt);
    state.y = target.y; state.a += (target.a - state.a) * k; state.b += (target.b - state.b) * k;
    return state;
}
