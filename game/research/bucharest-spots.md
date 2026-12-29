# Bucharest tourist spots (research dossier)

What the Bucharest spot scenes model, from which sources, what is a documented exception to OSM, what is estimated and
what was not compared.

The scene specs are machine-readable in [`bucharest-spots.json`](bucharest-spots.json): `ranking` (method, evidence per
spot, places considered and not selected, caveats, source key), `dialogue_general` (persona library, pedestrian lines,
`culture_notes`) and `spots[]` (footprint, `walk_extent`, structures with OSM ids and dimensions, ground, vegetation,
furniture, lighting, backdrop, crowd, sounds, plaques with sources, interaction, postcard pose, season, copyright note,
colour samples, refs, dialogue) and `conventions` (units, `*_hex`, `*_est`). Those fields are not repeated here.
Reference images: [`refs/buc-spots/`](refs/LICENSES.md).

## Sources and conventions

- **OSM decides** position, outline and class (ODbL, © OpenStreetMap contributors): OSM API 0.6 and Overpass reads of
  2026-11-12/13, else the scene extracts of 2026-11-07.
- **Street View**: official Google panoramas were looked at beside game renders from the same position and bearing, as a
  visual reference only; nothing was stored, traced or measured. What a panorama shows and OSM does not map is listed per
  scene as a documented exception or an estimate. User photospheres: position and heading unreliable.
- **No freedom of panorama in Romania.** Photos of recent works (the Parliament, the 2015 Carusel interior, the Memorial of
  Rebirth, the National Cathedral, sculptures) are modelling reference only, never textures. Sculptures are drawn as size
  class and material, not reproduced.
- Colours (`*_hex`) are judged albedos from photos under varying light; paving patterns (fan setts at Stavropoleos,
  Lipscani cobbles) are photo-derived, not surveyed. Ranking caveats: `ranking.caveats`.
- Dialogue: Romanian for locals with an English translation, tourists in their own language; tourist origins from the
  Visit Bucharest 2024 study. Lines stay factual about 1989 and Ceaușescu, Vlad Țepeș is a national figure (Dracula only as
  souvenir patter), no ethnic jokes, never confuse Romanians with Roma (full notes: `dialogue_general.culture_notes`).

## Rules shared by the Bucharest scenes

- **Shopfront evidence** (`spots/buc.js` `bucBackdrop`, `shopfrontKinds`). `spots/osm.js` (hash-locked for the Seattle
  context pack) glazes the whole ground-floor ring of every urban `building=yes` over 7 m. The Bucharest backdrop gives such
  a building a neutral kind unless there is evidence: a mapped front business (shop, craft, street-front amenity) inside or
  within 3 m of the outline, or an outline within 22 m of a trunk / primary / secondary centre line. The 22 m part is a
  rule of thumb from panoramas (Calea 13 Septembrie blocks have commercial ground floors OSM does not map; the palace 25.6 m
  behind Calea Victoriei at the Memorial of Rebirth and Piața Revoluției 1 have none). Blocks of flats with mapped shops
  (Bd. Unirii 1–11) stay without a shopfront because osm.js would glaze their courtyard sides too (C. A. Rosetti courtyard
  gate panorama); a front-only shopfront would have to live outside osm.js. Old Town opts out (`shopEvidence: false`).
- **Name boards.** Mapped named venues get a board on their own building; names are the OSM names, colours procedural.
  Closed venues (OSM `disused:` / lifecycle tags) get none. Strip clubs, massage parlours and erotic shops (17 adult-venue
  POIs in Old Town) stay unsigned by design, although Street View shows their lit signs. The north scene (Arcul)
  builds with `urban: false`: no shopfronts (villas, embassies, museum and park
  buildings behind walls and trees); named businesses / embassies / museums get a plain board on the façade facing the
  nearest mapped way, slid and narrowed so it never hangs past a corner (`scenes/buc-green.js` `businessSigns`,
  `boardOnWall`).
- **OSM barriers** (`spots/buc-barriers.js` `osmBarriers`): mapped walls, fences, hedges, retaining / city walls and
  `area=yes` walls (plinths, piers) within 60–120 m of the walk extents; `height` / `min_height` where tagged (a fence with
  `min_height` stands on a plinth). Openings where a mapped footway or street crosses and at mapped gates; skipped where the
  scene has its own railing / wall / hedge within 1.2 m, inside hero exclusions and inside building outlines. Untagged
  heights are estimates (`DEFAULT_H`: wall 1.8, fence 1.5, hedge 1.1, retaining wall 1.0, city wall 3.0 m).
- **Unnamed mapped places** (`spots/buc-places.js` `osmPlaces`): waterfalls as small stone cascades, viewpoints as "look out"
  points, playgrounds as swing frame + slide + sand box clear of mapped ways and buildings, `furniture.gate` nodes as stone
  piers with an open iron double gate, point-mapped households as a peasant house turned along the nearest lane.
  Estimates: waterfalls 1.6 m high × 2.4 m wide, playground equipment and layout (OSM maps only the point), gates 3.6 m wide
  with 2.4 m piers, node houses 8 × 5.5 m.
- **Trees.** Mapped OSM trees carry heights (5–36 m) and size the crowns; generated street trees are dropped within 16 m of
  a mapped tree. OSM maps the park polygons of the north scenes but almost no trees: `buc-green.js` `parkWoods` fills mapped
  `leisure=park|garden`, `landuse=forest`, `natural=wood` (and, thinner, garden land between buildings) with a deterministic
  scatter clear of every mapped way, building, pitch, playground, fountain, statue and water body; counts and positions are
  estimates. `dropMedianTrees` removes generated trees between two mapped one-way carriageways, on mapped
  `area_highway=traffic_island` or ringed by carriageway. Far trees are chunk-culled with a low crown (`farCanopy`).
- **Interiors** (Carusel, the Freddo room, the hidden bar) are declared roofed volumes (`spots/precip-shelter.js`
  `declareInterior`): no rain or snow inside, interior floors never take the snow tint, and from inside the first 30 m of
  each view ray stay clear while the weather fog acts beyond (the street seen through the Carusel door keeps its fog).
