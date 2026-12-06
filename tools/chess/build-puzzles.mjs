#!/usr/bin/env node
// Builds the problem set of the chess table (game/src/spots/chess-puzzle-set.js) from the Lichess puzzle database.
//
//   zstd -dc lichess_db_puzzle.csv.zst | node tools/chess/build-puzzles.mjs --in - --out game/src/spots/chess-puzzle-set.js
//   node tools/chess/build-puzzles.mjs --in lichess_db_puzzle.csv --per 15 --report report.json
//
// Picks `--per` puzzles for each theme (mate in one / two / three, fork, pin, skewer, discovered attack, sacrifice) in
// each of three rating bands, in the order of the file, and keeps only what the game's own rules and engine confirm:
// every move of the line is legal; a mate has exactly one first move that forces it in the stated number of moves
// (and none shorter); a tactic's first move is the engine's choice by a clear margin and the line wins material.
// See tools/chess/README.md.
import fs from 'node:fs';
import readline from 'node:readline';
import { fromFen, legalMoves, play, isMate, fromUci, toFen } from '../../game/src/spots/chess-rules.js';
import { forcedMates, bandOfRating, THEMES, BANDS } from '../../game/src/spots/chess-puzzles.js';
import { bestMove, evaluate, LEVELS, MATE } from '../../game/src/spots/chess-engine.js';

const arg = (name, fallback) => { const i = process.argv.indexOf('--' + name); return i > 0 ? process.argv[i + 1] : fallback; };
const input = arg('in'), out = arg('out', 'game/src/spots/chess-puzzle-set.js'), per = +arg('per', 15), reportPath = arg('report', null);
const minPlays = +arg('min-plays', 1500), minPopularity = +arg('min-popularity', 90), maxDeviation = +arg('max-deviation', 80), maxPieces = +arg('max-pieces', 24), maxRating = +arg('max-rating', 2300), minRating = +arg('min-rating', 600);
if (!input) { console.error('usage: build-puzzles.mjs --in <lichess_db_puzzle.csv | -> [--out file] [--per n] [--report file]'); process.exit(2); }

const CODE = { mateIn1: 'm1', mateIn2: 'm2', mateIn3: 'm3', fork: 'f', pin: 'p', skewer: 's', discoveredAttack: 'd', sacrifice: 'x' };
const TACTICS = ['fork', 'pin', 'skewer', 'discoveredAttack', 'sacrifice'];
/** the bucket a row belongs to, or null (plies: the half-moves after the opponent's first): a mate by its length, a tactic by its theme (never a mating line) */
function bucketOf(themes, plies) {
    for (const t of ['mateIn1', 'mateIn2', 'mateIn3']) if (themes.includes(t)) return plies === THEMES[CODE[t]].mate * 2 - 1 ? CODE[t] : null;
    if (themes.some((t) => /^mate/i.test(t)) || themes.includes('equality') || !(themes.includes('advantage') || themes.includes('crushing'))) return null;
    if (plies !== 3 && plies !== 5) return null; // (two or three moves to find)
    // (the rarest theme the row carries is its bucket, so the common fork does not swallow the pins and skewers)
    for (const t of ['skewer', 'discoveredAttack', 'pin', 'sacrifice', 'fork']) if (themes.includes(t)) return CODE[t];
    return null;
}
/** null when the puzzle stands, otherwise why it was dropped */
function verify(row) {
    let pos; try { pos = fromFen(row.fen); } catch (e) { return 'bad FEN'; }
    const moves = []; for (const text of row.moves) { const m = fromUci(pos, text); if (!m) return 'illegal move ' + text; moves.push(m); pos = play(pos, m); }
    const start = play(fromFen(row.fen), moves[0]), theme = THEMES[row.bucket];
    if (theme.mate) {
        if (!isMate(pos)) return 'the line does not end in mate';
        if (theme.mate > 1 && forcedMates(start, theme.mate - 1).length) return 'a shorter mate exists';
        const keys = forcedMates(start, theme.mate); if (keys.length !== 1) return keys.length + ' first moves force the mate';
        if (keys[0].from !== moves[1].from || keys[0].to !== moves[1].to) return 'the forcing move is not the line\'s';
        return null;
    }
    if (isMate(pos)) return 'a tactic that ends in mate';
    // the line wins material: what the solver holds after the opponent's best captures, against what he held before
    const before = evaluate(start), after = -bestMove(pos, { level: { ...LEVELS.proper, depth: 2, spread: 0 } }).score;
    if (after - before < 150) return 'no clear material gain (' + (after - before) + ')';
    // the first move is the engine's choice at depth 4, by a clear margin over every other move
    const t = bestMove(start, { level: { ...LEVELS.proper, depth: 4, spread: 1 }, random: () => 0, scores: true });
    if (!t.scores || t.scores[0].m.from !== moves[1].from || t.scores[0].m.to !== moves[1].to) return 'the engine prefers another move';
    if (t.scores.length > 1 && t.scores[0].sc < MATE - 200 && t.scores[0].sc - t.scores[1].sc < 120) return 'second move within ' + (t.scores[0].sc - t.scores[1].sc);
    return null;
}

