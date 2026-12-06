// A whole game at the chess table (chess-match.js): how it ends, taking back, saving, and a game the engine plays
// against itself from the first move to the last.
import test from 'node:test';
import assert from 'node:assert/strict';
import { sq, toFen, START_FEN } from '../src/spots/chess-rules.js';
import { createMatch, outcome, acceptsDraw, ENDINGS } from '../src/spots/chess-match.js';
import { bestMove, evaluate, LEVELS } from '../src/spots/chess-engine.js';

const go = (match, ...moves) => moves.map((t) => { const r = match.play(sq(t.slice(0, 2)), sq(t.slice(2, 4)), t[4] || null); assert(!r.illegal && !r.promote, t); return r; });

test('checkmate ends the game for the side that mated', () => {
    const m = createMatch({ white: true }); assert(m.mine); assert.equal(m.movable().length, 10); assert.deepEqual(m.targets(sq('e2')).sort(), [sq('e3'), sq('e4')]);
    const rs = go(m, 'e2e4', 'e7e5', 'f1c4', 'b8c6', 'd1h5', 'g8f6', 'h5f7');
    assert.equal(rs[6].san, 'Qxf7#'); assert.deepEqual(m.result, { kind: 'mate', winner: true }); assert.equal(m.score, '1-0'); assert.equal(m.text(), '1. e4 e5 2. Bc4 Nc6 3. Qh5 Nf6 4. Qxf7#'); assert.equal(m.text(5), '3… Nf6 4. Qxf7#');
    assert.equal(m.play(sq('e8'), sq('f7')).illegal, true, 'nothing moves after the end'); assert.deepEqual(m.movable(), []); assert(!m.mine);
    assert(ENDINGS[m.result.kind]);
});

test('stalemate, bare kings, the third repetition and the fifty-move rule are draws', () => {
    let m = createMatch({ fen: '7k/8/5QK1/8/8/8/8/8 w - - 0 1' }); assert.deepEqual(go(m, 'f6f7')[0].result, { kind: 'stalemate', winner: null }); assert.equal(m.score, '½-½');
    m = createMatch({ fen: 'k7/8/8/8/8/8/1p6/K7 w - - 0 1' }); assert.deepEqual(go(m, 'a1b2')[0].result, { kind: 'material', winner: null });
    m = createMatch(); go(m, 'g1f3', 'g8f6', 'f3g1', 'f6g8', 'g1f3', 'g8f6', 'f3g1'); assert.equal(m.result, null, 'twice is not enough'); assert.deepEqual(go(m, 'f6g8')[0].result, { kind: 'threefold', winner: null });
    m = createMatch({ fen: 'k7/8/8/8/8/8/R7/K7 w - - 98 80' }); go(m, 'a2b2'); assert.equal(m.result, null); assert.deepEqual(go(m, 'a8a7')[0].result, { kind: 'fifty', winner: null });
    // a pawn move or a capture starts the count again
    m = createMatch({ fen: 'k7/8/8/8/8/8/RP6/K7 w - - 99 80' }); go(m, 'b2b3'); assert.equal(m.result, null); assert.equal(m.position.half, 0);
    assert.equal(outcome(createMatch().position), null);
});

test('resigning and an agreed draw; what the regular takes', () => {
    let m = createMatch({ white: false }); assert(!m.mine, 'White (the regular) begins'); go(m, 'e2e4'); assert(m.mine); assert.deepEqual(m.resign(), { kind: 'resign', winner: true }); assert.equal(m.score, '1-0'); assert.equal(m.resign(), null);
    m = createMatch(); assert.deepEqual(m.agreeDraw(), { kind: 'agreed', winner: null });
    assert(acceptsDraw({ score: -200, fullmove: 18 }), 'he is worse'); assert(!acceptsDraw({ score: -200, fullmove: 8 }), 'not in the opening'); assert(!acceptsDraw({ score: 10, fullmove: 20 }), 'too early'); assert(acceptsDraw({ score: 10, fullmove: 34 })); assert(!acceptsDraw({ score: 150, fullmove: 60 }), 'he is better');
});

