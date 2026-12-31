# Fremont and Seattle Center building heights

The [measurement table](evidence/seattle-visits/building-heights.csv) lists
127 structures around the Fremont Troll and two at Seattle Center. Each row links
an exterior photograph, county aerial or city outline. [The runtime lookup](../src/spots/seattle-visit-heights.js)
uses the OSM way ID and source class. The estimates preserve the footprint and
yield to mapped heights, storeys, elevated bases, parts and tagged roof forms.
The two Seattle Center records are the low garage on Fifth Avenue North and
the two-storey office with exposed aggregate piers on Taylor Avenue.

## Measurement

Use the [USGS King County 2021 point cloud](https://s3-us-west-2.amazonaws.com/usgs-lidar-public/WA_KingCo_1_2021/ept.json)
at EPT levels 5–14. Transform the horizontal EPSG:3857 positions to longitude
and latitude and then to the visit's local metres using its origin and projection.
Heights are differences of elevations in metres. Retain class 1 returns inside
the OSM polygon after a 1.1 m inset and class 2 ground returns between 0.75 m
and 8 m outside it. Ground slopes are significant in Fremont. The renderer
anchors a roof to the highest perimeter sample, so use an uphill ground
reference, the median plus 65% of the difference from the median to p90.
Columns p10–p99 describe the interior sample relative to that reference.

The initial selection uses at least 40 m² of plan area, 50 samples of each class,
1.5 interior samples per inset m² and 95% of interior samples above 2.1 m.
Reject large ground spreads, split roof distributions, poorly sampled outlines
and conflicting construction dates. Compare the exterior to the source photo
and, where matched, the King County [residential and commercial building
extracts](https://info.kingcounty.gov/assessor/DataDownload/default.aspx).
The [assessor notes](seattle-assessor.md) describe the fields. The ledger
includes a class and year only for single-building joins. Multiple units can
share one OSM outline. Pitched roofs normally use p90 and other roofs p75,
rounded to half a metre. Four ridges use the gabled approximation and the
bungalow at w234934703 uses a hipped main roof. Porch projections, paired
gables and individual roof pitches are simplified.

Individual checks include the Fremont Professional Center, where the steep
site produces a 7.79 m spread but the p75–p95 roof band spans just 4 cm and
the assessor records three storeys. Troll Eye Apartments uses 6.5 m for
two storeys, excluding a small high outlier above p95. The Taylor Avenue
office and the brown gabled home w234934586 use p90. OSM w234930736 retains
its previous estimate because the low return disagrees with the two-storey
photograph. No Pike Place height was changed. Some roofs sit above public
walkways or on a steep drop to Western Avenue.

## Second Fremont survey

A further 63 outlines have individual checks against the same point cloud
and the photographs in the table. These include 23 gabled profiles and
20 flat profiles. The remaining 20 retain the renderer's roof selection.
Each has at least 50 samples of each class and 1.5 samples per inset m².
At least 90% of the interior points are above 2.1 m. This allows for one
low plane on a split roof, small outbuildings and steep gardens. The
reference elevation is on the uphill side, so an entire additional storey
may be visible on the downhill side. The ledger's quarter-metre rounding
records how the heights were modelled. It does not imply survey precision.

For these entries use p90 for the gabled profiles, the retained pitches
and the higher of two well-supported stepped planes. Use p75 for the broad
flat planes and for w234934584, w234934594 and w234934608. For the flat
profiles the six p90 entries are w234934714, w234934620, w779571062,
w779571063, w1267615572 and w1267615566. The one p50 exception is
w1267615565. These checks illustrate why the statistic varies.

- At [3506](https://blue.kingcounty.com/Assessor/eRealProperty/MediaHandler.aspx?Media=5843060)
  and [3508 Troll Avenue North](https://blue.kingcounty.com/Assessor/eRealProperty/MediaHandler.aspx?Media=5843137),
  adding the uphill reference to p90 gives 41.62 m and 41.78 m. The two
  high sections line up despite a 2 m difference between their p75 values.
- At [808](https://blue.kingcounty.com/Assessor/eRealProperty/MediaHandler.aspx?Media=2403406)
  and [814 North 36th Street](https://blue.kingcounty.com/Assessor/eRealProperty/MediaHandler.aspx?Media=2403407)
  the lower returns cluster around 7.5 m. Both p75 and p90 are within
  0.12 m of 10 m on the upper plane. The model uses that upper height
  across each footprint. It simplifies the lower terrace.
- At [3607 Whitman Avenue North](https://blue.kingcounty.com/Assessor/eRealProperty/MediaHandler.aspx?Media=5086829)
  p10–p50 spans 9.98–10.18 m. The high tail reaches 15.29 m at p90 and
  17.51 m at p95, consistent with tree cover above the roof. The median
  agrees with 10.19 m at p75 on the opposite end of the row at
  [3613](https://blue.kingcounty.com/Assessor/eRealProperty/MediaHandler.aspx?Media=5843108).
- In the alley east of Whitman, w234934656, w234934686 and w234934662
  have areas of about 26, 35 and 28 m². All three retain at least 96
  interior returns. Their p90 values of 2.92, 3.25 and 3.21 m resolve
  low outbuildings where the previous generic height was 8 m.

## Twelve additional slope checks

These estimates add nine gables and one hip. Two homes keep the standard
roof selection. Eleven heights change. At 3626 Whitman the existing 8 m
height is consistent with the 8.05 m projection and the photograph supports
a residential front and a gable.

[City of Seattle Building Outlines 2023](https://catalog.data.gov/dataset/building-outlines-2023) provides an independent plan check against the source OSM ring. The city digitized these outlines from 2023 orthoimagery. The survey uses them only for overlap checks, retaining the actual OSM footprints. Each city object number below links the exact polygon used.

Compute the underlying roof and ground quantiles following [the visit LiDAR method](https://s3-us-west-2.amazonaws.com/usgs-lidar-public/WA_KingCo_1_2021/ept.json). In addition, repeat the roof check on the common area of the OSM and city plans, inset 0.75 m. This smaller inset provides a second measurement for narrow structures. The independent p90 in the last column uses this intersection, relative to the same uphill reference.

The 20 m game DEM starts at local x = −106.2, z = −213.1, and covers 200 m by 320 m. Far roofs often lie beyond those extents, where the terrain clamps to its edge. At the two offices on parcel 1972201290, directly comparing absolute elevations would put both roofs underground. Use the actual rendered height reference to estimate the difference in local grade. The main ledger retains the original LiDAR columns.

1. Sample `ctx.ground.heightAt` on a 1 m grid from −320 through +320 in each local axis after scene setup. Add 33.1 m, the visit origin elevation. Use bilinear interpolation inside the grid.
2. For all USGS class 2 ground returns between 0.75 and 4 m outside the OSM ring compute paired measured and game ground elevations. Group by 1 m cell using the floor of x and z. Take the median of each elevation per cell. This prevents dense overlapping scan lines getting extra weight.
3. Take the median difference of game minus measured ground across the occupied cells. Repeat with 8 m outer radius as a sensitivity check. The table reports the number of occupied cells and the two median differences.
4. Compute projected shell height in metres as referenceM + selected roof quantile + 4 m median difference − game datum. The game datum is the native volume's datum plus 33.1 m. Round only the final estimate to 0.25 m. Modelled heights have no guarantee of quarter-metre accuracy. At 744 N 35th and 3611 Linden, the 8 m check changes this estimate by about 0.65 m. The 4 m ring better samples ground directly beside the building.
5. Use p90 for these pitched roofs with two exceptions. At [815 N 36th](https://blue.kingcounty.com/Assessor/eRealProperty/MediaHandler.aspx?Media=2440458), the south canopy extends well above the roof. In the city/OSM intersection clipped at local z < −26 m, then inset 0.75 m, 254 points give p90 of 4.99 m above the uphill reference. At z < −27 m, 207 points give 5.00 m. The same corner of the one-storey bungalow has a low double gable in the photo. The whole-ring p90 of 14.45 m includes the canopy. The calibrated model uses 4.75 m.
6. At [the alley garage behind 3649 Albion](https://jenniferrogershomes.com/properties/3648-whitman-avenue-n-unit-c300-seattle-wa-us-98103-nwm2346855) the visible garage door faces west. The raw p75 is 2.68 m and the independent p75 is 2.66 m. Higher canopy returns intrude in the eastern part. Use p75 and the 31 west-side cells of the 4 m annulus. Classify a cell as west when xmin − x is the largest of the four signed distances to the axis-aligned OSM bounds. Their median difference is 4.2775 m. The entrance-height result is 2.583 m, rounded to 2.5 m. The full-ring correction would instead be biased by the downhill property.

The two small structures at [city object 37513](https://services.arcgis.com/ZOyb2t4B0UYuYNYH/arcgis/rest/services/Building_Outlines_2023/FeatureServer/0/query?objectIds=37513&outFields=*&outSR=4326&f=geojson) and [50709](https://services.arcgis.com/ZOyb2t4B0UYuYNYH/arcgis/rest/services/Building_Outlines_2023/FeatureServer/0/query?objectIds=50709&outFields=*&outSR=4326&f=geojson) have 107 and 132 roof returns in the intersected sample. Their independent p90 values of 2.80 and 3.06 m agree with the raw 2.81 and 3.08 m. The city outlines and repeated crest in cross sections justify the lower gables. These measurements establish no exterior wall colour.

| OSM way | City object | Datum (m) | Cells | Δ4 (m) | Δ8 (m) | Estimator | Projected height (m) | Independent p90 (m) |
| --- | --- | ---: | ---: | ---: | ---: | --- | ---: | ---: |
| w234934635 | [37513](https://services.arcgis.com/ZOyb2t4B0UYuYNYH/arcgis/rest/services/Building_Outlines_2023/FeatureServer/0/query?objectIds=37513&outFields=*&outSR=4326&f=geojson) | 31.596 | 99 | -1.011 | -0.964 | p90 | 3.213 | 2.8 |
| w234934645 | [50709](https://services.arcgis.com/ZOyb2t4B0UYuYNYH/arcgis/rest/services/Building_Outlines_2023/FeatureServer/0/query?objectIds=50709&outFields=*&outSR=4326&f=geojson) | 31.423 | 121 | -0.071 | -0.314 | p90 | 3.426 | 3.06 |
| w234934675 | [23516](https://services.arcgis.com/ZOyb2t4B0UYuYNYH/arcgis/rest/services/Building_Outlines_2023/FeatureServer/0/query?objectIds=23516&outFields=*&outSR=4326&f=geojson) | 34.727 | 163 | -2.36 | -2.185 | north p90 | 4.663 | 13.86 |
| w234934713 | [13293](https://services.arcgis.com/ZOyb2t4B0UYuYNYH/arcgis/rest/services/Building_Outlines_2023/FeatureServer/0/query?objectIds=13293&outFields=*&outSR=4326&f=geojson) | 29.853 | 76 | -1.604 | -0.957 | p90 | 6.363 | 7.54 |
| w234930142 | [27274](https://services.arcgis.com/ZOyb2t4B0UYuYNYH/arcgis/rest/services/Building_Outlines_2023/FeatureServer/0/query?objectIds=27274&outFields=*&outSR=4326&f=geojson) | 38.787 | 198 | -0.715 | -0.052 | p90 | 5.688 | 5.67 |
| w234934539 | [10569](https://services.arcgis.com/ZOyb2t4B0UYuYNYH/arcgis/rest/services/Building_Outlines_2023/FeatureServer/0/query?objectIds=10569&outFields=*&outSR=4326&f=geojson) | 41.5 | 140 | 3.838 | 4.055 | p90 | 8.448 | 7.65 |
| w234934612 | [31641](https://services.arcgis.com/ZOyb2t4B0UYuYNYH/arcgis/rest/services/Building_Outlines_2023/FeatureServer/0/query?objectIds=31641&outFields=*&outSR=4326&f=geojson) | 36.939 | 211 | 0.549 | 0.631 | p90 | 8.05 | 7.81 |
| w234934631 | [30256](https://services.arcgis.com/ZOyb2t4B0UYuYNYH/arcgis/rest/services/Building_Outlines_2023/FeatureServer/0/query?objectIds=30256&outFields=*&outSR=4326&f=geojson) | 31.489 | 181 | 5.927 | 6.035 | p90 | 7.838 | 7.98 |
| w234934655 | [26203](https://services.arcgis.com/ZOyb2t4B0UYuYNYH/arcgis/rest/services/Building_Outlines_2023/FeatureServer/0/query?objectIds=26203&outFields=*&outSR=4326&f=geojson) | 41.415 | 97 | 4.952 | 4.853 | p90 | 3.837 | 3.54 |
| w234934669 | [39744](https://services.arcgis.com/ZOyb2t4B0UYuYNYH/arcgis/rest/services/Building_Outlines_2023/FeatureServer/0/query?objectIds=39744&outFields=*&outSR=4326&f=geojson) | 33.213 | 133 | 4.133 | 4.035 | p90 | 8.43 | 7.71 |
| w234934707 | [55020](https://services.arcgis.com/ZOyb2t4B0UYuYNYH/arcgis/rest/services/Building_Outlines_2023/FeatureServer/0/query?objectIds=55020&outFields=*&outSR=4326&f=geojson) | 34.641 | 128 | -3.025 | -2.967 | p90 | 7.164 | 7.96 |
| w234934640 | [10853](https://services.arcgis.com/ZOyb2t4B0UYuYNYH/arcgis/rest/services/Building_Outlines_2023/FeatureServer/0/query?objectIds=10853&outFields=*&outSR=4326&f=geojson) | 38.955 | 127 | 5.398 | 5.319 | west alley p75 | 2.583 | 5.86 |

The standard profile simplifies the low annex at 3611 Linden and the lower
east wing at 3626 Whitman. At 807 North 36th the front roof runs crosswise
to the rear ridge. The standard approximation keeps the current orientation.

The same measurements would be unreliable at several recently rebuilt
sites. The [Seattle permits](https://catalog.data.gov/dataset/building-permits)
document new construction at
[918 North 35th](https://data.seattle.gov/resource/76t5-zqzr.json?permitnum=6719942-CN),
[3630 Whitman](https://data.seattle.gov/resource/76t5-zqzr.json?permitnum=6751678-CN),
[1011 North 36th](https://data.seattle.gov/resource/76t5-zqzr.json?permitnum=6819080-CN)
and [3610 Linden](https://data.seattle.gov/resource/76t5-zqzr.json?permitnum=6866607-CN).
The 2021 point cloud predates those homes. At 811 North 36th, the north
roof and lower rear terraces need separate volumes. These outlines retain
their prior heights.

## Albion Place and the rear structures on North 35th and 36th

At **3647 Albion Place North**, the [2025 aerial](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2025/MapServer/tile/20/366010/167932)
shows the east–west ridge on w234934668, immediately south of the longer
roof at 3649. The [residential extract](https://aqua.kingcounty.gov/extranet/assessor/Residential%20Building.zip)
lists a single 1923 home with one storey and 850 ft² on parcel 1972202145.
The 72.2 m² outline is the house. The smaller 29.4 m² structure stands
near the alley. The house's p90 is 4.44 m above the uphill reference.
The gable approximation uses 4.5 m. The street trees hide the siding.

At **1019 North 36th Street**, [the first rental photograph](https://www.rentseattle.com/rental-search/property-detail/ff862440c5)
shows the rear building w234934671 down the lawn to the left of the front
porch. Its upper entry sits above a cross-braced lower door. The
[2025 aerial](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2025/MapServer/tile/20/366017/167931)
separates this narrow eastern building from the hipped wing to the west.
Parcel 1972202365 has three assessment records. Both smaller homes have
one residential storey, but the evidence cannot distinguish their dates.
The 4.5 m flat profile uses p75 of 4.58 m. More of the base is exposed
on the downhill side. The lower door does not establish a second dwelling.

The **deck behind 913 North 35th Street**, w234934665, is an individual
small-footprint check. The [2019 aerial](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2019/MapServer/tile/20/366020/167927)
shows seating above the alley. For this 3.08 m wide, 19.28 m² outline the
ledger uses a 0.75 m inset, leaving 76 interior points. The standard 1.1 m
inset leaves just 33 points. Both give p75 of 3.06 m above the same uphill
reference. The flat top is set at 3 m. The colour `#a8a18b` estimates the
deck surface from the median RGB in the clear central patch of the
[2023 aerial](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2023/MapServer/tile/20/366020/167927)
at pixels x 64–75 and y 13–27, measured from the upper left. The 2025
view is in deep shadow. The [alley photograph](https://ssl.cdn-redfin.com/photo/1/bigphoto/190/2366190_34_1.jpg)
shows two garage openings below the deck and pale beige siding. The
[reverse view](https://ssl.cdn-redfin.com/photo/1/bigphoto/190/2366190_35_0.jpg)
places the railing east of the bridge. The model keeps the mapped solid
footprint and uses an estimate for the siding from the alley photograph.

## Three small rear structures on North 36th and Albion

The [2015 city outlines](https://services.arcgis.com/ZOyb2t4B0UYuYNYH/arcgis/rest/services/Building_Outline_2015/FeatureServer/0/query?objectIds=208327,203449,220128&outFields=*&outSR=4326&f=geojson)
identify three structures below the initial 40 m² threshold. The [2023 outlines](https://services.arcgis.com/ZOyb2t4B0UYuYNYH/arcgis/rest/services/Building_Outlines_2023/FeatureServer/0/query?objectIds=12230,10657&outFields=*&outSR=4326&f=geojson)
also contain the two North 36th Street roofs. These are individual checks
using the slope corrections above. Roof tints approximate the upper surface
in the 2025 aerials. [Alley photographs](seattle-fremont-outbuildings.md)
show the two open bays and timber screens at 919.

* **Behind 919 North 36th, w234934647.** The [dark roof at left](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2025/MapServer/tile/20/366016/167928)
  overlaps city objects 208327 and 12230 over 73% and 76% of the way.
  There are 162 returns in the inset of the 2023 overlap, with p10–p90
  of 1.59–1.72 m above the uphill reference. The alley side is lower.
  Seventeen ground cells within 3.6 m of the south edge midpoint have
  a median elevation of 32.72 m, well below the roof at 35.40 m.
  Use p75 for the flat plane and the 112-cell local grade correction.
  The model height is 33.72 + 1.68 − 0.934 − 32.685 ≈ **1.75 m**.
* **Behind 925 North 36th, w234934654.** The [lighter roof to the right](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2025/MapServer/tile/20/366016/167928)
  overlaps objects 203449 and 10657 over 58% and 60% of the way.
  Of 166 returns in the inset of the 2023 overlap, 110 fall between
  2 and 3 m and none between 3 and 3.75 m. On the clearer eastern side
  (x > 76 m before the inset), p75 is 2.68 m. Use the whole-way median
  to exclude canopy returns that raise p90 to 7.46 m. The shallow gable
  estimate with 134 ground cells is 32.77 + 2.65 − 0.555 − 32.077 ≈ **2.75 m**.
* **Behind 3647 Albion, w234934702.** Object 220128 is a garage. The
  way contains 88% of the city garage. The 2023 outlines omit it, but
  [2021](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2021/MapServer/tile/20/366010/167931)
  and [2025 imagery](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2025/MapServer/tile/20/366010/167931)
  show a roof at the alley. A single gable approximates the higher strip
  to the north and the lower plane to the south. As at 3649, use the
  west alley correction (20 cells) instead of the full-ring median of
  5.345 m, which exaggerates the height from the alley. Using p90 gives
  34.16 + 3.18 + 4.232 − 38.471 ≈ **3 m**, rounded to the nearest 0.25 m.

The [outbuilding behind 930 North 35th](fremont-north-35th.md#rear-parking-at-930-north-35th-street)
has since disappeared. Its 2021 returns do not describe the current site.

## North 36th Street

[The north-facing elevations](../src/spots/scenes/fremont-gables.js)
follow the mapped street edges, with the orientation and ridge of each
native roof. The photo links in this section are the county's property
images. The original wall colours remain in the survey lookup. Each
entrance uses a separate landing and steps fitted to the local slope.

| House | OSM way | p90 | Model | Features visible in the photograph |
| --- | --- | ---: | ---: | --- |
| [915](https://blue.kingcounty.com/Assessor/eRealProperty/MediaHandler.aspx?Media=5843173) | w234934683 | 6.03 m | 6 m | Cream lap siding, high vent, projecting window with a dark green cap and small right entry under its own gable |
| [917](https://blue.kingcounty.com/Assessor/eRealProperty/MediaHandler.aspx?Media=5843156) | w234934652 | 7.96 m | 8 m | Pale green siding, darker upper cladding, paired attic windows above a trim band and shallow square-post porch |
| [919](https://blue.kingcounty.com/Assessor/eRealProperty/MediaHandler.aspx?Media=4114941) | w234934553 | 7.72 m | 7.75 m | Red-brown cladding, stacked left windows, pale triangular porch, sidelights and tall hedges beside the steps |

The source roof approximation has a shallower pitch than the photographs.
919 retains one continuous ridge over a lower rear section. The street
model simplifies the angled bay at 915 and the individual shingles at
917 and 919. Dimensions of openings, glazing, steps and planting are
visual estimates. Side and rear openings remain generic. The three
fronts add four shared meshes and four collision boxes including the bay.

The photographs of [920](https://blue.kingcounty.com/Assessor/eRealProperty/MediaHandler.aspx?Media=5856097),
[922](https://blue.kingcounty.com/Assessor/eRealProperty/MediaHandler.aspx?Media=5856538),
[924](https://blue.kingcounty.com/Assessor/eRealProperty/MediaHandler.aspx?Media=5856152)
and [926](https://blue.kingcounty.com/Assessor/eRealProperty/MediaHandler.aspx?Media=5856125)
show a stepped row of homes. The assessor lists three storeys and a 2020
construction year. The four median roof elevations fall between 44.45 and
44.58 m. At 920 the lower tail also includes low returns and the upper
cluster agrees with the next house. Use the shared roofline to check 920 and
adjust the east pair to the game's smoothed ground. The four modelled roof
tops span 0.53 m including the change in parapet height.

[The street elevations](../src/spots/scenes/fremont-homes.js) retain the
native shells, including the mapped setbacks. They add pale panels,
cedar bays, three numbered street entrances, black rails and a low window
at the east end. The door arrangement, porch dimensions, planting, paving
and roof guards are estimates. Windows are opaque. The three entrance
steps have collision and do not open into the homes.

The near-wall renderer suppresses generic shop windows on 63 residential
frontages identified by the exterior and parcel evidence. A shop or amenity
tag takes precedence. A mapped tenant can still receive a street-facing
opening through the mixed-use pass. The generic wall treatment for the
other homes does not reconstruct individual window or balcony positions.
