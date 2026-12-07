// Old Town, the two activities played with a person at any hour: "Patru mici și o halbă" at the Caru' cu Bere terrace
// (order from a deadpan waiter, then eat and toast) and "Căutați ceva anume?" in Cărturești Carusel (the bookseller
// sends you up the atrium for one Romanian classic). The lines and rules are in caru-order.js and carusel-errand.js;
// sources and what is estimated: game/research/bucharest-spots.md, "Things to do by day and night". The waiter and the
// bookseller are fictional characters. Nothing is added to a street or a building: the terrace, its tables and the
// bookshop's shelves exist; the plate, the halbă and the book in hand are held props, and three covers stand on a shelf.
import * as THREE from '../../../vendor/three.module.min.js';
import { makeCrowd } from '../../crowd.js';
import { canvas, canvasTexture, disposeTree } from '../kit.js';
import { bucActivity } from '../buc.js';
import { activityFlow, onActivityCancel } from '../participation.js';
import { collide } from '../walker.js';
import { EXCHANGES, WAITER, MEAL, greeting, newOrder, pick, verdict } from '../caru-order.js';
import { CLASSICS, SELLER, bookById, newErrand, take, handOver } from '../carusel-errand.js';
import { propKit } from './old-town-daylife.js';
import { makeHeldHands } from '../../first-person-hands.js';
import { bake, at, heldMesh, bakedMaterial, rollGeometry, sliceGeometry, forkGeometry, halbaProp, HALBA, makeCrumbs, toMouth, sipPose, pulse, headNod, steadyHeld, MOUTH, smooth } from '../eat-drink.js';

const SPOT = 'old-town-lipscani';
const CSS = `.sp-participation.ot-talk{width:min(430px,calc(100vw - 32px));max-height:calc(100vh - 124px);overflow:auto}
.ot-line{margin:6px 0;padding:7px 10px;border-radius:9px;background:#0f151b;border-left:3px solid #cdb16b}.ot-line.you{border-left-color:#7fb4d8}.ot-line b{display:block;font:600 11px system-ui;letter-spacing:.04em;text-transform:uppercase;color:#cdb16b}.ot-line.you b{color:#9cc7e4}.ot-line span{display:block;font:600 15px/1.35 Georgia,serif}.ot-line small{display:block;color:#c9c5ba;font:italic 13px/1.3 system-ui}
.ot-choices{display:grid;gap:6px;margin:8px 0 2px}.sp-participation .ot-choices button{display:grid;grid-template-columns:auto 1fr;column-gap:9px;text-align:left;background:#26323c;color:#fff;font:600 14px/1.3 Georgia,serif;padding:8px 11px;min-height:48px}.sp-participation .ot-choices button kbd{grid-row:span 2;align-self:center;background:#fbbf24;color:#211b0b;border-radius:6px;padding:1px 7px;font:700 13px system-ui}.sp-participation .ot-choices button small{color:#c9c5ba;font:italic 12.5px/1.25 system-ui}.sp-participation .ot-choices button:disabled{opacity:.45}
.ot-chip{position:absolute;left:50%;bottom:calc(16% + 46px);transform:translateX(-50%);max-width:calc(100vw - 24px);box-sizing:border-box;padding:7px 13px;border-radius:12px;background:rgba(15,18,22,.78);border:1px solid #cdb16b;color:#fff;font:600 13px/1.35 system-ui;text-align:center;pointer-events:none}.ot-chip small{display:block;font:italic 12px system-ui;color:#d6d3c9}
@media(max-height:500px){.sp-participation.ot-talk{width:min(620px,calc(100vw - 24px))}.sp-participation.ot-talk [data-help]{display:none}.ot-choices{grid-template-columns:repeat(3,1fr)}.sp-participation .ot-choices button{grid-template-columns:1fr}.sp-participation .ot-choices button kbd{display:none}.ot-line{margin:4px 0;padding:5px 9px}.sp-participation.ot-eating .ot-said{display:none}}`;
const readTime = (line) => Math.min(4.2, 1.3 + (line[0].length + line[1].length) * .018);
const touch = () => document.body.classList.contains('touch');
/** where the right hand holds the halbă (the outer bar of its handle) and the book (its right edge): makeHeldHands.hold */
const MUG_GRIP = HALBA.grip, BOOK_GRIP = { x: .05, y: -.03, kind: 'flat', thick: .028, turn: -Math.PI / 2, lean: .5 };
/** where the fist of a seated guest in the crowd's 'toast' pose is: metres forward, to their right and above their seat's ground */
const TOAST_HAND = { f: .28, r: .2, up: 1.47 };
function css() { if (document.getElementById('ot-activities-css')) return; const st = document.createElement('style'); st.id = 'ot-activities-css'; st.textContent = CSS; document.head.append(st); }
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
/** a spoken line in a panel: who, the Romanian, the English under it */
function lineEl(who, line, you = false) { const d = el('div', 'ot-line' + (you ? ' you' : '')); const ro = el('span', '', `„${line[0]}”`); ro.lang = 'ro'; d.append(el('b', '', who), ro, el('small', '', line[1])); return d; }

/** one person of the scene's own, moved at walking pace along a route (never placed by a jump) */
function figure(ctx, name, look, at) {
    const people = makeCrowd({ max: 1, city: 'bucharest', rng: () => .5, castShadow: true }); people.count = 1; people.dress(0, look);
    people.object.name = name; people.object.userData.fictional = true; ctx.add(people.object);
    const f = { people, x: at.x, z: at.z, y: at.y, face: at.face, yaw: at.face, phase: 0, speed: 0, route: [], pose: 'stand', poseT: 0, head: 0, arrived: null };
    /** yaw the person turns to: the direction they look at (the crowd model faces −z at yaw 0) */
    f.lookAt = (x, z) => { f.face = Math.atan2(f.x - x, f.z - z); };
    f.go = (route, arrived = null) => { f.route = route.map(([x, z]) => ({ x, z })); f.arrived = arrived; };
    f.say = (pose = 'talk', seconds = 2.4) => { f.pose = pose; f.poseT = seconds; };
    f.update = (dt) => {
        const goal = f.route[0]; f.speed = 0;
        if (goal) {
            const dx = goal.x - f.x, dz = goal.z - f.z, d = Math.hypot(dx, dz), step = 1.25 * dt;
            if (d <= step) { f.x = goal.x; f.z = goal.z; f.route.shift(); if (!f.route.length) { const cb = f.arrived; f.arrived = null; cb?.(); } }
            else { f.x += dx / d * step; f.z += dz / d * step; f.face = Math.atan2(-dx, -dz); f.speed = 1.25; f.phase += dt * 1.25 * 4.6; }
        }
        const turn = Math.atan2(Math.sin(f.face - f.yaw), Math.cos(f.face - f.yaw)); f.yaw += Math.max(-5 * dt, Math.min(5 * dt, turn));
        if (f.poseT > 0) { f.poseT -= dt; if (f.poseT <= 0) f.pose = 'stand'; }
        people.set(0, { x: f.x, y: f.y, z: f.z, yaw: f.yaw, phase: f.phase, amp: f.speed ? .85 : 0, pose: f.speed ? 'walk' : f.pose, scale: 1, prop: null, head: f.speed ? 0 : f.head });
    };
    f.body = () => ({ x: f.x, z: f.z, y: f.y, fx: -Math.sin(f.yaw), fz: -Math.cos(f.yaw), width: .5, length: .34 });
    f.mouth = { get x() { return f.x; }, get z() { return f.z; }, y: at.y + 1.95 };
    const previous = ctx.extras.obstacles; ctx.extras.obstacles = () => [...(previous?.() || []), f.body()];
    (ctx.extras.sceneCleanups ||= []).push(() => people.dispose());
    f.update(0);
    return f;
}
/** one bubble per speaker over their head; a new line replaces the last */
function speaker(mouth) {
    let last = null;
    return (s, line, tone = 'friendly') => { const layer = s.ui?.bubbles; if (!layer) return;
        const old = last && layer.list.find((b) => b.el === last); if (old) old.until = 0;
        last = layer.say(mouth, line[0], line[1], tone, 'ro'); last.dataset.prio = '1'; };
}

