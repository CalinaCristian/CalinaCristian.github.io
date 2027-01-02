# Grigore Cobălcescu 17 and 19, Cișmigiu visit

## Alignment and colour

[No. 17](https://www.propertyindex.ro/residential/grigore-cobalcescu-17) is the low courtyard house [w1478732489](https://www.openstreetmap.org/way/1478732489). [The green gate](https://www.propertyindex.ro/uploads/2024/08/Grigore-Cobalcescu-17-2.jpg), [the approach into the yard](https://www.propertyindex.ro/uploads/2024/08/Grigore-Cobalcescu-17-3.jpg), [the raised porch](https://www.propertyindex.ro/uploads/2024/08/Grigore-Cobalcescu-17-7.jpg) and [the pointed fanlights](https://www.propertyindex.ro/uploads/2024/08/Grigore-Cobalcescu-17-9.jpg) match the right-angled recess between vertices 3, 4 and 5, counted from zero. The gate and the wooden platform on the right also appear in [kaartcam's January 2019 approach](https://www.mapillary.com/app/?pKey=487564019222462&focus=photo) on Mapillary, CC BY-SA 4.0.

[No. 19](https://www.propertyindex.ro/residential/grigore-cobalcescu-19) is [w1478732490](https://www.openstreetmap.org/way/1478732490). [The near corner](https://www.propertyindex.ro/uploads/2024/08/Grigore-Cobalcescu-19-1.jpg) has the same green boundary to the east. [Looking directly at the street face](https://www.propertyindex.ro/uploads/2024/08/Grigore-Cobalcescu-19-2.jpg) shows three cream loggia surrounds immediately beside the small pediment and dark timber opening at [No. 21](https://www.propertyindex.ro/uploads/2024/08/Grigore-Cobalcescu-21-3.jpg). This puts the brick facade along the 7.52 m street edge from vertex 5 to vertex 0. A [previous observation](https://www.mapillary.com/app/?pKey=1531508253848249&focus=photo) of a yellow surface does not show the present brick frontage. The ledger entry has been replaced in place.

The Property INDEX street and courtyard frames in the comparison were taken on 28 July 2024 according to their embedded capture timestamps. Samples use the median per channel, origin at upper left, end pixel excluded.

| Wall | Image | x | y | sRGB |
| --- | --- | --- | --- | --- |
| Blue render below the left sash | 17-7, 1024 × 768 | 196–309 | 621–680 | `#96cef6` |
| Pier between first upper window and balcony | 19-2, 856 × 768 | 384–425 | 384–441 | `#df9a5e` |

The two surfaces are under different daylight, shade at 17 and warm sun at 19. These are photographic observations. A single reading cannot establish a manufacturer's paint colour or the state of concealed walls. There is **one additional sampled ID and one corrected ID**.

## Model limits and checks

Both original L-shaped outer rings remain unmodified. Each dedicated model independently declines changed geometry, explicit uses, colour, new roof or height data. Each uses the terrain datum at the footprint. Heights and details were estimated from the openings and the OSM edge lengths. They are local visual parameters.

* At 17 the roof reaches about 9.4 m. The porch floor is about 1.47 m above grade. The model adds basement lights, a circular attic window, a folded roof, stepped sills, fanlights, leadwork and translucent glass. The two court faces receive the blue finish. Trees, paving, fence position and stair dimensions are approximate. The pedestrian opening beside the gate remains clear for the visitor. The wooden platform and movable garden equipment are omitted.
* At 19 the ground level and three upper tiers reach a terrace at about 14.72 m, with a partial parapet above. The apertures cut 1.12 m into the street face, with a continuous structural base below. The model uses procedural running bond, dark rails, corner windows and projecting sills. The east flank, gate and parapet lengths are simplified. The unobserved rear uses the same material for continuity. There is no separate colour observation for that side.

`node --test game/dev/cobalcescu-yard.test.mjs game/dev/cismigiu-courts.test.mjs` checks cache reuse, neighbouring members, footprint guards, accessibility at the gate, solid ground-level geometry, and ray depths inside the openings. The two houses and shared yard use 5,930 triangles across five material batches.

The separate pedestrian test at the Sfântul Constantin gate exercises the real walker from both sides. Its oriented panels formerly carried a segment-only collision flag without endpoints. The walker now resolves them as boxes and the test checks finite movement and stopping distance.