- **Data.** Scene data is built by `game/src/spots/tools/build-data.mjs` from `fetch-buc.mjs` extracts (box = research
  footprint + 260 m, `bboxOf`). A rebuild keeps unnamed viewpoint / playground / waterfall nodes, named building nodes, named
  office / embassy outline ways, `barrier=gate` nodes (not disused) as `furniture.gate`, and the tags `min_height`,
  `description`, `start_date`, `bridge:structure`, `bridge:support`. Live-OSM additions between rebuilds:
  `tools/spots/append-osm-features.mjs` (SHA-256 of the raw API replies in each scene's `osmAppend.runs[].inputs`) and
  `tools/spots/enrich-osm-tags.mjs`. A research `walk_extent` sets the walkable extent instead of the footprint (the
  footprint still sets the extract box).

## Palace of the Parliament and People's Salvation Cathedral (scene `buc-parliament`)

### Palace of the Parliament & Piața Constituției (`palace-parliament`)

- **Modelled (OSM):** Palatul Parlamentului r2230391: 270 × 240 m, 84 m (en wiki) / 86 m above ground (ro wiki), 9 levels
  above and 9 below ground, 92 m deep; OSM `height=29` is only the eave of the outer wings. Piața Constituției w219710325
  (236 × 103 m), a paid car park most of the year, cleared for events (panorama July 2019: matches). Clock "București 1459"
  n6049432585. Bd. Unirii fountains n10936684801–811, n10936684660–668, basins w1177217420 / w1177217423 in the median
  (match). Curved 9-storey blocks on Bd. Libertății w41474365, w207162869 (268 m). Visitor entrance on the north side
  (Str. Izvor 2-4 / Bd. Națiunile Unite). Senate gardens r19749443 (in the data as r19749443_0 / _1).
- **Hill (estimate).** From Bd. Libertății the lawns climb behind a tall retaining wall and the palace base stands above
  the fence line. Raw EU-DEM v1.1 on the axis: about +8 m at 40 m and +15 m at 60–80 m behind the fence. Scene levels:
  platform +16 m over the square, lawns 5.5→8, 10.5→12.5 and 15→16 m between the mapped retaining walls w1444650056 /
  w1444650060 / w1444650053. The platform is clipped to the mapped wall ring; Calea 13 Septembrie and Bd. Națiunile Unite
  keep the DEM and the lawn banks up behind the wall (bank width estimated). EU-DEM / SRTM / ASTER are surface models (palace
  and trees mask the ground): settled only by a ground survey or LiDAR.
- **Perimeter wall** w94522653 (`barrier=wall`, 13 gate nodes; `scenes/buc-walls.js`): a solid cream stone wall a little
  over head height (about 2.2 m on a base course), relief panels between square piers with pyramid caps about every 8 m,
  closed iron gates at the mapped gate nodes (13 Septembrie, Izvor); short wrought-iron grilles between the piers on
  Bd. Libertății; on Bd. Națiunile Unite the piers carry an iron grille on a low base course. Height, bay and gate width
  are estimates.
- **Flags:** three masts right in front of the portico, about as tall as its columns: the tricolour between the EU and
  NATO flags.
- **Bd. Unirii head:** mapped tree rows (107 north, 145 south between scene x 150 and 330 m) and brick alleys between
  shoulder-high clipped hedges (panoramas May 2025). The hedges are not mapped: offset 2.4 m from the alley centre line and
  height 1.25 m are estimates.
- **Calea 13 Septembrie:** mapped limes and chestnuts are 5–12 m, so the cathedral shows from the street as in the May 2025
  panoramas. The blocks have commercial ground floors OSM does not map (panoramas 7vLdZnH1rb0pRqmlF8cOTQ,
  HruNm9PDoDAxhtpKreQ8hw, 2024). 25 name signs from live OSM on Bd. Unirii / Calea 13 Septembrie.
- **Parcul Izvor** w14262324: all 308 mapped trees kept (far canopy beyond the nearest 1,400); fence w178307163 low and dark
  green (height estimated). Garages block w393036569 (`building=garages`): one storey.
- **Panoramas used:** Bd. Libertății (May 2025, about 44.42744, 26.09073), Calea 13 Septembrie at the cathedral (44.42471,
  26.08879, Aug 2024), Strada Izvor 86 (44.42951, 26.08152), Bd. Națiunile Unite at the visitors' gate (44.43034,
  26.08874). The north / west palace faces seen from Națiunile Unite match in tiers and colour; façade detail is generic.
- **Not compared:** the palace's south face and the Senate gardens' look (no panorama resolved on Bd. Libertății south,
  Calea 13 Septembrie west or Izvor west).
- **Copyright:** the architect's heirs have claimed a 2 % royalty for commercial use of images of the building;
  non-commercial use is described as unrestricted (en wiki). Keep the game non-commercial; no palace photos as textures.
- **A local would notice if wrong:** the square is huge, open setts / parked cars, no trees or lawn; cream / ivory stone
  with dozens of identical arched windows per tier, not grey concrete; embroidered-looking flower parterre and conical
  clipped thujas in the front garden; the curved blocks have an arcaded top storey; the Unirii fountains start where the
  square ends, axial with the palace centre; gendarmes at the gates.
- **Documented exception (Christmas market):** OSM maps no market on Piața Constituției, because it is temporary. From 27
  November to 27 December the scene adds sixteen wooden huts in two rows and a 30 m tree on the north-east part of the
  square, which is empty setts in OSM and in the aerial image; no source object is moved or removed. Dates, hours,
  wooden stalls, mulled wine and the tree's height come from the official programme ([activities.md](activities.md));
  the number of huts drawn (16 of 133), their plan, the tree's position and its look are estimates, and the huts carry
  no names, signs or prices. Outside those dates nothing of it exists in the scene.
- **Bike stand.** OSM maps two I'Velo docking stations in the scene: n11064727155 (Bd. Libertății 14, branch "Ministerul
  Mediului", capacity 10) and n11064727154 (Strada Izvor 2-4, branch "Palatul Parlamentului", capacity 20). The visit's
  stand is built at n11064727155, about 250 m from the arrival. The direction of its row and the six bikes shown are
  estimates. n11064727154 has no walking route from the square in the scene and is not built.

### People's Salvation Cathedral (area record `peoples-salvation-cathedral`, no arrival)

