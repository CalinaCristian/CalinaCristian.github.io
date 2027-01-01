# Concourse B apron stairs at SeaTac

[OSM way 1166103696](https://www.openstreetmap.org/way/1166103696) has a [generic building tag](https://api.openstreetmap.org/api/0.6/way/1166103696.json) and shares two vertices with the terminal. The mapped outline contains two returns around an open notch on the east. The earlier model treated the entire footprint as enclosed.

## Visible evidence

The upper left corner of [King County's 2025 aerial](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2025/MapServer/tile/20/366916/168053) shows the stair treads, the two landings at the ends, and the higher central connection beside the concourse. The north end continues into the [adjacent tile](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2025/MapServer/tile/20/366915/168053). The [2019](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2019/MapServer/tile/20/366916/168053), [2021](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2021/MapServer/tile/20/366916/168053) and [2023 images](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2023/MapServer/tile/20/366916/168053) show pale covers with that same outline. The latest view supports showing exposed steps. It cannot establish whether cover panels were temporarily removed or transparent.

Use the [2021 USGS King County point cloud](https://s3-us-west-2.amazonaws.com/usgs-lidar-public/WA_KingCo_1_2021/ept.json), EPT levels 4–10 in the [district projection](seattle-building-heights.md), to estimate the frame heights. The 801 ground returns within 13 m east/west and 14 m north/south of (−1392, 892) have median elevation 116.71 m. The following one-metre squares give the median return above 116.70 m, rounded to decimetres. Coordinates identify the north-west corner, with positive z south.

| x range | z positions from north to south | Relative heights in metres |
| --- | --- | --- |
| −1390 to −1389 | 886, 887, 888, 889, 890 | 5.4, 5.2, 4.6, 4.0, 3.3 |
| −1392 to −1391 | 886, 887, 888, 889, 892, 896, 897, 898, 899 | 5.5, 5.6, 6.2, 6.7, 6.8, 6.8, 6.4, 5.9, 5.5 |
| −1390 to −1389 | 894, 895, 896, 897, 898, 899 | 0.4, 3.1, 3.9, 4.5, 4.9, 5.5 |

The western returns above 11 m belong to the terminal. The heights resolve opposing slopes on each side. The point cloud and OSM edges have a lateral offset, so the stair model uses the mapped footprint and the observed change in height.

## Model limits

The [model](../src/seatac-concourse-b.js) uses a frame 6.8 m high at the centre and 5.5 m over the two outer landings. Steel rails, stringers and solid treads follow the [Port's exterior stair guidance, page 341](https://www.airportprojects.net/sampenvironmentalreview/wp-content/uploads/sites/45/2024/09/SEA-Architecture-Design-Guidelines-Standards-reduced.pdf#page=341). The 2.18 and 4.24 m deck elevations, 13 and 12 risers, post and handrail spacing, terminal doorway and neutral steel finishes are estimates. No wall colour was sampled. Keep this open structure distinct from a wall with verified paint.

The original roof profile records the maximum frame height. The renderer and collision checks use the stair flights, supports and suspended landings separately. Run `node --test game/dev/seatac-roof-sections.test.mjs` to check the footprint, every tread, the apron opening and fallback for revised source geometry.
