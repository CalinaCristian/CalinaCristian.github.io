// Mojo Music Club's karaoke lane (OSM n1731040985, karaoke=yes). It is not one of the visit's listed activities: the
// door still answers E after 21:00, but the map list, the markers and the guided tour do not offer it. Hours, sources and
// what is estimated are in game/research/bucharest-spots.md, "Things to do by day and night". Nothing is added to a
// street or a building: the microphone is held in the visitor's hand. propKit (the hand and small held meshes) is shared
// with old-town-activities.js.
import * as THREE from '../../../vendor/three.module.min.js';
import { distPolyline, canvas, disposeTree } from '../kit.js';
import { facadeToward, bucActivity } from '../buc.js';
import { activityFlow } from '../participation.js';
import { collide } from '../walker.js';

const SPOT = 'old-town-lipscani';
/** [opens, closes) in local hours; a range may run past midnight */
export const DAYLIFE_HOURS = { karaoke: [21, 3] };
export const openAt = (hour, [from, to]) => (from < to ? hour >= from && hour < to : hour >= from || hour < to % 24);
const hh = (h) => `${String(h % 24).padStart(2, '0')}:00`;

// ---------------------------------------------------------------------------- props held in the hand
export function propKit() {
    const materials = new Map();
    const mat = (colour, extra = {}) => { const key = colour + JSON.stringify(extra); if (!materials.has(key)) materials.set(key, new THREE.MeshStandardMaterial({ color: colour, roughness: .7, ...extra })); return materials.get(key); };
    const mesh = (parent, geo, material, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, material); m.position.set(x, y, z); m.frustumCulled = false; parent.add(m); return m; };
    const cyl = (p, a, b, h, colour, x, y, z, n = 14, extra) => mesh(p, new THREE.CylinderGeometry(a, b, h, n), mat(colour, extra), x, y, z);
    const hand = (parent, x = 0, y = 0, z = 0) => {
        const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
        const arm = cyl(g, .048, .065, .28, '#a87555', 0, -.18, .09, 12); arm.rotation.x = -.6;
        mesh(g, new THREE.SphereGeometry(.066, 10, 6), mat('#c38d68'), 0, -.025, 0).scale.set(.78, 1.2, .65);
        for (let i = 0; i < 4; i++) { const f = cyl(g, .012, .014, .074, '#c38d68', -.033 + i * .021, .012, -.04, 6); f.rotation.x = .55; }
        return g;
    };
    return { mat, mesh, cyl, hand };
}

function micProp(k) {
    const root = new THREE.Group(); root.name = 'held-microphone'; root.visible = false;
    const mic = new THREE.Group(); root.add(mic); k.hand(mic, 0, -.03, .012);
    k.cyl(mic, .017, .013, .17, '#1c1d20', 0, .04, 0, 12, { roughness: .4, metalness: .5 });
    k.mesh(mic, new THREE.SphereGeometry(.03, 14, 10), k.mat('#8d9197', { roughness: .35, metalness: .85 }), 0, .15, 0);
    k.cyl(mic, .019, .019, .012, '#c9a85a', 0, .125, 0, 12, { metalness: .7, roughness: .3 });
    return { root, mic };
}

// ---------------------------------------------------------------------------- karaoke
// "Lipscani refrain" (2026), an original eight-bar tune written for the game, CC0-1.0: no lyrics, no known melody.
// [semitones above A3, beats]; null is a breath.
export const KARAOKE_BEAT = 60 / 92;
export const KARAOKE_TUNE = [[0, 2], [4, 2], [7, 3], [null, 1], [9, 2], [7, 2], [4, 3], [null, 1], [5, 2], [9, 2], [12, 3], [null, 1], [9, 1], [7, 1], [4, 2], [2, 1], [0, 2], [null, 1]];
const KARAOKE_BASS = [110, 92.5, 146.83, 82.41], LEAD_IN = 4, PASS = .6, TOLERANCE = 1.6, LOW = -2, HIGH = 14;
const TUNE_BEATS = KARAOKE_TUNE.reduce((n, [, b]) => n + b, 0);
/** the note sounding at a beat counted from the first note (null in a breath, undefined outside the tune) */
export function karaokeNote(beat) { if (beat < 0) return undefined; let at = 0; for (const [note, beats] of KARAOKE_TUNE) { if (beat < at + beats) return note; at += beats; } return undefined; }
function karaokeVoice(sound) {
    if (!sound?.started || !sound.ctx || !sound.out) return null;
    const c = sound.ctx, out = c.createGain(); out.gain.value = .0001; out.connect(sound.out);
    const part = (type) => { const o = c.createOscillator(), g = c.createGain(); o.type = type; g.gain.value = 0; o.connect(g); g.connect(out); o.start(); return { o, g }; };
    const lead = part('triangle'), guide = part('sine'), bass = part('sine'); let stopped = false;
    out.gain.setTargetAtTime(.55, c.currentTime, .05);
    return {
        set(pitch, note, bar, vibrato) {
            if (stopped) return; const now = c.currentTime, f = (p) => 220 * 2 ** (p / 12);
            lead.o.frequency.setTargetAtTime(f(pitch) * (1 + vibrato * .012), now, .02); lead.g.gain.setTargetAtTime(note == null ? 0 : .17, now, .04);
            if (note != null) guide.o.frequency.setTargetAtTime(f(note) * 2, now, .01); guide.g.gain.setTargetAtTime(note == null ? 0 : .045, now, .04);
            bass.o.frequency.setTargetAtTime(KARAOKE_BASS[Math.max(0, Math.min(3, bar))], now, .03); bass.g.gain.setTargetAtTime(.12, now, .08);
        },
        stop() { if (stopped) return; stopped = true; out.gain.setTargetAtTime(0, c.currentTime, .04); setTimeout(() => { for (const p of [lead, guide, bass]) { try { p.o.stop(); } catch { /* already stopped */ } p.o.disconnect(); p.g.disconnect(); } out.disconnect(); }, 250); },
    };
}

