// ============================================================================
//  Fremont Troll: what there is to do, and what he does on his own.
//
//  Real (game/research/seattle-spots.md → Fremont Troll): he is meant to be climbed (shoulder, head and the open hand
//  are where people pose); his one eye is a hubcap that visitors try to pry out; the hand on the right crushes a real
//  Volkswagen Beetle; 31 October is his birthday. Fantasy the owner asked for, kept playful: he moves. The rules are in
//  ../troll-play.js, his moving parts in troll-rig.js.
//
//  1. "Up the Troll": a first-person scramble up the route visitors take, knuckles → forearm → shoulder → head, hold by
//     hold with the player's own hands (left / right for the lit hold; the wrong hand or a tired grip slides back one
//     hold). At the top: pull at the hubcap. First pull: he grumbles, the lid closes, he shrugs and the player rides
//     down his arm into the open hand. Second: he puffs dust. Third: he gives up and lets the hubcap spin.
//  2. "The Troll's Beetle": into what is left of the driver's seat, press the horn. He wakes, tightens his fingers,
//     lifts the car a little and drums a rhythm on the bonnet with one finger; honk it back, three rounds. Then he
//     sets the car down and holds out his open hand as a seat: sitting there is the classic photo. The glovebox holds
//     the time capsule of the local legend (not counted).
//  Always: the hubcap follows a visitor within 25 m and glints at night; his fingers close a little round someone who
//  stands still in his palm; on 31 October he wears a party hat and the visitors pointed hats (a dated event, see the
//  dossier).
//  Nobody is moved in a jump: every change of place is a ride of the camera, and leaving mid-way climbs back down.
// ============================================================================
import * as THREE from '../../../vendor/three.module.min.js';
import { GeoBatch } from '../kit.js';
import { activityFlow } from '../participation.js';
import { seaActivity } from './sea-common.js';
import { FirstPersonHands, handsMaterial } from '../../first-person-hands.js';
import { TROLL, REACH } from './troll-rig.js';
import { createClimb, createPry, createSpin, createDrum, createPalmCurl, eyeAim, trollBirthday, CLIMB, CLIMB_SIDES, DRUM, DRUM_ROUNDS } from '../troll-play.js';

/** what the Troll "says": wordless, in a bubble at his mouth */
export const TROLL_SAYS = { grumble: 'Hrrrmm.', dust: 'Pffff!', give: 'Hmmmf…', wake: 'Hrrm?', right: 'Hm!', wrong: 'Hrrrm.', down: 'Mmmh.', seat: 'Hmm.' };
/** panel and pop lines */
export const TROLL_TEXT = {
    climbTitle: '🧗 Up the Troll', beetleTitle: '🚗 The Troll’s Beetle',
    climbHelp: 'Reach for the lit hold with the hand on its side: A / ← left, D / → right. The wrong hand, or hanging on too long, slides you back one hold.',
    climbHelpTouch: 'Reach for the lit hold with the hand on its side: tap Left hand or Right hand. The wrong hand, or hanging on too long, slides you back one hold.',
    pryHelp: 'His eye is a hubcap. Hold Space (or mash it) to pull at it.', pryHelpTouch: 'His eye is a hubcap. Hold Pull (or tap it fast) to pull at it.',
    spinHelp: 'He lets you have it: Space spins the hubcap.', spinHelpTouch: 'He lets you have it: tap Spin to spin the hubcap.',
    palmHelp: 'He shrugged you off, down his arm and into his open hand.',
    seatHelp: 'What is left of the driver’s seat. Space presses the horn; B opens the glovebox.', seatHelpTouch: 'What is left of the driver’s seat. Tap Horn to press the horn; Glovebox opens the glovebox.',
    listenHelp: 'He drums on the bonnet with one finger. Watch the finger and the row of beats.',
    answerHelp: 'Your turn: honk the same rhythm back with Space.', answerHelpTouch: 'Your turn: honk the same rhythm back with Horn.',
    offerHelp: 'He has set the car down and holds out his open hand.', walkHelp: 'Walk round to his open hand: you climb in and sit.',
    poseHelp: 'The classic photo: sitting in the Troll’s hand.',
    capsule: 'A tin, a cassette and a postcard from 1990: the game’s invention. Legend has it the real Beetle once held a time capsule with a bust of Elvis, stolen long ago.',
    eyeToast: ['👁 The hubcap eye', 'You climbed the Fremont Troll the way visitors do and pulled at his hubcap eye until he let you spin it. The real one has been stolen and replaced several times.'],
    beetleToast: ['🚗 The Troll’s Beetle', 'You honked his rhythm back three times from the crushed Volkswagen and sat in his open hand for the classic photo.'],
};
const CSS = `#spot-ui .sp-participation.sp-troll{left:12px;top:var(--sp-activity-top,96px);bottom:auto;width:min(300px,calc(100vw - 24px));padding:9px 11px;font-size:13px}
#spot-ui .sp-troll h2{font-size:14px;margin:0 0 3px}#spot-ui .sp-troll p{margin:3px 0}#spot-ui .sp-troll [data-help]{color:#ffe7a8;font-weight:600}
#spot-ui .sp-troll nav{margin-top:6px}#spot-ui .sp-troll button{min-height:44px;padding:6px 12px}
@media(max-width:600px){#spot-ui .sp-participation.sp-troll{width:calc(100vw - 24px)}}
@media(max-height:500px){#spot-ui .sp-participation.sp-troll{width:250px;padding:7px 9px;max-height:calc(100dvh - var(--sp-activity-top,96px) - 8px)}#spot-ui .sp-troll h2{display:none}#spot-ui .sp-troll [data-help]{font-size:12px}}
.troll-hud{position:absolute;inset:0;pointer-events:none;font:700 15px system-ui;color:#fff}
.troll-hud button{position:absolute;pointer-events:auto;min-height:64px;border:2px solid #ffffff55;border-radius:14px;background:#10161bcc;color:#fff;font:800 16px system-ui;cursor:pointer;touch-action:none;-webkit-tap-highlight-color:transparent;user-select:none}
.troll-hud button kbd{display:inline-block;margin-left:8px;padding:1px 7px;border:1px solid #ffffff88;border-radius:6px;font:700 12px ui-monospace,monospace;opacity:.85}
body.touch .troll-hud button kbd{display:none}
.troll-hud button.lit{border-color:var(--c,#ffd24a);background:color-mix(in srgb,var(--c,#ffd24a) 34%,#10161b);box-shadow:0 0 0 3px color-mix(in srgb,var(--c,#ffd24a) 45%,transparent)}
.troll-hud button.down{transform:scale(.96)}
.troll-hud [data-pad="0"]{left:max(12px,env(safe-area-inset-left));bottom:max(18px,env(safe-area-inset-bottom));width:min(38vw,200px);--c:#58b7ff}
.troll-hud [data-pad="1"]{right:max(12px,env(safe-area-inset-right));bottom:max(18px,env(safe-area-inset-bottom));width:min(38vw,200px);--c:#ffb347}
.troll-hud [data-main]{left:50%;bottom:max(18px,env(safe-area-inset-bottom));transform:translateX(-50%);width:min(60vw,240px);--c:#ffd24a}
.troll-hud [data-main].down{transform:translateX(-50%) scale(.96)}
.troll-hud [data-side]{right:max(12px,env(safe-area-inset-right));bottom:max(18px,env(safe-area-inset-bottom));width:min(30vw,150px);min-height:48px;font-size:14px}
.troll-beats{position:absolute;left:50%;top:14px;transform:translateX(-50%);width:min(78vw,420px);padding:8px 14px 12px;border-radius:12px;background:#10161bd0;text-align:center}
.troll-beats b{display:block;margin-bottom:8px;font:800 15px system-ui;letter-spacing:.02em}
.troll-beats div{position:relative;height:26px;margin:0 13px}
.troll-beats i{position:absolute;top:0;width:26px;height:26px;margin-left:-13px;border-radius:50%;border:3px solid #9aa6b0;box-sizing:border-box;transition:transform .12s}
.troll-beats i.on{background:#ffd24a;border-color:#ffd24a;transform:scale(1.18)}.troll-beats i.ok{background:#3fae5a;border-color:#3fae5a}.troll-beats i.no{background:#b7443a;border-color:#b7443a}
.troll-beats u{position:absolute;top:-4px;width:3px;height:34px;margin-left:-1px;background:#fff;border-radius:2px;opacity:.85;text-decoration:none}
.troll-pop{position:absolute;left:50%;top:30%;transform:translate(-50%,-50%);padding:6px 16px;border-radius:10px;background:#10161bd9;color:#fff;font:800 clamp(18px,4.4vw,30px)/1.15 system-ui;text-align:center;pointer-events:none;white-space:nowrap;text-shadow:0 2px 6px #000a;transition:opacity .25s}
.troll-pop small{display:block;font:600 clamp(12px,2.6vw,15px) system-ui;opacity:.92;white-space:normal;max-width:min(80vw,460px)}
.troll-flash{position:fixed;inset:0;background:#fff;pointer-events:none;z-index:4;transition:opacity .35s}
@media(max-height:500px){.troll-beats{top:10px;left:auto;right:12px;transform:none;width:min(46vw,360px)}.troll-hud button{min-height:52px}.troll-pop{top:46%}}
@media(max-width:1043px) and (min-height:501px){.troll-beats{top:auto;bottom:112px}}
@media(max-width:600px) and (min-height:501px){.troll-pop{top:62%}}`;