- **Modelled (OSM):** Catedrala Națională w232332568: 120.7 × 70.9 m, 127 m (133 m to the cross), bell tower 86 m over the
  west portal, long axis 95°. Piazza r16698908 (pedestrian area, 13,270 m² in OSM; 11,600 m² and 23,000 people per en
  wiki), retaining walls w1223607030–35, chapel w224624283, Casa Academiei r2230394. Parcul Catedralei w393036564
  (`landuse=construction`) is drawn as plain ground.
- **Not compared:** no official panorama on the piazza or within 217 m of Parcul Catedralei, so the precinct is not
  compared up close.
- **Copyright:** recent architecture, reference only.
- **A local would notice if wrong:** white stone with many gilded ribbed domes, the central one huge and gold; bell tower
  over the west portal; wide open stone piazza; 9–11 storey 1980s blocks along Calea 13 Septembrie; the Parliament right
  next to it on the north.

## Old Town and south Calea Victoriei (scene `buc-old-town`)

Visit `old-town-lipscani`; `stavropoleos-cec` is an area record of the scene, not an arrival. Walkable: the research
`walk_extent` of each area (Lipscani 28–71 and
upper Smârdan; Strada Stavropoleos from the church to Caru' cu Bere), `OLD_TOWN_FOCUS` in
`scenes/old-town-nightlife.js`. Everything else is the source streets and buildings as scenery. Façades not trimmed by the scene follow the Bucharest rules (19th-century
stucco fronts below 7 storeys).

### Streets

Per-street venue lists (every OSM venue within 18 m with terrace flag, hours, position, plus listed buildings):
[`old-town-streets.json`](old-town-streets.json). History from ro / en Wikipedia (Strada Lipscani, Gabroveni, Șelari,
Covaci, Smârdan, Franceză articles; Hanul cu Tei, Hanul lui Manuc, Curtea Veche).

- **Lipscani** (about 1 km in OSM, Calea Victoriei to Calea Moșilor): named after merchants of goods from Leipzig (Lipsca);
  eclectic late-19th / early-20th-c. fronts; restored and repaved in the early 2010s, when medieval inn ruins were found.
  Banca Berliner Gesellschaft (1910–13), Hanul Gabroveni (1739, ARCUB), Hanul cu Tei, Cărturești Carusel (no. 55), the
  National Bank old palace on the south side between Smârdan and Doamnei.
- **Gabroveni** (220 m, Șelari to Bd. I.C. Brătianu): Gabrovo knife merchants; Caragiale's beer hall of 1893; the whole
  street is a listed ensemble (LMI B-II-a-B-18798).
- **Șelari** (260 m, Lipscani to Splaiul): saddlers; nos. 20–22 listed (B-II-m-B-19749).
- **Covaci** (210 m, Șelari to Sf. Anton, setts): "smith"; Cafeneaua Veche (listed B-II-m-B-18510, "the oldest attested
  café in Bucharest") and Taverna Covaci, next to where mici were invented; "Strada Nouă" until 1852; setting of Mateiu
  Caragiale's "Craii de Curtea-Veche".
- **Smârdan** (370 m arc, Doamnei to Șelari): Ulița Nemților, documented 1672, renamed 1878; 19th-c. Hotel Brenner / Hotel
  d'Europe; at no. 39 (Hotel Concordia) the National Party decided on 23 January 1859 to elect Cuza in both principalities;
  former Banca Agricolă, Van Gogh Café, the old National Bank wing.
- **Franceză** (526 m, Piața Unirii side to Calea Victoriei): probably the oldest street on its medieval line; the 1847
  fire started here; listed ensemble B-II-a-B-18765 (listed houses at nos. 2–4, 8, 9, 11–14, 16–18, 20, 28, 30–32, 34, 36,
  40, 42, 44, 48); Curtea Veche church at no. 33, Hanul lui Manuc at no. 62.
- Look: 1–3-storey eclectic / neoclassical fronts with cornices, wrought-iron balconies, arched ground-floor shop openings;
  shared-surface grey cobbles without kerbs; continuous terraces with awnings, lanterns and festoons (panoramas May 2025 on
  Lipscani and Smârdan). Awning colours, terrace sizes, per-building façade colours, string-light positions and lamp models
  are estimates.

### Old Town heroes (`old-town-lipscani`)

- **Cărturești Carusel** w658009149 (shop n3355049764): 27.4 × 13.4 m, narrow front on Lipscani, six levels with the
  white atrium; an 1860 bank building, bookshop since 2015. Interior (2015 redesign) is copyrighted: reference only.
- **Hanul lui Manuc** r19803024 (70.6 × 61.8 m, two storeys, white plaster, long dark roof, "HANUL MANUC"): matches from
  Bd. Coposu and Str. Franceză. Built 1806–08 by Manuc Bei (1812 Treaty of Bucharest); four wings with two tiers of
  galleries (arcaded ground floor, wooden balustraded gallery above) round the courtyard, a grand staircase under a kiosk
  with a pointed roof; historically 15 vaulted cellars, 23 shops, 107 rooms; restored 2012 (LMI B-II-m-A-18788).
- **Curtea Veche** ruins w658220894 (67.8 × 42.3 m) and the Buna Vestire church w150803286 (1559; single tower, fine brick /
  plaster banding; blind arcade and windows generic). **Owner decision:** the game shows the open ruins, the monument's
  lasting state. The latest official panorama (2022-10, Str. Franceză) shows them under a temporary roof behind site
  fencing; the 2026 state is unknown.
- **Hanul cu Tei** r19931391 (1833, passage Lipscani 63–65 → Blănari 14; passage way w658009190) and **Pasajul Gabroveni**
  w304275386. Hanul cu Tei, built by Anastasie Hagi Gheorghe Polizu and Ștefan Popovici, is the only Bucharest inn kept in
  its original form: a 75 m north–south passage of shops over vaulted cellars, ornamented iron gates at both ends, the
  monogram "A.P." / "S.P." at the Blănari end and "1833" over the entrance; today galleries and a cellar bar. Documented exception: two storeys with deep timber eaves round the outer walls and the passage (2022-10
  panorama), while the data keeps OSM's `building:levels=4`. Eave depth and colour estimated; the shops' iron shutters are
  not drawn. Passage venues Mom Art (n10775260927) and Cele Trei Grații (n10775962190) get boards.
- **Ruinele Hanului Șerban Vodă** n6164079116 (part w658220780; inn of 1683–85, dug up 2007): a low walk-on glass cover
  over the cellars; frame layout estimated.
- **National Bank**, old palace w1210146218 and new palace w1210147193: no OSM height or colour; pale limestone, 4 / 6
  storeys (estimates). Lipscani front (2022-10 panorama): no shopfront, a 7-step stair, planted beds behind a spear-top
  railing, and a façade skin with rusticated ground floor and round-arched windows, pedimented windows between paired
  pilasters, a dentilled top storey, cornice and balustrade (`scenes/ot-fronts.js` `bnrLipscani`). Bay width, storey
  heights and balustrade height are estimates; the Doamnei side (colonnade) has no official panorama and stays generic; the
  conifers in the Lipscani beds are not in OSM and not added.
- **Businesses:** node n1731040985 is "Mojo Music Club" on the OSM API (an Overpass mirror returned an older "Mao Pub").
  Appended from live OSM: Gelateria La Romania dal 1947 n14360710671, Pizza al taglio
  n14360710672 (Lipscani 76, panorama `5US26vfoz6vYXxqBYx39Fg`), Class shoes n14360710673. Closed for good per Google Maps (2026-11-11) but still in OSM, so their signs stay until OSM changes:
  Coffee & Travel (Lipscani 52), Ted's Coffee Co. (Lipscani 79), CLATeatARIE (Lipscani 20), Uau Gelato (Gabroveni 1-3).
- The plaques "Lipscani = Leipzig" and "Guild streets" stand on Lipscani.
- **A local would notice if wrong:** every ground floor a bar with a terrace pergola; black cast-iron lantern lamps, not LED
  poles; Carusel pure white and curving inside behind an ordinary 19th-c. front; Vlad Țepeș bust at Curtea Veche and
  Dracula-magnet stalls; overhead cables and AC units; uneven 2–5-storey heights.

### Things to do by day and night

Three activities are offered (`scenes/old-town-activities.js`, `scenes/old-town-nightlife.js`; achievements `lm-<key>`).
Each stands at a real OSM place inside the visit area; no kiosk, sign or terrace is added.

| Activity (key) | Place | Open in game | Source and what is estimated |
| --- | --- | --- | --- |
| `caru-mici` | Caru' cu Bere terrace, Str. Stavropoleos 5 (n916075216, `outdoor_seating=yes`; building w1456401783) | always | OSM has no `opening_hours` for the place, so the game shows none and the table is free at any hour. Brewery business from 1879, present building 1899 (en.wikipedia Caru'_cu_Bere, carucubere.ro/en/history). carucubere.ro lists its own grilled minced-meat rolls and its own beer; the current menu was not read, so the game states no menu item, portion or price as the restaurant's: the order (four mici, mustard, bread, a halbă) is the usual beer-hall order. The waiter, his lines, the neighbour who answers the toast and the plate and mug models are fictional / generic. The table is the westmost OSM terrace table, kept free of seated guests |
| `carusel-book` | Cărturești Carusel, Lipscani 55 (n3355049764; building w658009149) | always | OSM has no `opening_hours`; none is shown. The bookseller is fictional. The three books are real and out of copyright: I. L. Caragiale, "Momente și schițe" (1901); Mihai Eminescu, "Poezii" (1883); Ion Creangă, "Amintiri din copilărie" (from 1881). The covers are plain typographic ones drawn for the game, no real edition. The shop's real sections are not known: the shelf is one of six gallery walls of the modelled atrium, named by storey and side only |
| `freddo-dance` | Freddo, Smârdan 24 (below) | 22:00–05:00 | A rhythm game: the regular who leads, his lines, the four moves, the 40-bar chart, the circle of guests and the crowd-energy meter are fictional. The chart is written on the beat grid of the game's own club track (126 BPM, 8-bar loop); nothing in it describes a real night, dance or playlist at the venue |

Kept in the scene, not offered and not counted: the Mojo Music Club karaoke door (Lipscani 69, n1731040985,
`karaoke=yes`; 21:00–03:00: karaoke nightly from 21:00 per In Your Pocket and bucharest.ro, undated; end not found, the
game stops at 03:00; tune "Lipscani refrain", 2026, original, CC0-1.0), the hidden-bar secrets and the Freddo shot that
leads to one of them. The busker on Lipscani is ambience only (thinly documented: a Lipscani singer filmed with
Coldplay, June 2024, antena3.ro; guitar case and hours are estimates).

- **Freddo** (Smârdan 24; OSM n1416523788 in w657568283; freddo.ro checked 2026-11-09): the source building and entrance;
  the interior is estimated. **Owner decision:** by day Freddo is visibly closed with "opens 22:00"; the game's
  Freddo is its club night, 22:00–05:00; the bar's published daytime hours (10:00) are not modelled. Club music
  (`spots/club-music.js`, "Lipscani after dark", 2026) is an original procedural composition, CC0-1.0: no samples,
  quotations, recordings or known melodies.

### Stavropoleos, Caru' cu Bere, CEC Palace and the History Museum (area record `stavropoleos-cec`)

- **Stavropoleos church** w78444014 (1724; 17.9 × 13.8 m, about 18 m high, est.): ochre plaster under dark timber-shingle
  roofs (panoramas Str. Stavropoleos 44.43189, 26.09864 and 26.09812); frieze colours estimated. The churchyard boundary is
  OSM's plinths and piers (w657432484, w1181448687–698) with the fences on them (w1181448722–730, `min_height` 0.5,
  `height` 1.8), on the street and west sides only.
