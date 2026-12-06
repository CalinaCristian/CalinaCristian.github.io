// The regular's chess engine at La Șahiști: it sees mates in one and two, takes what hangs, avoids stalemating a won
// game, thinks in slices, and its three strengths are what they say.
import test from 'node:test';
import assert from 'node:assert/strict';
import { fromFen, legalMoves, play, isMate, isStalemate, san, uci, positionKey, START_FEN } from '../src/spots/chess-rules.js';
import { bestMove, createThinker, evaluate, LEVELS, MATE } from '../src/spots/chess-engine.js';
import { forcedMates } from '../src/spots/chess-puzzles.js';

const MATES_IN_ONE = [
    ['6k1/5ppp/8/8/8/8/8/R3K3 w - - 0 1', 'Ra8#'],
    ['r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4', 'Qxf7#'],
    ['rnb1kbnr/pppp1ppp/8/4p3/5PPq/8/PPPPP2P/RNBQKBNR w KQkq - 1 3', null], // (White is already mated: no move)
    ['4k3/8/8/8/8/8/5PPP/3r2K1 w - - 0 1', null],
    ['6k1/5ppp/8/8/8/8/5PPP/3r2K1 b - - 0 1', null],
    ['7k/8/5K2/8/8/8/8/6R1 b - - 0 1', null],
    ['5rk1/5ppp/8/8/8/8/1q3PPP/R5K1 b - - 0 1', null],
].filter(([, want]) => want);
for (const [fen, want] of MATES_IN_ONE) test(`mate in one: ${want}`, () => {
    for (const level of ['easy', 'proper', 'bet']) { const pos = fromFen(fen), r = bestMove(pos, { level }); assert.equal(san(pos, r.move), want, level); assert(r.score > MATE - 200); }
});

// (three mates in two and a mate in three; each first move is the only one that forces the mate: forcedMates in chess-puzzles.js)
const MATES_IN_TWO = [
    ['kbK5/pp6/1P6/8/8/8/8/R7 w - - 0 1', 'a1a6'],
    ['7K/4n3/4B1kp/3p4/1P6/4Q3/8/8 w - - 0 1', 'e3f4'],
    ['8/1Knp4/8/k7/p2N4/7R/4R3/8 w - - 0 1', 'e2b2'],
    ['r5rk/5p1p/5R2/4B3/8/8/7P/7K w - - 0 1', 'f6a6'], // (a discovered check; mate in three)
];
test('the test positions: one key each, and no quicker mate', () => {
    MATES_IN_TWO.forEach(([fen, key], k) => { const pos = fromFen(fen), n = k < 3 ? 2 : 3; assert.equal(forcedMates(pos, n - 1).length, 0, fen); assert.deepEqual(forcedMates(pos, n).map(uci), [key], fen); });
});
test('mate in two: the key is found by the proper and the bet level', () => {
    for (const [fen, key] of MATES_IN_TWO.slice(0, 3)) for (const level of ['proper', 'bet']) {
        const pos = fromFen(fen), r = bestMove(pos, { level }); assert.equal(uci(r.move), key, `${level} ${fen}`); assert(r.score > MATE - 200, 'and he knows it is mate');
        // every defence is answered by mate
        const p1 = play(pos, r.move); for (const reply of legalMoves(p1)) { const p2 = play(p1, reply), m = bestMove(p2, { level }).move; assert(isMate(play(p2, m)), `${uci(reply)} ${san(p2, m)}`); }
    }
});
test('a mate in three is found when he plays for the bet', () => {
    const [fen, key] = MATES_IN_TWO[3], pos = fromFen(fen), r = bestMove(pos, { level: 'bet' }); assert.equal(uci(r.move), key); assert(r.score > MATE - 200);
});

