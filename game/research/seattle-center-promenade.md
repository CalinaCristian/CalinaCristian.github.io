# Chihuly promenade canopy

[OSM way 394260008](https://www.openstreetmap.org/way/394260008) follows the garden side of the walk between Chihuly and Pacific Science Center. The Chihuly extract in `research/osm/sea-spots/chihuly.json` records one level, layer 1, a glass roof and glass material. The scene keeps the 21 vertices and the extract's 4.3 m height. The source has no separately surveyed height tag.

Two October 23, 2025 panoramas by kevatwork on Mapillary establish the appearance and location.

* [From the western end, looking north](https://www.mapillary.com/app/?pKey=1156917005866604&focus=photo) the curved glass wall of Pacific Science Center is across the walk. Pale, translucent panels project out of the planting strip. Dark ribs with small metal tips run across them. Square posts are set back on the garden side.
* [From Sonic Bloom, looking north](https://www.mapillary.com/app/?pKey=1996141041220307&focus=photo) the cover continues past the entrance toward the Needle, leaving the broad plaza open.

The span runs 62.1 m east to west. The steel sections, blue tint, 36 panel divisions and 12 support stations are visual approximations. One station would obstruct [the garden footway](https://www.openstreetmap.org/way/511180797), so the model has 11 supports. Each post has one collider. The scene omits the generic roof and its perimeter posts. This cover contributes no wall colour observation.

## Galleries and the low connection to the Glasshouse

The [Galleries](https://www.openstreetmap.org/way/329416198) have one 24-vertex footprint. Its southern return faces the promenade. Its northeastern spur shares an edge with the [Glasshouse](https://www.openstreetmap.org/way/329416207). The game retains that outline, the source colour review and the walkway on Art Plaza. The earlier generic retail bays and upper windows were generated from `building=yes`. There is no OSM height on this hall.

* [Hinge Studio, design architect Kate Cudney](https://www.hingestudio.net/chihuly-garden-glass/), documents the reuse of the concrete structure and the planting, glazed walls and screens. [The glazed frontage](https://www.hingestudio.net/wp-content/uploads/2018/03/hingestudio_chihuly_7.jpg) and both panoramas above support dark glazing above a light plinth, silver mullions and taller steel members over low planting.
* The [entrance photograph](https://beautifulwashington.com/images/kingconty-museums-seattle/chihuly-garden-and-glass-216.jpg) places the Pacific Science Center across the walk to the left and the metal screen to the right when facing west. The doors face the end of [footway 1479310931](https://www.openstreetmap.org/way/1479310931). The canopy carries a lettered fascia, exposed framing and two supports. The exact projections, mullion spacings, screen details and colours remain estimates.
* [Jaga Climate Systems' installation view](https://www.constructionspecifier.com/wp-content/uploads/2013/02/FF_IMG_20120525_090224.jpg) in [The Construction Specifier](https://www.constructionspecifier.com/glass-art-displays-stay-visible-with-hidden-heating/) looks back from the Glasshouse toward the galleries. A white header and grille span a dark passage and a pair of grey-framed glazed doors. The gable remains glass above the connector. Both in-game exits to the garden and Art Plaza still work. The gallery interior is outside the playable exhibit, so the dark connection remains closed. The museum [lists its own bookstore and bar](https://www.chihulygardenandglass.com/newmap). Their interior fit-out and the less visible north and west elevations remain unverified.

### Height evidence

Project [USGS King County 2021 LiDAR](https://s3-us-west-2.amazonaws.com/usgs-lidar-public/WA_KingCo_1_2021/ept.json) levels 4–10 into the Seattle Center frame at 47.6205063, −122.3493043. Coordinates below are metres east and south. The visit origin is 40.5 m NAVD88. Unclassified returns over a building can include plants or equipment, so compare medians in multiple strips against the visible rooflines.

| Sample | x | z | Returns | Median elevation |
| --- | --- | --- | ---: | ---: |
| Plaza, ground class 2 | −72 to −67 | −24 to −3 | 161 | 42.53 m |
| Low connector, class 1 | −63 to −55 | −30 to −27 | 247 | 47.46 m |
| North slope, class 1 | −102 to −79 | −43 to −35 | 1,929 | 49.59 m |
| Crown, class 1 | −102 to −79 | −12 to −8 | 939 | 51.37 m |
| South entrance, class 1 | −77 to −73 | 35 to 37 | 90 | 49.19 m |

The fit uses a 47.45 m low connector, a shallow crown near 51.4 m and a 49.2 m entrance roof. Straight strips approximate the changing slope. Collision uses the higher end of each strip, with no extra walls between strips. The two partitions cover the original 2,578.88 m² without overlapping areas. Door proportions, the internal division and the height between samples are interpretations.

The [entry plaza](https://www.openstreetmap.org/relation/5914486) and [west promenade](https://www.openstreetmap.org/relation/5919013) are pedestrian multipolygons stored as closed lines. The scene fills only their local returns and follows the asphalt way over that paving. The [scrub bed](https://www.openstreetmap.org/way/394260001) occupies the gap between the gallery and the line of posts.
