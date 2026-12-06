// "Intră în cerc" on Freddo's dance floor: the rhythm game in first person. Rules and chart: ../dance-circle.js; the
// screen: ../dance-hud.js; the visitor's own arms and feet: ../first-person-limbs.js. Everything is timed on the club
// music's audio clock (club-music.js `heardBeat`), carried between frames by the wall clock, so a dropped frame or a
// stalled tab never moves a note; a press is judged at its event time stamp. The regular, the guests' reactions and the
// circle are fictional; the room is the estimated interior of old-town-nightlife.js.
import { bucActivity } from '../buc.js';
import { CLUB_BEAT } from '../club-music.js';
import { firstPersonLimbs, BODY } from '../first-person-limbs.js';
import { danceHud } from '../dance-hud.js';
import { LANES, REGULAR, RATING, ENERGY, newGame, press, release, advance, summary } from '../dance-circle.js';

/** the four lanes are four keys in one row, as they sit on screen: left hand D F, right hand J K (the phone's HAND split) */
export const KEY_LANE = { KeyD: 0, KeyF: 1, KeyJ: 2, KeyK: 3 };
/** gamepad buttons (standard mapping): d-pad and the face buttons */
const PAD_LANE = [[14, 2], [13, 0], [12, 3], [15, 1]];
const OFFSET_STORE = 'dmcv.dance.offsetMs';
/** beats between stepping in and the first move, at least; the chart starts on a bar of the track */
const LEAD_IN = 5;
/** how far the lights swing with the beat at each room level */
const LIGHT_PULSE = [0, .12, .25, .5, .9];
/** guests this close turn to the visitor at each room level (m) */
const WATCH_RADIUS = [0, 2.7, 3.7, 5, 99];
const RING_RADIUS = 2.35;

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (v) => { const t = clamp(v, 0, 1); return t * t * (3 - 2 * t); };
const smoother = (v) => { const t = clamp(v, 0, 1); return t * t * t * (t * (t * 6 - 15) + 10); };
/** a move's envelope, t beats after its press: out fast, held, back by the next beat */
const swing = (t) => (t < 0 || t > 1 ? 0 : t < .22 ? 1 - (1 - t / .22) ** 2 : t < .5 ? 1 : 1 - smooth((t - .5) / .5));
const bump = (t, a, b, c, d) => (t <= a || t >= d ? 0 : t < b ? smooth((t - a) / (b - a)) : t < c ? 1 : 1 - smooth((t - c) / (d - c)));

function sfx(sound, kind, gain = 1) {
    if (!sound?.started || !sound.ctx || sound.muted) return;
    const c = sound.ctx, t = c.currentTime, g = c.createGain(); g.connect(sound.out);
    if (kind === 'step') { const o = c.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(50, t + .09);
        g.gain.setValueAtTime(.24 * gain, t); g.gain.exponentialRampToValueAtTime(.0001, t + .13); o.connect(g); o.start(t); o.stop(t + .15); o.onended = () => g.disconnect(); }
    else { const src = c.createBufferSource(), f = c.createBiquadFilter(); src.buffer = sound.noise; f.type = 'bandpass'; f.frequency.value = 1700; f.Q.value = .9; src.connect(f); f.connect(g);
        g.gain.setValueAtTime(0, t); for (const a of [0, .011, .023]) { g.gain.setValueAtTime(.2 * gain, t + a); g.gain.exponentialRampToValueAtTime(.03 * gain, t + a + .009); }
        g.gain.exponentialRampToValueAtTime(.0001, t + .15); src.start(t, .31, .17); src.onended = () => { f.disconnect(); g.disconnect(); }; }
}

/**
 * @param o {{ ctx, room, flow, music, slot, lead, floor, dancers, crowds, regular, lights: { spots, fill, ball }, free: (x, z) => boolean, party: () => boolean }}
 */
