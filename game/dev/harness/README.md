# Drive My CV — play-test harness

An autopilot that plays the game in headless Chromium (Playwright, software GL) and reports JS errors, invisible
collisions, clipping, height snapping, traffic overlaps, pedestrians in cars, objects in the road, unreachable doors,
broken routes, plus a static audit of the loaded district's road network. It never edits the game: it loads
`game/index.html`, injects `page/index.js` on top of `window.game`, takes over the loop (fixed-step simulation, rendering
only for screenshots) and drives. Visual QA (what a player sees) is a separate tool: [visual/README.md](visual/README.md).

## Run

```sh
npm run harness                                     # audit + the full scenario set, both cities (~5–8 min)
npm run harness -- --scenario=b --city=bucharest    # one scenario group (b = the street drives)
npm run harness -- --scenario=b:magheru             # one scenario
npm run harness -- --scenario=a,h,i                 # several
npm run harness:audit                               # static audit only (= --audit), ~30 s
npm run harness -- --audit --city=seattle
npm run harness -- --scenario=c --headed            # watch it (still software GL, slow)
```

Options: `--city=bucharest|seattle`, `--verbose` (progress log + page warnings), `--no-audit`, `--traffic=full|low`
(desktop density, default / mobile density), `--dt=30` (physics Hz), `--shots=30` (screenshot budget), `--shot-all`
(also for overlap / pedestrian issues), `--timeout=240` (s per scenario), `--size=640x360`, `--port=8123`,
`--out=<dir>` (default `report/`), `--trace[=2]` (autopilot state every N sim seconds into `latest.log`), `--help`.

Exit code: `0` no high-severity issue, `1` at least one, `2` bad arguments, `3` the harness failed.

The game is served from `http://127.0.0.1:8123/` if something answers there, otherwise the runner starts its own
no-cache server. Needs the `playwright` module. Every run uses a fresh browser context, wipes the report screenshots and
answers Open-Meteo requests with an error (the game falls back to climate data).

## Scenarios

Every map is a 1:1 chapter district. A city loads the district of its first chapter (Bucharest: Floreasca, Seattle:
SeaTac) unless the scenario names its own. The full run is `FULL` in `run.js`.

| id | city | district | what |
|---|---|---|---|
| `a` | both | first chapter | spawn sanity: pose on a legal lane, objective + route + nav line, drive 150 m |
| `b:<street>` | Bucharest | the street's | drive ~400 m: `magheru`, `victoriei`, `catargiu` (Romana), `unirii` (Unirii), `floreasca` (Floreasca), `barbu` (Pipera) |
| `c` | both | loaded | visit each CV stop: fast travel, drive to the door, E, read, leave |
| `d` | both | Floreasca / SeaTac | refuel at the nearest station |
| `e` | both | loaded | fast travel to each stop and the airport: landing pose, route, last-mile drive |
| `g` | Bucharest | Romana | night: lights on, drive Calea Victoriei, lamp light-pool churn |
| `h` | both | Romana / Bellevue | crash into a wall (stuck prompt, R reset), drive into a lamp / tree (must stop) |
| `i` | Bucharest | Romana | 60 s stopped in Magheru's inner lane: traffic must get past |

Run by id only (not in the full run): `ch` (every chapter in its district, including the flight), `drive:<chapter>`
and `fin` (a chapter route at legal speed; medium only on a deadlock > 120 s, slow arrival is low), `jam` (Romana rush hour), `foot` (walk to an office and back), `roam` (free
roam in every district), `spots:<id>` (enter a tourist spot from the drive and leave), and the `r5` group (`pause`,
`fines`, `chain`, `restore`, `office-talk`, `findcar`, `parking`). `run.js` lists the known ids on a typo.

### Checked every frame while driving

