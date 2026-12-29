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
individual fan counts and spacing are approximations. The west bank
spacing is compressed slightly to keep all four rows inside the mapped
part. No rooftop textures or per-frame animations are added.
