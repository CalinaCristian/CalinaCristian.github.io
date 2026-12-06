// ============================================================================
//  Seattle Center — the visit's three activities (spec 15 R15.11) besides the elevator ride itself:
//   - needleNerve: the two beats that follow the ride in "Up the Needle" — lean back on a Skyriser (the inclined glass
//     benches of the open deck) and stand still on The Loupe's turning glass floor;
//   - fountainDare: "Beat the International Fountain" — touch the dome three times between the bursts;
//   - sonicBloom: Dan Corson's five solar flowers (OSM node 8442509712) and "Play Sonic Bloom".
//  Sources, estimates and the lines: game/research/activities.md → "Space Needle / Seattle Center".
// ============================================================================
import * as THREE from '../../../vendor/three.module.min.js';
import { GeoBatch, clamp, lerp, rng } from '../kit.js';
import { seaActivity } from './sea-common.js';
import { activityFlow } from '../participation.js';
import { createFountainDare, FOUNTAIN_HOURS } from '../fountain-show.js';
import { BLOOM_NOTES, createBloomGame } from '../sonic-bloom.js';

const SPOT = 'space-needle', TAU = Math.PI * 2;
const smooth = (t) => t * t * (3 - 2 * t);
const stillFrame = () => { try { return !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };
const weatherKind = (s) => String(s.r3d?.weather?.kind || '');
const hhmm = (h) => `${String(h).padStart(2, '0')}:00`;

// ---------------------------------------------------------------------------- Up the Needle
export const NEEDLE_BEATS = ['elevator', 'skyriser', 'glass-floor'];
const NEXT_BEAT = { elevator: 'ride the elevator', skyriser: 'lean back on a Skyriser bench on the open deck', 'glass-floor': 'stand still on The Loupe\'s glass floor, one stair down' };
/**
 * "Up the Needle" is one activity in three beats, each with an action of its own; a beat is kept (in the visit's saved
 * progress) and the activity is recorded when all three are in.
 * @returns {{ beat(s, id, title, text): boolean, debug(): object }}
 */
export function needleNerve(ctx, { X, Z, L, DECK_Y, LOUPE_Y, loupe, turnRate, flow, riding, onLevel }) {
    const at = (r, a) => [X + Math.cos(a) * r, Z + Math.sin(a) * r], radOf = (x, z) => Math.hypot(x - X, z - Z), azOf = (x, z) => Math.atan2(z - Z, x - X);
    const has = (s, id) => !!s.progress.activities?.[SPOT + ':' + id];
    /** keeps a beat; the last one records the activity. Returns true when that completed "Up the Needle". */
    const beat = (s, id, title, text) => {
        const A = s.progress.activities || (s.progress.activities = {}); A[SPOT + ':' + id] = Date.now();
        try { localStorage.setItem('dmcv.spots.v1', JSON.stringify(s.progress)); } catch { /* private mode */ }
        const left = NEEDLE_BEATS.filter((b) => !has(s, b));
        if (!left.length && !has(s, 'up-the-needle')) { seaActivity(s, 'up-the-needle', SPOT, '🗼 Up the Needle', 'Elevator, Skyriser, glass floor: three things between you and 500 ft of air, and you leaned on every one of them.'); return true; }
        s.ui?.toast?.(title, left.length ? `${text} Still to do: ${left.map((b) => NEXT_BEAT[b]).join('; ')}.` : text);
        return false;
    };

    // ---- beat 2: a Skyriser. One bench is taken (a child and a parent: see the scene's groups); the others can be sat on.
    const benchAz = (i) => (i + 0.5) / L.benches * TAU, KID_BENCH = 4;
    let lean = null;
    const sit = (s, a) => {
        const inward = Math.atan2(Math.cos(a), Math.sin(a)), fog = /fog|mist/.test(weatherKind(s));
        flow.begin(s, { title: 'Skyriser: lean back over the city', action: 'Hold to lean back', cameraRide: true,
            help: `A glass bench tilted out over the edge, 520 ft up. Hold the button (or the E or S key) to lean all the way back, and stay there for three seconds. Drag to look around.${fog ? ' Great day for it: the city is somewhere inside that cloud.' : ''}`,
            started(s, r) {
                const p = s.ctl.rig.position;
                lean = { a, t: 0, sit: 0, L: 0, hold: 0, peak: 0, key: false, btn: false, lh: 0, lp: 0, state: 'sit', from: [p.x, p.y, p.z], h0: s.ctl.heading, p0: s.ctl.pitch, still: stillFrame() };
                const off = () => { if (lean) lean.btn = false; };
                r.button.addEventListener('pointerdown', (e) => { if (lean) lean.btn = true; try { r.button.setPointerCapture(e.pointerId); } catch { /* synthetic pointer */ } });
                for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) r.button.addEventListener(ev, off);
                r.status.textContent = 'You sit down. The glass behind you is all there is.';
            },
            key(e) { if (!lean || !['KeyE', 'KeyS', 'ArrowDown', 'Space'].includes(e.code)) return false; if (!e.repeat) lean.key = e.type === 'keydown'; return true; },
            update(dt, s, r) {
                const q = lean; if (!q) return; q.t += dt;
                const lk = s.input?.takeLook?.() || { dx: 0, dy: 0 }; q.lh = clamp(q.lh - lk.dx * 0.0024, -2.2, 2.2); q.lp = clamp(q.lp - lk.dy * 0.0024, -1.2, 0.5);
                const K = s.input?.keys, held = q.state === 'lean' && (q.key || q.btn || !!K?.has?.('KeyS') || !!K?.has?.('ArrowDown'));
                if (q.state === 'sit') { q.sit = Math.min(1, q.sit + dt / 0.8); if (q.sit >= 1) q.state = 'lean'; }
                else if (q.state === 'lean') {
                    q.L = clamp(q.L + (held ? dt / 1.3 : -dt / 0.9), 0, 1); q.peak = held ? Math.max(q.peak, q.L) : q.L < 0.05 ? 0 : q.peak;
                    q.hold = q.L >= 0.97 ? q.hold + dt : Math.max(0, q.hold - dt * 2);
                    r.status.textContent = q.hold > 0 && q.L >= 0.97 ? `All the way back. Hold it… ${Math.max(1, Math.ceil(3 - q.hold))}`
                        : held ? 'Kid on the next bench: “All the way! All the way!”'
                            : q.peak > 0.35 ? 'Kid on the next bench: “That was, like, halfway.”' : 'Hold to lean back until the sky is all you see.';
                    if (q.hold >= 3) { q.state = 'rise'; r.status.textContent = 'The glass held. It usually does.'; s.sound?.play?.('chime'); }
                } else { if (q.L > 0) q.L = Math.max(0, q.L - dt / 0.9); else q.sit = Math.max(0, q.sit - dt / 0.7); if (q.sit <= 0) { flow.complete(); return; } }
                r.progress.value = q.state === 'rise' ? 1 : 0.4 * q.L + 0.6 * Math.min(1, q.hold / 3);
                // the pose: from standing to the seat (eye 1.18 m over the deck, back to the glass), then back and down along the
                // bench's incline until the head is past the rail line, the head turning to look along the rim and tipping
                // with the body, so the city swings up beside you; a small sway while leaning (not with reduced motion)
                const e = smooth(q.sit), l = smooth(q.L), R = lerp(15.7, 16.22, l), [sx, sz] = at(R, q.a), sy = DECK_Y + lerp(1.18, 0.98, l);
                const sway = q.still ? 0 : l * (Math.sin(q.t * 5.3) * 0.012 + Math.sin(q.t * 2.1) * 0.02);
                let dh = inward - q.h0; dh = Math.atan2(Math.sin(dh), Math.cos(dh));
                s.ctl.rig.position.set(lerp(q.from[0], sx, e), lerp(q.from[1], sy, e), lerp(q.from[2], sz, e));
                s.ctl.rig.rotation.set(clamp(lerp(q.p0, 0, e) + l * 0.1 + q.lp * e + sway, -1.3, 1.3), q.h0 + dh * e + l * 1.45 + q.lh * e, l * 0.5 + sway * 0.6, 'YXZ');
            },
            cancel(s) { lean = null; s.ctl.place?.(); },
            complete(s) { lean = null; s.ctl.place?.(); beat(s, 'skyriser', '🪑 Skyriser: all the way back', 'You leaned out over the edge at 520 ft and the glass did its job.'); },
        });
    };
    for (let i = 0; i < L.benches; i++) { if (i === KID_BENCH) continue; const a = benchAz(i), [ix, iz] = at(14.8, a);
        ctx.interactables.push({ kind: 'activity', x: ix, z: iz, y: DECK_Y, r: 1.25, label: 'Up the Needle: lean back on a Skyriser bench', cond: (s) => !riding() && onLevel(s, DECK_Y), use: (s) => sit(s, a) }); }

    // ---- beat 3: the glass floor. It turns at its real rate, so in the eight seconds it carries the visitor a hand's width:
    // the count runs only while they stand on it without walking and look down through it.
    let stand = null;
    const HOLD = 8, onGlass = (s) => { const p = s.ctl.position, r = radOf(p.x, p.z); return onLevel(s, LOUPE_Y) && r >= L.turnR0 + 0.15 && r <= L.turnR1 - 0.15; };
    const standStill = (s) => {
        flow.begin(s, { title: 'The Loupe: stand still on the glass', action: 'Look down', lockWalker: false,
            help: `The floor under you is glass, and it is turning: one turn in 45 minutes, its real speed. Step onto it, look straight down and do not walk for ${HOLD} seconds. Walking starts the count again.`,
            started() { stand = { t: 0, carried: 0, look: 0, last: null, said: '', saidT: 0 }; },
            actioned() { if (stand) stand.look = 0.7; },
            update(dt, s, r) {
                const q = stand; if (!q) return; const c = s.ctl, p = c.position, rr = radOf(p.x, p.z), la = azOf(p.x, p.z) + loupe.rotation.y, lx = Math.cos(la) * rr, lz = Math.sin(la) * rr;
                if (q.look > 0) { q.look -= dt; c.pitch += (-1.15 - c.pitch) * Math.min(1, dt * 7); c.place?.(); }
                // walking is measured on the turning floor itself: being carried is not moving
                const walked = q.last && dt > 0 ? Math.hypot(lx - q.last[0], lz - q.last[1]) / dt : 0; q.last = [lx, lz];
                const on = onGlass(s), down = c.pitch < -0.75;
                if (!on || walked > 0.12) { if (q.t > 1) { q.said = on ? 'You stepped. The floor did not.' : 'Back on solid floor. The glass is waiting.'; q.saidT = 3; } q.t = 0; q.carried = 0; }
                else if (down) { q.t += dt; q.carried += turnRate * rr * dt; }
                else q.t = Math.max(0, q.t - dt * 0.5);
                q.saidT -= dt; r.progress.value = q.t / HOLD;
                r.status.textContent = q.saidT > 0 ? q.said : !on ? 'Step out onto the glass ring.' : walked > 0.12 ? 'Stand still.' : !down ? 'Look down. That is the whole point of a glass floor.'
                    : `Do not move… ${Math.max(1, Math.ceil(HOLD - q.t))} · the floor has carried you ${Math.round(q.carried * 100)} cm`;
                if (q.t >= HOLD) flow.complete();
            },
            cancel() { stand = null; },
            complete(s) { const cm = Math.round((stand?.carried || 0) * 100); stand = null; s.sound?.play?.('chime'); beat(s, 'glass-floor', '👣 The Loupe: you stood your ground', `Eight seconds looking 500 ft straight down while the floor moved you ${cm} cm. It never stops; you may.`); },
        });
    };
    // offered anywhere along the ring: the point is the glass nearest to the visitor (the ring is 4.4 m wide and 78 m round)
    { const near = { x: X, z: Z + (L.turnR0 + L.turnR1) / 2 };
        ctx.onUpdate((dt, s) => { const p = s.ctl?.position; if (!p || !onLevel(s, LOUPE_Y)) return; const a = azOf(p.x, p.z), r = clamp(radOf(p.x, p.z), L.turnR0 + 0.6, L.turnR1 - 0.6); [near.x, near.z] = at(r, a); });
        ctx.interactables.push({ kind: 'activity', get x() { return near.x; }, get z() { return near.z; }, y: LOUPE_Y, r: 1.6,
            label: 'Up the Needle: stand still on the glass floor', cond: (s) => !riding() && onLevel(s, LOUPE_Y), use: standStill }); }
    return { beat, has, kidBench: benchAz(KID_BENCH), debug: () => ({ lean: lean && { state: lean.state, L: lean.L, hold: lean.hold, sit: lean.sit }, stand: stand && { t: stand.t, carried: stand.carried } }) };
}

