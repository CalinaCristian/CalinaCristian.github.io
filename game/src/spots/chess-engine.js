// The regular's chess at La Șahiști: a small alpha-beta engine written for this game (pure: the unit tests run it in
// Node). Iterative deepening over a negamax search with a capture quiescence, a check extension, move ordering by
// captures (most valuable victim, least valuable attacker), killers and history, and an evaluation of material and
// piece placement that blends a middlegame and an endgame king. The search is a generator: think.step(ms) runs it
// for a slice of a frame and comes back, so a move is thought out over many frames without holding one up, on a
// phone as on a desktop. Three strengths (LEVELS): he goes easy, plays properly, or plays for the bet.
//
//   createThinker(pos, { level, seen?, random? }) → { step(ms) → done, move, score, depth, nodes, done }
//   bestMove(pos, { level | depth, … })           → the same search run to its end at once (tests, tools)
import { pseudoMoves, legalMoves, make, unmake, attacked, clone, positionKey } from './chess-rules.js';

export const MATE = 100000;
const INF = 1e9, VALUE = { P: 100, N: 320, B: 330, R: 500, Q: 900, K: 0 };
/**
 * depth: the deepest iteration · ms: thinking time (the sum of the slices) · spread: he picks at random among the
 * moves within this many centipawns of the best · slip: how often he plays a weaker move than that on purpose
 */
export const LEVELS = {
    easy: { depth: 2, ms: 120, spread: 70, slip: 0.3, slipBy: 220 },
    proper: { depth: 4, ms: 420, spread: 22, slip: 0, slipBy: 0 },
    bet: { depth: 7, ms: 900, spread: 0, slip: 0, slipBy: 0 },
};

// ---- piece placement, from White's side (square = file + 8 * rank); Black reads the mirror image
const table = (f) => Array.from({ length: 64 }, (_, i) => Math.round(f(i & 7, i >> 3)));
const centre = (file, rank) => 3.5 - Math.max(Math.abs(file - 3.5), Math.abs(rank - 3.5)); // (0 on the rim … 3 in the middle)
const PST = {
    P: table((f, r) => (r === 0 || r === 7 ? 0 : (r - 1) * (r - 1) * 2.2 + (f >= 2 && f <= 5 && r >= 2 && r <= 4 ? 9 + (f === 3 || f === 4 ? 9 : 0) : 0) - ((f === 3 || f === 4) && r === 1 ? 18 : 0) + ((f <= 2 || f >= 5) && r === 1 ? 6 : 0))),
    N: table((f, r) => centre(f, r) * 14 - 26 + (r === 0 ? -8 : 0)),
    B: table((f, r) => centre(f, r) * 7 - 10 + (r === 0 ? -8 : 0) + (f === r || f === 7 - r ? 5 : 0)),
    R: table((f, r) => (r === 6 ? 16 : 0) + (f === 3 || f === 4 ? 6 : f === 2 || f === 5 ? 3 : 0)),
    Q: table((f, r) => centre(f, r) * 4 - 6 + (r === 0 ? -4 : 0)),
    K: table((f, r) => -r * 22 + (r === 0 ? (f === 6 || f === 1 ? 26 : f === 2 || f === 7 || f === 0 ? 14 : f === 3 || f === 4 || f === 5 ? -12 : 0) : 0)),
    KE: table((f, r) => centre(f, r) * 12 - 18),
};
const PHASE = { N: 1, B: 1, R: 2, Q: 4 };

/** centipawns for the side to move */
export function evaluate(pos) {
    const b = pos.b; let mid = 0, end = 0, phase = 0, wb = 0, bb = 0;
    for (let i = 0; i < 64; i++) {
        const p = b[i]; if (!p) continue;
        const white = p <= 'Z', k = white ? p : p.toUpperCase(), at = white ? i : i ^ 56, sign = white ? 1 : -1;
        if (k === 'K') { mid += sign * PST.K[at]; end += sign * PST.KE[at]; continue; }
        const v = VALUE[k] + PST[k][at]; mid += sign * v; end += sign * (k === 'P' ? v + (at >> 3) * 6 : v);
        phase += PHASE[k] || 0; if (k === 'B') { if (white) wb++; else bb++; }
    }
    const bishops = (wb > 1 ? 30 : 0) - (bb > 1 ? 30 : 0), t = Math.min(1, phase / 24), s = (mid + bishops) * t + (end + bishops) * (1 - t);
    return Math.round(pos.white ? s : -s) + 8; // (a little for the move)
}

