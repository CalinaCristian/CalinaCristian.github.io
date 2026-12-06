// "Mat în două" at La Șahiști (Cișmigiu): a regular sets up a chess problem on a concrete table and bets you cannot
// solve it in a minute. White to move and mate in two: tap (or click) a white piece, then the square it goes to; with
// the keyboard, the arrows move a marker over the board and E / Enter picks up and puts down. A wrong first move is
// answered on the board (the regular plays the defence that refutes it) and the pieces go back; the clock keeps
// running. Solving the first problem is the activity; two more follow for whoever stays. The rules and the proof that
// each problem is sound are in chess-problem.js / game/dev/chess-problem.test.mjs.
//
//   chessPuzzle(ctx, { x, y, z, source, onDone }) (x, z: the table; y: its top) → the board group
import * as THREE from '../../vendor/three.module.min.js';
import { GeoBatch, M } from './kit.js';
import { activityFlow, activityBlocked } from './participation.js';
import { PROBLEMS, createAttempt, position, sqName } from './chess-problem.js';
import { castPeople, createVoice, panelLine, yawToward } from './spot-cast.js';

const SQ = 0.075, LIMIT = 60;
const KIND = { P: 'pawn', R: 'rook', N: 'knight', B: 'bishop', Q: 'queen', K: 'king' };

// What the regular and the onlooker say. [Romanian, English]; reviewed list: game/research/bucharest-spots.md.
export const CHESS_LINES = {
    bet: [['Albul mută și dă mat în două. Ai un minut, tinere.', 'White to move, mate in two. You have a minute, young man.']],
    again: [['Aceeași poziție. Minutul începe acum.', 'The same position. The minute starts now.']],
    next: [['Bun. Ia să vedem și asta. Tot mat în două.', "Fine. Let's see this one too. Mate in two again."]],
    last: [['Și ultima. Asta nu se vede din prima.', "And the last one. This one doesn't show itself at first glance."]],
    wrong: [['Nu-i asta. Uite cum scapă negrul.', "That's not it. Watch how Black gets away."], ['Frumoasă mutare. Păcat că nu-i mat.', "A pretty move. Pity it isn't mate."], ['Nu, nu. Le pun la loc și mai gândește-te.', "No, no. I'll put them back, and you think again."]],
    stalemate: [['Pat! Negrul nu mai are mutare. Asta nu-i mat.', "Stalemate! Black has no move left. That isn't mate."]],
    key: [['Hm. Asta era. Și acum?', 'Hm. That was it. And now?']],
    wrongMate: [['Era un mat acolo. Dar nu ăsta.', 'There was a mate there. But not this one.']],
    quarter: [['Mai ai un sfert de minut.', 'You have a quarter of a minute left.']],
    timeout: [['Gata minutul. Pariul e al meu.', 'The minute is up. The bet is mine.']],
    retry: [['Mai încerci o dată? Minutul e gratis.', 'One more try? The minute is free.']],
    solved: [['Mat. Bravo, tinere. Pariul e al dumitale.', 'Mate. Well done, young man. The bet is yours.'], ['Mat și ăsta. Începi să mă îngrijorezi.', "Mate again. You're starting to worry me."], ['Dumneata ai mai jucat.', 'You, sir, have played before.']],
    leave: [['Te mai aștept. Problema nu pleacă nicăieri.', "I'll be waiting. The problem isn't going anywhere."]],
    // the onlooker, by the piece that was moved wrongly
    kibitz: { N: ['Aoleu, calul…', 'Oh dear, the knight…'], R: ['Aoleu, tura…', 'Oh dear, the rook…'], B: ['Aoleu, nebunul…', 'Oh dear, the bishop…'], Q: ['Cu dama se grăbesc toți.', 'Everybody rushes in with the queen.'], K: ['Regele? Regele stă cuminte.', 'The king? The king sits still.'], P: ['Pionul nu te scapă.', "The pawn won't save you."] },
    kibitzKey: [['A văzut-o!', 'He saw it!']],
};