// ---------------------------------------------------------------------------- Beat the International Fountain
/** lens drops after a soaking: an overlay that dries off by itself (the more soakings, the longer) */
function soakOverlay() {
    let el = null, wet = 0, level = 0;
    const CSS = '.sp-soaked{position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:1}.sp-soaked i{position:absolute;border-radius:50%;background:radial-gradient(circle at 35% 30%,rgba(255,255,255,.55),rgba(190,220,240,.22) 45%,rgba(120,170,205,.1) 70%,transparent 72%);box-shadow:inset 0 -2px 3px rgba(40,70,95,.28),0 1px 2px rgba(20,40,60,.22);transition:transform 9s linear}.sp-soaked b{position:absolute;inset:0;background:linear-gradient(rgba(150,195,225,.2),rgba(150,195,225,.05))}';
    return {
        get level() { return level; }, get wet() { return wet; },
        soak(s) {
            if (!document.getElementById('sp-soaked-css')) { const st = document.createElement('style'); st.id = 'sp-soaked-css'; st.textContent = CSS; document.head.append(st); }
            if (!el) { el = document.createElement('div'); el.className = 'sp-soaked'; el.setAttribute('aria-hidden', 'true'); el.append(document.createElement('b')); }
            if (el.parentNode !== s.ui.el) s.ui.el.prepend(el);
            level++; wet = Math.min(1, wet + 0.6);
            const run = !stillFrame();
            for (let i = 0; i < 16; i++) { const d = document.createElement('i'), size = 10 + Math.random() * 46; d.style.cssText = `left:${Math.random() * 100}%;top:${Math.random() * 92}%;width:${size}px;height:${size * (1 + Math.random() * 0.35)}px`; el.append(d);
                if (run) requestAnimationFrame(() => { d.style.transform = `translateY(${30 + Math.random() * 110}px)`; }); }
            while (el.children.length > 49) el.children[1].remove();
            el.style.opacity = String(wet);
        },
        update(dt) { if (!el || wet <= 0) return; wet = Math.max(0, wet - dt / 28); el.style.opacity = String(Math.min(1, wet * 1.4)); if (wet <= 0) { el.remove(); el = null; } },
        dispose() { el?.remove(); el = null; wet = 0; },
    };
}

