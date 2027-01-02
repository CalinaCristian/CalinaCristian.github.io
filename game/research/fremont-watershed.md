# Watershed rooftop, 900 North 34th Street

The [OSM equipment outline](https://www.openstreetmap.org/way/694937497)
lies on the [seven-storey glass volume](https://www.openstreetmap.org/way/694937499)
of [Watershed](https://www.openstreetmap.org/way/117861643). Its
[original tags](https://api.openstreetmap.org/api/0.6/way/694937497.json)
give a building part from 25.9 to 29.6 m, between levels 7 and 8. They do
not specify windows or a wall finish.

The [St. James Tower gallery](https://www.stjamestowerapartments.com/gallery)
has a [view north with the Aurora Bridge on the left](https://media.multihub.io/cdn-cgi/image/format=auto,w=1920/property/5129785063768064/01a0374f-0e28-7039-a425-f0873f134463.webp).
Behind the dark glazed upper floor, separate condensers and silver ducts
stand above a continuous roof. Compare the King County 2021 orthophoto
across its tile seam. The [west tile](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2021/MapServer/tile/20/366021/167926)
shows four parallel banks of fans. The [east tile](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2021/MapServer/tile/20/366021/167927)
and [northeast tile](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2021/MapServer/tile/20/366020/167927)
place the returning raised duct against the recessed east edge.
The [2023 view](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2023/MapServer/tile/20/366021/167926)
still shows the fan rows. No continuous external equipment wall can be
identified, so no additional wall colour has been assigned.

## Placement check

Use the [2021 USGS cloud](https://s3-us-west-2.amazonaws.com/usgs-lidar-public/WA_KingCo_1_2021/ept.json)
as in [Seattle visit heights](seattle-visit-heights.md). In local scene
metres use the northwest point (26.7, 120.7) as origin. The u-axis follows
(15, 3.5) along the north edge and v follows (−3.5, 15) south. Normalize
both directions. These class 1 returns are elevations in metres.

| Sample area | u range | v range | Returns | Median | p90 |
|---|---|---|---:|---:|---:|
| Inset field | 0–15.3 | 0–16 | 2,756 | 40.21 | 42.13 |
| Clear northwest | 0–6 | 0–8 | 454 | 39.99 | 40.06 |
| Fan banks | 0–6 | 9–15.5 | 451 | 40.32 | 42.32 |
| Raised duct | 6–15 | 4.25–5.75 | 152 | 42.06 | 42.12 |
| Gap inside return | 8.5–12 | 6.5–9 | 98 | 40.21 | 40.24 |

The [scene helper](../src/spots/scenes/fremont-watershed.js) replaces
just this part. The supporting volume retains its full roof in the source
plan. The thin equipment pad follows all six original points, and separate
colliders cover the machinery. The maximum height follows the tagged
3.7 m range, larger than the approximately 2.6 m maximum relief sampled
in the point cloud. Heights within that range, cabinet trim, colour,
individual fan diameters and spacing are approximations. The west bank
spacing is compressed slightly to keep all four rows inside the mapped
part. No rooftop textures or per-frame animations are added.

## Resolving the fans at the tile seam

The tops of the western fan banks cross the north edge of the tile.
Pair the [northern](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2021/MapServer/tile/20/366020/167926)
and [southern](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2021/MapServer/tile/20/366021/167926)
King County tiles. Check the same [north](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2025/MapServer/tile/20/366020/167926)
and [south](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2025/MapServer/tile/20/366021/167926)
pair and the [southeast tile](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2025/MapServer/tile/20/366021/167927)
for 2025. In both years the western three banks carry four round fan
faces each. The gaps between the pairs vary. The easternmost bank has
five faces and a short rectangular cover at the north end. The renderer
now places these 17 hubs individually. The 2025 [wider image](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2025/MapServer/tile/19/183010/83963)
shows the full group. No box wall has been inferred from a roof sample.

## North 34th Street elevation

[Weber Thompson](https://www.weberthompson.com/project/watershed/) records seven stories
and completion in the second quarter of 2020. The [building gallery](https://www.watershedfremont.com/gallery/)
credits Meghan Montgomery of Built Work Photography. Its [frontal photograph](https://www.watershedfremont.com/images/BWP-Watershed-4.jpg)
shows four double-height glass bays, five pale piers, dark intermediate
canopies, four major rows of glazing above and a timber soffit. The
[entry detail](https://www.watershedfremont.com/images/BWP-Watershed-20.jpg)
shows the radiating pattern on the folding screen beneath the soffit. [Weber Thompson’s view from the southeast](https://www.weberthompson.com/wp-content/uploads/2020/09/Watershed-AR-16-scaled.jpg)
confirms the pale frame and separate return. Image capture dates are unknown.

The [front detail](../src/spots/scenes/fremont-watershed-front.js)
uses the existing [May 2026 Mapillary observation by natfoot](https://www.mapillary.com/app/?pKey=1497612075205273&focus=photo)
for the grey glass on 694937499. Its 21.9 m main frontage, 2.4 m return
and 6.7 m inset follow the exact source edges. The seven-storey mass
and collision remain unchanged. Dimensions of projections, mullions,
lights and screen panels are estimated. The glass is opaque and reflective.
The detailed elevation covers the south face and nearby returns only.
The 4.45 m strip of sidewalk ends at the east bay. The street beyond
the approach is outside this visit’s detailed road extract.

[Tests](../dev/fremont-watershed.test.mjs) ray-check the fan centres,
the gaps, all four glazed entrances, screen and roof overhang. The frontage
adds 2,608 triangles in two material batches. Matching high-quality captures
at 1280 × 800, 10 a.m., clear weather and the same camera poses showed
four additional draw calls at the three comparison views. No frame rate
is inferred from those counts.