`js-error` / `console-error`, `nan-state`, `height-jump` (> 1.5 m in a frame), `car-off-surface` (> 1 m),
`surface-mismatch` / `route-wrong-level` (snapped to another level), `invisible-collision` (throttle on, stopped 2 s,
nothing ahead), `clipping`, `vehicle-overlap`, `vehicle-overlaps-player`, `vehicle-off-road`, `vehicle-wrong-way`,
`ped-in-vehicle`, `ped-on-carriageway`, `ped-stuck-crossing`, `route-failure`, `nav-missing`, `traffic-blockage`,
`autopilot-no-progress`, `perf-traffic-update`, `perf-fps` (low; software GL). After each drive the road ribbons near
the path are checked for objects (`object-in-road`, `object-under-elevated-road`, `object-over-sunken-road`); the
closure barriers at district edges are not counted.

### Static audit (`--audit`, also part of the full run)

For every drivable edge: props and buildings in the carriageway or junction boxes (level aware), `cliff-edge`,
`node-height-mismatch`, `height-snap` (the surface resolver returns another road's height), CV / airport / fuel doors not
reachable from a lane or inside buildings, no route from the spawn, spawned vehicles / pedestrians overlapping, the
player spawn. `world.audit()` / `world.devCheck()` results are ingested as `world.audit:<group>` issues.

## Report

`report/latest.md` (human), `latest.json` (machine), `latest.log` (steps, autopilot decisions, issues as they happen),
`report/shots/<run>-*.jpg`. A game that does not boot gives one `boot-failure` issue and exit code 1. Each issue has
`type`, `severity`, `scenario`, `city`, `x, z`, `lat, lon`, `street`, `msg`, `count` (merged by type + ~30 m cell or
object), `data`, `shot`. Screenshots are rationed (2 per issue type, 3 per scenario).

To look at a spot in the game: `game.player.place(x, z, heading)` then `game.traffic.setPlayer(game.player)`, or
`harness.H.placeOnRoad(x, z)` after injecting the harness.

## Add a scenario

Scenarios live in `page/scenarios.js` (`SCENARIOS`; streets for `b` in `STREETS`). Each is
`{ id, group?, title, city: 'bucharest'|'seattle'|'any', district?, run(H) }`; `run` returns any JSON-able result. `H`
(`page/core.js`):

```js
await H.run(seconds, until?)                                // step the sim (invariants run every frame)
await H.driveTo(x, z, { arriveR, timeout, stop, label })    // autopilot along the nav route → { ok, reason, t, dist }
H.placeOnRoad(x, z, heading, { edge, dir, s, lane })        // teleport onto a lane (clears traffic around the pose)
findStreet(H, /Regex/, 400, { ll: [lat, lon], bearing })    // scenarios.js: a stretch of a named road
H.issue(type, 'high'|'medium'|'low', msg, { x, z, ...data }, { key, shot: true })
await H.shot('name'); H.note(msg)
H.press('KeyE'); H.setControls(throttle, steer, brake); H.auditAroundPath(radius)
```

Add the id to `FULL` in `run.js` (and `DEFAULT_CITIES` for `'any'` scenarios) to include it in the full run. In the page,
`window.harness` exposes `list()`, `runScenario(id)`, `audit()`, `driveTo`, `visitStop(id)`, `refuel`, `findStreet`,
`stats()`, `perfProbe()`, `issues`.

Files: `run.js` (CLI), `report.js` (report writer), `page/index.js` (entry, `window.harness`), `page/core.js` (loop
takeover, autopilot, invariants, ribbon checks), `page/scenarios.js`, `page/audit.js`, `page/util.js` (self-contained
helpers; missing game APIs are reported as `harness-api`).

Limits: software GL, so fps and lamp flicker are heuristics and visual-only bugs are not detected; traffic and
pedestrians exist only in the loaded district; the autopilot is not perfect, so check the screenshot of a
`traffic-blockage`, `autopilot-no-progress` or `drive-failed` before filing a game bug.

## Other checks in this folder

Standalone `*-check.*` and `*.test.mjs` scripts each document their purpose and flags in their header. These are general:

- `rink-skaters-check.cjs` — the skaters of the Cișmigiu winter rink, ten minutes at noon and at 21:00 in the visit:
  nobody closer to anybody (or to a visitor standing on the ice) than their radii, everybody in the crowd's skating
  pose, no stall, nobody off the ice, no position jump, enough laps; by night the ice under the masts far lighter
  than the lake beside it. Pictures from above every two minutes.
  `node game/dev/harness/rink-skaters-check.cjs [--out=<dir>] [--minutes=10] [--hours=12,21]`.
- `conditions-check.cjs` — Settings panel (time / weather / season, Live, touch layouts at 390×844 and 844×390),
  conditions kept across district / city changes, Resume and Continue after a reload. Starts its own server, fixes the
  clock, fails Open-Meteo on purpose, exits nonzero on a failed assertion, writes `report.json` + screenshots.
  `node game/dev/harness/conditions-check.cjs [--controls | --only-controls | --only-access] --out=<dir>`.
- `fresh-page-travel-check.cjs` — touch district changes through a reload (spec 10 R10.5a): a chapter in another
  district and a free-roam jump each arrive in a new page with the run state and conditions, without the title menu;
  a stale travel record is ignored. `node game/dev/harness/fresh-page-travel-check.cjs <repo> <out.json>`.
  It also holds: the saved session names the destination before the new page builds, the travel record stays until
  the destination has been drawn, a page the browser ended mid-travel resumes in the light profile (R10.5c) and a
  lost GL context reloads into the same place (R10.5d).
  `district-transitions.cjs` covers the in-page replacement (resource release, failed travel, Continue).
- `travel-memory-check.cjs` — memory across district changes on the phone profile (spec 10 R10.5b). In one page
  (district 1 → 2 → 3 → 2): nothing of the district left stays reachable after a forced collection, the build's working
  buffers are released, and the second visit of district 2 settles within the tolerance of the first (heap, scene
  geometry bytes, GL geometry / texture counts). Through reloads (1 → 2 → 3): one GL context per page, the saved session
  names the destination, the travel record goes once the destination has been drawn. Exits nonzero on a finding; writes
  the numbers and a picture of district 2. Desktop Chromium holds the rules; it does not reproduce a phone browser's
  memory limit. `node game/dev/harness/travel-memory-check.cjs <repo> <out.json>`.
- `tourist-floor-seen-check.cjs` — raised walk surfaces of the tourist visits (spec 15 R15.12): each sample of an upper
  floor, deck or stair has a floor drawn under the walker, and a glass floor changes the standing look-down picture by
  day and by night (rendered with and without the glass). Starts its own server, exits nonzero on a finding, writes
  `results.json` + the glass-floor views. `node game/dev/harness/tourist-floor-seen-check.cjs [--spots=<ids> | --spots=all] --out=<dir>` (default: the menu
  visits).
- `tourist-landmark-overlap-check.cjs` — a landmark model and the generic OSM building pass never draw the same wall
  (spec 15 R15.12; two shells in one place flicker). For each visit it runs the spot audit (`auditSpot` in
  `spots/audit.js`, whose `zfight` finding covers every visit scene: coplanar, same-facing triangles that overlap),
  groups the coplanar pairs by mesh and fails on a pair between `osm-buildings` and a scene model; it also lists the
  source records still drawn inside an outline the scene replaced. Needs a static server at the repo root, exits nonzero
  on a finding, writes `report.json`.
  `PORT=<port> OUT=<dir> [SPOTS=<ids>] node game/dev/harness/tourist-landmark-overlap-check.cjs` (default: the menu visits).
- `tourist-invisible-walls-check.cjs` — invisible obstacles of the tourist visits (spec 15 R15.12, R15.6): floods the
  walkable area of a visit from its arrival on a 0.5 m grid with the walker's own collision, ground steps and visit
  boundary, and for every blocked step tests the drawn triangles in the body's way; a stop with nothing drawn is a
  finding, grouped by the collider (with the file:line that made it), hidden person, ledge or unmarked boundary stretch
  behind it. Each group is re-tested from beside it and walked into with the real W key (`--ride`: also ridden into on
  the rented bike), with a picture from the walker's eye and a JSON beside it. `--streets` walks / rides the visit's
  street graph with real keys and lists every stall; `--crowd[=minutes]` runs the crowd with the player beside walls and
  in passages and lists people who walk in place, overlap or stand in a wall, the largest pile and the people at the
  bike stand (pictures in `<out>/crowd`). Starts its own server, exits nonzero on a finding, writes `results.json`.
  `node game/dev/harness/tourist-invisible-walls-check.cjs [--spots=<ids> | --spots=all] [--hours=12,23] [--ride] [--streets] [--crowd=10] --out=<dir>`
  (default: the menu visits).
- `bike-touch-check.cjs` — the visit's rented bike ridden by touch only on three phones (844 × 390 iOS Edge, 932 × 430
  iOS Chrome, 390 × 844 Safari), with the guided tour running: Use rents it, the right thumb holds PEDAL while the left
  steers with the stick, BRAKE stops it and the panel's Dismount completes the 30 m ride. Fails when touch is not
  detected, the pedals are covered or overlap the minimap, the activity panel is taller than 30 % of the screen or
  leaves under half of the left thumb's half free, the keyboard line or the folded how-to text shows, the ride stays
  under 30 m or the activity does not complete. Saves the pictures and a contact strip of the ride per phone.
  `PORT=8188 [SPOT=old-town-lipscani] [ONLY=844,390] OUT=<dir> node game/dev/harness/bike-touch-check.cjs` (serve the repo
  root on PORT first).
