// The problems at La Șahiști (the Lichess set in chess-puzzle-set.js): every shipped puzzle is replayed with the
// game's own rules and engine, then the way an attempt is judged at the table and the way the next problem is chosen.
import test from 'node:test';
import assert from 'node:assert/strict';
import { fromFen, legalMoves, play, isMate, inCheck, fromUci, uci, sq, sqName } from '../src/spots/chess-rules.js';
import { PUZZLES, THEMES, BANDS, BAND_FROM, parsePuzzles, setUp, forcedMates, createAttempt, createProgress, record, choose, bandOf } from '../src/spots/chess-puzzles.js';
import { bestMove, evaluate, LEVELS } from '../src/spots/chess-engine.js';

const mates = PUZZLES.filter((p) => THEMES[p.themes[0]].mate), tactics = PUZZLES.filter((p) => !THEMES[p.themes[0]].mate);
/** the positions along a puzzle's line: [before the opponent's move, the start, …, the end] and the moves between them */
const replay = (p) => { let pos = fromFen(p.fen); const steps = [pos], moves = []; for (const text of p.moves) { const m = fromUci(pos, text); assert(m, `${p.id}: ${text} is legal`); moves.push(m); pos = play(pos, m); steps.push(pos); } return { steps, moves, end: pos }; };

test('the set: a few hundred puzzles, every theme in every band, ids and fields well formed', () => {
    assert(PUZZLES.length >= 300 && PUZZLES.length <= 600, String(PUZZLES.length)); assert.equal(new Set(PUZZLES.map((p) => p.id)).size, PUZZLES.length, 'ids are unique');
    for (const theme of Object.keys(THEMES)) for (let band = 0; band < BANDS.length; band++) assert(PUZZLES.filter((p) => p.themes[0] === theme && p.band === band).length >= 10, `${theme} ${BANDS[band]}`);
    for (const p of PUZZLES) {
        assert.match(p.id, /^[0-9A-Za-z]{5}$/); assert(p.rating >= 400 && p.rating <= 2600); assert(p.themes.length && p.themes.every((t) => THEMES[t]), p.id); assert.equal(p.band, p.rating >= BAND_FROM[2] ? 2 : p.rating >= BAND_FROM[1] ? 1 : 0);
        assert.equal(p.fen.split(' ').length, 4, 'placement, side, castling, en passant'); assert(p.moves.length % 2 === 0 && p.moves.length >= 2 && p.moves.length <= 6, 'the opponent moves first, the visitor last');
    }
    assert.deepEqual(parsePuzzles('\n abcde|4k3/8/8/8/8/8/8/R3K3 w Q -|e1c1 e8e7|900|m1,f \n'), [{ id: 'abcde', fen: '4k3/8/8/8/8/8/8/R3K3 w Q -', moves: ['e1c1', 'e8e7'], rating: 900, themes: ['m1', 'f'], band: 0 }]);
});

test(`every line is legal; nobody stands in an impossible check (${PUZZLES.length} puzzles)`, () => {
    for (const p of PUZZLES) { const { steps } = replay(p); for (const pos of steps) assert(!inCheck(pos, !pos.white), `${p.id}: the side that has just moved is not in check`); const s = setUp(p); assert.equal(s.white, steps[1].white); assert.equal(s.moves, p.moves.length / 2); }
});

test(`mates (${mates.length}): the line mates, exactly one first move forces it in the stated number of moves, none sooner`, () => {
    for (const p of mates) {
        const n = THEMES[p.themes[0]].mate, { steps, moves, end } = replay(p), start = steps[1];
        assert.equal(p.moves.length, 2 * n, p.id); assert(isMate(end), `${p.id}: the line ends in mate`);
        if (n > 1) assert.equal(forcedMates(start, n - 1).length, 0, `${p.id}: no mate in ${n - 1}`);
        const keys = forcedMates(start, n); assert.equal(keys.length, 1, `${p.id}: one key, found ${keys.map(uci).join(' ')}`); assert.equal(uci(keys[0]), uci(moves[1]), p.id);
        // each of the visitor's later moves keeps the mate in hand (the last one may have other mates beside it)
        for (let k = 3; k < moves.length; k += 2) assert(forcedMates(steps[k], n - (k - 1) / 2).some((m) => uci(m) === uci(moves[k])), `${p.id}: move ${(k + 1) / 2} still forces the mate`);
    }
});

test(`tactics (${tactics.length}): no mate in the line, and it wins at least a pawn and a half once the captures are over`, () => {
    for (const p of tactics) {
        const { steps, end } = replay(p), start = steps[1]; assert(!isMate(end), p.id); assert(p.moves.length === 4 || p.moves.length === 6, p.id);
        const before = evaluate(start), after = -bestMove(end, { level: { ...LEVELS.proper, depth: 2, spread: 0 } }).score;
        assert(after - before >= 150, `${p.id}: gains ${after - before}`);
    }
});

