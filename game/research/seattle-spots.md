# Seattle tourist spots — research dossier

Scope: the Seattle tourist-spot scenes (`game/src/spots/scenes/`). Machine-readable spec:
[`seattle-spots.json`](seattle-spots.json) (`spots[]` with structures, plaques, iconic photo, local checks and dialogue;
`ranking`, `culture`, `dialogue_general`). Per-spot OSM extract + USGS terrain grid: [`osm/sea-spots/`](osm/sea-spots/).
Reference photos: `refs/sea-spots/` (kept locally; Wikimedia Commons, free licences; attribution per file in
[`refs/LICENSES.md`](refs/LICENSES.md)). Activities: [`activities.md`](activities.md). Data © OpenStreetMap contributors (ODbL); USGS 3DEP is
public domain; Google Street View panoramas were viewed for reference only (nothing stored, traced or copied).

Conventions: scene metres are x east / z south of the scene origin (`origin` in `game/data/spots/<id>.json`); heights are
NAVD88 unless marked "relative" (to the origin's ground). Panoramas are official Google ones, cited as `id @ bearing`.
"Estimate" means no available source gives the value.

## Sources and method

- **OSM**: live API 0.6 map calls and Overpass, 2026-11-12/13, diffed against the spot extracts of 2026-11-06.
- **Terrain**: the research grid (`*.terrain.json`) is coarse (EPQS ≈ 15 s per point when it was built); over water the
  bare-earth value is ≈ 0, and the 3DEP DEM is hydro-flattened (lakes at one level, lock walls flattened into the water).
  Wherever a level changes within a few metres the scenes use fine grids of the USGS 3DEP 1 m DEM sampled through EPQS
  (`scenes/fine-dem-<scene>.js`, read through `scenes/fine-dem.js`).
- **Street View**: panoramas found through Maps' coverage lookup (`photometa/ac/v1`, z17 tiles, metadata only) and viewed
  through the thumbnail endpoint, where a positive `pitch` looks down. User photospheres were not used for bearings
  (their heading is unreliable). Panorama metadata has no altitude, so views from a
  bridge deck or lock wall put the game's eye in the wrong place. Game frames were rendered at the panorama position, eye
  2.5 m, same bearing (`game/dev/spots.html`, summer, clear day, High).
- **Colours** are estimates (judged albedo) unless a structure has `ref_check` in the JSON (Troll, Pike Place sign) or OSM
  maps `building:colour`.

## Selection of the spots

Method, rank evidence per spot, rejected alternates and source URLs: `seattle-spots.json` `ranking` (Tripadvisor via
Stacker's 2024 copy, Visit Seattle, Lonely Planet, Wikivoyage, visitor numbers; owner must-haves Fremont Troll and Gum Wall
forced in; scenes must be small walkable outdoor places). Space Needle, Chihuly and MoPOP share one scene
(`seattle-center`, ≤ 150 m apart) with three spawns.

## Shared rules and tooling

- **Copyright**: the US has no freedom of panorama for artworks. The Fremont Troll's artists hold image rights and have
  sued commercial users (free for non-profits, per Wikipedia); Chihuly glass, Rachel (Gerber 1986), Changing Form (1971),
  Piloti (2023), Typewriter Eraser are in copyright too. Artworks are stylised from descriptions, never photo-textured.
  The Troll stays a stylised replica (non-commercial portfolio). No Commons photos exist of Rachel, the Glasshouse
  interior or the UiPath office; the Troll has one full view.
- **Reference photos**: Ballard Locks and Gas Works have none.
- **Relation outlines**: the relation outlines in `osm/sea-spots/*.json` and the scene files come from live OSM relation
  geometry (`tools/spots/repair-relation-outlines.mjs --from-extracts --clip-scenes`), because the extract tool joined
  multipolygon member ways without reversing them (bow-tie outlines); a relation with several outer rings keeps its id on
  the largest ring and gets `<id>_<k>` areas for the others. The extract tool is not in this repo: the repaired
  extracts are the source, so a rebuild with `build-data.mjs` keeps the repair. Clipped bodies (Lake Washington r2793848,
  Lake Union r2793813, Elliott Bay r13316235, Ballard railway r4065613) are the assembled live ring clipped to the stored
  outline's bounding box.
- **Appending live OSM**: `tools/spots/append-osm-features.mjs` appends live ways to a spot's data in the
  `build-data.mjs` schema.
- **Furniture**: picnic tables with both seats and flagpoles at the mapped nodes come from `spots/furniture-extra.js` (the
  hash-locked `osm.js` draws one seat and no poles); `tourism=information` boards stay undrawn by design.
  Playground equipment where OSM maps only the area: `spots/playground-kit.js` (generic climbing tower and swings).
- **Backdrop** (`spots/source-landmark.js`): Mount Rainier and the Olympics recolour a copy of the shared USGS mesh with
  snow from 1950 m (blend 1650–1950 m) over haze-tinted rock and a 45 % haze mix — judged, not measured (artistic
  distant-view treatment; heights untouched). Midrise blocks take the same haze as the far ground under them.

## Crowds, dialogue and tone

Tone notes with sources (Seattle Freeze, rare honking, coffee and rain small talk, the international visitor mix,
respect for Indigenous art, no stereotypes): `seattle-spots.json` `culture`. Personas and the shared lines (also used
in the Seattle and Bellevue driving districts): `dialogue_general`. Non-English lines carry `orig` + `lang` with the
English `text` as subtitle.

## Pike Place Market & the Gum Wall (`pike-place`)

**Modelled**: Pike St from 1st Ave down to the Main Arcade corner, Pike Place north to Victor Steinbrueck Park, Post Alley
down to the Gum Wall, MarketFront, Western Ave below the bluff. Spawn 47.60897, −122.33987 heading 229° (Pike St at 1st Ave,
looking at the sign). Pike Place is car-free in the scene by design: a car-free trial began April 2025 and was extended into
2026 (Wikipedia); panoramas of 2020–2024 show parked cars.
- Levels: Pike Place ≈ 30 m at Pike St (EPQS 30.1 m at 47.6085, −122.3405); the bluff drops ≈ 20 m to Western Ave; Post
  Alley at the Gum Wall is about one storey below Pike St. The east bank of Western Ave follows a USGS profile
  (`pike-place-streets.js`), flat to 13 m from the centre line.
- Main + North Arcade (OSM w231357660, w1271653801, w1271653800; ≈ 290 m along Pike Place; 2–3 storeys street side,
  4–6 below towards Western Ave). The North Arcade's street front is an open day-stall shed (dark-green fascia, one
  grey-green roof plane rising from the eave; panoramas grsVDUMkuBMlk2jyCNtErA, gUpSU7FwJVKGzsOM5hEfWg,
  qe8_CeOlBF2k55UTq3zkAg), not the windowed hall of the Main Arcade. The market halls' and Main Arcade's west walls are
  white-painted with rows of wide red-framed multi-pane steel windows (iFZRr4o9WP2yFdlbuLUkeQ @ 60).