const buckets = new Map(), want = Object.values(CODE).length * BANDS.length; let full = 0, rows = 0;
const dropped = {}, drop = (why) => { const k = why.replace(/[-\d]+/g, 'n'); dropped[k] = (dropped[k] || 0) + 1; };
const rl = readline.createInterface({ input: input === '-' ? process.stdin : fs.createReadStream(input) });
for await (const line of rl) {
    rows++; if (rows === 1 && line.startsWith('PuzzleId')) continue;
    const f = line.split(','); if (f.length < 8) continue;
    const [id, fen, moveText, rating, deviation, popularity, plays, themeText] = f, r = +rating;
    if (+plays < minPlays || +popularity < minPopularity || +deviation > maxDeviation || r < minRating || r > maxRating) continue;
    const themes = themeText.split(' '), moves = moveText.split(' '), bucket = bucketOf(themes, moves.length - 1); if (!bucket) continue;
    const key = bucket + ':' + bandOfRating(r), list = buckets.get(key) || []; if (!buckets.has(key)) buckets.set(key, list);
    if (list.length >= per) continue;
    if ((fen.split(' ')[0].match(/[a-z]/gi) || []).length > maxPieces) continue;
    const row = { id, fen, moves, rating: r, bucket, themes: [bucket, ...themes.map((t) => CODE[t]).filter((c) => c && c !== bucket)] };
    const why = verify(row); if (why) { drop(bucket + ': ' + why); continue; }
    list.push(row); if (list.length === per) { full++; process.stderr.write(`  ${key} full after ${rows} rows\n`); if (full === want) break; }
}
rl.close();

const all = [...buckets.entries()].sort(([a], [b]) => a.localeCompare(b)).flatMap(([, list]) => list);
const short = (fen) => toFen(fromFen(fen)).split(' ').slice(0, 4).join(' ');
const body = all.map((p) => [p.id, short(p.fen), p.moves.join(' '), p.rating, p.themes.join(',')].join('|')).join('\n');
fs.writeFileSync(out, `// The problems of the chess table at La Șahiști: ${all.length} puzzles from the Lichess puzzle database
// (https://database.lichess.org/#puzzles, CC0), picked and checked by tools/chess/build-puzzles.mjs. Do not edit by hand.
// One line per puzzle: Lichess id | FEN before the opponent's move | moves (the opponent's first) | rating | themes
// (m1 m2 m3: mate in one / two / three, f fork, p pin, s skewer, d discovered attack, x sacrifice; the first is its bucket).
export const PUZZLE_SET = \`
${body}
\`;
`);
const counts = Object.fromEntries([...buckets.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([k, l]) => [k, l.length]));
console.log(`${all.length} puzzles from ${rows} rows → ${out}`); console.log(JSON.stringify(counts));
if (reportPath) fs.writeFileSync(reportPath, JSON.stringify({ rows, puzzles: all.length, counts, dropped, options: { per, minPlays, minPopularity, maxDeviation, maxPieces, minRating, maxRating } }, null, 1));
