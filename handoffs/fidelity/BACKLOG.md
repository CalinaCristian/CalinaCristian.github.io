# Backlog · the one list of open work

Only what is still open. A finished item is removed once its fix is on `master` and re-checked live (owner reports: at
the report pose, from the F8 JSON the owner pastes); its record is the git history. Rules, push checks and what this
folder may hold: [`AGENTS.md`](../../AGENTS.md).

## Owner reports

| Report | State | Next step |
|---|---|---|
| Phone: the game "crashes to the main menu" when a district is finished (2026-12-03, again after the fresh-page travel) | iPhone Safari telemetry: the reloaded page ended within 6 s of the reload and the browser reloaded it to the menu. The leaving page now releases its buffers and GL context before reloading, and an ended page resumes the same target (spec 10 R10.5a); proven in a phone-emulated Chromium only | Owner re-check on the phone across several chapters; watch `travel_retry` and `load_interrupted` in telemetry |
| Player car "mapped 1 to 1" to a 2022 Hyundai Tucson in Amazon Gray (2026-12-03) | Size, wheelbase, paint, light signature and SUV tail are in (spec 17 R17.0); the body is built from a side profile and the paint is an estimate, with no manufacturer drawing or paint reference behind them. The cabin layout (hoodless cluster, gloss centre stack, vent line, four-spoke wheel) and the exterior details follow the car from memory, not from photos or drawings | Owner photos of the car (outside, dashboard) to match the body lines, the paint and the interior layout |
| Night stars flicker while moving (2026-12-03) | Stars cover at least one rendered pixel (spec 18 R18.1); a one-pixel pan no longer drops any star at 1280×720 and 852×393 | Owner re-check on the phone |

## Other open work

| Item | Evidence | Next step |
|---|---|---|
| Pasajul Basarab: 58 of 431 deck joints still carry lanes narrower than 3.5 m (2.5 to 3.25 m) where the tram sweep or a neighbouring carriageway leaves no room; widths now change gradually and lane lines are unbroken | `deckWidthRuns` in `__buildRoadGraphAids.sccInfo`; the width-run block in `game/src/world.js` | Measure the real deck and tram corridor widths on the aerial mosaic and record them in the Grozăvești dossier so the carriageways can keep 3.5 m lanes |
| Overview pictures predate the ground grain tile, the window-glass / car-paint / pedestrian shading, the window joinery and sills, and the rounded car and pedestrian models (every street-level picture) and the steadier, sparser night stars (night frames) | Changes of 2026-12-03 (`game/src/world-materials.js`, `vehicle-materials.js`, `vehicle-models.js`, `crowd.js`, sky shader in `render-shaders.js`); `/game/overview/` was not recaptured | Recapture the street-level and night pictures and record commit, date, camera and conditions |
| The overview has no activity frame for the Palace of the Parliament race, and its pictures of that spot predate it | `game/overview/assets/spots/palace-parliament/` vs `palace-sprint` in `game/src/spots/scenes/buc-parliament.js` | Capture the race and add it to the spot's gallery with commit, date, camera and conditions |
| The Palace of the Parliament race is checked only by driving the walker along the lap in headless Chromium | `game/src/spots/scenes/buc-parliament.js` (`palace-sprint`), `game/src/spots/runners-race.js` | Play it with real input on a phone and a desktop; add it to an integration check |
| `district-transitions.cjs` with `PROBE_CHECKS=1` fails "Failed travel did not preserve the stable session" on `master` (the stubbed pack is requested more than once) | Same failure before and after the 2026-12-03 changes | Decide whether a second request is correct and fix the check or the loader |
| Chapter drives at legal speed (`--scenario=drive:<id>`, 300 s): master arrives 35/60 (10 chapters × 6 variants, 2026-11-15); otopeni, seatac and upb always, gts, arnia and uipath-bel never | The `knots` notes in each drive result (what the car ahead of the stalled player waits for, link by link) put the lost time at the squares: 45–50 s reds at Piața Unirii, Victoriei, Romană / Magheru and NE 8th St (signals.js caps a square at a 60 s cycle), first-come box claims of cars still crawling through a big cluster, lane drops on NE 8th St, and zebra walkers inside Piața Unirii. Nine rounds of knot fixes did not beat master. Spot rules (rounds 1–8) only moved the jams. A general wait-for resolution (round 9, branch `worktree-agent-a83ca3adc955d6452`, not merged) cut NPC knot time 75 % and resets 37 % but arrived 32/60 | The owner decides: shorter square cycles / budget, or treat this as realistic traffic and gate only on deadlocks (no NPC still > 120 s). Measure any change with 6 variants × 10 chapters against master in one batch |
