# Tourist spots framework

Walk-only, high-fidelity bonus scenes built from the research dossiers (spec 20). Requirements and acceptance:
[specs/15-tourist-spots.md](../../../specs/15-tourist-spots.md). Owner role: **spots** (`game/src/spots/*`,
`game/data/spots/*`, `game/dev/spots.html`). Visual QA of spots: `npm run harness:spots`
([game/dev/harness/visual/README.md](../../dev/harness/visual/README.md)).

## Quick start

```bash
node game/src/spots/tools/build-data.mjs     # research → game/data/spots/<scene>.json (all scenes)
python3 -m http.server 8123                   # from the repo root
open http://localhost:8123/game/dev/spots.html?id=fremont-troll
```

Dev page parameters: `id`, `ov` (`day|sunset|dusk|night|dawn`), `hour` (local time at the spot), `date` (ISO), `weather`
(`clear|cloudy|drizzle|rain|snow|fog|storm`), `season`, `q` (quality), `walker=local` (fallback walker),
`at=x,z,bearing,pitch` (walker pose), `cam=x,y,z,bearing,pitch,fov` (free camera), `fov`, `ui=0` (hide all UI), `hud=0`
(hide the spot card / help), `dev=0` (hide the dev panel), `touch=1` (the phone's wording and controls: `body.touch`), `manual=1` (no rAF loop; drive frames with
`spotDev.step(n, dt)`), `audit=1|0` (run / skip `auditSpot`; on by default under automation), `legacy=1` /
`ground=legacy` (the older core ground, footprint, clipping and crowd placement, for A/B comparison).
`window.spotDev = { session, r3d, camera, THREE, setCam, walkTo, step, photo, loadMs, audit }`.

## API

```js
import { SPOTS, SPOTS_ALL, DEV_SPOTS, ACTIVITIES, MENU_AVAILABLE, spotById, loadSpot, startSpot, SpotSession, spotProgress } from './spots/index.js';

SPOTS_ALL  // [{ id, city, area?, name, lat, lon, kind: 'walk', blurb, scene }]
SPOTS      // the menu: SPOTS_ALL filtered by MENU_AVAILABLE (spot-availability.js), in MENU_ORDER;
           // ?spots=all or localStorage['dmcv.spots.showAll'] = '1' lists every spot
DEV_SPOTS  // loadable by id (dev page, spotById) but never listed
const spot = await loadSpot(id, renderer?)   // → { scene, spawn, colliders, plaques[], dispose(), …extras }
const s = await startSpot(id, { r3d, camera, input, photo?, audio?, hud?, date?, override?, walker? })
loop: s.update(dt); r3d.frame(dt);
photo onPhoto(meta) → s.onPhoto(meta)        // crowd reactions + postcard challenge
photo getInfo()     → s.photoInfo()
s.teleport(spotId)                            // another spawn of the same scene
s.cancelActivities(reason)                    // hosts call this before pause / photo / drone / map takeovers
s.dispose()
```

`loadSpot` extras: `spawns{}`, `ground` (`heightAt`, `groundAt`, `flightHeightAt`), `groundAt(x,z,y)`, `env`,
`clock {lat, lon, timeZone}`, `lamps[]` + `lampHeadMesh` (for `r3d.setLamps`), `vegetation` (for `r3d.setScene`),
`crowd`, `interactables[]`, `challenges[]`, `updaters[]`, `nightHooks[]`, `sounds[]`, `tris`, `timing`.

`SpotSession` wires `Renderer3D.setScene/setClock/setLamps` (real sun, weather and season at the spot — spec 18), the
walker (`OnFootController` from `src/onfoot.js`, else `walker.js` `LocalWalker`), the crowd, the UI (`ui.js`), the
ambience (`sound.js`), `E` interactions, the postcard challenge, night lights and telemetry (`spot_enter`, `spot_plaque`,
`spot_postcard`, `spot_exit` via `window.cvTelemetry`). Progress is kept in `localStorage['dmcv.spots.v1']`. Completing
an activity fires `game.emit('activity', { spot, id })` / `dmcv:activity`; activity ids are in `ACTIVITIES`.

### Activities

