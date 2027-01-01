# Bow Lake, SeaTac

## 31st Avenue S, north end

[County address points](https://services.arcgis.com/Ej0PsM5Aw677QF1W/ArcGIS/rest/services/SiteAddressPoints_Distribution/FeatureServer/0)
place 18109, 18117 and 18121 inside their respective OSM outlines, within
0.2 m, 0.1 m and 0.8 m of the centroids at the precision of the district
data. [The three models](../src/seatac-bow-lake.js) retain those outlines.

**[18117](https://www.openstreetmap.org/way/647215120)**. [NWMLS 2184178](https://www.zillow.com/homedetails/18117-31st-Ave-S-314-Seattle-WA-98188/2054100291_zpid/)
dates this house to 2023. The 3 m flat roof from the 2021 laser scan
belongs to the earlier home. The [street front](https://ssl.cdn-redfin.com/photo/1/bigphoto/178/2184178_2_0.jpg)
shows a white-edged gable above the raised porch, blue-grey vertical
panels and paired windows. The [south view](https://ssl.cdn-redfin.com/photo/1/bigphoto/178/2184178_0.jpg)
shows six steps with white risers, dark treads and a white roof over
the parking strip. [The side](https://ssl.cdn-redfin.com/photo/1/bigphoto/178/2184178_1_0.jpg)
has a second door and a high window. The game adapts this façade to
the older 6.48 m front. A roof rise of about 13% of that width gives
0.85 m. The 3.45 m eaves, 0.84 m deck and porch recess are estimates
from the relative heights of the door, steps and window in the photographs.
The [2025 King County aerial](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2025/MapServer/tile/20/366923/168085)
shows a light side cover roughly 7.3 by 3.6 m at the street end. The
model attaches it to the existing south wall. The 2.59 m clearance
and support positions are estimates. Its deck and posts have separate
collision geometry. The porch and stairs are exterior details within
the solid house footprint.

The [south-side close-up](https://ssl.cdn-redfin.com/photo/1/bigphoto/178/2184178_1_0.jpg)
from [NWMLS 2184178](https://www.zillow.com/homedetails/18117-31st-Ave-S-314-Seattle-WA-98188/2054100291_zpid/)
shows a separate timber landing with a white lower rail at the second
door. The stairs descend towards the rear. The [carport detail](../src/seatac-bow-porch.js)
adds that landing, a smaller high window, four patterned vents in the
block base, a downpipe and the ribs below the cover. The street-facing
iron spindles follow the bends in the same photograph. The landing sits
0.885 m above model zero and projects about 1.16 m from the wall.
The dimensions, rail spacing, number of side steps and door positions
are estimates fitted to the existing footprint. The app checks the
cover against neighbouring buildings and roads before placing either
the landing or its collision boundary. The separate little shed at
the back is absent from the packed outlines and remains unmodelled.
The neighbouring home at 18113 is screened by its parking cover.
These photographs do not establish a wall colour there.

**[18121](https://www.openstreetmap.org/way/647215676)**. The [oblique view
past 18117](https://ssl.cdn-redfin.com/photo/1/bigphoto/178/2184178_3_0.jpg)
shows a light fascia and pale yellow vertical cladding around sliding
windows. The model repeats the visible window pattern along the partly
hidden front. The 3.5 m roof follows the [laser survey](seattle-building-heights.md).
The returns and rear elevations of both homes are simplified.

**[18109](https://www.openstreetmap.org/way/647217422)**. The [2011 sale
description](https://www.redfin.com/WA/SeaTac/18109-31st-Ave-S-98188/home/40099976)
identifies a manufactured home with a two-car carport. The [2023](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2023/MapServer/tile/20/366922/168085)
and [2025](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2025/MapServer/tile/20/366922/168085)
county views show the lower cover along the south side of the upper
house in the tile. Neither view establishes a wall colour.

For the roof section, use [USGS King County 2021](https://s3-us-west-2.amazonaws.com/usgs-lidar-public/WA_KingCo_1_2021/ept.json)
depths 4–10. Start at the south end of the east edge, district point
(−556.683, 1051.0865). Measure across that edge towards its north end
and perpendicular to it towards the rear. Ground is the 104.13 m median
of 1,742 class 2 returns in the 0.7–7 m exterior band. Sample class 1
returns above 1.8 m relative to that datum, within 0.25 m either side
of each distance. The table gives median heights in metres.

| Across the street front | Front 0–6 m | Rear 8–14 m |
| ---: | ---: | ---: |
| 0.5 m | 2.69 | 2.97 |
| 3.5 m | 3.02 | 3.22 |
| 8.0 m | 4.10 | 4.18 |
| 8.5 m | 4.20 | 4.08 |
| 11.0 m | 3.57 | 3.32 |

The model divides the outline 29% across the short edges near the
change of slope, with a 4.2 m ridge and a lower cover falling from
3.05 m to 2.66 m. The front and rear measurements differ. Parallel
roof sections, four supports, 2.47 m clearance and window positions
are estimates. Cars and pedestrians can pass between the posts and
the main wall. The [subsequent sale-photo review](seatac-bow-fronts.md)
identifies the siding and separates the two forward gables.

## 18129 and 18133

The [King County address points](https://services.arcgis.com/Ej0PsM5Aw677QF1W/ArcGIS/rest/services/SiteAddressPoints_Distribution/FeatureServer/0) for 18129 and 18133 31st Avenue S land 1.23 m and 0.60 m from the centres of the two separate OSM buildings [647216248](https://www.openstreetmap.org/way/647216248) and [647216658](https://www.openstreetmap.org/way/647216658). The first home is immediately north of the second. Their front doors face the street on the east. The rear decks look towards the lake.

The [2021 county overhead view](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2021/MapServer/tile/19/183462/84042) and [2025 repeat](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2025/MapServer/tile/19/183462/84042) show the wide pitched roof and long white side cover on the north home. The pale roof of 18133 has a different shape. [The more detailed 2021 view](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2021/MapServer/tile/20/366925/168085) separates the end of the cover from the small shed at the lake end.

Two views in the [NWMLS 1685372 sale gallery at Redfin](https://www.redfin.com/WA/SeaTac/18133-31st-Ave-S-98188/unit-318/home/173781097) show the adjoining 18129 exterior.

- In the [view from the lake](https://ssl.cdn-redfin.com/photo/1/bigphoto/372/1685372_16_3.jpg) the left edge shows a white porch railing, recessed grey siding and a dark doorway beyond the tree. The pale green-grey area above the rail and left of the trunk occupies just a small strip (x 13–23, y 303–318 on the 1024 × 767 image). The freestanding gabled shed farther right has a brighter and cooler finish.
- In the [street view](https://ssl.cdn-redfin.com/photo/1/bigphoto/372/1685372_1_3.jpg) the narrow panel beside the steps at far right is in shadow under the long side cover. This view checks the trim and entry placement. It gives little information about brightness.

The swatch is an estimate from the visible siding relative to nearby white trim, with substantial uncertainty in shade. The rest of the siding, the precise material and any subsequent repaint remain unverified. No colour was inferred from the roof, and no photograph is included in the game.
