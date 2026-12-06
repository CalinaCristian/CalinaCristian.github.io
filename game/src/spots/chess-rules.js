// The rules of chess for the table at La Șahiști (pure: no DOM, no three.js; the unit tests run it in Node).
// A position is { b: 64 squares, white: side to move, castle: bit mask (1 K, 2 Q, 4 k, 8 q), ep: en-passant target
// square or -1, half: half-move clock, full: move number }. Square = file + 8 * rank (a1 = 0, h8 = 63); pieces are
// 'KQRBNP' for White and lower case for Black, null for an empty square. A move is { from, to, piece, capture, promo?
// ('q' | 'r' | 'b' | 'n'), castle? ('K' | 'Q': the side), ep? }. Complete: castling, en passant, every promotion,
// checkmate, stalemate, insufficient material; perft() counts the move tree (game/dev/chess-rules.test.mjs checks it
// against the published node counts). make() / unmake() change a position in place, for the engine's search.

const FILES = 'abcdefgh';
export const sq = (name) => FILES.indexOf(name[0]) + 8 * (+name[1] - 1);
export const sqName = (i) => FILES[i & 7] + ((i >> 3) + 1);
export const isWhite = (p) => p === p.toUpperCase();
export const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const RIGHT = { K: 1, Q: 2, k: 4, q: 8 };

/** a FEN (at least its piece-placement field; the rest defaults to White to move, no castling, no en passant) */
export function fromFen(fen, white = true) {
    const [rowsText, side, rights, epName, half, full] = String(fen).trim().split(/\s+/), rows = rowsText.split('/'), b = new Array(64).fill(null);
    if (rows.length !== 8) throw Error('Bad FEN: ' + fen);
    rows.forEach((row, r) => { let f = 0; for (const c of row) { if (/\d/.test(c)) f += +c; else { if (!/[KQRBNPkqrbnp]/.test(c) || f > 7) throw Error('Bad FEN: ' + fen); b[f + 8 * (7 - r)] = c; f++; } } if (f !== 8) throw Error('Bad FEN: ' + fen); });
    for (const k of ['K', 'k']) if (b.filter((p) => p === k).length !== 1) throw Error('A position needs one king each: ' + fen);
    let castle = 0; if (rights && rights !== '-') for (const c of rights) castle |= RIGHT[c] || 0;
    return { b, white: side ? side === 'w' : white, castle, ep: epName && epName !== '-' ? sq(epName) : -1, half: +half || 0, full: +full || 1 };
}
export function toFen(pos) {
    const rows = []; for (let r = 7; r >= 0; r--) { let row = '', gap = 0; for (let f = 0; f < 8; f++) { const p = pos.b[f + 8 * r]; if (p) { row += (gap || '') + p; gap = 0; } else gap++; } rows.push(row + (gap || '')); }
    const c = pos.castle | 0, rights = (c & 1 ? 'K' : '') + (c & 2 ? 'Q' : '') + (c & 4 ? 'k' : '') + (c & 8 ? 'q' : '');
    return `${rows.join('/')} ${pos.white ? 'w' : 'b'} ${rights || '-'} ${(pos.ep ?? -1) >= 0 ? sqName(pos.ep) : '-'} ${pos.half | 0} ${pos.full || 1}`;
}
export const clone = (pos) => ({ b: pos.b.slice(), white: pos.white, castle: pos.castle | 0, ep: pos.ep ?? -1, half: pos.half | 0, full: pos.full || 1 });