- `visit-touch-check.cjs` — every menu visit played by touch only on three phones (844 × 390 iOS Edge, 932 × 430 iOS
  Safari, 390 × 844 Edge), entered through the title menu: every visible button is on top and at least 40 px, the
  floating stick shows under the thumb, walks 20 m and stops on release, a look drag turns and tilts (also with the
  stick held; lifting the look finger keeps the stick), Run, Jump, Use on the guide starts the tour (Skip step, End
  tour), the drone deploys (🚁, or ☰ on a portrait phone), flies with its ring and with the floating stick, turns,
  climbs looking up, shows the visit map where the district minimap is with no HUD part covering another and lands with Land,
  Map opens and closes the visit map, the camera opens and closes, ☰ → Leave returns to the menu, and no held thumb can select text.
  `SOFT=1` records every failed check and plays on (a before / after table). Saves pictures per visit and phone.
  `PORT=8188 [SPOTS=<ids>] [ONLY=landscape-844,portrait] [SOFT=1] OUT=<dir> node game/dev/harness/visit-touch-check.cjs`
  (serve the repo root on PORT first).
- `drone-hud-layout-check.cjs` — the drone's touch HUD in a visit (Old Town) and a district on foot (Romana) at
  844 × 390, 932 × 430, 844 × 312, 390 × 844, 430 × 932 and 390 × 664 (the last two sizes are Safari with its bars):
  no part (status chips, compass, gimbal, ALT, DIST, the flight notice, speed modes, actions, stick ring, minimap, ☰,
  Map, 📷) covers another or leaves the screen, with the notice showing and after it fades (`drone-hud-overlaps.cjs`,
  shared with `visit-touch-check.cjs`). Saves a picture per place and size.
  `PORT=8188 [ONLY=844x312,390x664] [PLACES=visit,district] OUT=<dir> node game/dev/harness/drone-hud-layout-check.cjs`
