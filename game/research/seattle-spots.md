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
forced in; scenes must be small walkable outdoor places). The Space Needle scene (`seattle-center`) holds Chihuly Garden and Glass and
MoPOP too (≤ 150 m apart); the visit arrives at the Needle.

## Shared rules and tooling

- **Copyright**: the US has no freedom of panorama for artworks. The Fremont Troll's artists hold image rights and have
  sued commercial users (free for non-profits, per Wikipedia); Chihuly glass, Rachel (Gerber 1986), Changing Form (1971),
  Piloti (2023), Typewriter Eraser are in copyright too. Artworks are stylised from descriptions, never photo-textured.
  The Troll stays a stylised replica (non-commercial portfolio). No Commons photos exist of Rachel, the Glasshouse
  interior or the UiPath office; the Troll has one full view.
- **Relation outlines**: the relation outlines in `osm/sea-spots/*.json` and the scene files come from live OSM relation
  geometry (`tools/spots/repair-relation-outlines.mjs --from-extracts --clip-scenes`), because the extract tool joined
  multipolygon member ways without reversing them (bow-tie outlines); a relation with several outer rings keeps its id on
  the largest ring and gets `<id>_<k>` areas for the others. The extract tool is not in this repo: the repaired
  extracts are the source, so a rebuild with `build-data.mjs` keeps the repair. Clipped bodies (Lake Washington r2793848,
  Lake Union r2793813, Elliott Bay r13316235) are the assembled live ring clipped to the stored
  outline's bounding box.
- **Appending live OSM**: `tools/spots/append-osm-features.mjs` appends live ways to a spot's data in the
  `build-data.mjs` schema.
- **Furniture**: picnic tables with both seats and flagpoles at the mapped nodes come from `spots/furniture-extra.js` (the
  hash-locked `osm.js` draws one seat and no poles); `tourism=information` boards stay undrawn by design.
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

## Seattle Center: Space Needle, Chihuly Garden and Glass, MoPOP (`space-needle`)

One scene (`seattle-center`, polygon union ≈ 290 × 330 m; the Chihuly and MoPOP areas are records of the scene, not
arrivals). Arrival: Space Needle 47.61995, −122.34935 heading 0° (south base plaza by the Howard S. Wright fountain).
Ground ≈ 40 m (OSM `ele=40` at the Needle).

**Modelled**:
- Space Needle (w12903132 + parts w394254330, w394254334, w394254484, w394254488): 184.4 m total, deck 158.5 m, top 42.1 m
  wide; OSM parts: core / legs to 152.4 m, saucer glass bands 152.4–156.1 and 158.1–161.2 m, roof 166.9–170.3 m, spire cap
  to 181.1 m, SkyLine ring 30.5–36.6 m, mid ring 61.0–64.0 m. Six legs in three pairs, white / light roof today (Galaxy Gold
  only in 1962, 2012, 2022–23), exterior glass elevators. Base pavilion: curved glass with a white soffit band, stone ball
  bollards (matched).