const V = () => new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), ONE = new THREE.Vector3(1, 1, 1), EYE_H = 1.65;
const smooth = (v) => { const t = Math.max(0, Math.min(1, v)); return t * t * (3 - 2 * t); };
const clampN = (v, a, b) => Math.max(a, Math.min(b, v));
const isTouch = () => document.body.classList.contains('touch');
const _a = V(), _b = V(), _c = V(), _d = V(), _e = V(), _f = V(), _g = V(), _h = V(), _k = V(), _s = V(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _eu = new THREE.Euler();
const SIDE_COLOUR = ['#58b7ff', '#ffb347'], SIDE_NAME = ['left', 'right'];
const HOLD_NAMES = ['knuckles', 'knuckles', 'wrist', 'forearm', 'elbow', 'upper arm', 'upper arm', 'shoulder', 'neck', 'hair', 'head', 'crown'];

// The straight path from the crown to the hubcap cuts through the forehead.
// Follow the cap at the interpolated eye radius, also on the return slide.
export function overBrow(out, from, to, center, k) {
    const radius = (1 - k) * from.distanceTo(center) + k * to.distanceTo(center);
    return out.lerpVectors(from, to, k).sub(center).setLength(radius).add(center);
}

/**
 * @param ctx scene context
 * @param rig the troll (troll-rig.js)
 * @param {{ x, y, z, deckUnder }} at the troll's base in the scene, the height of the bridge deck's underside over him
 */
export function addTrollPlay(ctx, rig, at) {
    const flow = activityFlow(ctx), g = ctx.ground, T = rig.T;
    const W = (p, out) => out.set(at.x + p[0], at.y + p[1], at.z + p[2]); // troll-local → scene (he is not turned)
    // ------------------------------------------------------------------------------------------------ the route
    // waypoints along the top of the open hand's arm to the crown of the head (troll-local); the first two and the
    // last two only carry the camera on and off
    const RP = [[-3.62, 0, 6.7], [-3.6, 0.1, 5.35],
        [-3.55, 0.9, 3.4], [-3.5, 0.95, 2.6], [-3.48, 1.1, 2.0], [-3.42, 1.55, 1.4], [-3.3, 1.85, 0.75], [-3.0, 2.35, 0.35],
        [-2.65, 2.95, 0.0], [-2.2, 3.5, -0.35], [-1.6, 3.9, -0.3], [-1.05, 4.6, -0.2], [-0.5, 5.3, -0.15], [0.05, 5.7, -0.1],
        [0.3, 5.72, 0.4], [0.45, 5.45, 0.95]];
    const HOLDS = CLIMB_SIDES.length, SEG = 10, NS = (RP.length - 1) * SEG + 1, rp = new Float32Array(NS * 3), rn = new Float32Array(NS * 3);
    /** onto his surface at rest: p (troll-local, in place) and its outward normal */
    const surf = (p, n) => { const e = 0.03;
        for (let k = 0; k < 10; k++) { const d = T.rest(p.x, p.y, p.z); n.set(T.rest(p.x + e, p.y, p.z) - T.rest(p.x - e, p.y, p.z), T.rest(p.x, p.y + e, p.z) - T.rest(p.x, p.y - e, p.z), T.rest(p.x, p.y, p.z + e) - T.rest(p.x, p.y, p.z - e)).normalize(); p.addScaledVector(n, -d * 0.9); if (Math.abs(d) < 0.004) break; }
        return p; };
    { const P = RP.map((q, i) => { const p = new THREE.Vector3(...q); return i >= 2 ? surf(p, _a) : p; }), curve = new THREE.CatmullRomCurve3(P, false, 'centripetal');
        for (let i = 0; i < NS; i++) { const u = i / SEG; curve.getPoint(u / (RP.length - 1), _b);
            if (u >= 2) surf(_b, _a); else if (u > 1) { _c.copy(_b); surf(_c, _a); const k = smooth(u - 1); _b.lerp(_c, k); _a.lerp(UP, 1 - k).normalize(); } else _a.copy(UP);
            rp.set([at.x + _b.x, at.y + _b.y, at.z + _b.z], i * 3); rn.set([_a.x, _a.y, _a.z], i * 3); }
        // (the ground under the first stretch is the plaza's, not the sculpture's)
        for (let i = 0; i <= SEG; i++) rp[i * 3 + 1] = g.heightAt(rp[i * 3], rp[i * 3 + 2]); }
    /** the route at u holds (0 = the first hold … HOLDS − 1 = the crown): position and normal, scene coordinates */
    const routeAt = (u, p, n = null) => { const f = clampN((u + 2) * SEG, 0, NS - 1.001), i = Math.floor(f), k = f - i, o = i * 3;
        p.set(rp[o] + (rp[o + 3] - rp[o]) * k, rp[o + 1] + (rp[o + 4] - rp[o + 1]) * k, rp[o + 2] + (rp[o + 5] - rp[o + 2]) * k);
        if (n) n.set(rn[o] + (rn[o + 3] - rn[o]) * k, rn[o + 1] + (rn[o + 4] - rn[o + 1]) * k, rn[o + 2] + (rn[o + 5] - rn[o + 2]) * k).normalize();
        return p; };
    const tangentAt = (u, out) => { routeAt(u + 0.25, _e); routeAt(u - 0.25, _f); return out.subVectors(_e, _f).normalize(); };
    // metres along the route: the climber's body and the holds are placed by distance, so that every hold is a reach away
    const arc = new Float32Array(NS); for (let i = 1; i < NS; i++) arc[i] = arc[i - 1] + Math.hypot(rp[i * 3] - rp[i * 3 - 3], rp[i * 3 + 1] - rp[i * 3 - 2], rp[i * 3 + 2] - rp[i * 3 - 1]);
    const arcOfU = (u) => { const f = clampN((u + 2) * SEG, 0, NS - 1.001), i = Math.floor(f); return arc[i] + (arc[i + 1] - arc[i]) * (f - i); };
    const uOfArc = (a) => { let lo = 0, hi = NS - 1; a = clampN(a, 0, arc[NS - 1]); while (hi - lo > 1) { const m = (lo + hi) >> 1; if (arc[m] <= a) lo = m; else hi = m; } return (lo + (a - arc[lo]) / Math.max(1e-6, arc[hi] - arc[lo])) / SEG - 2; };
    /** the holds: evenly spaced from his knuckles to the crown; holdArc[HOLDS] is where the climber ends */
    const holdArc = new Float32Array(HOLDS + 1), holdU = new Float32Array(HOLDS + 1), HOLD_GAP = (arcOfU(HOLDS - 1) - arcOfU(0)) / (HOLDS - 1);
    for (let i = 0; i <= HOLDS; i++) { holdArc[i] = arcOfU(0) + i * HOLD_GAP; holdU[i] = uOfArc(holdArc[i]); }
    // holds: a worn nub for the hand on its side of the line, a scuffed pocket for the foot on the other
    const holdP = [], holdN = [], holdT = [];
    { const nubs = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 6), new THREE.MeshStandardMaterial({ roughness: 0.7 }), HOLDS * 2), col = new THREE.Color();
        nubs.name = 'troll-holds'; nubs.castShadow = false; nubs.receiveShadow = true; nubs.userData.noFloor = true;
        for (let i = 0; i < HOLDS; i++) { const sx = CLIMB_SIDES[i] ? 1 : -1; routeAt(holdU[i], _a, _b); tangentAt(holdU[i], _c); _d.crossVectors(_c, _b).normalize();
            for (const foot of [0, 1]) { const p = new THREE.Vector3().copy(_a).addScaledVector(_d, foot ? -sx * 0.3 : sx * 0.27).addScaledVector(_c, foot ? -0.3 : 0).sub(_e.set(at.x, at.y, at.z)), n = new THREE.Vector3();
                surf(p, n); p.add(_e);
                _q.setFromUnitVectors(UP, n); _m.compose(_f.copy(p).addScaledVector(n, foot ? -0.02 : 0.012), _q, foot ? _e.set(0.11, 0.03, 0.08) : _e.set(0.075, 0.035, 0.055)); nubs.setMatrixAt(i * 2 + foot, _m); nubs.setColorAt(i * 2 + foot, col.set(foot ? '#6f6c66' : '#d9d6cc'));
                if (!foot) { holdP.push(p); holdN.push(n); holdT.push(tangentAt(holdU[i], new THREE.Vector3())); } } }
        ctx.add(nubs); }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.018, 8, 30), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.95, depthTest: false, depthWrite: false, fog: false, toneMapped: false }));
    ring.name = 'troll-hold-ring'; ring.visible = false; ring.renderOrder = 20; ring.frustumCulled = false; ring.userData.noFloor = true; ctx.add(ring);

    // ------------------------------------------------------------------------------------- camera, hands, panel
    const hands = new FirstPersonHands(handsMaterial(), { name: 'troll-visit-hands' }), inv = new THREE.Matrix4();
    hands.mesh.userData.noFloor = true;
    const view = { pos: V(), quat: new THREE.Quaternion() }, from = { pos: V(), quat: new THREE.Quaternion() }, to = { pos: V(), quat: new THREE.Quaternion() };
    const lookQuat = (eye, target, up, out) => out.setFromRotationMatrix(_m.lookAt(eye, target, up));
    const walkerQuat = (heading, pitch, out) => out.setFromEuler(_eu.set(pitch, heading, 0, 'YXZ'));
    const headingTo = (x, z, tx, tz) => Math.atan2(-(tx - x), -(tz - z));
    const putView = (s) => { s.ctl.rig.position.copy(view.pos); s.ctl.rig.quaternion.copy(view.quat); s.ctl.x = view.pos.x; s.ctl.z = view.pos.z; _m.compose(view.pos, view.quat, ONE); inv.copy(_m).invert(); };
    const headCenter = W(TROLL.hairCenter, V());
    const glide = (k, aroundHead) => {
        const e = smooth(k);
        if (aroundHead) overBrow(view.pos, from.pos, to.pos, headCenter, e);
        else view.pos.lerpVectors(from.pos, to.pos, e);
        view.quat.slerpQuaternions(from.quat, to.quat, e);
    };
    const grabFrom = () => { from.pos.copy(view.pos); from.quat.copy(view.quat); };
    /** a hand in the scene: knuckles at p on a hold of radius `tube`, the back of the hand along n, the wrist toward `back` */
    const placeHand = (side, p, n, back, curl, tube = 0.03) => { const q = hands.pose[side], sx = side ? 1 : -1;
        q.y.copy(n).transformDirection(inv); q.z.copy(back).transformDirection(inv); q.z.addScaledVector(q.y, -q.z.dot(q.y)).normalize(); q.x.crossVectors(q.y, q.z);
        q.o.copy(p).applyMatrix4(inv).addScaledVector(q.y, tube + 0.001); q.curl = curl; q.tube = tube; q.thumb = -1;
        void sx; solveArm(side); };
    // The visitor's arms (camera space, as the hands mesh is the camera's child): each shoulder sits just under and
    // beside the eye and behind the picture plane, the upper arm and forearm have a fixed length, and the elbow is
    // solved from the two. A hand asked for beyond the arm's length is brought back to it (the body moves to a hold,
    // an arm never stretches); armStat keeps how far, for the check.
    const ARM = { upper: 0.33, fore: 0.25, cuffY: 0.016, cuffZ: 0.112, x: 0.19, y: -0.27, z: 0.07 }, ARM_MAX = ARM.upper + ARM.fore - 0.012, ARM_MIN = 0.14;
    const armStat = [{ reach: 0, over: 0, shown: false }, { reach: 0, over: 0, shown: false }];
    function solveArm(side) { const q = hands.pose[side], sx = side ? 1 : -1, st = armStat[side];
        q.shoulder.set(sx * ARM.x, ARM.y, ARM.z);
        _g.copy(q.o).addScaledVector(q.y, ARM.cuffY).addScaledVector(q.z, ARM.cuffZ); _h.subVectors(q.shoulder, _g); let d = _h.length() || 1e-3; // the cuff → the shoulder
        st.over = Math.max(0, d - ARM_MAX); st.shown = true;
        if (d > ARM_MAX || d < ARM_MIN) { const to = d > ARM_MAX ? ARM_MAX : ARM_MIN, k = (d - to) / d; q.o.addScaledVector(_h, k); _g.addScaledVector(_h, k); _h.multiplyScalar(to / d); d = to; }
        _h.multiplyScalar(1 / d);
        const a = (ARM.fore * ARM.fore - ARM.upper * ARM.upper + d * d) / (2 * d), h = Math.sqrt(Math.max(0, ARM.fore * ARM.fore - a * a));
        _k.set(sx * 0.75, -0.6, 0.25); _k.addScaledVector(_h, -_k.dot(_h)).normalize();                                   // elbows out and down
        q.elbow.copy(_g).addScaledVector(_h, a).addScaledVector(_k, h);
        st.reach = q.o.distanceTo(q.shoulder); }
    /** a shoulder in the scene (for a hand that has to know where its arm comes from) */
    const shoulderW = (side, out) => out.set(side ? ARM.x : -ARM.x, ARM.y, ARM.z).applyQuaternion(view.quat).add(view.pos);
    /** a point of the scene onto his surface at rest, with its normal */
    const surfW = (p, n) => { p.x -= at.x; p.y -= at.y; p.z -= at.z; surf(p, n); p.x += at.x; p.y += at.y; p.z += at.z; return p; };
    const restHand = (side) => { const q = hands.pose[side], sx = side ? 1 : -1; q.o.set(sx * 0.35, -0.7, 0.5); q.x.set(1, 0, 0); q.y.set(0, 1, 0); q.z.set(0, 0, 1); q.curl = 0.5; q.tube = 0.03; q.thumb = -1; q.elbow.set(sx * 0.35, -0.7, 0.9); q.shoulder.set(sx * 0.3, -0.5, 1.2); armStat[side].shown = false; armStat[side].over = 0; armStat[side].reach = 0; };
    const showHands = (s, on) => { if (on && hands.mesh.parent !== s.camera) s.camera.add(hands.mesh); else if (!on) hands.mesh.removeFromParent(); };
    let fov0 = null;
    const frameFov = (s, close = false) => { const cam = s.camera; if (fov0 == null) fov0 = cam.fov; const a = cam.aspect, f = a < 0.8 ? 92 : a < 1.25 ? 82 : close ? Math.max(fov0, 76) : fov0; /* (close: face to the concrete, both hands in the picture) */ if (cam.fov !== f) { cam.fov = f; cam.updateProjectionMatrix(); } };
    const restoreFov = (s) => { if (fov0 != null) { s.camera.fov = fov0; s.camera.updateProjectionMatrix(); fov0 = null; } };
    /** hand the camera back to the walker, standing at (x, z) and looking along `heading`: where the last ride ended */
    const handBack = (s, x, z, heading, yHint) => { const c = s.ctl; c.x = x; c.z = z; c.heading = heading; c.pitch = 0; c.vx = c.vz = 0; if ('vy' in c) c.vy = 0; if ('jumpY' in c) c.jumpY = 0;
        c.y = g.groundAt(x, z, yHint); c.rig.rotation.set(0, heading, 0, 'YXZ'); c.active = true; c.place?.(); showHands(s, false); restoreFov(s); };
    const walkerEye = (x, z, yHint, out) => out.set(x, g.groundAt(x, z, yHint) + EYE_H, z);

    // the HUD: two hand pads, one main button, the row of beats, a pop line
    let hud = null;
    const ui = { pads: null, main: null, side: null, beats: null, pop: null, popT: 0, help: '', status: '', mainText: '', sideText: '', lit: -2, beatKey: -1 };
    const openHud = (s, r) => {
        if (!document.getElementById('sp-troll-css')) { const st = document.createElement('style'); st.id = 'sp-troll-css'; st.textContent = CSS; document.head.append(st); }
        r.ui.classList.add('sp-troll');
        hud = document.createElement('div'); hud.className = 'troll-hud';
        hud.innerHTML = '<button type="button" data-pad="0" hidden>Left hand<kbd>A</kbd></button><button type="button" data-pad="1" hidden>Right hand<kbd>D</kbd></button><button type="button" data-main hidden></button><button type="button" data-side hidden></button><div class="troll-beats" hidden aria-hidden="true"><b></b><div></div></div><div class="troll-pop" style="opacity:0" aria-hidden="true"></div>';
        ui.pads = [...hud.querySelectorAll('[data-pad]')]; ui.main = hud.querySelector('[data-main]'); ui.side = hud.querySelector('[data-side]'); ui.beats = hud.querySelector('.troll-beats'); ui.pop = hud.querySelector('.troll-pop');
        ui.help = ui.status = ui.mainText = ui.sideText = ''; ui.beatKey = -1; ui.lit = -2; ui.popT = 0;
        for (const b of hud.querySelectorAll('button')) {
            b.addEventListener('touchstart', (e) => e.stopPropagation(), { passive: true }); b.addEventListener('contextmenu', (e) => e.preventDefault());
            const down = (e) => { e.preventDefault(); e.stopPropagation(); try { b.setPointerCapture(e.pointerId); } catch { /* a synthetic pointer */ } b.classList.add('down'); press(b.dataset.pad != null ? 'pad' + b.dataset.pad : b.dataset.main != null ? 'main' : 'side', true); };
            const up = (e) => { e.preventDefault(); b.classList.remove('down'); press(b.dataset.pad != null ? 'pad' + b.dataset.pad : b.dataset.main != null ? 'main' : 'side', false); };
            b.addEventListener('pointerdown', down); b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
        }
        s.ui.el.append(hud);
    };
    const closeHud = () => { hud?.remove(); hud = null; };
    const setHelp = (r, t) => { if (t !== ui.help) { ui.help = t; r.ui.querySelector('[data-help]').textContent = t; } };
    const setStatus = (r, t) => { if (t !== ui.status) { ui.status = t; r.status.textContent = t; } };
    const setButton = (r, t, busy = false) => { if (r.button.textContent !== t) r.button.textContent = t; r.busy = busy; };
    const showPads = (on, lit = -1) => { if (!hud) return; for (const b of ui.pads) b.hidden = !on; if (lit !== ui.lit) { ui.lit = lit; ui.pads.forEach((b, i) => b.classList.toggle('lit', i === lit)); } };
    const showMain = (text, key = 'Space', lit = false) => { if (!hud) return; const t = text || ''; if (t !== ui.mainText) { ui.mainText = t; ui.main.hidden = !t; ui.main.textContent = t; if (t && key) { const k = document.createElement('kbd'); k.textContent = key; ui.main.append(k); } } ui.main.classList.toggle('lit', lit); };
    const showSide = (text, key = 'B') => { if (!hud) return; const t = text || ''; if (t !== ui.sideText) { ui.sideText = t; ui.side.hidden = !t; ui.side.textContent = t; if (t && key) { const k = document.createElement('kbd'); k.textContent = key; ui.side.append(k); } } };
    const pop = (text, sub = '', dur = 1.3) => { if (!hud) return; ui.pop.textContent = text; if (sub) { const sm = document.createElement('small'); sm.textContent = sub; ui.pop.append(sm); } ui.pop.style.transition = 'none'; ui.pop.style.opacity = '1'; ui.popT = dur; };
    const tickPop = (dt) => { if (hud && ui.popT > 0) { ui.popT -= dt; if (ui.popT <= 0) { ui.pop.style.transition = ''; ui.pop.style.opacity = '0'; } } };
    const mouth = { get x() { return at.x + TROLL.mouth[0]; }, get y() { return at.y + TROLL.mouth[1] + 0.9; }, get z() { return at.z + TROLL.mouth[2]; } }, WHO = {};
    const say = (s, line) => { const layer = s.ui?.bubbles; if (!layer?.say) return; if (WHO.el) { const old = layer.list.find((b) => b.el === WHO.el); if (old) old.until = 0; } WHO.el = layer.say(mouth, line, '', 'friendly'); WHO.el.dataset.prio = '1'; };
    /** a sound of the visit (spots/sound.js); `o.at` (a scene point) places it left or right of where the visitor looks */
    const play = (s, kind, v = 1, o = null) => { const snd = s.sound; if (!snd?.play) return; let opt = o;
        if (o?.at && s.camera) { _s.copy(o.at).applyMatrix4(s.camera.matrixWorldInverse); opt = { ...o, at: undefined, pan: clampN(_s.x / (Math.hypot(_s.x, _s.z) + 0.6), -1, 1) * 0.8 }; }
        snd.play(kind, v, opt); };

    // ------------------------------------------------------------------------------------- what he does anyway
    const aim = { yaw: 0, pitch: 0, seen: false }, palmCurl = createPalmCurl(), eyeW = V(), camW = V();
    const palmX = at.x + TROLL.palm[0], palmZ = at.z + TROLL.palm[2], palmY = at.y + TROLL.palm[1];
    const OFF = -1e6, fingerWall = ctx.box(at.x - 3.45, at.z + 4.1, 1.3, 0.5, 0, { y0: OFF, y1: OFF, prop: true, trollFingers: true });
    const hold = { curl: 0, eye: null, eyeT: 0 }; // what an activity asks of him over his own habits
    let run = null, birthday = false, pumpkins = null, hats = null, condT = 0, lastP = null;
    const season = (s) => { const c = s._conditions?.() || {}, on = trollBirthday(c);
        if (on !== birthday) { birthday = on; rig.hat.visible = on; if (hats) hats.visible = on; }
        if (pumpkins) pumpkins.visible = (c.month === 9 && c.day >= 24) || (c.month === 10 && c.day <= 2); };
    { // pumpkins round the plaza in the week of his birthday (he was unveiled on Halloween 1990)
        const b = new GeoBatch();
        for (const [dx, dz, sc] of [[-1.4, 4.4, 0.32], [1.2, 4.8, 0.26], [-5.6, 6.2, 0.36], [3.9, 5.6, 0.3], [0.1, 6.3, 0.22]]) { const x = at.x + dx, z = at.z + dz, y = g.heightAt(x, z); b.sphere(x, y + sc * 0.8, z, sc, sc * 0.8, sc, '#e2711d', 'plant', 14, 10); b.cyl(x, y + sc * 1.5, z, 0.03, 0.12, '#4a5a2a', 'plant', 5); }
        pumpkins = b.build('pumpkins'); pumpkins.visible = false; pumpkins.traverse((o) => { o.userData.noFloor = true; }); ctx.add(pumpkins);
    }
    const dressCrowd = (s) => { // pointed hats on the visitors, 31 October only: one instanced mesh that follows their heads
        const peds = s.spot.crowd?.peds; if (!peds?.length || hats) return;
        const cone = new THREE.ConeGeometry(0.11, 0.34, 10), brim = new THREE.CylinderGeometry(0.2, 0.2, 0.012, 14); cone.translate(0, 0.17, 0);
        const P = [...cone.attributes.position.array, ...brim.attributes.position.array], N = [...cone.attributes.normal.array, ...brim.attributes.normal.array], I = [...cone.index.array, ...Array.from(brim.index.array, (i) => i + cone.attributes.position.count)];
        const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); geo.setIndex(I); cone.dispose(); brim.dispose();
        hats = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.85 }), peds.length); hats.name = 'troll-o-ween-hats'; hats.frustumCulled = false; hats.castShadow = false; hats.userData.noFloor = true; hats.visible = birthday;
        const col = new THREE.Color(), C = ['#1d1b22', '#e2711d', '#5b3a8a', '#1d1b22', '#2f6b3a'];
        peds.forEach((p, i) => hats.setColorAt(i, col.set(C[(p.id ?? i) % C.length]))); ctx.add(hats);
    };
    const moveHats = (s) => { const peds = s.spot.crowd.peds;
        for (let i = 0; i < peds.length; i++) { const p = peds[i], sc = p.look?.scale || 1, show = !p.hidden;
            _m.compose(_a.set(p.x, p.y + (p.act === 'sit' ? (p.groundSit ? 0.92 : 1.3) : 1.76) * sc, p.z), _q.setFromAxisAngle(UP, p.yaw || 0), show ? _b.set(sc, sc, sc) : _b.set(0, 0, 0)); hats.setMatrixAt(i, _m); }
        hats.instanceMatrix.needsUpdate = true; };
    ctx.onUpdate((dt, s) => {
        dt = Math.min(0.1, dt);
        if ((condT -= dt) <= 0) { condT = 2; dressCrowd(s); season(s); }
        if (birthday && hats) moveHats(s);
        rig.night = s.nightK || 0;
        // the eye: on whoever is near (the camera is the visitor's eye), unless an activity makes him look away
        s.camera.getWorldPosition(camW); W(TROLL.eye, eyeW);
        if (hold.eyeT > 0) { hold.eyeT -= dt; rig.to.eyeYaw = hold.eye[0]; rig.to.eyePitch = hold.eye[1]; }
        else { eyeAim(camW.x - eyeW.x, camW.y - eyeW.y, camW.z - eyeW.z, aim); rig.to.eyeYaw = aim.seen ? aim.yaw - 0.2 : 0; rig.to.eyePitch = aim.pitch; }
        // his open hand: fingers close a little for someone who stands still at it (the palm itself is 0.9 m up and is
        // reached only on a ride of the two activities, which ask for the curl themselves through hold.curl)
        const p = s.ctl, walking = p.active !== false, inPalm = walking && Math.hypot(p.x - palmX, p.z - palmZ) < 2.8 && Math.abs((p.y ?? 0) - at.y) < 0.8;
        const moved = lastP ? Math.hypot(p.x - lastP.x, p.z - lastP.z) / Math.max(dt, 1e-3) : 0; (lastP ||= { x: 0, z: 0 }).x = p.x; lastP.z = p.z;
        rig.to.curl = Math.max(hold.curl, walking ? palmCurl.tick(dt, inPalm, moved) : 0);
        const up = rig.value('curl') > 0.25 && Math.hypot(p.x - (at.x - 3.45), p.z - (at.z + 4.1)) > 1.3; fingerWall.y0 = up ? at.y - 1 : OFF; fingerWall.y1 = up ? at.y + 2.4 : OFF;
        if (ride) stepRide(dt, s);
        rig.update(dt);
    });

    // =================================================================================================== rides
    // One ride at a time (the climb or the car). It is stepped here, not by the panel, so that leaving mid-way can
    // still bring the visitor down at a walk's pace after the panel has gone.
    let ride = null;
    const press = (what, on) => { if (ride && run) ride.press?.(what, on); };
    const endRide = (s) => { // everything of his back to rest, the camera with the walker
        ride = null; ring.visible = false; closeHud(); hold.curl = 0; hold.eyeT = 0;
        Object.assign(rig.to, { lid: 0, shrug: 0, lift: 0, grip: 0, offer: 0, door: 0 }); rig.tap = 0; rig.tremor = 0; rig.sparkle = 0;
        showHands(s, false); restoreFov(s);
    };
    /** leave now, without a ride down (the view is covered or the visit is closing) */
    const snapOut = (s) => { if (!ride) return; const R = ride, e = R.exit; endRide(s); handBack(s, e.x, e.z, e.heading, e.y); R.clean?.(); };
    function stepRide(dt, s) {
        const R = ride; R.t += dt; tickPop(dt);
        if (R.walking) { R.step(dt, s); return; } // (on foot between the car and his hand: the walker has the camera)
        frameFov(s, R.kind === 'climb'); R.step(dt, s);
        if (ride === R) putView(s);
        if (ride === R) { R.hands?.(dt, s); hands.write(); }
    }
    /** start a glide of the camera from where it is to `to` (already filled in): R.glide = { t, dur, then } */
    const startGlide = (R, dur, then) => { grabFrom(); R.glide = { t: 0, dur, then }; };
    const stepGlide = (R, dt) => {
        const G = R.glide; if (!G) return false;
        const aroundHead = R.kind === 'climb' && (R.phase === 'to-pry' || R.phase === 'slide' || (R.phase === 'down' && R.downFrom > 9));
        G.t += dt; glide(G.t / G.dur, aroundHead);
        if (G.t >= G.dur) { R.glide = null; G.then?.(); }
        return true;
    };
    const intoView = (s) => { s.camera.getWorldPosition(view.pos); s.camera.getWorldQuaternion(view.quat); };

    // ---------------------------------------------------------------------------------------- 1 · Up the Troll
    const START = { x: at.x + RP[0][0], z: at.z + RP[0][2] };
    const PRY_EYE = [TROLL.eye[0] + 0.05, TROLL.eye[1] + 0.17, TROLL.eye[2] + 0.5], PALM_HOLD = 2; // (a second and third climb start from his palm, two holds up)
    // The scrambler is ON him, face to the concrete: the eye 0.6 m off it, the shoulders just under the eye, the hold
    // just taken a hand's width up the route from the eye (the gripping hand is in the picture, at arm's length), the
    // lit hold one move further. A move is a lunge: the body goes up with the reaching hand, so the hand arrives on
    // its hold as the hold comes within the arm's length.
    const SPIN_LINGER = 9; // s at the spinning eye without a spin, after the award, before the climb down starts on its own
    const EYE_OFF = 0.52, GRIP_AHEAD = 0.2, EYE_LEAD = 0;
    /** the eye (metres along the route) of a climber with `a` holds behind */
    const sigAt = (a) => holdArc[0] + (clampN(a, 0, HOLDS) - 1) * HOLD_GAP - GRIP_AHEAD;
    /** the eye of a climber at `sig` along the route, and the surface normal under it (averaged: he is lumpy) */
    const climbEye = (sig, pos, n) => { const a = sig + EYE_LEAD; routeAt(uOfArc(a - 0.25), _e, n); routeAt(uOfArc(a + 0.25), _e, _f); n.add(_f); routeAt(uOfArc(a), pos, _f); n.add(_f).normalize(); return pos.addScaledVector(n, EYE_OFF); };
    /** what the climber looks at: the concrete between the hold in hand and the lit one, turned toward the lit one */
    const climbLook = (sig, lit, out) => { routeAt(uOfArc(sig + 0.55), out); if (lit >= 0 && lit < HOLDS) out.lerp(holdP[lit], 0.35); return out; };
    const climbUp = (n, out) => out.copy(n).multiplyScalar(0.5).add(UP).normalize();
    /** the climbing view with `a` holds behind (for a glide's end) */
    const climbPose = (a, pos, quat) => { const sig = sigAt(a); climbEye(sig, pos, _b); climbLook(sig, Math.floor(a), _c); lookQuat(pos, _c, climbUp(_b, _d), quat); return pos; };
    /** the view of someone sliding or shuffling down on the seat of the trousers, `u` up the route */
    const stance = (u, pos, quat) => {
        routeAt(u - 0.4, _a, _b); pos.copy(_a).addScaledVector(_b, 0.62).addScaledVector(UP, 0.05);
        routeAt(u - 2.4, _c, _d); _c.addScaledVector(_d, 0.4);
        lookQuat(pos, _c, climbUp(_b, _d), quat); return pos; };
    /** how far the lifted shoulder carries what rides on it, at `u` holds: added to a point of the route */
    const shrugLift = (u, p) => { const w = smooth((u - 4.2) / 1.6) * (1 - smooth((u - 8.2) / 1.6)) * rig.value('shrug'); if (w < 1e-3) return p;
        W(TROLL.elbowL, _e); _f.copy(p).sub(_e).applyAxisAngle(rig.parts.shoulder.userData.axis, REACH.shrug * w).add(_e); return p.copy(_f); };
    function startClimb(s) {
        if (ride) return false;
        const climb = createClimb(), pry = createPry(), spin = createSpin();
        const R = { kind: 'climb', t: 0, phase: 'approach', glide: null, climb, pry, spin, camU: 0, shake: 0, recoil: 0, awarded: false, idle: 0, tries: 0, detached: false,
            exit: { x: START.x, z: START.z, heading: headingTo(START.x, START.z, at.x + RP[2][0], at.z + RP[2][2]), y: at.y + 0.3 },
            hand: [{ p: V(), n: V(), b: V(), hold: -1, curl: 0.4, from: V() }, { p: V(), n: V(), b: V(), hold: -1, curl: 0.4, from: V() }], reaching: -1, pull: 0, flick: 0, sig: sigAt(0), lookP: V(), lookSet: false };
        let panel = null;
        const ok = flow.begin(s, { title: TROLL_TEXT.climbTitle, action: 'Climbing…', cameraRide: true, help: '',
            started(_s, r) { panel = r; run = r; r.busy = true; openHud(s, r); },
            actioned() { if (R.phase === 'spin' && R.awarded) { R.press('side', true); return; } R.press('main', true); R.press('main', false); },
            key(e) { return R.key(e); },
            update() { if (ride === R) R.words(panel); },
            complete() { run = null; },
            cancel(_s, reason) { run = null; if (ride !== R) return; closeHud();
                if (reason === 'leave' || reason === 'escape') { s.ctl.active = false; R.detached = true; if (R.phase !== 'down' && R.phase !== 'off') R.descend(3.4); } else snapOut(s); },
        });
        if (!ok) return false;
        ride = R; R.s = s; s.ctl.active = false; intoView(s); showHands(s, true); restHand(0); restHand(1);
        for (const h of R.hand) { h.hold = -1; }
        climbPose(0, to.pos, to.quat); startGlide(R, 1.4, () => { R.phase = 'climb'; R.sig = sigAt(0); R.lookSet = false; });
        /** a palm flat on the concrete beside the chest: the hand that has no hold within reach pushes there */
        const handPress = (side) => { const h = R.hand[side], sx = side ? 1 : -1, u = uOfArc(R.sig + 0.22); routeAt(u, _a, h.n); tangentAt(u, _c); _d.crossVectors(_c, h.n).normalize(); _a.addScaledVector(_d, sx * 0.25); return surfW(_a, h.n); };
        const lastHold = (side, below) => { for (let i = below - 1; i >= 0; i--) if (CLIMB_SIDES[i] === side) return i; return -1; };
        R.descend = (dur) => { R.phase = 'down'; R.downFrom = R.camU; R.downT = 0; R.downDur = dur * (0.35 + 0.65 * Math.max(0, R.camU + 1) / HOLDS); stance(R.camU, to.pos, to.quat); startGlide(R, 0.7, null);
            Object.assign(rig.to, { lid: 0, shrug: 0 }); hold.curl = 0; ring.visible = false; };
        R.press = (what, on) => {
            if (R.phase === 'climb' && on && (what === 'pad0' || what === 'pad1')) reach(what === 'pad1' ? 1 : 0);
            else if (R.phase === 'pry' && what === 'main') { if (on) { pry.press(); if (R.t - (R.strainT ?? -9) > 0.45) { R.strainT = R.t; play(s, 'metal-creak', 0.7, { dur: 0.35, pitch: 2.1 }); } /* (the hubcap's bolt strains: at most twice a second, however fast the mashing) */ } pry.hold(on); }
            else if (R.phase === 'spin' && what === 'main' && on) { spin.flick(1); R.flick = 1; R.idle = 0; play(s, 'hubcap-spin', 0.7); }
            else if (R.phase === 'palm' && what === 'main' && on) { climb.reset(PALM_HOLD); R.sig = sigAt(PALM_HOLD); R.lookSet = false; for (const h of R.hand) h.hold = -1; climbPose(PALM_HOLD, to.pos, to.quat); startGlide(R, 1.5, () => { R.phase = 'climb'; }); R.phase = 'approach'; }
            else if (R.phase === 'spin' && what === 'side' && on && R.awarded) { R.done = true; R.descend(3.4); }
        };
        R.key = (e) => {
            const left = e.code === 'KeyA' || e.code === 'ArrowLeft', right = e.code === 'KeyD' || e.code === 'ArrowRight', down = R.phase === 'spin' && R.awarded && e.code === 'KeyE' /* (the award is in: E climbs down, Space still spins) */, main = !down && (e.code === 'Space' || e.code === 'KeyE'), side = e.code === 'KeyB' || down;
            if (!left && !right && !main && !side) return false;
            if (e.repeat) return true;
            if (left || right) { if (e.type === 'keydown') R.press(right ? 'pad1' : 'pad0', true); }
            else if (side) { if (e.type === 'keydown') R.press('side', true); }
            else R.press('main', e.type === 'keydown');
            return true;
        };
        const reach = (side) => { const res = climb.reach(side);
            if (res === 'reach') { R.reaching = side; R.hand[side].from.copy(R.hand[side].p); play(s, 'whoosh', 0.25); }
            else if (res === 'slip') slipped('wrong'); };
        const slipped = (why) => { R.shake = 1; R.reaching = -1; const i = climb.state.index; R.hand[0].hold = lastHold(0, i); R.hand[1].hold = lastHold(1, i);
            pop('SLIP!', why === 'wrong' ? 'That hold was for the other hand' : 'Your grip gave out: reach sooner', 1.4); play(s, 'grit-slip', 0.8);
            routeAt(R.camU, _a); rig.dust(_a.x, _a.y + 0.05, _a.z, 14, 0.5, 0.5, 0.018, 0.6); };
        R.step = (dt) => {
            R.shake *= Math.exp(-dt * 6); R.recoil *= Math.exp(-dt * 3.5); R.flick *= Math.exp(-dt * 7);
            if (R.phase === 'approach') { stepGlide(R, dt); }
            else if (R.phase === 'climb') {
                const evs = climb.tick(dt); for (let n = 0; n < evs.length; n++) { const e = evs[n];
                    if (e === 'grip') { const side = R.reaching, i = climb.state.index; R.hand[side].hold = i; R.reaching = -1; play(s, 'hand-pat', 0.6, { at: holdP[i] }); rig.dust(holdP[i].x, holdP[i].y, holdP[i].z, 5, 0.25, 0.3, 0.025, 0.7); }
                    else if (e === 'slip') slipped('tired');
                    else if (e === 'top') { R.phase = 'to-pry'; W(PRY_EYE, to.pos); W(TROLL.eye, _a); lookQuat(to.pos, _a, UP, to.quat); startGlide(R, 1.3, () => { R.phase = 'pry'; }); ring.visible = false; play(s, 'chime', 0.2); }
                }
                const i = climb.state.index, lit = climb.state.phase === 'hang' || climb.state.phase === 'reach';
                // the body goes up (or slides back) with the holds; the look follows the lit one without a jump
                { const st = climb.state, move = CLIMB.reach + CLIMB.pull, k = st.phase === 'reach' ? st.t / move : st.phase === 'pull' ? (CLIMB.reach + st.t) / move : -1; // (a move: up with the reaching hand, fastest at first)
                    const a = k < 0 ? climb.at : st.index + 1 - (1 - clampN(k, 0, 1)) ** 2; R.sig += (sigAt(a) - R.sig) * Math.min(1, dt * 16); R.camU = uOfArc(R.sig); }
                climbEye(R.sig, view.pos, _b); climbLook(R.sig, Math.min(i, HOLDS - 1), _c); if (R.lookSet) R.lookP.lerp(_c, Math.min(1, dt * 7)); else { R.lookP.copy(_c); R.lookSet = true; }
                lookQuat(view.pos, R.lookP, climbUp(_b, _d), view.quat);
                ring.visible = lit && i < HOLDS; if (ring.visible) { ring.position.copy(holdP[i]).addScaledVector(holdN[i], 0.03); ring.quaternion.setFromUnitVectors(_a.set(0, 0, 1), holdN[i]); ring.scale.setScalar(1 + 0.16 * Math.sin(R.t * 7)); ring.material.color.set(SIDE_COLOUR[CLIMB_SIDES[i]]); }
            }
            else if (R.phase === 'to-pry') stepGlide(R, dt);
            else if (R.phase === 'pry') {
                W(PRY_EYE, view.pos); W(TROLL.eye, _a); lookQuat(view.pos, _a, UP, view.quat);
                const reaction = pry.tick(dt); R.pull += (pry.state.effort - R.pull) * Math.min(1, dt * 12);
                if (reaction) react(reaction);
            }
            else if (R.phase === 'react') {
                R.rt += dt; W(PRY_EYE, view.pos); W(TROLL.eye, _a); lookQuat(view.pos, _a, UP, view.quat);
                if (R.reaction === 'grumble') { // the lid closes, he shrugs: off you go
                    if (R.rt > 1.0 && rig.to.shrug === 0) { rig.to.shrug = 1; play(s, 'troll-rumble', 0.7); R.shake = 0.8; W(TROLL.shoulderL, _a); rig.dust(_a.x, _a.y + 1.1, _a.z, 26, 1.1, 0.4, 0.06, 0.5, 1.6); }
                    if (R.rt > 1.7) { R.phase = 'slide'; R.slideT = 0; R.camU = HOLDS - 1.5; stance(R.camU, to.pos, to.quat); startGlide(R, 0.8, null); }
                } else if (R.reaction === 'dust') { // a snort of dust in the face; he does not let go of his eye
                    if (R.rt > 2.0) rig.to.lid = 0;
                    if (R.rt > 2.8) { R.phase = 'pry'; }
                } else if (R.rt > 2.2) { R.phase = 'spin'; pop('IT TURNS!', isTouch() ? 'Tap Spin' : 'Space spins it', 1.6); }
            }
            else if (R.phase === 'slide') { // down his arm on the seat of the trousers, into the open hand
                if (stepGlide(R, dt)) return;
                R.slideT += dt; const k = clampN(R.slideT / 3.0, 0, 1), e = k * k * (3 - 2 * k), u0 = HOLDS - 1.5, u1 = 1.6; R.camU = u0 + (u1 - u0) * e;
                stance(R.camU, view.pos, view.quat); shrugLift(R.camU - 0.4, view.pos); view.quat.multiply(_q.setFromEuler(_eu.set(0, 0, Math.sin(k * Math.PI) * 0.07 * Math.sin(R.slideT * 5))));
                if (Math.floor(R.slideT * 9) !== Math.floor((R.slideT - dt) * 9)) { routeAt(R.camU - 0.6, _a); rig.dust(_a.x, _a.y + 0.1, _a.z, 3, 0.4, 0.3, 0.04, 0.4); }
                if (k > 0.55) rig.to.shrug = 0;
                if (k >= 1) { R.phase = 'stand'; walkerEye(palmX, palmZ, palmY, to.pos); lookQuat(to.pos, W(TROLL.eye, _a), UP, to.quat); startGlide(R, 1.0, () => { R.phase = 'palm'; rig.to.lid = 0; }); play(s, 'land', 0.8); rig.dust(palmX, palmY + 0.05, palmZ, 14, 0.7, 0.3, 0.05, 0.5); }
            }
            else if (R.phase === 'stand') stepGlide(R, dt);
            else if (R.phase === 'spin') {
                W(PRY_EYE, view.pos); W(TROLL.eye, _a); lookQuat(view.pos, _a, UP, view.quat);
                const done = spin.tick(dt); rig.spin = -spin.state.angle; rig.sparkle = Math.min(1, Math.abs(spin.state.omega) / 9);
                if (done && !R.awarded) { R.awarded = true; R.idle = 0; seaActivity(s, 'up-the-troll', 'fremont-troll', ...TROLL_TEXT.eyeToast); play(s, 'chime', 0.5); pop('You got the eye!', isTouch() ? 'Tap Climb down when you have had enough' : 'E or B climbs down when you have had enough', 2.6); }
                /* (nobody is left hanging at the eye: a while after the last spin the climb down starts by itself) */
                else if (R.awarded && (R.idle += dt) > SPIN_LINGER) { R.done = true; R.descend(3.4); }
            }
            else if (R.phase === 'down') { // back the way you came, sitting, at an unhurried pace
                if (stepGlide(R, dt)) return;
                R.downT += dt; const k = clampN(R.downT / R.downDur, 0, 1); R.camU = R.downFrom + (-0.6 - R.downFrom) * smooth(k);
                stance(R.camU, view.pos, view.quat);
                if (k >= 1) { R.phase = 'off'; const e = R.exit; walkerEye(e.x, e.z, e.y, to.pos); walkerQuat(e.heading, 0, to.quat); startGlide(R, 0.9, () => { const done = R.done, det = R.detached; endRide(s); handBack(s, e.x, e.z, e.heading, e.y); if (done && !det) flow.complete(); }); }
            }
            else if (R.phase === 'off') stepGlide(R, dt);
            if (R.shake > 0.01 || R.recoil > 0.01) { view.pos.x += Math.sin(R.t * 47) * 0.012 * R.shake; view.pos.y += Math.sin(R.t * 39) * 0.016 * R.shake; view.quat.multiply(_q.setFromEuler(_eu.set(-0.06 * R.recoil, 0, Math.sin(R.t * 31) * 0.012 * R.shake))); _a.set(0, 0, 1).applyQuaternion(view.quat); view.pos.addScaledVector(_a, 0.22 * R.recoil); }
        };
        const react = (what) => { R.phase = 'react'; R.reaction = what; R.rt = 0; R.tries++;
            if (what === 'grumble') { rig.to.lid = 1; say(s, TROLL_SAYS.grumble); play(s, 'stone-lid', 0.8); play(s, 'troll-rumble', 1); pop('He shuts his eye…', '', 1.6); R.shake = 0.5; }
            else if (what === 'dust') { rig.to.lid = 1; say(s, TROLL_SAYS.dust); play(s, 'stone-lid', 0.8); play(s, 'dust-puff', 0.9); play(s, 'troll-rumble', 0.5); pop('Dust, right in your face', '', 1.6); R.recoil = 1; R.shake = 1;
                W(TROLL.nostril, _a); for (const dx of [-0.2, 0.25]) rig.dust(_a.x + dx, _a.y, _a.z + 0.1, 40, 1.6, 2.6, 0.03, 0.25); W(TROLL.eye, _a); rig.dust(_a.x, _a.y + 0.35, _a.z + 0.1, 18, 0.9, 0.5, 0.025, 0.4); }
            else { rig.to.lid = 0; say(s, TROLL_SAYS.give); play(s, 'troll-rumble', 0.45, { dur: 1.2 }); pop('He rolls his eye and lets go', '', 1.8); hold.eye = [-0.45, 0.3]; hold.eyeT = 1.5; }
        };
        // ---- the hands: on their holds, reaching, on his brow and the hubcap's rim
        R.hands = (dt) => {
            if (R.phase === 'pry' || R.phase === 'react' || R.phase === 'spin' || R.phase === 'to-pry') {
                const pull = R.phase === 'pry' ? R.pull : 0, a = R.phase === 'spin' ? 0.5 - R.flick * 1.1 : 0.35;
                // both hands hooked over the hubcap's rim, one each side (the eye's own frame: its face is +z)
                rig.parts.cap.updateWorldMatrix(true, false); const M = rig.parts.eyeBall.matrixWorld, away = R.phase === 'react' && R.reaction !== 'give' ? smooth(R.rt / 0.4) : 0;
                for (let side = 0; side < 2; side++) { const an = side ? a : Math.PI - 0.35 + (R.phase === 'spin' ? R.flick * 0.5 : 0);
                    _b.set(Math.cos(an), Math.sin(an), 0); _c.set(0.2 * _b.x, 0.2 * _b.y, 0.03 + pull * 0.05 + Math.sin(R.t * 38 + side) * 0.005 * pull); _c.applyMatrix4(M); _b.transformDirection(M);
                    if (away > 0) _c.lerp(_d.copy(view.pos).add(_a.set(side ? 0.26 : -0.26, -0.34, -0.5).applyQuaternion(view.quat)), away); // let go: the lid is coming down
                    placeHand(side, _c, _b, _d.subVectors(shoulderW(side, _s), _c).normalize(), R.phase === 'to-pry' ? 0.4 : 1 - away * 0.6, 0.025); }
                return;
            }
            const riding = R.phase === 'slide' || R.phase === 'down';
            for (let side = 0; side < 2; side++) { const h = R.hand[side], sx = side ? 1 : -1;
                if (R.phase === 'palm' || R.phase === 'off' || R.phase === 'stand' || (R.phase === 'approach' && R.glide && R.glide.t < R.glide.dur * 0.6)) { restHand(side); shoulderW(side, h.p); continue; }
                let curl = 1;
                if (riding) { // palms on the concrete beside the hips
                    _a.set(sx * 0.27, -0.5, -0.16).applyQuaternion(view.quat).add(view.pos); surfW(_a, h.n);
                    h.p.copy(_a); curl = 0.2; }
                else if (R.reaching === side) { const i = climb.state.index, e = smooth(climb.state.t / CLIMB.reach); _a.lerpVectors(h.from, holdP[i], e).addScaledVector(holdN[i], Math.sin(e * Math.PI) * 0.1); h.p.copy(_a); h.n.copy(holdN[i]); curl = 0.25 + 0.4 * e; }
                else if (h.hold >= 0 && holdArc[h.hold] > R.sig - 0.1) { h.p.lerp(holdP[h.hold], Math.min(1, dt * 18)); h.n.copy(holdN[h.hold]); }
                else { h.p.lerp(handPress(side), Math.min(1, dt * 12)); curl = 0.15; } // (its hold is below the chest now: a flat palm beside the other hand, pushing)
                h.b.subVectors(shoulderW(side, _s), h.p).normalize();                 // the wrist toward its own shoulder
                h.curl += (curl - h.curl) * Math.min(1, dt * 20); placeHand(side, h.p, h.n, h.b, h.curl, 0.032);
            }
        };
        // ---- the words
        R.words = (r) => { const touch = isTouch(), st = climb.state;
            if (R.phase === 'approach' || R.phase === 'climb') { const i = Math.min(st.index, HOLDS - 1), side = climb.side;
                setHelp(r, touch ? TROLL_TEXT.climbHelpTouch : TROLL_TEXT.climbHelp); showPads(true, R.phase === 'climb' && st.phase === 'hang' ? side : -1); showMain(''); showSide('');
                { const k = 1000 + i * 10 + side + 1; if (R.wk !== k) { R.wk = k; R.wtext = `Hold ${i + 1} of ${HOLDS} · ${HOLD_NAMES[i]} · ${side < 0 ? '' : SIDE_NAME[side] + ' hand'}`; } } // (text is built when it changes, not every frame)
                setStatus(r, R.phase === 'approach' ? 'Up onto his knuckles…' : st.phase === 'slip' ? 'Sliding back one hold…' : R.wtext);
                r.progress.value = R.phase === 'climb' && st.phase === 'hang' ? st.grip : 1; setButton(r, 'Climbing…', true); }
            else if (R.phase === 'to-pry' || R.phase === 'pry') { setHelp(r, touch ? TROLL_TEXT.pryHelpTouch : TROLL_TEXT.pryHelp); showPads(false); showMain(R.phase === 'pry' ? 'Pull' : '', 'Space', pry.state.held); showSide('');
                { const k = 5000 + pry.state.tries; if (R.wk !== k) { R.wk = k; R.wtext = `Hanging at his brow, both hands on the hubcap · pull ${Math.min(3, pry.state.tries + 1)} of 3`; } } setStatus(r, R.wtext); r.progress.value = pry.state.effort; setButton(r, 'Pull (E)', R.phase !== 'pry'); }
            else if (R.phase === 'react') { showMain(''); setStatus(r, R.reaction === 'grumble' ? 'He grumbles and shuts his eye… and shrugs.' : R.reaction === 'dust' ? 'He puffs dust at you. Hold on!' : 'He gives up.'); r.progress.value = 0; setButton(r, '…', true); }
            else if (R.phase === 'slide' || R.phase === 'stand') { setHelp(r, ''); showPads(false); showMain(''); setStatus(r, 'Down his arm you go…'); setButton(r, '…', true); }
            else if (R.phase === 'palm') { setHelp(r, TROLL_TEXT.palmHelp); showMain('Climb again', 'E', true); setStatus(r, 'In his open hand. He has one eye on you. Two more pulls.'); r.progress.value = 0; setButton(r, 'Climb again (E)'); }
            else if (R.phase === 'spin') { setHelp(r, touch ? TROLL_TEXT.spinHelpTouch : TROLL_TEXT.spinHelp); showMain('Spin', 'Space', true); showSide(R.awarded ? 'Climb down' : '', 'B');
                { const k = (R.awarded ? 7000000 : 6000000) + Math.floor(spin.turns * 10); if (R.wk !== k) { R.wk = k; R.wtext = R.awarded ? `The hubcap spins: ${spin.turns.toFixed(1)} turns. Climb down when you have had enough (you are taken down after a while).` : `Spin it twice round · ${spin.turns.toFixed(1)} turns`; } } setStatus(r, R.wtext); r.progress.value = Math.min(1, spin.turns / 2); setButton(r, R.awarded ? 'Climb down (E)' : 'Spin (E)'); }
            else { showPads(false); showMain(''); showSide(''); setStatus(r, 'Climbing back down…'); setButton(r, '…', true); }
        };
        return true;
    }

    // ------------------------------------------------------------------------------------ 2 · The Troll's Beetle
    const cabin = rig.cabin, seatW = V(), cabinQ = new THREE.Quaternion();
    const DOOR = (() => { cabin.updateWorldMatrix(true, false); const p = new THREE.Vector3(1.7, 0, -0.25).applyMatrix4(cabin.matrixWorld), f = new THREE.Vector3(1.7, 0, 3).applyMatrix4(cabin.matrixWorld); return { x: p.x, z: p.z, heading: headingTo(p.x, p.z, f.x, f.z), y: at.y + 0.2 }; })(); // beside the driver's door, facing the way the car does
    const palmRing = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.03, 8, 40), ring.material.clone()); palmRing.name = 'troll-palm-ring'; palmRing.visible = false; palmRing.renderOrder = 20; palmRing.userData.noFloor = true; palmRing.rotation.x = Math.PI / 2; palmRing.position.set(palmX, palmY + 0.12, palmZ); ctx.add(palmRing);
    let flashEl = null;
    const AIM = -0.2; // watching his finger from the seat: the turn of the head (rad)
    const RIM = [rig.inside.rimAt(-0.3), rig.inside.rimAt(3.55)]; // where the hands hold what is left of the wheel: nine and two o'clock
    function startBeetle(s) {
        if (ride) return false;
        const drum = createDrum();
        const R = { kind: 'beetle', t: 0, phase: 'in', glide: null, drum, yaw: 0, aim: 0, aimP: 0, pitch: -0.06, honk: 0, kick: 0, pt: 0, glove: false, capsuleSeen: false, tapUp: 0, detached: false, answered: 0, verdict: '', exit: DOOR, walking: false };
        let panel = null;
        const ok = flow.begin(s, { title: TROLL_TEXT.beetleTitle, action: 'Getting in…', cameraRide: true, help: '',
            started(_s, r) { panel = r; run = r; r.busy = true; openHud(s, r); },
            actioned() { R.press('main', true); R.press('main', false); },
            key(e) { return R.key(e); },
            update() { if (ride === R) R.words(panel); },
            complete() { run = null; },
            cancel(_s, reason) { run = null; if (ride !== R) return; closeHud(); palmRing.visible = false;
                if (R.walking) { endRide(s); R.clean(); return; }                     // already on foot: nothing to ride back from
                if ((reason === 'leave' || reason === 'escape') && R.phase !== 'out') { s.ctl.active = false; R.detached = true; R.getOut(); } else snapOut(s); },
        });
        if (!ok) return false;
        ride = R; R.s = s; s.ctl.active = false; intoView(s); showHands(s, true); restHand(0); restHand(1);
        const seatPose = () => { cabin.updateWorldMatrix(true, false); seatW.set(...TROLL.seat).applyMatrix4(cabin.matrixWorld); cabin.getWorldQuaternion(cabinQ);
            _q.setFromEuler(_eu.set(R.pitch + R.aimP, Math.PI + R.yaw + R.aim, 0, 'YXZ')); return cabinQ.multiply(_q); };
        to.quat.copy(seatPose()); to.pos.copy(seatW); startGlide(R, 1.6, () => { R.phase = 'seat'; });
        // (in over the sill: the glide's middle is lifted over the door)
        R.over = 1; R.clean = () => { flashEl?.remove(); flashEl = null; };
        R.getOut = () => { shut(); R.phase = 'out'; R.over = 1; Object.assign(rig.to, { lift: 0, grip: 0, door: 0 }); rig.tap = 0; rig.tremor = 0;
            const e = DOOR; walkerEye(e.x, e.z, e.y, to.pos); walkerQuat(e.heading, 0, to.quat);
            startGlide(R, 1.5, () => { if (R.detached || !R.won) { const det = R.detached; endRide(s); handBack(s, e.x, e.z, e.heading, e.y); R.clean(); void det; } else { showHands(s, false); restoreFov(s); handBack(s, e.x, e.z, e.heading, e.y); showHands(s, false); R.phase = 'walk'; R.walking = true; palmRing.visible = true; } }); };
        const shut = () => { if (R.glove) { R.glove = false; rig.to.door = 0; ui.popT = Math.min(ui.popT, 0.01); } };
        const honk = () => { shut(); R.honk = 0.32; play(s, 'beetle-horn', 0.8);
            if (R.phase === 'seat') { R.phase = 'wake'; R.pt = 0; pop('meep…', 'The horn is as dead as the car', 1.3); return; }
            if (R.phase === 'drum') { const res = drum.honk(); if (res === 'beat') { R.answered = drum.state.taps.length; pop('meep', '', 0.35); } } };
        R.press = (what, on) => {
            if (!on) return;
            if (what === 'side' && (R.phase === 'seat' || R.phase === 'offer')) { R.glove = !R.glove; rig.to.door = R.glove ? 1 : 0; play(s, 'metal-creak', 0.6, { dur: 0.4, pitch: 1.7, pan: 0.45 }); if (R.glove) { R.capsuleSeen = true; pop('A time capsule?', TROLL_TEXT.capsule, 5); } return; }
            if (what !== 'main') return;
            if (R.phase === 'seat' || R.phase === 'drum') honk();
            else if (R.phase === 'offer') R.getOut();
            else if (R.phase === 'pose' && R.pt > 1.6) { R.phase = 'up'; hold.curl = 0; rig.to.offer = 0; walkerEye(palmX, palmZ, palmY, to.pos); walkerQuat(Math.PI, 0, to.quat); startGlide(R, 0.9, () => { endRide(s); handBack(s, palmX, palmZ, Math.PI, palmY); R.clean(); flow.complete(); }); }
        };
        R.key = (e) => {
            const main = e.code === 'Space' || e.code === 'KeyE', side = e.code === 'KeyB';
            if (R.walking && R.phase === 'walk') return false; // on foot: the keys are the walker's
            if (!main && !side) return false;
            if (e.type === 'keydown' && !e.repeat) R.press(main ? 'main' : 'side', true);
            return true;
        };
        const fingerWorld = (out) => { cabin.updateWorldMatrix(true, false); return out.set(...rig.fingerTip).applyMatrix4(cabin.matrixWorld); };
        R.step = (dt) => {
            R.honk = Math.max(0, R.honk - dt); R.kick *= Math.exp(-dt * 10); R.pt += dt;
            const inp = s.input;
            if (R.phase === 'in' || R.phase === 'out') {
                if (R.phase === 'in') { to.quat.copy(seatPose()); to.pos.copy(seatW); }
                stepGlide(R, dt); const G = R.glide; if (G) view.pos.y += Math.sin(Math.min(1, G.t / G.dur) * Math.PI) * 0.32;
                return;
            }
            if (R.phase === 'walk') { // on foot to the open hand
                const p = s.ctl; palmRing.scale.setScalar(1 + 0.08 * Math.sin(R.t * 4)); palmRing.material.color.set('#ffd24a');
                if (Math.hypot(p.x - palmX, p.z - palmZ) < 2.6) { R.phase = 'sit'; /* (at his fingers: the rest is a climb into the palm) */ R.walking = false; palmRing.visible = false; s.ctl.active = false; intoView(s);
                    to.pos.set(palmX, palmY + 0.82, palmZ + 0.1); walkerQuat(Math.PI, -0.04, to.quat); startGlide(R, 1.6, () => { R.phase = 'pose'; R.pt = 0; }); hold.curl = 0.7; say(s, TROLL_SAYS.seat); play(s, 'troll-rumble', 0.4, { dur: 1.2 }); }
                return;
            }
            if (R.phase === 'sit' || R.phase === 'up') { stepGlide(R, dt); return; }
            if (R.phase === 'pose') {
                view.pos.set(palmX, palmY + 0.82, palmZ + 0.1); walkerQuat(Math.PI + R.yaw, -0.04 + R.pitch, view.quat);
                if (!R.won2 && R.pt > 0.7) { R.won2 = true; flashEl = document.createElement('div'); flashEl.className = 'troll-flash'; document.body.append(flashEl); requestAnimationFrame(() => { if (flashEl) flashEl.style.opacity = '0'; }); R.flashT = 0.5;
                    play(s, 'shutter', 0.8); play(s, 'chime', 0.45); pop('📷', 'The classic Troll photo', 1.8); seaActivity(s, 'troll-beetle', 'fremont-troll', ...TROLL_TEXT.beetleToast); }
                if (R.flashT > 0) { R.flashT -= dt; if (R.flashT <= 0) { flashEl?.remove(); flashEl = null; } }
            }
            // look around from the seat (mouse or a drag), within what a neck allows
            const lk = inp?.takeLook?.() || { dx: 0, dy: 0 }; R.yaw = clampN(R.yaw - lk.dx * 0.0024, -1.9, 1.9); R.pitch = clampN(R.pitch - lk.dy * 0.0024, -0.7, 1.0);
            if (R.phase === 'pose') return;
            { const k = Math.min(1, dt * (R.glove ? 3 : 1.6)); R.aim += ((R.glove ? -0.62 : R.phase === 'wake' || R.phase === 'drum' ? AIM : 0) - R.aim) * k; R.aimP += ((R.glove ? -0.3 : 0) - R.aimP) * k; } // an eye on his finger, or on the open glovebox
            if (R.phase === 'wake') { // dust from the deck, the fingers tighten, the car comes up
                const t = R.pt, was = t - dt;
                if (was < 0.8 && t >= 0.8) { fingerWorld(_a); rig.dust(_a.x, at.deckUnder - 0.15, _a.z, 40, 0.35, 0, 0.06, 0.75, 3.2); _b.set(0.05, 1.5, 0.95).applyMatrix4(cabin.matrixWorld); rig.dust(_b.x, _b.y, _b.z, 60, 0.3, 0, 0.022, 1, 1.1); play(s, 'troll-rumble', 0.9); say(s, TROLL_SAYS.wake); }
                if (was < 1.5 && t >= 1.5) { rig.to.grip = 1; rig.tremor = 0.006; fingerWorld(_a); play(s, 'metal-creak', 1, { at: _a }); pop('CREEEAK', 'His fingers tighten on the roof', 1.5); rig.dust(_a.x, _a.y + 0.1, _a.z, 10, 0.5, 0.4, 0.035, 0.6); }
                if (was < 2.4 && t >= 2.4) { rig.to.lift = 1; play(s, 'metal-creak', 0.7, { dur: 1.2, pitch: 0.85 }); }
                if (t > 3.6) rig.tremor = 0.0015;
                if (t > 5.2) { R.phase = 'drum'; drum.start(); R.answered = 0; R.verdict = ''; }
            }
            else if (R.phase === 'drum') {
                const evs = drum.tick(dt); for (let n = 0; n < evs.length; n++) { const e = evs[n], type = e.type || e;
                    if (type === 'tap') { rig.flash = 1; R.kick = 1; fingerWorld(_a); play(s, 'bonnet-tap', 0.9, { at: _a }); rig.dust(_a.x, _a.y + 0.12, _a.z, 12, 0.5, 1.5, 0.03, 0.35); R.verdict = ''; }
                    else if (type === 'answer') { R.answered = 0; R.verdict = ''; }
                    else if (type === 'right') { R.verdict = 'ok'; say(s, TROLL_SAYS.right); play(s, 'chime', 0.35); pop('✓', drum.state.round + 1 < DRUM_ROUNDS.length ? 'That was it. He tries a harder one.' : 'That was it!', 1.3); hold.eye = [rig.to.eyeYaw, -0.5]; hold.eyeT = 0.01; rig.to.lid = 0.45; R.blink = 0.28; }
                    else if (type === 'wrong') { R.verdict = 'no'; say(s, TROLL_SAYS.wrong); play(s, 'troll-rumble', 0.4, { dur: 1.1 }); pop('Not quite', e.why === 'count' ? 'Count his taps: he drums it again, slower' : 'Mind the gaps: he drums it again, slower', 1.5); }
                    else if (type === 'done') { R.phase = 'down'; R.pt = 0; R.won = true; Object.assign(rig.to, { lift: 0, grip: 0 }); rig.tremor = 0.004; say(s, TROLL_SAYS.down); play(s, 'troll-rumble', 0.6); pop('He sets you down', '', 1.6); }
                }
                if (R.blink > 0) { R.blink -= dt; if (R.blink <= 0) rig.to.lid = 0; }
                // the finger comes up ahead of each tap and drops on it
                const n = drum.nextIn; let up = 0; if (n < 0.34) up = n > 0.07 ? smooth((0.34 - n) / 0.2) : n / 0.07; R.tapUp += (up - R.tapUp) * Math.min(1, dt * (up < R.tapUp ? 60 : 22)); rig.tap = R.tapUp;
            }
            else if (R.phase === 'down') { if (!R.landed && rig.value('lift') < 0.06) { R.landed = true; R.kick = 1; play(s, 'car-thud', 0.9); } /* (the wheels meet the ground) */ if (R.pt > 1.2) rig.tremor = 0; if (R.pt > 3.0) { R.phase = 'offer'; rig.to.offer = 1; W(TROLL.palm, _a); rig.dust(_a.x, _a.y, _a.z + 1.4, 12, 0.8, 0.3, 0.04, 0.5, 1.5); } }
            view.quat.copy(seatPose()); view.pos.copy(seatW); view.pos.y -= 0.012 * R.kick;
        };
        // ---- the hands: both on what is left of the wheel; the right palm goes to the horn
        R.hands = () => {
            if (R.phase === 'walk' || R.phase === 'sit' || R.phase === 'pose' || R.phase === 'up' || R.phase === 'out') { restHand(0); restHand(1); return; }
            cabin.updateWorldMatrix(true, false); const M = cabin.matrixWorld, I = rig.inside, k = R.phase === 'in' && R.glide ? smooth((R.glide.t / R.glide.dur - 0.55) / 0.45) : 1;
            if (k <= 0) { restHand(0); restHand(1); return; }
            for (let side = 0; side < 2; side++) { const rim = RIM[side], hub = TROLL.wheel;
                _a.set(rim[0] - hub[0], rim[1] - hub[1], rim[2] - hub[2]).normalize();                            // radial
                _b.copy(_a).multiplyScalar(Math.cos(0.4)).addScaledVector(I.axis, Math.sin(0.4));                // back of the hand
                _c.copy(I.axis).multiplyScalar(Math.cos(0.4)).addScaledVector(_a, -Math.sin(0.4));               // toward the wrist
                _d.set(rim[0], rim[1], rim[2]);
                if (side === 1 && R.honk > 0) { const h = smooth(R.honk / 0.12) * (R.honk < 0.2 ? 1 : smooth((0.32 - R.honk) / 0.12)); // the palm on the horn button
                    _e.set(hub[0], hub[1], hub[2]).addScaledVector(I.axis, 0.03); _d.lerp(_e, h); _b.lerp(I.axis, h).normalize(); _c.lerp(_f.set(-0.5, -0.86, 0), h).normalize(); }
                _d.applyMatrix4(M); _b.transformDirection(M); _c.transformDirection(M);
                placeHand(side, _d, _b, _c, side === 1 && R.honk > 0 ? 0.3 : 1, 0.015); }
            I.horn.position.set(TROLL.wheel[0], TROLL.wheel[1], TROLL.wheel[2]).addScaledVector(I.axis, R.honk > 0.1 ? -0.008 : 0);
        };
        // ---- the words and the row of beats
        const beatRow = (r) => { const st = drum.state, times = drum.times, total = times[times.length - 1] || 1, answer = st.phase === 'answer' || st.phase === 'right' || st.phase === 'wrong';
            const key = st.round * 100000 + Math.round(st.slow * 10) * 1000 + (st.phase === 'listen' ? 0 : st.phase === 'answer' ? 200 : st.phase === 'right' ? 400 : 600) + st.played * 10 + st.taps.length + (R.verdict === 'no' ? 50000 : R.verdict === 'ok' ? 25000 : 0);
            if (key !== ui.beatKey) { ui.beatKey = key; const row = ui.beats.lastChild, label = ui.beats.firstChild;
                label.textContent = st.phase === 'listen' ? (st.slow > 1 ? 'He drums it again, slower…' : 'He drums…') : st.phase === 'answer' ? 'Your turn: honk it back' : st.phase === 'right' ? 'That was it!' : 'Not quite';
                while (row.children.length > times.length + 1) row.lastChild.remove(); while (row.children.length < times.length + 1) row.append(document.createElement(row.children.length ? 'i' : 'u'));
                for (let i = 0; i < times.length; i++) { const d = row.children[i + 1]; d.style.left = `${times[i] / total * 100}%`; d.className = answer ? (i < st.taps.length ? (R.verdict === 'no' ? 'no' : 'ok') : '') : (i < st.played ? 'on' : ''); } }
            // the cursor: runs with his taps, then with the answer from its first honk
            const cur = ui.beats.lastChild.firstChild, t = st.phase === 'listen' ? st.t : st.phase === 'answer' && st.taps.length ? st.clock - st.taps[0] : -1;
            cur.style.display = t >= 0 && t <= total + 0.3 ? 'block' : 'none'; if (t >= 0) cur.style.left = `${clampN(t / total, 0, 1.04) * 100}%`; void r; };
        R.words = (r) => { const touch = isTouch(), st = drum.state, glove = R.glove ? 'Close the glovebox' : 'Glovebox';
            if (R.phase === 'in') { setHelp(r, ''); setStatus(r, 'In through what is left of the door…'); setButton(r, 'Getting in…', true); showMain(''); showSide(''); ui.beats.hidden = true; }
            else if (R.phase === 'seat') { setHelp(r, touch ? TROLL_TEXT.seatHelpTouch : TROLL_TEXT.seatHelp); setStatus(r, 'His hand is on the roof. Try the horn.'); setButton(r, 'Horn (E)'); showMain('Horn', 'Space', true); showSide(glove, 'B'); ui.beats.hidden = true; r.progress.value = 0; }
            else if (R.phase === 'wake') { setHelp(r, ''); setStatus(r, R.pt < 1.5 ? 'A feeble toot. Dust falls from the bridge…' : R.pt < 2.4 ? 'His fingers tighten on the roof.' : 'He lifts the car, with you in it.'); setButton(r, '…', true); showMain(''); showSide(''); }
            else if (R.phase === 'drum') { const mine = st.phase === 'answer'; setHelp(r, mine ? (touch ? TROLL_TEXT.answerHelpTouch : TROLL_TEXT.answerHelp) : TROLL_TEXT.listenHelp);
                { const k = 8000 + st.round * 1000 + (mine ? 100 + st.taps.length : st.phase === 'listen' ? 200 : st.phase === 'right' ? 300 : 400) + (st.slow > 1 ? 50 : 0);
                    if (R.wk !== k) { R.wk = k; R.wtext = `Round ${Math.min(DRUM_ROUNDS.length, st.round + 1)} of ${DRUM_ROUNDS.length} · ${drum.times.length} beats · ${mine ? `${st.taps.length} honked` : st.phase === 'listen' ? 'listen' : st.phase === 'right' ? 'right!' : 'he plays it again'}`; } } setStatus(r, R.wtext);
                setButton(r, 'Horn (E)', !mine); showMain('Horn', 'Space', mine); showSide(''); ui.beats.hidden = false; beatRow(r); r.progress.value = st.right / DRUM_ROUNDS.length; }
            else if (R.phase === 'down') { setHelp(r, ''); setStatus(r, 'He sets the car down, gently.'); setButton(r, '…', true); showMain(''); showSide(''); ui.beats.hidden = true; r.progress.value = 1; }
            else if (R.phase === 'offer') { setHelp(r, TROLL_TEXT.offerHelp); setStatus(r, 'His open hand is a seat. Get out and go and sit in it.'); setButton(r, 'Get out (E)'); showMain('Get out', 'E', true); showSide(glove, 'B'); }
            else if (R.phase === 'out') { setHelp(r, ''); setStatus(r, 'Out over the sill…'); setButton(r, '…', true); showMain(''); showSide(''); }
            else if (R.phase === 'walk') { setHelp(r, TROLL_TEXT.walkHelp); const p = s.ctl, m = Math.round(Math.hypot(p.x - palmX, p.z - palmZ)), k = 9000 + m; if (R.wk !== k) { R.wk = k; R.wtext = `${m} m to his open hand (the ring).`; } setStatus(r, R.wtext); setButton(r, 'Walk to his hand', true); showMain(''); showSide(''); }
            else if (R.phase === 'sit') { setStatus(r, 'You sit down in his palm…'); setButton(r, '…', true); }
            else if (R.phase === 'pose') { setHelp(r, TROLL_TEXT.poseHelp); setStatus(r, 'His fingers close round you, just a little.'); setButton(r, 'Stand up (E)', R.pt <= 1.6); showMain(R.pt > 1.6 ? 'Stand up' : '', 'E', true); }
            else { setStatus(r, ''); setButton(r, '…', true); showMain(''); }
        };
        return true;
    }

    // -------------------------------------------------------------------------------------------- how to start
    ctx.interactables.push({ kind: 'activity', x: START.x, z: START.z - 0.6, r: 2.4, label: 'Up the Troll: climb to his hubcap eye', tourActivityIds: ['up-the-troll'], cond: () => !ride, use: (s) => startClimb(s) });
    ctx.interactables.push({ kind: 'activity', x: DOOR.x, z: DOOR.z, r: 2.0, label: 'The Troll’s Beetle: get in and try the horn', tourActivityIds: ['troll-beetle'], cond: () => !ride, use: (s) => startBeetle(s) });
    // a ride that is still bringing a visitor down after Leave has no panel to cancel it: the map, a teleport or the exit end it at once
    (ctx.extras.activityCancellers ||= []).push(() => { if (ride && !run && !ride.walking) snapOut(ride.s); });
    (ctx.extras.sceneCleanups ||= []).push(() => { closeHud(); flashEl?.remove(); hands.mesh.removeFromParent(); hands.mesh.geometry.dispose(); hands.mesh.material.dispose(); });
    /** for the check: each arm's shoulder → knuckle distance (m), how far its target was beyond the arm, and the points in the scene */
    const armDebug = () => [0, 1].map((side) => { const q = hands.pose[side], st = armStat[side], w = (v) => v.clone().applyQuaternion(view.quat).add(view.pos).toArray().map((n) => +n.toFixed(3));
        return { shown: st.shown && hands.mesh.parent != null, reach: +st.reach.toFixed(3), over: +st.over.toFixed(3), upper: +q.elbow.distanceTo(q.shoulder).toFixed(3), shoulder: w(q.shoulder), elbow: w(q.elbow), hand: w(q.o) }; });
    /** for the check: where the lit hold's ring is in the picture (−1 … 1 each way), null when no hold is lit */
    const ringNdc = (s) => { if (!ring.visible) return null; const v = ring.position.clone().project(s.camera); return [+v.x.toFixed(2), +v.y.toFixed(2), v.z < 1 ? 1 : -1]; };
    const api = {
        start: START, door: DOOR, palm: { x: palmX, y: palmY, z: palmZ }, holds: holdP, sides: CLIMB_SIDES, holdGap: HOLD_GAP, eye: view,
        /** what an activity asks of him over his own habits ({ curl, eye, eyeT }); a check may set it to pose him */
        hold,
        get ride() { return ride; }, get birthday() { return birthday; }, get hats() { return hats; },
        startClimb, startBeetle,
        /** what a check needs to play it with the real inputs */
        debug() { if (!ride) return null; const R = ride;
            return R.kind === 'climb' ? { kind: 'climb', phase: R.phase, index: R.climb.state.index, step: R.climb.state.phase, want: R.climb.side, grip: R.climb.state.grip, slips: R.climb.state.slips, tries: R.pry.state.tries, effort: R.pry.state.effort, turns: R.spin.turns, awarded: R.awarded, camU: R.camU, arms: armDebug(), ring: ringNdc(R.s) }
                : { kind: 'beetle', phase: R.phase, round: R.drum.state.round, step: R.drum.state.phase, times: [...R.drum.times], taps: R.drum.state.taps.length, played: R.drum.state.played, right: R.drum.state.right, wrong: R.drum.state.wrong, slow: R.drum.state.slow, glove: R.glove, arms: armDebug() }; },
    };
    ctx.extras.trollPlay = api;
    return api;
}
