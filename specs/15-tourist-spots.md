# 15 — Tourist spots (walk-only bonus scenes)

Bonus content: the must-see tourist places of each city, built as small high-fidelity areas explored on foot (no
driving). Owner role: **spots**. Inputs: research dossiers (spec 20), `OnFootController` (spec 14), `PhotoMode`
(spec 16), landmarks.js. Framework, API and how to add a spot: `game/src/spots/README.md`. Open work:
`handoffs/fidelity/BACKLOG.md`.

## Requirements

R15.1 The spots of each city are chosen by evidence (tourism rankings, Wikipedia / Wikivoyage "see" lists, visitor numbers) in research.
The visits:
- **Seattle**: Pike Place Market (Gum Wall, original Starbucks, fish throwing, the neon sign), Space Needle +
  Seattle Center (with the Chihuly Glasshouse), Fremont Troll.
- **Bucharest**: Palace of the Parliament, Old Town (Lipscani, Hanul lui Manuc, Strada Stavropoleos and Caru' cu Bere,
  Cărturești Carusel), Arcul de Triumf, Cișmigiu Gardens.

R15.2 Each spot: a walk-only scene (~150–400 m across) at 1:1, built at high fidelity from research (dimensions,
materials, colours, signage, props, vegetation), with the real neighbouring façades as backdrop, ambient crowd and sound,
and time of day + weather + season from spec 18. Source context keeps its source ids, all rings / holes and literal
heights; anything estimated is named as an estimate.

R15.3 Interactions: 3–6 info plaques per spot (short facts, sources), a postcard photo challenge (spec 16), and
spot-specific activities.

R15.4 Access: the menu lists the ordered `MENU_ORDER` set in `game/src/spot-availability.js`; a spot joins it only with
at least one current (not retired) interactive activity. The menu holds seven: Old Town, Cișmigiu, Arcul de Triumf,
the Palace of the Parliament, Pike Place, Space Needle (combined with Chihuly), Fremont Troll. Every other spot stays loadable by id (dev page,
`?spots=all`). Retired activities (`RETIRED_ACTIVITIES`) keep earned history but do not count toward current
completion; achievement ids stay stable for saves, and a save that names a visit, postcard, tour or achievement that no
longer exists loads normally: unknown ids are ignored and totals count what exists. Menu touch targets are at least 44 px. The historical `READY` review set is not a menu gate.

R15.5 Each spot loads in < 3 s, has ≤ 1 M unique scene triangles and runs at 60 fps at Auto. Submitted triangles
(including shadow passes) are recorded separately from unique geometry; a warm cache or software-GL timing does not
prove the cold hardware target.

The seven visit files store the local building geometry computed after terrain settlement and landmark replacement.
Run `node --test game/dev/spot-native-cache.test.mjs` to check that first entry reuses each plan. On a miss, check the
site’s replacement IDs, elevations and profiles. Rebuild the affected plans with `game/dev/harness/tourist-source-bake.cjs`
against a local server for the same checkout. Check that only `buildingGeometry` changed and rerun the first-entry
tests. The Seattle surround has its own source and render files and is independent of these per-visit plans.

For the [houses near the Arc](../game/research/arc-homes.md) and [Village Museum](../game/research/arc-village.md),
preserve the source footprints and the separation between observed finishes. Keep unverified elevations and
heights identified as estimates. Recheck custom geometry when the shape, level count or roof tags change.
For [Cișmigiu floor counts](../game/research/cismigiu-floors.md), exclude basements and count an occupied
mansard once in the silhouette. End the main wall rows at the cornice. Keep derived heights labelled as estimates.
The [Glasshouse and enclosed observation floors](../game/research/seattle-glasshouse-floor.md) stay dry
in snow while the open observation ring stays exposed.

R15.6 **Living crowds with chat bubbles**: tourists, locals, vendors, guides, buskers and staff react with chat bubbles
when the player walks up, bumps into them, takes their photo or idles nearby, plus ambient chatter. The bubble of the
guide or of an activity's partner (Doru at the table board) stays readable when he is out of the picture: it waits at
the edge of the screen on his side. Lines come from
cultural research per city and spot (Romanian with an English line below in Bucharest; English plus tourist languages in
Seattle), fit the local time, weather and season, and avoid stereotypes and slurs. Bubbles use the driving reaction
system (spec 13). Walkers give way to the player by stepping to the side the player is not on; within a metre they
shuffle round, never stop dead, so nobody piles up in front of a standing player or a rider on a rented bike.
Walkers walk round walls and props (0.4 m clear), keep personal space from everyone else and never walk in place: one
that has not moved 0.4 m in 1.5 s, or cannot reach its next point, goes on to the next point or back the other way, at
walking pace. A crowd route ends where it would lead through a wall. Nobody
is placed inside somebody else (people a scene places in a circle keep 0.55 m apart; walkers start spread along the
streets in proportion to their length, not on a street's first point), and a bike stand keeps off the crowd's routes.

R15.7 **Copyrighted public art and buildings**: artworks (Fremont Troll, Chihuly glass, Rachel the pig, sculptures) are
modelled in 3D from researched descriptions and dimensions, never with photo textures, and the artist is credited on a
plaque. The same holds for buildings in Romania (no freedom of panorama): photos are reference only. Deep water and
dangerous structures stay unwalkable. Pike Place is car-free. A scene holds its real neighbours as context of its one
visit: the Chihuly Glasshouse and MoPOP at Seattle Center (MoPOP with no activity, challenge, plaque or spawn), the
People's Salvation Cathedral on its piazza behind the Palace of the Parliament (no activity, challenge, plaque or
spawn), Strada Stavropoleos with the church and Caru' cu Bere in Old Town. Their extents, plaques and crowd lines are
area records of the scene data (`data.spots`), not visits.

