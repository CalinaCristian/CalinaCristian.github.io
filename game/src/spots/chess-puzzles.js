// The problems the regular sets up at La Șahiști (pure: no DOM, no three.js; the unit test runs it in Node).
// They come from the Lichess puzzle database (CC0; chess-puzzle-set.js, built and checked by
// tools/chess/build-puzzles.mjs). A Lichess puzzle starts with the opponent's move: the regular plays it on the
// board, then the visitor finds the line. Mates (in one, two or three) accept every move that still forces the mate
// in the moves that are left, proven here by search; a tactic (fork, pin, skewer, discovered attack, sacrifice)
// accepts the move of its line, or any mate. Which problem comes next follows the visitor: harder after wins, easier
// after misses (createProgress / record / choose).
import { fromFen, legalMoves, pseudoMoves, play, make, unmake, clone, attacked, kingOf, inCheck, isMate, uci, fromUci, notate } from './chess-rules.js';
import { PUZZLE_SET } from './chess-puzzle-set.js';

/** theme codes of the set: what the regular asks for, and how many of the visitor's moves a mate takes */
export const THEMES = {
    m1: { mate: 1, name: 'mate in one' }, m2: { mate: 2, name: 'mate in two' }, m3: { mate: 3, name: 'mate in three' },
    f: { name: 'fork' }, p: { name: 'pin' }, s: { name: 'skewer' }, d: { name: 'discovered attack' }, x: { name: 'sacrifice' },
};
export const BANDS = ['easy', 'medium', 'hard'];
/** Lichess puzzle rating → band (0 easy, 1 medium, 2 hard) */
export const BAND_FROM = [0, 1200, 1700], bandOfRating = (r) => (r >= BAND_FROM[2] ? 2 : r >= BAND_FROM[1] ? 1 : 0);

/** one line per puzzle: id|FEN without its clocks|moves (the opponent's first)|rating|themes (the first is its bucket) */
export function parsePuzzles(text) {
    return text.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => { const [id, fen, moves, rating, themes] = l.split('|'); return { id, fen, moves: moves.split(' '), rating: +rating, themes: themes.split(','), band: bandOfRating(+rating) }; });
}
export const PUZZLES = parsePuzzles(PUZZLE_SET);

// ---- forced mates
function sideMates(pos, n) { // (the side to move mates within n of its own moves)
    const me = pos.white;
    for (const m of pseudoMoves(pos)) { const u = make(pos, m); const ok = !attacked(pos.b, kingOf(pos, me), !me) && defenceFails(pos, n - 1); unmake(pos, m, u); if (ok) return true; }
    return false;
}
function defenceFails(pos, n) { // (the defender is to move; the attacker has n moves after this one)
    const me = pos.white; let any = false;
    for (const m of pseudoMoves(pos)) { const u = make(pos, m); if (attacked(pos.b, kingOf(pos, me), !me)) { unmake(pos, m, u); continue; }
        any = true; const lost = n > 0 && sideMates(pos, n); unmake(pos, m, u); if (!lost) return false; }
    return any ? true : attacked(pos.b, kingOf(pos, me), !me); // (no move: mate counts, stalemate does not)
}
/** the moves of the side to move after which mate cannot be avoided within n of its moves (n = 1: the mating moves) */
export function forcedMates(pos, n) {
    const work = clone(pos); return legalMoves(pos).filter((m) => { const u = make(work, m), ok = defenceFails(work, n - 1); unmake(work, m, u); return ok; });
}

/** a puzzle as it is set up: the position before the opponent's move, that move, and the position the visitor solves */
export function setUp(puzzle) {
    const before = fromFen(puzzle.fen), lead = fromUci(before, puzzle.moves[0]); if (!lead) throw Error(`Puzzle ${puzzle.id}: illegal first move ${puzzle.moves[0]}`);
    const theme = THEMES[puzzle.themes[0]], start = play(before, lead), line = puzzle.moves.slice(1);
    return { puzzle, before, lead, leadText: notate(before, lead), start, white: start.white, mate: theme?.mate || 0, moves: (line.length + 1) >> 1, line };
}

/**
 * One attempt, as it is played at the table. move(from, to, promo?) is the visitor's move:
 *   { illegal } · { promote: ['q', 'r', 'b', 'n'] } (name the piece first) · { solved, move, text } ·
 *   { right, move, text, reply, replyText } (the regular's defence follows) ·
 *   { wrong, move, text, reply?, replyText?, stalemate? } (a mate: the defence that gets away; a tactic: nothing).
 */
