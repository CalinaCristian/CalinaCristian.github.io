// "Mat în două" at La Șahiști: the rules engine, and a proof that each problem on the table is a correct mate in two.
import test from 'node:test';
import assert from 'node:assert/strict';
import { position, legalMoves, play, inCheck, isMate, isStalemate, matesInOne, solveMateInTwo, notate, sq, sqName, createAttempt, PROBLEMS } from '../src/spots/chess-problem.js';

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR';
/** leaf count of the legal-move tree (no castling / en passant in this engine: depths where neither can occur) */
const perft = (pos, d) => (d === 0 ? 1 : legalMoves(pos).reduce((n, m) => n + perft(play(pos, m), d - 1), 0));

test('move generation matches the known perft counts of the starting position', () => {
    const p = position(START);
    assert.equal(perft(p, 1), 20); assert.equal(perft(p, 2), 400); assert.equal(perft(p, 3), 8902); // (castling and en passant first appear deeper)
});
test('checks, pins, mate and stalemate', () => {
    assert(!isMate(position('7k/5Q2/6K1/8/8/8/8/8', false)), 'no check, no mate');
    assert(isMate(position('7k/6Q1/6K1/8/8/8/8/8', false)), 'Qg7 supported by the king mates');
    assert(isStalemate(position('7k/5Q2/6K1/8/8/8/8/8', false)), 'the classic queen stalemate');
    assert(inCheck(position('4k3/8/8/8/8/8/4R3/4K3', false)));
    // a pinned knight may not move; the king may not step onto an attacked square
    assert(!legalMoves(position('4k3/4n3/8/8/8/8/4R3/4K3', false)).some((m) => m.from === sq('e7')));
    assert(!legalMoves(position('4k3/8/8/8/8/8/3R1R2/4K3', false)).some((m) => (m.to & 7) !== 4), 'd- and f-files are covered');
    // promotion offers four pieces, pawns capture diagonally only, a double step needs both squares empty
    assert.equal(legalMoves(position('8/P6k/8/8/8/8/8/K7')).filter((m) => m.from === sq('a7')).length, 4);
    assert.deepEqual(legalMoves(position('7k/8/8/8/8/n7/P7/K7')).filter((m) => m.from === sq('a2')).map((m) => sqName(m.to)), []);
    assert.deepEqual(legalMoves(position('7k/8/8/8/8/1n6/P7/7K')).filter((m) => m.from === sq('a2')).map((m) => sqName(m.to)).sort(), ['a3', 'a4', 'b3']);
});

for (const [i, problem] of PROBLEMS.entries()) test(`problem ${i + 1} (${problem.id}) is a sound mate in two with one key`, () => {
    const pos = position(problem.fen);
    assert(!inCheck(pos, true) && !inCheck(pos, false), 'nobody is in check in the diagram');
    assert.equal(matesInOne(pos).length, 0, 'no mate in one');
    const keys = solveMateInTwo(pos);
    assert.equal(keys.length, 1, 'exactly one key: ' + keys.map((k) => notate(pos, k.key)).join(', '));
    const { key, lines } = keys[0];
    assert.deepEqual([sqName(key.from), sqName(key.to)], problem.key);
    assert(lines.length >= 3, 'black has several defences');
    // every legal reply is covered, and each listed mate really is mate
    const p1 = play(pos, key); assert.equal(lines.length, legalMoves(p1).length);
    for (const { reply, mates } of lines) { assert(mates.length > 0); for (const m of mates) assert(isMate(play(play(p1, reply), m)), notate(p1, reply)); }
    // every other first move has an answer after which no mate exists (so the regular can show the refutation)
    for (const m of legalMoves(pos)) {
        if (m.from === key.from && m.to === key.to) continue;
        const after = play(pos, m), replies = legalMoves(after);
        assert(!replies.length || replies.some((r) => !matesInOne(play(after, r)).length), 'refutable: ' + notate(pos, m));
    }
});

test('an attempt at the table: wrong move refuted, key answered, mate accepted, anything else rejected', () => {
    for (const problem of PROBLEMS) for (const seed of [0, 0.34, 0.67, 0.99]) {
        const a = createAttempt(problem, () => seed), r = a.first(sq(problem.key[0]), sq(problem.key[1]));
        assert(r.key && r.reply && a.phase === 'second');
        const mate = matesInOne(a.position)[0], bad = legalMoves(a.position).find((m) => !isMate(play(a.position, m)));
        const b = createAttempt(problem, () => seed); b.first(sq(problem.key[0]), sq(problem.key[1]));
        assert.equal(b.second(bad.from, bad.to).wrong, true);
        assert.equal(a.second(mate.from, mate.to).solved, true); assert.equal(a.phase, 'done');
    }
    const a = createAttempt(PROBLEMS[0]);
    assert.equal(a.first(sq('a1'), sq('h8')).illegal, true, 'a rook does not move like a bishop'); assert.equal(a.phase, 'first');
    assert.deepEqual(a.targets(sq('b6')).map(sqName), ['a7'], 'the b-pawn can only take on a7');
    const w = a.first(sq('a1'), sq('a2')); assert(w.wrong && w.reply, 'a waiting rook move is answered'); assert.equal(a.phase, 'done');
    assert.equal(matesInOne(a.position).length, 0, 'and after that answer there is no mate');
});
