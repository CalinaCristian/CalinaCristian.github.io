// The Bucharest Christmas Market on Piața Constituției ("Un vin fiert, vă rog"). A documented exception to OSM, which
// does not map a temporary market: it stands only on its real dates (27 November to 27 December) and serves in the hours
// common to every day of the official programme (12-22). Source, and what is not known: game/research/activities.md →
// Palace of the Parliament. The programme gives the dates, the hours, wooden stalls, mulled wine and a 30 m tree; it
// gives no stall plan, so the huts are a generic double row on the empty north-east part of the square, with no vendor
// names, signs or prices. Outside the season nothing of it is drawn, collides or is offered. Mug logic: ../mulled-wine.js.
import * as THREE from '../../../vendor/three.module.min.js';
import { GeoBatch } from '../kit.js';
import { activityFlow } from '../participation.js';
import { bucActivity } from '../buc.js';
import { makeHeldHands } from '../../first-person-hands.js';
import { marketSeason, marketOpen, createMug, MARKET, SIPS } from '../mulled-wine.js';

/** where the left hand closes round the mug's body, its handle on the other side (makeHeldHands.hold) */
const MUG_GRIP = { y: .03, r: .042, turn: .8 };
const HUT = { w: 3.2, d: 2.4, h: 2.25 }, OFF = -1e6, PARK = { x: -160, z: -10 };

function mugProp() {
    const root = new THREE.Group(); root.name = 'held-mulled-wine'; root.visible = false;
    const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .6, ...o }), add = (g, m, x, y, z) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.frustumCulled = false; cup.add(o); return o; };
    const cup = new THREE.Group(), hands = makeHeldHands(); root.add(cup, hands.mesh); // (the player's own hand round the mug: first-person-hands.js)
    add(new THREE.CylinderGeometry(.043, .038, .095, 20), M('#f1ece2', { roughness: .35 }), 0, .03, 0);                    // the mug
    add(new THREE.TorusGeometry(.026, .008, 6, 14), M('#f1ece2', { roughness: .35 }), .05, .03, 0);
    add(new THREE.CylinderGeometry(.038, .038, .004, 20), M('#5a1420', { roughness: .25 }), 0, .074, 0);                   // the wine
    const steam = [0, 1, 2, 3].map(() => add(new THREE.SphereGeometry(.014, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false }), 0, .1, 0));
    return { root, cup, hands, steam };
}