// ---------------------------------------------------------------------------- held props
const SERVED = { eaten: 0, beer: 1 };
const MIC = { len: .085, left: .05, r: .0135 }, SLICE = { w: .084, d: .07 };
/** the fork in the left hand, a slice of bread by its near edge in the right (makeHeldHands.hold) */
const FORK_GRIP = { y: -.035, kind: 'pen', thick: .009, turn: 0 }, BREAD_GRIP = { z: SLICE.d / 2 - .03, kind: 'flat', thick: .013, turn: 0 };
/** where a mic's near end is on the fork: the tines go through its middle, the mic lies across them */
const ON_FORK = new THREE.Vector3(-MIC.len / 2, .07, .003);
function mealProps() {
    const root = new THREE.Group(); root.name = 'held-mici-and-halba'; root.visible = false;
    const food = bakedMaterial({ roughness: .85 }), ware = bakedMaterial({ roughness: .32 }), hands = makeHeldHands(); root.add(hands.mesh);
    // the plate (on the table in front of the visitor): four mici, a spoon of mustard, two slices of bread
    const plate = new THREE.Group(); root.add(plate);
    heldMesh(plate, bake([[new THREE.CylinderGeometry(.12, .08, .014, 28), '#f1ede4', at(0, .034, 0)], [new THREE.CylinderGeometry(.095, .095, .003, 28), '#e7e2d6', at(0, .0425, 0)]]), ware, 'plate');
    const whole = rollGeometry(MIC), bitten = rollGeometry({ ...MIC, bitten: MIC.left }).rotateX(Math.PI).translate(0, MIC.len, 0); // (bitten at the end nearer the mouth)
    const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), B = new THREE.Matrix4();
    const mici = [0, 1, 2, 3].map((i) => { // each lies with its near end at `home`, pointing away, a little fanned
        const m = heldMesh(plate, whole, food, 'mic'), yaw = .1 * (i - 1.5); m.position.set(-.066 + i * .031, .0575, .036 - (i % 2) * .008);
        Y.set(Math.sin(yaw), 0, -Math.cos(yaw)); X.set(-.4, 1, 0); X.addScaledVector(Y, -X.dot(Y)).normalize(); Z.crossVectors(X, Y); m.quaternion.setFromRotationMatrix(B.makeBasis(X, Y, Z));
        m.userData.home = m.position.clone(); m.userData.spear = X.clone().negate(); m.userData.axis = Y.clone(); return m;
    });
    const dome = (c, x, y, z, sx, sy, sz) => [new THREE.SphereGeometry(1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), c, at(x, y, z, 0, 0, 0, sx, sy, sz)];
    const mustardAt = new THREE.Vector3(.052, .044, .064);
    const mustard = heldMesh(plate, bake([dome('#d9a520', mustardAt.x, mustardAt.y, mustardAt.z, .027, .011, .023)]), bakedMaterial({ roughness: .35 }), 'mustard');
    // (after the first dip: a furrow drawn through it and a peak pulled up where the mic left)
    const dipped = heldMesh(plate, bake([dome('#d9a520', mustardAt.x, mustardAt.y, mustardAt.z, .027, .009, .023), dome('#b98510', mustardAt.x - .002, mustardAt.y + .006, mustardAt.z - .001, .012, .004, .008),
        [new THREE.ConeGeometry(.006, .014, 6), '#e2b02a', at(mustardAt.x + .013, mustardAt.y + .012, mustardAt.z - .004, 0, 0, -.5)]]), mustard.material, 'mustard-dipped'); dipped.visible = false;
    const sliceWhole = sliceGeometry(SLICE), sliceTorn = sliceGeometry({ ...SLICE, bites: [{ at: -Math.PI / 2, width: 1.9, depth: .46 }, { at: -.55, width: .7, depth: .18 }] });
    const lay = (g, x, y, z, yaw, tilt, name) => { const m = heldMesh(plate, g, food, name); m.position.set(x, y, z); m.rotation.set(tilt, yaw, 0, 'YXZ'); return m; };
    lay(sliceWhole, .05, .05, -.06, .2, -.1, 'bread-under');
    const slice = lay(sliceWhole, .078, .061, -.022, .62, -.16, 'bread'), torn = lay(sliceTorn, .078, .061, -.022, .62, -.16, 'bread-torn'); torn.visible = false;
    // the fork (left hand) with the mic it has speared; the slice the right hand has picked up
    const fork = new THREE.Group(); fork.name = 'fork'; root.add(fork); heldMesh(fork, forkGeometry(), bakedMaterial({ roughness: .3, metalness: .35 }), 'fork');
    const onFork = new THREE.Group(); onFork.position.copy(ON_FORK); onFork.rotation.z = -Math.PI / 2; fork.add(onFork);
    const forkWhole = heldMesh(onFork, whole, food, 'mic-on-fork'), forkBitten = heldMesh(onFork, bitten, food, 'mic-bitten');
    const tip = heldMesh(onFork, bake([[new THREE.SphereGeometry(1, 10, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), '#d9a520', at(0, .012, 0, 0, 0, 0, MIC.r * 1.12, .017, MIC.r * 1.12)]]), mustard.material, 'mustard-on-the-mic');
    const bread = new THREE.Group(); bread.name = 'bread-in-hand'; root.add(bread);
    const inHand = (g, name) => { const m = heldMesh(bread, g, food, name); m.rotation.z = -Math.PI / 2; return m; }, breadWhole = inHand(sliceWhole, 'bread-held'), breadTorn = inHand(sliceTorn, 'bread-held-torn');
    const halba = halbaProp(), mug = halba.group; root.add(mug); // (the player's own right hand through the handle)
    const bits = makeCrumbs(root, { max: 14 });
    return { root, plate, mici, mustard, dipped, mustardAt, slice, torn, fork, forkWhole, forkBitten, tip, bread, breadWhole, breadTorn, mug, halba, bits, hands };
}
/**
 * How the plate is eaten (spec 15 "Eating and drinking"). The left hand has the fork: it spears a mic, draws its end
 * through the mustard, brings it to the mouth for two bites (the mic comes back shorter, with the bite in it) and goes
 * back to the plate's rim. The right hand has the halbă by its handle and lets go of it to tear a piece off a slice of
 * bread. pose(s, dt, step, before, t, done) places everything for one frame of MEAL step `step` (null between steps).
 */
