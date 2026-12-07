// The chess table at La Șahiști (Cișmigiu) as a place to sit: the board and its pieces (chess-board.js), the diagram
// in the card (chess-diagram.js), the regular opposite and an onlooker, the seated camera, and how a move is entered:
// a tap or a click on a piece then on a marked square (on the board or on the diagram), or the arrows / WASD and
// E / Enter; a pawn that reaches the last rank asks which piece it becomes (four buttons in the card, or Q / R / B / N).
// What may move and what a move does is the business of whoever plays at the table (the problems: chess-puzzle.js;
// a whole game: chess-game.js).
//
//   chessTable(ctx, { x, y, z }) (x, z: the table; y: its top) → the table (see the returned object)
//   a player of the table: { live() → moves are taken now, movable() → squares, targets(from) → squares,
//                            promos(from, to) → ['q', 'r', 'b', 'n'] or [], move(from, to, promo, s) }
import * as THREE from '../../vendor/three.module.min.js';
import { activityBlocked } from './participation.js';
import { inCheck, sqName } from './chess-rules.js';
import { chessBoard, pieceHeight, SQ } from './chess-board.js';
import { boardHand, seatArm, crowdSeat } from './board-hands.js';
import { setCrowdReach } from '../crowd.js';
import { chessDiagram } from './chess-diagram.js';
import { castPeople, createVoice, panelLine, yawToward } from './spot-cast.js';

// The card on a phone: the long help makes way for the board, the diagram sits beside the text, and the corner map and
// camera button (either would end the sitting) are put away while the player is seated.
const CSS = `.sp-participation.sp-chess [data-status]{font-variant-numeric:tabular-nums}
.sp-chess-moves{font:12px/1.5 ui-monospace,Menlo,Consolas,monospace;max-height:4.6em;overflow:auto;margin:4px 0;color:#d8dee6}.sp-chess-moves[hidden]{display:none}
.sp-chess-promo{display:flex;gap:8px;margin:6px 0}.sp-chess-promo[hidden]{display:none}
.sp-chess-promo button{min-width:46px;min-height:46px;padding:0 6px;font:400 28px/1 "DejaVu Sans","Segoe UI Symbol","Noto Sans Symbols2","Apple Symbols",sans-serif;border-radius:10px;border:2px solid #ffb81f;background:#e3c995;color:#15110f;cursor:pointer}
.sp-participation.sp-chess nav button[hidden]{display:none}.sp-participation.sp-chess nav button[data-chess]{background:#2f4a63;color:#fff}
@media(max-width:600px),(max-height:500px){.sp-participation.sp-chess{display:grid;grid-template-columns:1fr auto;column-gap:10px;align-items:start;padding:9px 12px}.sp-participation.sp-chess>*{grid-column:1/-1;min-width:0}.sp-participation.sp-chess [data-help]{display:none}.sp-participation.sp-chess h2{font-size:15px;margin:0 0 2px}.sp-participation.sp-chess [data-status],.sp-participation.sp-chess [data-line]{grid-column:1;margin:2px 0;font-size:13px}.sp-participation.sp-chess .sp-chess-diagram{grid-column:2;grid-row:2/span 2}.sp-participation.sp-chess nav{margin-top:4px}.sp-participation.sp-chess .sp-chess-moves{max-height:1.5em;white-space:nowrap;overflow:hidden;margin:2px 0}.sp-participation.sp-chess nav button{min-height:40px;padding:7px 11px}
body.sp-chess-seated #spot-ui .sp-mini,body.sp-chess-seated .photo-open{display:none!important}}`;
const PROMO = { q: ['♛', 'Queen'], r: ['♜', 'Rook'], b: ['♝', 'Bishop'], n: ['♞', 'Knight'] };

/** what is kept between visits (the problems' progress, a game left unfinished) */
const STORE = 'dmcv.chess.v1';
export const chessStore = {
    load() { try { return JSON.parse(localStorage.getItem(STORE) || '{}') || {}; } catch { return {}; } },
    save(patch) { try { localStorage.setItem(STORE, JSON.stringify({ ...chessStore.load(), ...patch })); } catch { /* private mode / quota */ } },
};