export function createAttempt(puzzle, pick = () => 0) {
    const set = setUp(puzzle); let pos = set.start, done = 0, onLine = true, phase = 'play';
    const choose = (list) => list[Math.floor(pick() * list.length) % list.length];
    return {
        ...set, get phase() { return phase; }, get position() { return pos; }, get done() { return done; },
        targets: (from) => (phase === 'play' ? [...new Set(legalMoves(pos).filter((m) => m.from === from).map((m) => m.to))] : []),
        /** the pieces a pawn may become on that move ([] when it is not a promotion) */
        promos: (from, to) => (phase === 'play' ? legalMoves(pos).filter((m) => m.from === from && m.to === to && m.promo).map((m) => m.promo) : []),
        movable: () => (phase === 'play' ? [...new Set(legalMoves(pos).map((m) => m.from))] : []),
        /** the move the line expects now (a hint for tests and tools) */
        expected: () => (phase === 'play' ? (onLine ? fromUci(pos, set.line[done * 2]) : set.mate ? forcedMates(pos, set.mate - done)[0] : null) : null),
        move(from, to, promo = null) {
            if (phase !== 'play') return { illegal: true };
            const options = legalMoves(pos).filter((m) => m.from === from && m.to === to); if (!options.length) return { illegal: true };
            if (options.length > 1 && !promo) return { promote: options.map((m) => m.promo) };
            const m = options.find((o) => (o.promo || null) === (options.length > 1 ? promo : o.promo || null)); if (!m) return { illegal: true };
            const text = notate(pos, m), after = play(pos, m), book = onLine && uci(m) === set.line[done * 2];
            if (isMate(after)) { pos = after; phase = 'done'; return { solved: true, move: m, text }; }
            const left = set.mate ? set.mate - done - 1 : 0, replies = legalMoves(after);
            const good = set.mate ? left > 0 && replies.length > 0 && replies.every((r) => forcedMates(play(after, r), left).length) : book;
            if (!good) {
                phase = 'done';
                if (!replies.length) { pos = after; return { wrong: true, move: m, text, stalemate: !inCheck(after) }; }
                if (!set.mate) { pos = after; return { wrong: true, move: m, text }; }
                const escapes = replies.filter((r) => !(left > 0 && forcedMates(play(after, r), left).length)), reply = choose(escapes.length ? escapes : replies);
                pos = play(after, reply); return { wrong: true, move: m, text, reply, replyText: notate(after, reply) };
            }
            const next = book ? set.line[done * 2 + 1] : null;
            if (!set.mate && !next) { pos = after; phase = 'done'; return { solved: true, move: m, text }; } // (the last move of a tactic)
            const reply = (next && fromUci(after, next)) || choose(replies); if (!next || uci(reply) !== next) onLine = false;
            pos = play(after, reply); done++;
            return { right: true, move: m, text, reply, replyText: notate(after, reply) };
        },
    };
}

// ---- which problem comes next
/** what is kept between visits: skill 0…3 (its whole part is the band), the ids solved, how many were set up */
export const createProgress = (saved = {}) => ({ skill: Math.max(0, Math.min(2.99, +saved.skill || 0)), solved: Array.isArray(saved.solved) ? saved.solved.filter((x) => typeof x === 'string').slice(-2000) : [], count: saved.count | 0 });
export const bandOf = (progress) => Math.max(0, Math.min(2, Math.floor(progress.skill)));
/** after an attempt: three wins in a row climb a band, two misses fall one */
export function record(progress, puzzle, solved) {
    const skill = Math.max(0, Math.min(2.99, progress.skill + (solved ? 0.34 : -0.5)));
    return { skill: Math.round(skill * 100) / 100, solved: solved && !progress.solved.includes(puzzle.id) ? [...progress.solved, puzzle.id] : progress.solved, count: progress.count + 1 };
}
const ROTATION = ['m2', 'f', 'm1', 'p', 'm3', 'd', 'x', 's'];
/** the next problem: the visitor's band, themes in turn (the very first is a mate in two), one not solved before while any is left */
export function choose(progress, random = Math.random, set = PUZZLES) {
    const band = bandOf(progress), theme = ROTATION[progress.count % ROTATION.length], fresh = (p) => !progress.solved.includes(p.id);
    for (const pool of [set.filter((p) => p.band === band && p.themes[0] === theme && fresh(p)), set.filter((p) => p.band === band && fresh(p)), set.filter((p) => p.band === band && p.themes[0] === theme), set.filter((p) => p.band === band), set])
        if (pool.length) return pool[Math.floor(random() * pool.length) % pool.length];
    return null;
}