const KNIGHT = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]], KING = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
const ROOK = [[1, 0], [-1, 0], [0, 1], [0, -1]], BISHOP = [[1, 1], [1, -1], [-1, 1], [-1, -1]], QUEEN = [...ROOK, ...BISHOP];
// (targets of the leapers and the rays of the sliders, per square, worked out once)
const LEAP = (dirs) => Array.from({ length: 64 }, (_, i) => dirs.map(([df, dr]) => [(i & 7) + df, (i >> 3) + dr]).filter(([f, r]) => f >= 0 && f < 8 && r >= 0 && r < 8).map(([f, r]) => f + 8 * r));
const RAYS = (dirs) => Array.from({ length: 64 }, (_, i) => dirs.map(([df, dr]) => { const out = []; for (let f = (i & 7) + df, r = (i >> 3) + dr; f >= 0 && f < 8 && r >= 0 && r < 8; f += df, r += dr) out.push(f + 8 * r); return out; }));
const N_TO = LEAP(KNIGHT), K_TO = LEAP(KING), R_RAY = RAYS(ROOK), B_RAY = RAYS(BISHOP);

/** is square `i` attacked by the side `byWhite`? */
export function attacked(b, i, byWhite) {
    const N = byWhite ? 'N' : 'n', K = byWhite ? 'K' : 'k', P = byWhite ? 'P' : 'p', R = byWhite ? 'R' : 'r', B = byWhite ? 'B' : 'b', Q = byWhite ? 'Q' : 'q';
    for (const t of N_TO[i]) if (b[t] === N) return true;
    for (const t of K_TO[i]) if (b[t] === K) return true;
    const f = i & 7, r = (i >> 3) + (byWhite ? -1 : 1); // (a white pawn attacks upward: it stands one rank below)
    if (r >= 0 && r < 8) { if (f > 0 && b[f - 1 + 8 * r] === P) return true; if (f < 7 && b[f + 1 + 8 * r] === P) return true; }
    for (const ray of R_RAY[i]) for (const t of ray) { const p = b[t]; if (p) { if (p === R || p === Q) return true; break; } }
    for (const ray of B_RAY[i]) for (const t of ray) { const p = b[t]; if (p) { if (p === B || p === Q) return true; break; } }
    return false;
}
export const kingOf = (pos, white) => pos.b.indexOf(white ? 'K' : 'k');
export const inCheck = (pos, white = pos.white) => attacked(pos.b, kingOf(pos, white), !white);

/** every pseudo-legal move of the side to move (its own king may be left in check); capturesOnly: captures and promotions */
export function pseudoMoves(pos, capturesOnly = false, out = []) {
    const { b, white } = pos, ep = pos.ep ?? -1, castle = pos.castle | 0;
    const push = (from, to, piece, capture) => out.push({ from, to, piece, capture });
    for (let i = 0; i < 64; i++) {
        const p = b[i]; if (!p || (p === p.toUpperCase()) !== white) continue;
        const kind = p.toUpperCase();
        if (kind === 'P') {
            const d = white ? 8 : -8, r = i >> 3, f = i & 7, last = white ? 6 : 1, home = white ? 1 : 6, one = i + d;
            const add = (to, capture, extra) => { if (r === last) for (const promo of ['q', 'n', 'r', 'b']) out.push({ from: i, to, piece: p, capture, promo }); else out.push(extra ? { from: i, to, piece: p, capture, ...extra } : { from: i, to, piece: p, capture }); };
            if (!b[one] && (!capturesOnly || r === last)) { add(one, null); if (r === home && !b[one + d] && !capturesOnly) add(one + d, null); }
            for (const df of [-1, 1]) { if (f + df < 0 || f + df > 7) continue; const to = one + df, q = b[to];
                if (q) { if ((q === q.toUpperCase()) !== white) add(to, q); } else if (to === ep) add(to, white ? 'p' : 'P', { ep: true }); }
        } else if (kind === 'N' || kind === 'K') {
            for (const to of (kind === 'N' ? N_TO : K_TO)[i]) { const q = b[to]; if (q) { if ((q === q.toUpperCase()) !== white) push(i, to, p, q); } else if (!capturesOnly) push(i, to, p, null); }
            if (kind === 'K' && !capturesOnly && castle) { // (the squares between are empty; the king is not in check and does not pass through one)
                const home = white ? 4 : 60, K = white ? 1 : 4, Q = white ? 2 : 8, rook = white ? 'R' : 'r';
                if (i === home && (castle & (K | Q)) && !attacked(b, home, !white)) {
                    if ((castle & K) && b[home + 3] === rook && !b[home + 1] && !b[home + 2] && !attacked(b, home + 1, !white)) out.push({ from: i, to: home + 2, piece: p, capture: null, castle: 'K' });
                    if ((castle & Q) && b[home - 4] === rook && !b[home - 1] && !b[home - 2] && !b[home - 3] && !attacked(b, home - 1, !white)) out.push({ from: i, to: home - 2, piece: p, capture: null, castle: 'Q' });
                }
            }
        } else {
            const rays = kind === 'R' ? [R_RAY[i]] : kind === 'B' ? [B_RAY[i]] : [R_RAY[i], B_RAY[i]];
            for (const set of rays) for (const ray of set) for (const to of ray) { const q = b[to]; if (q) { if ((q === q.toUpperCase()) !== white) push(i, to, p, q); break; } if (!capturesOnly) push(i, to, p, null); }
        }
    }
    return out;
}

