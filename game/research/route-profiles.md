# Additional building profiles on the initial drives

Each row refers to one OSM outline, including where two adjacent districts
share the same street. Each link identifies a photograph or plan.
The numbered records come from [Catalog București](https://catalogbucuresti.info/).
The inventory gives estimated total metres and describes pitched or flat
roofs. The model approximates individual hips, gables and mansards. P denotes
the ground floor, R a setback, D a semi-basement, S a basement and M an attic.
The game puts window rows on the main wall, counting P and R, excluding D, S and M.

For the PMB U.R.1 rows, Urban Ambition’s 2018 zoning sheet for Calea
Floreasca 66 shows the storeys on the surrounding lots. Only the existing
buildings count here. The sheet does not give the heights of their ridges.
At Turbinei 18–24 each pair shares one OSM outline. The model uses one
hip per outline. The remaining roof forms on the plan rows are approximate.
Behind the main street at 69B, the model keeps the previous roof shape
and approximate height, with two main wall levels.

The [Floreasca 60 drone views](https://www.spatii-de-birouri.ro/bucuresti-floreasca60)
by Activ Property Services look across the office tower towards the
playing field. The [north](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/56102/19/189710/300157),
[southeast](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/56102/19/189711/300157) and
[southwest](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/56102/19/189711/300156)
tiles from Esri World Imagery Wayback 56102 (Maxar, 30 June 2023)
separate several similar roofs. On the east side of Turbinei the rusted
roof extends farther towards the field than the adjoining silver hip.
The two roofs correspond to separate OSM outlines. Farther south a
red and grey pair shares one outline, then a continuous red tile roof
covers the final pair. The model simplifies each shared roof to one hip.
The wall colours in [the survey](wall-survey-floreasca-returns.json)
describe the visible portions. Tree cover and shadow limit tint precision.

The Cornescu 14 sheet lists 7 m in its existing height column for two
neighbours. The model uses those values as approximate overall heights.
It simplifies the dormer at the shop and keeps the estimated pyramidal
roof shape at number 12. The proposal for number 14 is excluded.

The [wider plan](https://doc.pmb.ro/consiliu/sedinte/372/oz/7420.pdf#page=5) places Cornescu 13
immediately across the junction from the rounded corner of number 15.
It also shows the four main levels of number 9. At 13, the plan label
differs from the one upper storey described in a letter on page 38.
Both corner buildings use simplified flat rooflines. The height at
15 includes an allowance for the recessed attic.

For the other rows the street photograph provides visual evidence. The
metres are **estimates** from visible tiers, raised bases, proportions, doors
and the silhouette, with roughly 3 m per apartment floor and taller
commercial or ornamental levels. Mapillary photographs are credited at
each link. The game uses model geometry and colours and contains no street
photos. Shadow, vegetation, perspective, extensions and later renovations
limit accuracy. Where the roof is concealed the model simplifies its shape.
OSM dimensions take precedence. The review changes neither the OSM addresses
nor the outlines.

The inn on Patriei and the apartment block at Coposu 3 each have a single
inventory record for the main outline. The small unmeasured OSM parts
inside them are not additional height observations. The Old Town visit
retains a flat top on the inn to avoid projecting the roofs of the low
parts through its pitched surface. The driving view uses the pitched
estimate for the whole courtyard building.

## Street-facing openings

On the west side of Calea Floreasca, the model follows these details from
the Property INDEX photographs linked below.

- **61** has two tall arched windows, grilles over the two low openings,
  blue-grey panels below the windows and a broad, dark eave. The street
  view suggests a shallow roof. It does not establish the ridge height.
- **69** has two shop openings separated by a tan pier, with four windows
  on the upper floor. The model uses the same opening limits for the glass
  and the 3D displays.
- **85** has three arched upper windows under the higher eave and one
  dormer in a lower roof above the blue fascia. The left display is
  simplified to a single glass bay. The blue lower window on the right
  represents the opaque advertising panel. The split roof is modelled as
  a projecting slope over an undivided OSM building.

The shop interiors are illustrations. No business names are inferred from
the merchandise. All three elevations keep the building footprint.

The photographic references in the rows below establish the sides facing
the street. The model checks both edge length and outward direction before
placing a shop. A narrow shop in a two-storey house leaves room for one
window row under the eaves, including at Tripoli and Baba Market. The
opening heights and merchandise are illustrative. At the Italian Vintage
café (OSM node 7179026685) the model keeps the flanking tall windows.
The service window and ledge at the STB ticket booth are approximations.
The rear remains solid. The My Auchan tenant comes from the game pack.
The blue frame and yellow band follow the older station photograph, which
does not establish the present branding.

The [Shaya Pilates studio](https://shayapilates.ro/) lists the ground
floor at Turbinei 16, matching the game's fitness centre on w203630332.
Its [reformer](https://shayapilates.ro/reformer) and
[tower](https://shayapilates.ro/pilatesarc) are represented by separate
3D models. The dark padding, warm timber and light metal palette draws
on the [studio gallery](https://shayapilates.ro/galerie). Placement, room
partitions and machine count are illustrative. The neighbouring spa at
Grigore Alexandrescu 66 retains its sign and masonry instead of a retail
arcade. See [the two kiosks](route-kiosks.md) for the stand-alone florist
and the corner bakery.


## Floreasca and Romană

| OSM ID | Source | Recorded levels | Model rows | Top (m) | Evidence and limits |
| --- | --- | --- | ---: | ---: | --- |
| [w1449310915](https://www.openstreetmap.org/way/1449310915) | [ARCEN 7717](https://catalogbucuresti.info/img/7717/27131.jpg) | P+1+M | 2 | 11 | Str. Grigore Alexandrescu 62. Projecting narrow balcony and a larger central attic opening under the narrow red gable. |
| [w1449310917](https://www.openstreetmap.org/way/1449310917) | [ARCEN 7862](https://catalogbucuresti.info/img/7862/27557.jpg) | D+P+2 | 3 | 13 | Str. G-ral Constantin Coandă 31. Three aligned residential tiers over the garage openings. The earlier inventory shows an orange finish, retain the separate later property photo for colour. |
| [w1449310919](https://www.openstreetmap.org/way/1449310919) | [ARCEN 8852](https://catalogbucuresti.info/img/8852/30292.jpg) | P+3 | 4 | 13 | Str. Grigore Alexandrescu 70 (corp 2). Light grey rear wing behind the lower pitched garage. Four levels follow the inventory. |
| [w1449310920](https://www.openstreetmap.org/way/1449310920) | [ARCEN 8851](https://catalogbucuresti.info/img/8851/30287.jpg) | P+1 | 2 | 6 | Str. Grigore Alexandrescu 70 (corp 1). Low garage wing with two small upper openings visible in the pitched end wall. Rear wing on a separate footprint. |
| [w1449310921](https://www.openstreetmap.org/way/1449310921) | [ARCEN 7725](https://catalogbucuresti.info/img/7725/27156.jpg) | P+1+M | 2 | 10 | Str. Grigore Alexandrescu 66. Pale pilasters and square relief panels at the dance studio. The profile gives two principal levels and an attic, beyond this cropped view. |
| [w1449310923](https://www.openstreetmap.org/way/1449310923) | [ARCEN 7715](https://catalogbucuresti.info/img/7715/27127.jpg) | D+P+2 | 3 | 10 | Str. Grigore Alexandrescu 61. Yellow residential wall behind a trellised porch at number 61. Upper levels follow the profile beyond this cropped frame. |
| [w1449310924](https://www.openstreetmap.org/way/1449310924) | [Concelex 269](https://concelex.ro/wp-content/uploads/2026/06/Spitalul-Gr-Alexandrescu_2026_05-269-residez-scaled.jpg) | Visual estimate | 2 | 6.5 | Low west range with two rooflights and a lower red-roofed bay. [Site evidence](alexandrescu-site.md). |
| [w1449310925](https://www.openstreetmap.org/way/1449310925) | [ARCEN 8738](https://catalogbucuresti.info/img/8738/30441.jpg) | P+3 | 4 | 13 | Str. Grigore Alexandrescu 57 (corp 2). Long stepped east building with a flat roof, identified by the multiple projecting bays of the lane elevation. |
| [w1449310926](https://www.openstreetmap.org/way/1449310926) | [Concelex 278](https://concelex.ro/wp-content/uploads/2026/06/Spitalul-Gr-Alexandrescu_2026_05-278-resized-scaled.jpg) | Visual estimate | 2 | 8.1 | Two visible rows, a dark tiled pitch and four rooflights beside the taller flat roof. Hip and rise estimated. |
| [w1449310927](https://www.openstreetmap.org/way/1449310927) | [ARCEN 7707](https://catalogbucuresti.info/img/7707/27105.jpg) | P+1 | 2 | 7 | Str. Grigore Alexandrescu 57 (corp 1). Small ground-floor market under an iron balcony. Two floors beneath a low roof, exposed brick on the side. |
| [w1449310928](https://www.openstreetmap.org/way/1449310928) | [ARCEN 7625](https://catalogbucuresti.info/img/7625/26891.jpg) | P+M | 1 | 6 | Str. Grigore Alexandrescu 49. Single tier above the darker plinth, corner pilasters and a small dormer behind the eaves. |
| [w1449310929](https://www.openstreetmap.org/way/1449310929) | [ARCEN 7674](https://catalogbucuresti.info/img/7674/27013.jpg) | P+M | 1 | 6 | Str. Grigore Alexandrescu 51. One peach residential tier beside the ornate cream neighbour. The dormer on the adjacent side is excluded. |
| [w1449310930](https://www.openstreetmap.org/way/1449310930) | [Mapillary, rsandu](https://www.mapillary.com/app/?pKey=218608849763771&focus=photo) | Visual estimate | 1 | 5.5 | Low ochre house near the ornate cream façade. One set of wall windows beneath the deep eaves. |
| [w1449310944](https://www.openstreetmap.org/way/1449310944) | [ARCEN 7583](https://catalogbucuresti.info/img/7583/26758.jpg) | P | 1 | 5 | Str. Grigore Alexandrescu 45. A single raised tier of paired pointed openings, ornamented surrounds and deep eaves on corbels. |
| [w1449310945](https://www.openstreetmap.org/way/1449310945) | [ARCEN 7616](https://catalogbucuresti.info/img/7616/26871.jpg) | P+M | 1 | 6 | Str. Grigore Alexandrescu 47. Low ivy-covered frontage between an open garden and the ornamented neighbour. One tall tier above a low plinth. |
| [w1449310946](https://www.openstreetmap.org/way/1449310946) | [ARCEN 7679](https://catalogbucuresti.info/img/7679/27023.jpg) | P | 1 | 5 | Str. Grigore Alexandrescu 54 (corp 1). One tall grilled window tier with horizontal rustication at the corner. Small dormer above the cornice. |
| [w1449310947](https://www.openstreetmap.org/way/1449310947) | [ARCEN 7684](https://catalogbucuresti.info/img/7684/27030.jpg) | P+M | 1 | 6 | Str. Grigore Alexandrescu 56. Zen Sushi restaurant in the profile. Small end-wall window and tiled pitched roof, courtyard entry without broad retail glazing. |
| [w1449310954](https://www.openstreetmap.org/way/1449310954) | [ARCEN 7867](https://catalogbucuresti.info/img/7867/27576.jpg) | P+M | 1 | 6 | Str. Vasile Alecsandri 9. Historic lettering over a rusticated wall and iron fence. Commercial use is recorded but tall masonry bays continue to the street corner. |
| [w1449310956](https://www.openstreetmap.org/way/1449310956) | [ARCEN 8637](https://catalogbucuresti.info/img/8637/29719.jpg) | P+2 | 3 | 10 | Str. Vasile Alecsandri 7. Two small projecting balcony bays below the smaller top windows. Straight cornice conceals the roof profile. |
| [w1449310957](https://www.openstreetmap.org/way/1449310957) | [ARCEN 8635](https://catalogbucuresti.info/img/8635/29711.jpg) | P+2+1R | 4 | 10 | Str. Vasile Alecsandri 5. Three round-headed openings above a curved projecting balcony. Three main wall levels and one recessed upper level per inventory. |
| [w1449310958](https://www.openstreetmap.org/way/1449310958) | [ARCEN 8632](https://catalogbucuresti.info/img/8632/29696.jpg) | P+M | 1 | 5 | Str. Vasile Alecsandri 3. One tall window tier, oval relief above the entrance and balustraded parapet. Roof pitch follows the inventory behind the parapet. |
| [w1463866305](https://www.openstreetmap.org/way/1463866305) | [ARCEN 8335](https://catalogbucuresti.info/img/8335/28852.jpg) | P+1+M | 2 | 8 | Intr. Anasonului 16. Ivy over an arched ground floor and a flat-headed upper window. Roof screened by planting. |
| [w171045090](https://www.openstreetmap.org/way/171045090) | [ARCEN 8855](https://catalogbucuresti.info/img/8855/30298.jpg) | P+4 | 5 | 16 | Str. Grigore Alexandrescu 74. Office with horizontal glazed strips over a recessed entrance and a rooftop screen. Pale courtyard walls visible in 30300. |
| [w206360981](https://www.openstreetmap.org/way/206360981) | [ARCEN 7710](https://catalogbucuresti.info/img/7710/27112.jpg) | D+P+1 | 2 | 10 | Str. Grigore Alexandrescu 60. Two main tiers above the raised basement. Narrow stair windows in the projecting gabled entrance bay. |
| [w206360983](https://www.openstreetmap.org/way/206360983) | [ARCEN 8641](https://catalogbucuresti.info/img/8641/29733.jpg) | D+P+1+M | 2 | 10 | Str. Vasile Alecsandri 10. Arched base windows and a small balcony below the projecting front gable. The dormer is part of the attic. |
| [w206360984](https://www.openstreetmap.org/way/206360984) | [ARCEN 8642](https://catalogbucuresti.info/img/8642/29735.jpg) | P+2 | 3 | 10 | Str. Vasile Alecsandri 12 (corp 1). Pilates studio in a residential building. Recessed tiled upper storey recorded as a regular level, not an attic. |
| [w231445018](https://www.openstreetmap.org/way/231445018) | [ARCEN 8853](https://catalogbucuresti.info/img/8853/30293.jpg) | P+M | 1 | 6 | Str. Grigore Alexandrescu 72 (corp 1). Two tall shuttered openings with shallow blind arches and upper vents. One main wall tier below the attic. |
| [w231445063](https://www.openstreetmap.org/way/231445063) | [ARCEN 7676](https://catalogbucuresti.info/img/7676/27017.jpg) | P+1 | 2 | 8 | Str. Grigore Alexandrescu 52. Five upper openings, centre iron balcony and lozenge reliefs. Deep eaves above the second window tier. |
| [w245083619](https://www.openstreetmap.org/way/245083619) | [ARCEN 7563](https://catalogbucuresti.info/img/7563/26696.jpg) | P+2 | 3 | 11 | Str. Ciprian Porumbescu 5. Recessed corner loggia and broad upper opening under low eaves. Three tiers above grade. |
| [w245083622](https://www.openstreetmap.org/way/245083622) | [ARCEN 7723](https://catalogbucuresti.info/img/7723/27149.jpg) | D+P+1 | 2 | 10 | Str. Ciprian Porumbescu 1. Yoga centre in a two-storey villa. Recessed arch at the corner, long eaves under a hipped roof. |
| [w245083642](https://www.openstreetmap.org/way/245083642) | [ARCEN 7719](https://catalogbucuresti.info/img/7719/30428.jpg) | D+P+1 | 2 | 10 | Str. Grigore Alexandrescu 63. Recessed central wing behind the gate. The raised basement and small roof enclosure are excluded. |
| [w546500245](https://www.openstreetmap.org/way/546500245) | [ARCEN 8333](https://catalogbucuresti.info/img/8333/30450.jpg) | P+1+M | 2 | 8 | Intr. Anasonului 14. Two-tier house set behind planting, with red-framed upper windows and broad overhanging eaves. |
| [w546500247](https://www.openstreetmap.org/way/546500247) | [ARCEN 8639](https://catalogbucuresti.info/img/8639/29725.jpg) | P+M | 1 | 6 | Str. Vasile Alecsandri 8 (corp 1). Hellenic Union main building. Twin arches behind an enclosed courtyard and a low tiled roof with a central ridge. |
| [w546500248](https://www.openstreetmap.org/way/546500248) | [ARCEN 8636](https://catalogbucuresti.info/img/8636/29716.jpg) | P+1+M | 2 | 12 | Str. Vasile Alecsandri 6. Brick arched tower and stone balustraded gallery. Roof shape approximates the small tower cap only. |
| [w546500250](https://www.openstreetmap.org/way/546500250) | [ARCEN 8649](https://catalogbucuresti.info/img/8649/29757.jpg) | P+1 | 2 | 8 | Str. Vasile Alecsandri 18. Cream-trimmed gable and white decorative band on a red wall. Upper window follows the gable line. |
| [w583614934](https://www.openstreetmap.org/way/583614934) | [ARCEN 8879](https://catalogbucuresti.info/img/8879/30351.jpg) | P+1+M | 2 | 10 | Str. Vasile Alecsandri 20. Arcaded central balcony over the entry, rounded corner bay and deep projecting eaves. Attic kept out of the wall count. |

## Grozăvești

### Basarab and Șoseaua Nicolae Titulescu

The camera links below go to the original Mapillary images. The game keeps
the OSM walls and uses estimated floor pitches. Plaster and panel hues are
estimates under different exposures. Individual panes, air conditioners,
temporary advertising and apartments behind the photographed side are unsurveyed.

- [w77954940](https://sfvineri.ro/istoric/) is Sfânta Vineri Nouă. The parish
  describes a 42 m central cupola, elongated vestibule, three apses and a large
  mosaic over the entrance. [Across the tracks](https://www.mapillary.com/app/?pKey=300105858403485&focus=photo)
  and [from the east](https://www.mapillary.com/app/?pKey=194078419107142&focus=photo)
  (kaartcam, 20 January 2019) show three tall arches, two entrance lanterns,
  a five-bay portal frieze and a taller drum behind. The [side](https://www.mapillary.com/app/?pKey=826269494664451&focus=photo)
  (rsandu, 12 February 2021) shows brick piers, pale recesses and a grey metal
  cap. Use 42 m as the model envelope. The exterior cross datum, 18 m cornice,
  27.75 m front towers, side openings and stepped metal profiles are estimates.
  The mosaic is indicated with shapes. The source outline simplifies the side
  apses. The roof profile reserves the rise above the cornice for the custom
  mesh and the collision surface follows its individual drums.
- [w228403580](https://www.mapillary.com/app/?pKey=621290779403229&focus=photo)
  (tavi, 30 September 2022). Ten upper rows beside the ramp, a shop base,
  green bands and narrow projecting bays. The [south end](https://www.mapillary.com/app/?pKey=1181445328945837&focus=photo)
  (kaartcam, 20 January 2019) has a wide blank section with green and white
  panels. The proposed estimate for all four ten-row retail blocks is 4.4 m
  for the base and ten 2.8 m pitches to the parapet.
- [w156815581](https://www.mapillary.com/app/?pKey=203690381587415&focus=photo)
  (rsandu, 12 February 2021). Count ten rows on the pale pier between balconies.
  The deep turquoise group begins one floor above the first residential row.
  The narrow bay on its left alternates turquoise with off-white.
- [w156816287](https://www.mapillary.com/app/?pKey=520077642329891&focus=photo)
  (kaartcam, 21 January 2019). Ten rows above the shop base next to the
  church. [Later view](https://www.mapillary.com/app/?pKey=387925549045788&focus=photo)
  (rsandu, 12 February 2021) shows the mint bands and continuous enclosures.
- [w156815214](https://www.mapillary.com/app/?pKey=278653520662535&focus=photo)
  (rsandu, 8 April 2019). Ten rows on the rounded Best Market corner west of the
  lower link. [Ground level](https://www.mapillary.com/app/?pKey=5461345883938996&focus=photo)
  (rsandu, 12 February 2021) confirms the location of the corner and shop.
- [w156815216](https://www.mapillary.com/app/?pKey=464442171481424&focus=photo)
  (rsandu, 12 February 2021). The recessed residential link has olive parapet
  panels, short bays and a lower ground floor. Approximately eight upper rows
  in the preceding April 2019 view, allowing 3.1 m plus eight 2.8 m pitches.
- [w387598391](https://www.mapillary.com/app/?pKey=154066760007212&focus=photo)
  (tavi, 11 May 2019). The tower at the bus stands has horizontal concrete
  belts below the billboard. The [end](https://www.mapillary.com/app/?pKey=1125795077918843&focus=photo)
  (kaartcam, 20 January 2019) shows two open rows above the base and about
  four more pitches under the wrap. Allow 4.3 m plus six 3.4 m pitches.
  This is a low-confidence envelope. The image conceals the actual upper
  windows and any later advertisements.
- [w625568493](https://www.mapillary.com/app/?pKey=304791151113454&focus=photo)
  (mrey, 12 August 2019). The rail-side view shows the plinth, broad ribbed
  section and narrow lights under the overhang with the București Nord sign.
  The [bridge view](https://www.mapillary.com/app/?pKey=1624521992591685&focus=photo)
  (adunonix, 14 September 2026) shows the projecting glazed control room
  above. Estimated as three main bands of 4.4 m, including the overhang.

At Basarab the [OSM car wash](https://www.openstreetmap.org/way/803126217)
opens northwest across a small forecourt. The two entrances sit beyond the
[green gates](https://www.mapillary.com/app/?pKey=949303802491023&focus=photo)
and the [tyre rack](https://www.mapillary.com/app/?pKey=216669673305467&focus=photo)
seen by kaartcam in January 2019. The gates in that sequence are separate
from the wash building. The model uses the canopy, metal lintel, upper
panels, lights and curtain at the openings. The back wall, drainage
channels, lighting layout, roof depth and extent of paving are estimates.
The older photographs do not establish the present business name.

| OSM ID | Source | Recorded levels | Model rows | Top (m) | Evidence and limits |
| --- | --- | --- | ---: | ---: | --- |
| [w387598395](https://www.openstreetmap.org/way/387598395) | [Mapillary, kaartcam](https://www.mapillary.com/app/?pKey=315185103383399&focus=photo) | Visual estimate | 3 | 10.7 | Three horizontal window bands. Estimate uses the height of the wing beside the projecting bay. |
| [w441137466](https://www.openstreetmap.org/way/441137466) | [Mapillary, kaartcam](https://www.mapillary.com/app/?pKey=744632792876941&focus=photo) | Visual estimate | 1 | 3.9 | Single row of shop windows along the bridge approach, below continuous signs. |
| [w621211534](https://www.openstreetmap.org/way/621211534) | [Mapillary, kaartcam](https://www.mapillary.com/app/?pKey=141698384554249&focus=photo) | Visual estimate | 1 | 4.3 | Glazed pavilion with a narrow, higher light box. Single shop level beside the bridge. |
| [w803126215](https://www.openstreetmap.org/way/803126215) | [Mapillary, rsandu](https://www.mapillary.com/app/?pKey=346720146847440&focus=photo) | Visual estimate | 1 | 3.55 | The enclosure alongside the corner kiosk has a low tiled wall and glazing up to a shallow roof. |
| [w803126216](https://www.openstreetmap.org/way/803126216) | [Mapillary, kaartcam](https://www.mapillary.com/app/?pKey=480482536489998&focus=photo) | Visual estimate | 1 | 3.75 | Lazopan. One level of corner glazing up to the deep fascia. |
| [w803126217](https://www.openstreetmap.org/way/803126217) | [Mapillary, kaartcam](https://www.mapillary.com/app/?pKey=2565616853740419&focus=photo) | Visual estimate | 1 | 4.2 | Two bays below a single lintel with a narrow upper light strip. Estimate from projected width and height of the 9.4 m face. |
| [w803126218](https://www.openstreetmap.org/way/803126218) | [Mapillary, kaartcam](https://www.mapillary.com/app/?pKey=1119341891883128&focus=photo) | Visual estimate | 1 | 3.4 | Low shed with a shallow metal roof behind the tyre sign. The green gates hide the finish of the wall. |

### Driving checks after the Titulescu models

The baseline was `7b5aa009`. Both builds used local Chrome, High at 2560 × 1440,
on a GeForce RTX 5070. Run `game/dev/harness/basarab-drive.cjs` in each tree
with and without `--accelerated`. Each cell below is one scripted 18-second
traversal with traffic, 560 pedestrians and the cockpit mirror enabled.

| Route | Cars | Baseline FPS | Updated FPS | Baseline start (s) | Updated start (s) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Clear, accelerated, NE | 640 | 57.28 | 58.78 | 5.22 | 6.35 |
| Clear, accelerated, SW | 640 | 59.56 | 59.78 | 4.83 | 5.57 |
| Snow, 400 m, NE | 409 | 59.95 | 59.72 | 6.88 | 6.43 |
| Snow, 400 m, SW | 409 | 59.00 | 59.67 | 4.97 | 4.76 |

The clear NE run had one frame over 50 ms. Across 40 matched static views,
mean draw calls went from 161.0 to 161.1 and triangles from 491,276 to 493,696.
These runs are close to the display cap. They cannot establish an FPS gain
or predict performance on lower-end devices.

Startup times measure the interval from the free-roam request to the drive
state. Repeating the clear launch alone in eight fresh pages, ordered ABBA
BAAB (A is baseline), gave A 5291, 5268, 4998, 4762 ms and B 4261, 6820,
4827, 4846 ms. The spread exceeds the median difference. These local tests
exclude the initial page download and time spent at the menu.

## Pipera

[The open roof by Cabinet Veterinar Aviației](https://www.openstreetmap.org/way/1284446115)
is immediately east of the white veterinary shop. The [closer view](https://www.mapillary.com/app/?pKey=307838677532021&focus=photo)
and [approach](https://www.mapillary.com/app/?pKey=514563832879234&focus=photo)
by rsandu show a dark green roof edge over dark brown framing. The underside
is in shadow. Its colour and the post positions are estimates. The mapped
height, roof surface and opening remain unchanged. The fascia is separate
from the wall survey.

| OSM ID | Source | Recorded levels | Model rows | Top (m) | Evidence and limits |
| --- | --- | --- | ---: | ---: | --- |
| [w1203914865](https://www.openstreetmap.org/way/1203914865) | [Mapillary, rsandu](https://www.mapillary.com/app/?pKey=274966534359996&focus=photo) | Visual estimate | 1 | 2.9 | Bilete STB. Low booth with a light shutter and a shallow flat roof opposite the shop steps. |
| [w1418380082](https://www.openstreetmap.org/way/1418380082) | [Mapillary, rsandu](https://www.mapillary.com/app/?pKey=285702896553933&focus=photo) | Visual estimate | 2 | 8.6 | Amerilex. Two strips of office windows under a flat parapet. The short raised end is simplified. |
| [w231123131](https://www.openstreetmap.org/way/231123131) | [Mapillary, rsandu](https://www.mapillary.com/app/?pKey=180271300634201&focus=photo) | Visual estimate | 1 | 6.8 | Santo Raphael. Low green frontage beneath the larger metal gable. The shared outline uses the higher ridge. |
| [w39887767](https://www.openstreetmap.org/way/39887767) | [Mapillary, rsandu](https://www.mapillary.com/app/?pKey=3972925936154726&focus=photo) | Visual estimate | 1 | 5.1 | Rear service wall. Single uninterrupted panel field with three vents above a low service door. Height estimated from the door. |
| [w41336917](https://www.openstreetmap.org/way/41336917) | [Mapillary, rsandu](https://www.mapillary.com/app/?pKey=2878225665757560&focus=photo) | Visual estimate | 2 | 7.1 | Workshop. Two levels of glazing divided by a wide yellow strip under a flat parapet. |
| [w48977904](https://www.openstreetmap.org/way/48977904) | [Mapillary, rsandu](https://www.mapillary.com/app/?pKey=316795376489442&focus=photo) | Visual estimate | 4 | 14 | Four tiers of paired rectangular openings. Roof profile simplified at the parapet. |
| [w51572143](https://www.openstreetmap.org/way/51572143) | [Mapillary, rsandu](https://www.mapillary.com/app/?pKey=569004007416939&focus=photo) | Visual estimate | 1 | 3.3 | Single gatehouse window tier beneath a deep flat canopy. |

## Floreasca

### Mozart and Georges Bizet

The [photographs and oblique views](floreasca-mozart.md) support two
occupied floors on each of these buildings. Eaves heights and the roof
rises are estimates. The total includes the roof.

| OSM building | Street photograph | Eaves (m) | Roof | Total (m) |
| --- | --- | ---: | --- | ---: |
| [w39348912](https://www.openstreetmap.org/way/39348912) | [Mozart 16](https://www.mapillary.com/app/?pKey=3638946206330879&focus=photo) | 6.6 | Gabled | 9.0 |
| [w39348913](https://www.openstreetmap.org/way/39348913) | [Short ochre block north of Mozart 18](https://www.mapillary.com/app/?pKey=945834342841503&focus=photo) | 6.4 | Hipped | 8.0 |
| [w39348401](https://www.openstreetmap.org/way/39348401) | [Georges Bizet 2](https://www.mapillary.com/app/?pKey=582293686078258&focus=photo) | 5.8 | Gabled | 8.4 |

The [Mozart 18 roof](https://www.openstreetmap.org/way/39348911) keeps its mapped
floor count. The [block west of the corner](https://www.openstreetmap.org/way/39348915)
has a roof colour observation only. Both are recorded separately in the
appearance review.

### Cornescu and nearby streets

The [Cornescu 14 plan](https://doc.pmb.ro/consiliu/sedinte/372/oz/7420.pdf#page=5)
labels existing buildings on both sides of Școala Floreasca, Tudor Vianu and
Marcel Andreescu. Matching uses the order of the plots, outline and orientation.
Some OSM address points sit near a neighbouring wall. Each model keeps its
original footprint, including where one outline spans several façades.
The estimates follow the main visible building in those cases.
The plan gives floor counts. Roof heights and profiles are approximate.
The street views at Tudor Vianu 20 and Naum Râmniceanu 25 apply to both
the Floreasca and Romană packs.

| OSM ID | Source | Recorded levels | Model rows | Top (m) | Evidence and limits |
| --- | --- | --- | ---: | ---: | --- |
| [w1441700124](https://www.openstreetmap.org/way/1441700124) | [Property INDEX](https://www.propertyindex.ro/uploads/2025/12/Tudor-Vianu-20-2.jpg) · [Photo](https://www.propertyindex.ro/uploads/2025/12/Tudor-Vianu-20a-2.jpg) | Visual estimate | 2 | 7.25 | Tudor Vianu 20. Apricot plaster on the projecting upper floor beside the enclosed corner balcony over the garage. The same facade appears from 20A. The colour excludes the fence and adjacent white return. |
| [w1441704039](https://www.openstreetmap.org/way/1441704039) | [Property INDEX](https://www.propertyindex.ro/uploads/2025/12/Naum-Ramniceanu-25-2.jpg) · [Photo](https://www.propertyindex.ro/uploads/2025/12/Naum-Ramniceanu-25-0.jpg) | Visual estimate | 2 | 8.6 | Naum Râmniceanu 25. Pale grey beige wall around the tall dark central pane, at the far end of the drive. Door and one upper tier, excluding the row of portholes beneath the parapet. The houses flanking the entrance are separate outlines. |
| [w1189550037](https://www.openstreetmap.org/way/1189550037) | [Cornescu 14 plan](https://doc.pmb.ro/consiliu/sedinte/372/oz/7420.pdf#page=5) · [Property INDEX](https://www.propertyindex.ro/uploads/2023/07/Cornescu-3-Property-Index-Residential-Gb-Properties-2.jpg) | P+1 | 2 | 7.8 | Cornescu 1. First plot at Tudor Vianu, one lot south of 3, P+1. Count covers the main house only. |
| [w1068718914](https://www.openstreetmap.org/way/1068718914) | [Cornescu 14 plan](https://doc.pmb.ro/consiliu/sedinte/372/oz/7420.pdf#page=5) · [Property INDEX](https://www.propertyindex.ro/uploads/2023/07/Cornescu-3-Property-Index-Residential-Gb-Properties-2.jpg) | D+P+3E+M | 4 | 15.7 | Cornescu 3. The east-west bar between 1 and the corner site at 5 is labelled D+P+3E+M. Count excludes the semibasement and mansard. |
| [w547626906](https://www.openstreetmap.org/way/547626906) | [Cornescu 14 plan](https://doc.pmb.ro/consiliu/sedinte/372/oz/7420.pdf#page=5) | P | 1 | 4.51 | Cornescu 8. The first shallow bar on the east side just south of the low house at 10 opposite Școala Floreasca. Marked P. OSM omits some structures farther east on that parcel. |
| [w472154350](https://www.openstreetmap.org/way/472154350) | [Cornescu 14 plan](https://doc.pmb.ro/consiliu/sedinte/372/oz/7420.pdf#page=5) · [Property INDEX](https://www.propertyindex.ro/uploads/2024/01/Scoala-Floreasca-23-Property-Index-1.jpg) | P+2 | 3 | 10.3 | Școala Floreasca 21A and 23. P+2 on both adjoining lots. A single OSM polygon combines their stepped rear alignment. Enclosed terrace simplified. |
| [w472154356](https://www.openstreetmap.org/way/472154356) | [Cornescu 14 plan](https://doc.pmb.ro/consiliu/sedinte/372/oz/7420.pdf#page=5) · [Property INDEX](https://www.propertyindex.ro/uploads/2024/01/Scoala-Floreasca-25-Property-Index-2.jpg) | P+2 | 3 | 10.65 | Școala Floreasca 25. P+2, a raised base and two balcony floors. OSM merges the frontage with the much lower house at 27. The model follows the taller, wider part. |
| [w1068718913](https://www.openstreetmap.org/way/1068718913) | [Cornescu 14 plan](https://doc.pmb.ro/consiliu/sedinte/372/oz/7420.pdf#page=5) · [Property INDEX](https://www.propertyindex.ro/residential/scoala-floreasca-29) | P+1+M | 2 | 8.7 | Școala Floreasca 29. Stepped building west of parcel 31. Attic under the sloping roof excluded from the two wall rows. |
| [w1189550040](https://www.openstreetmap.org/way/1189550040) | [Cornescu 14 plan](https://doc.pmb.ro/consiliu/sedinte/372/oz/7420.pdf#page=5) | P | 1 | 4.27 | Școala Floreasca 38. West of 40, ground-floor house with the recessed street wall. Marked P. |
| [w1068718929](https://www.openstreetmap.org/way/1068718929) | [Cornescu 14 plan](https://doc.pmb.ro/consiliu/sedinte/372/oz/7420.pdf#page=5) | P | 1 | 4.32 | Școala Floreasca 40. The narrow stepped house immediately west of 42 is P, excluding the garden fence. |
| [w1189550038](https://www.openstreetmap.org/way/1189550038) | [Cornescu 14 plan](https://doc.pmb.ro/consiliu/sedinte/372/oz/7420.pdf#page=5) | P+1 | 2 | 6.4 | Școala Floreasca 42. The stepped front house at the southeast end of the row is P+1. The mapped 42A node also falls near this front footprint. |
| [w1189550039](https://www.openstreetmap.org/way/1189550039) | [Cornescu 14 plan](https://doc.pmb.ro/consiliu/sedinte/372/oz/7420.pdf#page=5) | P+1 | 2 | 8.18 | The separate rear outline directly south of Școala Floreasca 42, north of Tudor Vianu 41, is P+1. Address markers 42 and 42A both lie on the front footprint. The count uses the rear polygon, without assigning a house number. |
| [w1441700113](https://www.openstreetmap.org/way/1441700113) | [Property INDEX](https://www.propertyindex.ro/uploads/2025/12/Tudor-Vianu-34-0.jpg) | Visual estimate | 2 | 8.35 | Tudor Vianu 34. Warm light plaster beside the tall stair window under the deep dark eaves. Main entrance and one balcony level. Glazing under the smaller top hip is counted as attic. |
| [w472154354](https://www.openstreetmap.org/way/472154354) | [Property INDEX](https://www.propertyindex.ro/uploads/2025/12/Tudor-Vianu-36-3.jpg) · [Photo](https://www.propertyindex.ro/uploads/2025/12/Tudor-Vianu-38-0.jpg) | Visual estimate | 4 | 12.6 | Tudor Vianu 36. Cream wall next to the glazed stair slot, with burgundy horizontal stripes excluded. The gallery pin falls inside the outline between 34 and 38 despite an offset address node. A wider view from 38 shows a raised ground and three upper tiers. |
| [w1068718930](https://www.openstreetmap.org/way/1068718930) | [Cornescu 14 plan](https://doc.pmb.ro/consiliu/sedinte/372/oz/7420.pdf#page=5) · [Property INDEX](https://www.propertyindex.ro/residential/tudor-vianu-37) | P+1 | 2 | 8.6 | Tudor Vianu 37. The stepped plot between 35 and 39. P+1. The model approximates the roof over the twin dormers. |
| [w472154308](https://www.openstreetmap.org/way/472154308) | [Property INDEX](https://www.propertyindex.ro/uploads/2025/12/Tudor-Vianu-38-4.jpg) | Visual estimate | 4 | 13.35 | Tudor Vianu 38. Light grey render on the broad block immediately east of the striped house. Three large recessed balcony levels above the raised entrance. The small gabled front at 40 to the left has no separate OSM outline. The estimate covers the larger building. |
| [w1068718931](https://www.openstreetmap.org/way/1068718931) | [Cornescu 14 plan](https://doc.pmb.ro/consiliu/sedinte/372/oz/7420.pdf#page=5) · [Property INDEX](https://www.propertyindex.ro/uploads/2025/12/Tudor-Vianu-39-4.jpg) | P+1 | 2 | 8.15 | Tudor Vianu 39. Narrow plot between 37 and 41. Two main rows over a recessed garage and stair. The catalogue marker falls inside the polygon. |
| [w1068718932](https://www.openstreetmap.org/way/1068718932) | [Cornescu 14 plan](https://doc.pmb.ro/consiliu/sedinte/372/oz/7420.pdf#page=5) · [Property INDEX](https://www.propertyindex.ro/uploads/2025/12/Tudor-Vianu-41-5.jpg) | P+5 | 6 | 19.2 | Tudor Vianu 41. Stepped plot immediately west of Cornescu 1. Four balcony rows above the ground level. The plan includes a further top level. The street wall has left loggias, right French windows behind dark rails and a brown projecting frame. The eastern return has its own pale balcony fronts. The model simplifies the upper setback. Railing dimensions, balcony projection and paint shades are estimates. |
| [w1100942502](https://www.openstreetmap.org/way/1100942502) | [Property INDEX](https://www.propertyindex.ro/uploads/2025/12/Tudor-Vianu-42-0.jpg) | Visual estimate | 5 | 15.9 | Tudor Vianu 42. Pale sand bands between two enclosed and two open balcony levels above the garage. The close-set single-storey pale wing at 44 has no distinct footprint here. One colour and height describe the larger block only. |
| [w1068718933](https://www.openstreetmap.org/way/1068718933) | [Property INDEX](https://www.propertyindex.ro/uploads/2025/12/Tudor-Vianu-50-1.jpg) | Visual estimate | 1 | 4.65 | Tudor Vianu 50. The low transverse house on the southern side opposite Cornescu, immediately east of the pitched roof at 48. Near-white side wall with only small high openings above the salmon tile plinth. One wall tier under a shallow gable. Catalogue pin inside the short bar. |
| [w1441700114](https://www.openstreetmap.org/way/1441700114) | [Property INDEX](https://www.propertyindex.ro/uploads/2025/12/Dionisie-Fotino-41-5.jpg) | Visual estimate | 3 | 9.6 | Dionisie Fotino 41. Pale warm inset between terracotta edges. Garage tier and two above. House immediately west of the screened corner at 43. The short gate wall beyond it at 39 is excluded. |
| [w1441700115](https://www.openstreetmap.org/way/1441700115) | [Property INDEX](https://www.propertyindex.ro/uploads/2025/12/Dionisie-Fotino-43-1.jpg) | Visual estimate | 3 | 10.2 | Dionisie Fotino 43. Grey-brown vertical screens on the street face, separate from the glazed end. Two screened balcony tiers above a recessed entrance behind a matching slatted gate. Marker and address both inside the corner plot. |
| [w373440320](https://www.openstreetmap.org/way/373440320) | [Cornescu 14 plan](https://doc.pmb.ro/consiliu/sedinte/372/oz/7420.pdf#page=5) | P+1 | 2 | 7.55 | Marcel Andreescu 44. First of the two joined elongated plots at 44 and 46, south side. Marked P+1. |
| [w203630336](https://www.openstreetmap.org/way/203630336) | [Cornescu 14 plan](https://doc.pmb.ro/consiliu/sedinte/372/oz/7420.pdf#page=5) | D+P+1 | 2 | 8.5 | Marcel Andreescu 46. The eastern half of the narrow pair, marked D+P+1. Excludes the semi-basement. |
| [w373440318](https://www.openstreetmap.org/way/373440318) | [Cornescu 14 plan](https://doc.pmb.ro/consiliu/sedinte/372/oz/7420.pdf#page=5) | P+1 | 2 | 7.7 | Marcel Andreescu 48. The shorter west half of the second pair, marked P+1. Uses the lot shape and sequence because the boundary numbers are offset. |
| [w373440256](https://www.openstreetmap.org/way/373440256) | [Cornescu 14 plan](https://doc.pmb.ro/consiliu/sedinte/372/oz/7420.pdf#page=5) | D+P+2+M | 3 | 11.7 | Marcel Andreescu 50. The longer east half of the second pair before the narrow plot at 52, marked D+P+2+M. The attic and semi-basement are excluded. |
| [w1068718909](https://www.openstreetmap.org/way/1068718909) | [Cornescu 14 plan](https://doc.pmb.ro/consiliu/sedinte/372/oz/7420.pdf#page=5) | P+1 | 2 | 7.65 | Banul Antonache 13. P+1 on the northwest corner of the junction with Marcel Andreescu. The short perpendicular structure behind it belongs to a separate outline. |
| [w547822237](https://www.openstreetmap.org/way/547822237) | [Property INDEX](https://www.propertyindex.ro/uploads/2025/02/Banu-Antonache-33-5.jpg) · [Photo](https://www.propertyindex.ro/uploads/2025/02/Banu-Antonache-35-4.jpg) | Visual estimate | 1 | 4.05 | Banul Antonache 33–35. Low linked front with chalky grey-white render at the sloping fascia over the dark openings. The red canopy at 33 and the black hexagons near 35 are excluded from the swatch. The number 35 is visible in the adjoining view. |
| [w203630335](https://www.openstreetmap.org/way/203630335) | [Property INDEX](https://www.propertyindex.ro/uploads/2025/02/Banu-Antonache-49-0-Copy.jpg) · [Photo](https://www.propertyindex.ro/uploads/2025/02/Banu-Antonache-49-1.jpg) | Visual estimate | 4 | 13.7 | Banul Antonache 49. Warm ivory side wall against the blue glazed neighbour. The recessed ground floor and three balcony rows share the same outline. A roof enclosure is visible beyond the parapet and is excluded. |
| [w547626921](https://www.openstreetmap.org/way/547626921) | [Cornescu 14 plan](https://doc.pmb.ro/consiliu/sedinte/372/oz/7420.pdf#page=5) | P+2 | 3 | 9.7 | Ștefan Negulescu 52. The narrow plot just west of the broad P+4 rectangle at 54 is P+2. OSM places the sign for 54 on this outline. The floor count follows the plan geometry. |
| [w547626904](https://www.openstreetmap.org/way/547626904) | [Cornescu 14 plan](https://doc.pmb.ro/consiliu/sedinte/372/oz/7420.pdf#page=5) | P+4 | 5 | 17.3 | Ștefan Negulescu 54. Broad rectangle on the south side between the narrow plot at 52 and the houses fronting Banul Antonache. P+4. Uses the parcel widths and orientation because the mapped number sits near the adjacent narrow outline. |
| [w245414395](https://www.openstreetmap.org/way/245414395) | [Property INDEX](https://www.propertyindex.ro/uploads/2026/12/Turbinei-27-1.jpg) · [Photo](https://www.propertyindex.ro/uploads/2026/12/Turbinei-27-2.jpg) | Visual estimate | 4 | 13.2 | Turbinei 25–27. The new white block with honey-coloured panels has three main levels and one recessed upper tier. The same gallery includes the low house photographed in 2014 before replacement. |

### Calea Floreasca and other approaches

| OSM ID | Source | Recorded levels | Model rows | Top (m) | Evidence and limits |
| --- | --- | --- | ---: | ---: | --- |
| [w1449310899](https://www.openstreetmap.org/way/1449310899) | [Mapillary, kaartcam](https://www.mapillary.com/app/?pKey=2445911465552255&focus=photo) | Visual estimate | 1 | 5.8 | Raised off-white wall under a separate red-clad loft. |
| [w203630325](https://www.openstreetmap.org/way/203630325) | [Mapillary, SIMS](https://www.mapillary.com/app/?pKey=1410290486309209&focus=photo) | Visual estimate | 4 | 13.2 | Four tiers with long curving rails above the recessed base. |
| [w203630332](https://www.openstreetmap.org/way/203630332) | [Mapillary, SIMS](https://www.mapillary.com/app/?pKey=954371086420543&focus=photo) | Visual estimate | 5 | 16.2 | Three main dark bands and a setback over the glazed entrance. |
| [w245345961](https://www.openstreetmap.org/way/245345961) | [Mapillary, kaartcam](https://www.mapillary.com/app/?pKey=1123044398173814&focus=photo) | Visual estimate | 2 | 7.4 | Two rows at the adjoining grey and white houses. Small attic lights at the eaves. |
| [w245345962](https://www.openstreetmap.org/way/245345962) | [Mapillary, SIMS](https://www.mapillary.com/app/?pKey=966072655057543&focus=photo) | Visual estimate | 2 | 8.2 | Tall arched lower opening and upper windows under deep overhanging eaves. |
| [w245345963](https://www.openstreetmap.org/way/245345963) | [Mapillary, SIMS](https://www.mapillary.com/app/?pKey=432796996149680&focus=photo) | Visual estimate | 2 | 7.4 | Two tiers in a long taupe wall under the dark eaves. |
| [w245345965](https://www.openstreetmap.org/way/245345965) | [Mapillary, kaartcam](https://www.mapillary.com/app/?pKey=180631720641802&focus=photo) | Visual estimate | 2 | 8.2 | Two tall tiers under the dark projecting eaves. A low dormer sits above the cornice. |
| [w245345979](https://www.openstreetmap.org/way/245345979) | [Mapillary, kaartcam](https://www.mapillary.com/app/?pKey=309630547288698&focus=photo) | Visual estimate | 2 | 7.2 | Two rows around the arch. Shallow overhanging eaves. |
| [w245345981](https://www.openstreetmap.org/way/245345981) | [Mapillary, kaartcam](https://www.mapillary.com/app/?pKey=309630547288698&focus=photo) | Visual estimate | 2 | 7.2 | Two tiers, including the high window and the pointed recess on the apricot half. |
| [w245407582](https://www.openstreetmap.org/way/245407582) | [Mapillary, SIMS](https://www.mapillary.com/app/?pKey=459324286577189&focus=photo) | Visual estimate | 2 | 7.8 | Two cream and ochre tiers below the hip beside the taller corner block. |
| [w245407586](https://www.openstreetmap.org/way/245407586) | [Mapillary, SIMS](https://www.mapillary.com/app/?pKey=3791288494443572&focus=photo) | Visual estimate | 1 | 6.9 | One arched tier over a high stone base under three small dormers. |
| [w245407587](https://www.openstreetmap.org/way/245407587) | [Mapillary, SIMS](https://www.mapillary.com/app/?pKey=411273808335743&focus=photo) | Visual estimate | 1 | 6.1 | One arched tier below the red roof behind the high wall. |
| [w245414405](https://www.openstreetmap.org/way/245414405) | [PMB U.R.1](https://doc.pmb.ro/consiliu/dezbatere/1505/1586875235puz_calea_floreasca_nr_66_sector_1.pdf#page=33) | P+1 | 2 | 8.15 | Turbinei 18–20. Both joined P+1 halves on the west side in the first pair facing Turbinei south of Aviator Muntenescu. Excludes the pair facing Muntenescu. |
| [w245414381](https://www.openstreetmap.org/way/245414381) | [PMB U.R.1](https://doc.pmb.ro/consiliu/dezbatere/1505/1586875235puz_calea_floreasca_nr_66_sector_1.pdf#page=33) · [Photo](https://www.spatii-de-birouri.ro/uploads/nchiriere-spaiu-birou-n-floreasca-60/floreasca-60-poza-drona-1-.webp) | P+1 | 2 | 8.15 | Turbinei 22–24. The next joined pair immediately south of 18–20. P+1 on each half. Hipped roofs visible in the Activ drone gallery. |
| [w245414398](https://www.openstreetmap.org/way/245414398) | [PMB U.R.1](https://doc.pmb.ro/consiliu/dezbatere/1505/1586875235puz_calea_floreasca_nr_66_sector_1.pdf#page=33) · [Photo](https://www.mapillary.com/app/?pKey=432764716373873&focus=photo) | P+1 | 2 | 8.1 | Western half of the P+1 pair on Aviator Muntenescu, parallel to the street. Apricot wall. SIMS, Mapillary. |
| [w547822999](https://www.openstreetmap.org/way/547822999) | [PMB U.R.1](https://doc.pmb.ro/consiliu/dezbatere/1505/1586875235puz_calea_floreasca_nr_66_sector_1.pdf#page=33) · [Photo](https://www.mapillary.com/app/?pKey=7348289001960880&focus=photo) | P+1 | 2 | 8.1 | Eastern half of the P+1 pair on Aviator Muntenescu, at Turbinei. Taupe wall. SIMS, Mapillary. |
| [w245414401](https://www.openstreetmap.org/way/245414401) | [PMB U.R.1](https://doc.pmb.ro/consiliu/dezbatere/1505/1586875235puz_calea_floreasca_nr_66_sector_1.pdf#page=33) | P+1 | 2 | 8.2 | Turbinei 53. Transverse house east of the long office at Floreasca 54. The [two muted red hips](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/56102/19/189712/300156) are drawn as one. |
| [w245414416](https://www.openstreetmap.org/way/245414416) | [PMB U.R.1](https://doc.pmb.ro/consiliu/dezbatere/1505/1586875235puz_calea_floreasca_nr_66_sector_1.pdf#page=33) · [West wall](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/12718/19/189712/300156) | P+2E | 3 | 11.4 | East of Floreasca 50, transverse footprint immediately south of Turbinei 53. The plan prints P+2E. Allow 3.3 m per floor and 1.5 m for plinth and shallow mixed roof, drawn flat. Vantor, 5 September 2025, via Esri. |
| [w245414396](https://www.openstreetmap.org/way/245414396) | [PMB U.R.1](https://doc.pmb.ro/consiliu/dezbatere/1505/1586875235puz_calea_floreasca_nr_66_sector_1.pdf#page=33) · [GOLAZO, January 2026](https://golazo.ro/storage/2026-01-22/254762/DJI_0756.JPG) | P+1 | 2 | 8.31 | Second lot south of Turbinei 53. The [2023 hip](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/56102/19/189713/300156) was difficult to read in the [September 2025 aerial](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/12718/19/189713/300156). The [March 2026 view across the stands](https://www.sport.ro/liga-1/cum-arata-stadionul-stefan-cel-mare-in-ce-stadiu-sunt-lucrarile.html) confirms the dark hip and dormer above two short windows. |
| [w1100942781](https://www.openstreetmap.org/way/1100942781) | [GOLAZO, January 2026](https://golazo.ro/storage/2026-01-22/254762/DJI_0756.JPG) · [August 2024](https://golazo.ro/storage/2024-08-20/21560/DJI_0147.jpg) | Visual count | 2 | 8.15 | Yellow house between the stadium and rear of Calea Floreasca 42. Upper balcony at the south and cross gable on the east. Allow 2.9 m per floor plus 2.35 m for the roof. See [Dinamo north](dinamo-north.md). |
| [w1441704035](https://www.openstreetmap.org/way/1441704035) | [PMB U.R.1](https://doc.pmb.ro/consiliu/dezbatere/1505/1586875235puz_calea_floreasca_nr_66_sector_1.pdf#page=33) | P+1 | 2 | 6.4 | Calea Floreasca 69B. The short recessed yellow footprint immediately behind the street shop at 69, south of Tudor Vianu. P+1E, excluding any basement. |
| [w1100942780](https://www.openstreetmap.org/way/1100942780) | [PMB U.R.1](https://doc.pmb.ro/consiliu/dezbatere/1505/1586875235puz_calea_floreasca_nr_66_sector_1.pdf#page=33) | P+1 | 2 | 7.4 | Calea Floreasca 73. Chamfered shop corner immediately north of Tudor Vianu opposite 68. P+1E and commercial dot. |
| [w1068718912](https://www.openstreetmap.org/way/1068718912) | [Plan](https://doc.pmb.ro/consiliu/sedinte/372/oz/7420.pdf#page=5) · [Photo](https://www.propertyindex.ro/uploads/2023/07/Cornescu-9-Property-Index-Residential-Gb-Properties-09.jpg) | D+P+2 | 3 | 10.4 | Cornescu 13. The projecting sand-coloured wall above the parked van is between 11B and the side street. |
| [w467996546](https://www.openstreetmap.org/way/467996546) | [Plan](https://doc.pmb.ro/consiliu/sedinte/372/oz/7420.pdf#page=5) · [Photo](https://www.propertyindex.ro/uploads/2023/07/Cornescu-9-Property-Index-Residential-Gb-Properties-09.jpg) | D+P+2E+M | 3 | 11.6 | Cornescu 15. Two long rows of glazing above the recessed base, north of Banul Antonache. |
| [w245407584](https://www.openstreetmap.org/way/245407584) | [Property INDEX](https://www.propertyindex.ro/uploads/2024/05/Calea-Floreasca-61-Patrimoniu-Arhitectural-Bucuresti-2.jpg) · [Photo](https://www.propertyindex.ro/uploads/2024/05/Calea-Floreasca-61-Patrimoniu-Arhitectural-Bucuresti-7.jpg) | Visual estimate | 2 | 8.6 | Calea Floreasca 59. Two tiers beneath the hipped roof on the left of number 61. |
| [w245407580](https://www.openstreetmap.org/way/245407580) | [Property INDEX](https://www.propertyindex.ro/uploads/2024/05/Calea-Floreasca-61-Patrimoniu-Arhitectural-Bucuresti-4.jpg) · [Photo](https://www.propertyindex.ro/uploads/2023/12/Calea-Floreasca-61-Property-Index-2.jpg) | Visual estimate | 1 | 7.35 | Calea Floreasca 61. One raised wall tier with tall arched windows over a plinth and basement windows. Hipped roof, no full upper storey. |
| [w245414399](https://www.openstreetmap.org/way/245414399) | [Property INDEX](https://www.propertyindex.ro/uploads/2024/05/Calea-Floreasca-69-Patrimoniu-Arhitectural-Bucuresti-3.jpg) · [Photo](https://www.propertyindex.ro/uploads/2024/05/Calea-Floreasca-69-Patrimoniu-Arhitectural-Bucuresti-1.jpg) | Visual estimate | 2 | 7.25 | Calea Floreasca 69. Tan shop opening at grade below a single upper rank of rectangular windows and a straight parapet. |
| [w203630316](https://www.openstreetmap.org/way/203630316) | [Property INDEX](https://www.propertyindex.ro/uploads/2024/12/Calea-Floreasca-76-5.jpg) · [Plan](https://doc.pmb.ro/consiliu/dezbatere/1505/1586875235puz_calea_floreasca_nr_66_sector_1.pdf#page=33) | Visual estimate | 2 | 8.45 | Calea Floreasca 74. The separate group to the right (south) of 76 across the garden opening. Ground and one upper tier, hipped roof. P+1 at the same position on the upper part of the municipal plan. |
| [w203630337](https://www.openstreetmap.org/way/203630337) | [Property INDEX](https://www.propertyindex.ro/uploads/2024/12/Calea-Floreasca-76-3.jpg) · [Photo](https://www.propertyindex.ro/uploads/2024/12/Calea-Floreasca-76-7.jpg) | Visual estimate | 2 | 8.65 | Calea Floreasca 76. Red outline marks the right half of the pair north of the garden. Arched opening under one upper tier, hipped roof. Count excludes the dormer. |
| [w245414379](https://www.openstreetmap.org/way/245414379) | [Property INDEX](https://www.propertyindex.ro/uploads/2024/05/Calea-Floreasca-83-Patrimoniu-Arhitectural-Bucuresti-1.jpg) · [Photo](https://www.propertyindex.ro/uploads/2024/05/Calea-Floreasca-83-Patrimoniu-Arhitectural-Bucuresti-2.jpg) | Visual estimate | 1 | 6.2 | Calea Floreasca 83. Single wall storey below the steep brown roof next to the grey corner shop at 85. Excludes the recessed dormer. |
| [w1100942503](https://www.openstreetmap.org/way/1100942503) | [Cornescu 14, table](https://doc.pmb.ro/legis/acteinterne/2018/37613/AnexaH074_18.pdf#page=3) · [Property INDEX](https://www.propertyindex.ro/uploads/2024/05/Calea-Floreasca-85-Patrimoniu-Arhitectural-Bucuresti-5.jpg) | P+1 | 2 | 7 | Calea Floreasca 85. The arched bay over the blue shop has two wall tiers. The left half has a lower eave and dormer. Two represents the tallest full-height bay only. |
| [w1068718938](https://www.openstreetmap.org/way/1068718938) | [Cornescu 14, table](https://doc.pmb.ro/legis/acteinterne/2018/37613/AnexaH074_18.pdf#page=3) · [Article 4](https://doc.pmb.ro/legis/acteinterne/2018/37613/AnexaH074_18.pdf#page=5) | P+Pod | 1 | 7 | Cornescu 12. Article 4 identifies the house immediately south of 14 as P+Pod. The table calls it P+M. Both show one full wall tier. Attic occupancy is uncertain. |
| [w39348405](https://www.openstreetmap.org/way/39348405) | [Property INDEX](https://www.propertyindex.ro/uploads/2023/07/Puccini-21-Property-Index-Residential-Gb-Properties-4.jpg) · [Photo](https://www.propertyindex.ro/uploads/2023/07/Puccini-21-Property-Index-Residential-Gb-Properties-3.jpg) | Visual estimate | 5 | 16.8 | Giacomo Puccini 21. Rotate the fourth gallery photo clockwise. Raised ground-floor windows over the garage plus four glazed bays in a stack beneath the terrace railing. No extra garage tier. |
| [w373533493](https://www.openstreetmap.org/way/373533493) | [Property INDEX](https://www.propertyindex.ro/uploads/2023/03/rahmaninov-4a-property-index-residential-gb-real-estate-3.jpg) · [Photo](https://www.propertyindex.ro/uploads/2023/03/rahmaninov-4a-property-index-residential-gb-real-estate-4.jpg) | Visual estimate | 5 | 16.9 | Rahmaninov 4A. Ground plus four balcony rows in the main wall. An additional recessed roof structure with a clerestory is visible at left. The five-tier count excludes that setback. |
| [w472154310](https://www.openstreetmap.org/way/472154310) | [Property INDEX](https://www.propertyindex.ro/uploads/2023/07/Cornescu-9-Property-Index-Residential-Gb-Properties-10.jpg) · [Photo](https://www.propertyindex.ro/uploads/2023/07/Cornescu-9-Property-Index-Residential-Gb-Properties-01.jpg) | Visual estimate | 4 | 14.6 | Cornescu 9. The building behind the green gate has four visible wall tiers on the white end, also legible as the ground, two curved bay levels and a recessed top under the red eaves. Excludes below-grade garages. The yellow garage façade to the north is a different entry. |
| [w245414383](https://www.openstreetmap.org/way/245414383) | [Mapillary, SIMS](https://www.mapillary.com/app/?pKey=362941136238691&focus=photo) | Visual estimate | 3 | 12.2 | Three tiers including the glazed base. Two small dormers in the red attic. |
| [w245414391](https://www.openstreetmap.org/way/245414391) | [Mapillary, kaartcam](https://www.mapillary.com/app/?pKey=479102893364084&focus=photo) | Visual estimate | 2 | 8.3 | Two rows and a small dormer on the grey half beside the pink house. |
| [w245414406](https://www.openstreetmap.org/way/245414406) | [Mapillary, SIMS](https://www.mapillary.com/app/?pKey=1093743701716182&focus=photo) | Visual estimate | 4 | 13.7 | Rounded white window bands on three upper levels over a dark shop. |
| [w245414412](https://www.openstreetmap.org/way/245414412) | [Mapillary, SIMS](https://www.mapillary.com/app/?pKey=1487161088904339&focus=photo) | Visual estimate | 4 | 13.3 | Three main upper windows in the narrow white bay above the entrance level. |
| [w245418759](https://www.openstreetmap.org/way/245418759) | [Mapillary, SIMS](https://www.mapillary.com/app/?pKey=423432353872482&focus=photo) | Visual estimate | 2 | 7.8 | Two bands of windows over the partly sunk garage. |
| [w245418761](https://www.openstreetmap.org/way/245418761) | [Mapillary, SIMS](https://www.mapillary.com/app/?pKey=3691208617815807&focus=photo) | Visual estimate | 3 | 10.8 | Three principal rows and a partly exposed basement beneath the entrance steps. |
| [w245418763](https://www.openstreetmap.org/way/245418763) | [Mapillary, SIMS](https://www.mapillary.com/app/?pKey=819617050013648&focus=photo) | Visual estimate | 2 | 8.1 | Arched ground-floor windows and rectangular upper windows beneath a small dormer. |
| [w248477089](https://www.openstreetmap.org/way/248477089) | [Mapillary, SIMS](https://www.mapillary.com/app/?pKey=1114346386461598&focus=photo) | Visual estimate | 1 | 5.1 | Single row over a raised dark base. Low pitched roof. |
| [w248477090](https://www.openstreetmap.org/way/248477090) | [Mapillary, SIMS](https://www.mapillary.com/app/?pKey=980271716957057&focus=photo) | Visual estimate | 3 | 9.9 | Two rows and a recessed balcony floor. The short tiled entry canopy is separate. |
| [w248477091](https://www.openstreetmap.org/way/248477091) | [Mapillary, SIMS](https://www.mapillary.com/app/?pKey=427828769986782&focus=photo) | Visual estimate | 2 | 7.85 | Two ochre wall tiers with a low projecting tiled roof. |
| [w248477092](https://www.openstreetmap.org/way/248477092) | [Mapillary, SIMS](https://www.mapillary.com/app/?pKey=1203915337636877&focus=photo) | Visual estimate | 2 | 7.95 | Two window tiers on the principal volume. Low return at the right is simplified. |
| [w248477094](https://www.openstreetmap.org/way/248477094) | [Mapillary, SIMS](https://www.mapillary.com/app/?pKey=987419929637225&focus=photo) | Visual estimate | 1 | 5.75 | Single low tier and broad inset dormer under the end gable. |
| [w39348922](https://www.openstreetmap.org/way/39348922) | [Mapillary, SIMS](https://www.mapillary.com/app/?pKey=1159400951921118&focus=photo) | Visual estimate | 2 | 9 | Upper row of three windows over a vine-covered ground floor behind a wall. A triangular vent is set high in the roof. |
| [w39348923](https://www.openstreetmap.org/way/39348923) | [Mapillary, SIMS](https://www.mapillary.com/app/?pKey=980929866772615&focus=photo) | Visual estimate | 2 | 7.85 | Two tiers of white-framed windows below the eaves behind a white boundary wall. |
| [w39349704](https://www.openstreetmap.org/way/39349704) | [Mapillary, SIMS](https://www.mapillary.com/app/?pKey=1787718751711878&focus=photo) | Visual estimate | 2 | 8.5 | Two principal levels plus a raised stair window at the top, with a low garage. |
| [w547820093](https://www.openstreetmap.org/way/547820093) | [Mapillary, kaartcam](https://www.mapillary.com/app/?pKey=216692646630063&focus=photo) | Visual estimate | 1 | 6.9 | Tall arched windows in one tier, with two dormers above the salmon wall. |
| [w547820094](https://www.openstreetmap.org/way/547820094) | [Mapillary, SIMS](https://www.mapillary.com/app/?pKey=3808515846035664&focus=photo) | Visual estimate | 1 | 6.9 | Three arched windows and an attic dormer over a raised stone base. |
| [w547823008](https://www.openstreetmap.org/way/547823008) | [Mapillary, SIMS](https://www.mapillary.com/app/?pKey=1487161088904339&focus=photo) | Visual estimate | 1 | 4.85 | One low pink floor with a small skylight in the grey roof. |

## Romană

| OSM ID | Source | Recorded levels | Model rows | Top (m) | Evidence and limits |
| --- | --- | --- | ---: | ---: | --- |
| [w1418769474](https://www.openstreetmap.org/way/1418769474) | [Mapillary, danieljh](https://www.mapillary.com/app/?pKey=469847150792539&focus=photo) | Visual estimate | 2 | 13.2 | Two ornate tiers with tall windows above a high basement. Grey mansard with a prominent dormer. |
| [w1441705293](https://www.openstreetmap.org/way/1441705293) | [ARCEN 6995](https://catalogbucuresti.info/img/6995/24698.jpeg) | D+P+1+M | 2 | 10 | Bd. Lascăr Catargiu 4. Two full levels below square and round dormers. Red patterned panels at a narrow arch over the entrance. |
| [w1449310931](https://www.openstreetmap.org/way/1449310931) | [ARCEN 8678](https://catalogbucuresti.info/img/8678/29830.png) | P | 1 | 5 | Str. Grigore Alexandrescu 31 (corp 2). Small rear wing behind the garage doors at No. 31. Roof visible from above. Tier count follows the record. |
| [w1449310933](https://www.openstreetmap.org/way/1449310933) | [ARCEN 7582](https://catalogbucuresti.info/img/7582/26755.jpg) | P+1 | 2 | 8 | Str. Grigore Alexandrescu 44. Pale two-tier side wing at the No. 44 gate, with a ground-floor arch. Rear construction excluded. |
| [w1449310936](https://www.openstreetmap.org/way/1449310936) | [ARCEN 8677](https://catalogbucuresti.info/img/8677/29829.jpg) | P+1 | 2 | 7 | Str. Grigore Alexandrescu 31 (corp 1). Pink wing rising behind the red garage. Upper window under a projecting roof. |
| [w1449310938](https://www.openstreetmap.org/way/1449310938) | [ARCEN 7572](https://catalogbucuresti.info/img/7572/26728.jpg) | D+P+M | 1 | 6 | Str. Grigore Alexandrescu 35. Clothing business in a raised villa. Two tall windows and a gate-height arched doorway below an ornamental mansard. |
| [w1449310939](https://www.openstreetmap.org/way/1449310939) | [ARCEN 7574](https://catalogbucuresti.info/img/7574/30425.jpg) | D+P+1+M | 2 | 10 | Str. Grigore Alexandrescu 37. Two buff lower levels behind the gate. Projecting red upper volume is recorded as attic space. |
| [w1449310940](https://www.openstreetmap.org/way/1449310940) | [ARCEN 7577](https://catalogbucuresti.info/img/7577/26742.jpg) | P+M | 1 | 6 | Str. Grigore Alexandrescu 39. Ornamental frames and rounded engaged columns at the notary office. The frontage has no broad retail glazing. |
| [w1516933652](https://www.openstreetmap.org/way/1516933652) | [ARCEN 8671](https://catalogbucuresti.info/img/8671/29815.jpg) | P | 1 | 5 | Str. Grigore Alexandrescu 28. Tall single residential tier behind the tree with white lintels and low stone balustrades below the windows. |
| [w1516933653](https://www.openstreetmap.org/way/1516933653) | [ARCEN 8670](https://catalogbucuresti.info/img/8670/29814.jpg) | D+P+1 | 2 | 8 | Str. Grigore Alexandrescu 26. No. 26 gate plate and tall round openings along a narrow side passage. Tier count follows the profile as the upper storey is partly screened. |
| [w1516933654](https://www.openstreetmap.org/way/1516933654) | [ARCEN 8669](https://catalogbucuresti.info/img/8669/29811.jpg) | P+1 | 2 | 7 | Str. Grigore Alexandrescu 24. Two tiers on the projecting corner bay with a short roof overhang and an enclosed courtyard. |
| [w171045064](https://www.openstreetmap.org/way/171045064) | [ARCEN 7033](https://catalogbucuresti.info/img/7033/24864.jpeg) | D+P+2+M | 3 | 13 | Str. Viișoarei 2. Curved masonry bands and continuous corner windows. Raised basement and upper attic excluded. |
| [w171045068](https://www.openstreetmap.org/way/171045068) | [ARCEN 7871](https://catalogbucuresti.info/img/7871/30402.jpg) | D+P+1+M | 2 | 11 | Str. Constantin Daniel 3. Two tall window rows on the vine-covered villa. Roof dormers sit above the cornice. |
| [w171045087](https://www.openstreetmap.org/way/171045087) | [ARCEN 6857](https://catalogbucuresti.info/img/6857/24169.jpeg) | D+P+1+M | 2 | 8 | Piața Romană 8. Casa Sabba Ștefănescu at Dacia 35. Curved corner bay under a tall dormer, with two full tiers below the mansard. |
| [w171045144](https://www.openstreetmap.org/way/171045144) | [ARCEN 8698](https://catalogbucuresti.info/img/8698/29871.jpg) | D+P+4 | 5 | 16 | Str. Povernei 43. Balconies wrapping the corner above a textured plinth. Basement excluded from the five full levels. |
| [w171045145](https://www.openstreetmap.org/way/171045145) | [ARCEN 6969](https://catalogbucuresti.info/img/6969/24587.jpeg) | D+P+1+M | 2 | 11 | Bd. Lascăr Catargiu 8. Two tiers of tall windows below a red mansard. Shallow balconies above the main opening. |
| [w180556781](https://www.openstreetmap.org/way/180556781) | [ARCEN 8655](https://catalogbucuresti.info/img/8655/29775.jpg) | D+P+3 | 4 | 13 | Str. Clopotarii Vechi 14-16. Four stacked balcony bays with a continuous square outer frame. Basement not counted. |
| [w180556782](https://www.openstreetmap.org/way/180556782) | [Mapillary, kaartcam](https://www.mapillary.com/app/?pKey=4072955372743659&focus=photo) | Visual estimate | 10 | 29.6 | I2. Nine tiers of windows over a partly hidden base, including the dark rows below the tree shadows. |
| [w180556824](https://www.openstreetmap.org/way/180556824) | [ARCEN 8654](https://catalogbucuresti.info/img/8654/29774.jpg) | P+M | 1 | 5 | Str. Clopotarii Vechi 12. Single raised tier with paired pediments under a deep frieze. Narrow attic vents above. |
| [w182933477](https://www.openstreetmap.org/way/182933477) | [ARCEN 6958](https://catalogbucuresti.info/img/6958/24541.jpeg) | D+P+M | 1 | 8 | Bd. Lascăr Catargiu 12. One high principal level with arched openings under red tiles. The central projecting gable and separate tower are not counted as full levels. |
| [w206360974](https://www.openstreetmap.org/way/206360974) | [ARCEN 4888](https://catalogbucuresti.info/img/4888/16916.jpg) | P+1E | 2 | 8 | Str. Puţul de Piatră 4. Small central iron balcony, straight upper openings and curved pediments above the ground-floor windows. |
| [w206360987](https://www.openstreetmap.org/way/206360987) | [ARCEN 4889](https://catalogbucuresti.info/img/4889/16917.jpg) | P+4 | 5 | 16 | Str. Puţul de Piatră 6. Garage entry under four upper rows of recessed balconies, framed by a continuous white projection. |
| [w231445015](https://www.openstreetmap.org/way/231445015) | [ARCEN 7573](https://catalogbucuresti.info/img/7573/26732.jpg) | P+1 | 2 | 8 | Str. Grigore Alexandrescu 36 (corp 1). Office villa behind a gate. Rusticated corner under projecting eaves and two straight window rows. |
| [w231445041](https://www.openstreetmap.org/way/231445041) | [ARCEN 7571](https://catalogbucuresti.info/img/7571/26724.jpg) | P | 1 | 6 | Str. Grigore Alexandrescu 34 (corp 1). Raised-window single-storey villa behind the green gate. Decorated lintels and deep cornice. |
| [w231445047](https://www.openstreetmap.org/way/231445047) | [ARCEN 7618](https://catalogbucuresti.info/img/7618/26877.jpg) | P | 1 | 6 | Str. Grigore Alexandrescu 48. Single ornate tier under a dentilled cornice. A moulded triangular pediment frames the window. Roof line partly cropped. |
| [w244846168](https://www.openstreetmap.org/way/244846168) | [ARCEN 8745](https://catalogbucuresti.info/img/8745/29993.png) | P+2 | 3 | 12 | Str. Povernei 6-8 (corp 5). Teaching building, rear right-angled wing only. Flat roof footprint is clear from above. Three tiers from the inventory. |
| [w245083602](https://www.openstreetmap.org/way/245083602) | [ARCEN 8840](https://catalogbucuresti.info/img/8840/30264.jpg) | D+P+M | 1 | 7 | Str. G-ral Constantin Coandă 13 (corp 2). Rear villa behind the gated entrance only. Single pedimented tier under a red-brown dormered upper slope. |
| [w273456872](https://www.openstreetmap.org/way/273456872) | [ARCEN 6994](https://catalogbucuresti.info/img/6994/24693.jpeg) | D+P+1+M | 2 | 13 | Bd. Lascăr Catargiu 39. Embassy villa, with large arched ground openings and upper windows beneath the dormered roof. |
| [w309265224](https://www.openstreetmap.org/way/309265224) | [ARCEN 6999](https://catalogbucuresti.info/img/6999/24719.jpeg) | D+P+3 | 4 | 14 | Bd. Lascăr Catargiu 43. Long rounded balconies at the projecting corner, narrow stair windows and a low parapet. Roof slope is concealed. |
| [w324179820](https://www.openstreetmap.org/way/324179820) | [ARCEN 7002](https://catalogbucuresti.info/img/7002/24735.jpeg) | D+P+1+M | 2 | 13 | Bd. Lascăr Catargiu 46. Projecting corner and deep white cornice under the dormers. Two main wall levels behind the iron fence. |
| [w422640615](https://www.openstreetmap.org/way/422640615) | [ARCEN 6979](https://catalogbucuresti.info/img/6979/24628.jpeg) | D+P+1+M | 2 | 11 | Bd. Lascăr Catargiu 19 (corp 1). Front villa only. Steps lead to the raised entrance and pale corner pilasters. Attic excluded from the wall count. |
| [w45514714](https://www.openstreetmap.org/way/45514714) | [Mapillary, kaartcam](https://www.mapillary.com/app/?pKey=1143043082774385&focus=photo) | Visual estimate | 9 | 26.7 | I1. Eight balcony and window tiers above the entrance. The roof plant is outside the estimate. |
| [w459100710](https://www.openstreetmap.org/way/459100710) | [ARCEN 6431](https://catalogbucuresti.info/img/6431/22351.jpg) | D+P+3 | 4 | 14 | Bd. Dacia 29. Office passage arch supporting three rows of windows above it. Upper walls of adjacent structures excluded. |
| [w459102582](https://www.openstreetmap.org/way/459102582) | [ARCEN 4146](https://catalogbucuresti.info/img/4146/14735.jpg) | D+P | 1 | 5 | Str. Visarion 9A. Tall windows framing a projecting entrance bay over basement lights. The low roof is partly obscured behind the parapet. |
| [w546500246](https://www.openstreetmap.org/way/546500246) | [ARCEN 7900](https://catalogbucuresti.info/img/7900/27660.jpg) | P | 1 | 4 | Str. Povernei 9 (corp 2). Low wing with two green-framed windows to the left of the taller house. |
| [w546500251](https://www.openstreetmap.org/way/546500251) | [ARCEN 4890](https://catalogbucuresti.info/img/4890/16925.jpg) | S+P+2E | 3 | 12 | Str. Puţul de Piatră 8. Long stair grille and stacked projecting balconies. Low roof slope recorded above a straight parapet. |
| [w546500258](https://www.openstreetmap.org/way/546500258) | [ARCEN 7936](https://catalogbucuresti.info/img/7936/27754.jpg) | D+P | 1 | 6 | Str. Viișoarei 6A. Dental practice in a raised single-tier house, two rectangular front openings and basement vents. |
| [w546500268](https://www.openstreetmap.org/way/546500268) | [ARCEN 7873](https://catalogbucuresti.info/img/7873/30406.jpg) | P+M | 1 | 6 | Str. Constantin Daniel 5. Single high storey behind the iron fence. Floriated window frames, central arched pediment and a high cornice. |
| [w583614925](https://www.openstreetmap.org/way/583614925) | [ARCEN 6971](https://catalogbucuresti.info/img/6971/24598.jpeg) | D+P+1+M | 2 | 11 | Bd. Lascăr Catargiu 10. Rusticated lower storey above basement vents, a straight upper row and central dormer. |
| [w583614931](https://www.openstreetmap.org/way/583614931) | [ARCEN 7944](https://catalogbucuresti.info/img/7944/27773.jpg) | P+4+1R | 6 | 19 | Str. Visarion 13. Rounded balcony ends, rose-coloured bands and a recessed top level. Raised basement excluded. |
| [w623732020](https://www.openstreetmap.org/way/623732020) | [ARCEN 8807](https://catalogbucuresti.info/img/8807/30170.jpg) | D+P+1 | 2 | 7 | Str. Monetăriei 4 (corp 3). White corner with round-arched openings, a short balcony and hipped eaves. Small roof tower excluded from tier count. |
| [w778824988](https://www.openstreetmap.org/way/778824988) | [ARCEN 6856](https://catalogbucuresti.info/img/6856/24161.jpeg) | D+P+1+M | 2 | 8 | Piața Romană 7. Casa Nanu-Muscel. Historic street villa with two ornate tiers and dormers. The estimate refers solely to the old villa before restoration and excludes the new rear building. |

## Unirii

The [archived 1:500 sheet 15_A_1](https://github.com/cadastral/carouri_500/blob/master/originale/15/15_A_1.tif)
shows two low structures along the outside of the southeast wall of Hanul Patria–Elias,
between the Patriei shops and the Coposu courtyard. The garage marking and the
neighbouring masonry outline have no upper-floor number. The
[2018 outlines](https://www.openstreetmap.org/changeset/65812393) were
[regrouped in 2025](https://www.openstreetmap.org/changeset/174428735).
[Esri World Imagery Wayback](https://livingatlas.arcgis.com/wayback/?active=13192&ext=26.10445%2C44.42940%2C26.10548%2C44.42999)
releases 239, 56102 and 13192 show the tiled return against the green roof and
parts of the adjoining narrow roof through the trees. Each current OSM ring gets
one estimated envelope including its return. The plan provides no metre heights.
The [courtyard photo](https://catalogbucuresti.info/img/6936/24474.jpeg) shows
the inn's inner gallery. It cannot establish the exterior finish of either annex.

| OSM ID | Source | Recorded levels | Model rows | Top (m) | Evidence and limits |
| --- | --- | --- | ---: | ---: | --- |
| [r19804537](https://www.openstreetmap.org/relation/19804537) | [ARCEN 6936](https://catalogbucuresti.info/img/6936/24475.jpeg) | P+1 | 2 | 8 | Str. Patriei 3. Hotel Patria–Elias, heritage listing B-II-m-B-19364. Tall arched upper windows above street premises. The inventory and OSM name identify the whole inn. The courtyard galleries in 24474 vary in height. |
| [w1173133042](https://www.openstreetmap.org/way/1173133042) | [ARCEN 3719](https://catalogbucuresti.info/img/3719/12947.jpeg) | D+P+1 | 2 | 6 | Str. Alexandru Sihleanu 20. Two principal rows of windows with a wide projecting balcony over the raised ground floor. Basement grilles and small high openings are excluded from the wall count. |
| [w1173133044](https://www.openstreetmap.org/way/1173133044) | [ARCEN 3720](https://catalogbucuresti.info/img/3720/12953.jpeg) | D+P+1+M | 2 | 7 | Str. Alexandru Sihleanu 3. Clipped corner house with shuttered windows, a projecting upper bay and a small roof tower. Two main floors over a basement. The inventory height does not establish the tower peak. |
| [w1448686786](https://www.openstreetmap.org/way/1448686786) | [15_A_1](https://github.com/cadastral/carouri_500/blob/master/originale/15/15_A_1.tif) | Plan estimate | 1 | 3.2 | Garage wing. The partly visible red and grey roof is approximated with a muted red-brown single slope rising 0.8 m above a 2.4 m eave. |
| [w1448686787](https://www.openstreetmap.org/way/1448686787) | [15_A_1](https://github.com/cadastral/carouri_500/blob/master/originale/15/15_A_1.tif) | Plan estimate | 1 | 4 | The brown tiled return beside the shop row has a low roof, modelled as a 1 m hip over 3 m walls. |
| [w1448686790](https://www.openstreetmap.org/way/1448686790) | [ARCEN 6934](https://catalogbucuresti.info/img/6934/24471.jpeg) | P | 1 | 5 | Str. Patriei 2. Low shop row. Narrow high windows above tall doors form a continuous strip under the cornice. ARCEN counts a single ground floor and records a sloping roof behind the fascia. |
| [w187078742](https://www.openstreetmap.org/way/187078742) | [ARCEN 19437](https://catalogbucuresti.info/img/19437/59656.jpg) | D+P+1+M | 2 | 10 | Str. Popa Soare 2-4. Two principal storeys. Rusticated base, arched upper bays and a curved iron balcony on the corner. The green cupola in 59658 has no separate measured height. |
| [w230288962](https://www.openstreetmap.org/way/230288962) | [ARCEN 3698](https://catalogbucuresti.info/img/3698/12870.jpeg) | P+1 | 2 | 5 | Calea Călărașilor 90. Tripoli frontage. One timber-framed floor over the restaurant entrance, beneath a shallow gable. The 5 m catalogue figure is low for two storeys and may describe the eaves. |
| [w242107750](https://www.openstreetmap.org/way/242107750) | [ARCEN 20801](https://catalogbucuresti.info/img/20801/63584.jpg) | D+P+3 | 4 | 13 | Str. George-Ionescu Gion 5. Rounded corner balconies on three upper levels above a raised ground floor. The parapet conceals the roof slope recorded in the inventory. |
| [w245117540](https://www.openstreetmap.org/way/245117540) | [ARCEN 17446](https://catalogbucuresti.info/img/17446/54079.jpg) | P+2+M | 3 | 10 | Piața Sfântul Ștefan 8. Teatrul Nou entrance with two upper bands of windows beneath projecting eaves. ARCEN covers the main street building only. Its attic is excluded from the wall count. |
| [w245117578](https://www.openstreetmap.org/way/245117578) | [ARCEN 3681](https://catalogbucuresti.info/img/3681/12811.jpeg) | P | 1 | 4 | Calea Călărașilor 74. No. 74 plaque visible on the rusticated corner. Single row of tall windows, recessed door and small pediment under a metal roof. The taller pale block behind the fence in 12810 belongs to a different outline. |
| [w245117636](https://www.openstreetmap.org/way/245117636) | [ARCEN 20154](https://catalogbucuresti.info/img/20154/61716.jpg) | P | 1 | 5 | Str. Iuliu Valaori 13. Single row of tall windows across the grey house under a stepped cornice. The roof slope is largely screened from the street. |
| [w250285031](https://www.openstreetmap.org/way/250285031) | [ARCEN 3778](https://catalogbucuresti.info/img/3778/13167.jpeg) | P+1 | 2 | 6 | Str. Remus 4. Two rows of windows under common eaves, with a projecting centre and a small balcony. The OSM outline carries both 2 and 4. Image 13170 shows the other end at the same two-storey scale. |
| [w263312820](https://www.openstreetmap.org/way/263312820) | [ARCEN 3589](https://catalogbucuresti.info/img/3589/12483.jpeg) | D+P+1+M | 2 | 6 | Bd. Corneliu Coposu 41C. Rear block beyond the drive beside 41B. Upper windows and balcony over a raised lower floor beneath a pitched roof. Catalogue height only, the attic and basement cannot be measured from this view. |
| [w264618953](https://www.openstreetmap.org/way/264618953) | [ARCEN 20762](https://catalogbucuresti.info/img/20762/66941.jpg) | P+M | 1 | 6 | Str. George-Ionescu Gion 6. Main house only. Tall windows with moulded surrounds under a dark mansard with dormers. The event business occupies a house without glazed retail frontage. |
| [w309155255](https://www.openstreetmap.org/way/309155255) | [ARCEN 3732](https://catalogbucuresti.info/img/3732/13000.jpeg) | P | 1 | 4 | Str. Constantin F. Robescu 21. Three barred windows under a raised central pediment. Single-storey return along the entrance drive. The much taller modern building beside it has a separate footprint. |
| [w322077722](https://www.openstreetmap.org/way/322077722) | [ARCEN 3725](https://catalogbucuresti.info/img/3725/12974.jpeg) | P+M | 1 | 4 | Str. Argetoaia 1. Single window tier above a dark red base beside two gates. The loft is within the roof. ARCEN describes the street house only, excluding a separate hidden building. |
| [w343510267](https://www.openstreetmap.org/way/343510267) | [ARCEN 21735](https://catalogbucuresti.info/img/21735/66914.jpg) | P+4+1R | 6 | 19 | Calea Călărașilor 32. Triangular end block. The exposed brick flank rises to a setback at the top, also visible from the windowed side in 66916. The setback counts as a level. |
| [w414198181](https://www.openstreetmap.org/way/414198181) | [ARCEN 13061](https://catalogbucuresti.info/img/13061/42430.jpg) | D+P+2E | 3 | 10 | Str. Bălcești 5. Three rows of windows above basement grilles with two shallow balconies stacked on the left. Roof pitch follows the catalogue. |
| [w658582909](https://www.openstreetmap.org/way/658582909) | [ARCEN 13554](https://catalogbucuresti.info/img/13554/43772.jpg) | P+8E | 9 | 28 | Bd. Corneliu Coposu 3. Bloc 101. Eight tiers above the shops between the curved balconies. The Coposu 3 address node and the block outline identify the whole building. No separate heights for the smaller outlines inside it. |
| [w958549664](https://www.openstreetmap.org/way/958549664) | [Mapillary, rsandu](https://www.mapillary.com/app/?pKey=283154320151937&focus=photo) | Visual estimate | 1 | 5.3 | Single row of barred windows under a projecting cornice. |

## Rosetti approach through Floreasca

The model keeps the original perimeters and any existing tenancies. These measurements are visual estimates. A roof colour represents the visible surface in the reference light. Hipped roofs simplify intersecting slopes, and flat roofs represent the main terrace or parapet. The numbered street photographs link to Property INDEX. The Ceaikovski and Ghiță Pădureanu photographs are different ends of the same pair of roofs.

| OSM outline | Reference | Visible profile | Wall levels | Estimated total m | Identification and limits |
| --- | --- | --- | ---: | ---: | --- |
| [w39243566](https://www.openstreetmap.org/way/39243566) | [Mapillary, kaartcam, January 2019](https://www.mapillary.com/app/?pKey=746286876044023&focus=photo) | Adjoining roof estimate | 4 | 13.1 | Looking north from Ceaikovski along Rahmaninov, behind the slanted end of Ceaikovski 3. The tall pale end and narrow windowed return rise to the red roof. Branches hide part of the return. The [south roof](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/189694/300160) adjoins the [north roof](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/189693/300160). The model takes its four levels from that neighbour. |
| [w39243567](https://www.openstreetmap.org/way/39243567) | [Mapillary, SIMS, April 2024](https://www.mapillary.com/app/?pKey=746727704310942&focus=photo) | Garage + 3 | 4 | 13.1 | Facing Ghiță Pădureanu, a white door and a yellow door under three vertically aligned stair windows. Allow 2.9 m at the garage, three 3 m storeys and a shallow 1.2 m rise to the roof. Each outline has its own approximated hip. |
| [w373440312](https://www.openstreetmap.org/way/373440312) | [Floreasca 32](https://www.propertyindex.ro/uploads/2026/03/Calea-Floreasca-32-1.jpg) | P | 1 | 5.55 | One row above a dark base, tall cornice and deep tile eaves. The [second view](https://www.propertyindex.ro/uploads/2026/03/Calea-Floreasca-32-2.jpg) separates the low white house from the glass building. Estimate 4.3 m to eaves. |
| [w245345969](https://www.openstreetmap.org/way/245345969) | [Floreasca 33](https://www.propertyindex.ro/uploads/2023/12/Calea-Floreasca-33-Property-Index-2.jpg) | D+P+1+M | 2 | 10.65 | The rounded bay and balustraded porch identify the villa beside the glass block at 35. Two tall rows above basement grilles. The 2.45 m roof estimate includes dormers and simplifies the corner cap. |
| [w245345959](https://www.openstreetmap.org/way/245345959) | [Floreasca 70–72](https://www.propertyindex.ro/uploads/2024/12/Calea-Floreasca-70-72-7.jpg) | P+4+R | 6 | 19.1 | The gallery point at 44.458341, 26.100825 lies inside the block. Four window tiers above the continuous commercial ground floor plus a set-back level. The [side on Aviator Muntenescu](https://www.mapillary.com/app/?pKey=8245237495506226&focus=photo) confirms the raised entrance corner (SIMS, April 2024). Estimate 4.1 m for the base and 3 m per upper level. |
| [w547823005](https://www.openstreetmap.org/way/547823005) | [Floreasca 71](https://www.propertyindex.ro/uploads/2024/05/Calea-Floreasca-71-Patrimoniu-Arhitectural-Bucuresti-3.jpg) | P+6 | 7 | 22.6 | The [side view](https://www.propertyindex.ro/uploads/2024/05/Calea-Floreasca-71-Patrimoniu-Arhitectural-Bucuresti-1.jpg) confirms six levels above the raised shop at Tudor Vianu. The recessed balconies are framed by brown panels. The gallery point at 44.4580035, 26.1003731 falls inside the north edge. Allow 4 m for the raised base and 3.1 m per upper level. |
| [w245418764](https://www.openstreetmap.org/way/245418764) | [Floreasca 112](https://www.propertyindex.ro/uploads/2025/01/Calea-Floreasca-112-7-Copy.jpg) | P+3 | 4 | 15.1 | [North side](https://www.mapillary.com/app/?pKey=2111322535908621&focus=photo) at Soldat Neagu Florea (SIMS, April 2024). Three upper window rows on the clock façade. Estimate 4 m to first floor, three 3.2 m floors and 1.5 m of attic trim and parapet. The upper ribbon could conceal additional roof space. |
| [w245418769](https://www.openstreetmap.org/way/245418769) | [Mapillary, SIMS, April 2024](https://www.mapillary.com/app/?pKey=423432353872482&focus=photo) | D+P+2 | 3 | 10.6 | North side of Bulugea behind the salon. Low basement grilles below the red shutter, then two more window tiers. The 0.85 m roof rise is approximate. |
| [w245414408](https://www.openstreetmap.org/way/245414408) | [End of Amman](https://www.propertyindex.ro/uploads/2024/02/Amman-35-Property-Index-1.jpg) | P+4 | 5 | 16.8 | Crosswise footprint immediately north of the blue office. The [view past no. 34](https://www.propertyindex.ro/uploads/2022/08/amman-34-property-index-residential-gb-real-estate-3.jpg) shows four balcony tiers over the garage and raised entrance. The model allows 4.4 m to the first balcony and 3.1 m per tier, excluding the small rooftop room. The match uses the lane axis, since the gallery point lies in the street. |
| [w1100942499](https://www.openstreetmap.org/way/1100942499) | [Naum Râmniceanu 24](https://www.propertyindex.ro/uploads/2025/12/Naum-Ramniceanu-24-8.jpg) | P+1 | 2 | 9.4 | [Door plaque](https://www.propertyindex.ro/uploads/2025/12/Naum-Ramniceanu-24-4.jpg) and two upper bays in one broad frontage. Estimate 7.4 m to the eaves, including the raised base. Dormers fall inside a dark 2 m tiled roof. |
| [w1100942500](https://www.openstreetmap.org/way/1100942500) | [Naum Râmniceanu 26–28](https://www.propertyindex.ro/uploads/2025/12/Naum-Ramniceanu-26-28-2.jpg) | P+1 | 2 | 9.45 | The two halves share the same two rows. [North corner](https://www.propertyindex.ro/uploads/2025/12/Naum-Ramniceanu-26-28-7.jpg) with recessed loggia and red tiled dormers. Estimate 7.3 m to the eaves and 2.15 m of roof rise. |
| [w1375031820](https://www.openstreetmap.org/way/1375031820) | [Hotel Graffiti](https://hotelgraffiti.ro/uploads/_GCC8606.jpg) | P+3 | 4 | 13.3 | Albac 25. Three rows of four hotel windows over the low restaurant frontage. The [earlier view](https://www.mapillary.com/app/?pKey=234652251750346&focus=photo) from Calea Floreasca shows the sign and lifted corner of the terrace (kaartcam, January 2019). Estimate 3.7 m at street level and three 3.2 m floors to the parapet. |
| [w1068718923](https://www.openstreetmap.org/way/1068718923) | [Floreasca 35](https://www.propertyindex.ro/uploads/2026/03/Calea-Floreasca-35-5.jpg) | Visual estimate | 5 | 20 | The 12 m street edge and projected height-to-width ratio of roughly 1.65 give about 20 m. Two glazed tiers below the screen and three bands of operable windows above. The [side view](https://www.propertyindex.ro/uploads/2026/03/Calea-Floreasca-35-1.jpg) separates the tower from the low structure by gate 37. The model omits the small rooftop enclosure. The precise internal floor divisions remain uncertain. |
| [w245414388](https://www.openstreetmap.org/way/245414388) | [Floreasca 60, view 1](https://www.spatii-de-birouri.ro/uploads/nchiriere-spaiu-birou-n-floreasca-60/floreasca-60-poza-drona-1-.webp) | Visual estimate | 2 | 9 | East side across from Turbinei 22–24. The farther of two solar arrays sits over the grey corner windows. The small lights fit under the eaves. Allow two main levels like the opposite pair and a deeper 2.4 m hip. Foliage hides the base. |
| [w245414394](https://www.openstreetmap.org/way/245414394) | [Floreasca 60, view 1](https://www.spatii-de-birouri.ro/uploads/nchiriere-spaiu-birou-n-floreasca-60/floreasca-60-poza-drona-1-.webp) | P+2 | 3 | 11.3 | The long rusted hip covers the deeper northern half. Three rows of white-framed windows, allowing 3.2 m per level and a 1.7 m roof. |
| [w245414404](https://www.openstreetmap.org/way/245414404) | [Floreasca 60, view 2](https://www.spatii-de-birouri.ro/uploads/nchiriere-spaiu-birou-n-floreasca-60/floreasca-60-poza-drona-2-.webp) · [Shared eaves](https://www.spatii-de-birouri.ro/uploads/nchiriere-spaiu-birou-n-floreasca-60/floreasca-60-poza-drona-1-.webp) | P+2 | 3 | 11.3 | Short silver hip north of the driveway. Three tiers on the pale wall align with the adjoining rust-roofed half. The model uses the same eaves and approximate roof rise on each footprint. |
| [w245414407](https://www.openstreetmap.org/way/245414407) | [Floreasca 60, view 2](https://www.spatii-de-birouri.ro/uploads/nchiriere-spaiu-birou-n-floreasca-60/floreasca-60-poza-drona-2-.webp) | P+2 | 3 | 11.65 | Turbinei 45–47. Behind the conifers, the red standing seam roof is on the north half. Three window rows include a low one by the gate. Allow 3.2 m per storey plus a 2.05 m hip. The south half has a greyer covering. |
| [w245414386](https://www.openstreetmap.org/way/245414386) | [Floreasca 60, view 5](https://www.spatii-de-birouri.ro/uploads/nchiriere-spaiu-birou-n-floreasca-60/floreasca-60-poza-drona-5-.webp) | P+1 | 2 | 8.6 | Turbinei 49–51. Last pair before the crosswise house at 53. Awnings above the ground floor, a shorter upper window row and continuous red tile hip. Estimate 6.4 m to the eaves and 2.2 m of roof. |
| [w203630321](https://www.openstreetmap.org/way/203630321) | [Mapillary, SIMS, April 2024](https://www.mapillary.com/app/?pKey=1143463743366049&focus=photo) | P+1 | 2 | 9.1 | Turbinei, first long footprint north of the white balconies on the west side. Both this pale half and the [darker northern half](https://www.mapillary.com/app/?pKey=973456817624862&focus=photo) have one balcony above an arched door. Estimate 7.2 m to the eaves and 1.9 m of red tile. |
| [w373358703](https://www.openstreetmap.org/way/373358703) | [Mapillary, SIMS, April 2024](https://www.mapillary.com/app/?pKey=773896971552209&focus=photo) | P+1 | 2 | 10.4 | Opposite the white balconies. A row of tall arched windows on a raised base with one shorter storey above, estimated 8.1 m to the eaves. The dormers fall inside the 2.3 m roof allowance. |
| [w373358709](https://www.openstreetmap.org/way/373358709) | [Mapillary, SIMS, April 2024](https://www.mapillary.com/app/?pKey=3827485877521203&focus=photo) | P | 1 | 6.25 | Between the arched villa and the modern glass balcony façade on the east side of Turbinei. Two tall windows in a single row. Estimate 4.45 m to the eaves with the plinth, plus a 1.8 m red hip. |
| [w547822243](https://www.openstreetmap.org/way/547822243) | [Mapillary, SIMS, April 2024](https://www.mapillary.com/app/?pKey=1118478443229030&focus=photo) | P+2 | 3 | 10.6 | Immediately north of the low house. Two levels of recessed curved balconies on the street side above a recessed entrance. Estimate 4 m under the projecting corner and 3.3 m per floor. The terrace rail is excluded. |
| [w39348411](https://www.openstreetmap.org/way/39348411) | [One Tower, view 7](https://www.spatii-de-birouri.ro/uploads/nchiriere-spaiu-birou-n-one-tower/one-tower-poza-drona-7-.webp) | P+3 | 4 | 11.6 | First transverse building on the north side of Glinka, visible with three tiers of enclosed balconies over street level. Four window rows to their right. The existing 2.9 m per storey fits this count. The small rooftop box is excluded. |

## Căderea Bastiliei and the streets towards Coandă

The same OSM polygons occur in the Romană and Floreasca packs. Each listed
photograph links to the [ARCEN inventory](https://catalogbucuresti.info/).
The numbers in each row follow the order of the linked records. The heights
include the attic where present. The wall rows omit the basement and attic.
Roof pitch, materials and divisions between buildings are visual estimates.
Source vertex numbers start at zero. Every perimeter follows the original ring.
The street elevations use the photographed window rows, plaster bands and
balconies where visible. Projecting details have estimated dimensions. The
[mapped shop at 72B](shop-way-interiors.md) occupies only the northern house.
The [separate buildings](bucharest-inventory.md) have a single profile each.

| OSM outline | Street | ARCEN photos | Top heights in metres | Aerial and street evidence |
| --- | --- | --- | --- | --- |
| [w546500254](https://www.openstreetmap.org/way/546500254) | Ciprian Porumbescu 4 and 6 | [7561](https://catalogbucuresti.info/img/7561/26688.jpg), [7564](https://catalogbucuresti.info/img/7564/26699.jpg) | 10, 13 | See the [roof view](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/64001/19/189722/300146). The photographs show two occupied floors at 4 and three at 6, plus the raised bases. The roof break lies roughly halfway along the west wall. |
| [w245083610](https://www.openstreetmap.org/way/245083610) | Constantin Coandă 26–30 and Vasile Alecsandri 11 | [7849](https://catalogbucuresti.info/img/7849/27521.jpg), [7853](https://catalogbucuresti.info/img/7853/27536.jpg), [7858](https://catalogbucuresti.info/img/7858/27548.jpg), [7859](https://catalogbucuresti.info/img/7859/27551.jpg), [7868](https://catalogbucuresti.info/img/7868/27578.jpg) | 5, 6, 7, 3, 10 | See the [roof view](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/64001/19/189725/300145) and [adjoining roof](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/64001/19/189725/300146) and [adjoining roof](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/64001/19/189724/300146). The plaster bands and twin windows at 26 and 28 face north. No. 30 includes the low garage in the gap. The front of 30 was screened during repairs. Alecsandri 11 has a projecting balcony on the east street. The joins behind the garage are estimates. |
| [w583612399](https://www.openstreetmap.org/way/583612399) | Căderea Bastiliei 26 | [8074](https://catalogbucuresti.info/img/8074/28172.jpg), [8081](https://catalogbucuresti.info/img/8081/28197.jpg) | 8, 3 | See the [roof view](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/64001/19/189728/300149) and [adjoining roof](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/64001/19/189728/300150). Brown bands cross white plaster at the front. The narrowing at vertices 1 and 5 separates it from the low cream extension. |
| [w583612405](https://www.openstreetmap.org/way/583612405) | Căderea Bastiliei 32 and the second building at 30 | [8244](https://catalogbucuresti.info/img/8244/28663.jpg), [8750](https://catalogbucuresti.info/img/8750/30004.jpg) | 10, 8 | See the [roof view](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/64001/19/189728/300149) and [adjoining roof](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/64001/19/189728/300150). The ivory villa has a red roof and the ochre rear house shows over the grey storefront at 30. Their join is estimated within the red roofs. The separate front shop retains its own OSM outline. |
| [w583614937](https://www.openstreetmap.org/way/583614937) | Căderea Bastiliei 38 and 40 | [8255](https://catalogbucuresti.info/img/8255/28691.jpg), [8256](https://catalogbucuresti.info/img/8256/28693.jpg) | 5, 6 | See the [roof view](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/64001/19/189727/300150) and [adjoining roof](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/64001/19/189727/300149). The ochre street wall has a deep timber eave. The rear return widens at vertices 1 and 10. The photo for 38 looks past the front building, so the rear finish remains uncertain. |
| [w546500252](https://www.openstreetmap.org/way/546500252) | Anasonului 6 and 8 | [8326](https://catalogbucuresti.info/img/8326/28824.jpg), [8327](https://catalogbucuresti.info/img/8327/28826.jpg) | 8, 8 | See the [roof view](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/64001/19/189726/300148) and [adjoining roof](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/64001/19/189725/300147). The two roughcast elevations have similar eaves. The division continues the north recess. |
| [w546500234](https://www.openstreetmap.org/way/546500234) | Anasonului 10 and Căderea Bastiliei 12 | [8329](https://catalogbucuresti.info/img/8329/28835.jpg), [8330](https://catalogbucuresti.info/img/8330/28838.jpg) | 8, 10 | See the [roof view](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/64001/19/189725/300147). The red and grey roofs divide the outline near its middle. The tree hides most of the east elevation. |
| [w583614932](https://www.openstreetmap.org/way/583614932) | Ion Slătineanu 4 and Căderea Bastiliei 16 | [8340](https://catalogbucuresti.info/img/8340/28864.jpg), [8342](https://catalogbucuresti.info/img/8342/28869.jpg), [8343](https://catalogbucuresti.info/img/8343/28870.jpg) | 11, 10, 13 | See the [roof view](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/64001/19/189726/300149) and [adjoining roof](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/64001/19/189726/300150). The south return beyond vertices 2 and 6 is lower than the street elevations. Two ochre street elevations and the taller terrace on the east share the northern edge. Their division is approximate. |
| [w171045073](https://www.openstreetmap.org/way/171045073) | Căderea Bastiliei 56–60 | [8714](https://catalogbucuresti.info/img/8714/29920.jpg), [8715](https://catalogbucuresti.info/img/8715/29924.jpg) | 22, 12 | See the [roof view](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/64001/19/189725/300149). The long yellow block carries white vertical strips and stacked balconies. The grey neighbour at 60 has a four-arch bay. The north part occupies about twelve metres of the western edge. The upper recesses at 56–58 are simplified. |
| [w1476640706](https://www.openstreetmap.org/way/1476640706) | Căderea Bastiliei 62–66 | [8717](https://catalogbucuresti.info/img/8717/29930.jpg), [8720](https://catalogbucuresti.info/img/8720/30388.jpg), [8721](https://catalogbucuresti.info/img/8721/29944.jpg) | 18, 20, 20 | See the [roof view](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/64001/19/189725/300149) and [adjoining roof](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/64001/19/189725/300148). The sand-coloured base of 62 meets a narrower, dark glazed front at 64. The pale northern return at 66 has rounded balconies. Its upper recesses are represented within the catalogue envelope. |
| [w583614938](https://www.openstreetmap.org/way/583614938) | Căderea Bastiliei 72 and 72B | [8724](https://catalogbucuresti.info/img/8724/29951.jpg), [8725](https://catalogbucuresti.info/img/8725/29956.jpg), [8726](https://catalogbucuresti.info/img/8726/29957.jpg) | 10, 7, 8 | See the [roof view](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/64001/19/189724/300148) and [adjoining roof](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/64001/19/189724/300149). Light plaster at 72 meets a grey-pink neighbour with a red attic at 72B. The narrow link leads to the rear unit under a separate grey roof. |
| [w546500262](https://www.openstreetmap.org/way/546500262) | Căderea Bastiliei 49 and 51 | [8827](https://catalogbucuresti.info/img/8827/30227.jpg), [8829](https://catalogbucuresti.info/img/8829/30230.jpg) | 5, 8 | See the [roof view](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/64001/19/189724/300148). The shared boundary continues from the return at vertex 1 towards the east front. No. 49 has two tall windows and a rust-red roof. No. 51 has two floors below a grey attic. |
| [w583614933](https://www.openstreetmap.org/way/583614933) | Căderea Bastiliei 57 and Grigore Alexandrescu 76 | [8832](https://catalogbucuresti.info/img/8832/30238.jpg), [8856](https://catalogbucuresti.info/img/8856/30301.jpg) | 8.2, 11 | See the [roof view](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/64001/19/189723/300148) and [adjoining roof](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/64001/19/189723/300147). Record 8832 lists D+P+1 and gives no metre height. The model allows 1.1 m for the raised base, two 3.08 m storeys and a 0.94 m shallow roof. Only the 11 m northern corner is a catalogue height. |

### Courtyard buildings around Romană

The heights below are ARCEN inventory estimates in metres. The record codes
give the floor counts. The model keeps the attic within the total, omits the
basement from the regular window rows and estimates the roof rise. The
[wall survey](wall-survey-floreasca-extra.json) describes individual visible
surfaces. The separate low wings at Grigore Alexandrescu and Iorga have
catalogue heights even though their walls are obscured.

| OSM footprint | ARCEN and view | Record | Height | Evidence |
| --- | --- | --- | --- | --- |
| [w1463866304](https://www.openstreetmap.org/way/1463866304) | [8648](https://catalogbucuresti.info/img/8648/29752.jpg) | P | 3 | Vasile Alecsandri 16. Pin 2.6 m in front of the isolated garage at the east end of the vine-covered driveway. [Wider view](https://catalogbucuresti.info/img/8648/29753.jpg). Both packs contain the same small rectangle. Only the door face is visible. |
| [w678558182](https://www.openstreetmap.org/way/678558182) | [4875](https://catalogbucuresti.info/img/4875/16870.jpg) | S+P+1+M | 8 | Gina Patrichi 6. Pin 1.6 m outside the north side of the street villa between 4bis and 8. Red hip and [side windows](https://catalogbucuresti.info/img/4875/16872.jpg). Two arched windows and a raised entrance below three loggia bays. The ornamental screen is simplified to balusters. The dormers are omitted. |
| [w546437488](https://www.openstreetmap.org/way/546437488) | [4876](https://catalogbucuresti.info/img/4876/16874.jpg) | S+P+M | 9 | Gina Patrichi 6A. The [gate](https://catalogbucuresti.info/img/4876/16875.jpg) beside 6 leads to a [red door](https://catalogbucuresti.info/img/4876/16876.jpg). The pin stands 0.9 m outside the rear villa. The side view shows tall ochre dormers under a weathered metal roof. |
| [w1449310959](https://www.openstreetmap.org/way/1449310959) | [7956](https://catalogbucuresti.info/img/7956/27807.jpg) | P+1+M | 8 | Visarion 17. Pin by the numbered gate, 4.6 m east of the front. The [hipped roof](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/12718/19/189729/300147) behind the screen has a short projecting bay along the south wall. |
| [w583614935](https://www.openstreetmap.org/way/583614935) | [8746](https://catalogbucuresti.info/img/8746/29994.jpg) | P+2 | 10 | Visarion 19, second building. Pin and marked rear footprint agree. Only a small corner of the wall under the red hip is visible in the oblique view. |
| [w171045094](https://www.openstreetmap.org/way/171045094) | [8748](https://catalogbucuresti.info/img/8748/29997.png) | P+M | 6 | Căderea Bastiliei 13. The pin falls inside the short square pavilion with benches facing the car park. Its hip is separate from the taller range behind. The [building at 13B](https://catalogbucuresti.info/img/7995/27936.jpg) faces the street farther east. |
| [w245083665](https://www.openstreetmap.org/way/245083665) | [8741](https://catalogbucuresti.info/img/8741/29989.jpg) | P | 4 | Grigore Alexandrescu 36. Pin in the small office annexe marked by a dashed perimeter behind the red-roofed main building. The low pitched roof is simplified to a hip. |
| [w125500103](https://www.openstreetmap.org/way/125500103) | [17825](https://catalogbucuresti.info/img/17825/55166.jpg) | P | 4 | Nicolae Iorga. OSM gives 29 on this office. The ARCEN plan of the wider complex at 27 labels it 6. Pin and numbered [oblique view](https://catalogbucuresti.info/img/17825/55167.jpg) identify the long, low northern wing behind the small flat roof of 5. The red overlay in the plan gives no evidence of wall colour. |

## Romană, Dacia and Lascăr Catargiu

[Shared outlines around Piața Romană](romana-rooflines.md) details the
separate roof heights along Dacia and Lascăr Catargiu, two independently
mapped five-storey buildings and the lower houses near Coandă.

| OSM outline | Address | ARCEN photo | Estimated roof heights in metres | Evidence and limits |
| --- | --- | --- | --- | --- |
| [w245083688](https://www.openstreetmap.org/way/245083688) | Constantin Coandă 5 | [8660](https://catalogbucuresti.info/img/8660/29792.jpg) | 11 | Three balcony levels above a basement. The parapet hides most of the roof. |
| [w245083680](https://www.openstreetmap.org/way/245083680) | Constantin Coandă 7 | [8661](https://catalogbucuresti.info/img/8661/29793.jpg) | 7 | The street view shows paired windows and red railings. The ARCEN marker falls over the shared boundary. |
| [w245083597](https://www.openstreetmap.org/way/245083597) | Constantin Coandă 15 | [7748](https://catalogbucuresti.info/img/7748/27232.jpg) | 10 | Two main rows with an attic. The separate buildings at 15A and 17 keep their own outlines. |
| [w546500242](https://www.openstreetmap.org/way/546500242) | Viișoarei 6 | [7938](https://catalogbucuresti.info/img/7938/27759.jpg) | 8 | The two-storey building sets the height. The shop boundary at number 4 is uncertain. |
| [w363435530](https://www.openstreetmap.org/way/363435530) | Lascăr Catargiu 5 and 3 | [7005](https://catalogbucuresti.info/img/7005/24749.jpeg) | 14, 13 | ARCEN 6986 covers the southern corner. Numbers 9 and 7 follow their own mapped heights of 17.5 m. |
| [w319776848](https://www.openstreetmap.org/way/319776848) | Dacia 22 and 24 and Piața Romană 3 | [6434](https://catalogbucuresti.info/img/6434/22358.jpg) | 7, 7, 10 | ARCEN 6436 and 6435 cover the lower roofs. The mapped shop occupies the western end. |
| [w459100712](https://www.openstreetmap.org/way/459100712) | Piața Romană 2 and Mendeleev 45 | [5609](https://catalogbucuresti.info/img/5609/19436.jpg) | 9, 3 | ARCEN 5617 covers the low rear wing. The depth of the join is estimated. |
| [w1449310937](https://www.openstreetmap.org/way/1449310937) | Grigore Alexandrescu 33 | [8679](https://catalogbucuresti.info/img/8679/29831.png) | 5, 7 | ARCEN 7570 covers the single-storey front. The taller roof starts behind the street house. |
| [w245083650](https://www.openstreetmap.org/way/245083650) | Clopotarii Vechi 6 | [8651](https://catalogbucuresti.info/img/8651/29766.png) | 5, 7 | The lower villa in ARCEN 8650 includes the link to the rear building in the model. |
| [w180556816](https://www.openstreetmap.org/way/180556816) | Grigore Alexandrescu 38 and 40 | [7578](https://catalogbucuresti.info/img/7578/26743.jpg) | 6, 8 | ARCEN 7576 covers the lower ochre house. The split between façades is approximate. |

## Romană, Povernei and Visarion

Both ARCEN pins sit inside their respective OSM outlines. The metre totals
are catalogue estimates. The photos show details that differ from the
inventory labels, as recorded below.

| OSM outline | Reference | Visible profile | Wall levels | Estimated total m | Identification and limits |
| --- | --- | --- | ---: | ---: | --- |
| [w23647615](https://www.openstreetmap.org/way/23647615) | [ARCEN 8575, main wing](https://catalogbucuresti.info/img/8575/29538.jpg) | D+P+2+M | 3 | 13 | Povernei 6–8, SNSPA. The [AMCCRS register, p. 12, row 276](https://amccrs-pmb.ro/files/pdf/file-260122.pdf#page=12) confirms three wall floors below the roof space. The blue plinth carries two rows of arches and a third of rectangular windows. The [corner view](https://catalogbucuresti.info/img/8575/29540.jpg) shows dormers and red slopes despite the terrace field in the catalogue. A 2 m hip approximates this roof. The separate rear teaching wing keeps its own profile. |
| [w171045085](https://www.openstreetmap.org/way/171045085) | [ARCEN 7941, street view](https://catalogbucuresti.info/img/7941/27766.jpg) | P+2+1R | 4 | 13 | Visarion 10, front building. Three rows of openings in the brick frontage including the restaurant doors. The [view beside the church](https://www.mapillary.com/app/?pKey=459288951836364&focus=photo) (kaartcam, January 2019) shows one further recessed storey beneath a level canopy. These views resolve four visible levels. The ARCEN profile lists P+3+1R and a pitched roof. The game approximates the visible canopy as flat and includes the setback in the wall count. |
