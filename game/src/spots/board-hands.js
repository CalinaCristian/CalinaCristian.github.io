// A hand that plays at a board (chess-table.js, backgammon-game.js): the player's right hand, or the opponent's across
// the table. It is the first-person hand of the visits (first-person-hands.js: the same skin, sleeve and depth patch),
// one arm only (the other is never drawn), placed in the scene's own coordinates. A hand does one thing at a time: a
// list of steps, each a short eased move of the hand's working point toward a target that may itself be moving (a
// piece being carried, a checker under a dragging finger), with the fingers opening or closing on the way.
//
//   boardHand(add, { arm?, name?, toward(), shoulder(), elbow() }) → { mesh, go(steps), update(dt), point, frame(), busy, idle, holding }
//   a step: { to: Vector3 | () => Vector3 (world; a moving target is followed: the hand closes the gap it started with),
//            dur (s), lift? (m: arc height), open? (0 closed … 1 open, at the step's end; closeIn: s to get there),
//            holding? (0 … 1: the other fingers close on a second piece), mode? ('pinch' | 'fist'), thick? (m: what the
//            pinch holds), hold? (the step lasts until the next go()), shake? (m: a fist shaking dice up and down, `beats`
//            times in the step), onEnd?() }
// Pinch: the thumb and the index fingertip close on something `thick` through (a chess piece's head, a checker's rim),
// the other fingers half curled above it; the pads meet across the line toward the owner (thumb near, index far).
// Fist: a loose fist round the dice (open = the fingers spread to throw).
import * as THREE from '../../vendor/three.module.min.js';
import { FirstPersonHands, handsMaterial, jointElbow } from '../first-person-hands.js';
import { crowdArmPoints, crowdReachBody, seatedLift } from '../crowd.js';

const UP = new THREE.Vector3(0, 1, 0);
const PINCH_BEND = [0.6, 0.6, 0.37], OTHERS = [1, 0.5, 0.45, 0.4], HOLDING = [1, 0.85, 0.85, 0.8]; // (index … little: how far each takes the bend; the others close on a second piece)
const OPEN_PINCH = 0.035, FIST_TUBE = 0.021, REACH = 0.55; // m the pads open beyond what is held; the fist's hollow; how far the shoulder leans in
export const smooth = (v) => { const t = Math.max(0, Math.min(1, v)); return t * t * (3 - 2 * t); };

/** a seated player's right arm: the shoulder where the body sits (the head may lean in over the board, the shoulder
 *  stays; the arm reaches further by leaning the shoulder in, first-person-hands.js jointElbow) and the elbow bending
 *  out to the right and down. at: the shoulder (world), right: the player's right (world, level) */
export function seatArm(at, right) {
    const S = new THREE.Vector3(), E = new THREE.Vector3();
    return { shoulder: () => S.copy(at), elbow: () => E.copy(at).addScaledVector(right, 0.3).addScaledVector(UP, -0.3) };
}

// Cișmigiu's two playable tables have the same 80 cm top and 45 cm seats.
// The separate arm and the animated figure must share one body transform.
export function boardOpponent(x, y, z, scale) {
    return { x: x - .95, y: y - .8 + seatedLift(scale), z, yaw: -Math.PI / 2, scale };
}

/** an opponent's right arm, which is his own: a seated crowd figure ({ x, y, z, yaw, scale } as placed in the crowd) whose
 *  right arm the shader folds away in pose 'reach' (crowd.js). The board arm hangs from his real shoulder, the elbow falls
 *  down and a little back and out, and when the hand goes further than the arm reaches he leans over the table from the
 *  hips and then rises off the seat (crowdReachBody, set on the crowd with setCrowdReach) as little as it takes: the
 *  shoulder never leaves his body. `rest` = where the hand lies on his thigh in 'sit', so
 *  the two arms change places in one frame with the hand in the same spot (game/dev/harness check in the capture). */
export function crowdSeat(person) {
    const fwd = new THREE.Vector3(-Math.sin(person.yaw), 0, -Math.cos(person.yaw)), right = new THREE.Vector3(Math.cos(person.yaw), 0, -Math.sin(person.yaw)), a = crowdArmPoints(person, 0);
    const lift = seatedLift(person.scale) / person.scale, body = e => crowdReachBody(e, lift);
    return {
        person, body,
        shoulder: (e, out) => out.copy(crowdArmPoints(person, body(e)).shoulder),
        elbow: (S, out) => out.copy(S).addScaledVector(UP, -0.4).addScaledVector(right, 0.06).addScaledVector(fwd, -0.08),
        rest: a.palm.clone().addScaledVector(a.palm.clone().sub(a.wrist).normalize(), 0.04),
    };
}
const SPAN = 0.584; // m what the arm reaches, shoulder to wrist (first-person-hands.js: 0.33 + 0.27, less the slack jointElbow keeps)

