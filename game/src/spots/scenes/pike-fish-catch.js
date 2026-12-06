// ============================================================================
//  Pike Place Fish: "Catch with the crew" — the round played from the catcher's place behind the counter.
//  Rules, throws and timing: ../fish-toss.js (createFishToss). The stage (crew, fish, audience, sounds):
//  pike-place-fish.js. The player's hands: ../fish-hands.js.
//
//  What the player sees and does:
//   • first a five-second beat: the left monger throws one to the right monger, who clamps it as a ring closes on his
//     hands; the caption states the one rule;
//   • every throw: the thrower shouts the order (and where it goes), the crew shout it back, he winds up; at the release
//     a white ring marks where the fish will land in the player's reach, a second ring closes on it and a dotted arc
//     shows the path; the player's two hands, a sheet of paper across them, move under the ring (mouse, A / D or a
//     drag) and clamp (click, Space, E or a tap) as the rings meet;
//   • after a catch one of the crew raises his arms: aim at him and release to throw it back.
//  Nothing is added to the scene for it but the hands, two rings per fish and the dots (game aids, not market props).
// ============================================================================
import * as THREE from '../../../vendor/three.module.min.js';
import { activityFlow } from '../participation.js';
import { createFishToss, arcPoint, FISH_TOSS, FISH_ROUND, CAST, CAST_LANE } from '../fish-toss.js';
import { createFishHands } from '../fish-hands.js';
import { FISH_SCALE } from '../fish-model.js';

const CSS = `#spot-ui .sp-participation.sp-fish{left:12px;top:var(--sp-activity-top,96px);bottom:auto;width:min(270px,calc(100vw - 24px));padding:9px 11px;font-size:13px}
#spot-ui .sp-fish h2{font-size:14px;margin:0 0 3px}#spot-ui .sp-fish p{margin:3px 0}#spot-ui .sp-fish [data-help]{color:#ffe7a8;font-weight:600}#spot-ui .sp-fish progress{display:none}
#spot-ui .sp-fish .fc-pips{display:flex;gap:5px;margin:5px 0 0;font-size:17px;line-height:1}#spot-ui .sp-fish .fc-pips i{font-style:normal;width:22px;height:22px;border-radius:50%;border:2px solid #7d8a94;box-sizing:border-box;display:grid;place-items:center;font-size:12px}
#spot-ui .sp-fish .fc-pips i.ok{background:#3fae5a;border-color:#3fae5a;color:#fff}#spot-ui .sp-fish .fc-pips i.no{background:#b7443a;border-color:#b7443a;color:#fff}#spot-ui .sp-fish .fc-pips i.cur{border-color:#fbbf24}
#spot-ui .sp-fish nav{margin-top:6px}#spot-ui .sp-fish button{min-height:44px;padding:6px 12px}
body.touch #spot-ui .sp-fish:not(.fc-result) [data-action]{display:none}
@media(min-width:601px) and (min-height:501px){#spot-ui .sp-participation.sp-fish{top:104px}}
@media(max-width:600px){#spot-ui .sp-participation.sp-fish{width:calc(100vw - 24px);display:grid;grid-template-columns:1fr auto;column-gap:10px;align-items:start}#spot-ui .sp-fish h2,#spot-ui .sp-fish p,#spot-ui .sp-fish .fc-pips{grid-column:1}#spot-ui .sp-fish nav{grid-column:2;grid-row:1/span 4;margin:0;flex-direction:column}}
@media(max-height:500px){#spot-ui .sp-participation.sp-fish{width:232px;padding:7px 9px}#spot-ui .sp-fish h2{display:none}}
.fc-pop{position:absolute;left:50%;top:11%;transform:translate(-50%,-50%);padding:6px 16px;border-radius:10px;background:#10161bd9;color:#fff;font:800 clamp(18px,4.4vw,30px)/1.15 system-ui;text-align:center;letter-spacing:.02em;pointer-events:none;white-space:nowrap;text-shadow:0 2px 6px #000a;transition:opacity .25s}
.fc-pop small{display:block;font:600 clamp(12px,2.6vw,15px)/1.3 system-ui;letter-spacing:0;white-space:normal;max-width:min(80vw,460px)}
.fc-pop.good{color:#9ff0ae}.fc-pop.warn{color:#ffd36b}.fc-pop.bad{color:#ff9d8f}
@media(max-width:600px){.fc-pop{top:27%}}`;
const REACH = 0.78; // how far ahead of the eye the hands and the catch are (m)
const isTouch = () => document.body.classList.contains('touch');
const smooth = (v) => { const t = Math.max(0, Math.min(1, v)); return t * t * (3 - 2 * t); };
const clampN = (v, a, b) => Math.max(a, Math.min(b, v));
const LANE_CAST = [CAST.left, CAST.far, CAST.right]; // lane −1, 0, 1 → who stands there
const UP = new THREE.Vector3(0, 1, 0), _v = new THREE.Vector3(), _w = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _m = new THREE.Matrix4(), _s = new THREE.Vector3(), _e = new THREE.Euler();
// what the crew and the crowd say (ours, in the spirit of the stall; not quotations)
const SAY = {
    wave: 'Come on back! Paper out, hands open!', demoA: 'Watch this one!', demoB: 'Hands under the ring. Clamp when it closes!',
    perfect: ['Clean! Did you see that?', 'Like you were born in boots!', 'That\'s a wrapper\'s catch!', 'Textbook!'], good: ['Hang on to it! It\'s slippery!', 'Ugly, but it counts!', 'Hug it, don\'t juggle it!'],
    late: ['Too slow! It\'s on the floor!', 'That one swam right past you!'], early: ['Too keen! Wait for the ring!', 'You clapped before the fish got there!'], reach: ['Other side! The fish went that way!', 'Hands under the ring, rookie!'],
    fooled: 'Ha! Made you grab!', back: ['Back here!', 'Over here, send it back!', 'To me!'], backOk: ['Got it! You\'ve got an arm!', 'Right in the hands!', 'Nice throw!'], backNo: 'Hey! Not me, the guy with his arms up!', backAuto: 'Any day now… I\'ll take that.',
    both: 'Both of them! Show-off!', perfectRound: 'Six fish, six catches! You want a job? Bring boots.', won: 'Nice hands! Welcome to the crew!', lost: 'The fish win this round. Go again, we\'ve got plenty!',
    crowdOoh: ['Ooooh!', 'Did you film that?', 'Right on the floor!'], crowdCheer: ['Yeah!', 'Nice catch!', 'Woo!'],
};

