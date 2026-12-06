// Chess rules for the "Mat în două" problems at La Șahiști (pure: no DOM, no three.js; the unit test runs it in Node).
// A position is { b: 64 squares, white: bool }: square = file + 8 * rank (a1 = 0, h8 = 63), 'KQRBNP' white, lower case
// black, null empty. Legal moves are complete for problem positions: every piece's moves, pins and checks, promotion;
// castling and en passant are not generated (a composed problem grants neither unless it says so, and none here does).
// solveMateInTwo() is the checker: it proves a key by trying every legal black reply.

const FILES = 'abcdefgh';
export const sq = (name) => FILES.indexOf(name[0]) + 8 * (+name[1] - 1);
export const sqName = (i) => FILES[i & 7] + ((i >> 3) + 1);
const isWhite = (p) => p === p.toUpperCase();

/** the piece-placement field of a FEN ("kbK5/pp6/1P6/8/8/8/8/R7") and the side to move */
export function position(fen, white = true) {
    const b = new Array(64).fill(null), rows = fen.split(' ')[0].split('/');
    if (rows.length !== 8) throw Error('Bad FEN: ' + fen);
    rows.forEach((row, r) => { let f = 0; for (const c of row) { if (/\d/.test(c)) f += +c; else { if (!/[KQRBNPkqrbnp]/.test(c) || f > 7) throw Error('Bad FEN: ' + fen); b[f + 8 * (7 - r)] = c; f++; } } if (f !== 8) throw Error('Bad FEN: ' + fen); });
    for (const k of ['K', 'k']) if (b.filter((p) => p === k).length !== 1) throw Error('A position needs one king each: ' + fen);
    return { b, white };
}

const KNIGHT = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]], KING = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
const ROOK = [[1, 0], [-1, 0], [0, 1], [0, -1]], BISHOP = [[1, 1], [1, -1], [-1, 1], [-1, -1]];

/** is square `i` attacked by the side `byWhite`? */
export function attacked(b, i, byWhite) {
    const f = i & 7, r = i >> 3, at = (df, dr) => { const x = f + df, y = r + dr; return x < 0 || x > 7 || y < 0 || y > 7 ? undefined : b[x + 8 * y]; };
    const mine = (p, kinds) => p && isWhite(p) === byWhite && kinds.includes(p.toUpperCase());
    for (const [df, dr] of KNIGHT) if (mine(at(df, dr), 'N')) return true;
    for (const [df, dr] of KING) if (mine(at(df, dr), 'K')) return true;
    for (const df of [-1, 1]) if (mine(at(df, byWhite ? -1 : 1), 'P')) return true; // (a white pawn attacks upward: it stands one rank below)
    for (const [dirs, kinds] of [[ROOK, 'RQ'], [BISHOP, 'BQ']]) for (const [df, dr] of dirs) for (let k = 1; k < 8; k++) { const p = at(df * k, dr * k); if (p === undefined) break; if (p) { if (mine(p, kinds)) return true; break; } }
    return false;
}
export const inCheck = (pos, white = pos.white) => attacked(pos.b, pos.b.indexOf(white ? 'K' : 'k'), !white);

/** the position after a move { from, to, promo? } (not checked for legality) */
export function play(pos, m) {
    const b = pos.b.slice(), p = b[m.from]; b[m.from] = null;
    b[m.to] = m.promo ? (isWhite(p) ? m.promo.toUpperCase() : m.promo.toLowerCase()) : p;
    return { b, white: !pos.white };
}

/** every legal move of the side to move: { from, to, piece, capture, promo? } */
export function legalMoves(pos) {
    const { b, white } = pos, out = [];
    const add = (from, to) => {
        const p = b[from], last = p.toUpperCase() === 'P' && (to >> 3) === (white ? 7 : 0);
        for (const promo of last ? ['q', 'r', 'b', 'n'] : [null]) { const m = { from, to, piece: p, capture: b[to] || null, ...(promo ? { promo } : {}) }; if (!inCheck(play(pos, m), white)) out.push(m); }
    };
    for (let i = 0; i < 64; i++) {
        const p = b[i]; if (!p || isWhite(p) !== white) continue;
        const f = i & 7, r = i >> 3, kind = p.toUpperCase(), on = (x, y) => x >= 0 && x < 8 && y >= 0 && y < 8;
        const step = (dirs, far) => { for (const [df, dr] of dirs) for (let k = 1; k < (far ? 8 : 2); k++) { const x = f + df * k, y = r + dr * k; if (!on(x, y)) break; const q = b[x + 8 * y]; if (q) { if (isWhite(q) !== white) add(i, x + 8 * y); break; } add(i, x + 8 * y); } };
        if (kind === 'N') step(KNIGHT, false); else if (kind === 'K') step(KING, false); else if (kind === 'R') step(ROOK, true); else if (kind === 'B') step(BISHOP, true); else if (kind === 'Q') step([...ROOK, ...BISHOP], true);
        else { const d = white ? 1 : -1, home = white ? 1 : 6;
            if (on(f, r + d) && !b[i + 8 * d]) { add(i, i + 8 * d); if (r === home && !b[i + 16 * d]) add(i, i + 16 * d); }
            for (const df of [-1, 1]) if (on(f + df, r + d)) { const q = b[i + 8 * d + df]; if (q && isWhite(q) !== white) add(i, i + 8 * d + df); } }
    }
    return out;
}
export const isMate = (pos) => inCheck(pos) && !legalMoves(pos).length;
export const isStalemate = (pos) => !inCheck(pos) && !legalMoves(pos).length;
const same = (a, b) => a.from === b.from && a.to === b.to && (a.promo || null) === (b.promo || null);