- PUBLIC MARKET CENTER sign and clock (n4217400413): three rows in red neon on an open black X-braced steel frame on the
  roof of the one-storey corner, clock right of MARKET / CENTER (Willatsen, 1937 roof); MEET THE PRODUCER on the roof edge
  of the taller cream building behind; FARMERS MARKET band at street level; PIKE PLACE FISH at the corner. Matched in
  panoramas.
- Rachel (n3559896932; 36 × 66 × 16 in, 250 kg), Gum Wall (n2443738130, n2397493563; 2024: 54 ft × 8 ft, densest 0.5–2.4 m),
  original Starbucks (n2397461017, 1912 Pike Pl, east side, narrow front with pale band sign), Corner Market and Sanitary
  Market (w206858876, w206858888, r5402577; 11.1 m; Corner Market buff with brick-red panels, round-arched top windows,
  green canopy), MarketFront (w184870424) and its viewpoints, Victor Steinbrueck Park (w14026690) with its two poles at
  their nodes (n3211770167 Farmer's Pole 50 ft, n3211770169 untitled, height not mapped). Also matched: Beecher's, Mr. D's,
  Sur La Table and Cafe Campagne on Post Alley, the POST ALLEY banner, brick paving.
- Steinbrueck Park is level at −5.7 relative: the DEM gives 30.7–31.5 m at 24 points over the whole park.
- 1st Ave lamps are low three-globe posts (globe on top + two on a cross arm; tT8x8F7kggeRi_KoY1vLng); the tall cobra heads
  stay on Pike Place. No street tree on the Corner Market's 1st Ave frontage (no OSM tree, open in the panoramas).
- SkyBridge over Western Ave (w296789534, `building=roof`, layer 1): an enclosed walkway between two green steel Warren
  trusses with pale green panels, flat roof, white concrete pier at the market-side kerb (iFZRr4o9WP2yFdlbuLUkeQ @ 315).
- Pike Place Market Parking garage w184870422: its Western Ave wall is a garage front, not shops.
- Western Ave (`pike-place-westface.js`): a colonnade at street level along the market's west walls facing the avenue
  (Main Arcade / Leland Hotel volumes w1271653801, w1271653800, w231357660: square white piers, beam and soffit) and
  PIKE PLACE MARKET in red letters on the white wall above it. West side: the low pink-stucco building with a parking
  sign = Market Heritage Center (w231359028, 1 storey, PARKING board on its avenue face); the cream three-storey block =
  Fix Building (w231359020). "Market Place North" (tan, ribbon windows) is not an OSM name: the mapped Market Place
  complex north of the market (landuse w403552339) has Market Place One (w231355701, 2003 Western Ave, 8 levels) and Two
  (w231355696, 2001 Western Ave, 5 levels); both take the tan band-window front.
- Victor Steinbrueck Park lamps: the three mapped `street_lamp` nodes (n11660363671, n11660363674, n11660363677) and
  the generated park lamps are drawn by the shared lamp builder.

**Estimates**: sign letter row ≈ 14–16 m, clock Ø ≈ 2.5–3 m; North Arcade eave 3.3 m, roof run 7 m; SkyBridge underside
≈ 6.5 m over the road. Western Ave: which mapped volumes the pink and cream west-side blocks and "Market Place North"
are (assignments above), their colours (#d8a598 pink, #e6dcc4 cream, #c8b08a tan) and storeys (Heritage Center 4.6 m,
Fix Building 3 × 3.7 m); colonnade piers 0.7 m square, 1.6 m off the wall, ≈ 4.5 m apart, beam at 4.4 m; the lettering's
face (the longest avenue-facing wall), height (7.2 m over the road), 18 m width and red. The Gum Wall's current height after cleanings is unknown (2024 figure used).

**Not compared**: the Main Arcade street front has a green dado, small-pane windows and ENTRANCE signs —
the pigs on the roof edge of the Economy / Main Arcade were not seen on any panorama checked and are not modelled; the
barrel-vaulted canopy left of the sign is neither confirmed nor excluded (small and partly hidden by the sign frame from
1st Ave and the Corner Market).

**Source gaps**: Steinbrueck Park benches — none mapped in the park (the two mapped benches nearby, n8508584428 and
n8508584429, are on 1st Ave / Pike Place) and no recorded positions, so none are drawn.

## Seattle Center: Space Needle, Chihuly Garden and Glass, MoPOP (`space-needle`, `chihuly`, `mopop`)

One scene (`seattle-center`, polygon union ≈ 290 × 330 m), three spawns: Space Needle 47.61995, −122.34935 heading 0°
(south base plaza by the Howard S. Wright fountain); Chihuly 47.6204, −122.3504 heading 80° (garden path west of the
Glasshouse); MoPOP 47.6216, −122.3474 heading 250° (5th Ave N under the monorail). Ground ≈ 40 m (OSM `ele=40` at the
Needle).

**Modelled**:
- Space Needle (w12903132 + parts w394254330, w394254334, w394254484, w394254488): 184.4 m total, deck 158.5 m, top 42.1 m
  wide; OSM parts: core / legs to 152.4 m, saucer glass bands 152.4–156.1 and 158.1–161.2 m, roof 166.9–170.3 m, spire cap
  to 181.1 m, SkyLine ring 30.5–36.6 m, mid ring 61.0–64.0 m. Six legs in three pairs, white / light roof today (Galaxy Gold
  only in 1962, 2012, 2022–23), exterior glass elevators. Base pavilion: curved glass with a white soffit band, stone ball
  bollards (matched).
- Chihuly Glasshouse (w329416207; 12.2 m, 418 m², 30.5 m red / orange / yellow suspended sculpture), Exhibition Hall
  (w329416198); the garden glass sits in dense planting, fenced and ticketed.
- MoPOP (w161587742, `building:material=steel`; Sky Church w1092469435, 22 m; 21,000 shingles on 3,000 panels): the seven
  OSM lobes are drawn in their tagged colours (maroon, silver, #6495ED, red, gold); the outline and Sky Church have no
  colour tag. The monorail passes through the building. Grass Blades (w1362384591; 44 m × 9.1 m, 110 blades),
  Typewriter Eraser (n8533332630), Chris Cornell statue (n6140930665).
- Monorail (w161609433): twin beams on T-columns, the beam into MoPOP (matched). Seattle Center station: a curved
  translucent canopy on arched ribs over the platforms (w333355314/5/7) and concourse (w637649471), dark columns, black
  fascia with "ALWEG MONORAIL" in red (1_C7cgJZv-E44e8HIqd5tg @ 330).
- International Fountain (w35352476, `height=37`): not in the spot extract nor the source context; its 34-node ring is
  stored in `scenes/seattle-center-fountain.js`, and the native ground extends west from x = −208 to −288 to hold it. Dome
  = OSM w394955907 (`roof:shape=dome`, height 3, 9.5 m across; Wikipedia's 27 ft = 8.2 m loses — the panorama shows it
  lower). DEM: bowl floor 32.90–32.99 m within ≈ 17 m of the centre, rising to 35.1 (north) … 37.0 (south) m at the ring.
  Wikipedia: 4 super shooters to 120 ft (= the OSM height), 56 micro shooters in the granite floor, floodlights between
  them and the dome. Efow4N6Ma8F4LGpK2x3jWQ: low kerb with a red-brown face, light grey bowl, low silver dome, and asphalt
  (not lawn) all round between the rim and the Fountain Lawn (w394955954).
- Olympic Iliad (n3211770187, Alexander Liberman 1984, `scenes/seattle-center-heroes.js`): 41 red rolled-steel cylinders
  48–64 in Ø, H 45 ft × W 60 ft × D 30 ft (city art record quoted in the node); LUaNF3kzF_XhFiy0kx43bA @ 278 and
  RB_2Feewsyx_qfiPQNLcaA @ 17 show an open arcade — upright tubes as legs in two rows, one leaning out at the north end, a
  tangle of tilted tubes on top, long axis north–south.
- Climate Pledge Arena (w25123756): its OSM parts drawn as mapped — roof w411521517 (white, pyramidal, 8 m to 33 m),
  skillion buttresses w1352666990 / w1352647807 / w1352647810 / w1352647812, Alaska Airlines Atrium w1270549342 — and the
  parent outline as a glass curtain wall up to 8 m under a thin white fascia (xLh7PyEOCxKVuesNWAzPBw @ 270,
  jLP72IlkxVljWg52cvsHAA @ 10 / 60: green-tinted glass, white mullions, a white sloped A-frame mid east side). The west
  and north A-frames stand on the parent outline's mapped 4.6 m spurs (feet at x −427.4, z −254.5), with the mapped east
  part's section (white wedge, ground → 11 m, 10.1 m inside the wall); the south side has no spur (the atria). CLIMATE
  PLEDGE ARENA lettering (seen in the panorama review, which did not record its face) on the white fascia of the longest
  east (1st Ave N) glass wall.
- MoPOP skin (`scenes/seattle-center-mopop.js`): the seven lobes keep their OSM footprints, heights and colours but are
  continuous curved metal masses — corners rounded, walls bulging out above the ground and rolling into a rounded crown at
  the mapped height, each leaning away from the building's middle — in an iridescent shingled metal (purple sheen on the
  silver lobes).
- Planting (`scenes/seattle-center-trees.js`): 56 live-OSM trees missing from the extract (rows along the Armory's west
  side and Thomas St, the double row west of the Chihuly garden; API map call 2026-11-13); the mapped natural=wood
  polygons round the Armory and east of the Needle (w394259997) filled at one tree per 30 m²; shrubs and small trees in
  the mapped bed w394259987 by the pavilion.
- Howard S. Wright fountain (w241876412), Armory (w231764919), Pacific Science Center (w394955903) at their mapped places.

**Estimates**: MoPOP's bulge (≤ 6 %), crown profile, 1.6 m lean, shingle size, metal sheen / iridescence and the 18 %
toning of the tagged colours toward polished metal; the A-frames' inner end (copied from the east part); the lettering's
face, its dark green colour and 26 m width; wood fill density
(1 / 30 m², ≥ 3.5 m apart), the bed's shrub density and tree sizes. International Fountain micro-shooter and floodlight ring radii, the show rhythm (90 s show, 60 s still),
the 6 m asphalt apron; the Iliad's split into legs and top, tube lengths and angles; the station canopy's rise and rib
spacing; MoPOP height at the highest lobes ≈ 26–30 m; monorail beam ≈ 6–8 m overhead. Pacific Science Center has no
height tag (generic volume) and its arches have no OSM object.

**Not modelled**: the Acrobat Constellation (n3211770205: three figures 21–25 ft on poles, mapped as one node, pole
positions unknown); Chihuly's EXHIBITION ENTRANCE / bookstore signs and planted wall.

**Source gaps**: the Pacific Science Center arches (no OSM object, no panorama found shows them); the Needle pavilion's
deeper soffit band (no measurement recorded).

## Fremont Troll (`fremont-troll`)

**Modelled**: Troll Ave N under the north end of the Aurora Bridge, the Troll, Troll's Knoll (w295288784) and P-Patch
(w554528163), Moss Turtle (n11849109533). Spawn 47.6506, −122.34722 heading 2° (≈ 50 m south, looking up into the shadow).
- The Troll (n2485251324; 1990, Badanes, Martin, Walter, Whitehead): 5.5 m, 5,900 kg; head, shoulders and two hands
  emerge, viewer-left hand splayed, viewer-right hand on a grey-painted VW Beetle (≈ 4.07 × 1.54 × 1.50 m); one hubcap
  eye.
- Bridge end: OSM `man_made=bridge` w370645739 and bridge way w378090317 end at 47.65120 N (z = −66.5); north of it
  Aurora Ave N is at grade. DEM (`fine-dem-fremont-troll.js`): roadway there 43.4–43.6 m, N 36th St under the bridge
  35.5 m, the ground at the Troll 35.8–36.0 m, a bank climbing 7 m in 20 m behind the Troll to the abutment — the deck
  soffit is ≈ 7 m above N 36th St with the Troll just under it.
- Structure: a concrete girder bridge on rectangular columns with capitals; haunched girders make each span read as a very
  shallow arch, not a tall arcade (s2nejgAfrxEcFPqUbBfauA; Waz2-sx9krbbJvb3y-2BUw). Aurora north has a balustrade parapet.
- Stairs from N 36th St to the Aurora sidewalks on both sides: w50612754 (east), w50612756 (west).

**Estimates**: Troll footprint ≈ 7 × 9 m; the three column lines under the deck (two are visible flanking the Troll).
Panoramas under the bridge along N 36th St (Z4ECcm_Bohycl_4lNh_0Yw, 1Ei0hgAU9k4ebaKIP7yMvw, Yz1JPc9S36oaFTKzQyz7Mg,
s2nejgAfrxEcFPqUbBfauA) disagree with the Troll's bearing by ≈ 30°: whether the arch over the Troll spans to a column on
its east side, or the x = −8.75 bent line stands west of it, is not established (no survey of the bent positions); the
game keeps its bent lines. From the deck panoramas the column lines are not visible.

**Not compared**: the Troll itself (the nearest official panorama is on the deck), the fences behind it, the Troll Eye
Apartments sign. The knoll's east bank is wooded in Street View; the scene has lawn with scattered trees.

## Waterfront (`waterfront`)

**Modelled**: the rebuilt Alaskan Way promenade (viaduct removed 2019) from Pier 54 to Pier 60, Pier 57 / Miners Landing,
the Great Wheel, the Aquarium and Ocean Pavilion, the Overlook Walk. Spawn 47.6069, −122.3416 heading 215°; that point lies
in OSM water (w1417461574), so the postcard stand is the promenade paving 8 m north-east (scene 3.5, −7.5), Wheel on the
same bearing.
- Shoreline: the `natural=coastline` ways of relation 13316235 (unchanged in live OSM) run Pier 62 → Pier 54 round every
  pier; water w1417461574 is the cove between the rebuilt Pier 58 (w1155067802, `start_date=2025-07-25`) and the seawall,
  w776848804 the basin between Piers 59 and 60. The land / water edge comes from these (`waterfront-shore.js`).
- Piers: the extract stored each pier relation as one concatenated ring (Pier 57 self-crossing, Piers 59 / 60 half their
  area, Pier 56 reversed); the scene uses the live relations joined into closed rings (`waterfront-pier-rings.js`). The
  Great Wheel base (−67.7, 81.2) and ticket booth (w429553385) stand on walkable deck.
- Sheds as seen along Alaskan Way (Sep 2025 panoramas at 47.60520, −122.33931 and four points north to 47.60832,
  −122.34237; header of `waterfront-piers.js`): Pier 54 pale grey-green two-storey (Ivar's, Ye Olde Curiosity Shop); Pier 55
  red-brown under a dark hipped roof (Starbucks); Pier 56 dark green gabled with white trim, shopfront on its slanted
  street end; Pier 57 red with MINERS LANDING in gold letters, yellow awnings; Pier 59 grey-green with SEATTLE AQUARIUM on
  the street front; Pier 60 (w1154870289) a low open-sided shed under a shallow gable (VuVTZJti0rfyEFN0lJAiMQ @ 240). The panorama Google returns at 47.60625, −122.34070 is from the construction
  years: not used.
- Pier 57 is several sheds joined: each mapped `building:part` is its own gabled volume at its OSM height, ridges along
  the pier — the 3-level main shed (w429553383, 10.9 m) with the 4-level raised middle shed (w396606860, 14.2 m,
  clerestory windows) down its spine, the 2-level street-end shed on the slanted Alaskan Way front (w429553384, 7.6 m,
  ridge along that front; MINERS LANDING on it, PIER 57 on the main gable above), the 2-level west shed (w429553382) and
  the 1-level west tip (w396606855); a party wall is drawn by the taller part only. Pier 60: the shallow gable clipped
  to its irregular 59-vertex plan (`spots/gable-plan.js`), on posts, the deck walkable under it.
- Great Wheel (n1809238334): 53.3 m, 42 gondolas, 12.2 m over the water.
- Ocean Pavilion (w1256939021, Aug 2024): charcoal ribbed cladding over a board-formed concrete base ≈ 2.2 m high
  (d_zvaPdDFeRnyCx2epCvqA @ 250, nVwg3181AIHZBcGR4Gy80w @ 270), outside stair tower.
- Overlook Walk (w1256939020, 2024): a thick pale concrete deck on round columns, walkable, solid at its level over Alaskan
  Way (w1256939017, layer −1), railings as walls. Levels (DEM): 4.99 m at the Ocean Pavilion (47.608159, −122.342797),
  7.5–7.9 m on Alaskan Way under the walk, 15.1–17.1 m on the slope, 23.83 m at MarketFront (47.609508, −122.342930); deck
  15.5 m over the road (pavilion ground 5 m + OSM height 10.9 m) rising to 24 m. Salish Steps (w1320933922 + w1320933923)
  are a 6.5 m flight from the deck's west edge to the promenade (cLi3KbZ4ALUiPoUywFMtKw @ 70); the east stair core
  (w1289027232–4, w1256939012, levels 1–4) is a "take the stairs" use (its flights are too small for the game's body).
- Promenade: planted beds (OSM `natural=scrub`, `landuse=flowerbed`, `man_made=bioswale`) carry low shrubs; a two-way cycle
  track between road and promenade; lamps are tall dark square-section posts with a slim arm and flat head, every 22 m
  (not the shared cobra). Pier 58 playground (w1417461575, equipment not mapped) uses the generic kit.
- **Businesses** appended from live OSM (2026-11-12): Mark's Ark, Pirates Plunder, Sports Den, The Sourdough Bakery (Pier 57); The
  Seattle Shop at Pier 56, WingDome (Pier 56); Starbucks, Seattle Shirt Company, Burgundy Viscosi Gallery (Pier 55); Ivar's
  Acres of Clams, Ye Olde Curiosity Shop, Simply Seattle, Ivar's Fish Bar, Great State Burger, Premier Meat Pies,
  Harley-Davidson Motorcycles (Pier 54); Copperworks Tasting Room & Distillery. Mapped closed (`disused:*`), not signed:
  Frankly Sweets, Salt District (Pier 55). The 95 Pike Place Market businesses on the bluff are signed in `pike-place`, not
  here.
- **Documented exception (OSM incomplete)**: "Elliott's Oyster House" has no OSM object; its sign is on the Pier 56 street
  gable in the Sep 2025 panorama, and the game shows the name there only.

**Estimates**: shed eave / ridge heights (OSM gives 10.9 m for Piers 54 / 55 and 4.3–14.2 m for Pier 57's parts), window
rhythm, colours; Pier 57's eaves (ridge − 2.4 m main, − 1.6 m middle, − 1.4 m 2-level parts, − 0.7 m west tip), 0.45 m
roof overhang and the clerestory row; Pier 60 (no height or roof tags): eave 5.2 m, ridge 7 m, ridge along the plan's
long axis, posts every ≈ 6 m, 0.6 m overhang, dark grey roof over a pale soffit; Salish Steps width; promenade lamp post 9 m, arm 2 m, head size; the
Overlook Walk's bridge steps w1320933924/5 are folded into the deck's one level (their fall is not known). Source gaps kept:
the water triangle (−39.5, 58.4)–(−35.6, 65.7)–(−33.6, 65.8) lies outside Pier 57 (r812609) and Pier 58 in OSM and is water
in the coastline; Pier 55's three inner rings are recorded in `waterfront-pier-rings.js` and not opened (the coastline
treats them as land).

**Source gaps**: the Ocean Pavilion's oculus and planted roof (no view of the roof, no OSM roof object; the roof is the
green-grey tint only); planters and bins on Alaskan Way (not mapped; open paving in the game). No official panorama lies
within 45 m of Piers 55–57.

## Ballard Locks (`ballard-locks`)

**Modelled**: north bank (Administration Building, garden), the large and small locks, spillway dam, the public crossing,
the south-bank plaza and fish ladder. Spawn 47.6664, −122.397 heading 180°. Lift up to 26 ft (7.9 m).
- Layout from OSM: large-lock gates w293079629 (west), w293079656 (intermediate), w1305545916 (east); small-lock gates
  w1305545915 / w293079859; lock and guide walls are `man_made=breakwater` polygons w159935907 (the 355 m wall between the
  locks), w51818718 (small lock's south wall and guide wall), w51818719, w1305542077; spillway = `waterway=dam` w32823954,
  70 m from the small lock's south wall SSW to the south bank; public crossing = footways w472179838 – w285286403 –
  w472179843 – w1475183519 – w1475183520 (west gate, middle wall, small-lock gate, south wall, dam) plus w472179834 over the
  intermediate gate (gate decks 2.1 m wide, 1.3 m clear between railings); fish ladder w764035003, w285286401 (21 weirs,
  rebuilt 1976) and viewing room n3413278212 (tunnel footway w285281016) on the south bank. Large lock 251.5 × 24.4 m, small
  lock 45.7 × 9.1 m.
- Levels (DEM, `fine-dem-ballard-locks*.js`): lake 4.98 m, tidewater −0.36 m (the DEM's low-water surface, used as a fixed
  tide), coping and north bank 7.0 m.
- Spillway (Y0Yw3Wz4h2RpdyuvBvYE7w): stained concrete piers, an arched concrete service bridge with pipe railings above the
  dark ribbed gate leaves, the public footbridge along the downstream face ≈ 2.4 m below it with galvanised railings and
  lamp posts; gate tops a little above the footbridge deck. No red hoist boxes.
- Buildings (1915: Administration Building w51475867, Operating Houses w285289605 / w285289606, Control Tower w223562285
  of 1969): grey concrete walls with arched openings (Administration front), red tile hipped roofs (seen from the dam).
- `scenes/ballard-locks-buildings.js`: the 1915 buildings carry a concrete tile with tall round-arched windows; the
  Control Tower (w223562285: `man_made=tower`, `tower:type=observation`, 1969, the lock's VHF station "Locks") is a
  concrete shaft on its footprint under a glazed control cab, flat roof and radio mast; the Fish Ladder Viewing Room
  (n3413278212, wheelchair, 07:00–21:00) is entered at the mapped tunnel mouths (ramp w285281015 → tunnel w285281016,
  steps w285281017): the scene's ground is one terrain surface, so the room is built apart (like the Carusel bar) — a dim
  concrete room with six windows into the ladder and salmon swimming upstream past them.
- Administration garden w60973304 (`leisure=garden`): wooded with tall conifers in Street View, drawn as conifers on a 5 m
  staggered grid. Carl S. English Jr. Botanical Garden: w51475864.
- Salmon Waves (n3211770269, Paul Sorey 2001, SPU04.087; `scenes/ballard-locks-art.js`): "Seven stainless steel waves
  varying from 6 to 9 ft. high", 350 sq ft, blue LEDs; on plaza w1475183524 over the fish ladder (layer −1).
  AVeeBVnYYgdepI_VExHVWQ @ 60: seven brushed-steel bands curling over into spirals in a loose row running east, curls
  facing the promenade. The DEM is hydro-flattened over most of the plaza; its dry samples give 6.72 / 6.94 m, so the plaza
  is a deck at −1.67 relative with a 1.05 m concrete parapet where it stands over water or lower ground (open at the mapped
  footways).
- Salmon Bay Bridge (BNSF bridge 6.3, `man_made=bridge` w859885667, movable span on w34680546 / w53826213 at 122.4021 W):
  rust-brown camelback through truss, counterweight tower at the north end (from W Commodore Way); a silhouette.

**Estimates**: footbridge and service-bridge levels (lake +0.1 m / +2.5 m) and all wall tops (7.0 m, the north bank's coping)
read from one panorama and the bank; the large chamber moves as one sheet across the intermediate gate; Salmon Waves'
layout, facing and curl from one panorama; plaza level from two dry DEM samples; parapet 1.05 × 0.25 m; the garden's
conifer grid and tree sizes; 1915 building heights; the arched windows' size and rhythm (one per 3.2 m bay and 3 m
floor); Control Tower shaft 9 m, cab 3 m with a 0.45 m overhang, mast 4.5 m; the viewing room's size (18 × 7 × 3.2 m),
six 2.4 × 2.2 m windows, the water colour and the 14 salmon.

**Not compared** (no panorama of the lock grounds): the visitor centre, the garden's planting; roof-tile colour against a
reference. Lock-wall panoramas put the game's eye in the chamber (no valid comparison).

## Gas Works Park (`gas-works`)

**Modelled**: Kite Hill with the sundial, the fenced generator towers, Play Barn and picnic shelter, the Prow, lawn relics,
the lake view closed by the high bridges. Spawn 47.6456, −122.3356 heading 160°. The towers are fenced with no climbing
(three fatal falls, 2012 / 2022 / 2025).
- Levels: the whole park on a 5 m grid of the 1 m DEM (`fine-dem-gas-works.js`, 2,277 EPQS samples); lake 4.98 m, Kite
  Hill summit 20.4 m (OSM `ele=20`), the Prow / "Lake View Point" (n3667766956) 10.8 m, shore path 6.1–6.2 m.
- Sundial (n31096103, Charles Greening): 27'9" across, painted under the OSM pedestrian disc w191328703 ("Kite Hill").
- Play Barn = the south shed w52137309 (Oct 2012 pano 8m6r8xCsZ1nuwWZ4N4U8sw): open sides, white posts with white wedge
  braces, low grey corrugated roof, red / orange / pink machinery inside, tall blue and white vessels at its corner; the
  north shed w52137316 is taller and grey (picnic shelter).
- Lawn relics: `building=industrial` w406480498–w406480503 west of the barn are slender rust-brown towers 15–20 m with fat
  sweeping pipes, a row of three low vessels (w406480503) and a small grey shed; "Concrete Train Trestles"
  (`tourism=artwork` w405794428) a row of concrete bents.
- Generator towers inside fence w4835090: OSM maps six round tanks of 6–7 m, one rectangular block, two chimneys
  (`man_made=chimney`, 1.5 m) and nine small vessels (also w425465783, w449626310, w449626314); heights ≈ 15–25 m
  (estimate; falls of 50 ft reported).
- Aurora Bridge (w370645739, 870 m west) and I-5 Ship Canal Bridge (w4644173 / w474077561 along 122.3225 W, 1 km east) as
  silhouettes at their mapped positions.

**Not compared** (one official panorama within 60 m, at the entrance): the amphitheatre steps (not found in OSM), the
sundial's real design (the scene's is stylised), the towers' individual shapes, the car park, the entrance sign, the
Burke-Gilman trail edge, floatplane and houseboat positions.