// ---------------------------------------------------------------------------- the scene's part
/**
 * @param ctx the Old Town scene context
 * @param {{ focused: (x: number, z: number) => boolean }} o
 */
export function buildOldTownDaylife(ctx, { focused }) {
    const d = ctx.data, g = ctx.ground, flow = activityFlow(ctx), k = propKit();
    const parking = new THREE.Group(); parking.name = 'old-town-held-props'; ctx.add(parking);
    const props = { mic: micProp(k) };
    for (const p of Object.values(props)) parking.add(p.root);
    let hour = 12, clockT = 0; const voices = new Set();
    ctx.onUpdate((dt, s) => { clockT -= dt; if (clockT <= 0) { hour = s._conditions().hour; clockT = 1; } });
    (ctx.extras.sceneCleanups ||= []).push(() => { for (const v of voices) v.stop(); voices.clear(); for (const p of Object.values(props)) { if (p.root.parent !== parking) { p.root.removeFromParent(); disposeTree(p.root); } } });

    /** the clear spot on the street in front of a real place: its facade toward the nearest pedestrian lane, then outward */
    const approach = (id) => {
        const poi = d.pois.find((p) => p.id === id); if (!poi) return null;
        let street = null;
        for (const w of d.ways) { if (!['pedestrian', 'living_street'].includes(w.k)) continue; const q = distPolyline(poi.x, poi.z, w.pts); if (!street || q.d < street.d) street = q; }
        const f = street && facadeToward(d, poi.x, poi.z, street.cx, street.cz); if (!f) return null;
        for (let distance = 2.4; distance <= 8; distance += .4) {
            const x = f.x + f.nx * distance, z = f.z + f.nz * distance;
            if (focused(x, z) && !collide(ctx.colliders, x, z, .45, g.heightAt(x, z) + .3)) return { poi, x, z, y: g.heightAt(x, z), facade: f };
        }
        return null;
    };
    const venue = (id, key, o) => {
        const a = approach(id); if (!a) return null;
        const open = () => openAt(hour, DAYLIFE_HOURS[key]);
        ctx.interactables.push({ x: a.x, z: a.z, y: a.y, r: 2.6, source: id, activity: o.activity, offer: false,
            label: () => (open() ? o.label : `${o.name} · closed · opens at ${hh(DAYLIFE_HOURS[key][0])}`),
            cond: (s) => !flow.active && !ctx.extras.venueActivities?.active && s.spot.id === SPOT, tourAvailable: open,
            use(s) { if (!open()) { s.ui.toast(`${o.name} is closed`, `${o.closed} Open ${hh(DAYLIFE_HOURS[key][0])}–${hh(DAYLIFE_HOURS[key][1])}.`); return; } o.start(s, a); } });
        return a;
    };
    const places = {};

    // -- karaoke at Mojo
    places.karaoke = venue('n1731040985', 'karaoke', { name: 'Mojo Music Club', activity: 'mojo-karaoke', label: 'Sing karaoke · Mojo Music Club', closed: 'Karaoke starts at 21:00, every night.',
        start: (s) => {
            const p = props.mic; let voice = null;
            const end = () => { p.root.visible = false; parking.add(p.root); if (voice) { voice.stop(); voices.delete(voice); voice = null; } };
            return flow.begin(s, {
                title: '🎤 Mojo Music Club · Strada Lipscani 69', action: 'Start singing (E)',
                help: 'Keep your voice on the gold notes: W / S or ↑ / ↓, or hold the arrows. Stay in tune for most of the tune. The karaoke floor upstairs is not modelled: you sing from the door.',
                started(_s, r) {
                    r.phase = 'ready'; r.pitch = 4; r.up = r.down = false; r.hit = r.sung = 0; r.beat = -LEAD_IN; r.clock = 0;
                    p.root.visible = true; s.camera.add(p.root); r.status.textContent = 'Eight bars. The gold line shows where the tune goes.';
                    const lane = canvas(340, 110); lane.style.cssText = 'display:block;width:100%;height:auto;margin:8px 0;border-radius:8px;background:#11161b'; r.ui.querySelector('nav').before(lane); r.lane = lane.getContext('2d');
                    const nav = r.ui.querySelector('nav');
                    for (const [dir, text] of [['up', '▲ Higher'], ['down', '▼ Lower']]) { const b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.dataset.pitch = dir;
                        const set = (v) => (e) => { e.preventDefault(); r[dir] = v; }; b.addEventListener('pointerdown', set(true)); for (const type of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(type, set(false));
                        nav.insertBefore(b, nav.querySelector('[data-leave]')); }
                },
                key(e, r) { const dir = ['KeyW', 'ArrowUp'].includes(e.code) ? 'up' : ['KeyS', 'ArrowDown'].includes(e.code) ? 'down' : null; if (!dir) return false; r[dir] = e.type === 'keydown'; return true; },
                actioned(_s, r) { if (r.phase !== 'ready') return; r.phase = 'sing'; r.button.textContent = 'Singing…'; r.beat = -LEAD_IN; r.hit = r.sung = 0; r.busy = true; if (!voice) { voice = karaokeVoice(s.sound); if (voice) voices.add(voice); } r.status.textContent = 'Four beats in…'; },
                update(dt, _s, r) {
                    r.clock += dt; r.pitch = Math.max(LOW, Math.min(HIGH, r.pitch + ((r.up ? 1 : 0) - (r.down ? 1 : 0)) * 15 * dt));
                    let note; const singing = r.phase === 'sing';
                    if (singing) {
                        r.beat += dt / KARAOKE_BEAT; note = karaokeNote(r.beat);
                        if (note != null) { r.sung += dt; if (Math.abs(r.pitch - note) <= TOLERANCE) r.hit += dt; }
                        voice?.set(r.pitch, r.beat < 0 ? null : note ?? null, Math.floor(Math.max(0, r.beat) / 8), Math.sin(r.clock * 34));
                        if (r.beat >= 0) r.status.textContent = `${Math.round(100 * r.hit / Math.max(.01, r.sung))}% in tune`;
                        r.progress.value = Math.max(0, r.beat) / TUNE_BEATS;
                        if (r.beat >= TUNE_BEATS) {
                            const score = r.hit / Math.max(.01, r.sung); r.score = score; voice?.stop(); voices.delete(voice); voice = null;
                            if (score >= PASS) { flow.complete(); return; }
                            r.phase = 'ready'; r.busy = false; r.beat = -LEAD_IN; r.button.textContent = 'Sing it again (E)'; r.status.textContent = `${Math.round(score * 100)}% in tune: the room wants ${Math.round(PASS * 100)}%. Once more?`;
                        }
                    }
                    // the lane: the next six beats scroll toward the white line; the dot is your voice
                    const c = r.lane, W = 340, H = 110, X0 = 70, PX = 42, Y = (v) => H - 10 - (v - LOW) / (HIGH - LOW) * (H - 20); c.clearRect(0, 0, W, H);
                    c.fillStyle = '#1b232b'; for (let i = 0; i < 8; i++) c.fillRect(0, Y(i * 2) - .5, W, 1);
                    let at = 0; for (const [n, beats] of KARAOKE_TUNE) { const x = X0 + (at - r.beat) * PX, w = beats * PX - 4; if (n != null && x + w > 0 && x < W) { c.fillStyle = singing && r.beat >= at && r.beat < at + beats ? '#ffd36b' : '#8f7a45'; c.beginPath(); c.roundRect(x, Y(n) - 6, w, 12, 6); c.fill(); } at += beats; }
                    c.fillStyle = '#ffffff55'; c.fillRect(X0 - 1, 0, 2, H);
                    const on = note != null && Math.abs(r.pitch - note) <= TOLERANCE; c.fillStyle = on ? '#9bffbe' : '#ffffff'; c.beginPath(); c.arc(X0, Y(r.pitch), on ? 8 : 6, 0, 7); c.fill();
                    if (singing && r.beat < 0) { c.fillStyle = '#ffd36b'; c.font = '700 26px system-ui'; c.fillText(String(Math.ceil(-r.beat)), 18, 38); }
                    const sway = singing && note != null ? Math.sin(r.clock * 5) * .012 : 0, narrow = s.camera.aspect < .75 ? .07 : .17;
                    p.mic.position.set(narrow, -.4 + (singing ? .1 : 0) + sway, -.68 + (singing ? .08 : 0)); p.mic.rotation.set(-.3, 0, -.2);
                },
                cancel() { end(); },
                complete(s2) { end(); bucActivity(s2, SPOT, 'mojo-karaoke', '🎤 Bis! Bis!', 'You held the tune at Mojo Music Club, Strada Lipscani 69. The room wants another.'); },
            });
        } });

    ctx.extras.oldTownDaylife = { places, props, flow, get hour() { return hour; }, hours: DAYLIFE_HOURS };
    return ctx.extras.oldTownDaylife;
}
