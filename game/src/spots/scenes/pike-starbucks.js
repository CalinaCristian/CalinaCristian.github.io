// The line at the Original Starbucks, 1912 Pike Place (owner, 2026-11-15: "in pike place we should have an activity for
// drinking a coffee at first starbucks"). People come for the store itself, so the activity is the line the scene already
// draws: join its end, shuffle forward three times while the people ahead talk, give a name at the door, and get the cup
// back with another name on it. Dates and sources: game/research/activities.md → Pike Place (the store opened in 1971 at
// 2000 Western Avenue and moved here in 1976). No opening hours are tagged in OSM (n2397461017) and none could be read
// from the store, so the line is offered at any hour. Position: the storefront buildStarbucks draws; the line is the
// scene's own queue (`sb.line`, front at the door). Line logic and the lines spoken: ../coffee-queue.js.
import * as THREE from '../../../vendor/three.module.min.js';
import { canvas, canvasTexture } from '../kit.js';
import { activityFlow } from '../participation.js';
import { seaActivity } from './sea-common.js';
import { offerNames, wrongName, overhear, queueBatches } from '../coffee-queue.js';
import { castPeople, yawToward } from '../spot-cast.js';
import { makeHeldHands } from '../../first-person-hands.js';
import { makeSteam, makeCrumbs, sipPose, pulse, headNod, steadyHeld, smooth } from '../eat-drink.js';

/** where the right hand closes round the cup's sleeve (makeHeldHands.hold) */
const CUP_GRIP = { y: .03, r: .046, turn: .8 };
const SPACING = 0.85, SHUFFLE = 0.9; // metres between people in the line; how fast it shuffles, m/s

function cupProp() {
    const root = new THREE.Group(); root.name = 'held-starbucks-cup'; root.visible = false;
    const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .7, ...o }), add = (g, m, x, y, z) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.frustumCulled = false; cup.add(o); return o; };
    const cup = new THREE.Group(), hands = makeHeldHands(); root.add(cup, hands.mesh); // (the player's own hand round the cup: first-person-hands.js)
    add(new THREE.CylinderGeometry(.045, .034, .14, 20), M('#f2eee6'), 0, .03, 0);                      // the paper cup
    add(new THREE.CylinderGeometry(.0465, .044, .045, 20), M('#7a5230', { roughness: .85 }), 0, .03, 0); // the brown sleeve
    add(new THREE.CylinderGeometry(.049, .047, .016, 20), M('#ece9e2', { roughness: .4 }), 0, .107, 0);  // lid
    // the name in marker pen on the paper above the sleeve, on the side turned to the drinker
    const cv = canvas(256, 110), tex = canvasTexture(cv, { mips: false });
    const label = add(new THREE.PlaneGeometry(.07, .03), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }), 0, .078, .0465); label.renderOrder = 3;
    const write = (name) => { const c = cv.getContext('2d'); c.clearRect(0, 0, 256, 110); c.fillStyle = '#1d1a17'; c.textAlign = 'center'; c.textBaseline = 'middle';
        let px = 84; do { c.font = `italic 700 ${px}px "Comic Sans MS", "Segoe Print", cursive`; px -= 4; } while (c.measureText(name).width > 240 && px > 20);
        c.save(); c.translate(128, 58); c.rotate(-.05); c.fillText(name, 0, 0); c.restore(); tex.needsUpdate = true; };
    add(new THREE.CylinderGeometry(.006, .006, .003, 8), M('#3b2a1c'), 0, .1155, .03);                    // the sip hole, on the drinker's side
    const steam = makeSteam(root, { count: 4, size: .011 }), bits = makeCrumbs(root, { max: 4 });
    return { root, cup, hands, steam, bits, write };
}