export function freddoDance(o) {
    const { ctx, room, flow, music, slot, lead, floor, dancers, crowds, regular, lights, free, party } = o;
    const limbs = firstPersonLimbs(); room.add(limbs.object);
    // camera heading that looks from the dance slot at the regular (heading h looks along (-sin h, -cos h))
    const toLead = Math.atan2(-(lead.x - slot.x), -(lead.z - slot.z)), leadFar = Math.hypot(lead.x - slot.x, lead.z - slot.z);
    const leadYaw = Math.atan2(lead.x - slot.x, lead.z - slot.z), leadMouth = { x: lead.x, y: floor + 1.86, z: lead.z };
    // the circle: free places on a ring around the slot, each taken by the nearest guest (they walk there, and back)
    { const places = []; for (let k = 0; k < 15; k++) { const a = k / 15 * Math.PI * 2, x = slot.x + Math.sin(a) * RING_RADIUS, z = slot.z + Math.cos(a) * RING_RADIUS; if (Math.hypot(x - lead.x, z - lead.z) > .85 && free(x, z)) places.push({ x, z, taken: false }); }
        for (const p of [...dancers].sort((a, b) => Math.hypot(a.x - slot.x, a.z - slot.z) - Math.hypot(b.x - slot.x, b.z - slot.z))) { p.cx = p.x; p.cz = p.z; p.ring = null; p.face = 0; p.away = 0;
            let best = null, far = 3.3; for (const q of places) { const d = Math.hypot(q.x - p.x, q.z - p.z); if (!q.taken && d < far) { far = d; best = q; } }
            if (best) { best.taken = true; p.ring = best; } } }
    const baseLight = lights.spots.map((l) => l.intensity), baseFill = lights.fill.intensity;
    const moveAt = [-1e9, -1e9, -1e9, -1e9], leadAt = [-1e9, -1e9, -1e9, -1e9], spin = { from: -1e9, beats: 2 }, leadSpin = { from: -1e9, beats: 2 };
    const hands = [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }], feet = [{ x: 0, y: 0, z: 0, yaw: 0 }, { x: 0, y: 0, z: 0, yaw: 0 }];
    const view = { count: '', banner: '', bannerColour: '#ffd166', section: '' }, look = { yaw: 0, pitch: 0 }, clock = { shift: null }, values = { x: 0, y: 0, z: 0, yaw: 0, phase: 0, amp: 0, pose: 'walk', scale: 1, prop: null, head: 0 };
    const padDown = [false, false, false, false], said = new Set();
    let run = null, session = null, g = null, hud = null, stage = null, startBeat = 0, saved = null, calm = false, touch = false, offsetMs = 0, lastWall = 0, frame = 0, pressBeat = 0;
    let level = 0, cheering = 0, clapAt = -1e9, sayAt = -1e9, bubble = null, earned = false, answerMisses = 0, answerBar = -1, result = null, passed = null, lateCombo = 0, lookDown = 0, viewPitch = 0;
    try { offsetMs = clamp(Math.round(Number(localStorage.getItem(OFFSET_STORE)) || 0), -300, 300); } catch { /* private mode */ }

    // ---- the clock: music beats heard now, continued by the wall clock between audio updates and without sound
    const wallBeat = (ms) => ms / 1000 / CLUB_BEAT;
    const syncClock = () => { const heard = music.heardBeat, wall = wallBeat(performance.now());
        if (heard != null) { const want = heard - wall; clock.shift = clock.shift == null || Math.abs(want - clock.shift) > .12 ? want : clock.shift + (want - clock.shift) * .06; }
        else if (clock.shift == null) clock.shift = -wall; };
    const musicBeat = (ms) => wallBeat(ms) + clock.shift;
    const chartBeat = (ms) => musicBeat(ms) - startBeat - offsetMs / 1000 / CLUB_BEAT;
    const stamp = (ts) => { const now = performance.now(); return ts > 0 && ts <= now + 5 && now - ts < 1500 ? ts : now; };

    const say = (line, urgent = false) => { const wall = performance.now(); if (!session || (!urgent && wall - sayAt < 2600)) return; sayAt = wall;
        const layer = session.ui?.bubbles; if (layer) { const old = bubble && layer.list.find((q) => q.el === bubble); if (old) old.until = 0; bubble = layer.say(leadMouth, line[0], line[1], 'friendly', 'ro'); bubble.dataset.prio = '1'; }
        run?.said.push(line[0]); };
    const once = (key, urgent) => { if (said.has(key)) return; said.add(key); say(REGULAR[key], urgent); };
    const leadMove = (lane, beat, hold) => { leadAt[lane] = beat; if (hold) { leadSpin.from = beat; leadSpin.beats = hold; } };

    function emit(type, a, b) {
        const wall = performance.now(), notes = g.chart.notes;
        if (type === 'hit') { const n = notes[a]; hud.pop(b === RATING.perfect ? 'perfect' : b === RATING.good ? 'good' : g.error[a] < 0 ? 'early' : 'late', n.lane, wall);
            if (n.hold) { spin.from = pressBeat; spin.beats = Math.max(1, n.beat + n.hold - pressBeat); session.sound?.play?.('whoosh', .45); }
            if (n.lane === 2) clapAt = pressBeat; if (n.answer || (level >= 2 && !g.chart.sections[Math.max(0, g.section)].call)) leadMove(n.lane, pressBeat, n.hold); }
        else if (type === 'miss') { hud.pop('miss', notes[a].lane, wall); if (lateCombo >= 10) { say(REGULAR.miss); lateCombo = 0; } if (notes[a].answer) answerMisses++; }
        else if (type === 'held') hud.pop('held', notes[a].lane, wall);
        else if (type === 'drop') hud.pop('drop', notes[a].lane, wall);
        else if (type === 'lead') { const n = notes[a]; if (level < 2 && !n.answer) leadMove(n.lane, n.beat, n.hold); }
        else if (type === 'call') { const n = g.chart.calls[a]; leadMove(n.lane, n.beat, n.hold); sfx(session.sound, n.lane === 2 ? 'clap' : 'step', .55); }
        else if (type === 'section') { const s = g.chart.sections[a]; view.section = s.name; if (a === 0) once('follow', true); else if (s.id === 'finale') once('finale', true); }
        else if (type === 'level') { hud.level(wall); if (a === 4 && a > b) once('handsUp'); }
        else if (type === 'combo') { hud.combo(wall); if (a > 1) once(a === 2 ? 'combo10' : a === 3 ? 'combo25' : 'combo50'); }
        else if (type === 'rescue') say(REGULAR.rescue, true);
        else if (type === 'end') finish();
    }

    function newRound() {
        const wall = performance.now(); syncClock(); g = newGame({ beatSeconds: CLUB_BEAT, emit }); startBeat = Math.ceil((musicBeat(wall) + LEAD_IN) / 4) * 4; stage = 'intro'; result = null;
        cheering = 0; clapAt = -1e9; answerBar = -1; answerMisses = 0; lateCombo = 0; said.clear(); view.section = 'Step in'; view.count = ''; view.banner = '';
        moveAt.fill(-1e9); leadAt.fill(-1e9); spin.from = leadSpin.from = -1e9; hud.clearGrade(); hud.offset(offsetMs); lastWall = wall;
        if (run) { run.game = g; run.startBeat = startBeat; run.result = null; }
        say(REGULAR.start, true);
    }
    function finish() {
        result = summary(g); stage = 'grade'; cheering = result.passed ? 1 : 0; if (result.passed) { earned = true; passed = result; } run.result = result; music.muffle = 0;
        const line = !result.passed ? REGULAR.endLow : result.fullCombo ? REGULAR.endTop : result.grade === 'S' || result.grade === 'A' ? REGULAR.endHigh : REGULAR.end;
        say(line, true); for (let i = 0; i < 4; i++) hud.up(i);
        hud.grade(result, { line, verdict: result.passed ? (result.fullCombo ? 'Full combo. The whole circle is yours.' : 'You are in the circle.') : 'The circle closed without you: keep the crowd above its first mark to the end.',
            onAgain: newRound, onContinue: () => (earned ? flow.complete() : flow.cancel('leave')), onShift: (ms) => setOffset(offsetMs + ms) });
    }
    const setOffset = (ms) => { offsetMs = clamp(Math.round(ms), -300, 300); hud?.offset(offsetMs); try { localStorage.setItem(OFFSET_STORE, String(offsetMs)); } catch { /* private mode */ } };

    function doPress(lane, timeStamp) {
        if (!run || stage === 'grade') return; const ms = stamp(timeStamp), beat = chartBeat(ms); pressBeat = beat; hud.down(lane, performance.now());
        // the body always does what was pressed; only a charted spin turns the view
        moveAt[lane] = beat; if (lane !== 1) sfx(session.sound, lane === 2 ? 'clap' : 'step');
        if (stage === 'play') { lateCombo = g.combo; press(g, lane, beat); }
    }
    function doRelease(lane, timeStamp) { if (!run) return; hud.up(lane); if (stage === 'play') release(g, lane, chartBeat(stamp(timeStamp))); }

    // ---- the visitor's body and the camera
    const mix = (p, x, y, z, w) => { p.x += (x - p.x) * w; p.y += (y - p.y) * w; p.z += (z - p.z) * w; };
    function body(now, s) {
        const L = hud.L, cam = s.camera, half = Math.tan(cam.fov * Math.PI / 360), focal = L.h / (2 * half), p = now - Math.floor(now), kick = (1 - p) ** 3, sway = Math.sin(now * Math.PI);
        const eL = swing(now - moveAt[0]), eR = swing(now - moveAt[3]), tc = now - moveAt[2], tl = now - moveAt[0], tr = now - moveAt[3];
        const q = (now - spin.from) / spin.beats, spinning = q > 0 && q < 1, eS = spinning ? Math.sin(q * Math.PI) ** .6 : swing((now - moveAt[1]) * 1.4) * .7, turn = calm ? 0 : (q <= 0 ? 0 : q >= 1 ? 0 : smoother(q) * Math.PI * 2);
        const toSide = Math.atan((L.frame.x - L.w / 2) / focal), eyeDrop = Math.atan2(.05, leadFar), basePitch = -Math.atan((L.h / 2 - L.frame.headY) / focal) - eyeDrop;
        // idle hands sit low in the view whatever the camera's pitch (a phone held upright looks further down)
        // (on a narrow portrait screen lower still and out of the note highway: the arms show on the moves, not between them)
        const idleY = clamp(BODY.eye - .44 * Math.tan(-basePitch + .3), 1.08, 1.4) - (cam.aspect < .75 ? .16 : 0);
        const close = bump(tc, -.01, .04, .14, .3), up = bump(tc, .12, .36, .62, 1), hop = bump(tc, 0, .12, .16, .42), jack = Math.min(eL, eR);
        const down = smooth((-viewPitch - .7) / .4), sx = clamp(.44 * half * cam.aspect * .8, .13, .27), groove = stage === 'grade' ? (cheering ? 1 : .3) : 1;
        for (let i = 0; i < 2; i++) { const side = i ? 1 : -1, own = i ? eR : eL, other = i ? eL : eR, h = hands[i], f = feet[i], t = i ? tr : tl;
            h.x = side * sx; h.y = idleY + .05 * kick * groove + side * .04 * sway * groove; h.z = -.44 - side * .07 * sway * groove;
            mix(h, side * .52, idleY + .01, -.3, own * (1 - jack)); mix(h, -side * .03, idleY + .05, -.46, other * (1 - jack) * .7); mix(h, side * .52, 1.56, -.26, jack);
            mix(h, side * .035, idleY + .07, -.46, close); mix(h, side * .27, 1.84, -.34, up); mix(h, side * .5, 1.6, -.2, eS);
            if (cheering) mix(h, side * .3, 1.8 + .06 * kick, -.28, .85);
            if (down > 0) mix(h, side * .34, 1.02, -.2 - side * .05 * sway, down * (1 - Math.max(own, other, close, up, eS)));
            f.x = side * .11 + side * .36 * own - side * .05 * other; f.y = (own > 0 && t < .3 ? .1 * Math.sin(t / .3 * Math.PI) : 0) + .045 * hop + .028 * Math.max(0, side * sway) * groove; f.z = -.27 - .05 * own; f.yaw = -side * (.14 + .3 * own);
            if (spinning) { const stepping = Math.sin(q * Math.PI * 4) * side; f.y += .08 * Math.max(0, stepping); f.x -= side * .05 * Math.sin(q * Math.PI); f.z += .06 * stepping; }
        }
        limbs.pose(hands, feet);
        // the camera: the regular sits where the screen leaves room for him (dance-hud layout), with the highway beside or below
        const lk = s.input?.takeLook?.(); if (lk) { look.yaw = clamp(look.yaw - lk.dx * .0024, -1, 1); look.pitch = clamp(look.pitch - lk.dy * .0024, -1.3 - basePitch, .5 - basePitch); }
        const intro = calm || stage !== 'intro' ? 0 : smooth((-2.3 - now) / 1.5); lookDown += (intro - lookDown) * .25;
        const yaw = toLead + toSide + look.yaw + turn, pitch = basePitch + look.pitch + (-1.12 - basePitch - look.pitch) * lookDown;
        viewPitch = pitch; const swayX = calm ? 0 : .09 * (eR - eL), bob = calm ? 0 : -.022 * kick * groove - .03 * hop, cs = Math.cos(yaw), sn = Math.sin(yaw), lz = -BODY.eyeForward;
        limbs.place(slot.x, floor, slot.z, yaw);
        cam.position.set(slot.x + swayX * cs + lz * sn, floor + BODY.eye + bob, slot.z - swayX * sn + lz * cs); cam.rotation.set(pitch, yaw, 0, 'YXZ');
    }

    function gamepad() {
        const list = navigator.getGamepads?.(); if (!list) return;
        for (let lane = 0; lane < 4; lane++) { let down = false; for (const pad of list) if (pad) for (const b of PAD_LANE[lane]) if (pad.buttons[b]?.pressed) down = true;
            if (down !== padDown[lane]) { padDown[lane] = down; if (down) doPress(lane, 0); else doRelease(lane, 0); } }
    }

    function stop(s) {
        if (!stage) return; stage = null; hud?.dispose(); hud = null; limbs.object.visible = false; music.muffle = 0; cheering = 0; level = 0; lookDown = 0; look.yaw = look.pitch = 0;
        lights.spots.forEach((l, i) => { l.intensity = baseLight[i]; }); lights.fill.intensity = baseFill;
        if (saved && s) { const cam = s.camera, yaw = toLead; saved.parent?.add(cam); cam.position.copy(saved.position); cam.quaternion.copy(saved.quaternion); cam.near = saved.near; cam.updateProjectionMatrix();
            s.ctl.teleport?.(slot.x, slot.z, yaw); s.ctl.pitch = 0; s.ctl.place?.(); }
        saved = null; run = null;
    }
    const award = (s) => { if (!earned || !passed) return; earned = false; const r = passed, hits = r.total - r.miss;
        bucActivity(s, 'old-town-lipscani', 'freddo-dance', '🪩 Ești în cerc!', `Grade ${r.grade} on Freddo's floor: ${hits} of ${r.total} moves on the beat, longest combo ${r.best}${r.fullCombo ? ', not one slip' : ''}. The circle made room for you.`); };

    const api = {
        get active() { return !!stage; }, get level() { return level; }, get cheering() { return cheering; }, get game() { return g; }, get stage() { return stage; }, limbs,
        begin(s) {
            if (!room.visible || !party() || Math.hypot(s.position.x - slot.x, s.position.z - slot.z) > 2.1) return false;
            return flow.begin(s, { title: '🪩 Intră în cerc · Freddo', help: 'Hit each move as it reaches the line, on the beat: D F J K, one key per lane, left to right.', action: 'Dance', cameraRide: true,
                started(_s, r) {
                    run = r; session = s; earned = false; passed = null; r.said = []; r.ui.classList.add('dance-panel'); r.busy = true;
                    touch = document.body.classList.contains('touch'); calm = !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
                    { const toasts = r.ui.querySelector('.sp-toasts'); if (toasts) s.ui.el.append(toasts); } // (the strip stays one line high)
                    hud = danceHud({ parent: s.ui.el, touch, onPress: doPress, onRelease: doRelease, onOffset: (d) => setOffset(offsetMs + d) }); hud.layout(r.ui);
                    const cam = s.camera; saved = { parent: cam.parent, position: cam.position.clone(), quaternion: cam.quaternion.clone(), near: cam.near };
                    ctx.scene.add(cam); cam.near = .09; cam.updateProjectionMatrix(); limbs.object.visible = true; lookDown = calm ? 0 : 1;
                    r.dance = { get stage() { return stage; }, get beat() { return chartBeat(performance.now()); }, get offsetMs() { return offsetMs; }, get level() { return level; }, get clock() { return { shift: clock.shift, heard: music.heardBeat }; }, hud, press: doPress, release: doRelease, setOffset };
                    newRound(); body(chartBeat(performance.now()), s);
                },
                key(e) {
                    if (stage === 'grade') { if (!['KeyE', 'Escape', 'KeyR'].includes(e.code)) return false; if (e.type === 'keydown' && !e.repeat) { if (e.code === 'KeyR') newRound(); else if (earned) flow.complete(); else flow.cancel('leave'); } return true; }
                    const lane = KEY_LANE[e.code];
                    if (lane !== undefined) { if (e.type === 'keydown') { if (!e.repeat) doPress(lane, e.timeStamp); } else doRelease(lane, e.timeStamp); return true; }
                    if (['BracketLeft', 'BracketRight', 'Minus', 'Equal'].includes(e.code)) { if (e.type === 'keydown') setOffset(offsetMs + (e.code === 'BracketLeft' || e.code === 'Minus' ? -10 : 10)); return true; }
                    return false;
                },
                update(_dt, _s, r) {
                    syncClock(); const wall = performance.now(), stalled = wall - lastWall > 250, now = chartBeat(wall); lastWall = wall; r.busy = true;
                    if (!(frame++ % 20)) hud.layout(r.ui);
                    gamepad();
                    if (stage === 'intro' && now >= -.5) stage = 'play';
                    // (after a stalled frame the presses queued behind it are judged first, at their own time stamps)
                    if (stage === 'play' && !stalled) advance(g, now);
                    if (stage !== 'grade') { level = g.level;
                        if (stage === 'intro') { view.banner = touch ? 'TAP THE PADS ON THE BEAT' : 'HIT EACH MOVE ON THE LINE'; view.bannerColour = '#ffd166'; }
                        view.count = now < -4 || now >= 0 ? '' : now < -3 ? '3' : now < -2 ? '2' : now < -1 ? '1' : 'GO!';
                        const sec = g.section >= 0 ? g.chart.sections[g.section] : null;
                        if (sec?.call && now < sec.to) { const bar = Math.floor((now - sec.from) / 4), mine = bar % 2 === 1; view.banner = mine ? 'YOUR TURN' : 'WATCH'; view.bannerColour = mine ? '#ffd166' : '#ff5a5f';
                            if (bar !== answerBar) { if (mine) once('answer', true); else { if (answerBar >= 0 && !answerMisses) once('answered', true); else once('call', true); answerMisses = 0; } answerBar = bar; }
                            music.muffle = now > sec.to - 4 ? smooth((sec.to - now) / 4) : smooth((now - sec.from) / 2) * .85;
                        } else { if (stage !== 'intro') view.banner = ''; music.muffle = 0; }
                    }
                    body(now, s); hud.draw(g, now, wall, view);
                },
                cancel(_s, reason) { const r = run; if (earned) { award(s); stop(s); s.completeTourActivity?.(r?.tourStop); } else stop(s); void reason; },
                complete(_s) { stop(s); award(s); } });
        },
        stop,
        /** every frame while the room exists: the guests, the regular and the lights follow the energy level */
        crowd(dt, s, isParty) {
            syncClock(); const wall = performance.now(), mb = musicBeat(wall), now = stage ? chartBeat(wall) : 0, on = !!stage, p01 = mb - Math.floor(mb), kick = (1 - p01) ** 2;
            const watch = on ? (cheering ? 99 : WATCH_RADIUS[level]) : 0, circle = on && (level >= 3 || cheering), clapped = on && now - clapAt < .6;
            for (let i = 0; i < dancers.length; i++) { const p = dancers[i], own = s.t / CLUB_BEAT * Math.PI * p.speed + p.phase, far = Math.hypot(p.x - slot.x, p.z - slot.z), want = far < watch ? 1 : 0;
                p.face += clamp(want - p.face, -dt * 1.6, dt * 2.4);
                // into the circle and back at a walking pace
                const tx = circle && p.ring ? p.ring.x : p.x, tz = circle && p.ring ? p.ring.z : p.z, dx = tx - p.cx, dz = tz - p.cz, d = Math.hypot(dx, dz), walking = d > .03; if (walking) { const step = Math.min(d, dt * 1.15); p.cx += dx / d * step; p.cz += dz / d * step; p.away += step; }
                const k = p.face * p.face * (3 - 2 * p.face), toward = Math.atan2(p.cx - slot.x, p.cz - slot.z), swing_ = Math.atan2(Math.sin(toward - p.yaw), Math.cos(toward - p.yaw)), inRing = circle && !!p.ring && !walking;
                const usual = !isParty ? 'talk' : p.motion < .045 ? 'cheer' : p.motion < .2 ? 'wave' : p.motion < .65 ? 'walk' : p.motion < .93 ? 'talk' : 'phone';
                let pose = usual, phase = p.phase, amp = 0, y = floor, groove = isParty && usual === 'walk';
                if (walking) { pose = 'walk'; phase = p.away * 4.2; amp = .8; }
                else if (k > .6) { const hot = cheering || level >= 4;
                    pose = hot || (clapped && (inRing || level >= 3)) ? 'cheer' : level >= 2 && p.motion < .4 ? 'wave' : 'walk'; groove = pose === 'walk';
                    if (hot || inRing) y += kick * (hot ? .09 : .04) * (i % 2 ? 1 : .6); }
                if (!walking && groove) { phase = k > .6 ? mb * Math.PI : own; amp = k > .6 ? .5 + .12 * level : .48; y += Math.max(0, Math.sin(phase)) * .035; }
                values.x = p.cx + (walking ? 0 : Math.sin(own) * .035); values.y = y; values.z = p.cz + (walking ? 0 : Math.cos(own * .7) * .025);
                values.yaw = walking ? Math.atan2(-dx, -dz) : p.yaw + swing_ * k + Math.sin(own * .5) * .12 * (1 - k * .6); values.phase = phase; values.amp = amp; values.pose = pose; values.scale = p.scale; values.prop = p.motion > .93 && k < .6 && !walking ? 'phone' : null; values.head = 0;
                for (const crowd of crowds) crowd.set(i, values); }
            // the regular: his own groove beside the slot; in a round he leads each move, calls in the breakdown, mirrors a visitor who is doing well
            { const own = s.t / CLUB_BEAT * Math.PI; values.x = lead.x; values.z = lead.z; values.y = floor + (isParty ? Math.max(0, Math.sin(own)) * .03 : 0); values.yaw = leadYaw + Math.sin(own * .5) * .1; values.phase = own; values.amp = isParty ? .4 : 0; values.pose = isParty ? 'walk' : 'talk'; values.scale = 1; values.prop = null; values.head = 0;
                if (on) { const eL = swing(now - leadAt[0]), eR = swing(now - leadAt[3]), tc = now - leadAt[2], q = (now - leadSpin.from) / leadSpin.beats, turning = q > 0 && q < 1, side = (eR - eL) * .4, cs = Math.cos(toLead), sn = Math.sin(toLead);
                    const sec = stage !== 'grade' && g.section >= 0 ? g.chart.sections[g.section] : null, answering = !!sec?.call && Math.floor((now - sec.from) / 4) % 2 === 1 && now < sec.to;
                    values.x = lead.x + side * cs; values.z = lead.z - side * sn; values.y = floor + kick * (level >= 3 ? .07 : .03) + (tc > 0 && tc < .4 ? .05 * Math.sin(tc / .4 * Math.PI) : 0);
                    values.yaw = leadYaw + (turning ? smoother(q) * Math.PI * 2 : 0); values.phase = mb * Math.PI; values.amp = eL + eR > .05 ? .95 : .55;
                    values.pose = cheering || turning || (tc > 0 && tc < .7) ? 'cheer' : answering ? 'point' : stage === 'intro' ? 'wave' : 'walk'; }
                regular.set(0, values); }
            const pulse = on ? LIGHT_PULSE[cheering ? 4 : level] : 0; for (let i = 0; i < lights.spots.length; i++) lights.spots[i].intensity = baseLight[i] * (1 + pulse * (kick * 1.6 - .3)); lights.fill.intensity = baseFill * (1 + pulse * kick * .8);
            if (on) lights.ball.rotation.y += dt * .5 * level;
        },
    };
    return api;
}
export { LANES, ENERGY };