/**
 * @param ctx scene context
 * @param stage the stall's stage (pike-place-fish.js)
 * @param {{ seaActivity:Function, isOpen:()=>boolean, onStart:Function, onEnd:Function }} o
 */
export function addFishCatch(ctx, stage, { seaActivity, isOpen, onStart, onEnd }) {
    const flow = activityFlow(ctx), hands = createFishHands(), T = FISH_TOSS;
    // game aids: the landing ring, the closing ring, the dotted path
    const ringMat = () => new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.95, depthTest: false, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false });
    const landGeo = new THREE.RingGeometry(0.105, 0.125, 40), closeGeo = new THREE.RingGeometry(0.105, 0.118, 40);
    const rings = [0, 1].map(() => { const land = new THREE.Mesh(landGeo, ringMat()), close = new THREE.Mesh(closeGeo, ringMat()); for (const m of [land, close]) { m.visible = false; m.renderOrder = 20; m.frustumCulled = false; m.userData.noFloor = true; ctx.add(m); } return { land, close }; });
    const DOTS = 22, dots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.022, 6, 4), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85, depthTest: false, depthWrite: false, fog: false, toneMapped: false }), DOTS);
    dots.count = 0; dots.frustumCulled = false; dots.renderOrder = 19; dots.userData.noFloor = true; dots.name = 'fish-path-dots'; ctx.add(dots);
    (ctx.extras.sceneCleanups ||= []).push(() => { hands.dispose(); landGeo.dispose(); closeGeo.dispose(); for (const r of rings) { r.land.material.dispose(); r.close.material.dispose(); } dots.geometry.dispose(); dots.material.dispose(); });

    let engine = null, run = null, firstCatch = true, played = false;
    // per flying fish: what it is doing now
    const slot = [0, 1].map((i) => ({ f: stage.pool[i], mode: 'none', t: 0, cast: 0, lane: 0, arc: 0, dur: 1, k: 0, from: { x: 0, y: 0, z: 0 }, a: { x: 0, y: 0, z: 0 }, to: { x: 0, y: 0, z: 0 }, q0: new THREE.Quaternion(), grade: null, slapped: false }));
    const base = new THREE.Matrix4(), camQ = new THREE.Quaternion(), eye = new THREE.Vector3(), cp = { x: 0, y: 0, z: 0 }, dp = { x: 0, y: 0, z: 0 };
    const view = { laneW: 0.3, edge: 0.7, fov: 72, pitch: -0.2 };
    /** a camera-space point → world (the steady view, without the kick) */
    const world = (x, y, z, out) => { _v.set(x, y, z).applyMatrix4(base); out.x = _v.x; out.y = _v.y; out.z = _v.z; return out; };
    const catchPoint = (lane, out) => world(lane * view.laneW, -0.24, -REACH, out);
    const project = (p, cam) => { _w.set(p.x, p.y, p.z).project(cam); return { x: (_w.x + 1) / 2 * innerWidth, y: (1 - _w.y) / 2 * innerHeight }; };

    function begin(s) {
        if (!isOpen()) return false;
        if (!document.getElementById('sp-fish-css')) { const st = document.createElement('style'); st.id = 'sp-fish-css'; st.textContent = CSS; document.head.append(st); }
        let R = null;
        const ok = flow.begin(s, {
            title: 'Pike Place Fish · catch 3 of 5', action: 'Clamp!', cameraRide: true, help: '',
            started(_s, r) { R = run = setup(s, r); },
            actioned() { R?.act(); },
            key(e) { return R ? R.key(e) : false; },
            update(dt) { R?.update(dt); },
            complete() { R?.restore(true); },
            cancel() { engine?.cancel(); R?.restore(false); },
        });
        return ok;
    }

    function setup(s, r) {
        const cam = s.camera, saved = { fov: cam.fov, start: { ...r.start } };
        engine = createFishToss({ demo: !played }); onStart(s);
        // ---- the view: the catcher's place, looking out over the ice at the crew
        s.ctl.teleport(stage.catcher.x, stage.catcher.z, Math.atan2(-stage.fwd.x, -stage.fwd.z));
        const frame = () => { const a = cam.aspect, fov = a < 0.8 ? 96 : a < 1.25 ? 84 : saved.fov, pitch = a < 0.8 ? -0.3 : -0.2;
            if (fov === view.fov && pitch === view.pitch && view.aspect === a) return; view.fov = fov; view.pitch = pitch; view.aspect = a;
            cam.fov = fov; cam.updateProjectionMatrix(); s.ctl.pitch = pitch; s.ctl.place?.(); cam.rotation.set(0, 0, 0); cam.position.set(0, 0, 0); cam.updateWorldMatrix(true, false);
            base.copy(cam.matrixWorld); camQ.setFromRotationMatrix(base); eye.setFromMatrixPosition(base);
            view.edge = REACH * Math.tan(fov * Math.PI / 360) * a; view.laneW = Math.min(0.36, view.edge * 0.52); };
        view.fov = -1; frame();
        cam.add(hands.group); hands.group.visible = true;
        // ---- the panel: one line of control (by device), one of what is going on, five pips
        r.ui.classList.add('sp-fish'); const help = r.ui.querySelector('[data-help]'), pips = document.createElement('div'); pips.className = 'fc-pips'; pips.setAttribute('aria-hidden', 'true'); pips.innerHTML = '<i></i><i></i><i></i><i></i><i></i>'; r.status.after(pips);
        const pop = document.createElement('div'); pop.className = 'fc-pop'; pop.setAttribute('aria-hidden', 'true'); pop.style.opacity = '0'; s.ui.el.append(pop);
        let helpText = '', statusText = '', popT = 0, pipKey = '';
        const setHelp = (t) => { if (t !== helpText) { helpText = t; help.textContent = t; } }, setStatus = (t) => { if (t !== statusText) { statusText = t; r.status.textContent = t; } };
        const showPop = (text, sub = '', cls = '', dur = 1.3) => { pop.className = 'fc-pop ' + cls; pop.textContent = text; if (sub) { const sm = document.createElement('small'); sm.textContent = sub; pop.append(sm); } pop.style.opacity = '1'; popT = dur; };
        const result = []; // per throw: true caught, false dropped

        // ---- input: where the hands should be (lanes), and the one button
        let target = 0, vis = 0, clampK = 0, clampHold = 0, reach = 0, tossT = -1, slipT = -1, kick = 0, shake = 0, down = false, clock = 0, tuckN = 0, resultT = -1, sayN = 0, over = false, heldSlot = -1;
        const lanePx = (cx) => clampN(((cx - innerWidth / 2) / (innerWidth / 2)) * view.edge / view.laneW, -1.3, 1.3);
        const scene = (e) => !(e.target instanceof Element) || !e.target.closest('button, a, input, select, label, .sp-participation, .sp-panel, #pause-menu, #cond-panel');
        const onMove = (e) => { if (e.pointerType === 'mouse' || down) target = document.pointerLockElement ? clampN(target + (e.movementX || 0) / 220, -1.3, 1.3) : lanePx(e.clientX); };
        const onDown = (e) => { if (!scene(e) || (e.pointerType === 'mouse' && e.button !== 0)) return; down = true; if (!document.pointerLockElement) target = lanePx(e.clientX); e.preventDefault(); act(); };
        const onUp = () => { down = false; };
        window.addEventListener('pointermove', onMove, true); window.addEventListener('pointerdown', onDown, true); window.addEventListener('pointerup', onUp, true); window.addEventListener('pointercancel', onUp, true);
        const pick = (list) => list[sayN++ % list.length];

        function restart() { engine = createFishToss({ demo: false }); result.length = 0; over = false; resultT = -1; r.ui.classList.remove('fc-result'); r.button.textContent = 'Clamp!'; stage.hideFish(); stage.clearRest(); for (const sl of slot) sl.mode = 'none'; heldSlot = -1; tuckN = 0; pop.style.opacity = '0'; }
        function act() {
            if (!engine || !run) return;
            if (over) { if (engine.snapshot().state === 'lost') restart(); return; }
            const res = engine.clamp(target); if (!res) return;
            const q = engine.snapshot();
            if (res === 'release') { tossT = 0; clampHold = 0; return; }
            clampHold = res === 'perfect' || res === 'good' ? 0.3 : T.busy; clampK = Math.max(clampK, 0.6); vis = target;
            if (res === 'early') { showPop('TOO EARLY', 'Wait until the ring closes on the fish', 'warn'); stage.sound('catch', 0.4); }
            else if (res === 'reach') { showPop('WRONG SIDE', 'Put your hands under the ring first', 'warn'); stage.sound('catch', 0.4); }
            else if (res === 'fooled') { showPop('FAKE!', 'He never let go', 'warn'); stage.say(q.from, SAY.fooled); stage.react('laugh'); stage.sound('laugh', 0.7); }
        }
        const key = (e) => {
            const left = e.code === 'KeyA' || e.code === 'ArrowLeft', right = e.code === 'KeyD' || e.code === 'ArrowRight';
            if (!left && !right && e.code !== 'Space') return false;
            if (e.type === 'keydown' && !e.repeat) { if (e.code === 'Space') act(); else target = clampN(Math.round(target) + (left ? -1 : 1), -1, 1); }
            return true;
        };

        // ---- one event of the engine → crew, crowd, sound, words
        function on(e, q) {
            const C = FISH_ROUND[q.index];
            if (e.type === 'demo-throw') { stage.hold(CAST.left, slot[0].from, 0.3); slot[0].mode = 'demo'; stage.pose(CAST.left, 'cheer', 0.5); stage.pose(CAST.right, 'cheer', T.demoDur); stage.sound('whoosh', 0.8); }
            else if (e.type === 'demo-catch') { slot[0].mode = 'demo-held'; slot[0].t = 0; stage.pose(CAST.right, 'point', 1.4); stage.sound('slap', 0.9); stage.splash(slot[0].f.group.position, 8); stage.say(CAST.right, SAY.demoB); stage.react('cheer'); showPop('CLAMP!', 'as the ring closes', 'good', 1.2); }
            else if (e.type === 'call') { played = true; // (the demonstration is shown until it has been seen through once)
                if (heldSlot >= 0 && slot[heldSlot].mode === 'held') slot[heldSlot].mode = 'none';
                for (let i = 0; i < 2; i++) { const f = C.fish[i], sl = slot[i]; if (!f) { if (sl.mode !== 'tuck' && sl.mode !== 'rested') sl.mode = 'none'; continue; } sl.f.group.scale.setScalar(FISH_SCALE); sl.mode = 'wind'; sl.t = 0; sl.cast = f.from; sl.lane = f.lane; sl.arc = f.arc; sl.dur = f.dur; sl.grade = null; stage.pose(f.from, 'point', C.call + (C.fake || 0) + f.delay + 0.1); }
                heldSlot = -1; tuckN = 0; stage.hush(); stage.say(q.from, C.shout); stage.sound('calls', 1); for (let i = 0; i < 3; i++) if (!C.fish.some((f) => f.from === i)) stage.home(i);
            }
            else if (e.type === 'echo') { const other = (q.from + 1) % 3; stage.say(C.fish.some((f) => f.from === other) ? (q.from + 2) % 3 : other, C.echo); stage.react('phones'); }
            else if (e.type === 'fake') { stage.pose(q.from, 'cheer', 0.4); stage.sound('whoosh', 0.45); }
            else if (e.type === 'throw') { const sl = slot[e.i]; stage.hold(sl.cast, sl.from, 0.3); sl.mode = 'air'; sl.t = 0; stage.pose(sl.cast, 'cheer', 0.55); stage.sound('whoosh', 1); if (C.real) stage.say(sl.cast, C.real); }
            else if (e.type === 'catch') {
                const sl = slot[e.i]; sl.mode = 'held'; sl.t = 0; sl.grade = e.grade; sl.q0.copy(sl.f.group.quaternion); sl.a.x = sl.f.group.position.x; sl.a.y = sl.f.group.position.y; sl.a.z = sl.f.group.position.z; heldSlot = e.i;
                stage.sound('slap', 1); stage.sound('catch', 0.5); stage.splash(sl.a, e.grade === 'perfect' ? 14 : 7); kick = e.grade === 'perfect' ? 1 : 0.6; stage.react('cheer'); stage.sound('cheer', e.grade === 'perfect' ? 0.8 : 0.45);
                if (e.grade === 'good') slipT = 0;
                showPop(e.grade === 'perfect' ? 'PERFECT CATCH!' : 'GOT IT… slippery!', '', 'good');
                const both = q.count === 2 && q.fish[0].st === 2 && q.fish[1].st === 2;
                stage.say(sl.cast, both ? SAY.both : pick(SAY[e.grade])); if (sayN % 2) stage.heckle(pick(SAY.crowdCheer), sayN);
                s.progress.fish = (s.progress.fish || 0) + 1; if (firstCatch) { firstCatch = false; seaActivity(s, 'lm-pike-fish', 'pike-place'); }
            }
            else if (e.type === 'miss') {
                const sl = slot[e.i], bounce = e.why === 'early' && Math.abs(target - sl.lane) <= T.reach;
                sl.mode = bounce ? 'bounce' : 'past'; sl.t = 0; sl.slapped = false; sl.k = 1 + T.late / sl.dur; sl.a.x = sl.f.group.position.x; sl.a.y = sl.f.group.position.y; sl.a.z = sl.f.group.position.z;
                if (bounce) { world(sl.lane * 0.3, 0, -2.1, sl.to); sl.to.y = stage.iceY ?? sl.a.y - 0.3; stage.sound('catch', 0.5); }
                shake = 0.5; stage.sound('groan', 0.8); stage.react('ooh');
                showPop(e.why === 'early' ? 'TOO EARLY' : e.why === 'reach' ? 'WRONG SIDE' : 'TOO LATE', e.why === 'early' ? 'It bounced off your knuckles onto the ice' : e.why === 'reach' ? 'It flew past your hands' : 'It sailed right past you', 'bad', 1.5);
                stage.say(sl.cast, pick(SAY[e.why] || SAY.late), ''); stage.heckle(pick(SAY.crowdOoh), sayN);
            }
            else if (e.type === 'return') { stage.face(q.back, stage.catcher.x, stage.catcher.z); stage.pose(q.back, 'cheer', T.returnMax); stage.say(q.back, pick(SAY.back)); }
            else if (e.type === 'back') { const sl = slot[heldSlot < 0 ? 0 : heldSlot], who = e.auto ? q.back : LANE_CAST[q.backAim + 1]; sl.mode = 'back'; sl.t = 0; sl.cast = who; sl.a.x = sl.f.group.position.x; sl.a.y = sl.f.group.position.y; sl.a.z = sl.f.group.position.z;
                stage.hold(who, sl.to, e.ok ? 0.35 : 0); if (e.auto) { tossT = 0; clampHold = 0; stage.say(q.back, SAY.backAuto); } stage.sound('whoosh', 0.9); stage.pose(q.back, 'cheer', T.back); }
            else if (e.type === 'back-catch') { const sl = slot[heldSlot < 0 ? 0 : heldSlot]; sl.mode = 'stow'; sl.t = 0; sl.a.x = sl.to.x; sl.a.y = sl.to.y; sl.a.z = sl.to.z; stage.pose(sl.cast, 'point', 0.5); stage.sound('slap', 0.8); stage.splash(sl.to, 6); if (!q.backAuto) { stage.say(sl.cast, pick(SAY.backOk)); stage.react('cheer'); showPop('NICE THROW!', '', 'good', 0.9); } }
            else if (e.type === 'back-miss') { const sl = slot[heldSlot < 0 ? 0 : heldSlot]; sl.mode = 'fall'; sl.t = 0; sl.a.x = sl.to.x; sl.a.y = sl.to.y; sl.a.z = sl.to.z; _v.set(stage.cast[sl.cast].x, 0, stage.cast[sl.cast].z); sl.to.x = sl.a.x + (stage.catcher.x - _v.x) * 0.12; sl.to.z = sl.a.z + (stage.catcher.z - _v.z) * 0.12; sl.to.y = stage.groundY(sl.to) + 0.07;
                stage.pose(sl.cast, 'wave', 1.4); stage.say(sl.cast, SAY.backNo, ''); stage.react('laugh'); stage.sound('laugh', 0.7); stage.sound('slap', 0.7); showPop('WRONG MONGER', 'Aim at the one with his arms up', 'warn', 1.3); }
            else if (e.type === 'won' || e.type === 'lost') {
                over = true; resultT = 0; const won = e.type === 'won';
                for (let i = 0; i < 3; i++) { stage.face(i, stage.catcher.x, stage.catcher.z); stage.pose(i, won ? 'cheer' : 'wave', 2.2); }
                stage.say(q.from, q.perfectRound ? SAY.perfectRound : won ? SAY.won : SAY.lost); stage.sound(won ? 'cheer' : 'groan', 1); if (won) stage.react('cheer');
                showPop(q.perfectRound ? 'PERFECT ROUND!' : won ? `${q.catches} OF ${q.throws}` : `${q.catches} OF ${q.throws}`, q.perfectRound ? 'Every fish caught' : won ? 'Honorary fishmonger' : 'Three catches make the crew: try again', won ? 'good' : 'bad', 4);
                if (!won) { r.ui.classList.add('fc-result'); r.button.textContent = 'Try again'; }
            }
        }

        function update(dt) {
            if (!engine) return;
            clock += dt; frame();
            const ev = engine.tick(dt); let q = engine.snapshot();
            for (let n = 0; n < ev.length; n++) on(ev[n], q);
            if (q.thrown > result.length) result.push(q.state === 'caught');
            if (q.state === 'demo' && q.time < dt + 1e-6) { stage.say(CAST.left, SAY.demoA); stage.say(CAST.far, SAY.wave); slot[0].mode = 'wind'; slot[0].t = 0; slot[0].cast = CAST.left; stage.pose(CAST.left, 'point', T.demoThrow + 0.1); }

            // ---- hands
            vis += (target - vis) * Math.min(1, dt * 16);
            clampHold -= dt; const holding = heldSlot >= 0 && slot[heldSlot].mode === 'held';
            clampK += ((holding || clampHold > 0 ? 1 : 0) - clampK) * Math.min(1, dt * (clampHold > 0 || holding ? 26 : 9));
            let want = 0; for (let i = 0; i < 2; i++) { const f = q.fish[i]; if (f.st === 1 && Math.abs(target - f.lane) < 0.8) want = Math.max(want, smooth((f.k - 0.5) / 0.4)); }
            if (q.state === 'return') want = 0.25;
            reach += (want - reach) * Math.min(1, dt * 12);
            if (tossT >= 0) { tossT += dt; if (tossT > 0.6) tossT = -1; }
            if (slipT >= 0) { slipT += dt; if (slipT > 0.8) slipT = -1; }
            const toss = tossT < 0 ? (q.state === 'return' ? -0.55 * smooth(q.time / 0.5) : 0) : tossT < 0.14 ? -0.55 + 1.55 * (tossT / 0.14) : 1 - smooth((tossT - 0.14) / 0.46);
            hands.pose({ x: vis * view.laneW, reach, clamp: clampK, toss, slip: slipT < 0 ? 0 : slipT / 0.8, t: clock, y: view.aspect < 0.8 ? -0.33 : -0.3 });
            // the impact: a short dip of the view, a shake on a miss
            kick *= Math.exp(-dt * 9); shake *= Math.exp(-dt * 7);
            cam.rotation.set(-0.035 * kick + Math.sin(clock * 47) * 0.006 * shake, Math.sin(clock * 39) * 0.008 * shake, 0.012 * kick);

            // ---- the fish
            let ringN = 0, dotN = 0;
            for (let i = 0; i < 2; i++) {
                const sl = slot[i], f = sl.f, eq = q.fish[i]; sl.t += dt;
                if (sl.mode === 'none') { f.group.visible = false; continue; }
                if (sl.mode === 'wind') { // up off the ice, the wind-up; the fake: a lunge with the fish held high, nothing leaves
                    const C = q.state === 'demo' ? null : FISH_ROUND[q.index], len = C ? C.call : T.demoThrow, u = q.state === 'call' || q.state === 'demo' ? clampN(q.time / len, 0, 1) : 1, tgt = q.state === 'demo' ? stage.cast[CAST.right] : stage.catcher;
                    let wind = -0.95 * smooth(u / 0.4) * (1 - smooth((u - 0.74) / 0.26)), lift = 0.3 * smooth((u - 0.7) / 0.3);
                    if (q.state === 'fake') { const p = q.time / q.fakeFor; lift = 0.3 + 0.45 * Math.sin(Math.min(1, p / 0.45) * Math.PI); wind = -0.8 * smooth((p - 0.3) / 0.3) * (1 - smooth((p - 0.78) / 0.22)); }
                    if (q.state === 'flight' && eq.st === 0) { const p = q.time / Math.max(0.01, eq.delay); wind = -0.9 * (1 - smooth((p - 0.7) / 0.3)); lift = 0.3 * smooth((p - 0.7) / 0.3); }
                    stage.face(sl.cast, tgt.x, tgt.z, wind); stage.carry(f, sl.cast, lift, clock);
                    if (sl.t < 0.45) { const p = stage.stow[sl.cast], e = smooth(sl.t / 0.45), h = f.group.position; h.set(p.x + (h.x - p.x) * e, p.y - 0.2 + (h.y - p.y + 0.2) * e, p.z + (h.z - p.z) * e); f.group.scale.setScalar(FISH_SCALE * Math.min(1, 0.4 + e)); }
                }
                else if (sl.mode === 'demo') { stage.hold(CAST.right, sl.to, 0.1); const k = clampN(q.demoK, 0, 1); stage.fly(f, sl.from, sl.to, k, 0.9, 1, clock); ring(ringN++, sl.to, 1 - k, T.demoDur * (1 - k)); dotN = path(dotN, sl.from, sl.to, k, 0.9); }
                else if (sl.mode === 'demo-held') { if (sl.t < 1) stage.carry(f, CAST.right, 0.1, clock); else { if (sl.t - dt < 1) stage.hold(CAST.right, sl.a, 0.1); stage.face(CAST.right, stage.stow[CAST.right].x, stage.stow[CAST.right].z); stage.stowTo(f, sl.a, CAST.right, (sl.t - 1) / 0.9); if (sl.t > 1.9) { sl.mode = 'none'; stage.home(CAST.right); } } }
                else if (sl.mode === 'air') { catchPoint(sl.lane, sl.to); stage.fly(f, sl.from, sl.to, eq.k, sl.arc, sl.dur < 1 ? 0.5 : 1, clock); ring(ringN++, sl.to, clampN(eq.left / Math.min(sl.dur, 1.2), 0, 1), eq.left, eq.now, eq.perfect); dotN = path(dotN, sl.from, sl.to, eq.k, sl.arc); }
                else if (sl.mode === 'held') { // across the paper, flank to the eye; a slippery one slides and is grabbed again
                    const u = clampN(sl.t / 0.12, 0, 1), wr = sl.grade === 'good' ? Math.exp(-sl.t * 3.2) : Math.exp(-sl.t * 9);
                    world(vis * view.laneW + (sl.grade === 'good' ? Math.sin(sl.t * 21) * 0.035 * wr : 0), -0.21 - (sl.grade === 'good' ? Math.sin(Math.min(1, sl.t / 0.8) * Math.PI) * 0.09 : 0) + reach * 0.07 + Math.min(0, toss) * 0.06, -REACH - reach * 0.12 - Math.min(0, toss) * 0.14, cp);
                    f.group.position.set(sl.a.x + (cp.x - sl.a.x) * u, sl.a.y + (cp.y - sl.a.y) * u, sl.a.z + (cp.z - sl.a.z) * u);
                    _q.copy(camQ).multiply(_q2.setFromEuler(_e.set(0, -Math.PI / 2, 0.75 + Math.sin(sl.t * 19) * 0.5 * wr, 'YXZ'))); f.group.quaternion.copy(sl.q0).slerp(_q, u); f.flex(Math.sin(sl.t * 23) * 0.5 * wr); f.group.visible = true;
                    if (q.count === 2 && i === 0 && sl.t > 0.4 && (q.state === 'flight' || heldSlot === 1)) { sl.mode = 'tuck'; sl.t = 0; sl.a.x = f.group.position.x; sl.a.y = f.group.position.y; sl.a.z = f.group.position.z; sl.q0.copy(f.group.quaternion); if (heldSlot === 0) heldSlot = -1; clampHold = 0; }
                }
                else if (sl.mode === 'tuck') { // the first of two goes under the arm
                    const u = smooth(sl.t / 0.3); world(-view.edge * 0.62, -0.36, -0.5, cp); f.group.position.set(sl.a.x + (cp.x - sl.a.x) * u, sl.a.y + (cp.y - sl.a.y) * u, sl.a.z + (cp.z - sl.a.z) * u);
                    _q.copy(camQ).multiply(_q2.setFromEuler(_e.set(0.5, 0.25, 1.2, 'YXZ'))); f.group.quaternion.copy(sl.q0).slerp(_q, u); f.flex(0); }
                else if (sl.mode === 'past') { sl.k += dt / sl.dur; stage.fly(f, sl.from, sl.to, sl.k, sl.arc, sl.dur < 1 ? 0.5 : 1, clock); if (!sl.slapped && sl.k > 1.3) { sl.slapped = true; stage.sound('slap', 0.8); } if (sl.k > 1.5) sl.mode = 'none'; }
                else if (sl.mode === 'bounce' || sl.mode === 'fall') { const d = sl.mode === 'fall' ? 0.4 : 0.5, u = sl.t / d; stage.fly(f, sl.a, sl.to, Math.min(1, u), sl.mode === 'fall' ? 0.1 : 0.22, 0.75, clock);
                    if (u >= 1) { f.group.position.set(sl.to.x, sl.to.y, sl.to.z); f.group.quaternion.setFromEuler(_e.set(sl.mode === 'fall' ? 0 : 0.2, Math.atan2(stage.fwd.x, stage.fwd.z) + 0.5 + i, Math.PI / 2, 'YXZ')); if (sl.mode === 'bounce') { stage.sound('slap', 1); stage.splash(sl.to, 8); } stage.rest(f); sl.mode = 'rested'; } }
                else if (sl.mode === 'back') { stage.fly(f, sl.a, sl.to, clampN(sl.t / T.back, 0, 1), 0.9, 1, clock); }
                else if (sl.mode === 'stow') { stage.face(sl.cast, stage.stow[sl.cast].x, stage.stow[sl.cast].z); stage.stowTo(f, sl.a, sl.cast, clampN(sl.t / (T.backEnd - 0.05), 0, 1)); if (sl.t >= T.backEnd - 0.05) { sl.mode = 'none'; f.group.scale.setScalar(FISH_SCALE); stage.home(sl.cast); } }
            }
            // the throw back: a ring over the monger who wants it, the dotted path to wherever the hands aim
            if (q.state === 'return') { const lane = clampN(Math.round(target), -1, 1), who = LANE_CAST[lane + 1], sl = slot[heldSlot < 0 ? 0 : heldSlot];
                stage.hold(q.back, cp, 0.55); ring(ringN++, cp, 0.25 + Math.sin(clock * 6) * 0.12, 9, who === q.back, who === q.back, 2.2);
                stage.hold(who, _s, 0.35); cp.x = _s.x; cp.y = _s.y; cp.z = _s.z; dotN = path(dotN, sl.f.group.position, cp, 0.02, 0.9, who === q.back, true); }
            for (let i = ringN; i < 2; i++) { rings[i].land.visible = false; rings[i].close.visible = false; }
            dots.count = dotN; if (dotN) dots.instanceMatrix.needsUpdate = true;

            // ---- words
            q = engine.snapshot(); const touch = isTouch();
            if (q.state === 'demo') setHelp('Watch the crew: hands under the ring, clamp as it closes.');
            else if (q.state === 'return' || q.state === 'back') setHelp(touch ? 'Throw it back: tap the monger with his arms up.' : 'Throw it back: aim at the monger with his arms up, then click or Space.');
            else if (over) setHelp(q.state === 'won' ? 'Caught with the crew.' : touch ? 'Tap Try again for five more.' : 'Press E for five more.');
            else setHelp(touch ? 'Tap the ring as it closes on the fish. Drag to slide your hands.' : 'Hands: mouse or A / D. Clamp: click or Space as the ring closes on the fish.');
            const C = FISH_ROUND[q.index], nth = `Throw ${Math.min(q.throws, q.index + 1)} of ${q.throws}`;
            setStatus(q.state === 'demo' ? 'The crew show you one first.' : over ? `${q.catches} of ${q.throws} throws caught (${q.fishCaught} of ${q.total} fish).` : q.state === 'call' ? `${nth} · he is winding up…` : q.state === 'fake' ? `${nth} · wait for it…` : q.state === 'flight' ? `${nth} · ${q.catchNow ? 'clamp now!' : 'hands under the ring'}` : q.state === 'return' ? `${nth} · throw it back` : `${nth} · ${q.catches} caught, ${q.need} make the crew`);
            const key2 = result.join() + '|' + q.index + '|' + over; if (key2 !== pipKey) { pipKey = key2; for (let i = 0; i < 5; i++) { const el = pips.children[i]; el.className = i < result.length ? (result[i] ? 'ok' : 'no') : (i === q.index && !over ? 'cur' : ''); el.textContent = i < result.length ? (result[i] ? '✓' : '✕') : ''; } }
            r.progress.value = q.catches / q.need; r.busy = false;
            if (popT > 0) { popT -= dt; if (popT <= 0) pop.style.opacity = '0'; }
            if (q.state === 'won' && resultT >= 0) { resultT += dt; if (resultT > 2.6) { resultT = -1; flow.complete(); } }
        }
        /** the landing ring at p and the ring that closes on it (k 1 → 0 as the fish arrives) */
        function ring(n, p, k, left, now = false, perfect = false, size = 1) {
            if (n > 1) return; const R = rings[n], col = perfect ? '#59e37a' : now ? '#ffd24a' : '#ffffff';
            R.land.visible = true; R.land.position.set(p.x, p.y, p.z); R.land.quaternion.copy(camQ); R.land.material.color.set(col); R.land.scale.setScalar((perfect ? 1.12 : 1) * size);
            R.close.visible = left < 8; R.close.position.set(p.x, p.y, p.z); R.close.quaternion.copy(camQ); R.close.scale.setScalar((1 + 2.4 * Math.max(0, k)) * size); R.close.material.color.set(col); R.close.material.opacity = 0.55 + 0.4 * (1 - Math.max(0, k));
        }
        /** dots along the rest of a throw's path */
        function path(n, from, to, k, arc, hot = false, away = false) {
            for (let j = 1; j <= 11 && n < DOTS; j++) { const u = away ? j / 12 : 1 - Math.pow(1 - j / 12, 2.2); if (u <= k + 0.03) continue; arcPoint(from, to, u, arc, dp); _m.compose(_v.set(dp.x, dp.y, dp.z), _q.identity(), _s.setScalar(away ? 0.8 + u * 2.2 : 1.5 - u * 0.9)); dots.setMatrixAt(n++, _m); } // closer together towards the hands, where the view stretches the path
            dots.material.color.set(hot ? '#59e37a' : '#ffffff'); return n;
        }
        function restore(done) {
            if (!run) return; run = null;
            window.removeEventListener('pointermove', onMove, true); window.removeEventListener('pointerdown', onDown, true); window.removeEventListener('pointerup', onUp, true); window.removeEventListener('pointercancel', onUp, true);
            hands.group.visible = false; hands.group.removeFromParent(); pop.remove(); dots.count = 0; for (const R of rings) { R.land.visible = false; R.close.visible = false; }
            for (const sl of slot) sl.mode = 'none';
            cam.fov = saved.fov; cam.updateProjectionMatrix(); cam.rotation.set(0, 0, 0); cam.position.set(0, 0, 0); s.ctl.pitch = 0;
            const q = engine?.snapshot(); engine = null; onEnd(s);
            s.ctl.teleport(saved.start.x, saved.start.z, saved.start.heading);
            if (done && q) seaActivity(s, 'lm-pike-fish-crew', 'pike-place', '🎣 Honorary fishmonger', q.perfectRound ? 'Every fish caught, both of the double included. The crew have thrown fish to their wrappers since the 1980s, up to 200 tosses a day.' : `${q.catches} of ${q.throws} throws caught over the ice. The crew have thrown fish to their wrappers since the 1980s, up to 200 tosses a day.`);
        }
        return { act, key, update, restore, get target() { return target; }, set target(v) { target = v; } };
    }

    return {
        begin,
        get active() { return !!run; },
        /** the engine's state, plus where the hands are (lanes) */
        snapshot() { if (!engine || !run) return null; const q = engine.snapshot(); q.hand = run.target; return q; },
        /** screen positions (CSS px) of what the player aims at: the landing ring of each fish in the air, the monger who wants it back */
        screen(cam) { if (!engine || !run) return null; const q = engine.snapshot(), out = { rings: [], back: null, lanes: [-1, 0, 1].map((l) => project(catchPoint(l, cp), cam).x) };
            for (let i = 0; i < 2; i++) if (q.fish[i].st === 1) out.rings.push({ i, lane: q.fish[i].lane, left: q.fish[i].left, ...project(catchPoint(q.fish[i].lane, cp), cam) });
            if (q.state === 'return') out.back = { cast: q.back, ...project(stage.hold(q.back, cp, 0.2), cam) };
            return out; },
    };
}
