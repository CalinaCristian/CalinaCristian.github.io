# SeaTac cooling plant from the east

The [low platform](https://www.openstreetmap.org/way/1166302497) meets two
lobes of the [five cooling towers](https://www.openstreetmap.org/way/1064205117).
The [platform record](https://api.openstreetmap.org/api/0.6/way/1166302497.json)
has only `building=industrial`. Retain the 87 m² footprint, the existing
3.2 m estimate and the closed collision surface. Suppress the procedural
entrance on the ramp side, which appeared at (−928.39, 964.67) in local
metres. No door or public access there has been established.

## What the road conceals

For the [USGS King County 2021 point cloud](https://s3-us-west-2.amazonaws.com/usgs-lidar-public/WA_KingCo_1_2021/ept.json)
through EPT depth 10, the 298 class 1 returns more than 1.35 m inside the
platform outline have a median elevation of 113.73 m. The 823 class 2
returns 0.7–7 m outside it have median 110.91 m and p10–p90 of
109.85–111.56 m. Ground varies enough to keep the current estimate.
Both adjacent roads are higher. In SeaTac metres (east x, south z),
the eastern strip x −914 to −909, z 961 to 964 has a 115.75 m median
for 227 returns between elevations 115 and 116 m. On the southern strip
x −934.5 to −922.3, z 974 to 976, the 344 returns between 115 and 117 m
give 116.53 m. The LiDAR has no colour channels.

The [eastern photograph by BlossomLolz, September 2026](https://www.mapillary.com/app/?pKey=1151264171098882&focus=photo)
shows a pale horizontal roof between the concrete and the ramp barrier.
The [2023 county orthophoto](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2023/MapServer/tile/20/366918/168071)
confirms its shape. The 805 pixels at columns 75–109, rows 225–247
(zero-based, inclusive) on the east end have median sRGB (223, 218, 211).
Use `#dfdad3` only in place of this footprint's [mixed automated
sample](roofs-seattle-seatac.json) of `#97928b` (331 pixels, luminance
spread 1.082), retaining all explicit OSM colours. The
[2025 south tile](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2025/MapServer/tile/20/366919/168071)
shows the pale edge above deep shadow. Neither the small platform's
vertical finish nor a curtain wall or open canopy is verified.
Its wall survey remains open.

Two Panoramax views by slinky309 from 1 August 2025 do expose the east
edge under the ramps. In the 5760 × 2880 panoramas the return appears
at column 4755 in the [first view](https://panoramax.xyz/#focus=pic&pic=92d9b9f6-9c1b-4f7a-8856-6519765c2e98&seq=7cfb3695-98e5-460e-b125-74bcc9c4c323)
and 4936 in the [second](https://panoramax.xyz/#focus=pic&pic=a41e41c9-df98-4297-9fe0-c9928fe96df3&seq=7cfb3695-98e5-460e-b125-74bcc9c4c323).
Their bearings intersect about 10.6 m east and 3.0 m north of
47.4413355, −122.2973535, close to the LiDAR edge at 10.2 m east.
The wall samples at columns 4731–4747, rows 1434–1445 and columns
4918–4928, rows 1431–1449 yield median sRGB (37, 42, 38) and
(29, 31, 30). Both measure deep shade. The lit column in front is
separate. Leave the paint colour unresolved until a clearer view exists.

## Two different elevations

Use the [original plant centres and 109.94 m datum](seattle-individual-heights.md).
Measure east and south offsets from each centre. At the eastern drum
(−933, 954.25), 190 class 1 returns 5.75–9.85 m east, −6.5 to 5.5 m south
and 5.75–12.8 m high give a median east offset of 7.08 m. Within
1.2 m either side of the central axis the 23 returns 13–17.8 m high give
8.30 m. The upper concrete projects beyond the wall. Preserve the source
arc at ground level even though the measured face is flatter.

Count class 1 returns 6.7–8.6 m east and within 5.5 m of the east axis.
The [east view](https://www.mapillary.com/app/?pKey=1151264171098882&focus=photo)
shows the solid, ribbed wall with two small grey openings and a dark
intake to its left. The adjacent drum has two clear voids in the middle
band. All 16 returns there lie either within −1.5 to 0.5 m of the axis or
at the southern edge beyond 4.5 m.

| Centre (x, z) | 4.5–5.5 m high | 5.5–11 m | 11–12.5 m |
|---|---:|---:|---:|
| −933, 954.25 | 21 | 151 | 30 |
| −944.1, 965.2 | 106 | 16 | 20 |

The [model](../src/seatac-cooling.js) represents the bays as recessed
shading on the closed shell. The lip, ribs, joints, vent positions and
intake heights approximate the photographs and point bands. They do not
change the district's road or building outlines.

## Fan wells

The [west pair](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2023/MapServer/tile/20/366918/168069),
[central wells](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2023/MapServer/tile/20/366918/168070),
[south well](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2021/MapServer/tile/20/366919/168070)
and [east well](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2021/MapServer/tile/20/366918/168071)
show central hubs and radial blades. Compare [2019](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2019/MapServer/tile/20/366918/168070)
to see the fixed north–south spans over the middle pair and the east–west
span over the eastern unit. The western pair lack clear fixed spans.
Blade geometry and depth are simplified. The existing collision surface
at 21.9 m covers the top of the assembly. No extra draw groups are needed.
