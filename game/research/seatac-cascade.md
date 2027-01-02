# SeaTac · Cascade Court and the Windsor Heights porch

This pass identified two previously unverified **parts** of buildings. The [observations](wall-survey-seatac-cascade.json) are tied to individual west-facing surfaces. Colour estimates come from small compressed assessor photographs taken in different light. Source colours take precedence. Both swatches are excluded from generic whole-building colour selection, including when an updated footprint fails the geometry checks.

## Hilton Cascade Court

The [guest map photographed by King County](https://blue.kingcounty.com/Assessor/eRealProperty/MediaHandler.aspx?Media=3149956) and [hotel plan](https://images.squarespace-cdn.com/content/v1/6476f16d69facb6ffbb08840/30340eee-e4fe-4d71-a744-c5d04eadbfe7/SiteMap.jpg) place [w1035290129](https://www.openstreetmap.org/way/1035290129) between the garden and the surface parking east of it. Two photographs on [parcel 3323049170](https://blue.kingcounty.com/Assessor/eRealProperty/Detail.aspx?ParcelNbr=3323049170) resolve the formerly open sides.

- [Assessor image 2102370](https://blue.kingcounty.com/Assessor/eRealProperty/MediaHandler.aspx?Media=2102370) looks east from the court. A strip of glazing rises two storeys and meets the rooms on the right. The [2019 orthophoto](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2019/MapServer/tile/20/366905/168082) locates the passage just east of the trees.
- [Assessor image 3144287](https://blue.kingcounty.com/Assessor/eRealProperty/MediaHandler.aspx?Media=3144287) looks back from the parking lot. The other end of the glass runs into a tall pale return beside a doorway and a covered walk. The [tile to the south](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2019/MapServer/tile/20/366906/168082) and [adjoining east tile](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2019/MapServer/tile/20/366906/168083) locate this junction. These photographs have no verified capture date.

Only the opaque inter-storey face on edge 0 receives `#e7e0d0`. Sampling four 6 × 2 pixel patches in image 2102370 avoids most of the foliage reflected in the windows. The source is only 400 × 264 pixels and the light façade is bright. The measured tone has low precision. Approximate frame spacing, transoms and the entrance are fitted to the [previously measured bands and roof](seatac-service-buildings.md#cascade-courtyard-hilton-seattle-airport). The solid six-point footprint, 5.2–5.5 m skillion roof and three rooftop fittings remain. The west garden planting, adjacent guest wings and east parking layout have not been surveyed in detail.

### Garage approach

The separate [corridor w1035290131](https://www.openstreetmap.org/way/1035290131) in [outline w1035290130](https://www.openstreetmap.org/way/1035290130) has `indoor=yes`, `level=2`, `highway=corridor`, `layer=1` and `bridge=yes`. The previous interpretation of this crossing as a flat glazed tunnel reached roughly 8.1 m. The [parking view from the north](https://blue.kingcounty.com/Assessor/eRealProperty/MediaHandler.aspx?Media=3144286) shows clear space below the narrow light band. The closer image 3144287 resolves an open sided cover and columns. [2025 imagery](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2025/MapServer/tile/20/366906/168082) and the [garage end](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2025/MapServer/tile/20/366906/168083) retain the white strip across the drive.

The following section uses the [2021 USGS King County cloud](https://s3-us-west-2.amazonaws.com/usgs-lidar-public/WA_KingCo_1_2021/ept.json) in [district metres](seattle-building-heights.md), x between −628 and −611. In z 620–639, 46 class 2 returns give a ground median of 108.24 m. For each one-metre strip below, take class 1 returns 2.9–5.2 m above that datum. The broader sections also show isolated trees and adjoining taller fabric.

| z from | 626 | 627 | 628 | 629 | 630 | 631 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Samples | 8 | 3 | 8 | 3 | 8 | 8 |
| Median above grade (m) | 4.285 | 4.310 | 4.680 | 4.880 | 4.675 | 4.280 |

The model keeps the original nodes, 4.6 m estimated width and 1.3 m end extensions joining the existing walls. A shallow curved profile interpolates 4.29 m edges and 4.88 m crest. The underside, 3.95 m minimum clearance and eight support positions are estimates. Collision follows the arch and the posts. The middle lane is clear of supports. The code reports the conflict with the previous class and retains the source tags. A changed ID, tag set, position, grade, width or connection reverts to the supplied source rendering. No wall observation was assigned to this cover.

## Windsor Heights

[King County Assessor image 5321846](https://blue.kingcounty.com/Assessor/eRealProperty/MediaHandler.aspx?Media=5321846), marked 6 November 2019, shows the detached outbuilding on [parcel 2823049178](https://blue.kingcounty.com/Assessor/eRealProperty/Detail.aspx?ParcelNbr=2823049178) from the southwest. The red curb, path from the south door, north–south canopy and taller block behind the trees place it on [w647568722](https://www.openstreetmap.org/way/647568722). The refuse enclosure is farther northwest. Compare the [north half](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2019/MapServer/tile/20/366896/168084) and [south half](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2019/MapServer/tile/20/366897/168084) on 2019 imagery, and the [2025 north](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2025/MapServer/tile/20/366896/168084) and [south](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2025/MapServer/tile/20/366897/168084) tiles.

In the original north tile the near-white strip spans approximately 20 of the 66 roof pixels. Applied to the 6.62 m OSM width this gives a 2 m porch. The gable over the rest of the footprint is centred 1 m east of the former ridge. This agrees with [City 17225 and the original laser section](seatac-service-buildings.md#windsor-heights). The higher readings around 1.1 m west of the OSM eastern edge correspond to about 2.3 m after accounting for the 1.2 m survey shift. The model retains the OSM position, one storey, 2.6 m eaves and 3.2 m crest. A pedestrian can pass under the canopy between the three estimated supports and the recessed west wall. The roof collision uses the same porch width and ridge as the rendering.

The photographed front boards below the windows yield `#f2d4aa`. The estimate includes warm light. Colours on the return, red door, utility panel, paired side lights and fascia are visual approximations. The use of the structure remains unknown.

## Verification

The tests in `game/dev/seatac-roof-sections.test.mjs` and `game/dev/seatac-cascade-walk.test.mjs` check photographed-face colours, tag priority, geometry guards, two roof profiles, porch access, support collisions and the open vehicle lane. Twenty-four matched 1280 × 800 game views had no runtime errors or added draw calls. The measured triangle count increased by 688–1,646 per frame across these views. The results cover these poses only.