// (castling rights lost when a king or a rook leaves its square, or a rook is taken on it)
const KEEP = new Array(64).fill(15); KEEP[4] = 12; KEEP[0] = 13; KEEP[7] = 14; KEEP[60] = 3; KEEP[56] = 7; KEEP[63] = 11;

/** play a move on the position itself → what unmake() needs to take it back */
export function make(pos, m) {
    const b = pos.b, undo = { castle: pos.castle | 0, ep: pos.ep ?? -1, half: pos.half | 0 }, white = pos.white;
    b[m.from] = null;
    if (m.ep) b[m.to + (white ? -8 : 8)] = null;
    b[m.to] = m.promo ? (white ? m.promo.toUpperCase() : m.promo) : m.piece;
    if (m.castle) { const r = m.to >> 3; if (m.castle === 'K') { b[5 + 8 * r] = b[7 + 8 * r]; b[7 + 8 * r] = null; } else { b[3 + 8 * r] = b[8 * r]; b[8 * r] = null; } }
    pos.castle = undo.castle & KEEP[m.from] & KEEP[m.to];
    pos.ep = (m.piece === 'P' || m.piece === 'p') && Math.abs(m.to - m.from) === 16 ? (m.from + m.to) >> 1 : -1;
    pos.half = m.capture || m.piece === 'P' || m.piece === 'p' ? 0 : undo.half + 1;
    if (!white) pos.full = (pos.full || 1) + 1;
    pos.white = !white;
    return undo;
}
export function unmake(pos, m, undo) {
    const b = pos.b, white = !pos.white; pos.white = white; if (!white) pos.full -= 1;
    pos.castle = undo.castle; pos.ep = undo.ep; pos.half = undo.half;
    b[m.from] = m.piece; b[m.to] = m.ep ? null : m.capture;
    if (m.ep) b[m.to + (white ? -8 : 8)] = m.capture;
    if (m.castle) { const r = m.to >> 3; if (m.castle === 'K') { b[7 + 8 * r] = b[5 + 8 * r]; b[5 + 8 * r] = null; } else { b[8 * r] = b[3 + 8 * r]; b[3 + 8 * r] = null; } }
}
/** the position after a move (a new position; not checked for legality) */
export function play(pos, m) { const next = clone(pos); make(next, m); return next; }

/** every legal move of the side to move */
export function legalMoves(pos) {
    const work = clone(pos), out = [];
    for (const m of pseudoMoves(work)) { const u = make(work, m), ok = !attacked(work.b, kingOf(work, !work.white), work.white); unmake(work, m, u); if (ok) out.push(m); }
    return out;
}
export const isMate = (pos) => inCheck(pos) && !legalMoves(pos).length;
export const isStalemate = (pos) => !inCheck(pos) && !legalMoves(pos).length;
export const sameMove = (a, b) => a.from === b.from && a.to === b.to && (a.promo || null) === (b.promo || null);

