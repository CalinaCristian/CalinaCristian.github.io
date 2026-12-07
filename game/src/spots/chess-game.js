// A whole game of chess against the regular at La Șahiști (Cișmigiu), at the table of the bet (chess-table.js). The
// visitor chooses a colour and how hard he plays (he goes easy, plays properly, or plays as if for the bet); he thinks
// with the game's own engine (chess-engine.js) a few milliseconds a frame, so the picture never waits for him. The
// record of the game and how it ends are in chess-match.js; a game left on the table is kept and picked up again.
//
//   chessGame(ctx, table, { onDone(s), toProblems(s) }) → { enter(s, r), exit(s), update(dt, s, r), action(s), finished, saved }
import { createMatch, acceptsDraw, ENDINGS } from './chess-match.js';
import { createThinker, LEVELS } from './chess-engine.js';
import { uci } from './chess-rules.js';
import { chessStore } from './chess-table.js';

export const GAME_LEVELS = { easy: 'he goes easy', proper: 'he plays properly', bet: 'he plays for the bet' };
// What the regular and the onlooker say over a game. [Romanian, English]; written for the game, none is a quotation
// (game/research/bucharest-spots.md).
export const GAME_LINES = {
    offer: [['O partidă întreagă? Alege culoarea și spune-mi cum să joc.', 'A whole game? Choose your colour and tell me how I should play.']],
    start: { easy: ['Joc ușor, de plăcere. Poți lua mutarea înapoi.', "I'll go easy, for pleasure. You may take a move back."], proper: ['Joc cum se joacă. Piesa atinsă e piesă mutată.', "I'll play it properly. A piece touched is a piece moved."], bet: ['Joc ca pe pariu. Să nu te superi.', "I'll play as if for the bet. Don't hold it against me."] },
    resumeYou: [['Am ținut poziția. E rândul dumitale.', 'I kept the position. It is your move.']],
    resumeHim: [['Am ținut poziția. Mut eu.', 'I kept the position. My move.']],
    hisCapture: [['Asta o iau eu.', "I'll take that."], ['Mulțumesc pentru piesă.', 'Thank you for the piece.']],
    yourCapture: [['Ia-o, ia-o. Mai am.', 'Take it, take it. I have more.'], ['Hm. Pe asta n-am văzut-o.', "Hm. I didn't see that one."]],
    hisCheck: [['Șah.', 'Check.'], ['Șah la rege.', 'Check to the king.']],
    yourCheck: [['Șah? Bine, bine.', 'Check? All right, all right.']],
    hisMate: [['Șah mat. Mai vii și mâine?', 'Checkmate. Will you come again tomorrow?']],
    yourMate: [['Mat… Bravo, tinere. M-ai bătut cinstit.', 'Mate… Well done, young man. You beat me fair and square.']],
    stalemate: [['Pat. Remiză, n-ai ce-i face.', 'Stalemate. A draw, nothing to be done.']],
    threefold: [['A treia oară aceeași poziție. Remiză.', 'The same position a third time. A draw.']],
    fifty: [['Cincizeci de mutări și nimic. Remiză.', 'Fifty moves and nothing. A draw.']],
    material: [['Cu ce a rămas nu dă nimeni mat. Remiză.', 'Nobody mates with what is left. A draw.']],
    drawYes: [['Remiză? Fie. Batem palma.', "A draw? So be it. Let's shake on it."]],
    drawNo: [['Remiză? Nu încă. Mai jucăm.', 'A draw? Not yet. We play on.']],
    resign: [['Cedezi? Bine. Regele se culcă frumos.', 'You resign? Fine. The king lies down gracefully.']],
    takeBack: [['Ia-o înapoi, nu mă supăr.', "Take it back, I don't mind."]],
    castle: [['Rocadă. Regele la adăpost.', 'Castling. The king goes to safety.']],
    promote: [['Încă o damă pe tablă!', 'One more queen on the board!']],
    leave: [['Las piesele așa. Continuăm când mai vii.', "I'll leave the pieces as they are. We go on when you come back."]],
    kibitzYourMate: [['Mat! Am văzut cu ochii mei.', 'Mate! I saw it with my own eyes.']],
    kibitzHisMate: [['Așa pățim toți cu dumnealui.', 'That is how it goes for all of us with him.']],
};

