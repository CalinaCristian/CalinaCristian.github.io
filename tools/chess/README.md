# tools/chess — the problem set of the chess table

`build-puzzles.mjs` builds `game/src/spots/chess-puzzle-set.js`, the problems the regular sets up at La Șahiști
(Cișmigiu), from the [Lichess puzzle database](https://database.lichess.org/#puzzles) (CC0). No position is written
by hand; every puzzle kept is confirmed by the game's own rules and engine.

## Build

```sh
# the database is a zstd file of several frames (about 280 MB, 5.9 M rows); keep it outside the repository
curl -LO https://database.lichess.org/lichess_db_puzzle.csv.zst
zstd -dc lichess_db_puzzle.csv.zst | node tools/chess/build-puzzles.mjs --in - --per 15 --report /tmp/puzzles.json
node --test game/dev/chess-puzzles.test.mjs
```

Options: `--in <csv | ->` (required), `--out <file>` (default `game/src/spots/chess-puzzle-set.js`), `--per <n>`
puzzles per theme and band (default 15, so 8 themes × 3 bands × 15 = 360), `--report <file>` (what was read, kept and
why rows were refused), and the filters `--min-plays 1500`, `--min-popularity 90`, `--max-deviation 80`,
`--max-pieces 24`, `--min-rating 600`, `--max-rating 2300`. The tool reads the file in order and stops once every
bucket is full, so the same file and options give the same set.

## What is kept

- Themes: mate in one, two and three (`m1`, `m2`, `m3`), fork (`f`), pin (`p`), skewer (`s`), discovered attack (`d`)
  and sacrifice (`x`). A tactic carries Lichess's `advantage` or `crushing` theme and no mate theme; its bucket is the
  rarest of its themes, so forks do not crowd out pins and skewers.
- Bands by Lichess puzzle rating: easy below 1200, medium 1200–1699, hard from 1700 (`BAND_FROM` in
  `game/src/spots/chess-puzzles.js`).
- Checks before a row is kept: every move of its line is legal; a mate has exactly one first move that forces mate in
  the stated number of moves and no shorter mate; a tactic takes two or three moves, wins at least a pawn and a half
  when the captures are over, and its first move is the choice of the game's engine at depth 4 by a clear margin.
  `game/dev/chess-puzzles.test.mjs` repeats the legality, mate and material checks on every shipped puzzle.

## Format

One line per puzzle: `id|FEN (placement, side, castling, en passant)|moves in UCI|rating|themes`. As in the database,
the position is the one before the opponent's move and the first move of the line is that move: the regular plays it
on the board, then the visitor finds the rest. The first theme is the puzzle's bucket.
