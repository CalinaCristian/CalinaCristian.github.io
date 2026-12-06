// The winter rink on a mapped `leisure=ice_rink` outline (Patinoarul Cișmigiu, OSM way 1508293151): the ice, boards
// along the outline, skaters circling anticlockwise, an attendant at the edge, and the skating itself (skating.js).
// W / ↑ pushes off, A / D lean into a turn, S / ↓ is the snow-plough stop (the touch stick works too); three clean
// laps with the others is the activity. Boards follow the mapped outline (height and build estimated); no rental
// hut is mapped, so none is drawn: the attendant stands by the rink. Nothing here exists outside the winter season.
//
//   skateRink(ctx, { ring, y, stand: { x, z }, winter(s), source, onDone }) → { start(s), active(), debug() }
import * as THREE from '../../vendor/three.module.min.js';
import { GeoBatch, alongPolyline, polylineLength, distPolyline } from './kit.js';
import { activityFlow } from './participation.js';
import { Crowd } from './people.js';
import { createSkating, skatingLane, SKATE } from './skating.js';
import { castPeople, createVoice, panelLine } from './spot-cast.js';

// [Romanian, English]; reviewed list: game/research/bucharest-spots.md
export const SKATE_LINES = {
    size: ['Ce mărime purtați?', 'What size do you wear?'],
    only42: ['Avem doar 42.', 'We only have 42.'],
    go: ['Trei ture, în sensul celorlalți. Și nu vă țineți de mantinelă!', "Three laps, the same way as the others. And don't hang on to the boards!"],
    kid: ['Nu-i nimic, nenea, și eu am căzut!', "It's all right, mister, I fell too!"],
    boards: ['Mantinela nu se dă la o parte!', "The boards won't step aside!"],
    lap: [['Una!', 'One!'], ['Două! Încă una.', 'Two! One more.']],
    done: ['Trei ture întregi. Și 42-ul v-a venit bine, nu?', 'Three whole laps. And the 42s fitted after all, didn\'t they?'],
    closed: ['Patinoarul se face la iarnă.', 'The rink goes up in winter.'],
};

