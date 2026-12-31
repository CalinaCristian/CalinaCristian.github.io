# Key Center, 601 108th Avenue NE

The [Bellevue Downtown Association](https://www.bellevuedowntown.com/go/key-center) identifies a 22-storey office on 108th. The [leasing photograph](https://www.broderickgroup.com/wp-content/uploads/2023/07/Key-Center-2-EDIT-1060x800.jpg) shows light piers, horizontal panels, a curved glazed return and an upper setback.

Three [OpenStreetMap](https://www.openstreetmap.org/copyright) rings describe the building. The original assembly used the [outline](https://www.openstreetmap.org/way/33725918) and [22-level crown](https://www.openstreetmap.org/way/418863769). The [intermediate way](https://www.openstreetmap.org/way/418863770) also has a building part tag. Its estimated 57.6 m height matched the larger outline, so the overlap pass removed the intermediate ring. The renderer now follows its west arc and inset east facade between the low podium and crown. Ten vertices coincide with the outer ring. Four more match the crown.

## Evidence

The [2021 King County point cloud](https://s3-us-west-2.amazonaws.com/usgs-lidar-public/WA_KingCo_1_2021/ept.json) gives a 54.44 m ground reference from 860 class 2 returns in the 0.7–7 m band around the outline. The median at the east frontage is 54.42 m. Local grade falls away to the southwest, so these estimates use the ground level at the principal street.

| Roof | Observation above reference | Model |
| --- | --- | ---: |
| [Street edge](https://www.openstreetmap.org/way/33725918) | 209 class 1 returns in the east strip. Median 10.82 m and 75th percentile 10.88 m | 10.9 m |
| [Main office](https://www.openstreetmap.org/way/418863770) | 8,204 class 1 returns with median 85.22 m and 75th percentile 85.45 m | 85.2 m |
| [Crown](https://www.openstreetmap.org/way/418863769) | 12,720 class 1 returns with median 92.53 m and 75th percentile 92.73 m | 92.5 m |

For the main office sample subtract the crown from the middle ring and inset by 1 m. For the crown sample inset by 1 m. Side-wall returns make a median over the entire narrow podium unreliable. The street sample uses the area east of district x = −115.5 m, after subtracting the office and insetting 0.5 m. The most frequent half-metre bin across the full podium at 1 m inset is centred on 11 m, consistent with the east roof. The model uses a single podium elevation and simplifies the rooftop equipment to the profile of the mapped crown. Window widths and panel spacing are visual approximations.

The [rendering pass](../src/bellevue-key-center.js) keeps the original two live records. On the outline record, the street roof and office setback have separate wall and collision bands. The crown retains the 22 mapped levels. The [regression tests](../dev/bellevue-key-center.test.mjs) compare projected roof area to the footprint and check collision at all three elevations. Changes to a way, overlap ownership or tagged dimensions retain the normal extrusion.