function mealMotion(p) {
    const V = () => new THREE.Vector3(), key = () => ({ p: V(), q: new THREE.Quaternion(), lift: 0 });
    const up = V(), right = V(), away = V(), a = V(), t = V(), e = V(), x = V(), y = V(), z = V(), basis = new THREE.Matrix4(), q0 = new THREE.Quaternion();
    const K = Array.from({ length: 11 }, key), REST = key(), BK = Array.from({ length: 5 }, key), saved = { o: V(), x: V(), y: V(), z: V(), elbow: V(), shoulder: V(), curl: 1, tube: .02 };
    const MIC_AT = [0, .12, .19, .28, .4, .46, .62, .69, .79, .87, 1], BREAD_AT = [.2, .46, .56, .68, .82];
    let ev = 0, eaten = 0, dips = 0, tornBread = false, stab = 0;
    const once = (bit, on) => { if (!on || (ev & bit)) return false; ev |= bit; return true; };
    /** the fork's pose from the mic on it: the mic along `a`, the tines along `t`, the mic's near end at `e` */
    const forkBy = (k, lift = 0) => { x.copy(a).normalize(); y.copy(t).addScaledVector(x, -t.dot(x)).normalize(); z.crossVectors(x, y); k.q.setFromRotationMatrix(basis.makeBasis(x, y, z)); k.p.copy(ON_FORK).applyQuaternion(k.q).negate().add(e); k.lift = lift; return k; };
    /** along a row of poses: eased from one to the next, each move a low arc */
    const along = (obj, keys, times, u) => { let i = 0; while (i < times.length - 2 && u > times[i + 1]) i++; const k0 = keys[i], k1 = keys[i + 1], w = smooth((u - times[i]) / (times[i + 1] - times[i]));
        obj.position.lerpVectors(k0.p, k1.p, w); obj.position.y += Math.sin(w * Math.PI) * k1.lift; obj.quaternion.slerpQuaternions(k0.q, k1.q, w); };
    const inPlate = (out, v) => out.copy(v).applyMatrix4(p.plate.matrix);
    /** one mic, start to finish over q = 0…1 */
    function mic(s, i, q) {
        const m = p.mici[i], h = m.userData;
        a.copy(h.axis).transformDirection(p.plate.matrix); t.copy(h.spear).transformDirection(p.plate.matrix); inPlate(e, h.home);
        K[0].p.copy(REST.p); K[0].q.copy(REST.q); K[10].p.copy(REST.p); K[10].q.copy(REST.q); K[10].lift = .05;
        e.addScaledVector(up, .05); forkBy(K[1], .03); e.addScaledVector(up, -.05); forkBy(K[2]); e.addScaledVector(up, .06); forkBy(K[3]);
        // through the mustard: the near end goes down into it and is drawn a finger's width across
        a.copy(away).multiplyScalar(.82).addScaledVector(up, .5).addScaledVector(right, -.25); t.copy(up).multiplyScalar(-.75).addScaledVector(right, .45).addScaledVector(away, .3);
        inPlate(e, p.mustardAt).addScaledVector(up, .004).addScaledVector(right, -.012); forkBy(K[4], .035); e.addScaledVector(right, .02); forkBy(K[5]);
        // to the mouth, the mic end on: a bite (the end goes under the edge of the view), a look at what is left, the rest
        a.set(-.16, -.2, -1); t.set(.9, -.32, .1);
        e.copy(MOUTH).z -= .014; forkBy(K[6], .05); e.set(MOUTH.x, MOUTH.y - .05, MOUTH.z + .03); forkBy(K[7]);
        e.set(MOUTH.x + .01, MOUTH.y + .012, MOUTH.z - .075); forkBy(K[8], .01); e.set(MOUTH.x, MOUTH.y - .14, MOUTH.z + .05); forkBy(K[9]);
        along(p.fork, K, MIC_AT, q);
        const taken = q >= MIC_AT[2], bit = q >= .705, gone = q >= .885;
        m.visible = !taken; p.forkWhole.visible = taken && !bit; p.forkBitten.visible = bit && !gone; p.tip.visible = q >= .43 && !bit;
        if (q >= .43 && dips < i + 1) dips = i + 1;
        const B = 1 << (i * 4);
        if (once(B, taken)) s.sound?.play?.('coin', .035);                                           // the tines meet the plate
        if (once(B << 1, bit)) p.bits.burst(MOUTH.x, MOUTH.y - .03, MOUTH.z, 3, '#5a3320', .16, .004);
        if (once(B << 2, gone)) { p.bits.burst(MOUTH.x, MOUTH.y - .04, MOUTH.z, 2, '#5a3320', .14, .0035); eaten = Math.max(eaten, i + 1); }
        if (once(B << 3, q >= .97)) s.sound?.play?.('coin', .05);                                    // the fork back on the rim
        stab = pulse(q, .19, .27);                                                                   // the jolt on the plate
        return pulse(q, .64, .76, .45) + pulse(q, .83, .95, .45) * .8;                               // the head goes to the two bites
    }
    return {
        reset() { ev = 0; eaten = 0; dips = 0; tornBread = false; p.bits.clear(); p.halba.lacing.hide(); },
        begin() { ev = 0; },
        pose(s, dt, step, before, time, done) {
            const narrow = s.camera.aspect < .75, plateX = narrow ? -.05 : .05, mugX = narrow ? .13 : .37, mugY = -.36, mugZ = -.64; // (clear of the panel: beside it on a wide screen, under it on a phone)
            const T = step ? step.time : 1, u = step ? Math.min(1, time / T) : 0, bites = step ? step.eaten - before.eaten : 0;
            p.plate.position.set(plateX, -.36, -.64); p.plate.rotation.set(.4, .08, 0); p.plate.updateMatrix(); p.bits.update(dt); p.halba.update(dt);
            up.set(0, 1, 0).transformDirection(p.plate.matrix); right.set(1, 0, 0).transformDirection(p.plate.matrix); away.set(0, 0, -1).transformDirection(p.plate.matrix);
            // the fork at rest: its tines on the plate's left rim, the handle out toward the left hand
            t.set(.8, -.42, -.4).normalize(); e.set(-.098, .05, .03).applyMatrix4(p.plate.matrix); z.set(-.35, -.5, .8); x.crossVectors(t, z).normalize(); y.copy(t); z.crossVectors(x, y);
            REST.q.setFromRotationMatrix(basis.makeBasis(x, y, z)); REST.p.copy(e).addScaledVector(t, -.085);
            p.fork.position.copy(REST.p); p.fork.quaternion.copy(REST.q); p.forkWhole.visible = p.forkBitten.visible = p.tip.visible = false;
            for (let i = 0; i < 4; i++) { const m = p.mici[i]; m.visible = i >= eaten && i >= before.eaten; m.position.copy(m.userData.home); }
            // ---- the mici: one takes about 1.2 s (the first is savoured); two in a step leave room for the bread between them
            let bite = 0, breadU = -1, sipU = -1; stab = 0;
            if (step && bites === 1 && step.beer === before.beer) bite = mic(s, before.eaten, u);
            else if (step && bites === 1) { bite = mic(s, before.eaten, time / 1.25); sipU = (time - 1.1) / (T - 1.15); }   // the last mic, then the last of the beer
            else if (step && bites > 1) { const second = time >= 1.72; bite = mic(s, before.eaten + (second ? 1 : 0), (second ? time - 1.72 : time) / 1.22); if (step.bread) breadU = (time - .95) / 1.0; }
            else if (step) sipU = u;
            if (stab) { p.plate.position.y -= .004 * stab; for (let i = 0; i < 4; i++) p.mici[i].position.z += (i % 2 ? .003 : -.003) * stab; }
            p.mustard.visible = !dips; p.dipped.visible = !!dips;
            p.hands.hold(0, p.fork, FORK_GRIP);
            // ---- the halbă in the right hand
            const beerWas = HALBA.full * before.beer, beerTo = step ? HALBA.full * step.beer : beerWas, headOf = (b) => b > 0 ? .04 + (HALBA.head - .04) * b : .03;
            let level = beerWas, head = headOf(before.beer), nod = 0;
            p.mug.position.set(mugX, mugY, mugZ); p.mug.rotation.set(0, 0, 0);
            if (step?.toast && sipU >= 0) { // up and across toward the next table, a nod of the mug, then the drink that follows a toast
                const v = sipU, L = toMouth(Math.min(1, v / .5), .4, .7), c = Math.max(0, Math.min(1, L));
                if (v < .5) { p.mug.position.set(mugX - mugX * .45 * c + Math.sin(c * Math.PI) * .04, mugY + .24 * L, mugZ - .1 * c); p.mug.rotation.set(-.08 * c, 0, -.15 * c + .1 * pulse(v, .2, .34, .5)); }
                else { const w = (v - .5) / .5, gone = smooth((w - .44) / .26); level = beerWas + (beerTo - beerWas) * gone; sipPose(p.mug, w, mugX, mugY, mugZ, HALBA.rim, HALBA.r, Math.min(1.3, p.halba.beer.pourTilt(level + head) + .1), .42, .7); nod = -pulse(w, .4, .74) * .7; }
                if (once(1 << 20, v > .23)) { p.halba.beer.kick(-1.3, .5); s.sound?.play?.('coin', .1); p.bits.burst(p.mug.position.x - .04, p.mug.position.y + .19, p.mug.position.z, 2, '#fbf6e8', .2, .006); }
                if (once(1 << 21, v > .96)) p.halba.beer.kick(.3, .8);
            } else if (sipU >= 0 && sipU < 1 && beerTo < beerWas) {
                const gone = smooth((sipU - .44) / .26); level = beerWas + (beerTo - beerWas) * gone; head = headOf(before.beer + (step.beer - before.beer) * gone);
                sipPose(p.mug, sipU, mugX, mugY, mugZ, HALBA.rim, HALBA.r, Math.min(1.32, p.halba.beer.pourTilt(level + head) + .1), .42, .7);
                nod = -pulse(sipU, .4, .74) * (step.beer ? .6 : 1);
                if (once(1 << 21, sipU > .95)) { p.halba.beer.kick(.3, .8); if (!step.beer) s.sound?.play?.('thump', .1); }
            } else if (sipU >= 1) { level = beerTo; head = headOf(step.beer); }
            p.halba.fill(level, head); p.halba.lacing.show(before.beer >= 1 && !(step && level < beerWas - .02) ? 1 : level + .02);
            p.hands.hold(1, p.mug, MUG_GRIP);
            // ---- the bread: the right hand leaves the handle, takes the slice by its near edge, a piece is torn off at the mouth
            p.bread.visible = false; p.slice.visible = !tornBread; p.torn.visible = tornBread;
            if (breadU > 0 && breadU < 1) {
                const g = p.slice; BK[0].p.copy(g.position).applyMatrix4(p.plate.matrix);
                q0.setFromRotationMatrix(p.plate.matrix).multiply(g.quaternion); x.set(0, 1, 0).applyQuaternion(q0); z.set(0, 0, 1).applyQuaternion(q0); y.crossVectors(z, x); BK[0].q.setFromRotationMatrix(basis.makeBasis(x, y, z));
                BK[4].p.copy(BK[0].p); BK[4].q.copy(BK[0].q); BK[4].lift = .04;
                // at the mouth the slice is held from the right, its face to the eye and its free edge at the lips
                x.set(0, .8, .6); z.set(.92, .08, -.12).normalize(); y.crossVectors(z, x).normalize(); x.crossVectors(y, z); BK[1].q.setFromRotationMatrix(basis.makeBasis(x, y, z)); BK[2].q.copy(BK[1].q); BK[3].q.copy(BK[1].q);
                const reach = SLICE.d / 2; e.set(MOUTH.x, MOUTH.y - .06, MOUTH.z - .1); // (a hand's width further out than a glass: the hand stays low in the view)
                BK[1].p.copy(e).addScaledVector(z, reach + .012); BK[1].lift = .05; BK[2].p.copy(e).addScaledVector(z, reach - .03); BK[2].p.y -= .05; BK[3].p.copy(e).addScaledVector(z, reach + .05); BK[3].p.y += .03;
                const held = breadU >= BREAD_AT[0] && breadU < BREAD_AT[4]; along(p.bread, BK, BREAD_AT, Math.max(BREAD_AT[0], Math.min(BREAD_AT[4], breadU)));
                if (once(1 << 22, breadU >= .58)) { tornBread = true; p.bits.burst(MOUTH.x + .01, MOUTH.y - .07, MOUTH.z - .1, 5, '#e3cf9f', .2, .0035); }
                p.bread.visible = held; p.breadWhole.visible = !tornBread; p.breadTorn.visible = tornBread; p.slice.visible = !held && !tornBread; p.torn.visible = !held && tornBread;
                // the hand lets go of the mug, closes on the slice, and goes back to the handle
                const grip = smooth(breadU / BREAD_AT[0]) * (1 - smooth((breadU - BREAD_AT[4]) / (1 - BREAD_AT[4]))), Q = p.hands.hands.pose[1];
                saved.o.copy(Q.o); saved.x.copy(Q.x); saved.y.copy(Q.y); saved.z.copy(Q.z); saved.curl = Q.curl; saved.tube = Q.tube;
                p.hands.hold(1, p.bread, BREAD_GRIP);
                Q.o.lerpVectors(saved.o, Q.o, grip); Q.o.y += Math.sin(grip * Math.PI) * .03; Q.y.lerpVectors(saved.y, Q.y, grip).normalize(); Q.z.lerpVectors(saved.z, Q.z, grip); Q.z.addScaledVector(Q.y, -Q.z.dot(Q.y)).normalize(); Q.x.crossVectors(Q.y, Q.z);
                Q.tube = saved.tube + (Q.tube - saved.tube) * grip; Q.curl = 1 - .45 * Math.sin(grip * Math.PI);
                bite = Math.max(bite, pulse(breadU, .5, .66, .45) * .8);
            }
            p.hands.write();
            headNod(s.camera, done ? 0 : nod + bite);
        },
    };
}
function coverTexture(book) {
    // a plain typographic cover made for the game: author, a rule, the title (no real edition is reproduced)
    const c = canvas(256, 384), x = c.getContext('2d'); x.fillStyle = book.cover; x.fillRect(0, 0, 256, 384);
    x.strokeStyle = book.ink; x.lineWidth = 4; x.strokeRect(14, 14, 228, 356); x.fillStyle = book.ink; x.textAlign = 'center';
    x.font = '600 24px Georgia, serif'; x.fillText(book.author, 128, 78); x.fillRect(88, 100, 80, 3);
    const words = book.title.split(' '), lines = []; let line = '';
    x.font = '700 40px Georgia, serif';
    for (const w of words) { const t = line ? line + ' ' + w : w; if (line && x.measureText(t).width > 200) { lines.push(line); line = w; } else line = t; } lines.push(line);
    lines.forEach((t, i) => x.fillText(t, 128, 200 + (i - (lines.length - 1) / 2) * 50));
    return canvasTexture(c);
}
function bookMesh(book, k) {
    const cover = new THREE.MeshStandardMaterial({ map: coverTexture(book), roughness: .6 }), board = k.mat(book.cover, { roughness: .6 }), pages = k.mat('#efe8d6', { roughness: .9 });
    const m = new THREE.Mesh(new THREE.BoxGeometry(.165, .245, .028), [pages, board, pages, pages, cover, board]); m.name = 'carusel-classic-' + book.id; m.userData.cover = cover; return m;
}