test('he takes a hanging queen, saves his own, and does not stalemate with a queen up', () => {
    let pos = fromFen('4k3/8/8/3q4/8/8/3R4/4K3 w - - 0 1'); assert.equal(san(pos, bestMove(pos, { level: 'proper' }).move), 'Rxd5');
    pos = fromFen('4k3/8/8/8/3r4/8/3Q4/4K3 w - - 0 1'); assert.equal(san(pos, bestMove(pos, { level: 'proper' }).move), 'Qxd4');
    pos = fromFen('7k/8/6K1/8/8/8/8/1Q6 w - - 0 1'); for (const level of ['proper', 'bet']) { const m = bestMove(pos, { level }).move; assert(!isStalemate(play(pos, m)), level + ' ' + san(pos, m)); }
    pos = fromFen('7k/5Q2/8/6K1/8/8/8/8 w - - 0 1'); const r = bestMove(pos, { level: 'bet' }); assert(r.score > MATE - 200, 'K + Q against a cornered king is a mate he sees: ' + san(pos, r.move));
});

test('evaluation: level at the start, material counts, and the same position scores the same for either colour', () => {
    assert(Math.abs(evaluate(fromFen(START_FEN))) < 30);
    assert(evaluate(fromFen('rnb1kbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1')) > 800);
    assert.equal(evaluate(fromFen('4k3/8/8/8/8/8/PPP5/4K3 w - - 0 1')), evaluate(fromFen('4k3/ppp5/8/8/8/8/8/4K3 b - - 0 1')));
});

test('thinking is sliced: short steps, the same move as the search run at once, inside its time', () => {
    const pos = fromFen('r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3');
    let t = 0; const now = () => t, think = createThinker(pos, { level: { ...LEVELS.proper, ms: Infinity }, random: () => 0, now: () => { t += 1; return now(); } });
    let steps = 0; while (!think.step(5)) { steps++; assert(steps < 1e6); }
    assert(steps > 3, 'more than one slice: ' + steps); assert.equal(uci(think.move), uci(bestMove(pos, { level: 'proper' }).move)); assert.equal(think.depth, LEVELS.proper.depth);
    // a time limit ends the search at the last finished depth
    let c = 0; const quick = createThinker(pos, { level: { ...LEVELS.bet, ms: 30 }, random: () => 0, now: () => (c += 0.5) }); while (!quick.step(5)) { /* slices */ }
    assert(quick.move && quick.depth >= 1 && quick.depth < LEVELS.bet.depth, 'stopped at depth ' + quick.depth);
});

test('levels: easy varies and slips, the bet level does not; a repeated position counts as a draw for the side ahead', () => {
    const pos = fromFen(START_FEN), picks = (level) => { const set = new Set(); let k = 0; const random = () => ((k = (k * 73 + 41) % 101) / 101); for (let i = 0; i < 12; i++) set.add(uci(bestMove(pos, { level, random }).move)); return set.size; };
    assert(picks('easy') > 2, 'easy opens in several ways'); assert.equal(picks({ ...LEVELS.bet, depth: 3 }), 1, 'the bet level always plays its best');
    // a queen up, he does not walk back into a position that has stood before (it would be the opponent's draw)
    const won = fromFen('6k1/8/8/8/8/8/1Q6/6K1 w - - 0 1'), free = bestMove(won, { level: 'proper' }).move, seen = new Map([[positionKey(play(won, free)), 1]]);
    assert.notEqual(uci(bestMove(won, { level: 'proper', seen }).move), uci(free));
});

test('a whole game: the bet level beats the easy level, every move legal, ending in mate', () => {
    let pos = fromFen(START_FEN), k = 7; const random = () => ((k = (k * 73 + 41) % 101) / 101), seen = new Map();
    for (let ply = 0; ply < 240; ply++) {
        const legal = legalMoves(pos); if (!legal.length) break;
        const strong = pos.white, r = bestMove(pos, { level: strong ? { ...LEVELS.bet, depth: 3 } : 'easy', seen, random });
        assert(legal.some((m) => uci(m) === uci(r.move)), 'legal at ply ' + ply); pos = play(pos, r.move); seen.set(positionKey(pos), (seen.get(positionKey(pos)) || 0) + 1);
    }
    assert(isMate(pos) && !pos.white, 'White (the strong side) mates');
});