/**
 * @param intl what internationalFountain() returned: the dome, the ring that bounds a burst, the show and its hours
 */
export function fountainDare(ctx, intl, { toward = [0, 0] } = {}) {
    const flow = activityFlow(ctx), D = intl.dome, touchR = D.r + 1.25, soak = soakOverlay();
    const ux = toward[0] - D.x, uz = toward[1] - D.z, ul = Math.hypot(ux, uz) || 1, start = { x: D.x + ux / ul * (intl.rimR + 1.8), z: D.z + uz / ul * (intl.rimR + 1.8) };
    const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    const closedText = `The jets run from ${hhmm(FOUNTAIN_HOURS.open)} to ${hhmm(FOUNTAIN_HOURS.close)}. The dome is all yours until then, which is no fun at all.`;
    let dare = null, q = null;
    const begin = (s) => {
        if (!intl.isOpen()) { s.ui.toast('⛲ The fountain is resting', closedText); return; }
        const cond = s._conditions?.() || {}, rain = /rain|drizzle|storm/.test(weatherKind(s)), cold = [10, 11, 0, 1, 2].includes(cond.month);
        flow.begin(s, { title: 'Beat the International Fountain', action: 'Touch the dome', lockWalker: false,
            help: 'Go down to the steel dome, touch it and get back out past the ring of small jets before the big ones fire. Three touches. Calm water means go; when the ring rises, run (Shift, or the stick pushed all the way).',
            started() { dare = createFountainDare({ wetR: intl.wetR, touchR }); q = { touch: false, said: rain ? 'It is raining. You were wet before you started; the fountain only finishes the job.' : '', saidT: rain ? 5 : 0, phase: '' }; },
            actioned() { if (q) q.touch = true; },
            update(dt, s, r) {
                const show = intl.show(), p = s.position, rr = Math.hypot(p.x - D.x, p.z - D.z), st = dare.state;
                if (!intl.isOpen()) { s.ui.toast('⛲ The fountain has stopped for the night', closedText); flow.cancel('closed'); return; }
                if (rr > intl.rimR + 16) { s.ui.toast('⛲ The fountain wins by default', 'You walked away. It will go on performing without you.'); flow.cancel('left'); return; }
                const say = (t, hold = 3.5) => { q.said = t; q.saidT = hold; };
                if (show.phase !== q.phase) { if (show.phase === 'tell') s.sound?.play?.('whoosh'); else if (show.phase === 'burst') s.sound?.play?.('thump'); q.phase = show.phase; }
                for (const ev of dare.step({ r: rr, show, touch: q.touch })) {
                    if (ev === 'touch') { s.sound?.play?.('catch'); say(['One. Now get out past the ring.', 'Two. Out again, do not get greedy.', 'Three! Out, out, out.'][st.touches - 1] || 'Out!'); }
                    else if (ev === 'out') say(st.touches >= dare.need ? '' : st.soaks ? 'Out. Dripping, but out. Go again when the water is calm.' : 'Out and dry. Go again when the water is calm.', 3);
                    else if (ev === 'soaked') { soak.soak(s); s.sound?.play?.('splat'); s.sound?.play?.('whoosh');
                        say(st.soaks === 1 ? (cold ? `Kid on the rim: “In ${MONTHS[cond.month]}? Bold.”` : 'Kid on the rim: “You\'re SO wet.”') : st.soaks === 2 ? 'Soaked again. The kid on the rim is keeping score now.' : 'At this point you are part of the fountain.', 4.5); }
                    else if (ev === 'leave-first') say('One touch per run: get out past the ring first.', 2.5);
                    else if (ev === 'too-far') say('Closer. You have to actually reach the dome.', 2.5);
                    else if (ev === 'too-late') say('Not now!', 1.5);
                    else if (ev === 'done') { flow.complete(); return; }
                }
                q.touch = false; q.saidT -= dt;
                const inside = rr < intl.wetR, tally = `${st.touches}/${dare.need}`;
                r.progress.value = st.touches / dare.need; r.button.textContent = rr <= touchR ? 'Touch the dome' : 'Touch the dome (get closer)';
                r.status.textContent = q.saidT > 0 && q.said ? q.said
                    : show.phase === 'burst' ? (inside ? 'Jets!' : `Jets. Wait for calm water · ${tally}`)
                        : show.phase === 'tell' ? (inside ? `The ring is rising: get out! · ${tally}` : `The ring is rising: stay out · ${tally}`)
                            : st.mustLeave ? `Calm, for now. Get out past the ring · ${tally}` : `Calm water: go · ${tally}`;
            },
            cancel() { dare = null; q = null; },
            complete(s) {
                const n = dare?.state.soaks || 0; dare = null; q = null;
                if (!n) seaActivity(s, 'fountain', SPOT, '⛲ Dry. In Seattle. Suspicious.', 'Three touches of the dome and not a drop on you. The fountain would like a rematch.');
                else seaActivity(s, 'fountain', SPOT, '⛲ Three touches of the dome', `You beat the International Fountain. It got you ${n === 1 ? 'once' : n === 2 ? 'twice' : n + ' times'} on the way, which it counts as a draw.`);
            },
        });
    };
    ctx.onUpdate((dt) => soak.update(dt));
    (ctx.extras.sceneCleanups ||= []).push(() => soak.dispose());
    ctx.interactables.push({ kind: 'activity', x: start.x, z: start.z, r: 3, tourActivityIds: ['fountain'], tourAvailable: () => intl.isOpen(),
        label: () => (intl.isOpen() ? 'Beat the International Fountain' : `International Fountain · closed · jets from ${hhmm(FOUNTAIN_HOURS.open)}`), use: begin });
    ctx.extras.fountainDare = { start, touchR, debug: () => ({ state: dare && { ...dare.state }, soak: { level: soak.level, wet: soak.wet }, show: intl.show(), open: intl.isOpen() }) };
    return ctx.extras.fountainDare;
}