- `fremont-troll-check.cjs` — the Fremont Troll's two activities (spec 15 → Fremont Troll), played to their awards on
  the dev page with the real inputs: keys at 1280 × 720, taps at 390 × 844 and 844 × 390. "Up the Troll": every hold,
  one wrong hand on purpose (it must slide back one hold and carry on), the three pulls and their reactions, the ride
  into the palm, the spin, the climb down. "The Troll's Beetle": the glovebox (its line must say legend), the horn,
  one short answer on purpose (he must drum it again slower), three rounds, the walk to the open hand, the photo. The
  check steps the game itself, so the rhythm is exact. Fails on a page error, a state that stops changing for 25
  simulated seconds, a missing award, a walker not handed back, a key named in the phone's wording, a control off
  screen or under 44 px, a frame over 1.5 M triangles / 400 draw calls, a hand further than 0.72 m from its shoulder
  or an upper arm off its length, a lit hold's ring outside the picture, or a sound that is missing or not asked for
  on its beat's own update (the horn in the press itself, a tap with its flash, the thud as the wheels land, the lid
  as it shuts; the browser is muted, so this checks the calls, not what is heard). `tour` (in the default modes) starts the
  guided tour at the arrival and plays both activities as its stops, once per way out (Climb down / Stand up, Leave,
  Esc, staying at the eye until the ride down starts by itself; the last run first leaves each activity half-way): it
  fails when a stop is not done at its award, when the guide has not left for the next stop 6 s after the player is
  back on foot, when a half-played activity moves the tour on, or when the tour does not end after the second award.
  The tour runs draw nothing unless `--shots` is given. Starts its own server, writes
  `results.json`; `--shots` saves a picture of every stage. Rules of the tour stop: `spot-tour-award.test.mjs`.
  `node game/dev/harness/fremont-troll-check.cjs [--modes=keys,phone,landscape,tour] [--tour=tour-down|tour-leave|tour-esc|tour-stay] [--hour=13] [--shots] --out=<dir>`
