# How table (backgammon) dice are shaken and thrown by hand

Sources and numbers for the dice throw at the Cișmigiu table (`game/src/spots/backgammon-game.js`, timing and path in
`game/src/spots/dice-throw.js`, the hand in `game/src/spots/board-hands.js`; rules of the game in
[`bucharest-spots.md`](bucharest-spots.md) → "Table (Romanian backgammon) at La Șahiști"). Park and café players in Romania
and Turkey throw the dice from the hand, not from a cup. Videos were watched for description only; nothing from them is
copied or committed. Confidence: **High** (stated in a source), **Medium** (several sources agree, indirectly),
**Estimate** (our own reading where no source gives a number).

## Grip and shake

- **By hand, no cup.** In Turkish tavla the dice "are rolled by hand"
  ([Daily Sabah](https://www.dailysabah.com/life/2014/10/11/top-tavla-tips-for-expats-to-play-like-a-turk)); "no dice
  cups here" ([Crane, *Tavla in Turkey*, bkgm.com](https://bkgm.com/articles/Crane/TavlaInTurkey/index.html)). Romanian
  guides say only that each player throws his own dice onto the board
  ([pariurix: Cum se joacă table](https://pariurix.com/discutii/cum-se-joaca-table-4415.html)). High for Turkey, Medium
  for Romanian parks (same tradition, no Romanian source describes the hand).
- **Grip.** "The Turks hold the dice between the first two fingers and the thumb" and the dice "cling like limpets to your
  skin" (Crane). For the shake the game uses a loosely closed fist that hides the dice: the commonest hand roll
  in casual play. Medium.
- **Beats.** The tournament standard for a cup is a vigorous shake, "at least three times up and down", not a sideways
  wiggle ([Mayeron, Rulings Column, bkgm.com](https://bkgm.com/articles/Mayeron/RulingsColumn)); US rules ask for a
  vigorous shake and a toss "at a discernible height" ([US Backgammon 2008, 4.1–4.2](https://bkgm.com/tournaments/US-Backgammon-2008.html)).
  Hand rollers shake briefly ("shake them in my hand loosely a bit", [forum](https://forums.giantitp.com/archive/index.php/t-633381.html)).
  **Game: three up-and-down beats.** Medium.
- **Speed.** Tavla is played "at a lightning pace" and speed counts as skill (Daily Sabah, Crane). A cup roll takes about
  3.6 s on average including picking the dice up ([Bower, dice tube trial](https://www.bkgm.com/articles/Bower/DiceTube)).
  The hand roll is much faster. High.
- **Rate and amplitude.** No source measures a hand dice shake. Motor-control work puts large voluntary rhythmic
  movements mostly at 0–4 Hz, a manual joystick at about 6 Hz, and the wrist's resonance at 7.3–10.5 Hz, lower at larger
  amplitudes (journal abstracts found by search, not read in full). A short rattle of a closed fist is a small movement
  of the wrist and forearm near that resonance.
  **Estimate: about 7.5 Hz (three beats in 0.39 s), 1.5–2 cm up and down, a little across.**

## Sound

- The game's noise is "the rolling of dice and the clatter of checkers"; checkers are slapped down with a loud "crrrack"
  (Crane); the wooden board's acoustics are part of the game (Daily Sabah). High.
- **Estimate:** dice in a closed hand click dully against each other and the palm, about twice per beat as the hand
  reverses. They click brightly on the wood where they land and bounce, and knock lower against the wall. **Game: two muffled
  knocks per beat, then one knock per bounce, a lower one at the wall.**

## Throw and landing

- **Where.** "The dice are usually thrown on the right-hand side of the board" and both must stay in that half
  (pariurix, Romanian). In tournament rules both must come to rest flat to the right of the bar (US Backgammon 2008, 4.2).
  High. **Game: each player's dice land in the half on his right.**
- **How.** Low and quick: "the dice launch themselves from your grip, bounce upon the board" (Crane). Tumbling dice lose
  energy at each bounce, and a few bounces settle them
  ([Kapitaniak et al., *The three-dimensional dynamics of the die throw*, Chaos 22, 2012](https://www.pubmed.gov/23278090/)).
  Medium. **Game: released 4–8 cm over the board, it falls, bounces once, and either hits the side wall and comes back
  or skips on and rolls to a stop. The whole flight takes 0.34 s.**
- **Dice size.** Standard backgammon dice are about 16 mm, precision dice 12.7–16 mm
  ([Backgammon Galaxy](https://shop.backgammongalaxy.com/products/precision-dice-sizes-12-7mm-14-3mm-1-2-9-16-for-backgammon-or-dice-games-made-by-backgammon-galaxy),
  [Philos 16 mm](https://www.buffalo.nl/en/philos-backgammon-dice-set-black-white-16-mm)). The game's dice are 26 mm, enlarged so the faces can be read
  from the seat. High for the real size.

## Etiquette and invalid rolls

- A die that jumps off the board, lands in the other half or stops tilted on a corner ("înclinat pe colțuri") is a
  dice problem, and the throw is repeated (pariurix). Tournament rules agree: cocked dice are rerolled (US Backgammon
  2008, 4.2). High. In Turkish café play a roll is legal unless a die "falls upon the road", even on the checkers or in
  the other table (Crane); a die only counts "if it lands upright" (Daily Sabah). High.
- Whether a die on a checker counts is disputed between rule sets
  ([GNU Backgammon manual](https://ftp.fi.muni.cz/pub/gnu/old-gnu/Manuals/gnubg/html_node/gnubg_4.html) vs
  [gammonlife](https://gammonlife.com/?p=27)). **Game: the dice always land flat in the thrower's right half, clear of
  each other, so no roll is ever invalid.**
- Slamming is regional and is about checkers: in Turkey checkers are smacked "straight into its final slot" (Daily Sabah)
  and dropped on the bar "with a loud wallop" (Crane). No source describes slamming or flicking the dice themselves. The
  game slams checkers (the hard clack on a hit), not dice.

## The roll in the game

| Part | Time | Source |
|---|---|---|
| Hand over the dice, fist closes on them | 0.14 s | estimate |
| Three beats with the dice hidden in the fist, knocking | 0.39 s | Mayeron (three), estimate (rate) |
| Low throw, fall, bounce, wall or skip, rest | 0.34 s (+0.03 s for the second die) | estimate |
| **Whole roll** | **≤ 0.90 s** | `game/dev/dice-throw.test.mjs` |

Doru throws the same way, with his own hand, into the half on his right.