// ---------------------------------------------------------------------------- Sonic Bloom
const BLOOM_NODE = 'n8442509712';
/** the flowers' colours (an estimate: chosen so that each reads apart, see the dossier) and their names for the status line */
const BLOOM_COLOURS = [['#e2452f', 'red'], ['#f2c230', 'yellow'], ['#57b947', 'green'], ['#3f8fe0', 'blue'], ['#a05ad6', 'violet']];
const BLOOM_HEAD_R = 3.05; // "20' wide"
/** where the five stand: OSM maps the work as one node; the offsets round it (m east, m south), the heights (the tallest is
 *  the published 40 ft) and the way each head leans are estimates */
export function sonicBloomLayout(data) {
    const n = data.pois?.find((p) => p.id === BLOOM_NODE); if (!n) return null;
    const OFF = [[-3.6, -3.8, 12.2, 4.4], [1.6, -5.6, 10.4, 5.2], [5.6, -0.4, 11.4, 0.3], [2.2, 5.2, 9.7, 1.3], [-3.4, 4.2, 10.9, 5.9]];
    return { id: n.id, x: n.x, z: n.z, flowers: OFF.map(([dx, dz, h, face], i) => ({ i, x: n.x + dx, z: n.z + dz, h, face })) };
}

/** a flower's own voice: its note with two soft overtones, through the visit's audio (silent when that is muted or locked) */
function bloomVoice(sound, i, gain = 1) {
    if (!sound?.started || !sound.ctx || !sound.out || sound.muted) return false;
    const c = sound.ctx, t = c.currentTime, out = c.createGain(), f = BLOOM_NOTES[i]; out.connect(sound.out);
    out.gain.setValueAtTime(0.0001, t); out.gain.linearRampToValueAtTime(0.2 * gain, t + 0.05); out.gain.exponentialRampToValueAtTime(0.0001, t + 1.5);
    const parts = [['sine', f, 1], ['sine', f * 2, 0.32], ['triangle', f * 1.5, 0.14]].map(([type, hz, g]) => { const o = c.createOscillator(), og = c.createGain(); o.type = type; o.frequency.value = hz; og.gain.value = g; o.connect(og); og.connect(out); o.start(t); o.stop(t + 1.55); return [o, og]; });
    setTimeout(() => { for (const [o, og] of parts) { o.disconnect(); og.disconnect(); } out.disconnect(); }, 1800);
    return true;
}