/** (x, z): the west end of the market lane, which runs east; the tree closes it */
export function addChristmasMarket(ctx, { x, z, huts = 8, pitch = 4.5, lane = 6.5 }) {
    const g = ctx.ground, b = new GeoBatch(), root = new THREE.Group(); root.name = 'christmas-market'; root.visible = false; ctx.add(root);
    const colliders = [], bulbs = [], glow = [], collide = (cx, cz, hw, hd, y) => { const c = ctx.box(cx, cz, hw, hd, 0, { y0: OFF, y1: OFF, prop: true }); colliders.push({ c, y0: y - 1, y1: y + 3 }); };
    const serve = { i: 3, side: -1 };
    for (const side of [-1, 1]) for (let i = 0; i < huts; i++) {
        const hx = x + i * pitch, hz = z + side * lane, y = g.heightAt(hx, hz), front = -side, wood = i % 2 ? '#8a5a36' : '#7b4e2e'; // front: the z direction of the lane
        b.box(hx, y, hz, HUT.w, .9, HUT.d, wood, 'wood');                                                    // the counter front and lower walls
        b.box(hx, y + .9, hz - front * (HUT.d / 2 - .06), HUT.w, HUT.h - .9, .12, wood, 'wood');               // back wall
        for (const sd of [-1, 1]) b.box(hx + sd * (HUT.w / 2 - .06), y + .9, hz, .12, HUT.h - .9, HUT.d, wood, 'wood');
        b.box(hx, y + .9, hz + front * (HUT.d / 2 + .12), HUT.w, .06, .5, '#a9764b', 'wood');                  // the counter shelf
        b.box(hx, y + .92, hz - front * .2, HUT.w - .3, .02, HUT.d - .5, '#2a1c14', 'wood');                   // the dark inside
        for (const sd of [-1, 1]) b.boxC(hx, y + HUT.h + .42, hz + sd * .72, HUT.w + .5, .09, 1.75, '#5b2a22', 'paint', 0, sd * .52); // the pitched roof
        for (const sd of [-1, 1]) b.box(hx + sd * (HUT.w / 2 - .06), y + HUT.h, hz, .12, .6, 1.5, wood, 'wood'); // gable ends
        b.box(hx, y + HUT.h - .28, hz + front * (HUT.d / 2 + .02), HUT.w, .26, .05, '#2f5a3a', 'paint');       // a fir garland over the opening
        for (let k = 0; k < 9; k++) bulbs.push([hx - HUT.w / 2 + .2 + k * (HUT.w - .4) / 8, y + HUT.h - .15 - Math.sin(k / 8 * Math.PI) * .07, hz + front * (HUT.d / 2 + .06), k % 3, .6]);
        glow.push([hx, y + 1.55, hz - front * (HUT.d / 2 - .13)]);
        if (side === serve.side && i === serve.i) { // the hut that pours: a pot and a row of mugs on its shelf; open inside for the vendor
            b.cyl(hx - .8, y + .96, hz + front * (HUT.d / 2 + .1), .22, .3, '#9aa0a6', 'metal', 14); b.cyl(hx - .8, y + 1.26, hz + front * (HUT.d / 2 + .1), .2, .02, '#5a1420', 'paint', 14);
            for (let k = 0; k < 4; k++) b.cyl(hx + .25 + k * .22, y + .96, hz + front * (HUT.d / 2 + .14), .05, .1, '#f1ece2', 'paint', 10);
            collide(hx, hz + front * (HUT.d / 2 + .1), HUT.w / 2, .3, y); collide(hx, hz - front * HUT.d / 2, HUT.w / 2, .1, y);
            for (const sd of [-1, 1]) collide(hx + sd * HUT.w / 2, hz, .1, HUT.d / 2, y);
        } else collide(hx, hz + front * .12, HUT.w / 2, HUT.d / 2 + .25, y);
    }
    // the tree that closes the lane: 30 m, as the programme gives it
    const T = { x: x + huts * pitch + 6, z }, ty = g.heightAt(T.x, T.z);
    b.cyl(T.x, ty, T.z, .55, 2.6, '#4a3424', 'wood', 10); b.cyl(T.x, ty, T.z, 2.4, .5, '#7b2a26', 'paint', 16);
    for (let i = 0; i < 6; i++) { const r = 6.1 - i * .95, y0 = ty + 2 + i * 4.4; b.cyl(T.x, y0, T.z, r, 6, i % 2 ? '#1f4a2c' : '#235232', 'paint', 16, .12);
        for (let k = 0, n = Math.round(r * 13); k < n; k++) { const a = k / n * Math.PI * 2 + i * .7, u = (k * 7 % 10) / 10, rr = r * (1 - u * .86) + .08; bulbs.push([T.x + Math.sin(a) * rr, y0 + u * 6, T.z + Math.cos(a) * rr, k % 3]); } }
    bulbs.push([T.x, ty + 30.2, T.z, 3]);
    colliders.push({ c: ctx.circle(T.x, T.z, 2.6, 30, { y0: OFF, y1: OFF }), y0: ty - 1, y1: ty + 30 });
    root.add(b.build('christmas-market'));
    const lights = new THREE.InstancedMesh(new THREE.SphereGeometry(.07, 6, 4), new THREE.MeshBasicMaterial({ color: '#ffffff' }), bulbs.length); lights.name = 'christmas-lights';
    { const m4 = new THREE.Matrix4(), col = new THREE.Color(), C = ['#ffd58a', '#ff6b5a', '#fff3d6', '#ffe070'];
        bulbs.forEach(([bx, by, bz, k, size = 1], i) => { const sc = k === 3 ? 6 : size; m4.makeScale(sc, sc, sc).setPosition(bx, by, bz); lights.setMatrixAt(i, m4); lights.setColorAt(i, col.set(C[k])); }); }
    root.add(lights);
    // the lit inside of each hut: a warm back panel that glows once the daylight goes
    const lamp = new THREE.MeshStandardMaterial({ color: '#b98654', emissive: '#ffb45e', emissiveIntensity: 0, roughness: .9 });
    const panels = new THREE.InstancedMesh(new THREE.BoxGeometry(HUT.w - .3, 1.2, .02), lamp, glow.length); panels.name = 'christmas-hut-light';
    { const m4 = new THREE.Matrix4(); glow.forEach(([gx, gy, gz], i) => { m4.makeTranslation(gx, gy, gz); panels.setMatrixAt(i, m4); }); }
    root.add(panels);

    // ---- the season switch: drawn, solid and peopled only on the market's dates
    let standing = null, checkT = 0, peds = null;
    const cond = (s) => s._conditions?.() || {};
    const apply = (s) => {
        const c = cond(s), on = marketSeason(c), serving = marketOpen(c);
        if (!peds && s.spot.crowd) peds = s.spot.crowd.peds.filter((p) => p.group?.xmas);
        lamp.emissiveIntensity = (c.hour ?? 12) >= 16.5 || (c.hour ?? 12) < 7.5 ? 1.1 : .12;
        // Hidden people still block the walker (people.js), so out of season they wait inside the palace's solid footprint
        // (unseen and unreachable) and come back to their places when the market does.
        for (const p of peds || []) { if (p._xmasHidden === undefined) p._xmasHidden = !!p.hidden; const hide = p._xmasHidden || !(p.group.xmasVendor ? serving : on);
            if (p.group.xmasVendor) p.sayCd = 1e9; // (the stock vendor calls sell things this hut does not)
            if (hide === p.hidden && p._xmasSet) continue; p._xmasSet = true; p.hidden = hide; p.driven = hide; p.speed = 0;
            if (hide) { p.x = PARK.x; p.z = PARK.z; } else { p.x = p.home.x; p.z = p.home.z; p.yaw = p.tyaw = p.home.yaw; } }
        if (on === standing) return; standing = on; root.visible = on;
        for (const q of colliders) { q.c.y0 = on ? q.y0 : OFF; q.c.y1 = on ? q.y1 : OFF; }
    };
    ctx.onUpdate((dt, s) => { if ((checkT -= dt) <= 0) { checkT = 1; apply(s); } });

    // ---- "Un vin fiert, vă rog"
    const flow = activityFlow(ctx), prop = mugProp(), parking = new THREE.Group(); parking.name = 'mulled-wine-parking'; parking.visible = false; ctx.add(parking); parking.add(prop.root);
    const sx = x + serve.i * pitch, sz = z + serve.side * lane, front = -serve.side, vendorAt = { x: sx, z: sz - front * .1 }, standAt = { x: sx, z: sz + front * (HUT.d / 2 + 1.9) };
    const it = { x: standAt.x, z: standAt.z, y: g.heightAt(standAt.x, standAt.z), r: 2.4, activity: 'vin-fiert', tourActivityIds: ['vin-fiert'], label: 'Order a mulled wine at the Christmas market',
        cond: (s) => marketSeason(cond(s)) && !flow.active, tourAvailable: (s) => marketOpen(cond(s)), use: (s) => begin(s) };
    ctx.interactables.push(it);
    const FEEL = { scalding: 'Steam pours off it: scalding. Blow on it, or wait.', hot: 'Still too hot to drink. One more breath.', right: 'It steams gently: just right.', cool: 'Barely warm now. Drink up.' };

    function begin(s) {
        if (!marketOpen(cond(s))) { s.ui.toast('🍷 The stalls are shut', `The market serves from ${MARKET.open}:00 to ${MARKET.close}:00.`); return; }
        apply(s);
        const vendor = (peds || []).find((p) => p.group.xmasVendor && !p.hidden), head = vendor ? s.spot.crowd._headRef(vendor) : { x: vendorAt.x, y: it.y + 1.7, z: vendorAt.z };
        let last = null; const say = (ro, en) => { last?.remove(); last = s.ui.bubbles?.say(head, ro, en, 'friendly', 'ro'); if (last) last.dataset.prio = '1'; };
        const mug = createMug(), picks = [];
        const glide = (dt) => { const c = s.ctl, dx = standAt.x - c.x, dz = standAt.z - c.z, d = Math.hypot(dx, dz), st = Math.min(d, 1.3 * dt);
            if (d > .02) { c.x += dx / d * st; c.z += dz / d * st; c.y = s.spot.ground.groundAt(c.x, c.z, c.y + .5); }
            const to = Math.atan2(c.x - vendorAt.x, c.z - vendorAt.z), a = Math.atan2(Math.sin(to - c.heading), Math.cos(to - c.heading)); c.heading += a * Math.min(1, dt * 4); c.place?.(); };
        const pose = (r, u) => {
            const lift = Math.sin(Math.min(1, u) * Math.PI), act = r.anim, show = r.phase === 'hand' ? Math.min(1, r.t / .6) : 1;
            prop.cup.position.set(.17 - (act ? .13 * lift : 0), -.36 - (1 - show) * .3 + (act ? (act === 'sip' ? .22 : .16) * lift : 0), -.6 + (act ? .2 * lift : 0));
            prop.cup.rotation.set(act === 'sip' ? .85 * lift : 0, 0, 0); prop.hands.hold(0, prop.cup, MUG_GRIP); prop.hands.rest(1); prop.hands.write(); prop.root.visible = r.phase === 'hand' || r.phase === 'drink';
            const k = Math.max(0, Math.min(1, (mug.temp - 36) / 40));
            prop.steam.forEach((p, i) => { const t = ((r.clock || 0) * (.5 + k * .5) + i / 4) % 1; p.position.set(Math.sin(t * 9 + i) * .014 + (act === 'blow' ? .05 * lift * t : 0), .09 + t * (.07 + .09 * k), -(act === 'blow' ? .08 * lift * t : 0)); p.material.opacity = .42 * k * (1 - t); });
        };
        const status = (r, lead = '') => { r.status.textContent = `${lead}${lead ? ' ' : ''}${FEEL[mug.feel()]}`; };
        const choose = (r, more) => {
            if (r.phase !== 'ask') return; for (const q of picks) q.remove(); picks.length = 0;
            r.phase = 'hand'; r.t = 0; r.busy = true; r.more = more;
            say('Atenție, frige. Toți zic «da, da» și pe urmă se ard.', 'Careful, it is scalding. Everybody says “yes, yes” and then burns their tongue.');
            if (vendor) { vendor.pose = 'point'; vendor.poseT = 1.2; }
            r.status.textContent = more ? 'More cinnamon it is. A mug comes over the counter.' : 'A mug comes over the counter.';
        };
        const blow = (r) => { if (r.phase !== 'drink' || r.busy) return; r.anim = 'blow'; r.t = 0; r.busy = true; mug.blow(); r.status.textContent = 'You blow across the mug…'; };
        flow.begin(s, {
            title: '🍷 Un vin fiert, vă rog · a mulled wine, please', action: 'Order (E)', focus: { x: vendorAt.x, y: it.y + 1.5, z: vendorAt.z },
            help: 'Order at the hut, then drink it the way everybody does: it is served scalding, so blow on it or let the cold air do the work, and sip when the steam calms down. Two burnt sips and you taste nothing for the rest of the evening.',
            key(e, r) { if (e.type !== 'keydown' || e.repeat) return false;
                if (r.phase === 'ask') { const m = /^(?:Digit|Numpad)([12])$/.exec(e.code); if (!m) return false; choose(r, m[1] === '2'); return true; }
                if (r.phase === 'drink' && (e.code === 'KeyB' || e.code === 'Digit1' || e.code === 'Numpad1')) { blow(r); return true; }
                return false; },
            started(_s, r) { r.phase = 'order'; r.t = 0; r.busy = false; r.anim = null; r.progress.max = SIPS; s.camera.add(prop.root); pose(r, 0);
                r.blow = document.createElement('button'); r.blow.type = 'button'; r.blow.dataset.blow = '1'; r.blow.textContent = '1 · Blow on it (B)'; r.blow.hidden = true; r.blow.onclick = () => blow(r); r.button.before(r.blow);
                r.status.textContent = 'The pot steams on the counter. It smells of cloves from here.'; },
            actioned(_s, r) {
                if (r.busy) return;
                if (r.phase === 'order') { r.phase = 'ask'; r.button.hidden = true;
                    r.status.textContent = 'You: “Un vin fiert, vă rog.” (A mulled wine, please.)';
                    say('Cu scorțișoară sau cu mai multă scorțișoară?', 'With cinnamon, or with more cinnamon?');
                    [['Cu scorțișoară', 'with cinnamon'], ['Cu mai multă', 'with more']].forEach(([ro, en], i) => { const q = document.createElement('button'); q.type = 'button'; q.dataset.cinnamon = String(i); q.textContent = `${i + 1} · ${ro} (${en})`; q.onclick = () => choose(r, i === 1); r.button.before(q); picks.push(q); }); }
                else if (r.phase === 'drink') { r.anim = 'sip'; r.t = 0; r.busy = true; r.kind = mug.sip();
                    r.status.textContent = r.kind === 'burn' ? 'Too soon. Your tongue files a complaint.' : r.kind === 'cool' ? 'Lukewarm, but it still counts.' : 'Warm all the way down. Cloves, orange, cinnamon.'; }
            },
            update(dt, _s, r) {
                r.clock = (r.clock || 0) + dt; r.t += dt; glide(dt); let u = 0;
                if (r.phase === 'hand' && r.t > 2.4) { r.phase = 'drink'; r.busy = false; r.button.hidden = false; r.button.textContent = 'Sip (E)'; r.blow.hidden = false; status(r); }
                else if (r.phase === 'drink') {
                    mug.tick(dt);
                    if (r.anim) { u = Math.min(1, r.t / (r.anim === 'sip' ? 1.7 : .9));
                        if (u >= 1) { const was = r.anim; r.anim = null; r.busy = false; u = 0;
                            if (mug.state === 'done') { say('Sărbători fericite!', 'Happy holidays!'); r.phase = 'bye'; r.t = 0; r.busy = true; r.status.textContent = 'The mug is empty and your hands are warm.'; }
                            else if (mug.state === 'burnt') { say('V-am zis.', 'I did tell you.'); r.phase = 'burnt'; r.t = 0; r.busy = true; r.status.textContent = 'Two burnt sips. You cannot taste a thing.'; }
                            else if (was === 'sip' && r.kind === 'burn') status(r, 'One burnt sip.'); else status(r); } }
                    else if (mug.state === 'cold') { say('S-a răcit. Acum e doar vin.', 'It went cold. Now it is just wine.'); r.phase = 'cold'; r.t = 0; r.busy = true; r.status.textContent = 'You waited too long. It is cold.'; }
                    else if (!r.busy && (r.feelT = (r.feelT || 0) + dt) > .5) { r.feelT = 0; if (!/burnt sip|Warm all|Lukewarm/.test(r.status.textContent) || r.t > 2.5) status(r); }
                }
                else if (r.phase === 'bye' && r.t > 2.2) { flow.complete(); return; }
                else if (r.phase === 'burnt' && r.t > 2.4) { s.ui.toast('🍷 Burnt tongue', 'Served scalding, drunk scalding. Order another and give it a moment this time.'); flow.cancel('lost'); return; }
                else if (r.phase === 'cold' && r.t > 2.4) { s.ui.toast('🍷 Cold wine', 'Mulled wine waits for nobody. Order another and drink it while it steams.'); flow.cancel('lost'); return; }
                pose(r, u); r.progress.value = mug.sips;
            },
            cancel() { for (const q of picks) q.remove(); last?.remove(); prop.root.visible = false; parking.add(prop.root); },
            complete(s2) { last?.remove(); prop.root.visible = false; parking.add(prop.root);
                bucActivity(s2, 'palace-parliament', 'vin-fiert', '🍷 Un vin fiert, vă rog', 'A mug of mulled wine at the Bucharest Christmas Market on Piața Constituției, drunk at the right temperature. The market stands from 27 November to 27 December.'); },
        });
    }
    ctx.extras.christmasMarket = { interactable: it, tree: T, get standing() { return !!standing; }, bulbs: bulbs.length, huts: huts * 2, colliders, vendorAt, standAt };
    return it;
}