/** neither side can ever mate: bare kings, a lone minor piece, or only bishops that all stand on one colour */
export function insufficientMaterial(pos) {
    const minors = []; for (let i = 0; i < 64; i++) { const p = pos.b[i]; if (!p) continue; const k = p.toUpperCase(); if (k === 'K') continue; if (k === 'N' || k === 'B') minors.push({ k, shade: ((i & 7) + (i >> 3)) & 1 }); else return false; }
    return minors.length <= 1 || minors.every((m) => m.k === 'B' && m.shade === minors[0].shade);
}
/** what makes two positions "the same" for the threefold rule: placement, side, castling rights, a real en-passant chance */
export function positionKey(pos) {
    let ep = pos.ep ?? -1;
    if (ep >= 0) { const r = (ep >> 3) + (pos.white ? -1 : 1), f = ep & 7, P = pos.white ? 'P' : 'p'; if (!((f > 0 && pos.b[f - 1 + 8 * r] === P) || (f < 7 && pos.b[f + 1 + 8 * r] === P))) ep = -1; }
    return pos.b.map((p) => p || '.').join('') + (pos.white ? 'w' : 'b') + (pos.castle | 0) + ',' + ep;
}

/** "e2e4", "e7e8q", castling as the king's move ("e1g1") */
export const uci = (m) => sqName(m.from) + sqName(m.to) + (m.promo || '');
export function fromUci(pos, text) {
    const from = sq(text.slice(0, 2)), to = sq(text.slice(2, 4)), promo = text[4]?.toLowerCase() || null;
    return legalMoves(pos).find((m) => m.from === from && m.to === to && (m.promo || null) === promo) || null;
}
/** standard algebraic notation: "Nf3", "exd5", "O-O", "e8=Q+", "Rae1", "Qh7#" */
export function san(pos, m) {
    const after = play(pos, m), mark = isMate(after) ? '#' : inCheck(after) ? '+' : '';
    if (m.castle) return (m.castle === 'K' ? 'O-O' : 'O-O-O') + mark;
    const k = m.piece.toUpperCase(); let text;
    if (k === 'P') text = (m.capture ? FILES[m.from & 7] + 'x' : '') + sqName(m.to) + (m.promo ? '=' + m.promo.toUpperCase() : '');
    else {
        const twins = legalMoves(pos).filter((o) => o.piece === m.piece && o.to === m.to && o.from !== m.from);
        const file = twins.some((o) => (o.from & 7) === (m.from & 7)), rank = twins.some((o) => (o.from >> 3) === (m.from >> 3));
        text = k + (twins.length ? (!file ? FILES[m.from & 7] : !rank ? String((m.from >> 3) + 1) : sqName(m.from)) : '') + (m.capture ? 'x' : '') + sqName(m.to);
    }
    return text + mark;
}
/** a move in long notation, as the problems are written: "Ra1-a6", "b6-b7#", "b7xa6" */
export function notate(pos, m) {
    const after = play(pos, m), k = m.piece.toUpperCase();
    return (k === 'P' ? '' : k) + sqName(m.from) + (m.capture ? 'x' : '-') + sqName(m.to) + (m.promo ? '=' + m.promo.toUpperCase() : '') + (isMate(after) ? '#' : inCheck(after) ? '+' : '');
}

/** the number of move sequences of `depth` half-moves (the standard test of a move generator) */
export function perft(pos, depth) {
    const work = clone(pos);
    const walk = (d) => { let n = 0; for (const m of pseudoMoves(work)) { const u = make(work, m); if (!attacked(work.b, kingOf(work, !work.white), work.white)) n += d === 1 ? 1 : walk(d - 1); unmake(work, m, u); } return n; };
    return depth <= 0 ? 1 : walk(depth);
}