const king = (b, white) => b.indexOf(white ? 'K' : 'k');
function order(moves, st, ply, first = null) {
    const k = st.killers[ply] || [];
    for (const m of moves) {
        m.o = first && m.from === first.from && m.to === first.to && (m.promo || null) === (first.promo || null) ? 1e6
            : m.capture ? 20000 + VALUE[m.capture.toUpperCase()] * 10 - VALUE[m.piece.toUpperCase()] + (m.promo === 'q' ? 9000 : 0)
            : m.promo === 'q' ? 19000 : (k[0] && k[0].from === m.from && k[0].to === m.to) ? 15000 : (k[1] && k[1].from === m.from && k[1].to === m.to) ? 14000 : st.history[m.from * 64 + m.to] || 0;
    }
    return moves.sort((a, c) => c.o - a.o);
}
function quiesce(pos, alpha, beta, ply, st) {
    st.nodes++;
    const stand = evaluate(pos); if (stand >= beta) return stand; if (stand > alpha) alpha = stand; if (ply > st.maxPly + 8) return stand;
    const me = pos.white; let best = stand;
    for (const m of order(pseudoMoves(pos, true), st, ply)) {
        const u = make(pos, m); if (attacked(pos.b, king(pos.b, me), !me)) { unmake(pos, m, u); continue; }
        const sc = -quiesce(pos, -beta, -alpha, ply + 1, st); unmake(pos, m, u);
        if (sc > best) { best = sc; if (sc > alpha) { alpha = sc; if (alpha >= beta) break; } }
    }
    return best;
}
const cut = (st, m, depth, ply) => { if (m.capture) return; const k = st.killers[ply] || (st.killers[ply] = []); if (!(k[0] && k[0].from === m.from && k[0].to === m.to)) { k[1] = k[0]; k[0] = m; } st.history[m.from * 64 + m.to] = Math.min(13000, (st.history[m.from * 64 + m.to] || 0) + depth * depth); };
/** negamax below the sliced part of the tree: runs to its end */
function search(pos, depth, alpha, beta, ply, st) {
    const me = pos.white, check = attacked(pos.b, king(pos.b, me), !me);
    if (check && ply < st.maxPly) depth++;
    if (depth <= 0) return quiesce(pos, alpha, beta, ply, st);
    st.nodes++; if (pos.half >= 100) return 0;
    let legal = 0, best = -INF;
    for (const m of order(pseudoMoves(pos), st, ply)) {
        const u = make(pos, m); if (attacked(pos.b, king(pos.b, me), !me)) { unmake(pos, m, u); continue; }
        legal++; const sc = -search(pos, depth - 1, -beta, -alpha, ply + 1, st); unmake(pos, m, u);
        if (sc > best) { best = sc; if (sc > alpha) { alpha = sc; if (alpha >= beta) { cut(st, m, depth, ply); break; } } }
    }
    return legal ? best : check ? -MATE + ply : 0;
}
/** the same search near the root, as a generator: it hands the frame back between subtrees when its slice is used up */
function* searchSliced(pos, depth, alpha, beta, ply, st) {
    const me = pos.white, check = attacked(pos.b, king(pos.b, me), !me);
    if (depth + (check && ply < st.maxPly ? 1 : 0) <= 2) return search(pos, depth, alpha, beta, ply, st);
    if (check && ply < st.maxPly) depth++;
    st.nodes++; if (pos.half >= 100) return 0;
    let legal = 0, best = -INF;
    for (const m of order(pseudoMoves(pos), st, ply)) {
        const u = make(pos, m); if (attacked(pos.b, king(pos.b, me), !me)) { unmake(pos, m, u); continue; }
        legal++; if (st.now() >= st.until) yield;
        const sc = -(yield* searchSliced(pos, depth - 1, -beta, -alpha, ply + 1, st)); unmake(pos, m, u);
        if (sc > best) { best = sc; if (sc > alpha) { alpha = sc; if (alpha >= beta) { cut(st, m, depth, ply); break; } } }
    }
    return legal ? best : check ? -MATE + ply : 0;
}
function* deepen(pos, st, cfg) {
    let moves = legalMoves(pos); if (!moves.length) return;
    st.result = { move: moves[0], score: 0, depth: 0, scores: moves.map((m) => ({ m, sc: 0 })) };
    const exact = cfg.spread > 0 || cfg.slip > 0; // (a level that chooses among near-equal moves needs each move's true score)
    for (let depth = 1; depth <= cfg.depth; depth++) {
        st.maxPly = depth * 2 + 2; let alpha = -INF; const scores = [];
        for (const m of order(moves, st, 0, st.result.depth ? st.result.move : null)) {
            const u = make(pos, m); let sc;
            if ((st.seen.get(positionKey(pos)) || 0) >= 1) sc = 0; // (a position that has stood before: he counts it as the draw it can become)
            else sc = -(yield* searchSliced(pos, depth - 1, -INF, exact ? INF : -alpha, 1, st));
            unmake(pos, m, u); scores.push({ m, sc }); if (sc > alpha) alpha = sc;
        }
        scores.sort((a, c) => c.sc - a.sc); moves = scores.map((x) => x.m);
        st.result = { move: scores[0].m, score: scores[0].sc, depth, scores };
        if (Math.abs(scores[0].sc) > MATE - 200 || moves.length === 1) return; // (a forced mate, or nothing to choose)
    }
}
/** which of the searched moves he plays at this level */
function choose(result, cfg, random) {
    const { scores } = result, top = scores[0].sc; if (!(cfg.spread > 0 || cfg.slip > 0) || scores.length < 2 || top > MATE - 200) return scores[0].m;
    const near = (by) => scores.filter((x) => x.sc >= top - by && x.sc > -MATE + 200);
    let pool = near(cfg.spread); if (cfg.slip > 0 && random() < cfg.slip) { const weak = near(cfg.slipBy).filter((x) => !pool.includes(x)); if (weak.length) pool = weak; }
    return (pool[Math.floor(random() * pool.length)] || scores[0]).m;
}

