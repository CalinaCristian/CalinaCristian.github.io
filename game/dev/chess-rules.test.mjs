// The rules of chess at the La Șahiști table: the move generator against the published perft node counts, and the
// special moves, notation and draw material one by one.
import test from 'node:test';
import assert from 'node:assert/strict';
import { fromFen, toFen, perft, legalMoves, play, make, unmake, clone, inCheck, isMate, isStalemate, insufficientMaterial, positionKey, san, uci, fromUci, sq, sqName, START_FEN } from '../src/spots/chess-rules.js';

// https://www.chessprogramming.org/Perft_Results (initial position, "Kiwipete", positions 3, 4 and 5)
const KIWIPETE = 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1';
const PERFT = [
    ['start', START_FEN, [20, 400, 8902, 197281]],
    ['kiwipete', KIWIPETE, [48, 2039, 97862, 4085603]],
    ['position 3', '8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', [14, 191, 2812, 43238]],
    ['position 4', 'r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1', [6, 264, 9467]],
    ['position 5', 'rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8', [44, 1486, 62379]],
];
for (const [name, fen, counts] of PERFT) test(`perft ${name}: ${counts.join(', ')}`, () => {
    const pos = fromFen(fen); counts.forEach((n, i) => assert.equal(perft(pos, i + 1), n, `depth ${i + 1}`));
    assert.equal(toFen(pos), fen, 'counting leaves the position as it was');
});

test('FEN round trip and make / unmake restore every field', () => {
    for (const [, fen] of PERFT) {
        const pos = fromFen(fen); assert.equal(toFen(pos), fen);
        for (const m of legalMoves(pos)) { const work = clone(pos), u = make(work, m); unmake(work, m, u); assert.equal(toFen(work), fen, uci(m)); }
    }
});

test('castling: both sides, rights lost by king and rook moves and by a captured rook, not through or out of check', () => {
    const pos = fromFen('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1'), names = (p) => legalMoves(p).filter((m) => m.castle).map((m) => san(p, m)).sort();
    assert.deepEqual(names(pos), ['O-O', 'O-O-O']);
    const short = play(pos, fromUci(pos, 'e1g1')); assert.equal(short.b[sq('f1')], 'R'); assert.equal(short.b[sq('g1')], 'K'); assert.equal(short.b[sq('h1')], null); assert.equal(toFen(short).split(' ')[2], 'kq');
    const long = play(pos, fromUci(pos, 'e1c1')); assert.equal(long.b[sq('d1')], 'R'); assert.equal(long.b[sq('c1')], 'K'); assert.equal(long.b[sq('a1')], null);
    assert.equal(toFen(play(pos, fromUci(pos, 'h1h2'))).split(' ')[2], 'Qkq', 'the h-rook moved');
    assert.equal(toFen(play(pos, fromUci(pos, 'a1a8'))).split(' ')[2], 'Kk', 'the a-rook took the a8 rook: both lose that side');
    assert.deepEqual(names(fromFen('r3k2r/8/8/8/8/8/8/R3K2R b KQkq - 0 1')), ['O-O', 'O-O-O']);
    assert.deepEqual(names(fromFen('4k3/8/8/8/8/5r2/8/R3K2R w KQ - 0 1')), ['O-O-O'], 'f1 is attacked: no short castling');
    assert.deepEqual(names(fromFen('4k3/8/8/8/8/4r3/8/R3K2R w KQ - 0 1')), [], 'in check: no castling');
    assert.deepEqual(names(fromFen('4k3/8/8/8/8/1r6/8/R3K2R w KQ - 0 1')), ['O-O', 'O-O-O'], 'b1 attacked does not stop long castling');
    assert.deepEqual(names(fromFen('4k3/8/8/8/8/8/8/RN2K1NR w KQ - 0 1')), [], 'pieces in the way');
});

