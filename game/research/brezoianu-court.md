# Ion Brezoianu 53–55 and the court behind it

## Correction to the visit

Two adjacent OSM records cover very different spaces. [Way 236193983](https://www.openstreetmap.org/way/236193983) is the long street block with two addresses. Its eastern edge runs 43.67 m between (137.8, −147) and (116.1, −184.9) in the Cișmigiu visit. [Way 236193953](https://www.openstreetmap.org/way/236193953) is an approximately 829 m² polygon extending west into the court. The [2013 ring](https://api.openstreetmap.org/api/0.6/way/236193953/1.json) had a generic building tag. The [2022 StreetComplete edit](https://www.openstreetmap.org/changeset/121187983) supplied the apartment classification without changing its nodes.

The former continuous 13 m apartment volume occupied the open yard and blocked its centre. The [scene module](../src/spots/scenes/brezoianu-court.js) retains both source rings and the existing street building. It replaces the rear volume with a short return, an open surface and a cluster of five deciduous trees. The earlier [park-facing buildings](brezoianu-park.md) remain in place. No wall-colour observation has been added for the rear record.

## Aerial alignment

The references below cover the same site in different lighting and viewing geometry. Dates come from the source acquisition field `SRC_DATE` in [Esri Wayback](https://livingatlas.arcgis.com/wayback/). The yard crosses the boundary between two tile columns.

| Capture and provider | West column | East column | Observation |
| --- | --- | --- | --- |
| 30 June 2023, Maxar WV03 | [300143](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/56102/19/189750/300143) | [300144](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/56102/19/189750/300144) | Distinct tree crowns separate the apartment roofs. |
| 26 July 2023, Vantor WV03 | [300143](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/64001/19/189750/300143) | [300144](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/64001/19/189750/300144) | A light return projects to the west of No. 53. A second light patch lies beyond the trees at ground level or on a low roof. |
| 20 May 2025, Vantor GE01 | [300143](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/22869/19/189750/300143) | [300144](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/22869/19/189750/300144) | The street block has distinct roof forms north and south of its seam. The planting remains visible. |
| 5 September 2025, Vantor LG03 | [300143](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/12718/19/189750/300143) | [300144](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/12718/19/189750/300144) | The oblique view exposes the inside faces on both sides of the tree-lined void. Tall roofs shift across the ground footprints. |

To compare, align the common rear edge from (125.3, −141.1) toward (106.4, −179.1). Measure northward along that edge and west perpendicular to it. In the July 2023 image the small pale return occupies roughly 5–14 m along the edge and projects approximately 4.6 m. Its represented area is 41.4 m². The farther northern apparent overlap shifts with the viewing angle. No second high wing has been inferred. The return height follows the main block below the eaves. The wall finish, window spacing and roof elevation remain estimates. The lighter surface across the southern part of the yard is drawn at grade. Tree positions and individual heights are illustrative. The imagery does not establish a public entrance or every low shed.

The ARCEN entries for [51B](https://catalogbucuresti.info/img/8484/29263.jpg), [53B](https://catalogbucuresti.info/img/8489/29278.jpg) and [55, corp 2](https://catalogbucuresti.info/img/8494/29289.jpg) are on the surrounding buildings, outside the rear polygon. Their exterior finishes have not been transferred into the court.

## Faces on the street

- [No. 53, ARCEN 8485](https://catalogbucuresti.info/img/8485/29266.jpg), Andreia Balaban, photograph catalogued 27 October 2019. Long strips of windows alternate replacement and timber frames. The first five upper rows project above the two ground-floor grilles. A weathered band below the window at image coordinates x 378–471, y 943–993 in the 1067 × 1600 original has a median near #8a837a in shadow. The game lightens this to #a39a88 for the plaster relief.
- [No. 55, ARCEN 8490](https://catalogbucuresti.info/img/8490/29279.jpg), Andreia Balaban, same catalogue date. Two stacks of projecting balconies flank the original wall finish. The [Property INDEX front](https://www.propertyindex.ro/uploads/2024/08/Blocul-Sindicatului-Artistilor-Ion-Brezoianu-55-2.jpg) clarifies the four narrow central windows and mixed open and closed bays. The [entrance detail](https://www.propertyindex.ro/uploads/2024/08/Blocul-Sindicatului-Artistilor-Ion-Brezoianu-55-3.jpg) shows the recessed square grid, jointed piers and twin globe lamp.
- Both keep the [existing eight tiers and 25 m envelope](cismigiu-streets.md). The break at 19 m along the street wall, trim depths, positions of air conditioners and lights, colours under neutral lighting and upper recesses are estimates. Shallow layers over the existing volume approximate the actual setbacks. No roof or storey measurements have been revised.

[Tests](../dev/brezoianu-court.test.mjs) verify source guards, adjacent volumes, the rebuilt cache, the rear return and unobstructed ground by ray and collision probes. They also check the projecting bays, pavement light, walking gap and 96 positions on the mapped street. The dedicated model contributes 3,556 triangles in two batches. Trees use the existing vegetation system.

## A separate open case

The strip [w1210686207](https://www.openstreetmap.org/way/1210686207) behind Șipotul Fântânilor 10 has a separate narrow roof visible [in July 2023](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/64001/19/189748/300142). The [September 2025 oblique](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/12718/19/189748/300142) exposes the taller Conservatory wall above it. The narrow structure's own finish remains obscured. No geometry or colour changed there.