export function chessGame(ctx, table, { onDone, toProblems }) {
    const { regular, onlooker } = table, store = chessStore.load();
    let prefs = { white: store.gamePrefs?.white !== false, level: GAME_LEVELS[store.gamePrefs?.level] ? store.gamePrefs.level : 'easy' };
    let match = null, stage = 'idle', thinker = null, thinkT = 0, hold = 0, afterHold = null, panel = null, movesEl = null, hisScore = 0, refused = -99, sure = 0, chat = 0, finished = 0, awarded = false;
    const events = [], record = (action, data = {}) => { events.push({ action, ...data }); if (events.length > 400) events.shift(); };
    const pick = (list) => list[Math.floor(Math.random() * list.length)], touch = () => document.body.classList.contains('touch');
    const unfinished = () => { const g = chessStore.load().game; return g && !g.result && Array.isArray(g.moves) ? g : null; };
    let waiting = !!unfinished(); // (a game is left on the table)
    const keep = () => { chessStore.save({ game: match ? match.toJSON() : null, gamePrefs: prefs }); waiting = !!match && !match.result; };
    const lastMarks = () => (match.last ? [match.last.move.from, match.last.move.to] : null);
    const stand = () => { table.turn(match ? match.white : prefs.white); table.show(match ? match.position : createMatch().position, match ? lastMarks() : null); };
    const think = () => { thinker = createThinker(match.position, { level: match.level, seen: match.seen }); thinkT = 0; told = false; };
    let told = false; // (his hand has been sent for the piece)

    /** what a move brought: the regular's word on it, the end of the game */
    function after(s, res, mine) {
        record('move', { san: res.san, uci: uci(res.move), by: mine ? 'visitor' : 'regular' }); keep();
        if (res.result) { end(s, res.result); return; }
        const say = (key, always = false) => { if (always || chat <= 0) { regular(s, pick(GAME_LINES[key])); chat = 9; } };
        if (res.check) say(mine ? 'yourCheck' : 'hisCheck', !mine); else if (res.move.castle && !mine) say('castle'); else if (res.move.promo) say('promote', true); else if (res.capture && Math.random() < 0.5) say(mine ? 'yourCapture' : 'hisCapture');
        if (!match.mine) think();
    }
    function end(s, result) {
        thinker = null; stage = 'over'; finished++; keep(); record('end', { ...result, score: match.score });
        const won = result.winner === match.white, lost = result.winner === !match.white;
        hold = .7; afterHold = () => {
            const key = result.kind === 'mate' ? (won ? 'yourMate' : 'hisMate') : result.kind === 'resign' ? 'resign' : result.kind === 'agreed' ? 'drawYes' : result.kind;
            regular(s, GAME_LINES[key][0], { now: true }); if (result.kind === 'mate') onlooker(s, GAME_LINES[won ? 'kibitzYourMate' : 'kibitzHisMate'][0]);
            if (!lost && match.plies >= 2 && !awarded) { awarded = true; onDone?.(s, result); } };
    }
    function move(from, to, promo, s) { const res = match.play(from, to, promo); if (res.illegal || res.promote) return; table.animate(res.move); after(s, res, true); }
    function begin(s) {
        match = createMatch({ white: prefs.white, level: prefs.level }); stage = 'play'; refused = -99; hisScore = 0; sure = 0; chat = 0; keep(); stand(); record('start', { white: match.white, level: match.level });
        regular(s, GAME_LINES.start[match.level], { now: true }); if (!match.mine) think();
    }
    function resume(s, saved) {
        match = createMatch(saved); prefs = { white: match.white, level: GAME_LEVELS[match.level] ? match.level : 'easy' }; stage = match.result ? 'over' : 'play'; refused = -99; sure = 0; stand(); record('resume', { plies: match.plies });
        regular(s, (match.mine ? GAME_LINES.resumeYou : GAME_LINES.resumeHim)[0], { now: true }); if (stage === 'play' && !match.mine) think();
    }
    const setup = (s, line = true) => { match = null; thinker = null; stage = 'setup'; keep(); stand(); if (line) regular(s, GAME_LINES.offer[0], { now: true }); };
    function takeBack(s) {
        if (!match || match.level !== 'easy' || !['play', 'over'].includes(stage) || table.moving()) return; thinker = null; hold = 0; afterHold = null;
        const n = match.takeBack(); if (!n) { if (!match.mine && stage === 'play') think(); return; } stage = 'play'; keep(); stand(); record('take-back', { plies: n }); regular(s, GAME_LINES.takeBack[0], { now: true }); if (!match.mine) think();
    }
    function offerDraw(s) {
        if (stage !== 'play' || !match.mine || table.moving() || match.plies - refused < 20) return;
        if (acceptsDraw({ score: hisScore, fullmove: match.position.full || 1 })) { record('draw', { accepted: true }); end(s, match.agreeDraw()); }
        else { refused = match.plies; record('draw', { accepted: false }); regular(s, GAME_LINES.drawNo[0], { now: true }); }
    }
    function resign(s) { if (stage !== 'play') return; if (sure <= 0) { sure = 4; return; } sure = 0; end(s, match.resign(true)); }

    const how = () => (touch() ? 'Tap a piece, then a marked square.' : 'Click a piece, then a marked square (or arrows + E).');
    function refresh() {
        const r = panel; if (!r) return; const E = touch() ? '' : ' (E)', me = prefs.white ? 'White' : 'Black';
        r.progress.value = thinker ? Math.min(1, thinker.spent / (LEVELS[match.level]?.ms || 400)) : 0;
        if (stage === 'setup') { r.busy = false; r.button.textContent = `Start the game${E}`; r.status.textContent = `You play ${me}; ${GAME_LEVELS[prefs.level]}${prefs.level === 'easy' ? ' and lets you take moves back' : ''}. Change either below, then start.`; }
        else if (stage === 'play') { const mine = match.mine && !table.moving(); r.busy = !mine; r.button.textContent = table.selected >= 0 ? `Put it down${E}` : `Pick up${E}`;
            r.status.textContent = `You play ${me}; ${GAME_LEVELS[match.level]}. ${table.asking ? 'Choose the piece the pawn becomes.' : mine ? `Your move. ${match.plies < 2 ? how() : ''}` : 'He is thinking…'}${table.checked() >= 0 ? ' Check!' : ''}`; }
        else if (stage === 'over') { const res = match.result, won = res.winner === match.white; r.busy = false; r.button.textContent = `New game${E}`;
            r.status.textContent = `${res.winner === null ? 'A draw' : won ? 'You won' : 'He won'} (${match.score}): ${ENDINGS[res.kind]}, after ${Math.ceil(match.plies / 2)} moves.`; }
        if (movesEl) { const compact = table.compact(), from = compact ? Math.max(0, match ? match.plies - 5 : 0) : 0, text = match?.plies ? (from ? '… ' : '') + match.text(from) : stage === 'setup' ? '' : 'No move yet.'; if (movesEl.textContent !== text) { movesEl.textContent = text; movesEl.scrollTop = movesEl.scrollHeight; } movesEl.hidden = !text; }
        const play = stage === 'play', mine = play && match.mine;
        table.buttons(r, [
            { id: 'colour', label: `You play: ${me}`, hidden: stage !== 'setup', onClick: (s) => { prefs.white = !prefs.white; keep(); stand(); } },
            { id: 'level', label: `Strength: ${GAME_LEVELS[prefs.level]}`, hidden: stage !== 'setup', onClick: () => { const ids = Object.keys(GAME_LEVELS); prefs.level = ids[(ids.indexOf(prefs.level) + 1) % ids.length]; keep(); } },
            { id: 'back', label: 'Take back', hidden: !(match?.level === 'easy' && (play || stage === 'over') && match.history.some((h) => h.white === match.white)), onClick: (s) => takeBack(s) },
            { id: 'draw', label: 'Offer a draw', hidden: !(mine && match.plies - refused >= 20 && match.plies >= 2), onClick: (s) => offerDraw(s) },
            { id: 'resign', label: sure > 0 ? 'Really resign?' : 'Resign', hidden: !play || match.plies < 2, onClick: (s) => resign(s) },
            { id: 'problems', label: 'Back to the problems', hidden: play, onClick: (s) => toProblems(s) },
        ]);
    }
    const player = { live: () => stage === 'play' && match.mine && !thinker && hold <= 0, movable: () => match.movable(), targets: (from) => match.targets(from), promos: (from, to) => match.promos(from, to), move };

    ctx.extras.chessGame = { regular: { fictional: true }, levels: Object.keys(GAME_LEVELS),
        debug: { state: () => ({ stage, white: match ? match.white : prefs.white, level: match ? match.level : prefs.level, mine: !!match?.mine, live: player.live() && !table.moving(), thinking: !!thinker, plies: match?.plies || 0, result: match?.result || null, score: match?.score || null, moves: match?.text() || '', fen: match ? match.toJSON() : null,
                selected: table.selected, cursor: table.cursor, asking: table.asking, board: (match ? match.position : createMatch().position).b.map((p) => p || '.').join(''), awarded, finished, hisScore }),
            events: () => events.map((e) => ({ ...e })), match: () => match, prefs: (p) => { prefs = { ...prefs, ...p }; keep(); if (stage === 'setup') stand(); return prefs; },
            /** put a position on the table as a game in progress (tests of the endings) */
            load: (saved) => { thinker = null; hold = 0; afterHold = null; match = createMatch(saved); prefs = { white: match.white, level: match.level }; stage = match.result ? 'over' : 'play'; keep(); stand(); if (stage === 'play' && !match.mine) think(); return match.plies; } } };

    return {
        player, get stage() { return stage; }, get finished() { return finished; }, get saved() { return waiting; },
        /** sit down to a game: the one left on the table, or the choice of colour and strength */
        enter(s, r) {
            panel = r; r.ui.querySelector('h2').textContent = 'O partidă · La Șahiști'; r.ui.querySelector('[data-help]').textContent = 'A whole game against the regular. It stays on the table when you stand up and goes on when you come back.';
            movesEl = document.createElement('p'); movesEl.className = 'sp-chess-moves'; movesEl.setAttribute('aria-label', 'The moves of the game'); r.ui.insertBefore(movesEl, r.progress);
            const saved = unfinished(); if (saved) resume(s, saved); else setup(s); refresh();
        },
        /** leave the game (to the problems, or standing up): it stays saved */
        exit(s, { line = false } = {}) { if (line && stage === 'play' && match?.plies) regular(s, GAME_LINES.leave[0], { now: true }); if (match && stage !== 'setup') keep(); thinker = null; hold = 0; afterHold = null; movesEl?.remove(); movesEl = null; if (panel) table.buttons(panel, []); panel = null; stage = 'idle'; },
        action(s) { if (stage === 'setup') begin(s); else if (stage === 'play') table.main(s); else if (stage === 'over') setup(s, false); refresh(); },
        update(dt, s) {
            chat -= dt; if (sure > 0) sure -= dt;
            if (hold > 0 && !table.moving()) { hold -= dt; if (hold <= 0 && afterHold) { const f = afterHold; afterHold = null; f(); table.write(); } }
            if (thinker && stage === 'play' && !table.moving()) { thinkT += dt; thinker.step(4);
                if (thinker.done && !told && thinker.move) { told = true; table.prepare(thinker.move, .6 - thinkT); } // (his hand goes for the piece while he still looks)
                if (thinker.done && thinkT >= .6) { const m = thinker.move; hisScore = thinker.score; thinker = null; if (m) { const res = match.play(m.from, m.to, m.promo || null); if (res.move) { table.animate(res.move); after(s, res, false); } } } }
            table.pose(!!thinker || (stage === 'play' && !match.mine));
            refresh();
        },
    };
}