/** the six piece shapes, one white geometry each (coloured per instance) */
function pieceGeometry(kind) {
    const b = new GeoBatch(); b.cyl(0, 0, 0, .025, .012, '#fff', 'paint', 10); b.cyl(0, .012, 0, .013, kind === 'pawn' ? .035 : .05, '#fff', 'paint', 8);
    if (kind === 'rook') b.cyl(0, .06, 0, .023, .018, '#fff', 'paint', 8);
    else if (kind === 'knight') { b.box(.006, .055, 0, .026, .04, .024, '#fff', 'paint', 0, 0, -.35); b.box(.014, .084, 0, .035, .018, .024, '#fff', 'paint'); }
    else { const h = kind === 'pawn' ? .06 : kind === 'bishop' ? .08 : .095; b.sphere(0, h, 0, .02, .022, .02, '#fff', 'paint', 8, 6);
        if (kind === 'king') { b.box(0, h + .018, 0, .008, .025, .008, '#fff', 'paint'); b.box(0, h + .029, 0, .023, .007, .008, '#fff', 'paint'); }
        if (kind === 'queen') b.cyl(0, h + .016, 0, .016, .008, '#fff', 'paint', 8); }
    return b.build('chess-piece').children[0];
}

export function chessPuzzle(ctx, { x, y, z, source, onDone }) {
    const flow = activityFlow(ctx), root = new THREE.Group(); root.name = 'cismigiu-chess-problem'; root.userData.noFloor = true; ctx.add(root);
    // the visitor sits on the east seat and plays White: rank 1 nearest, the a-file on the left (south)
    const at = (i) => ({ x: x + (3.5 - (i >> 3)) * SQ, z: z + (3.5 - (i & 7)) * SQ }), top = y + .006;
    { const b = new GeoBatch(); b.box(x, y + .001, z, .62, .004, .62, '#3a3a3a', 'paint');
        for (let i = 0; i < 64; i++) if (((i >> 3) + (i & 7)) % 2 === 1) { const p = at(i); b.box(p.x, y + .0052, p.z, SQ, .0008, SQ, '#e8e4d8', 'paint'); }
        root.add(b.build('chess-problem-board', { castShadow: false })); }
    const pools = {}, tint = { true: new THREE.Color('#f1e6cd'), false: new THREE.Color('#332e2a') };
    for (const kind of Object.values(KIND)) { const g = pieceGeometry(kind), im = new THREE.InstancedMesh(g.geometry, g.material, 10); im.name = 'chess-' + kind; im.castShadow = true; im.count = 0; im.frustumCulled = false; root.add(im); pools[kind] = im; }
    const glow = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, toneMapped: false, fog: false });
    const ring = new THREE.TorusGeometry(.031, .0035, 6, 24); ring.rotateX(Math.PI / 2);
    const marker = (geo, mat, n, name) => { const m = new THREE.InstancedMesh(geo, mat, n); m.name = name; m.count = 0; m.frustumCulled = false; m.userData.noAudit = true; m.renderOrder = 3; root.add(m); return m; };
    const selRing = marker(ring, glow('#ffd34d', 1), 1, 'chess-selected'), curRing = marker(ring, glow('#ffffff', .9), 1, 'chess-cursor'), dots = marker(new THREE.CylinderGeometry(.014, .014, .002, 14), glow('#4ade80', .9), 28, 'chess-targets');
    // ---- the regular (seated opposite) and an onlooker; both fictional
    const cast = castPeople(ctx, [
        { x: x - .95, y: y - .8, z, yaw: -Math.PI / 2, pose: 'sit', phase: .7, scale: .97, dress: { top: '#5a4a3c', bottom: '#3b3a36', skin: '#d0aa88', hair: '#b9b6ae', acc: '#6b5a48' } },
        { x: x - 1.15, y: y - .8, z: z - 1.05, yaw: yawToward({ x: x - 1.15, z: z - 1.05 }, { x, z }), pose: 'stand', phase: 1.9, dress: { top: '#3f4c5a', bottom: '#4a4640', skin: '#c9a384', hair: '#77736c', acc: '#2f3338', flags: 4 } },
    ], { name: 'chess-regular-and-onlooker-fictional' });
    const voice = createVoice(), REG = { el: null }, KIB = { el: null }, mouth = [{ x: x - .93, y: y + .62, z }, { x: x - 1.15, y: y + .7, z: z - 1.05 }];
    const pickLine = (list, n = Math.floor(Math.random() * list.length)) => list[Math.min(list.length - 1, n)];
    const regular = (s, line, o) => voice.say(s, REG, mouth[0], line, o), onlooker = (s, line) => voice.say(s, KIB, mouth[1], line);

    // ---- state
    let index = 0, attempt = null, pieces = [], selected = -1, cursor = -1, left = LIMIT, phase = 'idle', hold = 0, solvedHere = 0, awarded = false, saidQuarter = false, wrongN = 0, afterHold = null, panel = null;
    const events = [], record = (action, data = {}) => { events.push({ action, problem: PROBLEMS[index]?.id, ...data }); if (events.length > 200) events.shift(); };
    const layout = (pos) => { pieces = []; pos.b.forEach((p, i) => { if (p) pieces.push({ p, sq: i, ...at(i), from: null, t: 1, lift: 0, gone: false }); }); };
    const write = () => {
        const n = {}; for (const im of Object.values(pools)) im.count = 0;
        for (const q of pieces) { if (q.gone) continue; const kind = KIND[q.p.toUpperCase()], im = pools[kind], k = (n[kind] = (n[kind] || 0) + 1) - 1; if (k >= 10) continue;
            const white = q.p === q.p.toUpperCase(); im.setMatrixAt(k, M(q.x, top + q.lift, q.z, 0, white ? Math.PI : 0)); im.setColorAt(k, tint[white]); im.count = k + 1; }
        for (const im of Object.values(pools)) { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; }
        const put = (m, list) => { m.count = list.length; list.forEach((i, k) => { const p = at(i); m.setMatrixAt(k, M(p.x, top + .003, p.z)); }); m.instanceMatrix.needsUpdate = true; };
        const live = phase === 'play'; put(selRing, live && selected >= 0 ? [selected] : []); put(curRing, live && cursor >= 0 ? [cursor] : []); put(dots, live && selected >= 0 ? attempt.targets(selected) : []);
    };
    const setUp = () => { attempt = createAttempt(PROBLEMS[index], Math.random); layout(attempt.position); selected = -1; cursor = -1; write(); };
    /** slide a piece from square a to b (a capture disappears when it lands) */
    const slide = (m) => { const mover = pieces.find((q) => q.sq === m.from && !q.gone), taken = pieces.find((q) => q.sq === m.to && !q.gone); if (!mover) return;
        mover.from = { x: mover.x, z: mover.z }; mover.to = at(m.to); mover.t = 0; mover.sq = m.to; mover.takes = taken || null; if (m.promo) mover.p = mover.p === 'P' ? m.promo.toUpperCase() : m.promo; };
    const moving = () => pieces.some((q) => q.t < 1);
    const stepPieces = (dt) => { let any = false; for (const q of pieces) { if (q.t >= 1) continue; any = true; q.t = Math.min(1, q.t + dt / .45); const k = q.t * q.t * (3 - 2 * q.t); q.x = q.from.x + (q.to.x - q.from.x) * k; q.z = q.from.z + (q.to.z - q.from.z) * k; q.lift = Math.sin(q.t * Math.PI) * .03;
        if (q.t === 1 && q.takes) { q.takes.gone = true; q.takes = null; } } return any; };
    setUp();

    const fmt = (t) => { const n = Math.max(0, Math.ceil(t)); return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`; }, touch = () => document.body.classList.contains('touch');
    /** the position in words, for whoever cannot tell a knight from a rook at this size: "White: Kc8 Ra1 b6 · Black: Ka8 Bb8 a7 b7" */
    const inWords = () => { const order = 'KQRBNP', list = (white) => pieces.filter((q) => !q.gone && (q.p === q.p.toUpperCase()) === white).sort((a, b) => order.indexOf(a.p.toUpperCase()) - order.indexOf(b.p.toUpperCase()) || a.sq - b.sq).map((q) => (q.p.toUpperCase() === 'P' ? '' : q.p.toUpperCase()) + sqName(q.sq)).join(' '); return `White: ${list(true)} · Black: ${list(false)}`; };
    function refresh() {
        const r = panel; if (!r) return; const E = touch() ? '' : ' (E)';
        if (r.diagram) { const t = inWords(); if (r.diagram.textContent !== t) r.diagram.textContent = t; }
        r.progress.value = phase === 'play' || phase === 'reply' || phase === 'undo' ? left / LIMIT : phase === 'solved' ? 1 : 0;
        if (phase === 'play') { r.button.textContent = selected >= 0 ? `Put it down${E}` : `Pick up${E}`; r.busy = false;
            r.status.textContent = `Problem ${index + 1} of ${PROBLEMS.length} · ${fmt(left)} · White mates in two. ${attempt.phase === 'second' ? 'Now the mating move.' : touch() ? 'Tap a white piece, then a green square.' : 'Click a white piece, then a green square (or arrows + E).'}`; }
        else if (phase === 'solved') { r.busy = false; r.button.textContent = index < PROBLEMS.length - 1 ? `Next problem${E}` : `Stand up${E}`; r.status.textContent = `Solved with ${fmt(left)} left. ${index < PROBLEMS.length - 1 ? 'Stay for a harder one, or stand up.' : 'That was all three.'}`; }
        else if (phase === 'timeout') { r.busy = false; r.button.textContent = `Try again${E}`; r.status.textContent = 'The minute is up. Try the same problem again, or stand up.'; }
        else { r.busy = true; r.status.textContent = `Problem ${index + 1} of ${PROBLEMS.length} · ${fmt(left)}`; }
    }
    const begin = (s, line) => { setUp(); left = LIMIT; saidQuarter = false; phase = 'play'; regular(s, line, { now: true }); record('start'); refresh(); };
    function tapSquare(i, s) {
        if (phase !== 'play' || moving() || i < 0 || i > 63) return false;
        cursor = i;
        if (selected >= 0 && attempt.targets(selected).includes(i)) { move(selected, i, s); return true; }
        selected = attempt.movable().includes(i) && i !== selected ? i : -1; write(); refresh(); return selected >= 0;
    }
    function move(from, to, s) {
        const first = attempt.phase === 'first', res = first ? attempt.first(from, to) : attempt.second(from, to); if (res.illegal) return;
        selected = -1; slide(res.move); record('move', { text: res.text, result: res.solved ? 'solved' : res.key ? 'key' : 'wrong' });
        const piece = res.move.piece.toUpperCase();
        if (res.solved) { phase = 'solved'; solvedHere++; hold = .6; afterHold = () => { regular(s, CHESS_LINES.solved[Math.min(index, 2)], { now: true }); if (!awarded) { awarded = true; onDone?.(s); } }; }
        else if (res.key) { phase = 'reply'; hold = .7; afterHold = () => { slide(res.reply); regular(s, CHESS_LINES.key[0]); if (index === 0) onlooker(s, CHESS_LINES.kibitzKey[0]); record('reply', { text: res.replyText }); phase = 'play'; }; }
        else { phase = 'reply'; hold = .7; wrongN++;
            afterHold = () => { if (res.reply) slide(res.reply);
                regular(s, res.stalemate ? CHESS_LINES.stalemate[0] : first ? pickLine(CHESS_LINES.wrong, (wrongN - 1) % CHESS_LINES.wrong.length) : CHESS_LINES.wrongMate[0], { now: true }); if (first && !res.stalemate) onlooker(s, CHESS_LINES.kibitz[piece]);
                record('refuted', { text: res.replyText || null }); phase = 'undo'; hold = 2.6; afterHold = () => { setUp(); phase = 'play'; }; }; }
        write(); refresh();
    }
    function mainAction(s) {
        if (phase === 'play') { if (cursor < 0) cursor = attempt.movable()[0] ?? 0; tapSquare(cursor, s); }
        else if (phase === 'solved') { if (index < PROBLEMS.length - 1) { index++; begin(s, CHESS_LINES[index === PROBLEMS.length - 1 ? 'last' : 'next'][0]); } else leave(); }
        else if (phase === 'timeout') begin(s, CHESS_LINES.again[0]);
    }
    const leave = () => { if (solvedHere) flow.complete(); else flow.cancel('leave'); };
    // arrows as the seated visitor sees the board: up = toward rank 8, left = toward the a-file
    const key = (e, r) => {
        if (e.type !== 'keydown' || panel !== r) return false;
        const d = { ArrowUp: 8, ArrowDown: -8, ArrowLeft: -1, ArrowRight: 1, KeyW: 8, KeyS: -8, KeyA: -1, KeyD: 1 }[e.code];
        if (d !== undefined) { if (phase === 'play') { if (cursor < 0) cursor = selected >= 0 ? selected : attempt.movable()[0] ?? 0; else { const f = (cursor & 7) + (Math.abs(d) === 1 ? d : 0), rk = (cursor >> 3) + (Math.abs(d) === 8 ? Math.sign(d) : 0); if (f >= 0 && f < 8 && rk >= 0 && rk < 8) cursor = f + 8 * rk; } write(); } return true; }
        if (['Enter', 'Space'].includes(e.code) && !(e.target instanceof Node && r.ui.contains(e.target))) { if (!e.repeat) mainAction(s0); return true; }
        return false;
    };
    let s0 = null;

    // ---- the seat: the camera sits over the east side of the board
    const view = { from: null, sit: 0 }, v3 = new THREE.Vector3();
    const placeCamera = (s, dt) => {
        const rig = s.ctl.rig; if (!rig) return; view.sit = Math.min(1, view.sit + dt / .8); const k = view.sit * view.sit * (3 - 2 * view.sit), tall = s.camera.aspect < .8;
        // (landscape: the panel sits bottom left, so the board is framed right of centre; portrait: the panel is at the top)
        const P = v3.set(x + (tall ? .62 : .5), y + (tall ? 1.0 : .62), z + (tall ? 0 : .12)), A = new THREE.Vector3(x - (tall ? .24 : .06), y, z + (tall ? 0 : .2)), dx = A.x - P.x, dy = A.y - P.y, dz = A.z - P.z, yaw = Math.atan2(-dx, -dz), pitch = Math.atan2(dy, Math.hypot(dx, dz));
        if (k < 1 && view.from) { let dyaw = yaw - view.from.yaw; dyaw = Math.atan2(Math.sin(dyaw), Math.cos(dyaw)); rig.position.lerpVectors(view.from.pos, P, k); rig.rotation.set(view.from.pitch + (pitch - view.from.pitch) * k, view.from.yaw + dyaw * k, 0, 'YXZ'); }
        else { rig.position.copy(P); rig.rotation.set(pitch, yaw, 0, 'YXZ'); }
    };
    const canvasOf = (s) => s.r3d?.renderer?.domElement || document.querySelector('canvas');
    /** the square under a screen position (nearest square centre within about a square's width), or -1 */
    const squareAt = (s, cx, cy) => {
        const cam = s.camera, rect = canvasOf(s).getBoundingClientRect(); s.ctl.rig?.updateMatrixWorld(true); cam.updateMatrixWorld(true); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
        const scr = (p) => { v3.set(p.x, top, p.z).project(cam); return [rect.left + (v3.x + 1) / 2 * rect.width, rect.top + (1 - v3.y) / 2 * rect.height]; };
        let best = -1, bd = Infinity; for (let i = 0; i < 64; i++) { const [sx, sy] = scr(at(i)), d = Math.hypot(sx - cx, sy - cy); if (d < bd) { bd = d; best = i; } }
        const [ax, ay] = scr(at(27)), [bx, by] = scr(at(28)); return bd < Math.max(18, Math.hypot(ax - bx, ay - by) * .75) ? best : -1;
    };
    const screenOf = (s, i) => { const cam = s.camera, rect = canvasOf(s).getBoundingClientRect(), p = at(i); s.ctl.rig?.updateMatrixWorld(true); cam.updateMatrixWorld(true); cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); v3.set(p.x, top, p.z).project(cam); return { x: rect.left + (v3.x + 1) / 2 * rect.width, y: rect.top + (1 - v3.y) / 2 * rect.height }; };
    let listening = null;
    const listen = (s, r) => {
        const canvas = canvasOf(s), mine = (e) => e.target === canvas && panel === r && !activityBlocked(s); let ptr = null;
        const mousedown = (e) => { if (mine(e) && e.button === 0) e.stopPropagation(); }; // (a click on the board must not capture the mouse)
        const down = (e) => { if (!mine(e) || (e.pointerType === 'mouse' && e.button !== 0) || ptr) return; ptr = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false }; };
        const moveP = (e) => { if (ptr && e.pointerId === ptr.id && Math.hypot(e.clientX - ptr.x, e.clientY - ptr.y) > 9) ptr.moved = true; };
        const up = (e) => { if (!ptr || e.pointerId !== ptr.id) return; const p = ptr; ptr = null; if (!p.moved && e.type === 'pointerup' && panel === r && !activityBlocked(s)) { const i = squareAt(s, e.clientX, e.clientY); if (i >= 0) tapSquare(i, s); } };
        const old = canvas.style.touchAction; canvas.style.touchAction = 'none';
        window.addEventListener('mousedown', mousedown, true); window.addEventListener('pointerdown', down, true); window.addEventListener('pointermove', moveP, true); window.addEventListener('pointerup', up, true); window.addEventListener('pointercancel', up, true);
        listening = () => { window.removeEventListener('mousedown', mousedown, true); window.removeEventListener('pointerdown', down, true); window.removeEventListener('pointermove', moveP, true); window.removeEventListener('pointerup', up, true); window.removeEventListener('pointercancel', up, true); canvas.style.touchAction = old; listening = null; };
    };
    (ctx.extras.sceneCleanups ||= []).push(() => listening?.());
    const stand = (s) => { listening?.(); panel = null; phase = 'idle'; view.sit = 0; view.from = null; cast.set(0, { pose: 'sit' }); setUp(); s.ctl.place?.(); };

    ctx.interactables.push({ kind: 'chess-problem', source, x: x + .95, z, r: 1.8, label: 'Take the bet: mate in two at La Șahiști', tourActivityIds: ['chess-problem'], cond: () => !flow.active, use: (s) => flow.begin(s, {
        title: 'Mat în două · La Șahiști', action: 'Pick up', cameraRide: true,
        help: 'You play White: mate in two moves, inside a minute. A wrong try is answered on the board and the pieces go back; the clock keeps running.',
        started(s, r) { s0 = s; panel = r; solvedHere = 0; wrongN = 0; const p = s.ctl.rig; view.from = p ? { pos: p.position.clone(), pitch: p.rotation.x, yaw: p.rotation.y } : null; view.sit = 0;
            r.leave = r.ui.querySelector('[data-leave]'); r.leave.textContent = 'Stand up'; r.leave.onclick = () => leave();
            voice.onLine = panelLine(r); r.diagram = document.createElement('p'); r.diagram.style.cssText = 'font-size:12.5px;opacity:.85'; r.ui.insertBefore(r.diagram, r.progress);
            listen(s, r); index = Math.min(index, PROBLEMS.length - 1); begin(s, CHESS_LINES.bet[0]); },
        actioned(s) { mainAction(s); },
        key,
        update(dt, s, r) {
            s.input?.takeLook?.(); placeCamera(s, dt); voice.update(dt, s);
            const crowd = s.spot?.crowd; if (crowd) { crowd.chatT = Math.max(crowd.chatT ?? 0, 2); crowd.idleT = 0; } // (only the two at the table talk over the problem)
            if (['play', 'reply', 'undo'].includes(phase)) { left -= dt;
                if (!saidQuarter && left <= 15 && phase === 'play') { saidQuarter = true; regular(s, CHESS_LINES.quarter[0]); }
                if (left <= 0 && phase === 'play' && !moving()) { phase = 'timeout'; selected = -1; write(); record('timeout'); regular(s, CHESS_LINES.timeout[0], { now: true }); regular(s, CHESS_LINES.retry[0]); } }
            if (hold > 0 && !moving()) { hold -= dt; if (hold <= 0 && afterHold) { const f = afterHold; afterHold = null; f(); write(); } }
            cast.set(0, { pose: phase === 'reply' || phase === 'undo' ? 'play' : 'sit' });
            refresh();
        },
        cancel(s, reason) { if (reason === 'leave') regular(s, CHESS_LINES.leave[0], { now: true }); record('cancel', { reason }); hold = 0; afterHold = null; stand(s); },
        complete(s) { record('stand-up', { solved: solvedHere }); if (index === PROBLEMS.length - 1 && phase === 'solved') index = 0; else if (phase === 'solved') index++; hold = 0; afterHold = null; stand(s); },
    }) });
    // pieces finish their slide and the last line is read whether or not the visitor is still seated
    ctx.onUpdate((dt, s) => { if (stepPieces(dt)) write(); if (!panel) voice.update(dt, s); });

    ctx.extras.chessProblem = { source, table: { x, y, z }, problems: PROBLEMS, regular: { fictional: true, x: x - .95, z }, onlooker: { fictional: true, x: x - 1.15, z: z - 1.05 },
        debug: { state: () => ({ index, phase, left, selected, cursor, solvedHere, awarded, attempt: attempt.phase, board: attempt.position.b.map((p) => p || '.').join(''), pieces: pieces.filter((q) => !q.gone).map((q) => q.p + sqName(q.sq)) }),
            tap: (i, s) => tapSquare(i, s), screen: (s, name) => screenOf(s, typeof name === 'string' ? (name.charCodeAt(0) - 97) + 8 * (+name[1] - 1) : name), events: () => events.map((e) => ({ ...e })), setLeft: (t) => { left = t; }, start: position(PROBLEMS[0].fen) } };
    return root;
}