/** (x, z): the storefront (buildStarbucks); (fx, fz): unit vector from the shop out to Pike Place; line: the queue, front first */
export function addStarbucksCoffee(ctx, { x, z, fx, fz, line }) {
    const flow = activityFlow(ctx), prop = cupProp(), parking = new THREE.Group(); parking.name = 'starbucks-cup-parking'; parking.visible = false; ctx.add(parking); parking.add(prop.root);
    const L = Math.hypot(line[1][0] - line[0][0], line[1][1] - line[0][1]) || 1, qx = (line[1][0] - line[0][0]) / L, qz = (line[1][1] - line[0][1]) / L;
    const slot = (k) => ({ x: line[0][0] + qx * k * SPACING, z: line[0][1] + qz * k * SPACING });
    const door = { x: x - fx * .9, z: z - fz * .9 };
    // The barista who takes the names stands by the door, on the side away from the line (a fictional person). At the
    // door the visitor steps back from the storefront, so the door, a window and the barista are in view, not the wall.
    const away = Math.sign((fz * qx - fx * qz) || 1), sx = -fz * away, sz = fx * away; // along the front, away from the line
    const baristaAt = { x: x + fx * .6 + sx * 1.25, z: z + fz * .6 + sz * 1.25 }, viewAt = { x: x + fx * 2.9 - sx * .5, z: z + fz * 2.9 - sz * .5 };
    const viewTo = { x: x + sx * .7, z: z + sz * .7 }, viewHeading = Math.atan2(-(viewTo.x - viewAt.x), -(viewTo.z - viewAt.z));
    const barista = castPeople(ctx, [{ x: baristaAt.x, y: ctx.ground.heightAt(baristaAt.x, baristaAt.z), z: baristaAt.z, yaw: yawToward(baristaAt, { x: x + fx * 3 + qx * 3, z: z + fz * 3 + qz * 3 }), pose: 'stand',
        dress: { top: '#1f3d33', bottom: '#1c1d20', skin: '#c9a182', hair: '#2a211c', acc: '#1f3d33' } }], { name: 'starbucks-barista-fictional' });
    const doorHead = barista.mouth(0);
    const inside = (p) => (p.x - x) * fx + (p.z - z) * fz < -.45; // past the storefront: out of sight
    // ---- the people in the line: the crowd's own queue, walked by this module once somebody joins it
    let peds = null, order = [], entering = [], toEnter = 0, enterCd = 0, dirty = false, checkT = 0;
    const find = (s) => { if (!peds && s.spot.crowd) { peds = s.spot.crowd.peds.filter((p) => p.act === 'queue' && p.group?.line === line && !p.hidden); order = [...peds]; } return peds; };
    const walk = (p, to, dt) => { // one step of a person towards a point at shuffling pace; true once there
        const dx = to.x - p.x, dz = to.z - p.z, d = Math.hypot(dx, dz);
        if (d < .03) { p.speed = 0; return true; }
        const st = Math.min(d, SHUFFLE * dt); p.x += dx / d * st; p.z += dz / d * st; p.speed = SHUFFLE; p.phase += dt * SHUFFLE * 4.6; p.yaw = p.tyaw = Math.atan2(dx, dz);
        return false;
    };
    const faceDoor = Math.atan2(-qx, -qz);
    /** move the line one frame; → true while anybody is still walking */
    const moveLine = (dt) => {
        let moving = false; enterCd -= dt;
        if (toEnter > 0 && enterCd <= 0 && order.length && Math.hypot(order[0].x - slot(0).x, order[0].z - slot(0).z) < .1) { entering.push(order.shift()); toEnter--; enterCd = .7; }
        for (let i = entering.length - 1; i >= 0; i--) { const p = entering[i]; walk(p, door, dt); moving = true; if (inside(p)) { p.hidden = true; p.speed = 0; entering.splice(i, 1); } }
        order.forEach((p, k) => { if (!walk(p, slot(k), dt)) moving = true; else p.yaw = p.tyaw = faceDoor; });
        return moving || toEnter > 0;
    };
    const tail = slot(11), it = { x: tail.x, z: tail.z, y: ctx.ground.heightAt(tail.x, tail.z), r: 2.4, source: 'n2397461017', activity: 'starbucks-coffee', tourActivityIds: ['starbucks-coffee'],
        label: 'Join the line at the first Starbucks', cond: () => !flow.active, use: (s) => begin(s) };
    ctx.interactables.push(it);
    const placeTail = () => { const t = slot(order.length + (peds ? 0 : 11)); it.x = t.x + qx * .5; it.z = t.z + qz * .5; };
    placeTail();
    const say = (s, at, text) => { const b = s.ui.bubbles?.say(at, text, '', 'friendly'); if (b) b.dataset.prio = '1'; }; // (ahead of the street's chatter)
    const head = (s, p) => s.spot.crowd._headRef(p);

    function begin(s) {
        find(s);
        const names = offerNames(), talk = overhear(), batches = queueBatches(order.length), picks = []; let cupName = '';
        const glide = (dt, to, heading) => { // the visitor's own shuffle: same pace as the line, no jump
            const c = s.ctl, dx = to.x - c.x, dz = to.z - c.z, d = Math.hypot(dx, dz), st = Math.min(d, 1.3 * dt);
            if (d > .02) { c.x += dx / d * st; c.z += dz / d * st; c.y = s.spot.ground.groundAt(c.x, c.z, c.y + .5); }
            if (heading !== undefined) { const a = Math.atan2(Math.sin(heading - c.heading), Math.cos(heading - c.heading)); c.heading += a * Math.min(1, dt * 4); }
            c.place?.(); return d <= .02;
        };
        const SIP_TIME = 1.5, LID = { y: .115, r: .049 };
        const pose = (r, u, dt = 0) => {
            const sip = r.phase === 'sip' && r.anim, show = r.phase === 'call' ? smooth(r.t / .5) : 1, narrow = s.camera.aspect < .75, X = narrow ? .09 : .16, Y = -.34, Z = -.62;
            steadyHeld(prop.root, s.camera); prop.bits.update(dt); let nod = 0, hot = r.sips < 2 ? 1 - .45 * r.sips : 0, blowing = 0;
            // handed over: it comes up for a look at the name, and stays in the hand
            prop.cup.position.set(X - (r.phase === 'call' ? .16 * show : 0), Y + (r.phase === 'call' ? .2 * show : 0), Z + (r.phase === 'call' ? .2 * show : 0)); prop.cup.rotation.set(0, 0, 0);
            if (sip && !r.sips) { // the first: up to the lips, too hot, away again and a breath over the lid, then a careful sip
                const test = u < .34, v = test ? u / .34 : (u - .34) / .66;
                if (test) { sipPose(prop.cup, v, X, Y, Z, LID.y, LID.r, .5, .5, .62, .02); prop.cup.position.x += Math.sin(v * 50) * .004 * pulse(v, .5, .8); nod = .6 * pulse(v, .5, .8, .3); }
                else { sipPose(prop.cup, v, X, Y, Z, LID.y, LID.r, .72, .4, .72, .02); nod = -.5 * pulse(v, .4, .76); }
                blowing = pulse(u, .26, .46, .3);
            } else if (sip) { // the last of it: tipped right back, the cup comes down light
                sipPose(prop.cup, u, X, Y, Z, LID.y, LID.r, 1.34 + .05 * Math.sin(u * 45) * pulse(u, .5, .7), .42, .72, .02); nod = -pulse(u, .4, .76); if (u > .6) hot = 0;
                if (!r.dripped && u > .8) { r.dripped = true; prop.bits.burst(prop.cup.position.x, prop.cup.position.y + .1, prop.cup.position.z + .04, 1, '#3b2a1c', .03, .004); }
            }
            prop.hands.hold(1, prop.cup, CUP_GRIP); prop.hands.rest(0); prop.hands.write();
            prop.root.visible = r.phase === 'call' || r.phase === 'sip';
            const up = prop.cup.rotation.x, cy = Math.cos(up), sy = Math.sin(up); // (the steam leaves by the sip hole)
            prop.steam.update(dt, prop.cup.position.x, prop.cup.position.y + LID.y * cy - .03 * sy, prop.cup.position.z + LID.y * sy + .03 * cy, prop.root.visible ? hot : 0, blowing);
            headNod(s.camera, nod);
        };
        const put = () => { headNod(s.camera, 0); prop.steam.hide(); prop.bits.clear(); prop.root.visible = false; parking.add(prop.root); };
        const toName = (r) => {
            r.phase = 'name'; r.busy = false; r.button.hidden = true;
            r.status.textContent = 'You are at the door. “Name for the cup?”'; say(s, doorHead, 'Name for the cup?'); barista.set(0, { pose: 'talk', yaw: yawToward(baristaAt, viewAt) });
            names.forEach((n, i) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.name = n; b.textContent = `${i + 1} · ${n}`; b.onclick = () => choose(r, n); r.button.before(b); picks.push(b); });
        };
        const choose = (r, n) => {
            if (r.phase !== 'name') return;
            for (const b of picks) b.remove(); picks.length = 0;
            r.given = n; r.wrong = cupName = wrongName(n); prop.write(r.wrong); r.phase = 'call'; r.t = 0; r.busy = true; r.button.hidden = false; r.button.textContent = 'First sip (E)';
            say(s, doorHead, `Pike Place Roast for… ${r.wrong}?`); s.sound.play('calls', .6); barista.set(0, { pose: 'wave' });
            r.status.textContent = `You said “${n}”. The cup says “${r.wrong}”. Close enough: it is yours.`;
        };
        flow.begin(s, {
            title: '☕ Original Starbucks · the line', action: 'Shuffle forward (E)',
            help: 'The first Starbucks has been at 1912 Pike Place since 1976, and the line is part of the visit. Shuffle forward with it, listen to the people ahead, give a name at the door, then drink what you are handed. Look around while you wait; Leave or Esc gives up your place.',
            key(e, r) { if (r.phase !== 'name' || e.type !== 'keydown') return false; const m = /^(?:Digit|Numpad)([1-4])$/.exec(e.code); if (!m || !names[m[1] - 1]) return false; choose(r, names[m[1] - 1]); return true; },
            started(_s, r) {
                for (const p of peds || []) p.driven = true;
                dirty = true; r.phase = 'join'; r.step = 0; r.t = 0; r.sips = 0; r.anim = false; r.busy = true; r.progress.max = 6;
                r.status.textContent = order.length ? `${order.length} ${order.length === 1 ? 'person' : 'people'} ahead of you. The line moves in small bursts.` : 'Nobody in line. Enjoy it: this does not happen twice.';
                s.camera.add(prop.root); pose(r, 0);
            },
            actioned(_s, r) {
                if (r.busy) return;
                if (r.phase === 'wait' || r.phase === 'listen') { r.phase = 'shuffle'; r.busy = true; toEnter = batches[r.step]; enterCd = 0; r.t = 0; r.status.textContent = 'The door takes a few more in. Everybody shuffles.'; }
                else if (r.phase === 'sip') { r.anim = true; r.t = 0; r.busy = true; r.dripped = false; r.status.textContent = r.sips ? 'The last of it, looking down Pike Place…' : 'Careful, it is hot…'; }
            },
            update(dt, _s, r) {
                r.clock = (r.clock || 0) + dt; r.t += dt; let u = 0;
                const moving = moveLine(dt), mine = slot(order.length + entering.length + (order.length + entering.length ? .4 : 0)); // (a step back from the person ahead)
                // standing still, the two people right ahead talk (bubbles over their heads, then quoted in the panel)
                const listen = () => { r.busy = false; if (!order.length || r.step >= 3) { r.phase = 'door'; return; } r.phase = 'listen'; r.t = 0; r.said = 0; r.status.textContent = `${order.length} ${order.length === 1 ? 'person' : 'people'} ahead of you. The line moves in small bursts.`; };
                if (r.phase === 'join') { if (glide(dt, mine, Math.atan2(qx, qz)) && !moving) listen(); }
                else if (r.phase === 'shuffle') { if (glide(dt, mine) && !moving && r.t > 1) { r.step++; listen(); } }
                else if (r.phase === 'listen') {
                    const pair = talk[r.step];
                    if (pair && r.said < 2 && r.t > .6 + r.said * 2.4) { const who = order.length > 1 ? order[order.length - 2 + r.said] : order[0]; say(s, head(s, who), pair[r.said]); r.said++; }
                    if (r.t > 5.2) { r.phase = 'wait'; if (pair) r.status.textContent = `${order.length} ahead. Overheard: “${pair[0]}” — “${pair[1]}”`; }
                }
                if (r.phase === 'door') { r.phase = 'turn'; r.t = 0; r.busy = true; r.status.textContent = 'The door. Your turn.'; }
                else if (r.phase === 'turn') { const there = glide(dt, viewAt, viewHeading); if (there && r.t > 1.1) toName(r); } // a step back from the door, facing the shop front and the barista
                if (r.phase === 'name' || r.phase === 'call' || r.phase === 'sip') glide(dt, viewAt, viewHeading);
                if (r.phase === 'call') { if (r.t > 2.6) { r.phase = 'sip'; r.busy = false; barista.set(0, { pose: 'stand' }); } }
                else if (r.phase === 'sip' && r.anim) { u = Math.min(1, r.t / SIP_TIME);
                    if (u >= 1) { r.anim = false; r.busy = false; r.sips++; u = 0;
                        if (r.sips === 2) { flow.complete(); return; }
                        r.status.textContent = `Roasty. “${r.wrong}” suits you.`; r.button.textContent = 'Finish the coffee (E)'; } }
                pose(r, u, dt); r.progress.value = Math.min(3, r.step) + (r.phase === 'call' || r.phase === 'sip' ? 1 : 0) + r.sips + u * (r.phase === 'sip' ? 1 : 0);
            },
            cancel(s2, reason) { barista.set(0, { pose: 'stand' }); for (const b of picks) b.remove(); toEnter = 0; put(); if (reason === 'leave' || reason === 'escape') s2.ui.toast('☕ You left the line', 'Your place is gone. The end of the line is where it always is.'); },
            complete(s2) { barista.set(0, { pose: 'stand' }); put(); seaActivity(s2, 'starbucks-coffee', 'pike-place', '☕ Where it all started', `You stood in the line at 1912 Pike Place, the first Starbucks' address since 1976, and drank a coffee made out to “${cupName}”.`); },
        });
    }
    // The line keeps shuffling to its places after the visitor leaves it, and forms again once nobody is looking:
    // more than 30 m away with the door behind the camera.
    ctx.onUpdate((dt, s) => {
        if (!find(s)) return;
        if (!flow.active && dirty) {
            moveLine(dt);
            if ((checkT -= dt) <= 0) { checkT = 1; const c = s.camera, e = c.getWorldPosition(new THREE.Vector3()), f = c.getWorldDirection(new THREE.Vector3()), dx = x - e.x, dz = z - e.z, d = Math.hypot(dx, dz);
                if (d > 30 && (dx * f.x + dz * f.z) / d < .2) { for (const p of peds) { p.x = p.home.x; p.z = p.home.z; p.yaw = p.tyaw = p.home.yaw; p.hidden = false; p.driven = false; p.speed = 0; } order = [...peds]; entering = []; toEnter = 0; dirty = false; } }
        }
        placeTail();
    });
    ctx.extras.starbucksLine = { get ahead() { return order.length; }, get inside() { return peds ? peds.filter((p) => p.hidden).length : 0; }, get dirty() { return dirty; }, door, slot };
    return it;
}
