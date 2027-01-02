# Harbor Steps Northwest Tower, Seattle

The Pike Place walking scene includes the block south of the steam plant on
Western Avenue. The [OSM parent](https://www.openstreetmap.org/way/363197072)
is the stepped base. The [upper tower](https://www.openstreetmap.org/way/363197073)
is tagged 45 m and 16 storeys. The [equipment room](https://www.openstreetmap.org/way/457119622)
has its own eight-vertex polygon and no height. The generic 8 m extrusion
lay inside the other two volumes. It produced no exterior triangles.

## Site and wall evidence

The [King County plan for parcel 1976200070](https://blue.kingcounty.com/Assessor/eRealProperty/MediaHandler.aspx?Media=1763239)
places the 16-level section on the northern two thirds of the footprint.
The [assessor photograph](https://blue.kingcounty.com/Assessor/eRealProperty/MediaHandler.aspx?Media=2903917)
shows light bands, balconies, a glazed corner and a screen projecting over
the lower terrace. The rectangular section measures approximately 36.4 by
24.4 m in the game, consistent with the 120 by 80 ft plan.

The City of Seattle's [2&U design review, 17 February 2015, printed page 22](https://www.seattle.gov/dpd/AppDocs/GroupMeetings/DRProposal3019178AgendaID5236.pdf#page=24)
shows Harbor Steps in the third photograph. The northwest tower is the
shorter tower at left, above the podium facing the wheel. The [wider view
on printed page 15](https://www.seattle.gov/dpd/AppDocs/GroupMeetings/DRProposal3019178AgendaID5236.pdf#page=17)
establishes the tower's relation to Western Avenue and the steam plant.
The southeast face of the smaller rooftop enclosure has two dark openings
and a row of smaller vents to their right. The west return has one long
opening. Compare the stepped plan with [King County 2021](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2021/MapServer/tile/20/366205/167949)
and [2025](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2025/MapServer/tile/20/366205/167949)
aerial photographs.

To reproduce the archived colour, render PDF page 24 to 5,200 pixels on
the long side with Poppler. Use a crop starting at (2540,1510). In that
crop, the rectangle x=[80,100), y=[181,195) samples the pale vertical
wall to the left of the two louvres, clear of the roof membrane. Its median
sRGB is (228,229,218), or `#e4e5da`. The [survey](spot-survey-harbor-steps.json)
assigns that tone only to the equipment room. The photograph predates
the repaint and does not establish a current paint code. Modelling all
sides of the room with that finish is a simplification.

[The coating contractor's project record](https://www.highperformancecoatings.org/project-profiles/harbor-steps-downtown-seattle)
dates work on the complex to the summers of 2017 and 2018. The newer
[view from the west](https://www.mapillary.com/app/?pKey=1767562741048843&focus=photo)
and [view from farther south](https://www.mapillary.com/app/?pKey=1245404957657234&focus=photo)
by LowestPotential on 28 February 2026 show grey panels and balcony
returns at the north end. See also the [operator's photograph](https://www.equityapartments.com/seattle/downtown-seattle/harbor-steps-apartments)
for the columns and sunshade on the complex's northwest side. The grey
finish in the model represents these newer views. The earlier salmon and
cream surveys remain historical references.

## Elevations

Use [USGS King County 2021](https://s3-us-west-2.amazonaws.com/usgs-lidar-public/WA_KingCo_1_2021/ept.json)
levels 5–14, class 1 returns in the Pike Place coordinate system. Use the
[visit projection](seattle-visit-heights.md) and include the southern
extent to local z=291. In local metres, start at (25.6,243.9). Set the
u axis along (31,−19.1) and the v axis along (19.1,31), each normalized.
Samples exclude the interval endpoints.

| Surface | u, m | v, m | Returns | Median height, m |
| --- | --- | --- | ---: | ---: |
| Main roof outside the equipment room | 10–28 | 20.4–23 | 485 | 55.11 |
| South part of equipment roof | 15–27.5 | 15–18 | 390 | 59.05 |
| North step | 16–21 | 6–12 | 306 | 59.91 |
| Podium terrace | 8–25 | 25–34.5 | 1,270 | 23.70 |

The [scene module](../src/spots/scenes/pike-harbor-steps.js) keeps the
mapped 45 m main height and approximates the other three offsets by
+3.95, +4.81 and −31.4 m relative to its roof. Retaining the scene datum
avoids shifting the tower and street foundation to different terrain.
The room's west side has equipment and an intermediate shelf in the
photograph. Its internal wells and small mechanical plant are simplified
into the outer envelope. The high step's depth, balcony sizes, rail
construction, glazing rhythm, louvre spacing and shade projections are
estimates. The far returns and the staircase outside the parcel have no
equivalent close-up detail here.

The model checks all three outlines, source roles and dimensions, then
checks that the equipment part still has no exposed surface before adding
the shell. Three height-bounded colliders cover the terrace, room and
upper step. The [scene tests](../dev/pike-harbor-steps.test.mjs) exercise
cache reuse, altered records, visible wall colour, openings, collision and
walkable heights. Geometry contributes one opaque draw batch. No reference
photo is shipped in the scene.