- `time-change-cost.cjs` — cost of changing the time of day (spec 18 R18.8). Opens the conditions panel with `K` in a
  visit or a free-roam district and uses the real control: slider clicks, the Night / Noon chips, a continuous 24 h
  drag, a drag across dusk both ways, and closing the panel at night. Per scenario it reports the JS time of every frame
  and input handler, shader compiles / program links, environment bakes, GPU objects created, buffer and texture
  uploads, light-set changes and DOM writes, and fails when a settled change compiles a shader, a drag starts more than
  one bake per 2 s or creates more than a few GPU objects per event, or a slider event takes more than 4 ms of JS.
  Software GL: the milliseconds compare two runs, they are not hardware frame times. `--profile` adds a CPU profile,
  `--shots` / `--shots-only` fixed-camera pictures at 06:00, 12:00, 18:30, 21:00 and 02:00 for a look comparison,
  `--repo=<checkout>` measures another checkout.
  `node game/dev/harness/time-change-cost.cjs [--place=spot:old-town-lipscani,spot:pike-place,roam:grozavesti] --out=<dir>`.
- `jump-cost.cjs` — cost of a jump in a visit (spec 15 R15.12). Stands, walks (`W`) and jumps (`Space`) at places
  taken from the visit itself (spawn, a plaque, the Carusel stairs, Freddo) and compares airborne frames with ground
  frames: JS time, draw calls, triangles, meshes shown or hidden, shader compiles, GPU objects and uploads. Fails when
  the air costs more than the ground at the same place. `--profile` adds a CPU profile per run.
  `node game/dev/harness/jump-cost.cjs [--spot=old-town-lipscani] [--places=street,carusel-top] [--tod=h21] --out=<dir>`.