export function boardHand(add, { arm, name = 'board-hand', toward, shoulder, elbow, seat = null, yaw = 0.3, roll = 0.45 }) {
    const hands = new FirstPersonHands(handsMaterial(), { name, arm }), q = hands.pose[1], g = hands.mesh.geometry;
    const half = hands.sideTris * 3; g.setDrawRange(half, half); // (the right arm only: the left one's triangles come first)
    add(hands.mesh);
    const at = new THREE.Vector3(), off = new THREE.Vector3(), goal = new THREE.Vector3(), T = new THREE.Vector3(), w = new THREE.Vector3();
    const st = { open: 1, mode: 'pinch', thick: 0.02, holding: 0 };
    let steps = [], step = null, t = 0, started = false, dirty = true, effort = 0;
    const target = (s) => (typeof s.to === 'function' ? s.to() : s.to);
    const begin = () => { step = steps.shift() || null; t = 0; if (!step) return; off.copy(at).sub(target(step)); step.open0 = st.open; step.hold0 = st.holding; if (step.mode && step.mode !== st.mode) st.mode = step.mode; if (step.thick !== undefined) st.thick = step.thick; };
    /** replace whatever the hand is doing with these steps (it goes on from where it is: never a jump) */
    const go = (list) => { steps = list.slice(); begin(); dirty = true; };
    function pose() {
        T.copy(toward()).setY(0).normalize();
        if (st.mode === 'fist') {
            q.pinch = -1; q.pinchAt = 0; q.bend = null; q.fingers = null; q.spread = -1; q.thumb = -1; q.tuck = 0; q.along = 0; q.point = 0; q.slant = 0; q.bowY = 0; q.bowZ = 0; q.grip = -1;
            q.curl = 0.92 - 0.8 * st.open; q.tube = FIST_TUBE; q.y.copy(UP); q.z.copy(T); q.x.crossVectors(q.y, q.z);
            q.o.copy(at).addScaledVector(UP, FIST_TUBE / Math.max(q.curl, 0.3)); // (`at` is the middle of the hollow)
        } else {
            q.pinch = st.thick + OPEN_PINCH * st.open; q.pinchAt = 0; q.bend = PINCH_BEND; q.curl = 1; q.spread = 0.05 + 0.25 * st.open; q.thumb = -1; q.tuck = 0; q.along = 0; q.point = 0; q.slant = 0; q.bowY = 0; q.bowZ = 0; q.grip = -1;
            q.fingers = st.holding > 0 ? HOLDING.map((v, i) => OTHERS[i] + (v - OTHERS[i]) * st.holding) : OTHERS;
            q.y.copy(UP); q.z.copy(T); q.x.crossVectors(q.y, q.z);
            // (reaching forward the forearm is half turned: the back of the hand leans out, the thumb and index finger show)
            q.z.applyAxisAngle(UP, yaw); q.x.applyAxisAngle(UP, yaw); q.y.applyAxisAngle(q.z, -roll); q.x.applyAxisAngle(q.z, -roll); q.o.copy(at);
        }
        hands.wrist(q, w, 1);
        if (seat) { // (his own shoulder: the least effort that brings the wrist in reach, never the shoulder off the body)
            effort = 0;
            if (seat.shoulder(0, q.shoulder).distanceTo(w) > SPAN) { let lo = 0, hi = 1; for (let k = 0; k < 14; k++) { const m = (lo + hi) / 2; if (seat.shoulder(m, q.shoulder).distanceTo(w) > SPAN) lo = m; else hi = m; } effort = hi; seat.shoulder(effort, q.shoulder); }
            seat.elbow(q.shoulder, q.elbow); jointElbow(q, w, 0);
        } else { q.shoulder.copy(shoulder()); q.elbow.copy(elbow()); jointElbow(q, w, REACH); }
        hands.side(1); hands.posAttr.needsUpdate = true; hands.norAttr.needsUpdate = true;
    }
    function update(dt) {
        if (!started) { started = true; begin(); if (step) at.copy(target(step)); }
        if (step) {
            t += dt; const s = step, k = smooth(t / s.dur);
            goal.copy(target(s)); at.copy(goal).addScaledVector(off, 1 - k);
            if (s.lift) at.y += Math.sin(Math.min(1, t / s.dur) * Math.PI) * s.lift;
            if (s.shake) { const ph = Math.min(1, t / s.dur), w = Math.sin(ph * (s.beats || 3) * Math.PI * 2) * s.shake * Math.min(1, ph * 6); at.y += w; at.addScaledVector(T, w * 0.3); } // (up-and-down beats from the wrist and forearm, a little across)
            if (s.open !== undefined) st.open = s.open0 + (s.open - s.open0) * smooth(t / (s.closeIn || s.dur));
            if (s.holding !== undefined) st.holding = s.hold0 + (s.holding - s.hold0) * k;
            if (t >= s.dur && !s.hold) { const done = s.onEnd; begin(); done?.(); }
            dirty = true;
        }
        if (dirty && hands.mesh.visible) { pose(); dirty = !!step; }
    }
    /** the hand's working point and axes (world): x across the palm toward the little finger, y up out of the back, z toward the owner */
    const frame = () => ({ p: at, x: q.x, y: q.y, z: q.z });
    return {
        mesh: hands.mesh, seat, go, update, frame, place: (p) => { at.copy(p); dirty = true; },
        get point() { return at; }, get busy() { return !!step && !step.hold; }, get idle() { return !step; }, get open() { return st.open; },
        get triangles() { return hands.sideTris; }, get body() { return seat?.body?.(effort) ?? crowdReachBody(effort); }, get effort() { return effort; }, get root() { return q.shoulder; },
    };
}
