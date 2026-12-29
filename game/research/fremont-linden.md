# Residential frontage west of the Fremont Troll

The visit's OSM extract says `building=yes` for all 14 outlines below.
The urban fallback was putting a full row of display shops under each
one. [The scene helper](../src/spots/scenes/fremont-linden.js) checks
the source ID, complete polygon and absence of explicit building, use,
material, height and roof tags. A change to a row house disables the
correction for its attached group. Each ring retains its own map polygon
and solid collision, including the low yard structure. The replacements
use existing survey swatches and add no wall-colour observations.

## South of the pavilion

[Way 234930578](https://www.openstreetmap.org/way/234930578) is 6 by 3.4 m
on the hill behind 3617 Linden Avenue North. It overlaps King County parcel
1972201360 by 65% and crosses its edge. The [2021 aerial south tile](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2021/MapServer/tile/20/366011/167920)
shows its position at about pixel (100, 11). The [north tile](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2021/MapServer/tile/20/366010/167920)
places it immediately south of the [round roof](fremont-alley-roof.md).
The larger roof further south is a separate mapped structure.

In the [2021 USGS cloud](https://s3-us-west-2.amazonaws.com/usgs-lidar-public/WA_KingCo_1_2021/ept.json),
use the [visit projection and class filters](seattle-visit-heights.md).
Within local −127.7 ≤ z < −124.5 and −144.9 ≤ x < −142, 39 class 2
ground points have median elevation 36.39 m and 54 class 1 points
below the tree crown (under 40 m) have median 36.41 m. In the adjoining
strip −142 ≤ x < −139, 25 ground samples have median 37.25 m and 74
low class 1 points have median 37.37 m. Of the 31 class 1 interior
samples inset by 1.1 m, none rises 2.1 m above the uphill reference.
The drop toward the lane beyond the western edge is several metres.

The evidence supports an upper surface near yard grade. The coarser
game terrain spans only 0.24 m across the outline. Place the full cap
0.10 m above its highest perimeter sample to avoid ground intersections.
What is under that surface, its finish and the lane-facing construction
remain unresolved. The renderer keeps its existing procedural tones.

## Two pairs on Fremont Lane and two rows of three on Linden

The [builder aerial looking east](https://s3.amazonaws.com/buildercloud/08fec5d56ab0a48c980cf6f1b7743eb2.jpeg)
shows the two pairs in the foreground with the two trios behind them.
The gap between the pairs and the blue apartment block immediately north
identify the group. The [county building files](https://info.kingcounty.gov/assessor/DataDownload/default.aspx)
record individual housing units. Numbers on Linden have changed between
the 2016 and 2021–22 builds and the street addresses carried by OSM.
Keep the exact site joins from the [first](spot-survey-seattle-auxiliary.json)
and [second](spot-survey-seattle-extended.json) colour surveys.

| OSM ways in north-to-south order | Observations |
| --- | --- |
| 1267615580, 1267615581 | Red paired entries, grey jointed panels, brown central accent, light parapet and raised roof access. [North end wall](https://blue.kingcounty.com/Assessor/eRealProperty/MediaHandler.aspx?Media=3629343). |
| 1267615578, 1267615579 | Green-grey horizontal siding, rusty central panel, paired doors and roof railing. Parcels 1972201346 and 1972201347 have two storeys plus a lower floor exposed to the lane. |
| 1267615576, 1267615577, 1267615582 | Tall dark front glazing, wood and light panels, short window hoods on the rear. [Linden side](https://blue.kingcounty.com/Assessor/eRealProperty/MediaHandler.aspx?Media=3672484). |
| 1267615583, 1267615584, 1267615585 | Pale trim, small square side windows and dark railings on two levels. [North](https://blue.kingcounty.com/Assessor/eRealProperty/MediaHandler.aspx?Media=7313182), [middle](https://blue.kingcounty.com/Assessor/eRealProperty/MediaHandler.aspx?Media=7313202) and [south](https://blue.kingcounty.com/Assessor/eRealProperty/MediaHandler.aspx?Media=7313201). |

Model three visible levels and set each attached group's roof to one
elevation. The 3.1 m floor pitch, 9.55 m main height and 1.85 m stair
enclosures are photographic approximations. The step between the groups
follows the visit terrain. Roof furniture, private gardens, below-grade
rooms and interior plans are omitted. Window spacing, railing sections
and less visible return walls are simplified. Collision covers the main
volume, excluding projecting details and the small roof structures.

## Adjacent parcels

* [3605 Linden](https://blue.kingcounty.com/Assessor/eRealProperty/MediaHandler.aspx?Media=8266481),
  way 1359776604, has three levels with grey siding and white-trimmed
  windows. The [corner view](https://blue.kingcounty.com/Assessor/eRealProperty/MediaHandler.aspx?Media=7897245)
  shows the return. The model divides one full OSM ring into five visual
  bays. The county records the 2024 construction after the lidar flight.
* [3628 Linden](https://www.mapillary.com/app/?pKey=477851393778722&focus=photo),
  way 234930317, is the apartment block behind the bus shelter, photographed
  by dankoop in January 2022. Parcel 1972201560 contains 99% of the ring.
* [The hillside apartments](https://blue.kingcounty.com/Assessor/eRealProperty/MediaHandler.aspx?Media=8029840),
  way 234930764, show warm grey panels and inset balconies. Both apartment
  blocks retain their prior height, roof and plan. They use the residential
  facade generator throughout. Their detailed roofs and recesses remain
  simplified because the ground reference varies steeply around the sites.