- **Caru' cu Bere** w1456401783 (OSM `building=yes` only; POI n916075216): steep slate roof with a gabled centre and a slim
  corner spire, "CARU' CU BERE" over the door. Roof rise, gable and spire sizes estimated; bay balconies and terrace
  parasols not modelled. The terrace (position and furniture from OSM `outdoor_seating`) is not compared with a panorama.
- **CEC Palace** w973712798 (60.5 × 45.2 m, landmark model). The 162 mapped parts carry the domes as stepped flat rings
  (`roof:shape=dome` / `onion` unsupported), so dome shells sit over the mapped steps: central r 8.4 m from 24.6 m (the
  lantern w657898053 rises to 37.5 m above it), four corner domes r 4.5 m from 25.2 m; radii and rises are estimates inside
  the mapped totals. Garden boundary w657976539 / w657976540: a turquoise railing on a stone kerb with the mapped gates
  (heights estimated). In this scene the stone is warmed (red +4 %, green +1.5 %, blue −7 %, an estimate) toward the warm
  cream limestone of the 2023-08 panoramas; the landmark source colours and the driving world are unchanged. OSM maps the
  garden trees as 5 m Prunus persica while the 2023 panorama shows mature 12–18 m trees; OSM's trees are kept.
- **National History Museum** (Palatul Poștelor) r19919941 (`landmarks/bucharest-centre.js` `bMNIR`): colonnade, steps, lettering; the two
  end pavilions on Calea Victoriei carry domes (r 4.7 m, estimate) over a low hip base; the 10 OSM flagpoles. Invented
  street trees in front of both palaces are removed (OSM trees kept) and the landuse grass is paved.
