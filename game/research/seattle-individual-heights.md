# Individual height reviews in Bellevue and SeaTac

These OSM ways received a second look after the automated exclusions in the
[Bellevue](evidence/seattle-bellevue/building-heights.csv) and
[SeaTac](evidence/seattle-seatac/building-heights.csv) ledgers. Those CSVs still
describe the original screening. The separate entries in
[building-review-look.js](../src/building-review-look.js) replace estimates only.
They leave the OSM polygons and any explicit mapped heights and storeys intact.

The [USGS King County 2021 point cloud](https://s3-us-west-2.amazonaws.com/usgs-lidar-public/WA_KingCo_1_2021/ept.json)
was sampled in district coordinates using the [ledger method](seattle-building-heights.md).
For each footprint, subtract the median ground elevation in the 0.7–7 m exterior
band from class 1 returns at least 1.35 m inside the footprint. The table gives
local heights in metres. The number of storeys comes from separate evidence.

| OSM way | Packed height | Returns | p25 | p50 | p75 | Reviewed shell |
|---|---:|---:|---:|---:|---:|---:|
| [Redwood Building](https://www.openstreetmap.org/way/33723993) | 28.8 | 462 | 9.23 | 9.26 | 9.30 | 9.3 |
| [Pacific Regent west wing](https://www.openstreetmap.org/way/102496898) | 28.8 | 707 | 5.38 | 5.50 | 5.82 | 5.5 |
| [120 106th Ave NE](https://www.openstreetmap.org/way/31538831) | 57.6 | 2,299 | 5.68 | 5.70 | 5.73 | 5.7 |
| [Bellegrove Medical Park](https://www.openstreetmap.org/way/379158181) | 57.6 | 1,984 | 10.91 | 11.05 | 11.18 | 11.1 |
| [12011 NE Bellevue-Redmond Rd](https://www.openstreetmap.org/way/44613442) | 4.2 | 895 | 8.86 | 8.93 | 8.99 | 8.9 |
| [Washington Park West](https://www.openstreetmap.org/way/360245353) | 57.6 | 1,657 | 8.97 | 9.09 | 9.17 | 9.1 |
| [Midstation](https://www.openstreetmap.org/way/192829109) | 57.6 | 5,012 | 31.50 | 32.28 | 36.74 | 31.5 |
| [15858 International Blvd](https://www.openstreetmap.org/way/647569384) | 9 | 710 | 6.60 | 7.24 | 7.64 | 7.8 crest |
| [Coppersmith](https://www.openstreetmap.org/way/479818871) | 4.2 | 434 | 7.07 | 7.16 | 7.20 | 7.2 |
| [Airport cooling plant](https://www.openstreetmap.org/way/1064205117) | 3.2 | 444 | 15.46 | 18.16 | 21.92 | 18.3 plus rims |

## Bellevue

The three Bellevue background buildings below have individual
[window bands and trim](../src/bellevue-low-rise.js) on their OSM outlines.
The spacing and shade of the glazing are visual estimates. The unsurveyed
returns repeat the visible pattern. Business occupancy is unverified.

**120 106th Ave NE.** The [county photograph](https://blue.kingcounty.com/Assessor/eRealProperty/MediaHandler.aspx?Media=4587731)
shows an upper window strip over the signed shops. The apartments rising behind
it occupy a separate building. The [assessor data](evidence/seattle-bellevue/assessor.csv)
gives two storeys. A 4.76 m ground spread caused the automatic rejection.
The middle half of roof returns falls in a 5 cm range. The shell uses the
median above local grade and simplifies differences across the sloping lot.

**Bellegrove Medical Park, 1515 116th Ave NE.** The [three window levels](https://blue.kingcounty.com/Assessor/eRealProperty/MediaHandler.aspx?Media=3561845)
agree with the assessor. Tall trees obscure part of the roof. The 25.5 m
90th percentile is well above the middle half of the returns. The median
controls the simplified shell. The entrance canopy remains approximate.

**12011 NE Bellevue-Redmond Rd.** A [stepped two-storey front](https://blue.kingcounty.com/Assessor/eRealProperty/MediaHandler.aspx?Media=5296756)
stands above a steep driveway. The ground spread is 5.77 m and the roof
interquartile range is 13 cm. The model uses one level for each strip of
glazing and the median height for the full OSM polygon.

**Redwood Building, 845 106th Ave NE.** The [leasing agent](https://www.broderickgroup.com/properties/redwood-building-bellevue/)
identifies two office floors over covered parking. The [county photograph](https://blue.kingcounty.com/Assessor/eRealProperty/MediaHandler.aspx?Media=5812021)
shows the sloping approach. [Bellevue structure](https://services1.arcgis.com/EYzEZbDhXZjURPbP/arcgis/rest/services/Buildings/FeatureServer/0)
58986 matches 96.83% by intersection over union. The 5.23 m ground spread
triggered the grade exclusion. Splitting the sample at the footprint's east–west
midpoint gives medians of 9.25 and 9.28 m above the same local ground reference.
Use one shell with two office window rows. The exposed parking on the downhill
side is simplified into its base.

**Pacific Regent, 919 109th Ave NE.** The [operator](https://cogirusa.com/communities/pacific-regent-bellevue/contact/)
confirms the site. The [county courtyard photograph](https://blue.kingcounty.com/Assessor/eRealProperty/MediaHandler.aspx?Media=7263239)
shows a single tall window bank under a curved bay, interpreted as one storey.
The municipal polygon covers 97.98% of this OSM wing but joins it to a larger
structure, giving just 42.6% intersection over union. The west and east halves
of the OSM wing have medians of 5.55 and 5.45 m. The tall returns at p90
(10.89 m) are a minority. Use the median for the dominant roof plane and retain
the [separate tower](https://www.openstreetmap.org/way/99451060) at its mapped
61 m and 17 floors.

**Washington Park West, 1417 116th Ave NE.** Bellevue structure 63131 covers
99.7% of the way. The [leasing record](https://www.wallaceproperties.com/properties/202.html)
and [county photograph](https://blue.kingcounty.com/Assessor/eRealProperty/MediaHandler.aspx?Media=3077955)
agree on two levels. The local grade varies by 3.69 m, but the middle 80% of
roof returns lie between 8.88 and 9.25 m. Use the median over the full footprint.

**Midstation, 110 110th Ave NE.** Bellevue structure 61592 covers 99.8% of the
way. The [leasing brochure, p. 15](https://www.broderickgroup.com/wp-content/uploads/2023/08/Midstation-Bellevue.pdf#page=15)
gives seven floors. On a seven-by-seven grid, both long edges and the ends
show a continuous roof near 31.5 m, matching p25. The 36.7–37.5 m returns
cluster on the central enclosure visible in the [county photograph](https://blue.kingcounty.com/Assessor/eRealProperty/MediaHandler.aspx?Media=3104294)
and [aerial](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2025/MapServer/tile/18/91546/42093).
These raise the overall median. The model omits the enclosure and uses one
grade across a site with 5.79 m of ground variation.

## SeaTac

**15858 International Boulevard.** This way lacks a municipal outline match.
[King County parcel 2223049024](https://blue.kingcounty.com/Assessor/eRealProperty/Detail.aspx?ParcelNbr=2223049024)
covers 99.8% of the footprint. The [garage photograph](https://blue.kingcounty.com/Assessor/eRealProperty/MediaHandler.aspx?Media=8738065)
shows a single storey under a barrel roof. North–south sections rise to
7.7–7.8 m across the centre. Use p10 (5.95 m) and p95 (7.78 m) to estimate
6 m eaves and a 7.8 m east–west crest. The curved profile spans the whole way,
including the lower entrance canopy, which shifts its centre slightly south.

**Coppersmith.** [King County assessor](https://info.kingcounty.gov/assessor/DataDownload/default.aspx)
object 398294 has two storeys in the [assessor join](evidence/seattle-seatac/assessor.csv).
The [exterior photograph](https://blue.kingcounty.com/Assessor/eRealProperty/MediaHandler.aspx?Media=5254454)
shows two distinct floors and a projecting upper volume. Use two window rows
without the retail strip. [City building](https://services3.arcgis.com/DLryYCwhA8W7Jq7Q/ArcGIS/rest/services/Building_Footprints/FeatureServer/0)
10477 matches at 90.12% intersection over union. Its base elevation differs
from local ground, explaining the grade exclusion. The city roof elevation
(386.9 + 30.2 ft, about 127.1 m) agrees within 0.4 m with the USGS roof
(119.6 m local ground + 7.16 m). Use the USGS median relative to local ground.

**Cooling plant south of the airport garage.** The [Port location](https://www.portseattle.org/sites/default/files/2025-07/6-30-2025%20Future%20Procurement%20List%20-%20Construction.pdf)
and [permit fact sheet, p. 72](https://www.portseattle.org/sites/default/files/2022-12/2016_NPDES_WA0024651_SeattleTacomaInterAirport_FINALFactSheet_2015_12_22%20%282%29.pdf#page=72)
identify the five units. The OSM way carries `tower:type=cooling`.
The ledger conservatively excluded this profile as `keep-osm` because the
packed raw level is 1. The [district dossier](seattle-seatac.json) records
this as `levelsEst`, with no OSM floor count. The packed roof has an empty
`originalOSM` and a research estimate. Keep that single industrial enclosure.
City object 703 (83.82% intersection over union) gives 60.1 ft, or 18.32 m,
consistent with the USGS median and with a median of 18.08 m for the 56
returns 5.3–5.7 m from the nearest centre. Use 18.3 m for the deck.

Fit centres to the five arcs of the OSM outline. Assign each inset return
to its nearest centre in local metres, with x increasing east and z south.
All five groups reach a similar upper band over the same 109.94 m local ground.

| x | z | Returns | Above 23 m | p90 height (m) | p90 radius of returns above 23 m (m) |
|---:|---:|---:|---:|---:|---:|
| −966.8 | 962.3 | 116 | 16 | 23.53 | 4.57 |
| −955.7 | 962.4 | 65 | 15 | 23.56 | 4.45 |
| −944.1 | 965.2 | 92 | 17 | 23.65 | 4.99 |
| −944.1 | 954.25 | 89 | 21 | 23.68 | 4.95 |
| −933.0 | 954.25 | 82 | 17 | 23.62 | 4.79 |

[Bright Engineering](https://www.brighteng.com/areas-of-expertise/buildings-and-special-structures/cooling-towers-ring-beam-seatac-airport/)
and its [site photograph](https://www.brighteng.com/media/8d885d489dba31f/d_seatac-cooling-tower.jpg)
show the tapered concrete sides and short upright rims. The [model](../src/seatac-cooling.js)
uses the pooled p90 of 23.6 m for all five tops. The 5.3 m base radius,
4.85 m rim radius, 0.30 m lip thickness, 22.3 m shoulder and 21.9 m dark
recess are estimates of the visible form. The recess simplifies the fan
equipment. Each 16-sided unit sits entirely within the unchanged ground
footprint. Collision follows these same sections above the original deck.

The [west approach](https://www.mapillary.com/app/?pKey=165619812235124&focus=photo)
shows two dark openings above the four small vents on [the low west base](https://www.openstreetmap.org/way/1166302499).
The [second intake and stepped sill](https://www.mapillary.com/app/?pKey=998850250887382&focus=photo)
face south over [the next plinth](https://www.openstreetmap.org/way/1166302498).
The [view past the divider](https://www.mapillary.com/app/?pKey=156724269746865&focus=photo)
shows the lower buttress and the shadow line under the upper shell. These
views are by Mapillary contributor damnitgetmybeer in February 2020.
The [east elevation](https://www.mapillary.com/app/?pKey=1151264171098882&focus=photo)
shows a mostly solid wall and fins (BlossomLolz, September 2026). This angle
shows the top of the east platform without resolving its outward wall finish.

The intakes are dark inset panels above the plinths. They preserve the closed
collision boundary. Rib spacing, the opening heights of 3.25–9.58 m and the
projecting concrete skin between 13.15 and 17.87 m are visual estimates.
The upper drum treatment repeats round the plant, including the hidden sides.

### Gate A14 on the east apron

The [projecting bay](https://www.openstreetmap.org/way/1167133008) shares
its west edge with the southern 13 m of the [23.5 m glazed return](https://www.openstreetmap.org/way/1167133007).
The [numbered jetway](https://www.mapillary.com/app/?pKey=2542525142819539&focus=photo)
and [east elevation](https://www.mapillary.com/app/?pKey=2037180326972974&focus=photo)
show a lower flat roof over this bay. The upper gallery continues north
to the external stairs. Both photographs are by Mapillary contributor
BlossomLolz, 5 September 2026. The [King County west tile](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2025/MapServer/tile/20/366931/168070)
and [east tile](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2025/MapServer/tile/20/366931/168071)
show the step in plan. Both ways carry only `building=yes`.

The district ledger's 12 central returns span both roof bands. The 8.1 m
upper roof reaches into the west of the narrow bay in the point cloud.
To separate them, take USGS EPT depths 4 through 10, class 1, in a strip
entirely inside the east side of the bay. In SeaTac pack metres use
−935.12 ≤ x < −933.90 and 1275 ≤ z < 1286. Subtract 116.02 m, the median of
813 class 2 returns in the 0.7–7 m exterior band. All 163 returns give
p50 4.72 m and p90 4.75 m, with 118 in the 4.6–5.0 m band. The three equal
thirds from north to south give medians of 4.72, 4.72 and 4.71 m.
At the same x just north of the bay, 1265 ≤ z < 1273, all 58 returns are
within 0.20 m of the apron. Use **4.7 m flat** only for this bay, keeping
the shared edge, the separate 8.1 m profile and any mapped dimensions.

The [apron façade](../src/seatac-a14.js) models the two visible bands of
glazing, pale framing and solid lower masonry end instead of generating
residential doors on the two ways. The framing rhythm is estimated.
The larger terminal, jetways, stairs and service equipment are outside
these two footprints.

### Washington Memorial Park evidence conflict

The [cemetery square](https://www.openstreetmap.org/way/647567641/history)
in the 26 December 2026 Seattle extract has only `building=yes` in version 1
([changeset 64760846](https://www.openstreetmap.org/changeset/64760846)).
Its centre is at pixel (191, 15) in the county's 20/366853/168070 tile.
The [2019](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2019/MapServer/tile/20/366853/168070),
[2021](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2021/MapServer/tile/20/366853/168070),
[2023](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2023/MapServer/tile/20/366853/168070)
and [2025](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2025/MapServer/tile/20/366853/168070)
images show rows of grave markers. The rectangular feature in the
[next tile north](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2025/MapServer/tile/20/366852/168070)
falls outside this footprint. All 231 class 1 and 2 returns in the
polygon reach at most 0.14 m above local ground (137.78 m from 1,295
surrounding class 2 returns). This conflict leaves the OSM footprint
unchanged and supplies no wall, height or substitute classification.
