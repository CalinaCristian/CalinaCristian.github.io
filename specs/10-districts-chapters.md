# 10 — Chapters in districts

Owner roles: **world** (district data, CHAPTERS, boundaries), **gameplay** (chapter flow, transitions, chapter select).

## Requirements
R10.1 Districts at **real 1:1 scale**, ~**1 km²** each, sized so the chapter route is 1.5–2.5 km (≈ 2–4 min with
traffic; the Bellevue finale aims at ≤ 3 min). A chapter drive at legal speed may be slow (real reds and queues) but
must **never deadlock**: no car standing in a junction box and no stop of the player longer than 120 s, and no lost
route (`--scenario=drive:<id>`; owner, 2026-11-15). The playable area is 130 m either
side of the chapter routes, 200 m round each door, 110 m round each start and 120 m round the CV-stop building, fully
covered (roads, buildings, POIs, trees, furniture).
R10.2 District list:
| id | city | area | chapters (stop · year) |
|---|---|---|---|
| `floreasca` | bucharest | Calea Floreasca, Barbu Văcărescu, Garibaldi, Floreasca Park | rosetti · 2009 |
| `grozavesti` | bucharest | Grozăvești, Politehnica, Splaiul, Podul Grozăvești | upb · 2013 |
| `unirii` | bucharest | Piața Unirii (including both pools of Fântâna lui Bucur and its seasonal jets), Calea Călărașilor, Hala Traian, Bd. Unirii east | gts · 2015 |
| `pipera` | bucharest | Pipera, Bd. Dimitrie Pompeiu | luxoft · 2017 (Hermes Business Campus, Bd. Dimitrie Pompeiu 5-7), db · 2017 (BOB Tower, Bd. Dimitrie Pompeiu 6A) |
| `romana` | bucharest | Piața Romană, Lascăr Catargiu, Vasile Alecsandri, Piața Victoriei | arnia · 2019, uipath-buc · 2020 |
| `otopeni` | bucharest | Henri Coandă terminal + short DN1 approach | otopeni · 2022 (boarding) |
| `seatac` | seattle | SeaTac terminal loop from the Airport Expressway (terminal, garage and Link station as scenery) | seatac · 2022 (waypoint: drive out) |
| `bellevue` | seattle | Downtown Bellevue + I-405 at the NE 8th St exit (NE 8th, Bellevue Way, Lincoln Square); the I-90 floating bridge appears only in the montage | uipath-bel · 2022→2025 (UiPath's entrance in Lincoln Square; Plaza Center shown as a passing landmark) |

R10.3 Roads leaving a district end at a visible closure with a soft wall; traffic never drives into it and despawns out of
view behind it; the player cannot leave.
R10.4 `CHAPTERS` in cities.js in story order, each `start` on a legal lane so the route to the stop runs 1.5–2.5 km through
the district's most characteristic streets.
R10.5 Chapter flow: leaving the office (or reaching a waypoint) shows "Chapter complete" → "Next: <year> · <title>" with
Continue / Free drive here; the transition is a 4–6 s montage on the city map; the next district loads (reused if the
same); otopeni → flight cutscene → seatac.
R10.5a **A touch device builds every district in a fresh page.** A district change (next chapter, chapter select,
  world-map travel) on a touch device reloads the page and boots straight into the target behind the loading screen,
  never the title menu; fuel, stats, visited stops, headlights and the chosen time / weather / season cross the reload
  (`game/src/fresh-page-travel.js`). Phone browsers end a page whose memory peaks while a second district is built in
  it. A reload keeps the browser process, so the leaving page first stops drawing, detaches its geometry and world-data
  buffers and drops its GL context.
  - **Progress moves first.** Before the page leaves, the saved session is rewritten to the destination at its start
    (`save.commitTravel`, synchronous copy in localStorage): Continue opens the destination, never the end of the
    district just finished.
  - **The travel record stays until the destination has been drawn** for 90 frames and 6 s, not only until it is
    built: a page the browser ends while building or on its first frames tries the same target again (three tries,
    `travel_retry` in telemetry), then the title menu.

  Other devices, and a touch device whose session storage is unavailable, replace the district in the page.
  `?freshpage=1` / `?freshpage=0` force either path; automated browsers default to the in-page path.
R10.5b **What a district keeps in memory.** Checked by `game/dev/harness/travel-memory-check.cjs`.
  - Nothing of a district left stays reachable after an in-page change (world, scene group, traffic, road graph):
    module-level registries drop their entries when the scene is released (`sceneResources.js`).
  - A finished build keeps no working memory: every `MeshBuilder` of the build releases its arrays once its mesh
    exists (`geobuild.js` builder scope, `world.stats.buildMemory`), and the build workers drop their copy of the
    district (ended on a fresh-page device, reset elsewhere).
  - On a touch device the static world holds no second copy of what the GPU has: normals, uvs, colours and atlas tiles
    of built meshes drop their array after upload; positions and indices stay (ray tests, per-cell index culling).
  - The same district visited again settles within the check's tolerance of its first visit.
  - On a touch device the light-set warm-up starts 600 frames after a scene is set, outside the arrival peak.
R10.5c **Light profile after a page the browser ended.** At boot the page reads what the last page of the tab left
  (`bootProfile`): a travel record a page took and did not leave in the open (pagehide marks an open exit), or the
  in-play heartbeat of a page that never said goodbye. Such a boot, and every boot of that device for three days, runs
  the light profile: automatic quality starts at `low` (no post-processing, no lamp lights) and never climbs above
  it, the cockpit displays are not drawn at full device resolution and the light-set warm-up does not run. A toast
  says once why the picture is plainer and where to switch it back; choosing a quality in the settings ends the
  profile. `?lean=1` / `?lean=0` force it.
R10.5d **A lost GL context never leaves a dead picture.** The page saves the session and reloads into the same place
  (deferred until the tab is visible; a context lost in view also marks the device for the light profile). After two
  automatic recoveries in five minutes a notice with a Reload button is shown instead. A page restored from the
  back/forward cache with a dead context reloads.
R10.5e **A quality change costs no frame.** Choosing another Quality, and every automatic step of Auto, keeps drawing
  the current tier while the new one is compiled ahead over a few frames (its post passes, the cockpit displays and every
  mesh in the light set it will show: sun shadow and its street-lamp light count), links them, draws one mesh of each
  material and vertex layout once off-screen, and switches once its programs are ready; the light profile and a page without a scene switch at once. Check: `game/dev/harness/hitch-probe.cjs`
  (`quality:` and `autostep:` cases: no shader compiled in the frames after a switch).
R10.6 Chapter select (menu and map) for chapters reached.
R10.7 Progress UI shows chapters (n/10) and the year; the finale follows uipath-bel.
R10.8 Congestion hotspots per district in `CITIES[city].districts[id].congestion` (spec 13).
R10.9 **Free drive inside every district** with in-world, GTA-style boundaries:
- **Bucharest**: authentic roadworks closures ("DRUM ÎNCHIS / LUCRĂRI", red-white barriers, cones, a "DEVIERE" arrow, an
  excavator or a dug-up trench, sometimes a police car, a worker joking about the roadworks); main boulevards get larger
  setups (jersey barriers, arrow boards).
- **Seattle/Bellevue**: WSDOT/SDOT closures ("ROAD CLOSED" type III barricades with flashers, drums, "LOCAL TRAFFIC ONLY" /
  "DETOUR" signs, a flagger).
- **Story hints**: a closure on a road toward a later chapter names it ("Road closed — Pipera opens in Chapter 4 (2017)");
  other closures say the area is outside the story.
- **A city past the edge**: real buildings and streets continue in a 600 m ring, then low-detail backdrop with haze; the
  map shows the outside area as a calm flat dim.
- **Smooth turnaround**: pushing into a closure stops the car softly; after 2 s a prompt offers an automatic U-turn.
R10.10 **One mode with a world-map hub.** The chapters are the spine; the 🌍 hub (title screen, the district map's 🌍 button, pause menu; while roaming the HUD Map button and `M`) reaches
every district and tourist spot for everyone. Jumping elsewhere leaves the story for free roam (no objective or chapter
cards; offices can still be read; story progress unaffected); "📖 Resume story · Chapter N" (chip and pause menu)
returns to the story where the player left it.
- Selecting a place on the map marks it and sets any available local driving or walking route; it never moves the
  player. Remote districts/spots keep the mark without a route through unloaded areas. Holding `F` for 1.2 s or the
  labelled Fast travel action moves; a short press cancels; fuel, clamp, landing and transit checks still apply.
  On-foot travel to another district returns to the parked car first.
- Time of day (24 h slider + presets), weather (live / clear / cloudy / rain / storm / fog / snow) and season (auto or
  fixed) change live from `K`, the ☀️ panel and Pause → Settings, in driving and on foot, on phones too. Choices follow
  district/city travel, story resume and Continue; Live/Auto follows the destination. Traffic density follows the hour.
  Continue keeps an empty tank empty.
R10.11 A landmark is offered (marker, label, route) only where it is reachable; the others stay as background `scenery`.
Map: by default CV stops, reachable landmarks, spots and fuel with clear non-overlapping labels; an opaque, collapsible
legend whose rows filter categories (shops and transit off by default; shops as dots only when zoomed in). The minimap
shows the CV stop, the next objective and fuel only.
R10.12 Office visits: E starts or resumes the teacher's / professor's / manager's fixed CV sequence; Enter, Space or one
Continue button advances it, follow-up lines included in order. Esc or close pauses; leaving early does not complete
the chapter; the final Continue finishes the visit and advances the story. Completion counts fully presented sections
and keeps existing achievement keys.

## Acceptance
- All 8 district packs build; each ≤ 3 MiB.
- Each district loads in < 4 s (desktop) / < 12 s (software GL).
- Every chapter route 1.5–2.5 km (bellevue ≤ 3 min), routable, no detours via service roads.
- Full story playable in ≈ 20–30 min; logic harness `c` passes per chapter.
- Visual QA review of each chapter route: 0 defects of severity ≥ medium.