/**
 * Think about a move for the side to move. level: a LEVELS key or its own { depth, ms, spread, slip, slipBy };
 * seen: Map of positionKey → how often the position has stood in the game; random: 0…1.
 */
export function createThinker(pos, { level = 'proper', seen = new Map(), random = Math.random, now = () => (globalThis.performance?.now?.() ?? Date.now()) } = {}) {
    const cfg = typeof level === 'string' ? LEVELS[level] : level, work = clone(pos);
    const st = { nodes: 0, killers: [], history: [], maxPly: 4, seen, now, until: Infinity, result: null }, gen = deepen(work, st, cfg);
    let spent = 0, done = false, move = null;
    const finish = () => { done = true; move = st.result ? choose(st.result, cfg, random) : null; };
    return {
        /** search for up to `ms` milliseconds → true when the move is decided */
        step(ms = 5) {
            if (done) return true; const t0 = now(); st.until = t0 + ms;
            let r; do { r = gen.next(); } while (!r.done && now() < st.until);
            spent += now() - t0; if (r.done || (spent >= cfg.ms && st.result?.depth >= 1)) finish();
            return done;
        },
        get done() { return done; }, get move() { return move; }, get score() { return st.result?.score ?? 0; }, get depth() { return st.result?.depth ?? 0; }, get nodes() { return st.nodes; }, get spent() { return spent; },
        /** every first move with its score, best first (true scores at a level that chooses among them, bounds otherwise) */
        get scores() { return st.result?.scores || []; },
    };
}
/** the search run to its end at once (no time limit unless level.ms is given) → { move, score, depth, nodes, scores } */
export function bestMove(pos, { level = 'proper', depth = null, seen, random = () => 0 } = {}) {
    const base = typeof level === 'string' ? LEVELS[level] : level, cfg = { ...base, ...(depth ? { depth } : {}), ms: Infinity };
    const t = createThinker(pos, { level: cfg, seen, random }); while (!t.step(1e9)) { /* runs on */ }
    return { move: t.move, score: t.score, depth: t.depth, nodes: t.nodes, scores: t.scores };
}