- `activityFlow(ctx)` (`participation.js`): the shared participatory flow — 44 px buttons, E / Escape, explicit busy
  phases, completion callbacks only on a real finish, cleanup on map, travel, visibility change and disposal. On a
  touch device it strips key hints ("(E)", "1 · ", "or Esc") from the panel's buttons and help (`keyless`). Camera
  rides set `cameraRide: true`; other locked activities keep mouse / touch look. A vehicle (`ride: true`: the bike, the
  free boat) is only paused by the map, pause, photo, conditions and the drone, and keeps the minimap and touch stick.
  The guided tour runs on while `session.riding` (the bike): its "Rent a bike" stop is done once the player is on a
  bike; a modal activity or a boat holds the tour (`_tourHeldByActivity`). The tour (`startTour`) takes up to three
  activities, each next one the shortest walk away, plus a bike stand on the way, within `TOUR_WALK_LIMIT_M` (`tour.js`);
  a listed activity of the visit (`ACTIVITIES`) within 230 m of the arrival is always a candidate. Check:
  `game/dev/harness/tourist-tour-bike-check.cjs`.
  A signalled crossing on a leg: the scene's `extras.tourGate(session, from, to)` returns `{ hold, text }` and the
  guide stands at the kerb while it holds (no "blocked" count), saying `text` once (`tourSay`). An activity that walks
  the visitor somewhere takes the guide along with `session.escortTourStop(stop, goal)` (null: back to the stop).
  Check: `game/dev/harness/arc-crossing-check.cjs`.
  The guide on a bike (`guide-bike.js`, `session.guideBike` where the visit has a stand): while the tour runs and the
  player rides, the guide walks to the stand's end bike (`rental.spare`, its own mesh and movable collider), gets on and
  leads at the rider's speed (`leadSpeed`, `GUIDE_RIDE`); the leg is routed a bike's width clear where such a way
  exists (`findWalkPath` `body`). It waits with a foot down, gets off and stands the bike at an activity stop, when the
  player walks or the tour ends, and takes it again from where it stands. The figure is the crowd's `ride` pose
  (`crowd.js` `RIDE`: hips on the saddle, fists on the grips, feet on the pedals at the crank's angle; `ped.ride`).
- **Guiding path** (spec 15 R15.10): `session.guideGoal()` is the one marked destination (the picked waypoint, else
  the tour's current stop); `guide-path.js` (`GuidePath`) draws the way there (ribbon, beacon, chip, the line on the
  map) and `guide-route.js` plans and follows it (`planGuideRoute`, `RouteTrack`; `tour.js` `walkPathJob` is the same
  search as the guide's, run in slices). A new way of marking a place only has to be returned by `guideGoal()`
  (`{ x, z, floorY, radius, label }`) and followed by `guidePath.sync()`. Checks: `game/dev/harness/guide-route.test.mjs`,
  `game/dev/harness/tourist-guide-path-check.cjs`.
  An activity that leads the player itself sets `session.activityGoal` (it wins over the waypoint and the tour stop):
  with `route(from)` the line is the activity's own (the Arc's footway over its signalled stages), `colour` and `flow`
  tint and animate it. `extras.routeClosed(x, z)` shuts ground to every route of the visit (the carriageways beside
  a signalled crossing).
- What is offered (map list, 🎯 markers, guided tour): `activity-offer.js`. Only interactive activities; plaques,
  inscriptions, viewpoints, photo walks / framing rings (`photo-hunt.js` registers none), walk-to goals
  (`kind: 'walk-goal'`), stairs and exit / return steps are never listed. A closed venue is listed under "Opens later".
- `onActivityCancel(ctx, cancel)`: walking courses (no panel) register here so `cancelActivities()` clears their partial
  progress.
- Helpers: `free-boat.js` (WASD boat / kayak, buoys or an errand of named goals, E ashore), `crossing-signals.js` (signal phases, carriageway stages of a footway, the
  crossing itself, what its card says and its line on the ground), `spotting-game.js` (binocular aim, a timed round, the guidance to a place and the hint for a lost player), `far-context.js` (the mapped city beyond a visit's extract as one low-detail layer, from `tools/fetch-far-context.mjs`), `spot-bikes.js` (a stand at every large
  spot), `race-course.js` and `runners-race.js` (a lap or an open straight against two runners, with the course overlay: lane, start line, checkpoint gate, finish tape), `guess-quiz.js`
  (two guesses and a band), `mulled-wine.js` (market dates, the mug), `coffee-queue.js` (the Starbucks line), `fish-toss.js` (the Pike Place Fish round and the crew's everyday show: tables and timing; `fish-model.js` the salmon, `fish-hands.js` the catcher's two hands and paper), `gum-mark.js` (Gum Wall guides), `water-route.js` (paddle courses, dry-bank landings), `photo-hunt.js`, `venue-activities.js`
  (held-item sequences), `eat-drink.js` (what every eaten or drunk thing is made of: the trip to the mouth, a level liquid, foam rings, steam, bitten food, crumbs, the head nod, the halbă), `caru-order.js` / `carusel-errand.js` / `dance-circle.js` (rules of the Old Town activities), `coin-drop.js`, `troll-play.js` (Fremont Troll: the climb's state machine, the pull and spin of the hubcap, the rhythm window, the eye's aim, the palm, his birthday), `dance-hud.js` (the Freddo rhythm game's canvas, pads and grade card), `first-person-limbs.js` (the visitor's own arms and legs, IK from hand / foot targets), `bike.js` (the rider's hands and the venue hands come from `../first-person-hands.js`),
  `backgammon-*.js`, `chess-rules.js` (the rules of chess), `chess-puzzles.js` / `chess-puzzle-set.js` (the Lichess problems, how an attempt is judged, which comes next), `chess-table.js` (the seat: board, diagram, camera, entering a move) with `chess-board.js` / `chess-diagram.js`, `chess-puzzle.js` (the bet at the table), `chess-engine.js` (the regular's alpha-beta engine), `chess-match.js` (a whole game: endings, take-back, saving) and `chess-game.js` (the game at the table),
  `skating.js` (ice physics, strokes, laps, the `body` record for a first-person body), `rink-skaters.js` (the other skaters: lanes, strokes, keeping clear), `rink-ice.js` (the ice, blade marks, spray, glints) and `skate-rink.js` (the winter rink), `spot-cast.js` (fixed people with colliders,
  spoken lines shown in the panel), `tour.js` (guided-walk routing), `walk-boundary.js`
  (visit boundary applied after walker and crowd collision).

## Seattle context cache

Selecting Fremont on the map lets the existing build workers prepare the sculpture while the scene downloads.
One job samples the body and another samples the 17 smaller pieces. The visit builds missing pieces locally.
The scene attaches all joints and calculates the same walkable surface in either case.

Selecting Pike Place or the Space Needle on the map can preload the shared Seattle files on eligible desktops.
The large render file stays compressed until entry. A short-lived worker then expands and hashes it while the page
rebuilds the source profiles. Leaving the selection releases the idle worker. With no worker available the page reads
the same download directly. Both paths validate the source, geometry and consumer scripts before using a packet.

On capable desktops the build pool lays out the large Seattle window batches during scene construction.
Only slices of the position, UV and index arrays leave the page. The original packet stays attached.
Failed or late layouts use the same calculation on the page. The two visits share the completed UVs
and room lighting seeds. The standard night masks use their measured lit cells to avoid synchronous
canvas reads during entry. Dedicated or resized atlases retain the pixel scan.
  After changing a façade tile, run `node game/dev/harness/spot-window-masks.cjs` to compare the
  selected cells and coverage with the actual Chromium canvas pixels.

`game/data/spots/seattle-context-render.bin.gz` records the SHA-256 of the scripts it was built with
(`game/data/spots/seattle-context-manifest.json` → `nativeGeometryConsumerHashes`: `spots/osm.js`,
`spots/source-buildings.js`, `spots/kit.js`, `spots/source-context-data.js`, `spots/context-array-codec.js`,
`building-parts.js`, `building-roofs.js`). If one changes, the cache is refused and Pike Place and the Space Needle do not
open; the generator is not in this repository. `game/dev/source-context-consumers.test.mjs` fails first. Put fixes in
separate modules instead (`furniture-extra.js`, `canopy-posts.js`, `willow.js`, `source-facade.js`,
`game/src/facade-detail.js`).

## Files

- Core: `index.js` (registry, `loadSpot`, the `SceneContext`; re-exports the rest of the API), `session.js`
  (`SpotSession`, `spotProgress`), `audit.js` (`auditSpot`, `floorProbe`),
  `hero-parts.js` (the source parts that go with a building a scene model replaces),
  `scenes/<scene>.js` (`export default { env?, async build(ctx) }`, plus helper modules per scene), `walker.js`
  (collider index, `LocalWalker`), `people.js` (`Crowd`), `ui.js` (`SpotUI`, `SpotMap`, `BubbleLayer`, `plaqueMesh`),
  `guide-path.js` / `guide-route.js` (the guiding path to the marked destination),
  `sound.js` (`SpotSound`), `cars.js`, `roads.js` (`planSpotRoads`, `buildSpotRoads`: the streets as geometry over the
  painted terrain, spec 15 R15.13; a scene adjusts them with `ctx.roadOpts` before `osmBackdrop()`).
- Data: `tools/build-data.mjs` (research JSON + OSM extract + terrain grid → `game/data/spots/<scene>.json`),
  `tools/fetch-buc.mjs` (Bucharest Overpass OSM + EU-DEM, cached in `$SPOTS_OSM_CACHE`, default
  `<tmp>/dmcv-spots-osm/buc`, never in git; run by the builder when missing; `NODE_USE_ENV_PROXY=1` behind a proxy).
- Terrain: `ground.js` (`Ground`, `Painter`, `buildTerrain`), `scenes/fine-dem*.js` (`applyFineDem`: USGS 1 m DEM where
  the 20 m grid is too coarse), `source-*.js` (literal source context shared with the street worlds).
- Building kits: `osm.js` and `kit.js` (hash-locked, see above), `sdf.js` (sculptures; `meshSDF(..., { aoSdf })` shades one part of a sculpture by the whole of it),
  `scenes/troll-rig.js` (the Fremont Troll in rigid parts on damped channels: `rig.to.{lid, shrug, lift, grip, curl, offer, eyeYaw, eyePitch, door}`, `rig.tap`, `rig.spin`, `rig.dust()`; the Beetle's cabin) and `scenes/troll-activities.js` (its two activities and what he does on his own), `props.js`, `space-needle.js`
  (`spaceNeedleModel`, `needlePavilion`, `NEEDLE` from `space-needle-frame.js`; estimates in its header),
  `fountain-show.js` (International Fountain loop and the dome dare) and `sonic-bloom.js` (the flower tune game), both
  pure and tested by `game/dev/seattle-center-activities.test.mjs`; their scene side is
  `scenes/seattle-center-activities.js`,
  `buc.js` (Bucharest kit: `bucBackdrop`, `classicFacade`, `placeLandmark`,
  `signAtlas`, …; `oldTownTerraces` in `buc-terraces.js`),
  `buc-barriers.js` (`osmBarriers`), `buc-places.js` (`osmPlaces`), `buc-streetscape.js`, `scenes/buc-green.js`,
  `scenes/buc-walls.js` (`stoneWall`), `landmark-colliders.js`.
- `frame-budget.js`: `compactMaterialGroups`, batched city context per 120 m cell with frustum / skyline culling (falls
  back without `BatchedMesh` internals or `WEBGL_multi_draw`); test `game/dev/frame-budget.test.mjs`. Late hooks go in
  `ctx.extras.finishers`; a collider with `solid: true` may occlude the skyline cull.
- `precip-shelter.js`: `declareInterior(ctx, { poly | box, y0, y1 })` for roofed interiors (no rain / snow, umbrellas
  closed).

## Coordinates

Local metres: **x east, z south, y up**; origin = the scene origin in the data file (default: the first member spot's
research spawn); `y = 0` at `origin.elev` (NAVD88 for Seattle). `ctx.ll(lat, lon) → {x, z}`. Compass bearing → walker
yaw with `headingFromBearing(deg)`. Colliders use the `world.js` formats (polygon `{x,z,r,poly}`, oriented box
`{x,z,angle,hw,hd}`, circle prop `{x,z,r,hw:r,prop,h,y}`, wall segment `{wall,ax,az,bx,bz,y0a,y1a,y0b,y1b}`) and are
indexed (`.query`). Floor probes honour `userData.noFloor`. Drone altitude uses `ground.flightHeightAt()` (terrain,
reachable decks, water level); the walker's deep-water / steep-sculpture barrier stays in `groundAt()`.

## Adding a spot

1. Add a `SCENES` entry in `tools/build-data.mjs` (Bucharest: `research: 'bucharest-spots.json'`, `osmDir: 'buc-spots'`,
   `tz: 'Europe/Bucharest'`). `members` lists the visit first; further members are area records of the same scene
   (a real neighbour with its own extent, plaques and crowd lines, e.g. the cathedral behind the Palace of the
   Parliament): only a member with a `SPOTS_ALL` entry is a visit with an arrival. Run the builder.
2. Add the spot to `SPOTS_ALL` in `index.js` (or `DEV_SPOTS` until verified); menu access is `MENU_ORDER` in
   `game/src/spot-availability.js`.
3. Write `scenes/<scene>.js`:
   ```js
   export default {
       env: { fogFar: 4000 },                                       // optional Renderer3D env overrides
       async build(ctx) {
           const g = ctx.ground, sp = ctx.spot('<id>');
           g.flatten(poly, y) / g.corridor(pts, w) / g.mod(fn)        // shape the terrain
           ctx.water(y, box, polys)                                     // water plane + carve + not walkable
           ctx.terrainOpts = { bg, bgMask, brickAngle, skirtY, ... }    // ground textures / apron
           ctx.skipBuildings.add(osmId); ctx.exclude.push(poly)        // hero replaces OSM
           ctx.osmBackdrop({ urban, style, streetTreeOpts, lampOpts })  // ground paint, buildings, trees, lamps, furniture
           ctx.add(heroGroup); ctx.collider(...) / ctx.box / ctx.circle / ctx.poly; g.addBox / addPoly / addHeightmap
           ctx.plaque(sp.plaques[i], x, z, yaw, { credit })            // research plaques; credit the artist (R15.7)
           ctx.challenge('<id>', { r, tol, cond })                      // postcard from research photo.iconic
           ctx.interactables.push({ x, z, r, label, use(session) })     // E actions
           ctx.crowdCfg = { personas, walkers, paths: ctx.footLines(), groups: [...] }
           ctx.sound(kind, x, z, radius, gain); ctx.onUpdate(fn); ctx.onNight(fn)
           ctx.spawns['<id>'] = { x, z, heading, pitch: 0 }             // optional pitch (rad), clamped to ±1.3
           ctx.treeLod = { cap, near, max, force? }                     // optional tree budget: nearest `max` within `near` m at full detail
           ctx.extras.sourceGroundMaterials = [...]                     // extra terrain materials: weather / season, no wind
       },
   };
   ```
4. Check it in `game/dev/spots.html?id=<id>` (day, dusk, rain) beside the reference photos listed in
   `game/research/refs/LICENSES.md`; keep ≤ 1 M triangles (the dev stats show them) and load < 3 s.

Data caveats:
- The OSM extracts drop multipolygon inner rings: derive shorelines from the terrain grid and let the water plane draw
  the water.
- Research coordinates can fall inside buildings or water; `loadSpot` moves spawns and challenge poses to the nearest dry
  spot — check them in the dev page.
- Bucharest scenes can be rebuilt from live OSM (`tools/fetch-buc.mjs` + `build-data.mjs`; keep the classes added by
  `tools/spots/append-osm-features.mjs` and `tools/spots/enrich-osm-tags.mjs`). The Seattle / Bellevue extracts
  (`game/research/osm/sea-spots/`) have no fetch tool, and some content (the Lincoln Square skybridges) exists only in the
  prepared scene JSON: never rebuild those scenes from a fresh extract without carrying it over.
- `build-data.mjs` adapts the Bucharest dossier's own schema (`bucSpot`: spawns from `SCENES[].spawns`, extent from
  `footprint`, postcard from `photo_angle`, plaque titles from `BUC_TITLES`; `bucDialogue`: persona lines → `{p, ctx,
  text, orig, lang}` plus `when` / `wx` / `season` tags the crowd uses to pick lines that fit the time, weather and
  season).
