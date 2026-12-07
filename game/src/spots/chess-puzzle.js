// "Mat în două" at La Șahiști (Cișmigiu): a regular sets up a chess problem on a concrete table and bets you cannot
// solve it before his clock runs out. The problems are a few hundred puzzles of the Lichess database (chess-puzzles.js:
// mates in one, two and three, and tactics that win material). He plays the last move of the game the position comes
// from, then it is yours: tap (or click) a piece, then the square it goes to; with the keyboard, the arrows move a
// marker over the board and E / Enter picks up and puts down. A wrong try is answered on the board (the defence that
// gets away) and the pieces go back; the clock keeps running. Solving one problem is the activity; he sets up another
// for whoever stays, harder after wins and easier after misses, and what was solved is kept between visits.
//
// The same seat is where a whole game against him is played (chess-game.js): "Play a game" in the card.
//
//   chessPuzzle(ctx, { x, y, z, source, onDone, onGame }) (x, z: the table; y: its top; onDone: a problem solved;
//   onGame: a game not lost) → the board group
import { activityFlow } from './participation.js';
import { PUZZLES, THEMES, BANDS, createAttempt, createProgress, record as recordResult, choose, bandOf } from './chess-puzzles.js';
import { uci, sqName } from './chess-rules.js';
import { chessTable, chessStore } from './chess-table.js';
import { chessGame } from './chess-game.js';

const SIDE = { true: { ro: 'albul', Ro: 'Albul', en: 'White' }, false: { ro: 'negrul', Ro: 'Negrul', en: 'Black' } };
const GOAL = { 1: ['dă mat dintr-o mutare', 'mate in one', 'mates in one'], 2: ['dă mat în două', 'mate in two', 'mates in two'], 3: ['dă mat în trei', 'mate in three', 'mates in three'], 0: ['câștigă material', 'wins material', 'wins material'] };
// What the regular and the onlooker say. [Romanian, English]; written for the game, none is a quotation (reviewed list:
// game/research/bucharest-spots.md). A function takes the side that moves (SIDE) and, for the bet, the goal and the time.
export const CHESS_LINES = {
    bet: (side, mate, minutes) => [`${side.Ro} mută și ${GOAL[mate][0]}. Ai ${minutes === 1 ? 'un minut' : 'două minute'}, tinere.`, `${side.en} to move${mate ? ', ' + GOAL[mate][1] : ' and win material'}. You have ${minutes === 1 ? 'a minute' : 'two minutes'}, young man.`],
    again: [['Aceeași poziție. Ceasul pornește acum.', 'The same position. The clock starts now.']],
    next: [['Bun. Ia să vedem și asta.', "Fine. Let's see this one too."]],
    harder: [['Prea ușor pentru dumneata. Ia una mai grea.', 'Too easy for you. Have a harder one.']],
    easier: [['Hai cu una mai ușoară.', "Let's have an easier one."]],
    other: [['Bine, alta. Uită-te cu atenție.', 'All right, another one. Look carefully.']],
    wrong: (defender) => [[`Nu-i asta. Uite cum scapă ${defender.ro}.`, `That's not it. Watch how ${defender.en} gets away.`], ['Frumoasă mutare. Păcat că nu-i mat.', "A pretty move. Pity it isn't mate."], ['Nu, nu. Le pun la loc și mai gândește-te.', "No, no. I'll put them back, and you think again."]],
    wrongTactic: [['Nu-i asta. Se putea câștiga mai mult.', "That's not it. There was more to win."], ['Nu, nu. Le pun la loc și mai gândește-te.', "No, no. I'll put them back, and you think again."]],
    stalemate: (defender) => [`Pat! ${defender.Ro} nu mai are mutare. Asta nu-i mat.`, `Stalemate! ${defender.en} has no move left. That isn't mate.`],
    key: [['Hm. Asta era. Și acum?', 'Hm. That was it. And now?']],
    quarter: [['Mai ai un sfert de minut.', 'You have a quarter of a minute left.']],
    timeout: [['Gata timpul. Pariul e al meu.', 'Time is up. The bet is mine.']],
    retry: [['Mai încerci o dată? Timpul e gratis.', 'One more try? The time is free.']],
    solved: [['Mat. Bravo, tinere. Pariul e al dumitale.', 'Mate. Well done, young man. The bet is yours.'], ['Mat și ăsta. Începi să mă îngrijorezi.', "Mate again. You're starting to worry me."], ['Dumneata ai mai jucat.', 'You, sir, have played before.']],
    solvedTactic: [['Asta era. Bravo, tinere. Pariul e al dumitale.', 'That was it. Well done, young man. The bet is yours.'], ['Și asta. Începi să mă îngrijorezi.', "This one too. You're starting to worry me."], ['Dumneata ai mai jucat.', 'You, sir, have played before.']],
    back: [['Înapoi la probleme, deci.', 'Back to the problems, then.']],
    leave: [['Te mai aștept. Problema nu pleacă nicăieri.', "I'll be waiting. The problem isn't going anywhere."]],
    // the onlooker, by the piece that was moved wrongly
    kibitz: { N: ['Aoleu, calul…', 'Oh dear, the knight…'], R: ['Aoleu, tura…', 'Oh dear, the rook…'], B: ['Aoleu, nebunul…', 'Oh dear, the bishop…'], Q: ['Cu dama se grăbesc toți.', 'Everybody rushes in with the queen.'], K: ['Regele? Regele stă cuminte.', 'The king? The king sits still.'], P: ['Pionul nu te scapă.', "The pawn won't save you."] },
    kibitzKey: [['A văzut-o!', 'He saw it!']],
};
/** the clock of a problem: a minute for one or two moves, two minutes for three */
export const limitOf = (attempt) => (attempt.moves >= 3 ? 120 : 60);