test('an attempt at the table: the line solves every puzzle, with the regular answering by the book', () => {
    for (const p of PUZZLES) {
        const a = createAttempt(p, () => 0.5); let turns = 0;
        for (;;) { const m = a.expected(); assert(m, p.id); const r = a.move(m.from, m.to, m.promo || null); turns++; assert(!r.illegal && !r.wrong && !r.promote, `${p.id} move ${turns}`); if (r.solved) break; assert(r.right && r.reply, p.id); assert.equal(uci(r.reply), p.moves[turns * 2], `${p.id}: the book defence`); }
        assert.equal(turns, p.moves.length / 2, p.id); assert.equal(a.phase, 'done'); assert.equal(a.move(0, 1).illegal, true, 'nothing moves after the end');
    }
});

test('an attempt at the table: wrong moves, other mates, promotion', () => {
    // a mate in two: every other first move is answered by a defence after which no mate in one exists
    const m2 = mates.find((p) => p.themes[0] === 'm2'), key = setUp(m2).line[0];
    for (const m of legalMoves(setUp(m2).start)) {
        if (uci(m) === key) continue; const a = createAttempt(m2, () => 0.3), r = a.move(m.from, m.to, m.promo || null);
        assert(r.wrong, uci(m)); if (r.reply) assert.equal(forcedMates(a.position, 1).length, 0, `${uci(m)}: after ${uci(r.reply)} there is no mate`); else assert(r.stalemate !== undefined); assert.equal(a.phase, 'done');
    }
    // the last move of a mate may be any mate; a slower mate than asked is not the answer
    const quick = createAttempt({ id: 'test1', fen: '6k1/R7/1R4K1/8/8/8/8/8 b - -', moves: ['g8h8', 'a7a8'], rating: 800, themes: ['m1'], band: 0 });
    assert.equal(quick.move(sq('b6'), sq('b8')).solved, true, 'Rb8 mates as well as Ra8');
    const slow = createAttempt({ id: 'test2', fen: '6k1/R7/1R4K1/8/8/8/8/8 b - -', moves: ['g8h8', 'a7a8'], rating: 800, themes: ['m1'], band: 0 });
    const w = slow.move(sq('g6'), sq('f6')); assert(w.wrong && w.reply, 'a king move is not mate in one: the regular plays on');
    // a tactic takes the move of its line (or a mate), and a wrong try is not answered
    const t = tactics[0], s = setUp(t), other = legalMoves(s.start).find((m) => uci(m) !== s.line[0] && !isMate(play(s.start, m))), b = createAttempt(t);
    assert.deepEqual(Object.keys(b.move(other.from, other.to, other.promo || null)).sort(), ['move', 'text', 'wrong']);
    // promotion: the piece has to be named, and the under-promotion that mates is accepted
    const promo = { id: 'test3', fen: '4k3/7P/4K3/8/8/8/8/8 b - -', moves: ['e8d8', 'h7h8q'], rating: 900, themes: ['f'], band: 0 }; // (not a real problem: the form of a promotion only)
    const c = createAttempt(promo); assert.deepEqual(c.move(sq('h7'), sq('h8')).promote.sort(), ['b', 'n', 'q', 'r']); assert.equal(c.phase, 'play'); assert.equal(c.move(sq('h7'), sq('h8'), 'q').solved, true);
    assert.deepEqual(createAttempt(promo).targets(sq('h7')).map(sqName), ['h8'], 'one marked square for the four promotions');
});

test('which problem comes next: a mate in two first, harder after wins, easier after misses, nothing twice while fresh ones are left', () => {
    let k = 3; const random = () => ((k = (k * 73 + 41) % 101) / 101);
    let progress = createProgress(); const first = choose(progress, random); assert.equal(first.themes[0], 'm2'); assert.equal(first.band, 0);
    const seen = new Set(), themes = new Set();
    for (let i = 0; i < 9; i++) { const p = choose(progress, random); assert(!seen.has(p.id), 'not solved before'); seen.add(p.id); themes.add(p.themes[0]); assert.equal(p.band, bandOf(progress)); progress = record(progress, p, true); }
    assert.equal(bandOf(progress), 2, 'nine wins reach the hard band'); assert(themes.size >= 7, 'themes take turns: ' + [...themes]); assert.equal(progress.solved.length, 9);
    progress = record(progress, choose(progress, random), false); progress = record(progress, choose(progress, random), false); assert.equal(bandOf(progress), 1, 'two misses fall a band');
    for (let i = 0; i < 8; i++) progress = record(progress, choose(progress, random), false); assert.equal(bandOf(progress), 0); assert.equal(progress.skill, 0, 'and no lower than the easy band');
    // what is saved comes back as it was, and nonsense is ignored
    assert.deepEqual(createProgress(JSON.parse(JSON.stringify(progress))), progress); assert.deepEqual(createProgress({ skill: 'x', solved: 7, count: null }), { skill: 0, solved: [], count: 0 });
    // every puzzle of a band solved: the band is offered again rather than nothing
    const all = { skill: 0, solved: PUZZLES.filter((p) => p.band === 0).map((p) => p.id), count: 0 }; assert.equal(choose(all, random).band, 0);
});