- `hitch-probe.cjs` — frame hitches in play (spec 10 R10.5e). Records every game frame of a real page: JS time split into
  update and render, shader compiles, program / geometry / texture count changes, GPU objects and uploads, the JS heap,
  long tasks (the whole frame task: software GL draws inside it) and, with `--profile`, the game functions that ran in a
  slow frame. A spike is a frame or task far slower than the 30 around it. Cases: `quality:<place>` changes the Quality
  setting through every level (`--quality=low` starts at Low), `autostep:<place>[:night]` makes the automatic tier
  steps, `walk:<spot>[:night]` walks, runs and turns, then stands at every plaque and looks around, `bike:<spot>` rents
  the bike, rides, gets off and on, then follows the guided tour to its bike stop. `--gate` fails on a compile in a
  spike or after a quality switch. Software GL: compare runs on one machine, never hardware frame times.
  `node game/dev/harness/hitch-probe.cjs --case=quality:spot:cismigiu,autostep:spot:old-town-lipscani:night --quality=low --profile --out=<dir>`.
- `tourist-guide-path-check.cjs` — the guiding path of the tourist visits (spec 15 R15.10): for every place a visit
  can mark (the map's list, every map pin, each stop of the guided tour) it tests the planned route every 0.2 m against
  the walker's own body (collision at 0.3 m, ground steps, water, the visit's edge) and then walks it with the real
  walker, which has to arrive (6 s without progress fails); with a bike stand it also follows a route from the saddle
  with W / A / D. A place without a route passes only when the card and the chip say so. Fails when the line and beacon
  add more than two draw calls. Starts its own server, exits nonzero on a finding, writes `results.json` and
  `<visit>-<hour>-routes.png` (every route over the visit's colliders, from above).
  `node game/dev/harness/tourist-guide-path-check.cjs [--spots=<ids> | --spots=all] [--hours=12,23] [--kinds=activity,bike] --out=<dir>`
  (default: the menu visits, every kind of place). The router itself: `guide-route.test.mjs`.
- `arc-crossing-check.cjs` — the crossing to the Arc (spec 15) played to its award alone and on the guided tour, with
  W / E at 1280 × 720 or the thumbstick and buttons at 390 × 844 and 844 × 390, by day and at night, with one step off
  on red and one missed green per run. Checks the card against the pedestrian head (lamp, word, timed countdown, the
  "not enough time" and "stepped off on red" lines), the marks and the guiding path, the walk back (walking pace, view
  unturned), cars held on green and passing on red, locals stepping off on green, the guide (waits at the kerb, never
  on a carriageway on red, never a stage ahead, leads on from the island), touch wording without key names and the
  frame budget. Starts its own server, writes a frame per step and `results.json`, exits nonzero on a failed run.
  `node game/dev/harness/arc-crossing-check.cjs [--modes=solo,tour,skip] [--times=day,night] [--vps=desk,phone,land] --out=<dir>`
  (`skip`: the tour's stop skipped at the kerb, the next leg crossed with the guide by the lights).
- `arc-binoculars-check.cjs` — the binocular round on the terrace (spec 15) played by what the glass shows: the
  climb held up to the terrace, the orientation table, the first place by the arrow and the tape, the second looked
  for the wrong way and then not at all (bigger arrow at 8 s, dotted ring at 14 s), the third by the arrow, the award.
  Asserts the wording, the tape, both hint steps, the far targets and the frame budget of every frame.
  `node game/dev/harness/arc-binoculars-check.cjs [--times=day,dusk,night] [--vps=desk,phone,land] --out=<dir>`
- `viewpoints.js` — renders a district from real poses beside Google Street View (or an aerial mosaic for top-down
  poses). Street View is for visual comparison only: nothing from it enters the game data, and images are cached in the
  output folder, never committed. Key: `$GOOGLE_MAPS_KEY`. Images cost money: `--max` caps the poses (default 400) and
  `--dry` lists them first. All options are in the file header.

  ```sh
  node game/dev/harness/viewpoints.js --city=bucharest --district=floreasca --walk --streetview --out=/tmp/walk
  node game/dev/harness/viewpoints.js --district=floreasca --views=game/dev/harness/views/floreasca.json --streetview
  node game/dev/harness/viewpoints.js --district=floreasca --topdown=250 --mosaic=/tmp/flo18
  ```
