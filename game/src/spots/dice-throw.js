// A die thrown onto the backgammon board (backgammon-game.js): it lands on the face the engine rolled. The throw is
// worked out backwards from its last pose: the die comes to rest turned so that `value` is up (faceUp), and while it
// flies and tumbles it is that pose turned by a spin that dies away to nothing at the landing, so whatever the spin the
// last frame shows the rolled face (game/dev/dice-throw.test.mjs).
import * as THREE from '../../vendor/three.module.min.js';

/** the faces of a die: n = the outward normal of the face with that many pips (opposite faces add up to 7), u / v = its pip axes */
export const FACES = [null, { n: [0, 1, 0], u: [1, 0, 0], v: [0, 0, 1] }, { n: [1, 0, 0], u: [0, 1, 0], v: [0, 0, 1] }, { n: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0] }, { n: [0, 0, -1], u: [1, 0, 0], v: [0, 1, 0] }, { n: [-1, 0, 0], u: [0, 1, 0], v: [0, 0, 1] }, { n: [0, -1, 0], u: [1, 0, 0], v: [0, 0, 1] }];
const UP = new THREE.Vector3(0, 1, 0), _n = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler();

/** the hand's part of a roll (s), after game/research/backgammon-dice-throw.md: the fist closes on the dice (grab), shakes
 *  them out of sight in `beats` quick up-and-down beats and lets go low over the board at `release`; the dice then fly,
 *  bounce and come to rest in `flight` (the second die a little later). The whole roll stays within 0.9 s. */
export const HAND_ROLL = { grab: 0.14, beats: 3, release: 0.53, flight: 0.34, second: 0.03 };
/** where the beats knock (s after the roll starts): the dice hit the palm as the fist turns back up at each beat's bottom */
export const shakeKnocks = () => Array.from({ length: HAND_ROLL.beats }, (_, k) => HAND_ROLL.grab + (HAND_ROLL.release - HAND_ROLL.grab) * (k + 0.75) / HAND_ROLL.beats);

/** a thrown die's path from the hand (p0) to its resting place (p1), both in the board's frame with y up: it falls onto
 *  the board, bounces once, and either hops to the side wall (`wallX`: the die's centre x against the wall) and comes
 *  back off it, or skips on and rolls to a stop. → { keys: [{ p, u }], hops: [m], bounces: [u] } for pathAt */
export function throwPath(p0, p1, wallX = null) {
    const w = wallX === null ? null : new THREE.Vector3(wallX, p1.y, p1.z + (p1.z - p0.z) * 0.08);
    const b1 = (w ? p0.clone().lerp(w, 0.62) : p0.clone().lerp(p1, 0.62)).setY(p1.y), b2 = w || p0.clone().lerp(p1, 0.88).setY(p1.y);
    const u = w ? [0, 0.4, 0.6, 1] : [0, 0.42, 0.7, 1];
    return { keys: [p0, b1, b2, p1].map((p, k) => ({ p: p.clone(), u: u[k] })), hops: [0.012, w ? 0.014 : 0.012, w ? 0.006 : 0.003], bounces: [u[1], u[2]] };
}
/** the die's centre at u (0 … 1) of the flight: a short drop under gravity onto the board, then hops that die away */
export function pathAt(path, u, out = new THREE.Vector3()) {
    const K = path.keys; u = Math.max(0, Math.min(1, u)); let i = 0; while (i < K.length - 2 && u > K[i + 1].u) i++;
    const a = K[i], b = K[i + 1], s = (u - a.u) / (b.u - a.u), last = i === K.length - 2, h = s * (last ? 2 - s : 1); // (the last stretch eases out: it rolls to a stop)
    out.lerpVectors(a.p, b.p, h);
    out.y = i === 0 ? a.p.y + (b.p.y - a.p.y) * s * s + 4 * path.hops[0] * s * (1 - s) : b.p.y + 4 * path.hops[i] * s * (1 - s);
    return out;
}

/** the pose of a die lying with `value` up, turned `yaw` about the vertical */
export function faceUp(value, yaw) { return new THREE.Quaternion().setFromAxisAngle(UP, yaw).multiply(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(...FACES[value].n), UP)); }

/** a die's turn at u (0 … 1) of its flight: the resting pose q1 turned by the spin (rad, about x / y / z) that is left → out */
export function tumble(q1, spin, u, out = new THREE.Quaternion()) {
    const f = Math.pow(1 - Math.max(0, Math.min(1, u)), 1.6);
    return out.copy(q1).multiply(_q.setFromEuler(_e.set(spin[0] * f, spin[1] * f, spin[2] * f)));
}

/** which face is up for a die turned by q (the face whose normal points most nearly up) */
export function topFace(q) {
    let best = 0, by = -2;
    for (let v = 1; v <= 6; v++) { const y = _n.set(...FACES[v].n).applyQuaternion(q).y; if (y > by) { by = y; best = v; } }
    return best;
}
