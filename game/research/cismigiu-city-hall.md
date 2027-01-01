# City Hall across from Cișmigiu

The building at **47 Bulevardul Regina Elisabeta** is Primăria Municipiului București. The park looks south across the boulevard to its north façade. [OpenStreetMap way 198362240](https://www.openstreetmap.org/way/198362240) supplies the local 32-point footprint, the town hall use and five mapped levels. The stored building has no surveyed height. Its earlier generic level conversion gave a flat top at 16.8 m above the highest ground sample.

## Photographs and plan

* [Arthur Tintu, PMB, 2018 National Biennale of Architecture](https://www.uar-bna.ro/2018/proiecte/548/) includes a [frontal photographic composite](https://www.uar-bna.ro/s/bna2018/ver/6808a75f4cd8542f0de3d79a42ad2c3f6fd3347d/b18-prj-548-img-7146-large.jpg) and a [project board](https://www.uar-bna.ro/s/bna2018/ver/06707be8e3eca7cddb28ff8d595cbd95b8b0fd5b/b18-prj-548-p1-full.jpg). The board dates the photography to October 2016 through January 2017. Tintu explains that he assembled a continuous elevation from several views. This is particularly useful for counting openings. It cannot establish viewing distance or lens angle for a single camera.
* [Hanna Derer, Diana Carstea and Gabriel Carstea, restoration project, 2018](https://www.uar-bna.ro/2018/proiecte/184/) describes Petre Antonescu’s building and the level sequence 2S+D+P+3+M. The [north elevation](https://www.uar-bna.ro/s/bna2018/ver/da15aa3e8dda62147b10a41e69356382e27e92ba/b18-prj-184-img-2213-large.jpg) supplies the proportional heights. The [first floor plan](https://www.uar-bna.ro/s/bna2018/ver/7aab743037fbeeaf5213b473aaeca91f5533ddfe/b18-prj-184-img-2215-large.jpg) shows four columns ahead of the recessed doors and the two open courts flanking the inner hall. The [entrance photograph](https://www.uar-bna.ro/s/bna2018/ver/ca46706e1e9f8ebf31820bdb61844df8a5dd2d46/b18-prj-184-img-2212-large.jpg) shows the steps in the three arch profiles, paired transomed lights and deep eaves. The [corner photograph](https://www.uar-bna.ro/s/bna2018/ver/545c57653e05319154b868a27fe5fe720744cdae/b18-prj-184-cover-display.jpg) shows the blind niches continuing round the end pavilion. The page credits the project team without a separate photographer or capture date for these images.
* The existing reviewed stucco colour for this source is `#d8c9ae`. The lighter carved work, darker recesses, window reflections and roof colours are visual estimates. The module creates an original joinery and ornament atlas on a canvas. Photographs and drawings remain at the source websites.

## Scale and interpretation

The distance between the two outer corners of the park frontage is approximately 92.9 m. On a 1280-pixel rendering of the project elevation, the principal wall spans about 1186 pixels, or about 12.8 pixels per metre. The ground line lies near row 505, the wing eaves near row 245, the central eaves near row 168 and the roof crest near row 32. The model consequently places the lower eaves around 20.3 m, tower eaves at 26.22 m and short roof ridge at 37.1 m. The highest finials reach 38.86 m. All are proportions estimated from the published plate and the mapped frontage. They are unsuitable for survey use.

The north wall follows the three mapped spans of 34.2, 22.4 and 36.3 m and the two intervening steps. The plan draws a broader central projection than the way. The three arches retain the approximately 4.9 m spacing of the elevation and the two flanking single bays fit the remaining width of the mapped projection. The upper gallery is recessed by 3.15 m. The wing windows use five bays on each side, then a pair of openings flanking a blind niche under three attic lights on each end pavilion. The roof pitches, hidden returns, stone relief, gate lattice and glazing are simplified. The side streets reuse the observed opening types. Window counts on the long side returns and the unseen courtyard façades were not independently surveyed.

The plinth and single collision polygon retain the complete source ring. The roof height sets the upper collision limit. The generic backdrop registers this ID once as a replacement. A changed footprint, height, roof, use or part breakdown falls back to the shared building path. The gallery is visible from outside the park railings. The interior and basement levels are outside this visit.

## Cross-visit placement

Old Town and Cișmigiu share the same model. Both packs contain way
`198362240` with the same ordered corners and different local origins.
The two footprint checks account for decimetre rounding in each projection.
The building uses each scene’s terrain datum, so the relative height to the
finials stays 38.86 m even when the ground elevations differ.

## Boulevard

[Regina Elisabeta, way 39725274 version 40](https://www.openstreetmap.org/way/39725274/history/40)
has four lanes, parking prohibited on both sides and no shoulder.
The [park walk](https://www.openstreetmap.org/way/812566691) and
[town hall walk](https://www.openstreetmap.org/way/895736934) are about 11 m
apart near the loggia. The projected portico comes within 5.36 m of the
carriageway centre. Both visits use an estimated 10.2 m carriageway and
kerbed edges to keep the road clear of the stonework. The paths, junctions
and lane count retain their OSM geometry. The painted lines do not describe
bus or taxi access restrictions.

## Verification

Run `node --test game/dev/cismigiu-city-hall.test.mjs` to check reservation, a single source collider, both batches, all three loggia openings, the four columns and relative roof heights. The test casts rays from the park side into the iron gates and up into the recess behind the arches.