export function chessTable(ctx, { x, y, z }) {
    // the visitor sits on the east seat; the side they play is turned toward them (board.setOrientation)
    const board = chessBoard(ctx, { x, y, z, lamp: { x: x + 0.2, z: z - 1.8 } }), at = board.at;
    // ---- the regular (seated opposite) and an onlooker; both fictional
    const SEAT = { x: x - .95, y: y - .8, z, yaw: -Math.PI / 2, scale: .97 }; // (the regular's place: his board hand hangs from this figure's shoulder)
    const cast = castPeople(ctx, [
        { ...SEAT, pose: 'sit', phase: .7, dress: { top: '#5a4a3c', bottom: '#3b3a36', skin: '#d0aa88', hair: '#b9b6ae', acc: '#6b5a48' } },
        { x: x - 1.15, y: y - .8, z: z - 1.05, yaw: yawToward({ x: x - 1.15, z: z - 1.05 }, { x, z }), pose: 'stand', phase: 1.9, dress: { top: '#3f4c5a', bottom: '#4a4640', skin: '#c9a384', hair: '#77736c', acc: '#2f3338', flags: 4 } },
    ], { name: 'chess-regular-and-onlooker-fictional' });
    const voice = createVoice(), REG = { el: null }, KIB = { el: null }, mouth = [{ x: x - .93, y: y + .62, z }, { x: x - 1.15, y: y + .7, z: z - 1.05 }];
    let panel = null, s0 = null, player = null, diagram = null, promoEl = null, asking = null;
    // (on a phone the seated view is all board: a bubble over the regular would cover the far ranks, so the line is read in the card)
    const compact = () => !!panel && typeof matchMedia === 'function' && matchMedia('(max-width:600px),(max-height:500px)').matches;
    const regular = (s, line, o) => voice.say(s, REG, mouth[0], line, { ...o, quiet: compact() }), onlooker = (s, line) => voice.say(s, KIB, mouth[1], line, { quiet: compact() });

    // ---- the hands that move the pieces: the visitor's right hand, and the regular's across the board (board-hands.js).
    // A tap on a piece sends the hand to pick it up; the move carries it there (the slide's own 0.45 s: a hand that
    // has not got the piece yet takes the first part of it to reach and close on it); a capture leaves in the hand's
    // other fingers and is put down beside the board. Nothing waits on a hand: it only ever follows the pieces.
    const UP = new THREE.Vector3(0, 1, 0), tw = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(-1, 0, 0)], Z = new THREE.Vector3(0, 0, 1);
    const W = (lx, ly, lz) => new THREE.Vector3(x + lx, y + ly, z + lz);
    const hands = [ // (the visitor sits east, his right toward −z; the regular west, his right toward +z)
        boardHand((m) => ctx.add(m), { name: 'chess-visitor-hand', toward: () => tw[0], ...seatArm(W(0.68, 0.27, -0.19), Z.clone().negate()) }),
        boardHand((m) => ctx.add(m), { name: 'chess-regular-hand-fictional', arm: { skin: '#d0aa88', sleeve: '#5a4a3c', cuff: '#45392e' }, toward: () => tw[1], seat: crowdSeat(SEAT) }),
    ];
    const REST = [W(0.78, -0.2, -0.22), hands[1].seat.rest], ASIDE = [-(4 * SQ + 0.05), 4 * SQ + 0.05]; // (the hands rest in the lap; the visitor's captures go on his right, the regular's on his own right)
    hands.forEach((h, i) => h.place(REST[i]));
    const inHand = [null, null]; let carried = [], aside = [], grabbing = -1, pending = null;
    const sideOf = (q) => ((q.p === q.p.toUpperCase()) === board.whiteNear ? 0 : 1);
    const grip = (q) => { const g = pieceHeight(q.p) * 0.78; return () => W(q.x, board.top + (q.lift || 0) + g, q.z); };
    const over = (q) => { const f = grip(q); return () => f().add(UP.clone().multiplyScalar(0.05)); };
    const thickOf = (q) => ('Pp'.includes(q.p) ? 0.024 : 0.021);
    const toRest = (i, extra = []) => hands[i].go([...extra, { to: REST[i], dur: 0.26, lift: 0.07, open: 1, holding: 0 }, { to: REST[i], dur: 0.2, hold: true }]);
    /** hand i reaches for piece q and closes on it */
    /** a piece still on its way beside the board when hand i is wanted again is put there at once (no piece is left floating) */
    const flush = (i) => { for (const c of carried) if (c.by === i) aside.push({ p: c.p, x: c.spot.x, z: c.spot.z, lift: 0, by: i, sq: -1 }); carried = carried.filter((c) => c.by !== i); };
    const REACH = 0.22, CLOSE = 0.08; // s: from the lap to over the piece, down onto it
    const reachFor = (i, q) => { flush(i); inHand[i] = null; hands[i].go([{ to: over(q), dur: REACH, lift: 0.06, open: 1, mode: 'pinch', thick: thickOf(q) }, { to: grip(q), dur: CLOSE, open: 0, onEnd: () => { inHand[i] = q; write(); } }, { to: grip(q), dur: 0.1, hold: true }]); };
    /** where the next piece taken by side i is put down beside the board (board-local) */
    const asideSpot = (i) => { const n = aside.filter((a) => a.by === i).length; return { x: (i ? -1 : 1) * (3.5 * SQ - (n % 12) * 0.06), z: ASIDE[i] }; }; // (a row along the edge of the table, from the owner's near corner)
    /** a move's piece is carried by its side's hand; a captured piece goes off in the same hand and is put down beside the board */
    function carry(mover, taken) {
        const i = sideOf(mover), H = hands[i], held = inHand[i] === mover, thick = thickOf(mover); flush(i);
        if (!held) mover.wait = 0.16; // (the slide starts once the hand has the piece; it is quicker by as much: the move takes as long as before)
        const steps = held ? [] : [{ to: grip(mover), dur: 0.16, lift: 0.05, open: 0, closeIn: 0.16, mode: 'pinch', thick, onEnd: () => { inHand[i] = mover; } }];
        steps.push({ to: grip(mover), dur: held ? 0.45 : 0.29, open: 0, onEnd: () => {
            inHand[i] = null;
            if (!taken) { toRest(i, [{ to: over(mover), dur: 0.1, open: 1 }]); return; }
            const spot = asideSpot(i), c = { p: taken.p, x: taken.x, z: taken.z, lift: 0, by: i, spot }, g = pieceHeight(taken.p) * 0.78; carried.push(c);
            const down = () => W(spot.x, board.top + g, spot.z), up = () => down().add(UP.clone().multiplyScalar(0.05));
            H.go([{ to: over(mover), dur: 0.08, open: 1, holding: 1 }, { to: up, dur: 0.24, lift: 0.04 }, { to: down, dur: 0.08, onEnd: () => { carried = carried.filter((o) => o !== c); aside.push({ p: c.p, x: spot.x, z: spot.z, lift: 0, by: i, sq: -1 }); write(); } },
                { to: up, dur: 0.06, holding: 0, open: 1 }, { to: REST[i], dur: 0.26, lift: 0.07 }, { to: REST[i], dur: 0.2, hold: true }]);
        } });
        H.go(steps);
    }
    /** the regular's next move, to be played in `inS` s (counted while nothing moves): his hand sets off to have the piece by then */
    const prepare = (m, inS = 0) => { pending = m ? { m, delay: inS - REACH - CLOSE - 0.02 } : null; };
    /** the regular's seated pose: thinking over the board, else sitting; while his hand is out over the board he is in 'reach': his crowd arm folds away in the frame his board arm (board-hands.js crowdSeat, from his own shoulder) leaves his thigh, and he leans or rises as far as it needs */
    let thinking = false, out = false;
    const pose = (th = thinking) => { // (the lean is shared by the visit's crowd: set only while his hand is out, back to 0 as it comes home)
        const vis = hands[1].mesh.visible; thinking = th; cast.set(0, { pose: vis ? 'reach' : th ? 'play' : 'sit' });
        if (vis || out) setCrowdReach(vis ? hands[1].body : null); out = vis;
    };
    function stepHands(dt) {
        if (pending && !moving()) { pending.delay -= dt; if (pending.delay <= 0) { const q = pieceAt(pending.m.from); pending = null; if (q && sideOf(q) === 1) reachFor(1, q); } }
        hands.forEach((h, i) => { h.mesh.visible = !!panel && h.point.distanceToSquared(REST[i]) > 1e-4; h.update(dt); }); // (a hand in the lap is out of sight: not drawn)
        pose(); // (the regular's own right arm and his board arm change places in the same frame, the hand on his thigh)
        // a piece in a hand's other fingers rides with it
        for (const c of carried) { const f = hands[c.by].frame(), g = pieceHeight(c.p) * 0.78; c.x = f.p.x + f.x.x * 0.03 - x; c.z = f.p.z + f.x.z * 0.03 - z; c.lift = f.p.y - 0.012 - g - y - board.top; }
        return carried.length > 0;
    }

    // ---- the pieces on the table
    let pieces = [], selected = -1, cursor = -1, lastMove = null;
    const pieceAt = (i) => pieces.find((q) => q.sq === i && !q.gone && !pieces.some((m) => m.takes === q));
    const live = () => !!panel && !!player?.live() && !moving();
    /** stand the pieces of a position on the board (no animation) */
    const show = (pos, last = null) => { pieces = []; pos.b.forEach((p, i) => { if (p) pieces.push({ p, sq: i, ...at(i), from: null, t: 1, lift: 0, gone: false }); }); selected = -1; lastMove = last;
        carried = []; aside = []; pending = null; grabbing = -1; hands.forEach((h, i) => { if (inHand[i] || !h.idle) toRest(i); inHand[i] = null; }); ask(null); write(); };
    /** the position as it stands on the table (a piece being taken is already off it) */
    const shown = () => { const b = new Array(64).fill(null); for (const q of pieces) if (!q.gone && !pieces.some((m) => m.takes === q)) b[q.sq] = q.p; return b; };
    /** the square of a king that stands in check, or -1 */
    const checked = (b = shown()) => { for (const white of [true, false]) { const k = b.indexOf(white ? 'K' : 'k'); if (k >= 0 && b.includes(white ? 'k' : 'K') && inCheck({ b, white }, white)) return k; } return -1; };
    const marks = () => {
        const on = live(), all = on && selected >= 0 ? (asking ? [asking.to] : player.targets(selected)) : [], b = shown();
        return { cursor: on ? cursor : -1, selected: on ? selected : -1, targets: all.filter((i) => !b[i]), captures: all.filter((i) => b[i]), last: lastMove, check: checked(b), board: b };
    };
    /** the position in words, for whoever cannot tell a knight from a rook at this size: "White: Kc8 Ra1 b6 · Black: Ka8 Bb8 a7 b7" */
    const inWords = () => { const order = 'KQRBNP', list = (white) => pieces.filter((q) => !q.gone && (q.p === q.p.toUpperCase()) === white).sort((a, b) => order.indexOf(a.p.toUpperCase()) - order.indexOf(b.p.toUpperCase()) || a.sq - b.sq).map((q) => (q.p.toUpperCase() === 'P' ? '' : q.p.toUpperCase()) + sqName(q.sq)).join(' '); return `White: ${list(true)} · Black: ${list(false)}`; };
    function write() {
        const mk = marks(); for (const q of pieces) if (q.t >= 1) q.lift = mk.selected === q.sq && !q.gone && inHand[0] === q ? 0.014 : 0; // (a picked-up piece is held just off the board)
        // the visitor's hand goes for the piece he picked, and back when he puts the choice down again
        if (mk.selected >= 0 && grabbing !== mk.selected) { const q = pieceAt(mk.selected); grabbing = mk.selected; if (q) reachFor(0, q); }
        else if (mk.selected < 0 && grabbing >= 0) { grabbing = -1; inHand[0] = null; toRest(0); }
        board.draw(aside.length || carried.length ? [...pieces, ...aside, ...carried] : pieces, mk); diagram?.update({ whiteNear: board.whiteNear, ...mk, label: inWords() });
    }
    /** play a move on the table: the piece slides, a capture leaves when it lands, castling moves the rook too, a pawn is exchanged on the last rank */
    function animate(m) {
        const on = (i) => pieces.find((q) => q.sq === i && !q.gone && !pieces.some((o) => o.takes === q)), mover = on(m.from); if (!mover) return;
        const taken = on(m.ep ? (m.from & 56) | (m.to & 7) : m.to), go = (q, to) => { q.from = { x: q.x, z: q.z, quick: q.wait > 0 }; q.to = at(to); q.t = 0; q.sq = to; };
        grabbing = -1; carry(mover, taken && taken !== mover ? taken : null);
        go(mover, m.to); mover.takes = taken && taken !== mover ? taken : null; if (m.promo) mover.becomes = mover.p === mover.p.toUpperCase() ? m.promo.toUpperCase() : m.promo.toLowerCase();
        if (m.castle) { const r = m.to & 56, rook = on(m.castle === 'K' ? r + 7 : r); if (rook) go(rook, m.castle === 'K' ? r + 5 : r + 3); }
        lastMove = [m.from, m.to]; selected = -1; ask(null); write();
    }
    const moving = () => pieces.some((q) => q.t < 1);
    const stepPieces = (dt) => { let any = false; for (const q of pieces) { if (q.t >= 1) continue; any = true; if (q.wait > 0) { q.wait -= dt; continue; } q.t = Math.min(1, q.t + dt / (q.from.quick ? .29 : .45)); const k = q.t * q.t * (3 - 2 * q.t); q.x = q.from.x + (q.to.x - q.from.x) * k; q.z = q.from.z + (q.to.z - q.from.z) * k; q.lift = Math.sin(q.t * Math.PI) * .03;
        if (q.t === 1) { if (q.takes) { q.takes.gone = true; q.takes = null; } if (q.becomes) { q.p = q.becomes; q.becomes = null; } } } return any; };
    /** which side sits on the visitor's side of the board */
    const turn = (whiteNear) => { if (board.whiteNear === whiteNear) return; board.setOrientation(whiteNear); for (const q of pieces) { Object.assign(q, at(q.sq)); q.t = 1; } write(); };

    // ---- entering a move
    /** the pawn's new piece: four buttons in the card (null: put the question away) */
    function ask(q) {
        asking = q; if (!promoEl) return; promoEl.hidden = !q; if (!q) return;
        const white = pieces.find((p) => p.sq === q.from && !p.gone)?.p === 'P';
        promoEl.replaceChildren(...q.options.map((k) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.promo = k; b.textContent = PROMO[k][0] + '︎'; b.title = PROMO[k][1]; b.setAttribute('aria-label', PROMO[k][1]); b.style.color = white ? '#fffdf5' : '#15110f'; b.style.textShadow = white ? '0 0 2px #000,1px 0 0 #1a120b,-1px 0 0 #1a120b,0 1px 0 #1a120b,0 -1px 0 #1a120b' : 'none'; b.onclick = () => promote(k); return b; }));
    }
    function promote(k) { if (!asking || !live() || !asking.options.includes(k)) return false; const { from, to } = asking; ask(null); selected = -1; player.move(from, to, k, s0); write(); return true; }
    function tap(i, s = s0) {
        if (!live() || i < 0 || i > 63) return false;
        cursor = i; ask(null);
        if (selected >= 0 && player.targets(selected).includes(i)) {
            const options = player.promos(selected, i); if (options.length > 1) { ask({ from: selected, to: i, options }); write(); return true; }
            const from = selected; selected = -1; player.move(from, i, options[0] || null, s); write(); return true;
        }
        selected = player.movable().includes(i) && i !== selected ? i : -1; write(); return selected >= 0;
    }
    /** E / Enter / the card's main button while a move may be entered */
    const main = (s = s0) => { if (!live()) return false; if (cursor < 0) cursor = player.movable()[0] ?? 0; return tap(cursor, s); };
    // arrows as the seated visitor sees the board: up = away from them, left = their left
    const key = (e, r) => {
        if (e.type !== 'keydown' || panel !== r) return false;
        const d = { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], KeyW: [0, 1], KeyS: [0, -1], KeyA: [-1, 0], KeyD: [1, 0] }[e.code];
        if (d) { if (live()) { const k = board.whiteNear ? 1 : -1; if (cursor < 0) cursor = selected >= 0 ? selected : player.movable()[0] ?? 0; else { const f = (cursor & 7) + d[0] * k, rk = (cursor >> 3) + d[1] * k; if (f >= 0 && f < 8 && rk >= 0 && rk < 8) cursor = f + 8 * rk; } write(); } return true; }
        if (asking) { const k = { KeyQ: 'q', KeyR: 'r', KeyB: 'b', KeyN: 'n' }[e.code]; if (k) { if (!e.repeat) promote(k); return true; } }
        return false;
    };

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
    /**
     * The square meant by a click or a tap: what is seen there. A piece is drawn over part of the square behind it, so
     * a tap on a piece's body means that piece when it can be picked up or taken, and the square of the board if not.
     */
    const squareAt = (s, cx, cy) => {
        const hit = board.pick(s, cx, cy, pieces); if (hit.piece < 0 || hit.piece === hit.square || !live()) return hit.square;
        const targets = selected >= 0 ? player.targets(selected) : [], movable = player.movable(), useful = (i) => i >= 0 && (targets.includes(i) || movable.includes(i));
        return useful(hit.piece) || !useful(hit.square) ? hit.piece : hit.square;
    };
    let listening = null;
    const listen = (s, r) => {
        const canvas = board.canvasOf(s), mine = (e) => e.target === canvas && panel === r && !activityBlocked(s); let ptr = null;
        const mousedown = (e) => { if (mine(e) && e.button === 0) e.stopPropagation(); }; // (a click on the board must not capture the mouse)
        const down = (e) => { if (!mine(e) || (e.pointerType === 'mouse' && e.button !== 0) || ptr) return; ptr = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false }; };
        const moveP = (e) => { if (ptr && e.pointerId === ptr.id && Math.hypot(e.clientX - ptr.x, e.clientY - ptr.y) > 9) ptr.moved = true;
            if (e.pointerType === 'mouse' && mine(e) && live()) { const i = squareAt(s, e.clientX, e.clientY); if (i >= 0 && i !== cursor) { cursor = i; write(); } } }; // (the marker follows the mouse)
        const up = (e) => { if (!ptr || e.pointerId !== ptr.id) return; const p = ptr; ptr = null; if (!p.moved && e.type === 'pointerup' && panel === r && !activityBlocked(s)) { const i = squareAt(s, e.clientX, e.clientY); if (i >= 0) tap(i, s); } };
        const old = canvas.style.touchAction; canvas.style.touchAction = 'none';
        window.addEventListener('mousedown', mousedown, true); window.addEventListener('pointerdown', down, true); window.addEventListener('pointermove', moveP, true); window.addEventListener('pointerup', up, true); window.addEventListener('pointercancel', up, true);
        listening = () => { window.removeEventListener('mousedown', mousedown, true); window.removeEventListener('pointerdown', down, true); window.removeEventListener('pointermove', moveP, true); window.removeEventListener('pointerup', up, true); window.removeEventListener('pointercancel', up, true); canvas.style.touchAction = old; listening = null; };
    };
    (ctx.extras.sceneCleanups ||= []).push(() => listening?.());

    /** sit down: r is the activity card (participation.js); who: the player of the table */
    function seat(s, r, who) {
        s0 = s; panel = r; player = who; const p = s.ctl.rig; view.from = p ? { pos: p.position.clone(), pitch: p.rotation.x, yaw: p.rotation.y, fov: s.camera.fov } : null; view.sit = 0; view.set = false;
        if (!document.getElementById('sp-chess-css')) { const st = document.createElement('style'); st.id = 'sp-chess-css'; st.textContent = CSS; document.head.append(st); }
        r.ui.classList.add('sp-chess'); document.body.classList.add('sp-chess-seated'); r.leave = r.ui.querySelector('[data-leave]'); r.leave.textContent = 'Stand up';
        voice.onLine = panelLine(r); diagram = chessDiagram({ onTap: (i) => { if (panel === r && !activityBlocked(s)) tap(i, s); } }); r.ui.insertBefore(diagram.el, r.progress);
        promoEl = document.createElement('div'); promoEl.className = 'sp-chess-promo'; promoEl.hidden = true; promoEl.setAttribute('aria-label', 'The pawn becomes'); r.ui.insertBefore(promoEl, r.progress);
        cursor = -1; selected = -1; listen(s, r); write();
    }
    function stand(s) {
        listening?.(); if (view.lens) { view.lens = ''; s.camera.clearViewOffset(); if (view.from) s.camera.fov = view.from.fov; s.camera.updateProjectionMatrix(); }
        document.body.classList.remove('sp-chess-seated'); diagram = null; promoEl = null; asking = null; view.set = false; panel = null; player = null; view.sit = 0; view.from = null; selected = -1; cursor = -1; pose(false); write(); s.ctl.place?.();
    }
    /** another player of the table takes over (the problems, a game) */
    const use = (who) => { player = who; selected = -1; cursor = -1; ask(null); write(); };
    /** once a frame while seated */
    function update(dt, s, r) {
        s.input?.takeLook?.(); placeCamera(s, dt, r); voice.update(dt, s);
        const crowd = s.spot?.crowd; if (crowd) { crowd.chatT = Math.max(crowd.chatT ?? 0, 2); crowd.idleT = 0; } // (only the two at the table talk over the board)
    }
    /** more buttons beside the card's two: [{ id, label, hidden?, onClick }] (kept in step by calling it again) */
    function buttons(r, list) {
        const nav = r.ui.querySelector('nav'); r.extra ||= {};
        for (const b of list) { let el = r.extra[b.id]; if (!el) { el = r.extra[b.id] = document.createElement('button'); el.type = 'button'; el.dataset.chess = b.id; nav.append(el); }
            if (el.textContent !== b.label) el.textContent = b.label; if (el.hidden !== !!b.hidden) el.hidden = !!b.hidden; el.onclick = () => { el.blur(); if (panel === r && !activityBlocked(s0)) b.onClick(s0); }; } // (blur: Enter goes back to the board, not to this button again)
        for (const id of Object.keys(r.extra)) if (!list.some((b) => b.id === id)) r.extra[id].hidden = true;
    }
    // pieces finish their slide and the last line is read whether or not the visitor is still seated
    ctx.onUpdate((dt, s) => { const a = stepPieces(dt), b = stepHands(dt); if (a || b) write(); if (!panel) voice.update(dt, s); });

    return {
        x, y, z, board, cast, pose, voice, regular, onlooker, compact, show, shown, animate, moving, turn, write, prepare, hands, marks, checked, tap, main, key, promote, seat, use, stand, update, buttons, squareAt, inWords,
        get root() { return board.root; }, get panel() { return panel; }, get session() { return s0; }, get asking() { return asking; }, get selected() { return selected; }, get cursor() { return cursor; },
        get pieces() { return pieces.filter((q) => !q.gone).map((q) => q.p + sqName(q.sq)); }, view: () => board.fit(s0, panel?.ui), screenOf: (s, i, h, far) => board.screenOf(s, i, h, far),
    };
}