/** a move in long figurine-free notation: "Ra1-a6", "b6-b7#", "b7xa6" */
export function notate(pos, m) {
    const after = play(pos, m), k = m.piece.toUpperCase();
    return (k === 'P' ? '' : k) + sqName(m.from) + (m.capture ? 'x' : '-') + sqName(m.to) + (m.promo ? '=' + m.promo.toUpperCase() : '') + (isMate(after) ? '#' : inCheck(after) ? '+' : '');
}

/** the white moves after which black is mated at once */
export const matesInOne = (pos) => legalMoves(pos).filter((m) => isMate(play(pos, m)));

/**
 * White to move and mate in two: every key (a first move after which each legal black reply allows a mate, and black
 * has at least one reply: no stalemate, no mate in one) with its variations { reply, mates[] }.
 */
export function solveMateInTwo(pos) {
    if (!pos.white) throw Error('White moves first');
    const keys = [];
    for (const key of legalMoves(pos)) {
        const p1 = play(pos, key), replies = legalMoves(p1); if (!replies.length) continue;
        const lines = []; let ok = true;
        for (const reply of replies) { const mates = matesInOne(play(p1, reply)); if (!mates.length) { ok = false; break; } lines.push({ reply, mates }); }
        if (ok) keys.push({ key, lines });
    }
    return keys;
}

/**
 * The three problems set up on the table. Each was checked by solveMateInTwo (chess-problem.test.mjs): exactly one key,
 * no mate in one, and a mate after every black defence. Sources: game/research/bucharest-spots.md, "Mat în două".
 */
export const PROBLEMS = [
    { id: 'rook-sacrifice', fen: 'kbK5/pp6/1P6/8/8/8/8/R7', key: ['a1', 'a6'] },
    { id: 'quiet-queen', fen: '7K/4n3/4B1kp/3p4/1P6/4Q3/8/8', key: ['e3', 'f4'] },
    { id: 'quiet-rook', fen: '8/1Knp4/8/k7/p2N4/7R/4R3/8', key: ['e2', 'b2'] },
];

/**
 * One attempt at a problem, as it is played at the table. first(from, to) is the visitor's first move:
 *   { illegal } · { wrong, reply?, stalemate?, mate? } (the regular's answer that refutes it) · { key, reply } (black's defence).
 * second(from, to) is the mating move: { illegal } · { solved } · { wrong }.
 */
export function createAttempt(problem, pick = () => 0) {
    const start = position(problem.fen); let pos = start, phase = 'first';
    const find = (from, to, promo) => legalMoves(pos).find((m) => m.from === from && m.to === to && (!m.promo || m.promo === (promo || 'q')));
    return {
        get phase() { return phase; }, get position() { return pos; }, start,
        targets: (from) => (phase === 'done' ? [] : legalMoves(pos).filter((m) => m.from === from).map((m) => m.to)),
        movable: () => (phase === 'done' ? [] : [...new Set(legalMoves(pos).map((m) => m.from))]),
        first(from, to, promo) {
            if (phase !== 'first') return { illegal: true };
            const m = find(from, to, promo); if (!m) return { illegal: true };
            const p1 = play(pos, m), replies = legalMoves(p1), text = notate(pos, m);
            if (!replies.length) { phase = 'done'; pos = p1; return { wrong: true, move: m, text, mate: inCheck(p1), stalemate: !inCheck(p1) }; } // (never a mate here: the problems have no mate in one)
            const refute = replies.filter((r) => !matesInOne(play(p1, r)).length);
            if (refute.length) { const reply = refute[Math.floor(pick() * refute.length) % refute.length]; phase = 'done'; pos = play(p1, reply); return { wrong: true, move: m, text, reply, replyText: notate(p1, reply) }; }
            const reply = replies[Math.floor(pick() * replies.length) % replies.length]; phase = 'second'; pos = play(p1, reply);
            return { key: true, move: m, text, reply, replyText: notate(p1, reply) };
        },
        second(from, to, promo) {
            if (phase !== 'second') return { illegal: true };
            const m = find(from, to, promo); if (!m) return { illegal: true };
            const text = notate(pos, m), after = play(pos, m); phase = 'done'; pos = after;
            return isMate(after) ? { solved: true, move: m, text } : { wrong: true, move: m, text };
        },
    };
}
export { same as sameMove };