export function sonicBloom(ctx, lay) {
    if (!lay) return null;
    const g = ctx.ground, flow = activityFlow(ctx), b = new GeoBatch(), ZONE = 2.3, flowers = [];
    const petalMats = [], zones = [];
    for (const f of lay.flowers) {
        const gy = g.heightAt(f.x, f.z), r = rng(8442 + f.i), [hex] = BLOOM_COLOURS[f.i], dir = [Math.cos(f.face), Math.sin(f.face)];
        // the stem: a tapered striped pole ("striped green and orange", the stripes of uneven width like a barcode) that bends
        // over towards the side its head faces
        const stemAt = (u) => { const off = 1.5 * u ** 2.4; return [f.x + dir[0] * off, gy + f.h * u, f.z + dir[1] * off]; };
        let u = 0, k = 0; while (u < 1) { const du = Math.min(1 - u, (0.28 + r() * 0.75) / f.h), a = stemAt(u), c = stemAt(u + du), rad = lerp(0.24, 0.12, u);
            b.rod(a, c, rad, k % 2 ? '#e8742c' : '#4c9a2a', 'paint', 10, lerp(0.24, 0.12, u + du)); u += du; k++; }
        // the head: tilted to its side; a hub, sixteen petals (frosted acrylic, the flower's colour, lit from inside at night)
        // under a dark layer of solar cells
        const top = stemAt(1), tilt = 0.42, n = new THREE.Vector3(dir[0] * Math.sin(tilt), Math.cos(tilt), dir[1] * Math.sin(tilt));
        const frame = new THREE.Matrix4().compose(new THREE.Vector3(...top), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n), new THREE.Vector3(1, 1, 1));
        const hub = new THREE.CylinderGeometry(1.0, 0.32, 0.5, 20); hub.translate(0, -0.2, 0); b.add(hub, 'paint', frame, new THREE.Color(hex).multiplyScalar(0.7)); hub.dispose();
        const cap = new THREE.CylinderGeometry(1.02, 1.02, 0.06, 20); cap.translate(0, 0.1, 0); b.add(cap, 'paint', frame, '#16202b'); cap.dispose();
        const N = 16, pos = [], sol = [], cup = (rr) => 0.05 + 0.3 * (rr / BLOOM_HEAD_R) ** 2;
        for (let p = 0; p < N; p++) {
            const a = p / N * TAU, hw = 0.165, P = (rr, da) => [Math.cos(a + da) * rr, cup(rr), Math.sin(a + da) * rr];
            const ring = [P(0.85, -hw * 1.1), P(0.85, hw * 1.1), P(2.15, hw), P(BLOOM_HEAD_R, 0), P(2.15, -hw)];
            for (const [i0, i1, i2] of [[0, 1, 2], [0, 2, 4], [4, 2, 3]]) { pos.push(...ring[i0], ...ring[i1], ...ring[i2]); for (const i of [i0, i1, i2]) { const v = ring[i]; sol.push(v[0] * 0.94, v[1] + 0.035, v[2] * 0.94); } }
        }
        const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); pg.applyMatrix4(frame); pg.computeVertexNormals(); pg.computeBoundingSphere();
        const pm = new THREE.MeshStandardMaterial({ color: hex, roughness: 0.42, metalness: 0, side: THREE.DoubleSide, emissive: new THREE.Color(hex), emissiveIntensity: 0.08 }); pm.name = 'sonic-bloom-petals-' + f.i;
        const petals = new THREE.Mesh(pg, pm); petals.name = 'sonic-bloom-petals-' + f.i; petals.castShadow = true; ctx.add(petals); petalMats.push(pm);
        const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sol, 3)); sg.computeVertexNormals(); b.add(sg, 'paint', frame, '#1b2a3a'); sg.dispose();
        ctx.circle(f.x, f.z, 0.34, f.h);
        // where to stand: the patch of ground under the head, shown only while the flower sings or the game runs
        const zm = new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, toneMapped: false });
        const zone = new THREE.Mesh(new THREE.RingGeometry(0.5, ZONE, 28).rotateX(-Math.PI / 2), zm); zone.position.set(f.x, gy + 0.09, f.z); zone.name = 'sonic-bloom-zone-' + f.i; zone.userData.noFloor = true; zone.visible = false; zone.renderOrder = 3; ctx.add(zone); zones.push(zone);
        flowers.push({ ...f, y: gy, pulse: 0, inside: false });
    }
    ctx.add(b.build('sonic-bloom'));
    let nightK = 0; ctx.onNight((k) => { nightK = k; });
    // the work is credited where it stands (spec 15 R15.7)
    ctx.plaque({ title: 'Sonic Bloom', text: 'Five solar-powered flowers by Dan Corson (2013), commissioned by Pacific Science Center: about 40 ft tall and 20 ft across, with frosted petals that glow at night. Sensors in each flower answer people moving underneath with harmonic tones, every flower with notes of its own. The solar cells on top pay for the lights and the speakers.' },
        lay.x - 1.6, lay.z - 9.2, Math.PI, { credit: 'Sonic Bloom © Dan Corson, 2013: modelled in 3-D from published descriptions; the five positions and the colours are estimates.', style: 'city' });

    let game = null, play = null, said = '', saidT = 0, gameOn = false;
    const sing = (s, i, gain = 1) => { flowers[i].pulse = 1; bloomVoice(s.sound, i, gain); };
    const NOTE = 0.85;
    const begin = (s) => {
        flow.begin(s, { title: 'Play Sonic Bloom', action: 'Hear it again', lockWalker: false,
            help: 'These flowers sing when somebody walks under them. They play a short tune, lighting up one after another: repeat it by walking under the same flowers in the same order. Three rounds, each one note longer.',
            started() { game = createBloomGame(); play = { t: -1, n: 0 }; said = ''; saidT = 0; gameOn = true; for (const f of flowers) f.inside = false; },
            actioned() { if (game?.state.phase === 'repeat') { game.replay(); play = { t: -0.3, n: 0 }; } },
            update(dt, s, r) {
                const p = s.position, st = game.state, ph = game.phrase();
                if (Math.hypot(p.x - lay.x, p.z - lay.z) > 34) { s.ui.toast('🌻 The flowers carry on without you', 'Come back under them to start a new tune.'); flow.cancel('left'); return; }
                saidT -= dt; r.progress.value = game.progress();
                if (st.phase === 'listen') {
                    play.t += dt; r.busy = true;
                    if (play.t >= play.n * NOTE && play.n < ph.length) { sing(s, ph[play.n]); play.n++; }
                    r.status.textContent = saidT > 0 ? said : play.n ? `Listen (${play.n}/${ph.length}): the ${BLOOM_COLOURS[ph[play.n - 1]][1]} one` : `Round ${st.round + 1} of ${game.rounds.length}: listen…`;
                    if (play.t >= ph.length * NOTE + 0.35) { game.heard(); r.busy = false; for (const f of flowers) f.inside = Math.hypot(p.x - f.x, p.z - f.z) < ZONE; }
                    return;
                }
                r.busy = false;
                r.status.textContent = saidT > 0 ? said : `Your turn: ${st.at}/${ph.length} · walk under the flowers in the order they sang`;
                for (const f of flowers) {
                    const inside = Math.hypot(p.x - f.x, p.z - f.z) < ZONE && Math.abs(p.y - f.y) < 3, entered = inside && !f.inside; f.inside = inside; if (!entered) continue;
                    const res = game.enter(f.i); sing(s, f.i);
                    if (res === 'won') { flow.complete(); return; }
                    if (res === 'round') { s.sound?.play?.('chime'); said = 'That was it. Now a longer one.'; saidT = 1.6; play = { t: -1.7, n: 0 }; }
                    else if (res === 'wrong') { s.sound?.play?.('splat'); said = `That was the ${BLOOM_COLOURS[f.i][1]} one. It sang anyway; they do not judge. Listen again.`; saidT = 2.6; play = { t: -2.7, n: 0 }; }
                    return;
                }
            },
            cancel() { game = null; gameOn = false; },
            complete(s) {
                const m = game?.state.mistakes || 0; game = null; gameOn = false; s.sound?.play?.('chime');
                seaActivity(s, 'sonic-bloom', SPOT, '🌻 Sonic Bloom, conducted', `Three tunes on five solar flowers, ${m ? (m === 1 ? 'one wrong flower' : m + ' wrong flowers') + ' along the way' : 'not one wrong flower'}. Dan Corson built the choir; you waved the baton.`);
            },
        });
    };
    ctx.onUpdate((dt, s) => {
        const p = s.ctl?.position, base = 0.08 + 0.55 * nightK;
        for (const f of flowers) {
            // out of the game the flowers do what the real ones do: whoever walks under one sets it off
            if (!gameOn && p) { const inside = Math.hypot(p.x - f.x, p.z - f.z) < ZONE && Math.abs(p.y - f.y) < 3; if (inside && !f.inside && !flow.active) sing(s, f.i, 0.7); f.inside = inside; }
            f.pulse = Math.max(0, f.pulse - dt / 0.95);
            petalMats[f.i].emissiveIntensity = base + 1.7 * f.pulse * f.pulse;
            const o = (gameOn ? 0.26 : 0) + 0.6 * f.pulse; zones[f.i].visible = o > 0.01; zones[f.i].material.opacity = o;
        }
    });
    ctx.interactables.push({ kind: 'activity', x: lay.x, z: lay.z, r: 2.8, tourActivityIds: ['sonic-bloom'], label: 'Play Sonic Bloom', use: begin });
    ctx.extras.sonicBloom = { sourceId: lay.id, centre: [lay.x, lay.z], zone: ZONE, flowers: flowers.map((f) => ({ i: f.i, x: f.x, z: f.z, y: f.y, h: f.h, colour: BLOOM_COLOURS[f.i][1] })),
        provenance: 'OSM node (one point for the whole work); 40 ft × 20 ft, striped stems, frosted petals, solar tops: published descriptions; the five positions, heights below 40 ft, lean and colours are estimates.',
        debug: () => ({ on: gameOn, state: game && { ...game.state }, tune: game?.tune, phrase: game?.phrase(), pulses: flowers.map((f) => +f.pulse.toFixed(2)), emissive: petalMats.map((m) => +m.emissiveIntensity.toFixed(2)) }) };
    return ctx.extras.sonicBloom;
}