- **Pasajul Macca–Vilacrosse** (w108817126, w108817130, w657742193, w108817132, w657740097, w657740103; OSM `tunnel=yes`,
  `layer=-1`, `covered=arcade`; not walkable): Eugeniu Carada portal (arch, iron-and-glass fanlight, stone surround); block
  r19924112 three storeys per panorama. Documented exception: the Calea Victoriei end of the Macca arm (w108817132) is
  mapped open but covered in the 2023-08 panorama, so it has a pitched iron-and-glass roof between the mapped walls
  (`ot-fronts.js` `maccaGlassRoof`; height 1 m under the lower flanking eaves, at most 10.5 m, 1.4 m rise, 2 m ribs:
  estimates). The Vilacrosse end (w657740097) runs on the shared wall of r19924111 / r19924112 with no gap to roof: as mapped.
- **Panoramas used:** Calea Victoriei 2023-08 (44.43181, 26.09704; 44.43137, 26.09688; 44.43238, 26.09701), Lipscani at the
  BNR 2022-10 (44.43216, 26.09936 / 26.09985), Eugeniu Carada 2022-10 (44.43299, 26.09897), Bd. Corneliu Coposu (44.42903,
  26.10212).
- **History Museum, known differences:** (1) from 44.4319, 26.097074 heading 150 the real view shows the south pavilion dome above the
  colonnade; in the game the line to the dome (top 32.2 m, 90 m away) crosses the portico attic, which projects about 8 m
  in front of the pavilions with its top at 20.3 m. The real projection, column height and attic height are not measured
  (OSM maps the outline only). (2) The model's 3 m podium has four steps protruding 1.1 m; the 2023-08 panoramas show broad
  steps rising from the forecourt. Podium height and stair depth unmeasured, no steps in OSM; the model stays as it is
  without a measurement.
- **A local would notice if wrong:** Stavropoleos is tiny and hemmed in by taller buildings; carved stone columns and
  painted medallions; setts in fan arcs with light slab bands; Caru' cu Bere usually has a queue; CEC glass dome plus four
  corner domes; the naked bronze Trajan on the History Museum steps.

## Arcul de Triumf (`arcul-de-triumf`)

