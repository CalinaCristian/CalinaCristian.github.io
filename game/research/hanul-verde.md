# Lower Șelari and the site of Hanul Verde

The pedestrian space at [the south end of Șelari](https://www.openstreetmap.org/way/23489632) runs between Strada Franceză and Strada Halelor. The prepared data contains four small `building=yes` ways from [one OSM survey](https://www.openstreetmap.org/changeset/65792475). None has a mapped height, floor count or name. The generic Old Town renderer assigned them four, two, five and two floors respectively. This put walls, roofs, lamps and collision obstacles in an open forecourt.

## Site identification

[Ruinele Hanului Verde](https://www.openstreetmap.org/node/6163869655) lies inside [the first L-shaped outline](https://www.openstreetmap.org/way/658253593). [The second](https://www.openstreetmap.org/way/658253594) and [third](https://www.openstreetmap.org/way/658253595) follow the same line. The [account of the museum excavations](https://www.cotidianul.ro/cercetari-arheologice-la-hanul-verde-din-bucuresti/) describes the western wing, including three transverse wall fragments, at this end of Șelari. The [Bucharest Municipal Museum study by Camelia Ene, PDF page 6](https://bmim.muzeulbucurestiului.ro/fisiere/14-Bucuresti-Materiale-de-Istorie-si-Muzeografie-XIV-2000_196.pdf#page=6) dates the replacement Potcoava block to 1934.

The alignment is consistent with the excavations. Assigning a particular historic wall to each polygon would need a georeferenced survey. The [northern rectangle](https://www.openstreetmap.org/way/658253592) has no confirmed archaeological identity. Its treatment rests on street photography.

## Visible features

The [pub node](https://www.openstreetmap.org/node/1416623901) identifies outdoor seating at 52 Strada Franceză within [the existing block](https://www.openstreetmap.org/relation/19817073). Mapillary views bracket the forecourt from both ends.

- [mrey, August 2019](https://www.mapillary.com/app/?pKey=976458903173988&focus=photo) shows the pub lettering, open-sided dark awning with a pale frame, terracotta pots and conifers.
- [osm1012, August 2019](https://www.mapillary.com/app/?pKey=3948216918590551&focus=photo) shows the northern end from Franceză, including the light parasol, pale chairs and paved pedestrian lane.
- [kaartcam, January 2019](https://www.mapillary.com/app/?pKey=469775784237832&focus=photo) and [SIMS, December 2022](https://www.mapillary.com/app/?pKey=132300549676923&focus=photo) show the riverside approach. The pub frontage and the bank opposite remain visible across the opening.

These observations support an open, paved space with terrace furniture. The canopy dimensions, layout, furniture count and colours are visual approximations of the photographed arrangement. Seasonal or later changes remain possible. The model uses original geometry and the existing pub sign. No images are bundled.

## Implementation and checks

The scene keeps the four rings in the OSM extract, signed geometry plan and ground painting. It removes the inferred above-ground volumes from display, the building layers on both maps, collision and festoon anchors. The adjacent building and all its parts stay in the normal renderer. The override depends on the original outlines, location, nearby POIs and absence of replacement geometry. Changed evidence returns the site to the standard renderer for review.

Run `node --test game/dev/old-town-hanul-verde.test.mjs` from the repository root. The test loads cached and regenerated geometry, checks neighbouring walls, paving, signage, terrace dimensions, solid props, the street and the open aisle through the canopy. For visual comparison in Old Town, look south from local (64, 159) at bearing 163° and north from (57, 192) at bearing 33°.