R15.8 **Short optional tours**: up to three activities available at that hour, each next stop the shortest walk from
the last, within 800 m of validated walking path in all (the activities of one visit stand up to 290 m apart on foot). A
listed activity of the visit within 230 m of the arrival is always a candidate; anything else must also lie in or near
the visit's outline, on the arrival's level and nearer to this arrival than to another visit's. A bike stand on the way
is a stop of its own and never takes the place of one of the three activities; a tour does not end on it. Free
exploration stays available. A narration timer never
completes an activity; a photo stop needs the real postcard capture. Skip (J or the button) and End are always available
and a skipped tour grants no tour achievement. Tour advancement pauses during maps, photos, drone flight, modal
activities and boat rides. A rented bike is a vehicle: a "Rent a bike" stop is done once the player is on a bike, and the
guide leads the rider on to the next stop (the 30 m park ride stays the bike's own goal); skipping a later stop never
takes the rider off the bike. While the player rides during a tour the guide rides too: it walks to the stand's end bike
(or to where it left its bike), gets on, and leads at about the rider's speed (up to 11.5 m/s), ahead and in sight; it
slows for corners and people, stops with a foot on the ground when the rider falls 18 m behind, and never moves by a
jump or through a wall, a prop or a person (a walker's clearance at the bike's middle, both wheels clear). At an
activity stop, when the player gets off or hands the bike back, and when the tour ends, the guide brakes, gets off and
leaves the bike standing there with a collider; on foot it keeps the walking pace. The riding leg is routed with a
bike's width of clearance where such a way exists, so the rider can follow it. A bike is transport: it is not one of a visit's counted activities. The Palace of the
Parliament's stand is the I'Velo docking station OSM maps on Bd. Libertății (n11064727155); the stands of Old Town,
Cișmigiu and Pike Place are estimates near the arrival (`spots/spot-bikes.js`, `scenes/cismigiu.js`).
Inaccessible destinations are rejected, never substituted. Switching entrance in a shared scene refreshes the title,
objectives and photo metadata and cancels the previous tour without teleporting the guide.

R15.9 **Activities**: an activity completes only through its real play and its visible animations; cancelling, leaving
or an idle timer awards nothing and keeps the tour stop unfinished. Opening an activity does not end the tour; its
completion advances the current stop once. A stop is done the moment its activity gives its award, however the
player then leaves it (the activity's own way out, Leave, Esc, or staying): while the activity still holds the player
the guide says the stop is done and waits, and it leads on as soon as the player is back on foot. A waiting guide
steps aside, at a walk, for a player pressed against it. Hosts cancel activities before pause, photo, drone and map takeovers. While an
activity is open at phone widths or short landscape heights, the title card compacts to one line (the current step,
Skip / End beside it), the activity panel sits below it as a compact strip (title, status / progress, its buttons; the
how-to text folds under a **?** toggle) at most half the width of a landscape phone, so it covers neither thumb's
controls nor the centre of the view, scrolls within the remaining viewport, notifications never cover Skip / End, and
map / drone / pause / movement launchers are hidden (a ride keeps them); everything is restored on close. On a touch
screen the rented bike is ridden with both thumbs: the right holds the analog **PEDAL** (and **BRAKE**) pedal, the
left steers with the floating stick, and no keyboard help line is shown. A browser that hides its touch screen from
the touch checks switches to the touch controls on its first touch. The drone in a visit is the district's drone: the same HUD and touch controls (the stick ring, or the floating stick wherever the left thumb lands, a look drag on the right half, speed modes, Go here, Home, Land), and while it flies the visit map stays where the district minimap does (top left, following the drone). On a phone the drone keeps ☰ and Map where they are on foot (top right), and no drone HUD part covers another in landscape or portrait, Safari's smaller viewports included. On a phone a held thumb never selects text or opens a callout, and Use and the tour buttons answer a tap while the other thumb holds the stick. Keyboard alone can
complete every activity; on a touch device no button or help line names a key. **E answers the activity, not small
talk**: with an activity on offer now, E (or the tap prompt) in front of anyone standing within 1.6 m of its reach
starts the activity from up to 3.2 m beyond that reach; "Talk to …" is offered for people further from it, and for
its people once it is done, closed or running.

R15.10 **Spot map and guiding path**: named or custom waypoints by pointer, touch or keyboard list. A visit marks one
destination at a time: the place the player picked (blue), else the current stop of the guided tour (gold; the guide
still leads). The marked place always comes with the way to it:
- a walking route from the player, planned with the player's own walkability (walls, props, standing people and
  cars, water, steps, the visit's edge; the wider body of a rented bike while riding). It never crosses a wall or a
  closed passage. Without a route the card, the chip and the minimap say so ("No walking route …", "Too far to walk
  from here") and no line is drawn;
- on the ground, a ribbon of chevrons flowing toward the place: it follows the terrain, kerbs and steps, is unlit (day,
  night, rain), is hidden by walls, fades out at the player's feet and ends at a beacon (a ring and a column of light)
  on the place;
- on screen, a chip with the metres left: above the beacon while it is in view, at the edge of the screen on its side
  (with an arrow) otherwise; on the minimap and the map, the rest of the route as a line and the metres left;
- it follows the player: planning runs in slices (no frame is held), the route is only planned again when the player
  strays more than 4 m, changes level, mounts or leaves the bike, or the way ahead closes. It disappears on arrival
  (a picked place clears itself), and Clear (card, map) or a shared-scene teleport removes a picked place at once.
The line and the beacon are two draw calls. Visit boundaries constrain the walker, the guide and route planning. A
visit's map and list mark nothing further from its arrival than the longest route (600 m), and nothing that belongs to
another visit of the same scene and cannot be walked to (the cathedral's candle is not offered in the Palace visit).

R15.11 **Visit content**:
- **Cișmigiu — table at La Șahiști.** A real game of table (Romanian backgammon) on the board itself against Doru, a
  fictional park regular; the player sits on the east seat. The camera leans in to show the whole board as large as the
  screen allows, clear of a slim activity bar with large dice faces (desktop, phone portrait, short landscape); it drops
  above the dice while they roll and looks up at Doru when he speaks. The player throws (button, E / Space or a tap on
  the dice), then taps or drags a ringed checker to a marked landing spot (a spot reached with both dice plays them in
  turn); Take back undoes within the turn; the dice are handed over explicitly once nothing more can be played and pass
  by themselves when no move is possible. Doru moves his checkers one at a time. Rules follow Romanian practice
  (`game/research/bucharest-spots.md`, "Table (Romanian backgammon) at La Șahiști"): no cube, the opening winner throws
  both dice again, both dice compulsory and the higher when only one can be played, linie 1 / marț 2 / marț tehnic 3, score kept to three lines across games. Doru and
  an onlooker talk in Romanian with an English line below (dice called the Romanian way, luck rated against all 36
  throws, reactions to hits, gates, a closed board, bare checkers, the race, a marț, slow play, the result); the player
  can talk back and ask for advice, shown on the board. Standing up mid-turn returns the turn to its roll and keeps the
  game for the next visit. Only a won game completes the activity; the tour step completes when the player then gets
  up.
- **Cișmigiu — the lake.** One lake activity per season (the game's season; the other is listed as later). Warm
  seasons: the boatman at the mapped Debarcader (a fictional person) sends the player by rowing boat to Podul Mare and
  back; the boat is steered freely (keys or touch stick) on the lake clear of the bridges, the panel shows the next
  goal with distance and direction, the boatman shouts when the boat rams the bank or another boat, and only the
  return to the landing completes it. Winter: Patinoarul Cișmigiu on its mapped outline (OSM w1508293151) and an attendant
  (fictional) who has only size 42; three laps the way the others skate complete it. Rink, skaters, hut, gangway and
  attendant exist only in winter (the lake railing is closed where the gangway leaves the shore); boats and boatman
  only outside it. No prices, hours, shop names or music are shown (none is sourced).
  - *The rink.* Ice that reads as ice at every hour: pale and glossy, scored with blade arcs, snow-dusted along the
    boards, no flicker against the water under it. Boards with a kick strip and a snow bank on the outline, one gate,
    reached from the lakeside alley past the skate-rental hut and down a gangway; every piece a walker can touch
    collides. After dark the rink is lit: floodlight masts round the boards, strings of warm bulbs between them, the
    lit hut; the ice under the masts is far lighter than the lake beside it, with glints of the lights on it, and the
    boards stay readable.
  - *Skating.* Momentum: push strokes build speed (the camera sways and dips with each stroke and rolls into a turn),
    lean turns, a snow-plough stop; blade and scrape sounds; the visitor's and the others' blades leave marks that
    fade, a hard stop or turn throws ice spray. Hitting the boards at speed or a skater is a fall that restarts the
    lap. `skating.js` publishes the visitor's stroke phase, stride, lean, speed, slip and plough (`body`) for a
    first-person body.
  - *The skater's own body.* On the ice the skater sees their own body (the walker's body of
    `game/src/first-person-walk.js` on blades): knees bent, boots with steel blades ahead of the knees, each push
    taking one foot out to the side and back with its toe turned out before it comes in and glides, both feet gliding
    while the skater coasts, toes turned in for the snow-plough, the arms out a little for balance; the look reaches
    down to the boots (pitch −1.3 rad) and the body is hidden during a fall.
  - *The other skaters* (`rink-skaters.js`, the crowd's `skate` pose) skate, never walk: knees bent, trunk forward,
    the pushing leg out to the side and back, a glide between strokes, arms swinging or behind the back, a lean into
    the bend, a snow-plough to slow down, boots with blades; speed comes only from strokes. A cast with variety:
    beginners along the boards with a hand on the rail, a couple hand in hand, children, regulars, one fast lapper,
    people resting at the boards, an occasional stumble. All circle anticlockwise. Nobody is ever inside anybody
    (the couple is one unit) or inside the visitor, moving or standing: they look ahead, slow down behind and pass
    on the side that has room; no position jumps. `game/dev/rink-skaters.test.mjs` and
    `game/dev/harness/rink-skaters-check.cjs` (ten minutes at noon and at 21:00, in the visit) hold this.
- **Cișmigiu — a whole game at La Șahiști.** At the table of the bet the card offers "Play a game": a full game of
  chess against the regular. The player chooses a colour (the board is turned to it) and one of three strengths: he
  goes easy (shallow search, picks among several good moves, sometimes a weaker one, and lets moves be taken back),
  plays properly, or plays as if for the bet (the deepest search, always his best move). He plays with the game's own
  engine (`chess-engine.js`, written for this game: iterative deepening alpha-beta with a capture quiescence and a
  piece-square evaluation), which thinks a few milliseconds per frame up to a time budget per move, so the picture
  does not wait for him on a phone or a desktop. All rules apply (`chess-rules.js`, `chess-match.js`): castling, en
  passant, promotion with a choice of piece, check, checkmate, stalemate, a draw when the same position stands a
  third time, after fifty moves without a capture or a pawn move, and when neither side has material to mate. The
  player may resign (asked twice), offer a draw (he accepts after the opening when he stands worse, or in a long level
  game) and, on the easy strength, take back their last move, also after the game has ended. The card lists the moves
  in algebraic notation. A game left unfinished is kept in the browser and offered again ("Resume the game") at the
  next sitting. The regular's short lines at captures, checks, castling, promotion and the end are written for the
  game. A game that is won or drawn completes the activity `chess-game`. Unit tests: move generation against known
  perft counts, the engine finding mates in one to three, every ending, taking back and saving
  (`game/dev/chess-rules.test.mjs`, `chess-engine.test.mjs`, `chess-match.test.mjs`).
- **Cișmigiu — hands at the board (chess and table).** The player's right hand (`spots/board-hands.js`) pinches and
  carries each piece or checker the player moves, sets captured pieces beside the board, and rolls the dice: the fist
  closes on them, shakes them hidden for three up-and-down beats and throws them low into the thrower's right half,
  where they land on the faces the engine rolled (`spots/dice-throw.js`, `game/dev/dice-throw.test.mjs`; sources and
  estimates in `game/research/backgammon-dice-throw.md`). A move still completes in the same time as without hands
  (chess 0.45 s; a roll at most 0.9 s); acting mid-animation never waits. The opponent reaches with one right arm
  from his own shoulder (his crowd arm folds away, pose `reach`; he leans or half-rises for far squares;
  `game/dev/crowd-arm.test.mjs`) and sits still with his hands resting while the player moves (pose `play`).
- **Cișmigiu — mat în două at La Șahiști.** A regular (fictional) at a mapped chess table bets the player cannot solve
  his problem before his clock runs out. The problems are a set of a few hundred puzzles from the Lichess puzzle
  database (`chess-puzzle-set.js`, built by `tools/chess/build-puzzles.mjs`; none is written by hand): mates in one,
  two and three, and tactics that win material (fork, pin, skewer, discovered attack, sacrifice), in three bands of
  difficulty by Lichess rating. He sets the position up, plays the last move of the game it comes from, then the
  player finds the line for the side to move, which sits on the player's side of the board: a minute for a line of one
  or two moves, two minutes for three. Moves are entered by tapping / clicking a piece then a marked square, or with
  arrows / WASD and E; only legal moves are offered, with castling, en passant and a choice of piece when a pawn
  promotes. A mate accepts every move that still forces mate in the moves that are left; a tactic accepts the move of
  its line, or any mate. A wrong try at a mate is answered on the board with a defence that gets away, a wrong try at
  a tactic is named as such, the pieces go back and the clock keeps running; a timeout offers the same problem again
  or another one. Solving one problem completes the activity, and the very first problem a player meets is an easy
  mate in two. He sets up a new problem for whoever stays: themes take turns, three wins in a row move up a band, two
  misses move down one, and a problem already solved does not come back while unsolved ones are left in the band.
  The band and the solved problems are kept in the browser (`dmcv.chess.v1`). Every shipped puzzle is replayed by
  `game/dev/chess-puzzles.test.mjs` with the game's rules (`chess-rules.js`, checked against known perft counts in
  `chess-rules.test.mjs`): the line is legal, a mate has exactly one first move that forces it and none shorter, a
  tactic wins at least a pawn and a half. The card names the Lichess puzzle and its rating. No stake is named.
  The position must read at a glance on a desktop and on a phone (portrait and landscape), by day, at dusk, at night
  and in rain or snow (`chess-board.js`): a wooden board with mid-tone light and dark squares and a frame lettered
  a–h / 1–8 for the seated player; Staunton pieces with their own silhouettes (king's cross, queen's coronet, rook's
  battlements, bishop's mitre and cut, knight's head in profile, pawn), ivory and near-black, each with an outline
  (dark round White, pale round Black) and a contact shadow; the seated view looks down steeply through a long lens
  and frames the whole board in the part of the screen the card leaves free. Markers differ in shape as well as
  colour and are unlit, so they read the same at noon and at night: corner brackets (cursor), a frame and a lifted
  piece with an amber outline (selected), dots (legal squares), corner wedges (captures), a hatched tint (last move,
  both squares) and a red star under a king in check. The card shows the same position as a figurine diagram with
  the same markers (`chess-diagram.js`); a click or tap on it plays like one on the board. A tap on a piece's body
  means that piece, not the square its head covers. On a phone the card drops its help text, shows the diagram
  beside the status, reads the regular's lines in the card instead of a bubble over the board, and the corner map
  and camera button are put away while seated. A lantern by the table lights the board at night.
- **Cișmigiu — bike.** The
  bike station by the arrival alley is an estimate (none is mapped); a bike stays where the rider got off and E beside it
  gets back on. On the bike the rider sees their own forearms and hands on the grips; the bar, stem, fork and front
  wheel turn about the head tube with the steering and the hands stay on the grips, the bar sways slightly with each
  pedal stroke and the index and middle fingers reach out to the levers while braking (`makeRiderHands`, one draw call).
  The rider also has their own body (`makeRider` in `game/src/first-person-figure.js`, one more draw call, the driver's
  clothes): a torso over the saddle that the arms join at the shoulders, thighs, knees, shins and shoes on the pedals.
  The feet follow the bike's own crank angle (the pedal mesh's rotation), so the legs turn at the bike's cadence, the
  ankles work with the stroke and the legs are still while coasting; when the bike stands the left foot goes down to
  the ground on its toes and returns to its pedal as the bike moves off. The body is a child of the bike and leans with
  it, and the head leans with the bike too. The look reaches straight down (pitch −1.5 rad); looking down the rider
  leans over the bars and toward the side they look to, which brings the foot on that side's pedal into view beside
  the thigh (from straight above a foot on its pedal is under the thigh). In the rowing boat
  and the kayak the rower sits on the boat's floor (the eye 0.8 m above it) with the walker's body (`sit()` of
  `first-person-walk.js`): legs out toward the bow, both hands closed on the oar handles (the paddle shaft), which follow
  the stroke; each hand takes the grip on its own side.
- **Old Town.** Three offered activities (`scenes/old-town-activities.js`, `scenes/old-town-nightlife.js`; rules in
  `caru-order.js`, `carusel-errand.js`, `dance-circle.js`; sources in `game/research/bucharest-spots.md` "Things to do by
  day and night"), at least two available at any hour:
  - `caru-mici` (Caru' cu Bere terrace, any hour): the visitor sits at a free OSM terrace table; a waiter walks over and
    asks three questions, each answered with one of three replies (the local way, phrase-book Romanian, the wrong
    register; keys 1–3 or a tap). Three wrong-register replies send the order back to the first question. The plate is
    then eaten in five presses (the four mici, a piece of bread, the halbă), with a toast the next table answers (its guests turn their heads to the visitor and
    raise their mugs); only the last mic and the empty halbă complete it, and standing up
    earlier cancels. The waiter's last line depends on the replies. No price, menu or opening-hour claim is shown.
  - `carusel-book` (Cărturești Carusel, any hour): the bookseller by the door names one of three real Romanian classics
    and a gallery and side; the three covers stand on that shelf. The visitor walks the modelled stairs, takes a cover
    (shown in the hand) and carries it down. A wrong book is taken back and the errand goes on; handing over the named
    one completes it. A reminder of the title and the shelf stays on screen. Asking alone completes nothing.
  - `freddo-dance` (Freddo, 22:00–05:00): a rhythm game in first person (`scenes/freddo-dance.js`, `dance-hud.js`,
    `first-person-limbs.js`). Moves scroll down four lanes to a hit line: left step, spin (held), clap, right step (A / S /
    W / D or ← ↓ ↑ →, Space also spins; four pads on a phone, two per thumb; a standard gamepad's d-pad or face buttons).
    - Time is the club music's audio clock (`club-music.js` `heardBeat`: the context time less its output latency),
      carried between frames by the wall clock; a press is judged at its event time stamp. Frame time never moves a
      note, and the screen alone is enough to play with the sound off. `[` / `]` (or the Timing buttons, and one button on
      the grade card) shift the judgement by 10 ms steps, stored in `localStorage` `dmcv.dance.offsetMs`.
    - The chart (`dance-circle.js`) is authored, without randomness, on the eighth-note grid of the 126 BPM track: 40
      bars in five 8-bar sections (warm-up on the beat, groove with off-beats, doubles and held spins, a breakdown in
      which the regular calls a bar and the visitor answers it in the next, finale) and a last stomp; it starts on a
      bar of the track after a count-in. Never more than two pads at once, never two pads of one thumb together.
    - A press is Perfect within 55 ms of its beat, Good within 110 ms, Early / Late within 170 ms; a move that goes by is
      a Miss. A combo multiplies the score ×2 / ×3 / ×4 from 10 / 25 / 50; a spin let go more than half a beat early
      breaks it.
    - The crowd-energy meter (0–100, starts at 40) rises with hits and falls with misses and stray presses. Its four
      marks change the room: from 25 the nearest guests turn to the visitor; from 45 a wider ring turns, some wave and
      the regular mirrors the visitor's moves; from 65 the nearest guests walk into a circle around the visitor and
      throw their hands up on claps; from 85 the whole floor has its hands up and jumps on the beat. The club lights
      pulse harder at each level. Below the first mark everyone turns back to their own group.
    - There is no fail state: at 8 the regular pulls the visitor back in (energy 22, four bars thinned to one move on
      beats 1 and 3, never notes already on screen, never an answer of the breakdown). The track always plays to its
      end, followed by a grade card (hits by rating, longest combo, score, grade S–D, average early / late, Dance
      again). Ending with the energy at 25 or more completes the activity when the visitor leaves the card; leaving
      earlier, pausing or a hidden tab cancels and restores the walker and its camera.
    - The visitor's own arms, hands, legs and shoes are drawn and move with every press; the camera bobs with the beat
      and turns once, eased and level, on a held spin (not under `prefers-reduced-motion`); looking down shows the feet.
      The activity strip is one line and covers neither the highway nor the meter. Entering the doorway alone completes
      nothing.
  The waiter, the bookseller and the regular are fictional and marked so in the scene. The hidden-bar secrets, the
  Freddo shot that leads to one of them and the Mojo karaoke door stay playable and are not offered or counted.
  Nothing is added to buildings or streets; props stand on the table or are held in the player's own hands (the
  hand style of `game/src/first-person-hands.js`: `makeHeldHands`: the fist round a glass, a bottle, a microphone or a mug's handle; the fork between thumb and index
  fingertip; the slice of bread and the book between the thumb and the flat of the fingers; no finger passes through
  the item; the forearm running back out of view). Terrace furniture needs
  OSM `outdoor_seating=yes`; a name alone gives a sign only. The visit boundary is enforced after walker movement and
  crowd push-out; the source streets beyond stay as scenery.
- **Arcul de Triumf — the crossing.** The visit starts on the park side, where the mapped footway to the island (OSM
  w1186890185) begins. `arcul-crossing`: walk it to the island over the Prezan entry and the circular carriageway. Each
  carriageway is a stage with its own pedestrian phase, one at a time, so the walker waits again on the refuge; the
  cars of a stage stop at its mapped signal for that phase and pass on its red. A vehicle queued past the stop line
  with room to brake before the crossing waits there until the pedestrian phase ends. Fictional locals wait and cross both
  ways on the same phases, keep to the right and never push the walker; whoever waits at a kerb steps off when its
  green comes.
  - **What the walker is told.** A pedestrian head stands at both kerbs of every stage, facing the walker on the other
    side: the standing man above (red), the walking man below (green, flashing before it ends), with a glare that
    reads by day. The head of the stage in turn is ringed. The card mirrors it: the same two lamps in the same places,
    a word ("Wait", "Walk", "Back", "Keep going") and the real seconds to the change ("green in 12 s", "9 s left"), and
    "Crossing i of n". Nothing depends on telling red from green. While the green left is too short to walk the
    stage at 1.4 m/s the card says "Not enough time: wait for the next green"; flashing green says it is too late to
    start. Two tones mark the green, two low ones a step off on red.
  - **Where to go.** A standing mark lies at the kerb of the stage in turn, with a stop bar at the edge of the
    carriageway while it is not time to walk; the next refuge carries a ring and the island the guiding path's beacon.
    The guiding path runs to the standing mark while the walker must wait and over every remaining stage to the island
    once it is time to walk (`session.activityGoal`; the line is green then).
  - **A step off on red** (red or flashing green) gets a horn, a driver's shout, "You stepped off on red: back to the
    kerb" on the card and a walk back to the kerb at walking pace with the view unturned; outside the activity it gets
    the horn only. Standing through a green is no mistake.
  - **On a guided tour** the guide crosses with the visitor (`session.escortTourStop`): walks to the kerb, waits there
    on red and says so, steps off when the visitor does on a green with time to get over, waits on the refuge, never
    stands on a carriageway on red, never gets a stage ahead of a visitor who has not stepped off, and leads on from
    the island. Every tour leg and every guiding path in the visit takes the signalled footway (`extras.routeClosed`
    shuts the two carriageways beside it to routes; `extras.tourGate` holds the guide at a kerb), whether the crossing
    was played, skipped or done before the tour. The visit has no bike stand; the gate holds a riding guide too.
  - Reaching the island's kerb after crossing every stage on green completes it. Phases turn over 1.25 times faster
    after dark. Signal timing, the heads and the marks are estimates (dossier).
  - On a phone the card is compact (the signal, one line, the two buttons) so the thumbstick stays free in portrait
    and landscape; tour lines and buttons name no keys there.
  - Check: `node game/dev/harness/arc-crossing-check.cjs` (alone, on the tour and with the tour's stop skipped, keys
    and touch, day and night, one step off on red and one missed green per played run).
- **Arcul de Triumf — sus pe Arc.** `arc-terrace-view`: an attendant (fictional) in the passage sends the player up
  the stair, a dark climb that advances only while forward is held (no interior is modelled). The attendant comes up
  too and speaks from beside the player.
  - **The terrace.** The player looks around freely from one point on the roof (no walking there); an orientation
    table (a prop of the game) stands a step from that point towards the middle of the roof and shows every place
    the round can ask for on its bearing. Raising the binoculars (the panel's button) zooms; there are 75 s to find three places the attendant
    names, each found by holding it in the glass. The places are named objects of OSM (the visit's own data and its
    far context), aimed at by their coordinates; running out of time offers another round. Finding all three
    completes it. Offered at every hour and season; no opening hours, price or museum interior are shown.
  - **The way to a place is always shown**, by shape and words, never by colour alone: the attendant names it with
    its compass point and the way from where the glass looks ("to the north, far round to your left"); a compass
    tape along the top of the glass (under it on a screen held upright, where the panel covers the top) carries a
    mark at the place's bearing, or an arrow with the degrees left when the bearing is off the tape; an arrow from the middle of the glass points at the place and closes in on it as
    the aim does; the panel says the same in words with "warmer" / "colder" and "close" / "very close"; the name of
    whatever is in the middle of the glass is written under it. A player who gets no closer for 8 s gets a bigger,
    pulsing arrow and a line from the attendant, after 14 s a dotted ring round the place once it is in the glass;
    both stay until that place is found. The glass turns fast far from the place and slowly near it (keys, stick
    and drag).
  - Check: `node game/dev/harness/arc-binoculars-check.cjs` (one round by keys and by the thumbstick, the second
    place looked for the wrong way and then not at all, so that both steps of the hint come).
- **Far context.** A visit with a high viewpoint has `game/data/spots/<scene>-far.json.gz`
  (`spots/tools/fetch-far-context.mjs`): the OSM buildings (outline, tagged height or levels), main roads, railways,
  water and green areas between the visit's own extract and 3 km from its origin. `far-context.js` draws them as one
  low-detail layer that is always in the scene (no pop-in): building prisms in one mesh per 1.2 km cell, flat
  ground layers, a canopy of low crowns in the mapped parks and woods, points of light at night. A landmark model
  the game has (Casa Presei Libere) stands on its mapped place instead of its prism. The haze (`env.edgeM`) fades
  the layer out before its edge. The frame budget (1.5 M triangles, 400 draw calls) holds on the terrace and on the
  ground with the layer in.
- Parliament, Old Town and Cișmigiu use a buildings-only skyline within 1.5 km. Exclude the near
  extract and reuse the OSM identities for heights and colours. Preload only the chosen scene's
  skyline alongside its near data. The [wall evidence guide](../game/research/wall-evidence.md)
  distinguishes near buildings, distant silhouettes and purpose-built landmarks.
- The four carved inscriptions are read where they are carved and are not listed as activities.
- **Palace of the Parliament.** Two activities at any hour and season, a third in season:
  - `ghici-cat`: join the tour group on the square. The guide asks five of the palace's figures; two tourists guess
    first and the player says whether the real figure is lower than both, between them or higher. Three right wins.
    Every figure has a source in `game/research/activities.md`; a figure without one is not asked.
  - `palace-sprint`: the same race (`spots/runners-race.js`) as an open straight along the strip of Piața
    Constituției that the parked rows leave clear on the palace axis, towards the palace; the people along its last
    metres turn and cheer. It stops short of Bd. Libertății, builds no arch and paints nothing on the square, and is
    called the finishing straight, not a measured distance. The course is a game overlay that reads from eye height
    by day and at night, on a desktop and on a phone: a lit lane with chevrons along the whole straight, a start line
    with the two runners on it either side of the lane and in view of the visitor walking up, a gate that pulses at
    the next checkpoint, a tape between two posts over a chequered band at the finish, and an arrow with the
    distance in the status line whenever the next checkpoint is not ahead. The two runners and the nearby prompt
    identify the start. The overlay appears only when the visitor starts the countdown and disappears as soon as
    the race ends or is cancelled. Strolling, losing or cancelling never awards it.
  - `vin-fiert`: the Christmas market is a documented exception to OSM (`game/research/bucharest-spots.md`). Its
    huts, tree and people are drawn, solid and offered only from 27 November to 27 December; the stall serves 12-22
    (listed under "Opens later" outside those hours). Huts are generic: no vendor names, signs or prices. The mug is
    served scalding: blow on it or wait, then sip; two burnt sips or a cold mug end the activity without an award.
    Its achievement counts only once earned.
- **Pike Place.** Fish (`fish`, `fish-crew`): while Pike Place Fish is open (7:00–17:00) and the visitor is within
  40 m, the crew throw to one another on a fixed, irregular rhythm (pick up, call, echo, wind-up, catch, wrap, now and
  then a fumble); one fish in the air, calls as bubbles only within 14 m. The round, from the catcher's place behind
  the ice with both hands and the wrapping paper in view: the crew play one catch first (5 s, once per visit), then
  five fixed throws (lob, fast flat, fake wind-up, long from the far man, a double), each called and wound up, on a
  dotted path to a ring that closes on the catch point. One input: slide the hands under the ring (mouse or A / D;
  on touch the tap places them) and clamp (click, Space or tap) as it closes: ±0.09 s is a clean catch, 0.24 s early
  to 0.16 s late a slippery one, anything else or the wrong lane a miss with its reason shown. A caught fish is
  thrown back to the monger with his arms up. Three caught throws of five complete `fish-crew`; all six fish make a
  perfect round; a lost round offers five more. The one-line control hint names only the inputs of the device in
  use, and the panel stays clear of the catch rings. `starbucks-coffee`: join the end of the line the scene draws at 1912
  Pike Place, shuffle forward with it three times while the people ahead talk, give a name at the door and get the
  cup back with another name on it; at the door the view turns to the shop front and the barista who takes the name
  and calls the cup (a fictional person, like the line) (no opening hours are tagged or sourced, so the line is offered at any hour;
  leaving gives up the place, and the line re-forms out of sight); `gum-wall`: a chalk guide for a heart or a capital
  letter appears where the player aims on the wall, and eight pieces on its rings complete the mark (pieces that miss
  still stick and do not count). Rachel the pig is an incidental: rub the snout, then drop the coin; it is not listed
  as an activity and awards nothing.
- **Fremont Troll.** Two activities at any hour and season (`scenes/troll-activities.js`; rules in
  `troll-play.js`, his moving parts in `scenes/troll-rig.js`). That the Troll moves is the game's fantasy, approved
  by the owner and kept playful; what is real and what is invented is in `game/research/seattle-spots.md`.
  - His parts are rigid concrete: an eyelid, the finger joints of both hands, the left shoulder, and the right
    forearm with its hand, the Beetle and the Beetle's cabin as one block. Each moves on a slow, critically damped
    ease with a small amplitude, with grit and dust and a low rumble; joints overlap, so no gap or torn surface shows
    in any pose. Every beat of both activities reads with the sound off.
  - Sound (`spots/sound.js`, modelled one-shots through the game's master gain, so its mute and volume apply;
    nothing plays before the first gesture): the Beetle's horn is one thin, buzzy electric tone near 370 Hz with its harmonics that
    wavers, stutters and dies in under half a second, and it sounds in the press itself. Each tap of his finger on
    the bonnet is a dull knock with a short ring of the sheet metal (about 0.11 s, never twice the same), placed left
    or right of the view where the finger lands, so a round can be answered by ear alone. His voice is slow stone
    grinding with a soft attack, never a tone; his eyelid is a short scrape that ends shut; the car's metal creaks as
    a slow stick-slip under his fingers, and lands with a thud and its springs when he sets it down. The hubcap
    strains on its bolt under a pull and whirrs when it spins; a slip is grit under the palm; the photo is a shutter.
    Every one-shot starts and ends at silence (no click), none clips, and none lives only below 150 Hz; levels sit
    at or under the game's own car horn.
  - Nobody is moved in a jump while in view: getting on, sliding off, getting in and out and sitting down are rides of
    the camera, and Leave or Esc mid-way brings the visitor back down the same way. The map, a teleport, a hidden tab
    or the exit end a ride at once at its exit point.
  - `up-the-troll`: a first-person scramble along the route visitors take (knuckles, wrist, forearm, elbow, upper
    arm, shoulder, neck, hair, crown): twelve holds, each a worn nub for a hand with a scuffed foothold on the other
    side. The next hold is ringed in its hand's colour and the visitor's own hands reach and grip. The body is on
    the troll: the eye is about half a metre off the concrete, facing it, and moves up with every hold; the holds are
    evenly spaced along the route (about 0.8 m), the gripped one a little ahead of the face, and a move is a lunge of
    the body, not a longer arm. Each arm is whole, from the shoulder beside the camera through a bent elbow to the
    wrist, and no hand is ever further from its shoulder than an arm (0.72 m); a hand with no hold in reach presses
    flat on the concrete. The lit ring stays in the picture. One input: the
    hand on the lit hold's side (A / ← or D / →; two pads on touch). The wrong hand, or a grip left for 6 s, slides
    back one hold with a shake and grit; there is no fail state. At the top the visitor hangs in front of the brow
    with both hands on the hubcap, half a metre from it, and pulls (hold, or mash). First pull: a grumble ("Hrrrmm." in a bubble), the lid
    closes over the hubcap, the shoulder lifts and the visitor slides down the arm into the open hand, from where
    the next climb starts two holds up. Second: the lid shuts and he puffs dust from his nostrils. Third: he rolls
    the eye, lets go, and the hubcap spins like a wheel (flicks add speed, it runs on and slows, it glints); two
    turns complete the activity. From then on "Climb down" (E, B or the button) is offered on the panel, the pad
    and in a line on screen and rides back to the start; Space still spins, and 9 s after the last spin the ride
    down starts by itself.
  - `troll-beetle`: the visitor gets into what is left of the driver's seat, both hands on the broken wheel (the
    cabin is a guess at a wreck), and presses the horn: a feeble, dying honk. He wakes: dust falls from the deck, his
    fingers tighten on the roof, the arm lifts the car a few centimetres with the visitor in it. Call and answer,
    three rounds of 3, 4 and 5 beats: he drums on the bonnet with one finger (each beat is a flash at the dent, a
    puff of grit, a nudge of the view and a dot in the row of beats), the visitor honks it back. Only the gaps
    count, each within 0.2 s or 36 % of the gap, from the visitor's own first honk; an answer with the wrong number
    of honks or the wrong gaps is drummed again 1.3 times slower (at most 1.7 times). After three right answers he
    sets the car down and holds out his open hand; the visitor gets out, walks round to it (a ring marks the palm;
    from his fingertips the camera climbs in) and sits: his fingers close a little, a flash, the classic photo, the
    award. The glovebox opens from the seat, before the horn and after the last round, onto a tin, a cassette and a
    1990 postcard; its line says they are the game's invention and that the time capsule is a legend. It counts for
    nothing.
  - Always: the hubcap turns to the visitor within 25 m (inside the socket's reach) and glints at night; his
    fingers close a little for someone who stands still at his open hand (on the plaza within 2.8 m of the palm)
    for 3 s and open again on a step; the palm itself, 0.9 m up, is reached only on a ride of the two activities,
    where the fingers close round the visitor. A collider stands at the raised fingers unless the visitor is at
    them. On 31 October (the visit's date) he wears a party hat, the visitors wear
    pointed hats and pumpkins stand on the plaza from 24 October to 2 November: a dated event, documented as an
    exception in the dossier.
  - Controls: the panel's help names the keys on a keyboard and only the on-screen controls on touch; the two hand
    pads, Horn, Pull, Spin and Glovebox are at least 44 px and stay on screen at 390 × 844 and 844 × 390. Check:
    `game/dev/harness/fremont-troll-check.cjs` (it also measures every arm and the lit ring, checks that every
    sound is asked for on its beat's own update, and plays the guided tour through both activities by every way
    out); rules: `game/dev/troll-play.test.mjs`.
- **Seattle Center.** One builder, `spots/space-needle.js`, serves the visit, every backdrop and the driving-world
  proportions (OSM parts of way 12903132, Street View, licensed reference photos). Both public levels are walkable and
  fitted out — 500 ft The Loupe (glass floor turning at its real rate, The Loupe Lounge) and 520 ft (Atmos Cafe, Atmos
  Wine Bar, open-air deck) — joined by a stair; the elevator runs from the base pavilion to 520 ft and back from either
  level. Night: baked floodlighting, rooms lit by their fittings, halo and beacon from dusk. Photo exercises need
  manual looking, a steady frame and an explicit shutter. Three offered activities
  (`scenes/seattle-center-activities.js`; sources and estimates in `game/research/activities.md`):
  - `up-the-needle`: three beats, each kept once done and each with its own action — ride the elevator; hold to lean
    all the way back on a free Skyriser bench of the open deck for three seconds (letting go sits back up); stand
    still for eight seconds looking down on The Loupe's glass floor while it turns under the player at its real rate
    (a step or looking up starts the count again). The third beat, in any order, completes the activity.
  - `fountain`: the International Fountain plays a fixed loop of calm water, a rising ring (the tell) and a burst
    (`spots/fountain-show.js`) from 10:00 to 21:00 and rests otherwise. The dare is to touch the dome three times, one
    touch per run, leaving past the ring of small jets each time. A burst while inside the ring soaks the player: drops
    on the lens that dry in under half a minute and a line, never a lock-out. Closed hours offer it as "later".
  - `sonic-bloom`: five flowers at OSM n8442509712, each with its own note and colour, hum when walked under. The game
    plays a phrase of three, then four, then five notes (flower lights, ground rings and colour names carry it
    without sound); walking under the flowers in that order repeats it, a wrong flower restarts the phrase, and "Hear
    it again" replays it (`spots/sonic-bloom.js`).
  One cocktail at The Loupe Lounge stays as an unlisted held-item moment with no price and no achievement.
- **Eating and drinking** (every visit; shared pieces in `spots/eat-drink.js`, the hands of
  `game/src/first-person-hands.js`). Food and drink are consumed by the player's own hands and are never scaled away:
  - Food changes shape: a bite leaves a piece gone and a bitten face (a mic comes back from the mouth shorter, with the
    bite in it; a slice of bread has a piece torn out), and what goes into the mouth leaves the view at its lower edge.
  - A drink is tipped to the mouth only as far as its level needs, more with every sip; its surface stays level in the
    world while the glass tilts and rocks briefly after a toast or a set-down; the level drops while the rim is at the
    mouth. Beer keeps a head and leaves foam rings on the glass; a hot drink steams, and a breath pushes the steam
    over the far rim.
  - Each trip to the mouth has a small dip first, an arc, a stay and a settle (no linear moves), and the head goes with
    it by a few degrees: toward a bite, back with a glass. `prefers-reduced-motion` removes the head move and the
    rocking surface. Held things stay where they are while the head moves.
  - Hands close round what they hold without passing through it; cutlery is put down, crumbs and drops fall, a toast
    clinks (existing `SpotSound` one-shots only).
  - One press is one action; no bite or sip holds the input longer than about 1.5 s, and nothing is allocated per frame.
  - Where: the Caru' cu Bere plate (fork in the left hand: spear, mustard on the end, two bites; bread torn by the
    right hand; the halbă), the halbă at the hidden bar (the tap, a toast, three long drinks), the Freddo shot (pour,
    toast, knocked back), the mulled wine (blow, sip, a scalded sip is snatched away), the Starbucks cup (lid on: a
    test of the heat, a careful sip, the last of it) and the Loupe Lounge cocktail (ice afloat).
- **Other scenes.** View activities need an aimed capture from the public approach. Walking courses need continuous
  walking on the existing paths; their waypoints add no physical markers. No activity implies an indoor visit that is
  not modelled.

R15.12 **Technical contracts**:
- Ground: `Ground.settle` adds its residual beneath the authored modifiers; `Ground.corridor` joins segment profiles
  continuously while keeping source centrelines and grades. Once terrain is emitted, walking and aircraft support use the
  emitted triangles; `heightAt` keeps the analytic field. Drone altitude uses `flightHeightAt()`.
- Walls and floors: planner and fallback wall queries interpolate a segment's height bands at the closest point, so
  elevated rails do not block lower floors; floor probes honour `noFloor` and ancestor visibility.
- Raised floors: every raised walk surface (upper storey, deck, gallery, stair) has a floor drawn at the height the
  walker stands on. A glass floor reads as a floor by day and by night: besides the sky it mirrors its own lit room,
  most at a glancing angle (the Loupe: `FLOOR_GLASS` in `spots/space-needle.js`), so nobody seems to hang above the
  structure under it. Check: `game/dev/harness/tourist-floor-seen-check.cjs`.
- Glass walls and their doors: a hall drawn in glass stands on its mapped footprint, not on the footprint's bounding
  box. A pane a walker can reach reads as glass by day and by night from 3 m head-on: a gasket round every pane, a tint,
  a reflection that grows at a glancing angle, a sill, and two bands of safety dots at 1.0 and 1.5 m. A doorway in the
  colliders is exactly the drawn opening, its door leaves stand open and its frame is heavier than the glazing bars;
  the door is lit at night. Crowd routes pass through the doorways and cross no glass (the Chihuly Glasshouse:
  `spots/scenes/seattle-center-glasshouse.js`).
- No invisible obstacles: whatever stops the walker or a rented bike is drawn there. Colliders cover what is drawn
  (each table, sofa, planter or stand, not a box over their group); a person who is not drawn (`hidden`) is not an
  obstacle; a slab or wall end no higher than a kerb (0.35 m above the feet) is stepped over; every open stretch of a
  visit boundary has the edge line drawn on the ground. A rented bike keeps the free part of its move on contact and
  slides along a wall, a person or the visit edge; only a head-on meeting holds it. Check:
  `game/dev/harness/tourist-invisible-walls-check.cjs` (with `--crowd` also the people who walk in place, stand inside
  one another or in a wall).
- Jumping: an airborne frame does no more work than a walking frame at the same place (no mesh shown or hidden by the
  eye height, no shader compile, no upload, the same draw calls), and a jump keeps its real duration down to 10 fps:
  the walker integrates at most 50 ms per call and a slower frame is walked in two calls. Check:
  `game/dev/harness/jump-cost.cjs`.
- `placeLandmark` translates the landmark's rotated colliders (polygons, holes, height bands), never full-height boxes
  for every volume.
- A source building that a scene model replaces (`ctx.skipBuildings`) is drawn once: the generic building pass leaves
  out its record and its source parts, including a part that overhangs the outline only by the rounding of the 0.1 m
  coordinate grid (`spots/hero-parts.js`); the records stay in the data. Check:
  `game/dev/harness/tourist-landmark-overlap-check.cjs`.
- Tree LOD with an eye height uses the 3D distance to the emitted crown; all authored and source trees and colliders are
  kept.
- Source mountains keep all mesh bytes, compress about the current camera and set a finite far bound only while visible.
- Returning to the menu disposes the visit and calls `Renderer3D.releaseScene()`, releasing scene, player, vegetation and
  backdrop references.

R15.13 **Streets of a visit**: every motor road of the scene data that lies on the ground is drawn as geometry over the
painted terrain (`spots/roads.js`), with the district's road and marking materials, grain, colours and marking
dimensions (`road-surface.js`, spec 11 R11.2, R11.3, R11.9):
- Carriageways have crisp edges and the surface of their OSM `surface` tag (asphalt, setts, brick, paving stones,
  concrete); a kerb stone stands 0.13 m high; a sidewalk slab is raised to kerb height on each side the `sidewalk` tags
  give (no tag: both sides; `no` / `separate`: a kerb only, none on a side street paved in setts or brick, which is
  flush; service roads, trunks and motorways: only when tagged).
  Carriageway, kerb and sidewalk pieces never overlap, so no two street surfaces share a plane.
- Lane paint follows `lanes` and `oneway` (Bucharest: white, dashed 3 / 5 m; Seattle: double yellow centre, white dashes
  3 / 9 m); an untagged residential street, a service road and a street paved in setts or brick carry none. A mapped
  crossing (`footway=crossing`, not `unmarked`) gets zebra bars from kerb to kerb along the traffic, and a stop line
  on each approach when it is signalled. Tram rails are steel in the carriageway and lie on ballast away from it.
  Nothing is painted that the data does not carry, and a crossing of a street drawn as geometry is not painted into
  the terrain as well (its bars would show on the verge beside the carriageway).
- The walker, the crowd, street furniture, lamps and prop colliders stand on the raised surface
  (`Ground.walkTop`, `ctx.streetGround`); nobody floats above a sidewalk or sinks into it.
- Kerbs and sidewalks are built inside the fine terrain patch, carriageways and markings up to 160 m beyond it
  (`ctx.roadOpts.pad`); farther out the painted terrain stands alone. A scene states what its site differs in through
  `ctx.roadOpts` (`width`, `sides`, `surface`, `markings`, `flat`, `skip`), each with its measured reason.
- Moving cars drive on the lanes the markings draw (`plan.snapLanes`).

## Acceptance

- Each menu visit is playable on foot, passes visual QA with no medium+ defects and is recognisable beside reference
  photos.
- Plaques have sources; the photo challenge works on desktop and mobile.
- Every menu activity completes through normal input on desktop, touch and keyboard, awards nothing when cancelled, and
  fits 390×844 and 844×390 alongside the tour controls.
- Arc: each interpretation plaque (the whole tilted .62 × .42 m plate) clears every island walk, source road and solid;
  the mapped flagpole (node 11056553808, 27–31 m) stands once on the roof.
- Streets: `node --test game/dev/spot-roads.test.mjs` passes; every visit stays within R15.5 with its streets drawn.
- R15.5 is met in a cold load on hardware, and the overview evidence for each spot is current.
