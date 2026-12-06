// "Mat în două" at La Șahiști (Cișmigiu): a regular sets up a chess problem on a concrete table and bets you cannot
// solve it in a minute. White to move and mate in two: tap (or click) a white piece, then the square it goes to; with
// the keyboard, the arrows move a marker over the board and E / Enter picks up and puts down. A wrong first move is
// answered on the board (the regular plays the defence that refutes it) and the pieces go back; the clock keeps
// running. Solving the first problem is the activity; two more follow for whoever stays. The rules and the proof that
// each problem is sound are in chess-problem.js / game/dev/chess-problem.test.mjs.
//
//   chessPuzzle(ctx, { x, y, z, source, onDone }) (x, z: the table; y: its top) → the board group
import * as THREE from '../../vendor/three.module.min.js';
import { activityFlow, activityBlocked } from './participation.js';
import { PROBLEMS, createAttempt, position, sqName, inCheck } from './chess-problem.js';
import { chessBoard } from './chess-board.js';
import { chessDiagram } from './chess-diagram.js';
import { castPeople, createVoice, panelLine, yawToward } from './spot-cast.js';

const LIMIT = 60;
// The card on a phone: the long help makes way for the board, the diagram sits beside the text, and the corner map and
// camera button (either would end the bet) are put away while the player is seated.
const CSS = `.sp-participation.sp-chess [data-status]{font-variant-numeric:tabular-nums}
@media(max-width:600px),(max-height:500px){.sp-participation.sp-chess{display:grid;grid-template-columns:1fr auto;column-gap:10px;align-items:start;padding:9px 12px}.sp-participation.sp-chess>*{grid-column:1/-1;min-width:0}.sp-participation.sp-chess [data-help]{display:none}.sp-participation.sp-chess h2{font-size:15px;margin:0 0 2px}.sp-participation.sp-chess [data-status],.sp-participation.sp-chess [data-line]{grid-column:1;margin:2px 0;font-size:13px}.sp-participation.sp-chess .sp-chess-diagram{grid-column:2;grid-row:2/span 2}.sp-participation.sp-chess nav{margin-top:4px}
body.sp-chess-seated #spot-ui .sp-mini,body.sp-chess-seated .photo-open{display:none!important}}`;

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

