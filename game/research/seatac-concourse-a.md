# SeaTac Concourse A · Gate A3

The [mapped projection](https://www.openstreetmap.org/way/1167169467) shares two vertices with the terminal and meets the boarding bridge at the short southeast end. Its source tags are `building=yes` and `layer=1`. The layer indicates vertical ordering. It supplies no clearance measurement.

## Apron face

The [original photograph](https://commons.wikimedia.org/wiki/File:Sea-Tac_Airport_Terminals_A_and_B_Aerial_(53275357898).jpg) by [formulanone](https://www.flickr.com/photos/formulanone/53275357898) shows the terminal on 17 February 2023, under [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/). Find the projecting room between the exterior stairs and the bridge just left of the red A3 marker. Its leading edge sits forward of the higher ribbon window. The visible side return is solid. Only this lower room is covered here. The high window and marker belong to the adjoining structure.

Median sRGB samples from the 3600 × 2400 original, using pixels measured from the top left, provide approximate finishes.

| Surface | x | y | RGB |
| --- | --- | --- | --- |
| Opaque panel above the glass | 521–575 | 944–953 | 191, 199, 206 |
| Sill below the glass | 524–554 | 993–996 | 187, 195, 203 |
| Shaded glass | 539–578 | 967–979 | 20, 37, 49 |

The [survey](wall-survey-seatac-a3.json) records the pale opaque finish. The [model](../src/seatac-concourse-a.js) uses this finish for the room and lets the scene shade its side return. The glazing has a separate dark finish. Light and exposure affect these readings. No paint specification, hidden wall colour or construction drawings were available.

## Clearance and support estimates

The [USGS 2021 point cloud](https://s3-us-west-2.amazonaws.com/usgs-lidar-public/WA_KingCo_1_2021/ept.json) supplies the [roof section](evidence/seattle-seatac/roof-sections.csv) for `w1167169467`. The median roof elevation of 126.750 m minus the local ground estimate of 116.115 m gives the existing 10.6 m model height.

For an additional check on the opening beneath the room, take the northwest end of the exposed face as the origin. In district coordinates let `X = x + 1226.5018`, `Z = z − 904.3255`, `u = 0.713 X + 0.701 Z` and `v = 0.713 Z − 0.701 X`. The area `1 < u < 11` and `−3.8 < v < −0.55` contains 449 class 1 returns in the local sample. Of these, 97 are below 3 m and eight lie between 5.21 and 5.65 m relative to the same ground estimate. The aerial photograph shows daylight between the supports and a line of bollards below the room.

The model uses a 5.2 m underside estimate. The scattered low returns alone cannot establish the elevation of the slab. They can include equipment and vehicles. Two narrow supports approximate the visible positions. Their size, spacing, window recess and glazing joints are approximate. The room and each support use separate collision volumes. No geometry is added to the terminal, stairs or boarding bridge.

Run `node --test game/dev/seatac-concourse-a.test.mjs game/dev/seatac-roof-sections.test.mjs` to check the exposed wall colour, collision bands, geometry guards and roof heights.