export function skateRink(ctx, { ring, y, stand, winter, source, onDone }) {
    const flow = activityFlow(ctx), closed = [...ring, ring[0]], iceY = y;
    const root = new THREE.Group(); root.name = 'winter-rink'; root.visible = false; root.userData.noFloor = true; ctx.add(root);
    { const ice = new GeoBatch(); ice.flat(ring, iceY, '#dfe9ee', 'glass'); root.add(ice.build('winter-rink-ice', { castShadow: false }));
        // boards: white panels with a dark kick strip and a top rail, on the mapped outline
        const b = new GeoBatch(), V = ([x, z], yy) => [x, yy, z];
        for (let i = 1; i < closed.length; i++) { const A = closed[i - 1], B = closed[i];
            for (const [y0, y1, c] of [[iceY, iceY + .2, '#2f5d8a'], [iceY + .2, iceY + 1.05, '#f1f3f4']]) { b.quad(V(A, y0), V(B, y0), V(B, y1), V(A, y1), c, 'paint'); b.quad(V(B, y0), V(A, y0), V(A, y1), V(B, y1), c, 'paint'); }
            b.rod(V(A, iceY + 1.08), V(B, iceY + 1.08), .05, '#2f5d8a', 'paint', 5); b.rod(V(A, iceY), V(A, iceY + 1.1), .05, '#2f5d8a', 'paint', 5);
            ctx.collider({ wall: true, ax: A[0], az: A[1], bx: B[0], bz: B[1], y0a: iceY - 2, y1a: iceY + 1.2, y0b: iceY - 2, y1b: iceY + 1.2, x: (A[0] + B[0]) / 2, z: (A[1] + B[1]) / 2, r: Math.hypot(B[0] - A[0], B[1] - A[1]) / 2 + .5 }); }
        root.add(b.build('winter-rink-boards')); }
    // ---- the other skaters: crowd people driven round two lanes, anticlockwise
    const lanes = [skatingLane(ring, .62), skatingLane(ring, .8)], lens = lanes.map(polylineLength);
    const defs = [[0, 0, 3.4, 'local_young'], [0, .3, 3.1, 'local_parent'], [0, .52, 2.3, 'kid'], [0, .78, 3.7, 'local_young'], [1, .12, 4.3, 'local_young'], [1, .45, 3.0, 'local_elder'], [1, .7, 2.5, 'kid']];
    const skaters = new Crowd({ ground: ctx.ground, city: 'bucharest', walkers: 0, paths: [], seed: 1883, personas: { local_young: 1 },
        groups: defs.map(([l, t, , persona]) => { const p = alongPolyline(lanes[l], t * lens[l]); return { x: p.x, z: p.z, r: 0, n: 1, act: 'watch', y: iceY, personas: [persona], fixedYaw: true, yaw: Math.atan2(p.tx, p.tz) }; }) });
    skaters.group.name = 'winter-rink-skaters'; skaters.group.visible = false; ctx.add(skaters.group);
    skaters.peds.forEach((p, i) => { p.driven = true; p.pose = null; p.lane = defs[i][0]; p.s = defs[i][1] * lens[p.lane]; p.pace = defs[i][2]; p.kid = defs[i][3] === 'kid'; p.wait = 0; });
    let me = null; // (the visitor on the ice: skaters ease off behind them instead of skating through)
    const stepSkaters = (dt) => {
        for (const p of skaters.peds) {
            let pace = p.pace * (1 + .08 * Math.sin(p.s * .21 + p.pace));
            const ahead = alongPolyline(lanes[p.lane], (p.s + 2.2) % lens[p.lane]);
            if (me && Math.hypot(me.x - ahead.x, me.z - ahead.z) < 2.2) pace *= .25;
            for (const q of skaters.peds) if (q !== p && q.lane === p.lane) { let d = q.s - p.s; if (d < 0) d += lens[p.lane]; if (d < 2.4) pace = Math.min(pace, q.pace * .9); }
            p.s = (p.s + pace * dt) % lens[p.lane]; const at = alongPolyline(lanes[p.lane], p.s), ox = p.x, oz = p.z;
            p.x = at.x; p.z = at.z; p.y = iceY; p.speed = dt ? Math.hypot(p.x - ox, p.z - oz) / dt : 0; p.tyaw = Math.atan2(at.tx, at.tz);
            p.yaw += Math.atan2(Math.sin(p.tyaw - p.yaw), Math.cos(p.tyaw - p.yaw)) * Math.min(1, dt * 6); p.phase += dt * 2.6; // (long gliding strides)
        }
        skaters.update(dt, null, null);
    };
    // ---- the attendant by the rink (fictional), facing whoever comes up the alley
    const cq = distPolyline(stand.x, stand.z, closed), toRink = Math.atan2(cq.cx - stand.x, cq.cz - stand.z);
    const cast = castPeople(ctx, [{ x: stand.x, y: ctx.ground.heightAt(stand.x, stand.z), z: stand.z, yaw: toRink /* (her back to the rink, facing the alley) */, pose: 'stand', dress: { top: '#b3262e', bottom: '#2b2f36', skin: '#d9b08f', hair: '#3a2a20', acc: '#f1f3f4' } }], { name: 'rink-attendant-fictional' });
    cast.object.visible = false;
    const voice = createVoice(), ATT = {}, KID = {}, attMouth = cast.mouth(0);
    // on the ice: the point of the rink nearest the attendant, a few metres in, heading anticlockwise
    const entry = (() => { const dx = stand.x - cq.cx, dz = stand.z - cq.cz, l = Math.hypot(dx, dz) || 1, x = cq.cx - dx / l * 4, z = cq.cz - dz / l * 4, k = distPolyline(x, z, lanes[1]), a = lanes[1][k.i], b = lanes[1][k.i + 1]; return { x, z, yaw: Math.atan2(b[0] - a[0], b[1] - a[1]) }; })();
    let ride = null, rewarded = false;
    const fade = (then) => { const o = document.createElement('div'); o.style.cssText = 'position:fixed;inset:0;background:#000;opacity:0;transition:opacity .25s;pointer-events:none;z-index:40'; document.body.append(o);
        requestAnimationFrame(() => { o.style.opacity = '1'; }); setTimeout(() => { then(); o.style.opacity = '0'; setTimeout(() => o.remove(), 300); }, 260); };
    const restore = (s) => { if (!ride) return; const back = ride.back; ride = null; me = null; s.ctl.active = true; s.ctl.teleport(back.x, back.z, back.heading); s.ctl.place?.(); };
    const api = {
        active: () => !!ride, entry, lanes, skaters, attendant: { fictional: true, ...stand }, source,
        debug: () => ride && { phase: ride.phase, ...(ride.sk ? { ...ride.sk.state, speed: ride.sk.speed } : {}) },
        start(s) {
            if (ride) return false;
            if (!winter(s)) { s.ui.toast('⛸ ' + SKATE_LINES.closed[0], SKATE_LINES.closed[1] + ' Choose winter to skate; in the other seasons the boats are out.'); return false; }
            const touch = document.body.classList.contains('touch'), E = touch ? '' : ' (E)';
            return flow.begin(s, { title: '⛸ Patinoarul Cișmigiu', action: 'Tell her your shoe size' + E, cameraRide: true, ride: true,
                help: (touch ? 'Stick up pushes off, sideways leans into a turn, down is the snow-plough stop.' : 'W / ↑ push off, A / D lean into a turn, S / ↓ snow-plough stop; look with the mouse.') + ' Three laps the way the others skate. Hitting the boards at speed or a skater is a fall, and that lap starts again.',
                started(_s, r) { const p = s.position; ride = { phase: 'ask', t: 0, look: 0, pitch: -.05, tumble: 0, back: { x: p.x, z: p.z, heading: s.ctl.heading } }; rewarded = false;
                    voice.onLine = panelLine(r);
                    voice.say(s, ATT, attMouth, SKATE_LINES.size, { now: true }); r.status.textContent = 'The attendant looks at your shoes.'; s.ctl.active = false; },
                actioned(_s, r) {
                    if (ride.phase === 'ask') { ride.phase = 'fit'; ride.t = 0; r.busy = true; voice.say(s, ATT, attMouth, SKATE_LINES.only42, { now: true }); voice.say(s, ATT, attMouth, SKATE_LINES.go); r.status.textContent = 'You lace up a pair of 42s.'; }
                    else if (ride.phase === 'skate') { r.busy = true; ride.phase = 'leaving'; fade(() => flow.cancel('ashore')); }
                },
                update(dt, _s, r) {
                    if (!ride) return; ride.t += dt; voice.update(dt, s);
                    if (ride.phase === 'ask' || ride.phase === 'fit') { // (still standing by the attendant, looking at her)
                        const lk = s.input?.takeLook?.(); void lk;
                        if (ride.phase === 'fit' && ride.t > 3.4) { ride.phase = 'lacing'; fade(() => { if (!ride) return; ride.phase = 'skate'; ride.sk = createSkating(ring, entry); r.busy = false; r.button.textContent = 'Leave the ice' + E; r.ui.querySelector('[data-leave]').hidden = true; }); }
                        return; }
                    if (ride.phase !== 'skate') return;
                    const inp = s.input || {}, sk = ride.sk, st = sk.state, events = sk.step(dt, { push: Math.max(-1, Math.min(1, inp.throttle || 0)), turn: Math.max(-1, Math.min(1, inp.steer || 0)) }, skaters.peds);
                    me = { x: st.x, z: st.z };
                    for (const e of events) {
                        if (e === 'fall-boards' || e === 'fall-skater') { s.sound?.play?.('thump', .5); const kid = skaters.peds.filter((p) => p.kid).sort((a, b) => Math.hypot(a.x - st.x, a.z - st.z) - Math.hypot(b.x - st.x, b.z - st.z))[0];
                            if (st.falls % 2 === 1 || e === 'fall-skater') voice.say(s, KID, { get x() { return kid.x; }, y: iceY + 1.35, get z() { return kid.z; } }, SKATE_LINES.kid, { now: true }); else voice.say(s, ATT, attMouth, SKATE_LINES.boards, { now: true }); }
                        else if (e === 'lap' && st.laps < SKATE.laps) { s.sound?.play?.('chime', .15); voice.say(s, ATT, attMouth, SKATE_LINES.lap[st.laps - 1], { now: true }); }
                        else if (e === 'done' && !rewarded) { rewarded = true; s.sound?.play?.('chime', .2); voice.say(s, ATT, attMouth, SKATE_LINES.done, { now: true }); onDone?.(s); }
                    }
                    // the fall: a tumble forward onto the ice, a moment down, up again
                    const down = st.down > 0 ? Math.min(1, (SKATE.down - st.down) / .35, st.down / .5) : 0; ride.tumble += (down - ride.tumble) * Math.min(1, dt * 10);
                    const lk = inp.takeLook?.() || { dx: 0, dy: 0 }; ride.look = Math.max(-2.4, Math.min(2.4, ride.look - lk.dx * .0024)); ride.pitch = Math.max(-.9, Math.min(.8, ride.pitch - lk.dy * .0024));
                    if (Math.abs(lk.dx) < .01 && sk.speed > .5) ride.look *= Math.max(0, 1 - dt * .6);
                    const stride = Math.sin(ride.t * 3.1) * .025 * Math.min(1, sk.speed / 3), k = ride.tumble;
                    s.ctl.rig.position.set(st.x, iceY + 1.62 - 1.15 * k + stride, st.z); s.ctl.rig.rotation.set(ride.pitch * (1 - k) - .95 * k, st.yaw + Math.PI + ride.look * (1 - k), -st.lean * .09 * Math.min(1, sk.speed / 4) + .5 * k, 'YXZ');
                    s.ctl.x = st.x; s.ctl.z = st.z;
                    r.progress.value = Math.min(1, (st.laps + Math.max(0, st.lapAngle) / (Math.PI * 2)) / SKATE.laps);
                    r.status.textContent = st.down > 0 ? 'Down on the ice… that lap starts again.' : st.done ? `Three laps done · ${sk.speed.toFixed(1)} m/s · skate on, or leave the ice` : `Lap ${Math.min(SKATE.laps, st.laps + 1)} of ${SKATE.laps} · ${sk.speed.toFixed(1)} m/s${st.wrongWay > 1.5 ? ' · the others skate the other way' : ''}`;
                },
                cancel() { restore(s); },
                complete() { restore(s); },
            });
        },
    };
    ctx.onUpdate((dt, s) => { const on = !!winter(s); if (root.visible !== on) { root.visible = on; skaters.group.visible = on; cast.object.visible = on; } if (on) stepSkaters(Math.min(.1, dt)); if (!ride) voice.update(dt, s); });
    (ctx.extras.sceneCleanups ||= []).push(() => { skaters.dispose(); skaters.group.removeFromParent(); });
    return api;
}