export function chessPuzzle(ctx, { x, y, z, source, onDone }) {
    const flow = activityFlow(ctx);
    // the visitor sits on the east seat and plays White: rank 1 nearest, the a-file on the left (south)
    const board = chessBoard(ctx, { x, y, z, lamp: { x: x + 0.2, z: z - 1.8 } }), at = board.at, root = board.root;
    // ---- the regular (seated opposite) and an onlooker; both fictional
    const cast = castPeople(ctx, [
        { x: x - .95, y: y - .8, z, yaw: -Math.PI / 2, pose: 'sit', phase: .7, scale: .97, dress: { top: '#5a4a3c', bottom: '#3b3a36', skin: '#d0aa88', hair: '#b9b6ae', acc: '#6b5a48' } },
        { x: x - 1.15, y: y - .8, z: z - 1.05, yaw: yawToward({ x: x - 1.15, z: z - 1.05 }, { x, z }), pose: 'stand', phase: 1.9, dress: { top: '#3f4c5a', bottom: '#4a4640', skin: '#c9a384', hair: '#77736c', acc: '#2f3338', flags: 4 } },
    ], { name: 'chess-regular-and-onlooker-fictional' });
    const voice = createVoice(), REG = { el: null }, KIB = { el: null }, mouth = [{ x: x - .93, y: y + .62, z }, { x: x - 1.15, y: y + .7, z: z - 1.05 }];
    const pickLine = (list, n = Math.floor(Math.random() * list.length)) => list[Math.min(list.length - 1, n)];
    // (on a phone the seated view is all board: a bubble over the regular would cover the far ranks, so the line is read in the card)
    const compact = () => !!panel && typeof matchMedia === 'function' && matchMedia('(max-width:600px),(max-height:500px)').matches;
    const regular = (s, line, o) => voice.say(s, REG, mouth[0], line, { ...o, quiet: compact() }), onlooker = (s, line) => voice.say(s, KIB, mouth[1], line, { quiet: compact() });

    // ---- state
    let index = 0, attempt = null, pieces = [], selected = -1, cursor = -1, lastMove = null, diagram = null, left = LIMIT, phase = 'idle', hold = 0, solvedHere = 0, awarded = false, saidQuarter = false, wrongN = 0, afterHold = null, panel = null;
    const events = [], record = (action, data = {}) => { events.push({ action, problem: PROBLEMS[index]?.id, ...data }); if (events.length > 200) events.shift(); };
    const layout = (pos) => { pieces = []; pos.b.forEach((p, i) => { if (p) pieces.push({ p, sq: i, ...at(i), from: null, t: 1, lift: 0, gone: false }); }); };
    /** the square of a king that stands in check, or -1 */
    /** the position as it stands on the table (a reply the regular has not played yet is not in it) */
    const shown = () => { const b = new Array(64).fill(null); for (const q of pieces) if (!q.gone && !pieces.some((m) => m !== q && m.takes === q)) b[q.sq] = q.p; for (const q of pieces) if (q.takes) b[q.sq] = q.p; return b; };
    const checked = (b = shown()) => { for (const white of [true, false]) { const k = b.indexOf(white ? 'K' : 'k'); if (k >= 0 && b.includes(white ? 'k' : 'K') && inCheck({ b, white }, white)) return k; } return -1; };
    const marks = () => {
        const live = phase === 'play', all = live && selected >= 0 ? attempt.targets(selected) : [], b = shown();
        return { cursor: live ? cursor : -1, selected: live ? selected : -1, targets: all.filter((i) => !b[i]), captures: all.filter((i) => b[i]), last: lastMove, check: checked(b), board: b };
    };
    const write = () => {
        const mk = marks(); for (const q of pieces) if (q.t >= 1) q.lift = mk.selected === q.sq && !q.gone ? 0.014 : 0; // (a picked-up piece is held just off the board)
        board.draw(pieces, mk); diagram?.update({ whiteNear: board.whiteNear, ...mk, label: inWords() });
    };
    const setUp = () => { attempt = createAttempt(PROBLEMS[index], Math.random); layout(attempt.position); selected = -1; cursor = -1; lastMove = null; write(); };
    /** slide a piece from square a to b (a capture disappears when it lands) */
    const slide = (m) => { const mover = pieces.find((q) => q.sq === m.from && !q.gone), taken = pieces.find((q) => q.sq === m.to && !q.gone); if (!mover) return;
        mover.from = { x: mover.x, z: mover.z }; mover.to = at(m.to); mover.t = 0; mover.sq = m.to; mover.takes = taken || null; lastMove = [m.from, m.to]; if (m.promo) mover.p = mover.p === 'P' ? m.promo.toUpperCase() : m.promo; };
    const moving = () => pieces.some((q) => q.t < 1);
    const stepPieces = (dt) => { let any = false; for (const q of pieces) { if (q.t >= 1) continue; any = true; q.t = Math.min(1, q.t + dt / .45); const k = q.t * q.t * (3 - 2 * q.t); q.x = q.from.x + (q.to.x - q.from.x) * k; q.z = q.from.z + (q.to.z - q.from.z) * k; q.lift = Math.sin(q.t * Math.PI) * .03;
        if (q.t === 1 && q.takes) { q.takes.gone = true; q.takes = null; } } return any; };
    setUp();

    const fmt = (t) => { const n = Math.max(0, Math.ceil(t)); return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`; }, touch = () => document.body.classList.contains('touch');
    /** the position in words, for whoever cannot tell a knight from a rook at this size: "White: Kc8 Ra1 b6 · Black: Ka8 Bb8 a7 b7" */
    const inWords = () => { const order = 'KQRBNP', list = (white) => pieces.filter((q) => !q.gone && (q.p === q.p.toUpperCase()) === white).sort((a, b) => order.indexOf(a.p.toUpperCase()) - order.indexOf(b.p.toUpperCase()) || a.sq - b.sq).map((q) => (q.p.toUpperCase() === 'P' ? '' : q.p.toUpperCase()) + sqName(q.sq)).join(' '); return `White: ${list(true)} · Black: ${list(false)}`; };
    function refresh() {
        const r = panel; if (!r) return; const E = touch() ? '' : ' (E)';
        r.progress.value = phase === 'play' || phase === 'reply' || phase === 'undo' ? left / LIMIT : phase === 'solved' ? 1 : 0;
        if (phase === 'play') { r.button.textContent = selected >= 0 ? `Put it down${E}` : `Pick up${E}`; r.busy = false;
            r.status.textContent = `Problem ${index + 1} of ${PROBLEMS.length} · ${fmt(left)} · White mates in two. ${attempt.phase === 'second' ? 'Now the mating move.' : touch() ? 'Tap a white piece, then a marked square.' : 'Click a white piece, then a marked square (or arrows + E).'}${checked() >= 0 ? ' Check!' : ''}`; }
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
    const view = { from: null, sit: 0, pos: new THREE.Vector3(), pitch: 0, set: false, lens: '' };
    const placeCamera = (s, dt, r) => {
        const rig = s.ctl.rig; if (!rig) return; view.sit = Math.min(1, view.sit + dt / .8); const k = view.sit * view.sit * (3 - 2 * view.sit);
        // (the board is framed in the part of the screen the panel leaves free; a resized window or a taller panel eases over)
        const f = board.fit(s, r?.ui), ease = view.set ? Math.min(1, dt * 4) : 1; view.pos.lerp(f.pos, ease); view.pitch += (f.pitch - view.pitch) * ease; view.set = true;
        if (k < 1 && view.from) { let dyaw = f.yaw - view.from.yaw; dyaw = Math.atan2(Math.sin(dyaw), Math.cos(dyaw)); rig.position.lerpVectors(view.from.pos, view.pos, k); rig.rotation.set(view.from.pitch + (view.pitch - view.from.pitch) * k, view.from.yaw + dyaw * k, 0, 'YXZ'); }
        else { rig.position.copy(view.pos); rig.rotation.set(view.pitch, f.yaw, 0, 'YXZ'); }
        const cam = s.camera, fov = view.from ? view.from.fov + (f.fov - view.from.fov) * k : f.fov, shift = Math.round(f.shift * k), lens = [fov.toFixed(2), shift, f.W, f.H].join();
        if (lens !== view.lens) { view.lens = lens; cam.fov = fov; if (shift) cam.setViewOffset(f.W, f.H, shift, 0, f.W, f.H); else cam.clearViewOffset(); cam.updateProjectionMatrix(); }
    };
    const canvasOf = board.canvasOf;
    /**
     * The square meant by a click or a tap: what is seen there. A piece is drawn over part of the square behind it, so
     * a tap on a piece's body means that piece when it can be picked up or taken, and the square of the board if not.
     */
    const squareAt = (s, cx, cy) => {
        const hit = board.pick(s, cx, cy, pieces); if (hit.piece < 0 || hit.piece === hit.square) return hit.square;
        const targets = selected >= 0 ? attempt.targets(selected) : [], useful = (i) => i >= 0 && (targets.includes(i) || attempt.movable().includes(i));
        return useful(hit.piece) || !useful(hit.square) ? hit.piece : hit.square;
    };
    const screenOf = (s, i) => board.screenOf(s, i);
    let listening = null;
    const listen = (s, r) => {
        const canvas = canvasOf(s), mine = (e) => e.target === canvas && panel === r && !activityBlocked(s); let ptr = null;
        const mousedown = (e) => { if (mine(e) && e.button === 0) e.stopPropagation(); }; // (a click on the board must not capture the mouse)
        const down = (e) => { if (!mine(e) || (e.pointerType === 'mouse' && e.button !== 0) || ptr) return; ptr = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false }; };
        const moveP = (e) => { if (ptr && e.pointerId === ptr.id && Math.hypot(e.clientX - ptr.x, e.clientY - ptr.y) > 9) ptr.moved = true;
            if (e.pointerType === 'mouse' && mine(e) && phase === 'play' && !moving()) { const i = squareAt(s, e.clientX, e.clientY); if (i >= 0 && i !== cursor) { cursor = i; write(); } } }; // (the marker follows the mouse)
        const up = (e) => { if (!ptr || e.pointerId !== ptr.id) return; const p = ptr; ptr = null; if (!p.moved && e.type === 'pointerup' && panel === r && !activityBlocked(s)) { const i = squareAt(s, e.clientX, e.clientY); if (i >= 0) tapSquare(i, s); } };
        const old = canvas.style.touchAction; canvas.style.touchAction = 'none';
        window.addEventListener('mousedown', mousedown, true); window.addEventListener('pointerdown', down, true); window.addEventListener('pointermove', moveP, true); window.addEventListener('pointerup', up, true); window.addEventListener('pointercancel', up, true);
        listening = () => { window.removeEventListener('mousedown', mousedown, true); window.removeEventListener('pointerdown', down, true); window.removeEventListener('pointermove', moveP, true); window.removeEventListener('pointerup', up, true); window.removeEventListener('pointercancel', up, true); canvas.style.touchAction = old; listening = null; };
    };
    (ctx.extras.sceneCleanups ||= []).push(() => listening?.());
    const stand = (s) => { listening?.(); if (view.lens) { view.lens = ''; s.camera.clearViewOffset(); if (view.from) s.camera.fov = view.from.fov; s.camera.updateProjectionMatrix(); } document.body.classList.remove('sp-chess-seated'); diagram = null; view.set = false; panel = null; phase = 'idle'; view.sit = 0; view.from = null; cast.set(0, { pose: 'sit' }); setUp(); s.ctl.place?.(); };

    ctx.interactables.push({ kind: 'chess-problem', source, x: x + .95, z, r: 1.8, label: 'Take the bet: mate in two at La Șahiști', tourActivityIds: ['chess-problem'], cond: () => !flow.active, use: (s) => flow.begin(s, {
        title: 'Mat în două · La Șahiști', action: 'Pick up', cameraRide: true,
        help: 'You play White: mate in two moves, inside a minute. A wrong try is answered on the board and the pieces go back; the clock keeps running.',
        started(s, r) { s0 = s; panel = r; solvedHere = 0; wrongN = 0; const p = s.ctl.rig; view.from = p ? { pos: p.position.clone(), pitch: p.rotation.x, yaw: p.rotation.y, fov: s.camera.fov } : null; view.sit = 0;
            r.leave = r.ui.querySelector('[data-leave]'); r.leave.textContent = 'Stand up'; r.leave.onclick = () => leave();
            if (!document.getElementById('sp-chess-css')) { const st = document.createElement('style'); st.id = 'sp-chess-css'; st.textContent = CSS; document.head.append(st); }
            r.ui.classList.add('sp-chess'); document.body.classList.add('sp-chess-seated'); view.set = false;
            voice.onLine = panelLine(r); diagram = chessDiagram({ onTap: (i) => { if (panel === r && !activityBlocked(s)) tapSquare(i, s); } }); r.ui.insertBefore(diagram.el, r.progress);
            listen(s, r); index = Math.min(index, PROBLEMS.length - 1); begin(s, CHESS_LINES.bet[0]); },
        actioned(s) { mainAction(s); },
        key,
        update(dt, s, r) {
            s.input?.takeLook?.(); placeCamera(s, dt, r); voice.update(dt, s);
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
            tap: (i, s) => tapSquare(i, s), board, marks: () => marks(), view: () => board.fit(s0, panel?.ui), setIndex: (n) => { index = Math.max(0, Math.min(PROBLEMS.length - 1, n)); if (panel) begin(s0, CHESS_LINES.bet[0]); else setUp(); }, squareAt: (s, cx, cy) => squareAt(s, cx, cy), screen: (s, name) => screenOf(s, typeof name === 'string' ? (name.charCodeAt(0) - 97) + 8 * (+name[1] - 1) : name), events: () => events.map((e) => ({ ...e })), setLeft: (t) => { left = t; }, start: position(PROBLEMS[0].fen) } };
    return root;
}