// ---------------------------------------------------------------------------- A · Caru' cu Bere
/**
 * @param ctx the Old Town scene context
 * @param {{ terrace: object, tables: object[], table: number, neighbour: number, hour: () => number }} o the mapped terrace
 *  (OSM n916075216, outdoor_seating=yes), its bistro tables (caru-order.js terraceTables), the free table kept for the
 *  visitor and the occupied one beside it
 */
export function buildCaruMici(ctx, { terrace, tables, table, neighbour, hour }) {
    const g = ctx.ground, flow = activityFlow(ctx), k = propKit(), f = terrace.f, tx = -f.nz, tz = f.nx;
    const P = (u, v) => [f.x + tx * u + f.nx * v, f.z + tz * u + f.nz * v], T = tables[table], N = tables[neighbour];
    const far = (q) => Math.hypot(q.x - N.x, q.z - N.z), seat = far(T.seats[0]) > far(T.seats[1]) ? T.seats[0] : T.seats[1]; // (the chair that looks along the terrace toward the next table)
    const y = g.heightAt(T.x, T.z), eye = new THREE.Vector3(seat.x, y + 1.2, seat.z);
    // the waiter's spots: by the street edge of the terrace, at the table, and round the terrace's end at the house wall
    const edgeV = terrace.depth + 1.1, out = Math.sign(T.u - N.u) || 1, end = out * (terrace.W / 2 + 1.3); // (round the terrace end beside the visitor's table)
    const REST = P(T.u - out * 1.7, edgeV), SIDE = P(T.u - out * .35, Math.min(terrace.depth - .15, T.v + 1.2)), CORNER = P(end, edgeV), DOOR = P(end, 1.0);
    const waiter = figure(ctx, 'caru-cu-bere-waiter-fictional', { top: '#f3f1ea', bottom: '#17181b', skin: '#c9a184', hair: '#2b2622', acc: '#17181b', flags: 0 }, { x: REST[0], z: REST[1], y: g.heightAt(...REST), face: Math.atan2(f.nx, f.nz) });
    const waiterSays = speaker(waiter.mouth), tableSays = speaker({ x: N.x, y: y + 1.5, z: N.z });
    const props = mealProps(), meal = mealMotion(props), parking = new THREE.Group(); parking.name = 'caru-held-props'; parking.add(props.root); ctx.add(parking);
    (ctx.extras.sceneCleanups ||= []).push(() => { if (props.root.parent !== parking) { props.root.removeFromParent(); disposeTree(props.root); } });
    let home = false, served = null;
    const sendHome = () => { if (home) return; home = true; waiter.go([REST], () => { waiter.face = Math.atan2(f.nx, f.nz); }); };
    ctx.onUpdate((dt, s) => { waiter.update(dt);
        if (!flow.active && !waiter.route.length) { const p = s.position, d = Math.hypot(p.x - waiter.x, p.z - waiter.z); waiter.head = d < 5 ? Math.max(-1, Math.min(1, Math.atan2(Math.sin(Math.atan2(waiter.x - p.x, waiter.z - p.z) - waiter.yaw), Math.cos(Math.atan2(waiter.x - p.x, waiter.z - p.z) - waiter.yaw)))) : 0; } else waiter.head = 0; });
    // The next table answers the toast: its guests turn their heads (seated people turn the head, not the chair: people.js
    // `headTo`) and raise their halbă, which stands on their table until then.
    const halba = () => { const m = new THREE.Group(); m.name = 'caru-next-table-halba'; const lit = (o) => { o.frustumCulled = true; return o; };
        lit(k.mesh(m, new THREE.CylinderGeometry(.068, .062, .17, 14, 1, true), k.mat('#d9ecef', { transparent: true, opacity: .32, roughness: .1, side: THREE.DoubleSide, depthWrite: false }), 0, .085, 0));
        lit(k.cyl(m, .06, .055, .13, '#d8962a', 0, .075, 0, 14)); lit(k.cyl(m, .061, .061, .025, '#fbf6e8', 0, .152, 0, 14)); lit(k.cyl(m, .012, .012, .1, '#d3e7ea', .09, .085, 0, 6)); m.visible = false; ctx.add(m); return m; };
    const mugs = [halba(), halba()], cheers = { t: 0, guests: null };
    const guestsAt = (s) => (s.spot.crowd?.peds || []).filter((p) => p.act === 'sit' && !p.hidden && !p.groundSit && Math.hypot(p.x - N.x, p.z - N.z) < 1.5).slice(0, 2);
    const mugAt = (m, p, raised) => { const sc = p.look?.scale || 1, fx = Math.sin(p.yaw), fz = Math.cos(p.yaw), rx = -fz, rz = fx; // (facing; their right)
        if (raised) m.position.set(p.x + (fx * TOAST_HAND.f + rx * TOAST_HAND.r) * sc, p.y + TOAST_HAND.up * sc, p.z + (fz * TOAST_HAND.f + rz * TOAST_HAND.r) * sc);
        else m.position.set(p.x + (fx * .42 + rx * .2) * sc, y + .76, p.z + (fz * .42 + rz * .2) * sc); };
    const answerToast = (s) => { const guests = guestsAt(s); if (!guests.length) return; cheers.guests = guests; cheers.t = 2.8; for (const p of guests) { p.pose = 'toast'; p.poseT = 2.8; } };
    ctx.onUpdate((dt, s) => {
        const guests = cheers.t > 0 ? cheers.guests : guestsAt(s), up = cheers.t > 0; cheers.t -= dt;
        mugs.forEach((m, i) => { const p = guests[i]; m.visible = !!p; if (p) { mugAt(m, p, up && cheers.t > 0); if (up) p.headTo = cheers.t > 0 ? Math.atan2(seat.x - p.x, seat.z - p.z) : null; } });
    });
    const view = { t: 0, from: null, aim: new THREE.Vector3(), goal: new THREE.Vector3() };
    const across = new THREE.Vector3(N.x, y + .95, N.z);
    const stand = (s) => { headNod(s?.camera, 0); props.bits.clear(); props.root.visible = false; parking.add(props.root); view.from = null; s?.ctl.place?.(); sendHome(); };

    const start = (s) => flow.begin(s, {
        title: '🍺 Patru mici și o halbă · Caru’ cu Bere', cameraRide: true, action: 'Wait for the waiter',
        help: 'Mici (grilled, skinless minced-meat rolls) with mustard, bread and a halbă, a half-litre mug of beer: the classic order at a Bucharest beer hall. Answer the waiter: 1 / 2 / 3, or tap a reply.',
        started(_s, r) {
            css(); r.ui.classList.add('ot-talk'); r.order = newOrder(); r.phase = 'arrive'; r.wait = 0; r.meal = 0; r.anim = false; r.t = 0; r.busy = true; r.progress.max = EXCHANGES.length + MEAL.length; r.log = [];
            const nav = r.ui.querySelector('nav'); r.talk = el('div', 'ot-said'); r.talk.setAttribute('aria-live', 'polite'); r.choices = el('div', 'ot-choices'); r.ui.insertBefore(r.talk, nav); r.ui.insertBefore(r.choices, nav);
            r.leave = r.ui.querySelector('[data-leave]'); r.leave.textContent = 'Stand up'; r.button.style.display = 'none';
            r.status.textContent = 'You take the free table. The waiter has seen you.';
            const rig = s.ctl.rig; view.from = rig ? { pos: rig.position.clone(), pitch: rig.rotation.x, yaw: rig.rotation.y } : null; view.t = 0; view.aim.set(waiter.x, y + 1.45, waiter.z);
            home = false; waiter.go([SIDE], () => { waiter.lookAt(seat.x, seat.z); });
            r.say = (line) => { waiter.say('talk', readTime(line)); waiterSays(s, line); r.log.push({ who: 'waiter', ro: line[0] }); r.talk.replaceChildren(...(r.mine ? [r.mine] : []), lineEl('Waiter', line)); };
            r.ask = () => { const x = EXCHANGES[r.order.step], hello = greeting(hour()); r.phase = 'ask'; r.mine = null;
                r.say(r.again ? WAITER.again : r.order.step === 0 ? [`${hello[0]} ${x.waiter[0]}`, `${hello[1]} ${x.waiter[1]}`] : x.waiter); r.again = false;
                r.choices.replaceChildren(...x.options.map((o, i) => { const b = el('button'); b.type = 'button'; b.dataset.choice = String(i + 1); const ro = el('span', '', o.say[0]); ro.lang = 'ro'; b.append(el('kbd', '', String(i + 1)), ro, el('small', '', o.say[1])); b.onclick = () => { b.blur(); r.choose(i); }; return b; }));
                r.status.textContent = `${r.order.step + 1}/${EXCHANGES.length} · ${touch() ? 'Tap your reply.' : 'Your reply: 1, 2 or 3.'}`; };
            r.choose = (i) => { if (r.phase !== 'ask' || flow.run !== r) return; const x = EXCHANGES[r.order.step], res = pick(r.order, i); if (!res.ok) return;
                r.mine = lineEl('You', res.option.say, true); r.talk.replaceChildren(r.mine); r.choices.replaceChildren(); r.log.push({ who: 'you', ro: res.option.say[0], register: res.option.register });
                r.phase = 'reply'; r.wait = .9; r.next = res; r.reply = res.option.reply; r.status.textContent = x.id === 'mustard' && res.option.register === 'wrong' ? 'He looks at you for a long second.' : '…'; };
        },
        key(e, r) { const m = /^(?:Digit|Numpad)([123])$/.exec(e.code); if (!m) return false; if (e.type === 'keydown' && !e.repeat) r.choose(+m[1] - 1); return true; },
        actioned(_s, r) { if (r.phase !== 'eat' || r.anim) return; r.anim = true; r.t = 0; meal.begin(); r.busy = true; r.status.textContent = MEAL[r.meal].doing; if (MEAL[r.meal].toast) { r.talk.replaceChildren(lineEl('You', WAITER.toast, true)); } },
        update(dt, _s, r) {
            // the seat: the camera sits down at the free chair, looks at the waiter while he talks and across the table otherwise
            const rig = s.ctl.rig; view.t = Math.min(1, view.t + dt / .9);
            view.goal.copy(['arrive', 'ask', 'reply', 'said', 'bye'].includes(r.phase) ? new THREE.Vector3(waiter.x, y + 1.42, waiter.z) : across); view.aim.lerp(view.goal, Math.min(1, dt * 3));
            if (rig) { const dx = view.aim.x - eye.x, dy = view.aim.y - eye.y, dz = view.aim.z - eye.z, yaw = Math.atan2(-dx, -dz), pitch = Math.atan2(dy, Math.hypot(dx, dz)), q = smooth(view.t);
                if (q < 1 && view.from) { const dyaw = Math.atan2(Math.sin(yaw - view.from.yaw), Math.cos(yaw - view.from.yaw)); rig.position.lerpVectors(view.from.pos, eye, q); rig.rotation.set(view.from.pitch + (pitch - view.from.pitch) * q, view.from.yaw + dyaw * q, 0, 'YXZ'); }
                else { rig.position.copy(eye); rig.rotation.set(pitch, yaw, 0, 'YXZ'); }
                // the guest's own body on the chair, facing the table (first-person-walk.js sit); a held fork / mug brings its own hands
                if (view.t > .5) s.ctl.body?.sit(dt, { x: seat.x, y, z: seat.z, heading: Math.atan2(seat.x - T.x, seat.z - T.z), seat: .45, pitch: rig.rotation.x, rig }); }
            s.input?.takeLook?.();
            const crowd = s.spot?.crowd; if (crowd) { crowd.chatT = Math.max(crowd.chatT ?? 0, 2); crowd.idleT = 0; } // (only the waiter talks over the order)
            if (r.wait > 0) r.wait -= dt;
            const there = !waiter.route.length;
            if (r.phase === 'arrive' && there && view.t >= 1) r.ask();
            else if (r.phase === 'reply' && r.wait <= 0) { r.say(r.reply); r.phase = 'said'; r.wait = readTime(r.reply); r.progress.value = r.next.sentBack ? 0 : r.order.step; }
            else if (r.phase === 'said' && r.wait <= 0) {
                if (r.next.sentBack) { r.say(WAITER.sentBack); r.phase = 'away'; r.wait = readTime(WAITER.sentBack); r.status.textContent = 'Three for three. He leaves you the menu.'; }
                else if (r.next.done) { r.verdict = verdict(r.order); r.phase = 'fetch'; r.wait = 0; r.talk.replaceChildren(); r.status.textContent = r.verdict.slow ? 'He goes for the order, in no hurry at all.' : 'He goes for the order.'; waiter.go([REST, CORNER, DOOR], () => { waiter.face = Math.atan2(f.nx, f.nz); waiter.say('talk', 1.2 + r.verdict.wait); r.wait = r.verdict.wait; r.phase = 'kitchen'; }); }
                else r.ask();
            }
            else if (r.phase === 'away' && r.wait <= 0 && there) { if (Math.hypot(waiter.x - REST[0], waiter.z - REST[1]) > .2) { waiter.go([REST], () => { waiter.face = Math.atan2(f.nx, f.nz); }); r.wait = 4.5; } else { r.phase = 'arrive'; r.again = true; r.status.textContent = 'He is coming back. Second try.'; waiter.go([SIDE], () => waiter.lookAt(seat.x, seat.z)); } }
            else if (r.phase === 'kitchen' && r.wait <= 0) { r.phase = 'bring'; waiter.go([CORNER, REST, SIDE], () => { waiter.lookAt(seat.x, seat.z); r.say(WAITER.serve); r.phase = 'eat'; r.intro = .5; r.busy = false; r.button.style.display = ''; r.button.textContent = MEAL[0].label + (touch() ? '' : ' (E)'); r.status.textContent = 'Hot from the grill. Mustard on the side.'; meal.reset(); r.ui.classList.add('ot-eating'); props.root.visible = true; s.camera.add(props.root); }); }
            // the plate and the mug
            if (['eat', 'bye'].includes(r.phase)) {
                r.intro = Math.max(0, (r.intro ?? 0) - dt); let u = 0; const step = MEAL[Math.min(r.meal, MEAL.length - 1)];
                if (r.anim) { r.t += dt; u = Math.min(1, r.t / step.time);
                    if (step.toast && !r.toasted && u > .2) { r.toasted = true; answerToast(s); tableSays(s, WAITER.toast, ''); r.talk.replaceChildren(lineEl('You', WAITER.toast, true), lineEl('The next table', WAITER.toast)); }
                    if (u >= 1) { r.anim = false; r.busy = false; r.meal++; u = 0;
                        if (r.meal === MEAL.length) { r.phase = 'bye'; r.busy = true; r.button.style.display = 'none'; r.say(r.verdict.line); r.wait = readTime(r.verdict.line) + .4; r.status.textContent = 'The mici are gone and so is the halbă. A little bread is left.'; }
                        else { r.status.textContent = `${step.done}`; r.button.textContent = MEAL[r.meal].label + (touch() ? '' : ' (E)'); } } }
                steadyHeld(props.root, s.camera, .3 * (1 - smooth(1 - r.intro / .5)));
                meal.pose(s, dt, r.anim ? step : null, r.meal ? MEAL[r.meal - 1] : SERVED, r.anim ? r.t : 0, r.meal >= MEAL.length);
                r.progress.value = EXCHANGES.length + Math.min(MEAL.length, r.meal + u);
                if (r.phase === 'bye' && r.wait <= 0) { served = r.verdict; flow.complete(); return; }
            }
        },
        cancel(_s, reason) { if (reason === 'leave' || reason === 'escape') waiterSays(_s, WAITER.leave); stand(_s); },
        complete(_s) { const v = served; stand(_s); bucActivity(_s, SPOT, 'caru-mici', '🍺 Să vă fie de bine!', v.local === EXCHANGES.length ? 'Four mici, mustard and a halbă at Caru’ cu Bere, ordered like a local.' : 'Four mici, mustard and a halbă at Caru’ cu Bere. The plate is empty; the waiter has opinions.'); },
    });
    const [ix, iz] = P((seat.x - f.x) * tx + (seat.z - f.z) * tz, terrace.depth + .85);
    ctx.interactables.push({ x: ix, z: iz, y: g.heightAt(ix, iz), r: 2.3, source: terrace.source, activity: 'caru-mici', label: 'Patru mici și o halbă · sit down at Caru’ cu Bere',
        cond: () => !flow.active && !ctx.extras.venueActivities?.active, use: (s) => start(s) });
    onActivityCancel(ctx, () => { if (!flow.active) sendHome(); });
    return { waiter, seat, answerToast, table: T, neighbour: N, spots: { REST, SIDE, CORNER, DOOR }, point: { x: ix, z: iz }, props, flow, get served() { return served; } };
}