- Chihuly Glasshouse (`scenes/seattle-center-glasshouse.js`): on the mapped footprint w329416207, a 31.4 × 14.5 m
  rectangle with its long axis 18° west of north, whose north gable is the shared wall with the Galleries (w329416198).
  OSM tags: `building:material=glass`, `roof:shape=gambrel`, `height=10`, `roof:height=10`. Operator (cgg_glasshouse):
  40 ft tall, 4,500 sq ft, a 100 ft suspended sculpture in red, orange, yellow and amber, a building that reflects
  Chihuly's "lifelong appreciation for conservatories"; the rental includes the Art Plaza. Published descriptions: "a
  minimum of steel framing" and clear Guardian SunGuard SN 62 glass (glassonweb, "Guardian Has This Glasshouse
  Covered"); the sculpture hangs on cables from "steel arched frames" (a project write-up found by web search, page not
  recorded). Sliding doors (natural ventilation, the operator's LEED note). Exhibition Hall (w329416198); the garden
  glass sits in dense planting, fenced and ticketed.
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

**Documented exception to OSM**: the Glasshouse ridge is 12.2 m (the operator's 40 ft), not the tagged `height=10`.

**Estimates** (Glasshouse; no open drawing, photo or panorama of the hall was found, and none was traced): the section
(walls to 7.4 m, then one curve per side through a knee at 10.4 m to the ridge: the arched frames of the description on
the tagged gambrel); ten 3.14 m bays with a glazing bar at each half bay, transoms at 2.6 and 5.0 m, eight gable columns;
the grey steel and the dark door portals; a 0.25 m concrete sill; the two bands of frosted safety dots at 1.0 and 1.5 m
on the panes within reach. Entrances: both are four-panel sliding doors with the middle two panels slid open (the
sources say only "sliding doors"). One is in the south gable, centred, where the mapped footway ring w329416212 comes
within 1.6 m of the wall (clear opening 1.8 m); one is in the west wall, in the bay south of the middle, onto the
mapped pedestrian area w329416215, taken to be the Art Plaza (clear opening 1.6 m). Their exact places, the entrance
mats, the lit strip under each door head and the 2.4 m of paving from the mapped paths to the thresholds are estimates.
The east wall (Space Needle side) has no door. The crowd walks door to door through the hall on a route joined to
w329416212 and w329416215.

**Estimates**: MoPOP's bulge (≤ 6 %), crown profile, 1.6 m lean, shingle size, metal sheen / iridescence and the 18 %
toning of the tagged colours toward polished metal; the A-frames' inner end (copied from the east part); the lettering's
face, its dark green colour and 26 m width; wood fill density
(1 / 30 m², ≥ 3.5 m apart), the bed's shrub density and tree sizes. International Fountain micro-shooter and floodlight ring radii, the show rhythm (90 s show, 60 s still),
the 6 m asphalt apron; the Iliad's split into legs and top, tube lengths and angles; the station canopy's rise and rib
spacing; MoPOP height at the highest lobes ≈ 26–30 m; monorail beam ≈ 6–8 m overhead. Pacific Science Center has no
height tag (generic volume) and its arches have no OSM object.

**Not modelled**: the Acrobat Constellation (n3211770205: three figures 21–25 ft on poles, mapped as one node, pole
positions unknown); Chihuly's EXHIBITION ENTRANCE / bookstore signs and planted wall, and any CHIHULY GARDEN AND GLASS
name sign (no open source places one; none is drawn at the Glasshouse); the doorway from the Galleries into the
Glasshouse's north gable (the Galleries have no interior).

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

**The Troll's activities: what is real and what is the game's** (`scenes/troll-activities.js`):
- Real (Wikipedia, Fremont_Troll, read 2026-12): four artists, 1990; he clutches an actual Volkswagen Beetle with a
  California licence plate; "originally, the car held a time capsule, including a plaster bust of Elvis Presley, which
  was stolen when the sculpture was vandalized". The article records climbing only through a game that shows it.
- From the owner's brief, with the sources it names (Atlas Obscura, HMdb marker 168327, MyNorthwest; not reachable from
  the session that wrote this, so not re-read): visitors climb the hand, arm, shoulder and head and try to pry out
  the hubcap eye; 31 October is his birthday ("Troll-o-ween").
- The game's fantasy, approved by the owner: the Troll moves (eyelid, shrug, dust, tightening fingers, lifting the
  car, drumming, offering his hand, the eye following a visitor, fingers closing round someone in his palm). None of
  it is a claim about the sculpture.
- Estimates and inventions: the climbing route and its twelve holds (the nubs and scuffs are drawn so that the route
  reads; the real concrete has no marked holds); the Beetle's cabin (seat, broken wheel, horn button, dash, half a
  roof: a guess at a wreck, the real car is filled and encased); what is in the glovebox (a tin, a cassette, a
  postcard marked 1990: invented, no brand or cover). The glovebox line calls the time capsule a legend, as the
  owner asked, and says its contents are the game's.
- **Documented exception to the "nothing invented" rule, dated**: on 31 October (the visit's date) the Troll wears a
  striped party hat and the visitors pointed hats; pumpkins stand on the plaza from 24 October to 2 November. No
  record of what the real party looks like was used; hats and pumpkins are generic, with no sign, name or price.

**Not compared**: the Troll itself (the nearest official panorama is on the deck), the fences behind it, the Troll Eye
Apartments sign. The knoll's east bank is wooded in Street View; the scene has lawn with scattered trees.
