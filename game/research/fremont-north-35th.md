# Fremont · 926, 928 and 930 North 35th Street

## Two homes on the site of one

The Fremont visit retains both OpenStreetMap records labelled 926 North
35th Street. [Way 234934554](https://www.openstreetmap.org/way/234934554/history)
is a 106.72 m², twelve-corner footprint last edited in August 2018 in the
Seattle extract. The city closed the original house's
[demolition permit](https://data.seattle.gov/resource/76t5-zqzr.json?permitnum=6669689-DM)
on 24 June 2019. The [north home at 928](https://data.seattle.gov/resource/76t5-zqzr.json?permitnum=6669687-CN)
was completed on 14 February 2020 and the [south home at 926](https://data.seattle.gov/resource/76t5-zqzr.json?permitnum=6638364-CN)
on 5 March 2020. [Way 1267615566](https://www.openstreetmap.org/way/1267615566/history)
maps the south home. Its footprint and existing appearance stay in use.

The [City of Seattle 2023 building outlines](https://catalog.data.gov/dataset/building-outlines-2023)
come from King County orthoimagery. The [two city polygons](https://services.arcgis.com/ZOyb2t4B0UYuYNYH/arcgis/rest/services/Building_Outlines_2023/FeatureServer/0/query?objectIds=4869,63139&outFields=*&outSR=4326&f=geojson)
show separate structures on separate lots. Object 63139 belongs to
1972202431 (926). Object 4869, outline 1270261431, belongs to 1972202430
(928). The [2025 aerial](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2025/MapServer/tile/20/366017/167929)
shows the flat roof at the north end of the site. It establishes no wall colour.

## North home geometry

No separate way for the new north home is present in this visit. Projecting
the city's north outline from longitude and latitude to the spot's metres
gives the corners below. The origin is (47.6506, −122.34722), with
75,127.88 m per degree east and 111,183.52 m per degree south. Of the
65.52 m² measured plan, 65.04 m² overlaps the obsolete way. The closest
edge of the retained south way is 2.90 m away.

| Longitude | Latitude | East (m) | South (m) |
|---:|---:|---:|---:|
| −122.34606392 | 47.65030090 | 86.854 | 33.255 |
| −122.34598479 | 47.65028961 | 92.799 | 34.510 |
| −122.34601329 | 47.65019633 | 90.658 | 44.881 |
| −122.34609577 | 47.65020898 | 84.461 | 43.475 |

Applying the [visit LiDAR sampling method](seattle-visit-heights.md#measurement)
to the city outline gives 901 ground returns, median 30.70 m and p90
31.30 m, for an uphill reference of 31.09 m. Of the 510 interior returns,
492 exceed the reference by at least 2.1 m. The roof median is 39.64 m.
329 points fall 8.4–8.7 m above the uphill reference. Use **8.55 m** for
the broad flat roof. The high returns (p90 9.42 m, p95 9.46 m above
the reference) are excluded from the main plane. The deck parapet rises
another 0.85 m, an estimate within that higher cluster. The broad plane
remains the top of the collider.

## The house at 928

The [King County plan for parcel 1972202430](https://blue.kingcounty.com/Assessor/eRealProperty/MediaHandler.aspx?Media=9324381)
shows three floors, a roof deck, a 20 by 3 ft projection of the third
floor at the alley, and a 7 by 6 ft porch at the southwest corner on the
two lower floors. The [assessor photograph](https://blue.kingcounty.com/Assessor/eRealProperty/MediaHandler.aspx?Media=5623456)
shows the white siding, narrow windows, downpipe and dark entrance canopy.
The model fits the recesses inside the city outline. The lower faces
stop about 0.91 m short of the north roof edge.

In the [NWMLS listing for 926](https://www.redfin.com/WA/Seattle/926-N-35th-St-98103/home/173652743),
the [aerial view](https://ssl.cdn-redfin.com/photo/1/bigphoto/779/2512779_39_0.jpg)
shows two separate decks and the pale east wall of the home at the rear.
The [alley view](https://ssl.cdn-redfin.com/photo/1/bigphoto/779/2512779_37_0.jpg)
looks south along the paved strip between the timber fences. The red
house at 924 is on the right. The small grey gable across the lane is
behind the camera. Two low horizontal lights sit below three small windows
in the grey panel wall. Only part of the upper glazing is visible.

The floor split, colours, fence heights and window positions are estimates.
The west wall and upper panes are particularly uncertain. The entrance
and approach are scenery outside the walking area. These finishes belong
to the replacement alone and supply no wall survey entry for the old way.

The [scene exception](../src/spots/scenes/fremont-north-35th.js) keeps
the historic OSM ring and its cached volume, suppressing its old mesh,
paint and collider at emission. The replacement carries the separate
city identifier `seattle-2023:1270261431`. Its terrain paint, map
outline, rendered walls and collider all use the same ring. A revised
source footprint, mapped dimensions, an overlapping replacement or loss
of the separate south way disables this exception.

## Rear parking at 930 North 35th Street

[Way 234934639](https://www.openstreetmap.org/way/234934639) is a separate
outbuilding east of the two homes. The [2015 city plan](https://services.arcgis.com/ZOyb2t4B0UYuYNYH/arcgis/rest/services/Building_Outline_2015/FeatureServer/0/query?objectIds=215180&outFields=*&outSR=4326&f=geojson)
identifies a garage (GAR) over 75% of its footprint. The [2021 county aerial](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2021/MapServer/tile/20/366017/167929)
shows the pale roof, and 85 LiDAR returns inside the common area inset
by 0.75 m give a p90 of 2.35 m above the uphill reference.

The [2023 city survey of parcel 1972202435](https://services.arcgis.com/ZOyb2t4B0UYuYNYH/arcgis/rest/services/Building_Outlines_2023/FeatureServer/0/query?where=PIN%3D%271972202435%27&outFields=*&outSR=4326&f=geojson)
contains only the house (object 25130). In the [2025 aerial](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2025/MapServer/tile/20/366017/167929)
the driveway surface continues through the old garage site and the roof
shadow is gone. [Esri World Imagery](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/183008/83964)
shows a vehicle parked on the former footprint. The date of removal and
the paving material are unknown.

At scene load, the obsolete way contributes a paved patch in its existing
outline. Its former walls and collider no longer block the drive. The map
omits the garage. A change to the way or an overlapping new structure
disables this correction independently of the review at 926.
