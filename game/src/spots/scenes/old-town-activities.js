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

const SPOT = 'old-town-lipscani';
const CSS = `.sp-participation.ot-talk{width:min(430px,calc(100vw - 32px));max-height:calc(100vh - 124px);overflow:auto}
.ot-line{margin:6px 0;padding:7px 10px;border-radius:9px;background:#0f151b;border-left:3px solid #cdb16b}.ot-line.you{border-left-color:#7fb4d8}.ot-line b{display:block;font:600 11px system-ui;letter-spacing:.04em;text-transform:uppercase;color:#cdb16b}.ot-line.you b{color:#9cc7e4}.ot-line span{display:block;font:600 15px/1.35 Georgia,serif}.ot-line small{display:block;color:#c9c5ba;font:italic 13px/1.3 system-ui}
.ot-choices{display:grid;gap:6px;margin:8px 0 2px}.sp-participation .ot-choices button{display:grid;grid-template-columns:auto 1fr;column-gap:9px;text-align:left;background:#26323c;color:#fff;font:600 14px/1.3 Georgia,serif;padding:8px 11px;min-height:48px}.sp-participation .ot-choices button kbd{grid-row:span 2;align-self:center;background:#fbbf24;color:#211b0b;border-radius:6px;padding:1px 7px;font:700 13px system-ui}.sp-participation .ot-choices button small{color:#c9c5ba;font:italic 12.5px/1.25 system-ui}.sp-participation .ot-choices button:disabled{opacity:.45}
.ot-chip{position:absolute;left:50%;bottom:calc(16% + 46px);transform:translateX(-50%);max-width:calc(100vw - 24px);box-sizing:border-box;padding:7px 13px;border-radius:12px;background:rgba(15,18,22,.78);border:1px solid #cdb16b;color:#fff;font:600 13px/1.35 system-ui;text-align:center;pointer-events:none}.ot-chip small{display:block;font:italic 12px system-ui;color:#d6d3c9}
@media(max-height:500px){.sp-participation.ot-talk{width:min(620px,calc(100vw - 24px))}.sp-participation.ot-talk [data-help]{display:none}.ot-choices{grid-template-columns:repeat(3,1fr)}.sp-participation .ot-choices button{grid-template-columns:1fr}.sp-participation .ot-choices button kbd{display:none}.ot-line{margin:4px 0;padding:5px 9px}}`;
const smooth = (v) => { const t = Math.max(0, Math.min(1, v)); return t * t * (3 - 2 * t); };
const bell = (u, rise = .35, fall = .3) => smooth(u / rise) * (1 - smooth((u - (1 - fall)) / fall));
const readTime = (line) => Math.min(4.2, 1.3 + (line[0].length + line[1].length) * .018);
const touch = () => document.body.classList.contains('touch');
/** where the right hand holds the halbă (the outer bar of its handle) and the book (its right edge): makeHeldHands.hold */
const MUG_GRIP = { x: .135, y: .1, r: .012, turn: .45 }, BOOK_GRIP = { x: .068, y: -.05, r: .016, turn: .8 };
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
function mealProps(k) {
    const root = new THREE.Group(); root.name = 'held-mici-and-halba'; root.visible = false;
    // the plate: four mici, a spoon of mustard, two slices of bread
    const plate = new THREE.Group(); root.add(plate); // (on the table in front of the visitor: no hand under it)
    k.cyl(plate, .12, .08, .014, '#f1ede4', 0, .034, 0, 28, { roughness: .32 }); k.cyl(plate, .095, .095, .003, '#e7e2d6', 0, .0425, 0, 28, { roughness: .4 });
    const grilled = k.mat('#6b3f24', { roughness: .85 }), char = k.mat('#3a2114', { roughness: .9 });
    const mici = [0, 1, 2, 3].map((i) => {
        const g = new THREE.Group(); g.position.set(-.048 + i * .03, .058, -.012 + (i % 2) * .008); g.rotation.y = .12 * (i - 1.5); plate.add(g);
        const body = k.mesh(g, new THREE.CapsuleGeometry(.0135, .058, 4, 10), grilled); body.rotation.x = Math.PI / 2;
        for (const z of [-.018, 0, .018]) { const m = k.mesh(g, new THREE.TorusGeometry(.0138, .0016, 4, 10), char, 0, 0, z); m.scale.set(1, 1, .6); }
        g.userData.home = g.position.clone(); return g;
    });
    k.mesh(plate, new THREE.SphereGeometry(.024, 12, 8), k.mat('#d9a520', { roughness: .35 }), .06, .05, .045).scale.set(1.2, .4, 1);
    for (const [x, r] of [[-.06, .3], [-.035, -.2]]) { const b = k.mesh(plate, new THREE.BoxGeometry(.05, .012, .04), k.mat('#e9d7ae', { roughness: .9 }), x, .052, .055); b.rotation.y = r; k.mesh(b, new THREE.BoxGeometry(.054, .008, .044), k.mat('#b98548', { roughness: .9 }), 0, -.008, 0); }
    // the halbă: a half-litre dimpled mug with its handle and a head of foam
    const mug = new THREE.Group(); root.add(mug); const hands = makeHeldHands(); root.add(hands.mesh); // (the player's own hand through the handle)
    k.mesh(mug, new THREE.CylinderGeometry(.068, .062, .17, 18, 1, true), k.mat('#d9ecef', { transparent: true, opacity: .32, roughness: .1, side: THREE.DoubleSide, depthWrite: false }), 0, .1, 0);
    k.cyl(mug, .062, .062, .016, '#c4dbe0', 0, .022, 0, 18);
    for (const side of [-1, 1]) { const h = k.cyl(mug, .011, .011, .085, '#d3e7ea', .092, .1 + side * .045, 0, 8); h.rotation.z = Math.PI / 2; }
    k.cyl(mug, .012, .012, .1, '#d3e7ea', .135, .1, 0, 8);
    const beer = k.cyl(mug, .06, .055, .15, '#d8962a', 0, .095, 0, 18), foam = k.cyl(mug, .061, .061, .03, '#fbf6e8', 0, .18, 0, 18);
    return { root, plate, mici, mug, beer, foam, hands };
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
    const props = mealProps(k), parking = new THREE.Group(); parking.name = 'caru-held-props'; parking.add(props.root); ctx.add(parking);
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
    const stand = (s) => { props.root.visible = false; parking.add(props.root); view.from = null; s?.ctl.place?.(); sendHome(); };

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
        actioned(_s, r) { if (r.phase !== 'eat' || r.anim) return; r.anim = true; r.t = 0; r.busy = true; r.status.textContent = MEAL[r.meal].doing; if (MEAL[r.meal].toast) { r.talk.replaceChildren(lineEl('You', WAITER.toast, true)); } },
        update(dt, _s, r) {
            // the seat: the camera sits down at the free chair, looks at the waiter while he talks and across the table otherwise
            const rig = s.ctl.rig; view.t = Math.min(1, view.t + dt / .9);
            view.goal.copy(['arrive', 'ask', 'reply', 'said', 'bye'].includes(r.phase) ? new THREE.Vector3(waiter.x, y + 1.42, waiter.z) : across); view.aim.lerp(view.goal, Math.min(1, dt * 3));
            if (rig) { const dx = view.aim.x - eye.x, dy = view.aim.y - eye.y, dz = view.aim.z - eye.z, yaw = Math.atan2(-dx, -dz), pitch = Math.atan2(dy, Math.hypot(dx, dz)), q = smooth(view.t);
                if (q < 1 && view.from) { const dyaw = Math.atan2(Math.sin(yaw - view.from.yaw), Math.cos(yaw - view.from.yaw)); rig.position.lerpVectors(view.from.pos, eye, q); rig.rotation.set(view.from.pitch + (pitch - view.from.pitch) * q, view.from.yaw + dyaw * q, 0, 'YXZ'); }
                else { rig.position.copy(eye); rig.rotation.set(pitch, yaw, 0, 'YXZ'); } }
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
            else if (r.phase === 'kitchen' && r.wait <= 0) { r.phase = 'bring'; waiter.go([CORNER, REST, SIDE], () => { waiter.lookAt(seat.x, seat.z); r.say(WAITER.serve); r.phase = 'eat'; r.intro = .5; r.busy = false; r.button.style.display = ''; r.button.textContent = MEAL[0].label + (touch() ? '' : ' (E)'); r.status.textContent = 'Hot from the grill. Mustard on the side.'; props.root.visible = true; s.camera.add(props.root); }); }
            // the plate and the mug
            if (['eat', 'bye'].includes(r.phase)) {
                r.intro = Math.max(0, (r.intro ?? 0) - dt); let u = 0; const step = MEAL[Math.min(r.meal, MEAL.length - 1)], before = r.meal ? MEAL[r.meal - 1] : { eaten: 0, beer: 1 };
                if (r.anim) { r.t += dt; u = Math.min(1, r.t / step.time);
                    if (step.toast && !r.toasted && u > .45) { r.toasted = true; answerToast(s); tableSays(s, WAITER.toast, ''); r.talk.replaceChildren(lineEl('You', WAITER.toast, true), lineEl('The next table', WAITER.toast)); }
                    if (u >= 1) { r.anim = false; r.busy = false; r.meal++; u = 0;
                        if (r.meal === MEAL.length) { r.phase = 'bye'; r.busy = true; r.button.style.display = 'none'; r.say(r.verdict.line); r.wait = readTime(r.verdict.line) + .4; r.status.textContent = 'An empty plate and an empty halbă.'; }
                        else { r.status.textContent = `${step.done}`; r.button.textContent = MEAL[r.meal].label + (touch() ? '' : ' (E)'); } } }
                const eatenFrom = before.eaten, eatenTo = r.anim ? step.eaten : before.eaten;
                const narrow = s.camera.aspect < .75, drinks = r.anim && (step.beer < before.beer || step.toast), bites = eatenTo - eatenFrom, biteSpan = drinks && !step.toast ? .55 : 1;
                props.root.position.y = -.3 * (1 - smooth(1 - r.intro / .5));
                const plateX = narrow ? -.1 : .06, mugX = narrow ? .13 : .38; // (clear of the panel: beside it on a wide screen, under it on a phone)
                props.plate.position.set(plateX, -.4, -.66); props.plate.rotation.set(.34, .1, 0);
                props.mici.forEach((m, i) => { const h = m.userData.home; m.position.copy(h); m.visible = i >= eatenFrom; if (i < eatenFrom) return;
                    if (r.anim && i < eatenTo) { const a = (i - eatenFrom) / bites * biteSpan, w = biteSpan / bites, q = Math.max(0, Math.min(1, (u - a) / w)); if (q >= 1) { m.visible = false; return; } const lift = smooth(q / .7); m.position.set(h.x + (.02 - plateX - h.x) * lift, h.y + .2 * lift + Math.sin(Math.min(1, q / .3) * Math.PI) * .03, h.z + .2 * lift); m.scale.setScalar(q > .7 ? 1 - smooth((q - .7) / .3) * .9 : 1); } else m.scale.setScalar(1); });
                const sip = drinks ? bell(Math.max(0, (u - (bites ? .5 : 0)) / (bites ? .5 : 1))) : 0, level = r.anim ? before.beer + (step.beer - before.beer) * smooth((u - (bites ? .6 : .3)) / .35) : before.beer;
                props.mug.position.set(mugX - (step.toast ? mugX * .5 : mugX - .06) * sip, -.36 + (step.toast && r.anim ? .3 : .25) * sip, -.64 + (step.toast && r.anim ? .06 : .26) * sip); props.mug.rotation.set(step.toast && r.anim ? .1 * sip : 1.1 * sip, 0, step.toast && r.anim ? -.14 * sip : 0);
                props.hands.hold(1, props.mug, MUG_GRIP); props.hands.rest(0); props.hands.write();
                props.beer.visible = level > .02; props.beer.scale.y = Math.max(.001, level); props.beer.position.y = .02 + .075 * level; props.foam.visible = level > .2; props.foam.position.y = .025 + .15 * level;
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
