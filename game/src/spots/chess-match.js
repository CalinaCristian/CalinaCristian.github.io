// A whole game of chess at La Șahiști, as a record (pure: no DOM, no three.js; the unit test runs it in Node): the
// moves played, whose turn it is, how it ended (checkmate, stalemate, the same position a third time, fifty moves
// without a capture or a pawn move, too little material to mate, a resignation, an agreed draw), taking a move back,
// and what is saved so a game left on the table can be picked up again.
import { fromFen, toFen, legalMoves, play, inCheck, insufficientMaterial, positionKey, uci, fromUci, san, START_FEN } from './chess-rules.js';

/** how a game ended, in words (winner: true White, false Black, null a draw) */
export const ENDINGS = { mate: 'checkmate', stalemate: 'stalemate', threefold: 'the same position three times', fifty: 'fifty moves without a capture or a pawn move', material: 'not enough material to mate', resign: 'resignation', agreed: 'a draw by agreement' };

/** the end the position itself brings, or null: seen maps positionKey → how often the position has stood */
export function outcome(pos, seen = new Map()) {
    if (!legalMoves(pos).length) return inCheck(pos) ? { kind: 'mate', winner: !pos.white } : { kind: 'stalemate', winner: null };
    if (insufficientMaterial(pos)) return { kind: 'material', winner: null };
    if ((seen.get(positionKey(pos)) || 0) >= 3) return { kind: 'threefold', winner: null };
    if ((pos.half | 0) >= 100) return { kind: 'fifty', winner: null };
    return null;
}
/** does the regular take a draw: not in the opening; later when he stands worse, or when nothing is happening in a long game (score: his, in centipawns) */
export const acceptsDraw = ({ score, fullmove }) => fullmove >= 15 && (score <= -80 || (Math.abs(score) <= 40 && fullmove >= 30));

/**
 * white: the visitor's colour · level: a LEVELS key of chess-engine.js · moves: UCI moves to replay · fen: where it starts.
 * A saved game ({ white, level, fen, moves, result }) is read back by passing it in; a move that is not legal ends the replay.
 */
export function createMatch({ white = true, level = 'easy', moves = [], result = null, fen = START_FEN } = {}) {
    const start = fromFen(fen), startFen = toFen(start); let pos = start, history = [], seen = new Map([[positionKey(start), 1]]), ended = null;
    const push = (m) => { const text = san(pos, m), next = play(pos, m), key = positionKey(next); history.push({ uci: uci(m), san: text, move: m, white: pos.white }); pos = next; seen.set(key, (seen.get(key) || 0) + 1); ended = outcome(pos, seen); return text; };
    const rebuild = (list) => { pos = start; history = []; seen = new Map([[positionKey(start), 1]]); ended = null; for (const text of list) { const m = ended ? null : fromUci(pos, text); if (!m) break; push(m); } };
    rebuild(Array.isArray(moves) ? moves.filter((t) => typeof t === 'string') : []);
    if (!ended && result && ['resign', 'agreed'].includes(result.kind)) ended = { kind: result.kind, winner: result.winner ?? null };
    const live = () => !ended;
    return {
        white: !!white, level,
        get position() { return pos; }, get result() { return ended; }, get history() { return history; }, get seen() { return seen; }, get plies() { return history.length; },
        /** is it the visitor's move */
        get mine() { return live() && pos.white === !!white; },
        get last() { return history[history.length - 1] || null; },
        movable: () => (live() ? [...new Set(legalMoves(pos).map((m) => m.from))] : []),
        targets: (from) => (live() ? [...new Set(legalMoves(pos).filter((m) => m.from === from).map((m) => m.to))] : []),
        promos: (from, to) => (live() ? legalMoves(pos).filter((m) => m.from === from && m.to === to && m.promo).map((m) => m.promo) : []),
        /** play a move of the side to move → { illegal } | { promote: [...] } | { move, san, check, capture, result } */
        play(from, to, promo = null) {
            if (!live()) return { illegal: true };
            const options = legalMoves(pos).filter((m) => m.from === from && m.to === to); if (!options.length) return { illegal: true };
            if (options.length > 1 && !promo) return { promote: options.map((m) => m.promo) };
            const m = options.length > 1 ? options.find((o) => o.promo === promo) : options[0]; if (!m) return { illegal: true };
            const text = push(m); return { move: m, san: text, check: inCheck(pos), capture: !!m.capture, result: ended };
        },
        /** take moves back until it is the visitor's turn again with one of their moves undone → how many half-moves were taken back */
        takeBack() {
            if (!history.length) return 0; let n = history.length - 1; while (n > 0 && history[n].white !== !!white) n--; // (n: the visitor's last move)
            if (history[n].white !== !!white) return 0; const undone = history.length - n; rebuild(history.slice(0, n).map((h) => h.uci)); return undone;
        },
        /** the visitor (or the regular: byVisitor false) gives up */
        resign(byVisitor = true) { if (!live()) return null; ended = { kind: 'resign', winner: byVisitor ? !white : !!white }; return ended; },
        agreeDraw() { if (!live()) return null; ended = { kind: 'agreed', winner: null }; return ended; },
        /** "1. e4 e5 2. Nf3" (from: the first half-move to show) */
        text(from = 0) { const n0 = start.full || 1, first = start.white ? 0 : 1; let out = ''; history.forEach((h, k) => { if (k < from) return; const ply = k + first; if (ply % 2 === 0) out += `${n0 + (ply >> 1)}. `; else if (k === from || k === 0) out += `${n0 + (ply >> 1)}… `; out += h.san + ' '; }); return out.trim(); },
        /** the score line of a finished game: "1-0", "0-1", "½-½" */
        get score() { return !ended ? '*' : ended.winner === null ? '½-½' : ended.winner ? '1-0' : '0-1'; },
        toJSON() { return { white: !!white, level, fen: startFen, moves: history.map((h) => h.uci), result: ended }; },
    };
}