// ---------------------------------------------------------------------------- B · Cărturești Carusel
/**
 * @param ctx the Old Town scene context
 * @param carusel what buildCarusel returned after finishInterior(): the door (`front`), the source footprint and the
 *  authored interior (levels, inner wall line, local frame)
 */
export function buildCaruselErrand(ctx, carusel) {
    const I = carusel.interior, F = carusel.front, k = propKit(), floorY = I.floorY;
    const [ox, oz] = I.P(0, 0), [rx, rz] = I.P(1, 0), [sx, sz] = I.P(0, 1), R = [rx - ox, rz - oz], S = [sx - ox, sz - oz];
    const local = (x, z) => ({ r: (x - ox) * R[0] + (z - oz) * R[1], s: (x - ox) * S[0] + (z - oz) * S[1] });
    const door = local(F.x, F.z), into = -Math.sign(door.s), rightSign = into < 0 ? 1 : -1; // (+r is on the right when you walk in toward −s)
    // the bookseller stands just inside the door, to the side that is clear
    let at = null;
    for (const side of [1, -1, 1.4, -1.4]) { const x = F.x - F.nx * 2.7 - F.nz * 1.5 * side, z = F.z - F.nz * 2.7 + F.nx * 1.5 * side; if (!collide(ctx.colliders, x, z, .45, floorY + .3)) { at = { x, z }; break; } }
    if (!at) return null;
    const meet = { x: F.x - F.nx * 1.7, z: F.z - F.nz * 1.7 };
    const seller = figure(ctx, 'carusel-bookseller-fictional', { top: '#2f5a55', bottom: '#26272c', skin: '#d8b598', hair: '#5a3b2a', acc: '#e9e2d0', flags: 0 }, { x: at.x, z: at.z, y: floorY, face: Math.atan2(at.x - meet.x, at.z - meet.z) });
    ctx.circle(at.x, at.z, .28, 1.8, { y: floorY, y0: floorY, y1: floorY + 1.8 });
    const says = speaker(seller.mouth), queue = []; let queueT = 0;
    // the three covers: parked out of sight until the bookseller names one, then stood cover out on a shelf
    const shelf = new THREE.Group(); shelf.name = 'carusel-three-classics'; shelf.visible = false; ctx.add(shelf);
    const ledge = new THREE.MeshStandardMaterial({ color: '#f4f2eb', roughness: .7 }), glow = new THREE.MeshBasicMaterial({ color: '#ffd98a', transparent: true, opacity: .5, depthWrite: false, toneMapped: false });
    const stands = CLASSICS.map((book) => { const g = new THREE.Group(); const m = bookMesh(book, k); m.position.set(0, .135, .03); m.rotation.x = -.14; g.add(m);
        const l = new THREE.Mesh(new THREE.BoxGeometry(.3, .018, .09), ledge); l.position.set(0, 0, .035); g.add(l);
        const halo = new THREE.Mesh(new THREE.PlaneGeometry(.26, .34), glow); halo.position.set(0, .14, .004); halo.userData.noAudit = true; g.add(halo);
        shelf.add(g); return { book, g, mesh: m, point: { x: 0, z: 0, y: 0 } }; });
    const held = new THREE.Group(); held.name = 'held-carusel-book'; held.visible = false; const parking = new THREE.Group(); parking.name = 'carusel-held-props'; parking.add(held); ctx.add(parking);
    const inHandBook = new THREE.Group(), bookHands = makeHeldHands(); held.add(inHandBook, bookHands.mesh); // (the book, and the player's own hand on its edge)
    const inHand = CLASSICS.map((book) => { const m = bookMesh(book, k); m.visible = false; inHandBook.add(m); return m; });
    (ctx.extras.sceneCleanups ||= []).push(() => { chip?.remove(); if (held.parent !== parking) { held.removeFromParent(); disposeTree(held); } });
    /** three neighbouring bays of the long wall on one side of a gallery, clear of the stair end */
    function bays(level, side) {
        const want = (side === 'right' ? 1 : -1) * rightSign, inner = I.inner, yl = floorY + I.levels[level]; let best = null;
        for (let i = 0; i < inner.length; i++) {
            const a = inner[i], c = inner[(i + 1) % inner.length], L = Math.hypot(c[0] - a[0], c[1] - a[1]); if (L < 6) continue;
            const mid = local((a[0] + c[0]) / 2, (a[1] + c[1]) / 2); if (Math.sign(mid.r) !== want || Math.abs(mid.r) < 4) continue;
            const ex = (c[0] - a[0]) / L, ez = (c[1] - a[1]) / L; let nx = -ez, nz = ex; if ((ox - a[0]) * nx + (oz - a[1]) * nz < 0) { nx = -nx; nz = -nz; }
            const list = []; for (let u = .35 + .7; u < L - .7; u += 1.4) { const x = a[0] + ex * u, z = a[1] + ez * u, q = local(x, z); if (q.s > -4.5 && q.s < 9.5) list.push({ x, z, s: q.s }); }
            if (list.length >= 3 && (!best || list.length > best.list.length)) best = { list, nx, nz };
        }
        if (!best) return null;
        best.list.sort((p, q) => p.s - q.s); const n = best.list.length, first = Math.max(0, Math.min(n - 3, Math.round((n - 3) * [.5, .5, .85, .15][level])));
        return { y: yl, nx: best.nx, nz: best.nz, at: best.list.slice(first, first + 3) };
    }
    let errand = null, last = null, chip = null, session = null;
    const showChip = (s) => { chip?.remove(); chip = null; if (!errand) return; css(); const b = bookById(errand.book); chip = el('div', 'ot-chip');
        const mine = errand.held ? bookById(errand.held) : null;
        chip.append(mine ? `📖 In your hand: „${mine.title}” · ${mine.author}` : `📖 „${b.title}” · ${b.author}`, el('small', '', mine ? 'Take it down to the bookseller by the door.' : `${errand.hint[1]} The stairs are at the back.`)); s.ui.el.append(chip); };
    const place = () => { const B = bays(errand.level, errand.side); if (!B) return false;
        errand.order.forEach((id, i) => { const st = stands.find((q) => q.book.id === id), p = B.at[i]; st.g.position.set(p.x + B.nx * .37, B.y + 1.345, p.z + B.nz * .37); st.g.rotation.y = Math.atan2(B.nx, B.nz); st.g.visible = true; st.mesh.visible = true;
            st.point = { x: p.x + B.nx * 1.15, z: p.z + B.nz * 1.15, y: B.y }; });
        shelf.visible = true; return true; };
    const holding = (s) => { const id = errand?.held; held.visible = !!id; inHand.forEach((m, i) => { m.visible = CLASSICS[i].id === id; }); for (const st of stands) st.mesh.visible = st.book.id !== id; if (id) s.camera.add(held); else parking.add(held); };
    const reset = (s) => { errand = null; shelf.visible = false; held.visible = false; parking.add(held); chip?.remove(); chip = null; void s; };
    const talk = (s, ...lines) => { queue.length = 0; queue.push(...lines); queueT = 0; session = s; };
    const sellerIt = { x: meet.x, z: meet.z, y: floorY, r: 2.6, activity: 'carusel-book', tourActivityIds: ['carusel-book'], source: 'n3355049764',
        label: () => (!errand ? 'Căutați ceva anume? · ask the Carusel bookseller for a classic' : errand.held ? `Hand „${bookById(errand.held).title}” to the bookseller` : 'Ask the bookseller again'),
        cond: (s) => !ctx.extras.participation?.active && !ctx.extras.venueActivities?.active,
        use(s) {
            if (!errand) { errand = newErrand(Math.random, last); if (!place()) { errand = null; return; } const b = bookById(errand.book);
                talk(s, last ? SELLER.another : SELLER.greet, errand.ask, SELLER.stairs); showChip(s); s.ui.toast(`📖 „${b.title}” · ${b.author}`, `${errand.hint[1]} Bring it down to the bookseller.`); return; }
            const res = handOver(errand);
            if (res.result === 'empty') { talk(s, res.line); return; }
            if (res.result === 'wrong') { talk(s, res.line); holding(s); showChip(s); s.ui.toast('Not that one', `She keeps "${res.book.title}" and sends you back up for "${bookById(errand.book).title}".`); return; }
            const tries = errand.tries; last = errand.book; talk(s, res.line); errand.held = null; holding(s); reset(s);
            bucActivity(s, SPOT, 'carusel-book', '📚 Bună alegere', `"${res.book.title}" by ${res.book.author}, found in the Carusel galleries and carried down to the bookseller${tries ? `, on try ${tries + 1}` : ''}.`);
        } };
    ctx.interactables.push(sellerIt);
    stands.forEach((st) => ctx.interactables.push({ offer: false, kind: 'step', get x() { return st.point.x; }, get z() { return st.point.z; }, get y() { return st.point.y; }, r: .95,
        label: () => `Take „${st.book.title}” · ${st.book.author}`,
        cond: (s) => !!errand && errand.held !== st.book.id && Math.abs(s.position.y - st.point.y) < 1.2 && !ctx.extras.participation?.active,
        use(s) { const res = take(errand, st.book.id); holding(s); showChip(s); s.ui.toast(`📖 „${res.book.title}” · ${res.book.author}`, `${res.book.about} In your hand: take it down to the bookseller.`); } }));
    onActivityCancel(ctx, (reason) => { if (['teleport', 'exit'].includes(reason) && errand) reset(session); });
    ctx.onUpdate((dt, s) => {
        session = s; seller.update(dt);
        const p = s.position, d = Math.hypot(p.x - seller.x, p.z - seller.z), near = d < 7 && Math.abs(p.y - floorY) < 1.5, to = Math.atan2(seller.x - p.x, seller.z - p.z);
        seller.head = near ? Math.max(-1, Math.min(1, Math.atan2(Math.sin(to - seller.yaw), Math.cos(to - seller.yaw)))) : 0;
        if (queue.length) { queueT -= dt; if (queueT <= 0) { const line = queue.shift(); says(s, line); seller.say('talk', readTime(line)); queueT = readTime(line) + .2; } }
        if (errand) {
            if (Math.hypot(p.x - ox, p.z - oz) > 60) { reset(s); s.ui.toast('The book went back to its shelf', 'The bookseller is still by the door of Cărturești Carusel.'); return; }
            if (errand.held) { const narrow = s.camera.aspect < .75 ? .6 : 1; inHandBook.position.set(.24 * narrow, -.3 + Math.sin(s.t * 1.7) * .004, -.56); inHandBook.rotation.set(.18, -.42, .05); bookHands.hold(1, inHandBook, BOOK_GRIP); bookHands.rest(0); bookHands.write(); }
            const t = .5 + .5 * Math.sin(s.t * 3); glow.opacity = .25 + .35 * t;
        }
    });
    return { seller, meet, interactable: sellerIt, stands, bays, frame: { P: I.P, rightSign, floorY, levels: I.levels }, get errand() { return errand; }, get chip() { return chip; }, reset: () => reset(session) };
}
