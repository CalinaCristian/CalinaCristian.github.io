// Camera-held activities: actions advance only after their visible animation finishes.
// Venue locations are supplied by source-backed scene interactions; no street furniture is added.
import * as THREE from '../../vendor/three.module.min.js';
import { disposeTree } from './kit.js';
import { bucActivity } from './buc.js';
import { makeHeldHands } from '../first-person-hands.js';
import { LevelLiquid, halbaProp, HALBA, makeCrumbs, bake, at, heldMesh, bakedMaterial, toMouth, sipPose, pulse, headNod, steadyHeld, smooth } from './eat-drink.js';

const CSS = `.sp-venue{position:absolute;left:20px;bottom:24px;width:min(400px,calc(100vw - 24px));box-sizing:border-box;padding:14px 16px;background:rgba(19,24,27,.97);border:1px solid #d6b76b;border-radius:14px;color:#fff;pointer-events:auto;box-shadow:0 8px 30px #0007;font:14px/1.4 system-ui}.sp-venue h2{font-size:17px;margin:0 0 2px}.sp-venue small{display:block;color:#d6d3c9}.sp-venue p{margin:9px 0}.sp-venue progress{width:100%;height:8px;accent-color:#fbbf24}.sp-venue nav{display:flex;gap:8px;margin-top:10px}.sp-venue button{min-height:44px;padding:9px 14px;border:0;border-radius:8px;background:#fbbf24;color:#201a0c;font:700 14px system-ui;cursor:pointer}.sp-venue button:disabled{background:#494c4c;color:#ddd;cursor:default}.sp-venue button[data-cancel]{background:#3d454b;color:#fff}.sp-venue button:focus-visible{outline:3px solid #fff;outline-offset:3px}@media(max-width:600px),(max-height:500px){.sp-venue{left:12px;top:106px;bottom:auto;padding:10px 12px}.sp-venue p{margin:5px 0}.sp-venue nav{margin-top:6px}}`;
// where a hand closes on each held thing (its own space): the axis point, the radius there, how far round toward the camera
const HELD = { shot: { y: .058, r: .042, turn: .15 }, bottle: { y: .07, r: .061, turn: .8 }, mug: HALBA.grip };
/** the insides of the two glasses (their own space) and how full a served one is */
const SHOT_IN = { r0: .033, r1: .05, y0: .031, y1: .133 }, SHOT_FULL = .78, BEER_FULL = HALBA.full;
/** the halbă goes down in three long drinks: what is left after each, and the head that is left on it */
const BEER_LEFT = [.52, .24, 0], HEAD = [.17, .1, .06, .03];
const SHOT_TIME = [1.5, 1.2, 1.3], BEER_TIME = [1.6, 1.2, 1.3, 1.3, 1.5];

function props() {
    const root = new THREE.Group(); root.name = 'venue-held-props'; root.visible = false;
    const glassy = (o = {}) => new THREE.MeshStandardMaterial({ color: '#d3e8ec', transparent: true, opacity: .2, roughness: .1, side: THREE.DoubleSide, depthWrite: false, ...o }), solid = bakedMaterial({ roughness: .3 });
    // the player's own hands (first-person-hands.js: the same arms as on the steering wheel and the bike) close round
    // whatever is held; the arms run back to the camera
    const hands = makeHeldHands(); root.add(hands.mesh);
    const shot = new THREE.Group(); shot.name = 'shot-and-hand'; root.add(shot);
    const glass = heldMesh(shot, new THREE.CylinderGeometry(.054, .035, .115, 18, 1, true), glassy(), 'shot-glass'); glass.position.y = .078; glass.renderOrder = 3;
    heldMesh(shot, bake([[new THREE.CylinderGeometry(.036, .036, .012, 18), '#b4d0d7', at(0, .025, 0)], [new THREE.TorusGeometry(.054, .003, 4, 18), '#e0f3f5', at(0, .136, 0, Math.PI / 2)]]), solid, 'shot-foot-and-rim');
    const liquid = new LevelLiquid({ ...SHOT_IN, color: '#dba448', roughness: .2 }); shot.add(liquid.mesh);
    const bottle = new THREE.Group(); bottle.name = 'pouring-bottle-and-hand'; root.add(bottle);
    heldMesh(bottle, bake([[new THREE.CylinderGeometry(.06, .06, .23, 14), '#304d47', at(0, .09, 0)], [new THREE.CylinderGeometry(.023, .056, .045, 14), '#304d47', at(0, .228, 0)],
        [new THREE.CylinderGeometry(.021, .021, .08, 12), '#78988b', at(0, .285, 0)], [new THREE.CylinderGeometry(.061, .061, .07, 14), '#e9dfbd', at(0, .08, 0)]]), bakedMaterial({ roughness: .45 }), 'bottle');
    const stream = heldMesh(root, new THREE.CylinderGeometry(.006, .0045, 1, 6), new THREE.MeshStandardMaterial({ color: '#e8bd64', roughness: .2 }), 'pour'); stream.visible = false;
    const halba = halbaProp(), mug = halba.group; mug.name = 'halba-and-hand'; root.add(mug);
    const bits = makeCrumbs(root, { max: 10 });
    return { root, shot, glass, liquid, bottle, stream, mug, halba, beer: halba.beer, lacing: halba.lacing, bits, hands };
}