test('taking back returns to the visitor\'s move', () => {
    let m = createMatch({ white: true }); go(m, 'e2e4', 'e7e5', 'g1f3'); assert.equal(m.takeBack(), 1); assert.equal(m.plies, 2); assert(m.mine);
    assert.equal(m.takeBack(), 2); assert.equal(m.plies, 0); assert.equal(m.takeBack(), 0); assert.equal(toFen(m.position), START_FEN);
    m = createMatch({ white: false }); go(m, 'e2e4', 'e7e5', 'g1f3'); assert.equal(m.takeBack(), 2); assert.equal(m.plies, 1); assert(m.mine); assert.equal(m.takeBack(), 0, 'his first move stays');
    // a finished game can be taken back too (the easy level allows it)
    m = createMatch(); go(m, 'f2f3', 'e7e5', 'g2g4', 'd8h4'); assert.equal(m.result.kind, 'mate'); assert.equal(m.takeBack(), 2); assert.equal(m.result, null); assert.equal(m.plies, 2);
    // the repetition count goes back with the moves
    m = createMatch(); go(m, 'g1f3', 'g8f6', 'f3g1', 'f6g8', 'g1f3', 'g8f6', 'f3g1'); m.takeBack(); go(m, 'e2e4', 'f6g8'); assert.equal(m.result, null);
});

test('promotion asks for the piece; castling and en passant are played and written', () => {
    let m = createMatch({ fen: '8/P7/8/8/8/8/k7/7K w - - 0 1' }); assert.deepEqual(m.promos(sq('a7'), sq('a8')).sort(), ['b', 'n', 'q', 'r']); assert.deepEqual(m.play(sq('a7'), sq('a8')).promote.sort(), ['b', 'n', 'q', 'r']); assert.equal(m.plies, 0);
    assert.equal(m.play(sq('a7'), sq('a8'), 'n').san, 'a8=N'); assert.equal(m.position.b[sq('a8')], 'N');
    m = createMatch(); const rs = go(m, 'e2e4', 'a7a6', 'e4e5', 'd7d5', 'e5d6', 'e7d6', 'g1f3', 'a6a5', 'f1e2', 'a5a4', 'e1g1'); assert.equal(rs[4].san, 'exd6'); assert.equal(m.position.b[sq('d5')], null, 'the pawn taken in passing is gone'); assert.equal(rs[10].san, 'O-O'); assert.equal(m.position.b[sq('f1')], 'R');
});

test('a game left on the table comes back as it was', () => {
    const m = createMatch({ white: false, level: 'proper' }); go(m, 'e2e4', 'c7c5', 'g1f3');
    const saved = JSON.parse(JSON.stringify(m)), back = createMatch(saved); assert.equal(toFen(back.position), toFen(m.position)); assert.equal(back.white, false); assert.equal(back.level, 'proper'); assert.equal(back.text(), '1. e4 c5 2. Nf3'); assert(back.mine);
    m.resign(); const over = createMatch(JSON.parse(JSON.stringify(m))); assert.deepEqual(over.result, { kind: 'resign', winner: true });
    assert.equal(createMatch({ moves: ['e2e4', 'e2e4', 'e7e5'] }).plies, 1, 'a damaged record is read as far as it is legal'); assert.equal(createMatch({ moves: 'x', fen: undefined }).plies, 0);
    // a game from another position (the saved start is kept)
    const k = createMatch({ fen: '7k/8/5QK1/8/8/8/8/8 w - - 0 1' }); go(k, 'f6f7'); assert.deepEqual(createMatch(JSON.parse(JSON.stringify(k))).result, { kind: 'stalemate', winner: null });
});

test('the engine plays a whole game against itself: every move legal, and the deeper side does not lose', () => {
    let k = 7; const random = () => ((k = (k * 73 + 41) % 101) / 101);
    const m = createMatch(), strong = { ...LEVELS.proper, depth: 3, spread: 0 }, weak = { ...LEVELS.easy, depth: 1 };
    while (!m.result && m.plies < 240) { const pos = m.position, r = bestMove(pos, { level: pos.white ? strong : weak, seen: m.seen, random }); assert(r.move, 'a move at ply ' + m.plies); const done = m.play(r.move.from, r.move.to, r.move.promo || null); assert(done.move, 'legal at ply ' + m.plies); }
    if (m.result) assert.notEqual(m.result.winner, false, `${m.result.kind} after ${m.plies} half-moves: ${m.text()}`);
    else assert(evaluate(m.position) * (m.position.white ? 1 : -1) > 300, 'White is clearly ahead after 120 moves');
    assert(m.result?.kind === 'mate', `the deeper side mates (${m.result?.kind || 'unfinished'} after ${m.plies})`);
});