test('en passant: only right after the double step, removes the pawn, and not when it uncovers a check', () => {
    const pos = fromFen('4k3/8/8/8/1p6/8/P7/4K3 w - - 0 1'), after = play(pos, fromUci(pos, 'a2a4'));
    assert.equal(sqName(after.ep), 'a3');
    const take = fromUci(after, 'b4a3'); assert(take?.ep); const done = play(after, take);
    assert.equal(done.b[sq('a4')], null); assert.equal(done.b[sq('a3')], 'p'); assert.equal(san(after, take), 'bxa3');
    const later = play(play(after, fromUci(after, 'e8e7')), fromUci(play(after, fromUci(after, 'e8e7')), 'e1e2')); assert.equal(fromUci(later, 'b4a3'), null, 'the chance is gone a move later');
    assert.equal(fromUci(fromFen('8/8/8/K2pP2r/8/8/8/7k w - d6 0 1'), 'e5d6'), null, 'taking would open the fifth rank on the king');
});

test('promotion: four choices, with and without capture, and the notation of each', () => {
    const pos = fromFen('1n5k/P7/8/8/8/8/8/K7 w - - 0 1'), moves = legalMoves(pos).filter((m) => m.from === sq('a7'));
    assert.deepEqual(moves.map((m) => san(pos, m)).sort(), ['a8=B', 'a8=N', 'a8=Q', 'a8=R', 'axb8=B', 'axb8=N', 'axb8=Q+', 'axb8=R+'].sort()); // (the b8 knight shields the king from a8)
    assert.equal(play(pos, fromUci(pos, 'a7a8n')).b[sq('a8')], 'N'); assert.equal(fromUci(pos, 'a7a8'), null, 'a promotion names its piece');
});

test('notation: disambiguation by file, by rank and by both; check and mate marks', () => {
    const files = fromFen('4k3/8/8/8/8/8/4K3/R6R w - - 0 1'); assert.equal(san(files, fromUci(files, 'a1d1')), 'Rad1'); assert.equal(san(files, fromUci(files, 'h1f1')), 'Rhf1');
    const ranks = fromFen('R7/7k/8/8/8/8/8/R3K3 w - - 0 1'); assert.equal(san(ranks, fromUci(ranks, 'a1a4')), 'R1a4');
    const both = fromFen('8/7k/8/8/8/Q7/8/Q1Q1K3 w - - 0 1'); assert.equal(san(both, fromUci(both, 'a1b2')), 'Qa1b2'); assert.equal(san(both, fromUci(both, 'a3b2')), 'Q3b2'); assert.equal(san(both, fromUci(both, 'c1b2')), 'Qcb2');
    const mate = fromFen('6k1/5ppp/8/8/8/8/8/R3K3 w - - 0 1'); assert.equal(san(mate, fromUci(mate, 'a1a8')), 'Ra8#');
    const start = fromFen(START_FEN); assert.equal(san(start, fromUci(start, 'g1f3')), 'Nf3'); assert.equal(san(start, fromUci(start, 'e2e4')), 'e4');
});

test('mate, stalemate, insufficient material and the repetition key', () => {
    assert(isMate(fromFen('7k/6Q1/6K1/8/8/8/8/8 b - - 0 1'))); assert(isStalemate(fromFen('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1'))); assert(inCheck(fromFen('4k3/8/8/8/8/8/4R3/4K3 b - - 0 1')));
    for (const [fen, dead] of [['4k3/8/8/8/8/8/8/4K3', true], ['4k3/8/8/8/8/8/8/4KB2', true], ['4k3/8/8/8/8/8/8/4KN2', true], ['4kb2/8/8/8/8/8/8/2B1K3', true], ['4kb2/8/8/8/8/8/8/3BK3', false],
        ['4k3/8/8/8/8/8/8/4KNN1', false], ['4k3/8/8/8/8/8/4P3/4K3', false], ['4k3/8/8/8/8/8/8/4KR2', false]]) assert.equal(insufficientMaterial(fromFen(fen)), dead, fen);
    const a = fromFen('4k3/8/8/8/Pp6/8/8/4K3 b - a3 0 1'), b = fromFen('4k3/8/8/8/Pp6/8/8/4K3 b - - 0 1'), c = fromFen('4k3/8/8/8/P7/8/8/4K3 b - a3 0 1'), d = fromFen('4k3/8/8/8/P7/8/8/4K3 b - - 5 9');
    assert.notEqual(positionKey(a), positionKey(b), 'a real en-passant chance is part of the position'); assert.equal(positionKey(c), positionKey(d), 'an en-passant square nobody can use is not, nor are the clocks');
});