const TITLE = 'Mat în două · La Șahiști', HELP = 'The regular sets up a problem and plays its last move; you find the win before his clock runs out: a mate in one, two or three, or a tactic that wins material. A wrong try is answered on the board and the pieces go back; the clock keeps running.';

export function chessPuzzle(ctx, { x, y, z, source, onDone, onGame }) {
    const flow = activityFlow(ctx), table = chessTable(ctx, { x, y, z }), { regular, onlooker } = table;
    const pickLine = (list, n = Math.floor(Math.random() * list.length)) => list[Math.min(list.length - 1, n)];

    // ---- state
    let progress = createProgress(chessStore.load().puzzles), puzzle = choose(progress, Math.random), attempt = null, limit = 60, left = 60, phase = 'idle', hold = 0, afterHold = null, solvedHere = 0, awarded = false, saidQuarter = false, wrongN = 0, missed = false, panel = null;
    const events = [], record = (action, data = {}) => { events.push({ action, problem: puzzle?.id, ...data }); if (events.length > 200) events.shift(); };
    const keep = () => chessStore.save({ puzzles: progress });
    /** the problem as it stands when the visitor is to move (the regular's last move is marked) */
    const reset = () => { attempt = createAttempt(puzzle, Math.random); table.turn(attempt.white); table.show(attempt.start, [attempt.lead.from, attempt.lead.to]); };
    /** the position before the regular's last move, as he sets it up */
    const lay = () => { attempt = createAttempt(puzzle, Math.random); limit = limitOf(attempt); left = limit; table.turn(attempt.white); table.show(attempt.before); };
    lay();

    const fmt = (t) => { const n = Math.max(0, Math.ceil(t)); return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`; }, touch = () => document.body.classList.contains('touch');
    const goal = () => `${SIDE[attempt.white].en} ${GOAL[attempt.mate][2]}`, credit = () => `Lichess puzzle ${puzzle.id}, rated ${puzzle.rating} (${BANDS[puzzle.band]})`;
    function refresh() {
        const r = panel; if (!r) return; const E = touch() ? '' : ' (E)', side = SIDE[attempt.white].en.toLowerCase();
        r.progress.value = ['play', 'reply', 'undo', 'lead'].includes(phase) ? left / limit : phase === 'solved' ? 1 : 0;
        if (phase === 'play') { r.busy = false; r.button.textContent = table.selected >= 0 ? `Put it down${E}` : `Pick up${E}`;
            const how = table.asking ? 'Choose the piece the pawn becomes.' : attempt.done ? `Move ${attempt.done + 1} of ${attempt.moves}.` : touch() ? `Tap a ${side} piece, then a marked square.` : `Click a ${side} piece, then a marked square (or arrows + E).`;
            r.status.textContent = `${fmt(left)} · ${goal()}. ${how}${table.checked() >= 0 ? ' Check!' : ''}`; }
        else if (phase === 'solved') { r.busy = false; r.button.textContent = `Next problem${E}`; r.status.textContent = `Solved with ${fmt(left)} left: ${THEMES[puzzle.themes[0]].name}. ${credit()}. Stay for another, or stand up.`; }
        else if (phase === 'timeout') { r.busy = false; r.button.textContent = `Try again${E}`; r.status.textContent = `Time is up. Try the same problem again, take another, or stand up. ${credit()}.`; }
        else { r.busy = true; r.status.textContent = `${fmt(left)} · ${goal()}.`; }
        table.buttons(r, [{ id: 'other', label: 'Another problem', hidden: phase !== 'timeout', onClick: (s) => another(s) },
            { id: 'game', label: game.saved ? 'Resume the game' : 'Play a game', hidden: !['play', 'solved', 'timeout'].includes(phase) || table.moving(), onClick: (s) => toGame(s) }]);
    }
    /** he sets the position up, plays the last move, names the bet; the clock starts when his piece lands */
    function begin(s, intro = null) {
        lay(); saidQuarter = false; wrongN = 0; missed = false; phase = 'lead'; hold = .9; table.prepare(attempt.lead, hold); if (intro) regular(s, intro, { now: true }); record('start', { theme: puzzle.themes[0], band: puzzle.band });
        afterHold = () => { table.animate(attempt.lead); regular(s, CHESS_LINES.bet(SIDE[attempt.white], attempt.mate, limit / 60), { now: !intro }); phase = 'play'; }; refresh();
    }
    function result(solved) { const before = bandOf(progress); progress = recordResult(progress, puzzle, solved); keep(); return Math.sign(bandOf(progress) - before); }
    function move(from, to, promo, s) {
        const first = attempt.done === 0, res = attempt.move(from, to, promo); if (res.illegal || res.promote) return;
        table.animate(res.move); record('move', { text: res.text, uci: uci(res.move), result: res.solved ? 'solved' : res.right ? 'key' : 'wrong' });
        const piece = res.move.piece.toUpperCase(), defender = SIDE[!attempt.white];
        if (res.solved) { phase = 'solved'; hold = .6; const n = solvedHere++, step = result(true); afterHold = () => { regular(s, (attempt.mate ? CHESS_LINES.solved : CHESS_LINES.solvedTactic)[Math.min(n, 2)], { now: true }); nextLine = step > 0 ? 'harder' : 'next'; if (!awarded) { awarded = true; onDone?.(s); } }; }
        else if (res.right) { phase = 'reply'; hold = .7; table.prepare(res.reply, hold); afterHold = () => { table.animate(res.reply); regular(s, CHESS_LINES.key[0]); if (first && !solvedHere) onlooker(s, CHESS_LINES.kibitzKey[0]); record('reply', { text: res.replyText }); phase = 'play'; }; }
        else { phase = 'reply'; hold = .7; wrongN++; if (res.reply) table.prepare(res.reply, hold);
            afterHold = () => { if (res.reply) table.animate(res.reply);
                regular(s, res.stalemate ? CHESS_LINES.stalemate(defender) : attempt.mate ? pickLine(CHESS_LINES.wrong(defender), (wrongN - 1) % 3) : pickLine(CHESS_LINES.wrongTactic, (wrongN - 1) % 2), { now: true }); if (first && !res.stalemate) onlooker(s, CHESS_LINES.kibitz[piece]);
                record('refuted', { text: res.replyText || null }); phase = 'undo'; hold = 2.6; afterHold = () => { reset(); phase = 'play'; }; }; }
        refresh();
    }
    let nextLine = 'next';
    const following = (s) => { puzzle = choose(progress, Math.random); begin(s, CHESS_LINES[nextLine][0]); };
    /** after the clock ran out: a different problem (the miss is already counted) */
    const another = (s) => { if (phase !== 'timeout') return; following(s); };
    function mainAction(s) {
        if (phase === 'play') table.main(s);
        else if (phase === 'solved') following(s);
        else if (phase === 'timeout') { reset(); left = limit; saidQuarter = false; phase = 'play'; regular(s, CHESS_LINES.again[0], { now: true }); record('start', { again: true }); refresh(); }
    }
    const leave = () => { if (solvedHere || game.finished > gamesBefore) flow.complete(); else flow.cancel('leave'); };
    const act = (s) => (mode === 'game' ? game.action(s) : mainAction(s));
    const key = (e, r) => {
        if (e.type !== 'keydown' || panel !== r) return false; if (table.key(e, r)) return true;
        if (['Enter', 'Space'].includes(e.code) && !(e.target instanceof Node && r.ui.contains(e.target))) { if (!e.repeat) act(table.session); return true; }
        return false;
    };
    const player = { live: () => phase === 'play', movable: () => attempt.movable(), targets: (from) => attempt.targets(from), promos: (from, to) => attempt.promos(from, to), move };
    // ---- a whole game at the same table
    let mode = 'puzzle', gamesBefore = 0;
    const game = chessGame(ctx, table, { onDone: (s) => onGame?.(s), toProblems: (s) => { if (mode !== 'game' || !panel) return; game.exit(s); mode = 'puzzle'; panel.ui.querySelector('h2').textContent = TITLE; panel.ui.querySelector('[data-help]').textContent = HELP; table.use(player); begin(s, CHESS_LINES.back[0]); } });
    const toGame = (s) => { if (mode !== 'puzzle' || !panel) return; record('to-game'); hold = 0; afterHold = null; if (phase === 'solved') puzzle = choose(progress, Math.random); phase = 'idle'; mode = 'game'; table.use(game.player); game.enter(s, panel); };
    const stand = (s) => { if (mode === 'game') { game.exit(s); mode = 'puzzle'; } hold = 0; afterHold = null; table.stand(s); panel = null; if (phase === 'solved') puzzle = choose(progress, Math.random); phase = 'idle'; lay(); };

    ctx.interactables.push({ kind: 'chess-problem', source, x: x + .95, z, r: 1.8, label: 'Sit down at La Șahiști: a chess problem for a bet, or a whole game', tourActivityIds: ['chess-problem'], cond: () => !flow.active, use: (s) => flow.begin(s, {
        title: TITLE, action: 'Pick up', cameraRide: true, help: HELP,
        started(s, r) { panel = r; solvedHere = 0; mode = 'puzzle'; gamesBefore = game.finished; table.seat(s, r, player); r.leave.onclick = () => leave(); nextLine = 'next'; begin(s); },
        actioned(s) { act(s); },
        key,
        update(dt, s, r) {
            table.update(dt, s, r); if (mode === 'game') { game.update(dt, s); return; }
            if (['play', 'reply', 'undo'].includes(phase)) { left -= dt;
                if (!saidQuarter && left <= 15 && phase === 'play') { saidQuarter = true; regular(s, CHESS_LINES.quarter[0]); }
                if (left <= 0 && phase === 'play' && !table.moving()) { phase = 'timeout'; table.write(); record('timeout'); nextLine = 'other'; if (!missed) { missed = true; if (result(false) < 0) nextLine = 'easier'; } regular(s, CHESS_LINES.timeout[0], { now: true }); regular(s, CHESS_LINES.retry[0]); } }
            if (hold > 0 && !table.moving()) { hold -= dt; if (hold <= 0 && afterHold) { const f = afterHold; afterHold = null; f(); table.write(); } }
            table.pose(['lead', 'reply', 'undo'].includes(phase));
            refresh();
        },
        cancel(s, reason) { if (mode === 'game') game.exit(s, { line: reason === 'leave' }); else if (reason === 'leave') regular(s, CHESS_LINES.leave[0], { now: true }); record('cancel', { reason }); stand(s); },
        complete(s) { record('stand-up', { solved: solvedHere }); stand(s); },
    }) });

    ctx.extras.chessProblem = { source, table: { x, y, z }, problems: PUZZLES.length, credit: 'Lichess puzzle database (CC0)', regular: { fictional: true, x: x - .95, z }, onlooker: { fictional: true, x: x - 1.15, z: z - 1.05 },
        debug: { toGame: () => toGame(table.session), mode: () => mode, state: () => ({ mode, id: puzzle.id, theme: puzzle.themes[0], band: puzzle.band, rating: puzzle.rating, phase, left, limit, white: attempt.white, done: attempt.done, moves: attempt.moves, selected: table.selected, cursor: table.cursor, asking: table.asking, solvedHere, awarded,
                expected: attempt.expected() ? uci(attempt.expected()) : null, board: attempt.position.b.map((p) => p || '.').join(''), pieces: table.pieces, progress: { ...progress, solved: progress.solved.length } }),
            tap: (i, s) => table.tap(i, s), promote: (k) => table.promote(k), board: table.board, table, marks: () => table.marks(), view: () => table.view(), squareAt: (s, cx, cy) => table.squareAt(s, cx, cy),
            screen: (s, name) => table.screenOf(s, typeof name === 'string' ? (name.charCodeAt(0) - 97) + 8 * (+name[1] - 1) : name), sqName, events: () => events.map((e) => ({ ...e })), setLeft: (t) => { left = t; },
            /** set up a given puzzle (by id, or the first of a theme / band) */
            set: (pick) => { const p = typeof pick === 'string' ? PUZZLES.find((q) => q.id === pick) : PUZZLES.find((q) => (pick.theme ? q.themes[0] === pick.theme : true) && (pick.band === undefined || q.band === pick.band) && (pick.white === undefined || createAttempt(q).white === pick.white)); if (!p) return null; puzzle = p; if (panel) begin(table.session); else lay(); return p.id; } } };
    return table.root;
}