export function createVenueActivities(ctx) {
    const owner = new THREE.Group(); owner.name = 'old-town-venue-activities'; ctx.add(owner);
    const p = props(); owner.add(p.root);
    let run = null, disposed = false, lastCancel = null;
    const shotSteps = ['Pour the shot', 'Raise it: Noroc!', 'Drink the shot'];
    const beerSteps = ['Pull the tap', 'Raise it: Noroc!', 'A long drink', 'Another one', 'Finish the halbă'];
    const steps = () => run.kind === 'beer' ? beerSteps : shotSteps;
    const duration = () => (run.kind === 'beer' ? BEER_TIME : SHOT_TIME)[run.step];
    function restore() {
        if (!run) return;
        const { s, ctlActive, ui } = run;
        s.ctl.active = ctlActive; s.ctl.still = false; s.input?.take?.('KeyE'); s.input?.keys?.delete?.('KeyE');
        s.input?.takeLook?.(); s.input?.take?.('Space');
        s.ui.setActivityActive?.(false); headNod(s.camera, 0);
        ui.remove(); p.root.visible = false; p.bits.clear(); owner.add(p.root);
        if (ui.contains(document.activeElement)) document.activeElement.blur?.();
        run = null;
    }
    function note(type, extra = {}) {
        if (!run) return;
        window.dispatchEvent(new CustomEvent('dmcv:activity-flow', { detail: { type, spot: run.spot, id: run.venue.activity || (run.kind === 'beer' ? 'wcp-halba' : 'freddo-shot'), attempt: run.token, step: run.step, elapsed_ms: Math.round(performance.now() - run.began), ...extra } }));
    }
    function cancel(reason = 'cancel') { if (!run) return; lastCancel = reason; note('cancel', { reason }); restore(); }
    function blocked(s) {
        const g = window.game;
        return document.hidden || s.ui.panelOpen || s.host.photo?.active || s.host.explore?.drone?.active ||
            g?.pauseOpen || g?.hud?.panelOpen || (g?.spot === s && g.state !== 'spot');
    }
    function act() {
        if (!run || run.animating || run.intro > 0 || blocked(run.s)) return;
        run.animating = true; run.t = 0; run.ev = 0; run.button.disabled = true;
        run.status.textContent = run.kind === 'beer' ? ['The tap runs, the foam climbs…', 'Noroc! Mugs up!', 'A long, cold drink…', 'And another…', 'Down to the last of the foam…'][run.step] : ['A steady pour…', 'Noroc! Cheers!', 'Lift, tilt… and lower.'][run.step];
    }
    /** true the first time `bit` is asked for in this step, once u has passed `at`: one-off moments (a clink, a drip) */
    const once = (r, bit, u, when) => { if (u < when || (r.ev & bit)) return false; r.ev |= bit; return true; };
    const A = new THREE.Vector3(), B = new THREE.Vector3();
    function render(dt = 0) {
        if (!run) return;
        const r = run, s = r.s, u = r.animating ? Math.min(1, r.t / duration()) : 0, narrow = s.camera.aspect < .75;
        p.shot.visible = p.bottle.visible = r.kind === 'shot'; p.mug.visible = r.kind === 'beer'; p.stream.visible = false;
        steadyHeld(p.root, s.camera, .3 * (1 - smooth(1 - r.intro / .4))); p.bits.update(dt); let nod = 0;
        if (r.kind === 'beer') { // pull the tap (the mug fills, the head climbs) · raise it · three long drinks
            const X = narrow ? -.02 : .14, Y = -.33, Z = -.62, drink = r.step - 2, was = drink <= 0 ? BEER_FULL : BEER_LEFT[drink - 1];
            let level = r.step === 0 ? 0 : was, head = r.step === 0 ? 0 : HEAD[Math.max(0, drink)];
            p.mug.position.set(X, Y, Z); p.mug.rotation.set(0, 0, 0); p.halba.update(dt);
            if (r.animating && r.step === 0) { // the tap: beer rises under a head that overshoots and settles; the mug sinks a little with the weight
                level = BEER_FULL * smooth(u / .78); head = .05 + .2 * smooth(u / .6) - (.25 - HEAD[0]) * smooth((u - .7) / .3);
                p.mug.position.y = Y + .03 * (1 - smooth(u / .2)) + .03 * pulse(u, 0, .25) - .018 * smooth(u / .8) + .018 * smooth((u - .85) / .15); p.mug.rotation.z = .1 * (1 - smooth(u / .3));
                if (once(r, 1, u, .8)) { p.beer.kick(.5, 0); p.bits.burst(X - .05, Y + .19, Z, 2, '#fbf6e8', .08, .006); }
            } else if (r.animating && r.step === 1) { // the toast: up and out on an arc, a clink, the head rocks and a drop of foam goes over
                const L = toMouth(u, .4, .62), c = Math.max(0, Math.min(1, L));
                p.mug.position.set(X - .06 * c + Math.sin(c * Math.PI) * .05, Y + .2 * L, Z - .12 * c); p.mug.rotation.set(-.1 * c, 0, -.16 * c + .09 * pulse(u, .4, .62, .5));
                if (once(r, 1, u, .46)) { p.beer.kick(-1.4, .6); s.sound?.play?.('coin', .12); p.bits.burst(p.mug.position.x - .04, p.mug.position.y + .19, p.mug.position.z, 3, '#fbf6e8', .22, .006); }
                if (once(r, 2, u, .92)) p.beer.kick(.5, .2);
            } else if (r.animating) { // a long drink: the mug tips only as far as the beer needs, more with every drink
                const to = BEER_LEFT[drink], gone = smooth((u - .44) / .26); level = was + (to - was) * gone; head = HEAD[drink] + (HEAD[drink + 1] - HEAD[drink]) * gone;
                sipPose(p.mug, u, X, Y, Z, HALBA.rim, HALBA.r, Math.min(1.32, p.beer.pourTilt(level + head) + .1 + .04 * Math.sin(u * 40) * pulse(u, .44, .7)), .42, .7);
                nod = -pulse(u, .4, .74) * (.55 + .45 * (drink === 2 ? 1 : drink * .5));
                if (once(r, 1, u, .9)) { p.beer.kick(.2, .9); if (drink === 2) s.sound?.play?.('coin', .06); }
                if (once(r, 2, u, .78)) p.bits.burst(p.mug.position.x, p.mug.position.y + .15, p.mug.position.z + .06, 1, '#fbf6e8', .04, .005);
            }
            p.halba.fill(level, r.step === 0 && !r.animating ? 0 : head); p.lacing.show(r.step < 2 ? 1 : level + (r.animating ? .12 : 0));
            p.hands.hold(1, p.mug, HELD.mug); p.hands.rest(0); p.hands.write(); // the right hand through the mug's handle
            headNod(s.camera, nod); r.progress.value = r.step + (r.animating ? u : 0); return;
        }
        const SX = narrow ? -.1 : .02, BX = narrow ? .11 : .36, SY = -.29, SZ = -.63;
        p.shot.position.set(SX, SY, SZ); p.shot.rotation.set(0, 0, 0); p.bottle.position.set(BX, -.24, -.66); p.bottle.rotation.set(0, 0, 0); p.liquid.update(dt);
        let fill = r.step > 0 ? SHOT_FULL : 0;
        if (r.animating && r.step === 0) { // the bottle comes over on an arc, tips, and the glass fills under a thin stream
            const over = toMouth(u, .3, .76), c = Math.max(0, Math.min(1, over)), tilt = smooth((c - .35) / .65);
            p.bottle.position.set(BX + (SX + .19 - BX) * c, -.24 + .27 * c + .05 * Math.sin(c * Math.PI) + .04 * Math.min(0, over), -.66 + .03 * c); p.bottle.rotation.z = 1.72 * tilt;
            fill = SHOT_FULL * smooth((u - .3) / .44); p.shot.position.y = SY + .02 * pulse(u, .1, .9, .2); p.shot.rotation.z = -.08 * pulse(u, .1, .9, .2);
            p.bottle.updateMatrix(); A.set(0, .325, 0).applyMatrix4(p.bottle.matrix); B.set(p.shot.position.x, p.shot.position.y + SHOT_IN.y0 + (SHOT_IN.y1 - SHOT_IN.y0) * fill, p.shot.position.z);
            p.stream.visible = u > .3 && u < .75 && A.y > B.y;
            if (p.stream.visible) { p.stream.position.copy(A).add(B).multiplyScalar(.5); p.stream.scale.set(1 + .25 * Math.sin(u * 90), A.distanceTo(B), 1 + .25 * Math.sin(u * 90)); p.stream.quaternion.setFromUnitVectors(B.set(0, 1, 0), A.sub(p.stream.position).normalize()); p.liquid.sx = .05 * Math.sin(u * 70); }
            if (once(r, 1, u, .76)) { p.liquid.kick(.8, .3); p.bits.burst(p.shot.position.x + .03, p.shot.position.y + .2, p.shot.position.z, 1, '#e8bd64', .03, .004); }
        } else if (r.animating && r.step === 1) {
            const L = toMouth(u, .4, .62), c = Math.max(0, Math.min(1, L));
            p.shot.position.set(SX + .05 * c + Math.sin(c * Math.PI) * .04, SY + .22 * L, SZ - .1 * c); p.shot.rotation.set(-.08 * c, 0, -.14 * c + .1 * pulse(u, .4, .62, .5));
            if (once(r, 1, u, .46)) { p.liquid.kick(1.2, -.5); s.sound?.play?.('coin', .1); }
        } else if (r.animating) { // knocked back in one: a quick tip, the head goes back with it, a last drop on the way down
            fill = SHOT_FULL * (1 - smooth((u - .4) / .2));
            sipPose(p.shot, u, SX, SY, SZ, .136, .054, Math.min(1.3, p.liquid.pourTilt(fill) + .12), .38, .64, narrow ? -.03 : -.05);
            nod = -pulse(u, .36, .7);
            if (once(r, 1, u, .8)) p.bits.burst(p.shot.position.x, p.shot.position.y + .1, p.shot.position.z + .04, 1, '#dba448', .03, .004);
            if (once(r, 2, u, .93)) s.sound?.play?.('thump', .12);
        }
        p.liquid.set(p.shot, 0, fill);
        // Lower the unused pouring hand once the glass is full.
        if (r.step > 0) p.bottle.visible = false;
        p.hands.hold(0, p.shot, HELD.shot); if (p.bottle.visible) p.hands.hold(1, p.bottle, HELD.bottle); else p.hands.rest(1);
        p.hands.write(); headNod(s.camera, nod);
        r.progress.value = r.step + (r.animating ? u : 0);
    }
    // (owner, 2026-11-11) Shots add up: the view sways and blurs more with each one, and the effect wears off over a few
    // minutes. Five shots in a row and the night ends Romanian style: a blackout, waking up outside on the street, and a
    // hidden goal. Only a screen effect: nothing about the walker's controls changes.
    const tipsy = { level: 0, t: 0, blackout: 0, woke: false, overlay: null };
    function tipsyUpdate(dt, s) {
        tipsy.level = Math.max(0, tipsy.level - dt / 150); tipsy.t += dt;
        const k = Math.min(1, tipsy.level / 5), canvas = window.game?.r3d?.renderer?.domElement || s.renderer?.domElement || document.querySelector('canvas');
        if (s.camera) { s.camera.rotation.z = k ? Math.sin(tipsy.t * 1.3) * .07 * k + Math.sin(tipsy.t * .47) * .04 * k : 0; s.camera.rotation.x = (k ? Math.sin(tipsy.t * .9) * .025 * k : 0) + (s.camera.userData.nodPitch || 0); }
        if (canvas) canvas.style.filter = k > .25 && !tipsy.blackout ? `blur(${(k * 2.2).toFixed(2)}px) saturate(${(1 + k * .4).toFixed(2)})` : '';
        if (tipsy.blackout > 0) {
            tipsy.blackout -= dt; const o = tipsy.overlay;
            if (o) o.style.opacity = String(tipsy.blackout > 3.5 ? Math.min(1, (6 - tipsy.blackout) / 1.2) : tipsy.blackout > 1.5 ? 1 : Math.max(0, tipsy.blackout / 1.5));
            if (tipsy.blackout <= 3.5 && !tipsy.woke) { tipsy.woke = true; tipsy.level = 1.2; const sp = s.spot?.spawns?.['old-town-lipscani'] || s.spot?.spawn; if (sp) s.ctl.enter(sp.x, sp.z, sp.heading ?? 0); s.returnFocus?.();
                bucActivity(s, 'old-town-lipscani', 'romanian-style', '🥃 Romanian style', 'Five shots in a row. You woke up on the street with no memory of the last hour: noroc!'); }
            if (tipsy.blackout <= 0) { tipsy.blackout = 0; o?.remove(); tipsy.overlay = null; }
        }
    }
    function drank(s) {
        tipsy.level += 1; const n = Math.round(tipsy.level * 10) / 10;
        if (tipsy.level >= 5 && !tipsy.blackout) {
            tipsy.blackout = 6; tipsy.woke = false;
            const o = document.createElement('div'); o.style.cssText = 'position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;z-index:50;display:grid;place-items:center;color:#d9d2c3;font:600 18px Georgia,serif;letter-spacing:.04em';
            o.textContent = '…'; document.body.appendChild(o); tipsy.overlay = o; return true;
        }
        if (n >= 3) s.ui.toast('The room is spinning', 'That one went straight to your head. Maybe a glass of water?');
        return false;
    }
    function update(dt, s) {
        tipsyUpdate(dt, s);
        if (!run) return;
        if (blocked(s) || s !== run.s || s.spot.id !== run.spot || Math.hypot(s.position.x - run.x, s.position.z - run.z) > 3) { cancel('mode-or-distance'); return; }
        s.input?.takeLook?.(); s.input?.take?.('Space'); // discard look/jump queued while the activity owns the walker
        if (s.input?.take?.('Escape')) { cancel('escape'); return; }
        if (s.input?.take?.('KeyE')) act();
        run.intro = Math.max(0, run.intro - dt);
        if (run.animating) {
            run.t += Math.max(0, Math.min(.1, dt));
            if (run.t >= duration()) {
                run.step++; run.animating = false;
                note('step');
                if (run.step === steps().length) {
                    const { kind, venue, tourStop } = run; restore();
                    if (kind === 'shot' && drank(s)) { s.completeTourActivity?.(tourStop); return; } // (the fifth: lights out)
                    if (kind === 'beer') bucActivity(s, 'old-town-lipscani', venue.activity || 'wcp-halba', '🍺 Noroc!', 'A halbă poured, raised and finished at the hidden bar. Hai România!');
                    else bucActivity(s, 'old-town-lipscani', venue.activity || 'freddo-shot', '🥂 Noroc!', `Poured, raised and finished a virtual shot at ${venue.name}, ${venue.address}.`);
                    s.completeTourActivity?.(tourStop);
                    return;
                }
                run.status.textContent = `${run.step}/${steps().length} · ${run.kind === 'beer' ? ['', 'Half a litre, a proper head. Time for a toast.', 'Noroc! To the Tricolorii.', 'Cold. The foam leaves its rings on the glass.', 'One more and it is done.'][run.step] : run.step === 1 ? 'Glass filled. Time for a toast.' : 'A toast to the Old Town.'}`;
                run.button.textContent = steps()[run.step] + ' (E)';
            }
        }
        if (run) { run.button.disabled = run.animating || run.intro > 0; render(Math.max(0, Math.min(.1, dt))); }
    }
    const key = (e) => {
        // Native button activation keeps Space/Enter out of the walker's action queue.
        if (e.target instanceof Node && run?.ui.contains(e.target) && ['Space', 'Enter'].includes(e.code)) { e.stopImmediatePropagation(); return; }
        if (!run || !['KeyE', 'Escape'].includes(e.code)) return;
        e.preventDefault(); e.stopImmediatePropagation();
        if (e.type === 'keyup') return;
        if (e.code === 'Escape') cancel('escape'); else if (!e.repeat) act();
    };
    const visibility = () => { if (document.hidden) cancel('hidden'); };
    window.addEventListener('keydown', key, true); window.addEventListener('keyup', key, true);
    document.addEventListener('visibilitychange', visibility);
    ctx.onUpdate(update);
    const api = {
        get active() { return !!run; }, get disposed() { return disposed; }, get lastCancel() { return lastCancel; },
        debug: () => run ? { kind: run.kind, step: run.step, steps: steps().length, animating: run.animating, t: run.t } : null,
        cancel,
        start(s, kind, venue) {
            if (disposed || run || s.ctl.active === false || blocked(s) || s.spot.id !== 'old-town-lipscani') return false;
            if (!document.getElementById('sp-venue-css')) { const st = document.createElement('style'); st.id = 'sp-venue-css'; st.textContent = CSS; document.head.append(st); }
            const ui = document.createElement('section'); ui.className = 'sp-venue'; ui.setAttribute('aria-label', `${venue.name} activity`);
            ui.innerHTML = `<h2></h2><small></small><p aria-live="polite"></p><progress max="${kind === 'beer' ? 5 : 3}" value="0" aria-label="Activity progress"></progress><nav><button data-act></button><button data-cancel>Leave</button></nav>`;
            ui.querySelector('h2').textContent = (kind === 'beer' ? '🍺 ' : '🥂 ') + venue.name;
            ui.querySelector('small').textContent = venue.address;
            const button = ui.querySelector('[data-act]'), status = ui.querySelector('p'), progress = ui.querySelector('progress');
            run = { s, kind, venue, spot: s.spot.id, x: s.position.x, z: s.position.z, step: 0, t: 0, ev: 0, intro: .4, animating: false, ctlActive: s.ctl.active, ui, button, status, progress, began: performance.now(), token: globalThis.crypto?.randomUUID?.() || String(performance.now()) };
            note('start');
            run.tourStop = s.captureTourActivity?.();
            s.ctl.active = false; s.ctl.still = true; s.input.releaseLock?.(); s.input.take?.('KeyE'); s.ui.prompt(null);
            s.ui.el.append(ui); s.ui.setActivityActive?.(true, ui); button.textContent = steps()[0] + ' (E)'; status.textContent = kind === 'beer' ? 'A halbă: half a litre in a dimpled mug. Pull, raise, then three long drinks.' : 'Pour, raise, then drink. Three small actions.';
            button.onclick = act; ui.querySelector('[data-cancel]').onclick = () => cancel('leave');
            p.lacing.hide(); p.root.visible = true; s.camera.add(p.root); render(); return true;
        },
        dispose() {
            if (disposed) return; cancel('exit'); disposed = true;
            window.removeEventListener('keydown', key, true); window.removeEventListener('keyup', key, true); document.removeEventListener('visibilitychange', visibility);
            // Scene disposal owns parked geometry; explicit disposal also works while a view is camera-attached.
            disposeTree(p.root); p.root.removeFromParent();
        },
    };
    owner.addEventListener('removed', api.dispose);
    ctx.extras.venueActivities = api;
    return api;
}