- **Iolanda Balaș-Söter athletics ground.** The [main grandstand](https://www.openstreetmap.org/way/860317045)
  stands west of the [running track](https://www.openstreetmap.org/relation/11767145) in the
  [sports ground](https://www.openstreetmap.org/way/23554303). Its OSM outline and
  15 m height bound the model. [Digi Sport’s 2021 gallery](https://www.digisport.ro/galerie-foto/1/atletism/cum-arata-tribuna-fantoma-de-5-milioane-e-din-complexul-iolanda-balas-pe-care-muncitorii-au-abandonat-o-de-11-ani-1050103)
  shows the vertical frames, silver panelling and recessed ground floor facing Bd. Mărăști.
  The [2023 track view](https://www.digisport.ro/special/cum-arata-in-prezent-tribuna-fantoma-de-5-milioane-de-euro-din-bucuresti-din-bijuteria-promisa-a-ajuns-o-ruina-2550739)
  shows uncovered concrete treads, the upper glazing and open trusses below the projecting roof.
  The two ten-row terraces, access aisle, bay spacing, truss count, roof slope and finishes are estimates.
  The model is a backdrop with one solid collision boundary around the mapped footprint.
  The [Romanian Athletics Federation inventory, p. 22](https://bmrc2020.fra.ro/images/documente/Plan%20Strategic%20FRA%202023-2032.pdf#page=22)
  lists eight lanes on the 400 m circuit. The red surface follows the mapped ring. The
  [World Athletics rule 14.4](https://worldathletics.org/download/download?filename=e7faf2e8-0385-4686-bbd0-acdb5d958e8f.pdf)
  nominal 1.22 m lanes with 5 cm white lines are fitted to the space between the two OSM edges.
  The north bend narrows slightly. The polygonal lap length is approximate.
- **Modelled (OSM):** the arch w217851530 (27 m on a 25 × 11.5 m base, opening 11 × 9.5 m, long axis 69.7°, passage along
  Kiseleff at 160°), roof w1191615181, passage w1191738378; landmark model `landmarks/bucharest-civic.js` `bArcul`.
- **Inscriptions:** from Romanian Wikipedia, "Arcul de Triumf din București", section "Arhitectura monumentului" (accessed
  2026-11-13; no footnote): south "DUPĂ SECOLE DE SUFERINȚE … CU AJUTORUL ÎNTREGII NAȚIUNI ȘI GÂNDUL REGINEI MARIA", north
  "LIBERATOR DE NEAM … DUPĂ ÎNCORONAREA LA ALBA-IULIA", east "GLORIE CELOR CE PRIN LUMINA MINTEI ȘI PUTEREA SUFLETULUI AU
  PREGĂTIT UNITATEA NAȚIONALĂ", west "GLORIE CELOR CE PRIN VITEJIA ȘI PRIN JERTFA LOR DE SÂNGE AU ÎNFĂPTUIT UNITATEA
  NAȚIONALĂ" (full wording in `scenes/arcul-de-triumf.js` `INSCRIPTIONS` and the landmark). Carved five lines per long face,
  three per short face; the line breaks are not in the source (balanced by length).
- **The crossing** (`arcul-crossing`). Real (OSM): footway w1186890185 from the park side (34.6, -101.6) over the slip
  lane w202755007 and the Prezan entry w12823585 (one stretch of asphalt, no refuge between them), the splitter
  island, then the circular way w1110051056 to the island; `highway=traffic_signals` nodes at (35.4, -87.4) on
  Bd. Mareșal Prezan and (-0.6, -91.1) on the circular way, where the cars stop. Estimates: the two-stage plan (4 s
  all-red, 16 s green, 4 s flashing per stage, one stage at a time; after dark it runs 1.25 times faster, which still
  leaves green enough to walk the 17 m stage); the pedestrian heads (two 300 mm lenses, a standing man over a walking
  man, on a 2.3 m pole beside the walk at both kerbs of each stage, each facing the walker on the opposite kerb) and the
  glare drawn round a lit lens, larger than a real lens so the state reads across a carriageway by day; 1.4 m/s as the
  walking pace that decides whether the green left is enough to get over. No zebra is painted (the footway carries no
  crossing tag): the standing mark, the stop bar, the refuge ring and the line on the ground are the game's guidance
  for the activity, shown only while it runs, not road markings. One estimated park tree within 3.5 m of the mapped
  footway is left out (its trunk stood on the kerb in front of the signal); the mapped trees stay. The Prezan traffic
  lane follows the mapped one-way chain. Written for the game: seven locals, the driver and all lines
  (`CROSSING_LINES`, `scenes/arcul-activities.js`), and what the guide of a tour says at the lights
  (`GUIDE_CROSSING`); "de când era Arcul de lemn" refers to the 1922 arch of wood and plaster, as in the visit's
  dialogue (`game/data/spots/arcul-de-triumf.json`). The visit has no bike stand, so nobody arrives at the lights on
  a rented bike.
- **Sus pe Arc** (`arc-terrace-view`). Real: a stair inside the arch leads to the terrace on top (Romanian Wikipedia,
  "Arcul de Triumf din București"). When it is open is not settled: Wikipedia says special occasions such as
  1 December, the OSM node carries regular opening hours; the game offers the climb at every hour and shows no
  hours, price or interior. Estimates: where the attendant stands (in the passage), the eye point (1.65 m above the
  27 m roof, north-west of the mapped flagpole), a 13 s climb. No telescope is modelled on the terrace: the visitor
  is handed binoculars. Places to find, each a named object of OSM aimed at by its coordinates: Stadionul Arcul de
  Triumf (w860306171), Parcul Regele Mihai I (Herăstrău) (w88337000), Muzeul Național al Satului Dimitrie Gusti
  (w29701978), Biserica Cașin (w88120970) from the visit's data; Casa Presei Libere (r15922160, 1.7 km north, the
  game's landmark model on its anchor), Lacul Herăstrău (r1130828, the part of its shore within 1.5 km) and the
  tallest named building of the far context (Sky Tower, w219622660, 137 m, 2.4 km north-east) from the far context.
  Written for the game: the attendant and the lines (`TERRACE_LINES`), and the orientation table a step from
  the eye point towards the middle of the roof (no such table is documented on the real terrace; its rays are the
  real bearings).
- **Far context (`game/data/spots/arcul-de-triumf-far.json.gz`):** OSM via Overpass, 3 km around the visit's origin
  (44.46632, 26.0785): 15,340 buildings (332 with a height tag, 2,981 with levels), 1,556 primary to tertiary road
  ways, 378 railway ways, 7 water areas (Lacul Herăstrău, Floreasca, Tei, Băneasa, Dâmbovița), 486 green areas.
  Left out: buildings the visit already has, buildings under 25 m² (under 90 m² beyond 1.4 km), inner rings
  (courtyards, islands: Insula Trandafirilor is drawn by its own park polygon), building parts, minor streets.
  Estimates in `far-context.js`: the height of a building with neither tag (2 to 5 storeys by footprint area: an
  untagged tower block reads too low), wall and roof colours, road widths without a lane tag, the crowns in the
  mapped parks and woods (one per 420 m², none where the visit plants its own), the lights at night, the haze
  (`env.edgeM` 8 km: about half the contrast left at 2 km, a fifth at 3 km).
- **Not built:** the 1 December parade (no parade route, stands or timetable in OSM and no sourced programme in this
  dossier).
- **Approaches:** splitter islands and the strips between carriageways are open (signals, paving, low grass): generated
  trees there are removed; the five mapped trees on the east side stay. Both sides of Kiseleff are closed mature woodland
  (estimated canopy).
- **Lamps:** Kiseleff has light grey poles with one curved arm and a disc head (single-arm style, light grey). The
  roundabout has tall multi-head masts: eight on the outer verge (`extras.arcMasts`, seven clear of the approach
  carriageways). Count, 16 m height, four heads and the verge offset (kerb + 2.2 m) are estimates; OSM maps no lamp there.
- **Panoramas used:** the arch from the south (44.466984, 26.078359; 44.46641, 26.07847), north (44.467656, 26.077879;
  44.46790, 26.07779), east (44.467132, 26.078782), Kiseleff south of the arch (44.466061, 26.078638).
- **Not compared:** the park edges; villas and embassies keep generic façades (no comparison per villa).
- **A local would notice if wrong:** it stands in a busy roundabout reached by signalised crossings; light granite with long
  carved inscriptions on all four attic faces; bronze medallions of Ferdinand and Maria on the south face; terrace open in
  season.

## Cișmigiu Gardens (`cismigiu`)

- **Modelled (OSM):** Lacul Cișmigiu w16292044 (410 × 140 m, 19,500 m², depth 1.5 m estimated) and Lacul Lebedelor
  r12837108 (two islets, stone edge, jet at w843007163); piers w753761841, w951486102 / 03; ponds w951486099 / 100. Bridge
  decks from the OSM outlines (Podul Mare 5.06 m); Podul de Nuc w1478446295 (`bridge:structure=beam`, abutment, 1859) a flat
  beam deck. Pole clock "Cișmigiu" n10864971740 at the Regina Elisabeta entrance. The rink plaque stands on the lakeside
  alley (scene 84.3, 93.8).
- **Rotonda Scriitorilor** n473428600 (1943): OSM maps the twelve busts one by one (n10877381995–n10877382004,
  n10877399405, n10877399406) on a ring of about 21 m radius: Bălcescu, Coșbuc, Odobescu, Vlahuță, Alecsandri, Hasdeu,
  Eminescu, Maiorescu, Caragiale, Iosif, Creangă, Zamfirescu.
- **Other monuments at their nodes** (stylised): busts of Gheorghe Panu, Theodor Șerbănescu, Traian Demetrescu, Maica
  Smara, Iosif Sava; statues Nimfa and Avântul Țării; Monumentul Sturdza (stele), Monumentul Eroilor Americani, Monumentul
  Eroilor Francezi n473428601; Izvorul Sissi Stefanidi n2315300547.
- **Mapped places:** waterfalls n8807086588 (artificial) and n12065694916; viewpoints n2723650896, n8809102213 (drawn by
  `osmPlaces`). Playgrounds w842284872 / 73, w843007162, w950134300, fitness station and tennis are present by id.
- **Documented exception:** on Bd. Regina Elisabeta (panorama no. 59, 44.43460, 26.09060) the lawns are closed by a green
  iron railing on a low stone base: drawn on the three mapped fence pieces round the gate recess (w1478446281 / 87 / 88)
  and along the mapped park outline w16291869 west and east of it.
- **Not compared:** the only official panoramas inside the garden date from August 2012 and none is within 90 m of Podul Mare,
  Podul de Nuc, café n13206539592, kiosk n13206526147 or Lacul Lebedelor's edge (render-checked only); the lake, kiosks,
  gates and the other sides' fences are not compared. The café and kiosk have no mapped outline; street name plates are not
  placed (positions not mapped); the lakeside restaurant (historic "Monte Carlo") name and status are unverified.
- **A local would notice if wrong:** winding lake with rowing boats (summer) and a rink (winter); weeping willows; old men
  at the concrete tables of "La Șahiști"; the round Writers' Rotunda with 12 white busts; wooden benches with backs
  everywhere.

### Table (Romanian backgammon) at "La Șahiști"

Research for the seated game against Doru (`spots/backgammon-game.js`, rules in
`backgammon-engine.js`, lines in `backgammon-banter.js`). Doru and the onlooker are fictional. "La Șahiști" is OSM
n473428599 with three concrete tables n10877390595–97; board, checker and dice sizes are estimates.

**Rules as played in Romania** (confidence High / Medium / Low):

- Two dice, thirty "puluri" (fifteen each), the standard starting position. High ([ro.wikipedia: Table](https://ro.wikipedia.org/wiki/Table)).
- Opening: each throws one die, the higher starts, a tie is thrown again. Romanian press guides then have the winner throw
  both dice for the first move ([ProTV](https://stirileprotv.ro/divers/cum-se-joaca-table-regulament-si-secrete-pentru-unul-dintre-cele-mai-populare-jocuri-in-romania.html),
  [Fanatik](https://www.fanatik.ro/cum-se-joaca-table-acestea-sunt-regulile-jocului-si-asa-se-aranjeaza-piesele-21018787));
  pages translated from international rules play the two opening dice. Medium. **Game: the winner throws both dice again.**
- No doubling cube; the federation president calls it an American addition. High ([Dilema Veche, interview with Liviu Radu](https://dilemaveche.ro/sectiune/tema-saptamanii/articol/si-la-table-sintem-in-urma-interviu-cu-liviu-radu-presedintele-federatiei-romane-de-table)).
- Scoring: "linie" = plain win, 1; "marț" = 2, the loser has borne off nothing (Turkish "mars"). High
  ([dexonline: marț](https://dexonline.ro/definitie/marț)). "Marț tehnic" = 3, defined either as the international
  backgammon (loser still on the bar or in the winner's home; ProTV, Fanatik) or as a Romanian six-point variant. Medium /
  Low. **Game: the international definition.**
- Match "la trei linii" is the most cited. Medium-High. **Game: Doru keeps score to three lines; each game stands alone for
  the achievement.**
- No touch-move: a move may be tried and taken back (Liviu Radu). High. **Game: Take back.**
- Both dice must be played when possible, otherwise the higher (translated rules in Romanian guides). Medium.
- Not verified: restrictions on hitting in your own home board.
- How the dice are shaken and thrown by hand (grip, beats, sound, landing, invalid rolls): [`backgammon-dice-throw.md`](backgammon-dice-throw.md).

**Words:** pul / puluri (checkers; [dexonline](https://dexonline.ro/text/joc%20de%20table)), poartă (a made point; "a avea
poartă-n casă"), pul descoperit (blot), casă / bară / a scoate (home, bar, bear off), zar / a da cu zarul / dublă
([dexonline: zar](https://dexonline.ro/definitie/zar)), zar de fugă (running roll), gherlă (useless roll,
[dexonline](https://dexonline.ro/definitie/gherlă)), chibiț / tablagiu (onlooker, player): High; a lovi / a intra (hit,
enter), a închide tabla (close the board): Medium. Dice names: dictionaries attest only **dușeș** (6-6,
[dexonline](https://dexonline.ro/definitie/dușeș)), **epiec** (1-1, [dexonline](https://dexonline.ro/definitie/epiec)) and
**șeș-beș** (an old name of the game, so 6-5 is Medium); literature shows plain numbers ("patru-doi"); "dubeș" is glossed
inconsistently and not used. Doru calls rolls in Romanian with those three as flourishes.

**Attested lines** (used as they are or with a word changed): "Șase-șase, poartă-n casă."
([Ficțiunea](https://fictiunea.ro/2022/130/art8/), [JurnalMM](https://jurnalmm.ro/o-inventie-pe-zi-jocul-de-table/));
"Te-am făcut, frate!" (Ficțiunea); "Joci ca la Dîlga, da' ai zar!", "Atacă-l acum, la baionetă!", "Hai, că-ți trece
timpul.", "Dau tare, să vezi și să auzi bine ce joc.", "Ești la mutare!", "Să fii sănătos." (heard in Cișmigiu,
[Dilema Veche, "În Cișmigiu"](https://dilemaveche.ro/sectiune/tema-saptamanii/in-cismigiu-590567.html)); "Mai fierbe
zarurile alea cu busuioc.", "noroc porcesc" ([Dilema Veche](https://dilemaveche.ro/sectiune/tema-saptamanii/sahul-e-pentru-elfi-tablele-sint-pentru-gnomi-590568.html));
"a face marț", "a rămâne marț" (dexonline); "zarul contează", playing "la risc" (Liviu Radu); "Lasă-l bă, nu-l mai tachina,
că-i mic", "Am venit să joc, nu să mă uit la alții cum joacă!" ([Europa FM](https://www.europafm.ro/experiment-cum-am-invatat-sa-joc-table-in-parcul-cismigiu/));
the score notebook "Caietul tablelor din Cișmigiu", a stake of one ban, a wristwatch on the table (Dilema Veche). Not
verified, so not used as proverbs: "Zar ai, joc n-ai", "Zarul e orb". Every other line in `backgammon-banter.js` is written
for the game in the same register (polite "mata", "tinere") and is not a quotation.

**The place:** the board-game corner in the west of the garden, old stone tables, chess, rummy and table, circles of
onlookers (Europa FM; [amfostacolo.ro](https://amfostacolo.ro/impresii9.php?iid=74499&d=parcuri-bucurestene--bucuresti)).
Only men, many caps; regulars arrive around nine and wipe the tables; play is loud, risky and a show for the onlookers
([Dilema Veche](https://dilemaveche.ro/sectiune/tema-saptamanii/strategia-il-face-pe-om-590561.html)). Not verified: stakes
of a beer or a coffee; where the boards are made.

### Cișmigiu activities: the lake and the chess bet

- **The boatman's errand** (warm seasons). Real: rowing boats are hired at the Debarcader (OSM pier / landing) and the
  largest bridge over the lake is Podul Mare (OSM w80943960, named). The errand's turning point is the open water
  nearest that bridge that a boat can reach from the landing. Written for the game, not sourced: the boatman himself
  and his lines. No price or hours are shown (not confirmed).
- **Patinoarul Cișmigiu** (winter). Real: OSM w1508293151 `leisure=ice_rink`, `seasonal=winter`, on the lake by the
  lakeside alley; skating on the lake since 1883 (Wikipedia ro, "Parcul Cișmigiu"). The lake used to freeze by
  itself; in recent years part of it is drained each winter and an artificial rink is installed
  (inyourpocket.com, "Patinoarul Cișmigiu"; romania-insider.com, "Time for fun: ice skating rinks in Bucharest").
  Surface 3,000 m² (ALPAB, quoted by adevarul.ro and capital.ro) or 3,600 m² (euronews.ro, "Patinoarul Cișmigiu se
  deschide luni"); the game keeps the mapped outline. The same reports: the largest rink in the city (evz.ro), run by
  a private operator, with "un centru de închiriere patine" (a skate-rental point) and sessions from 10:00 to 21:30,
  so it is open after dark.
  - Estimates (no source gives the layout; `RINK_BUILD` in `skate-rink.js`): boards 1.05 m high on the mapped outline
    with a blue kick strip and a snow bank, one gate 2 m wide at the point nearest the alley; the ice 7 cm above the
    water sheet; eight floodlight masts 6.2 m high round the boards with strings of warm bulbs between them at 4.3 m
    (lighting is implied by the evening sessions, its form is not sourced); a timber rental hut 3.4 × 2.3 m on the
    shore by the alley, signed only "ÎNCHIRIERI PATINE" (the reported function, not a shop name), and a gangway 1.9 m
    wide from a gap in the lake railing to the gate (how visitors really reach the ice is not sourced); the inferred
    park trees standing where the hut is are left out.
  - Estimates, the people (`RINK_CAST` in `rink-skaters.js`): eleven skaters circling anticlockwise (the usual
    direction of public sessions; not sourced for this rink): two beginners along the boards, one who rests often,
    two children, a couple hand in hand, three regulars and one fast lapper; three laps as the goal.
  - Not shown because not sourced: prices, hours, the operator's name, music, sponsors' boards.
  - Written for the game: the attendant and her "only size 42" gag, the child's line.
- **Mat în două.** Real: the mapped chess tables of the board-game corner and the regulars around them (sources under
  "The place" above). Written for the game: the regular, the onlooker, the bet (no stake is named) and all lines.
  Problems: 360 puzzles from the Lichess puzzle database (https://database.lichess.org/#puzzles, CC0; positions from
  games played on lichess.org), 15 for each of eight themes (mate in one / two / three, fork, pin, skewer, discovered
  attack, sacrifice) in each of three rating bands (below 1200, 1200–1699, from 1700), picked in file order by
  `tools/chess/build-puzzles.mjs` among puzzles with at least 1500 plays, popularity 90 and at most 24 pieces, and
  kept only when the game's own rules and engine confirm them ([`tools/chess/README.md`](../../tools/chess/README.md);
  `game/dev/chess-puzzles.test.mjs` replays every one). Each keeps its Lichess id and rating
  (`game/src/spots/chess-puzzle-set.js`), shown in the card. The clock (a minute, two for a three-move line) and the
  way the difficulty follows the player are the game's own. The set is an estimate, not a survey: a wooden tournament board laid on the
  mapped concrete table (the other tables keep their painted squares), Staunton pieces, and a park lantern beside the
  table so the board can be read at night (no lamp is mapped at the tables).
- **A whole game at the same table.** Written for the game: the regular as an opponent, his three strengths and all
  his lines. The engine (`game/src/spots/chess-engine.js`) is original code for this game, with no opening book and
  no external engine; its piece values and placement tables are the game's own estimates, not a published set.
- **Lines** (Romanian with the English shown below; written for the game in the polite register of the table game,
  none is a quotation): `CHESS_LINES` in `chess-puzzle.js`, `GAME_LINES` in `chess-game.js`, `BOAT_LINES` in `scenes/cismigiu.js`, `SKATE_LINES` in
  `skate-rink.js`.
