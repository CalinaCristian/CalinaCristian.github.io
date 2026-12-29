# Domnița Anastasia and the corner with Ion Brezoianu

The same four OSM outlines appear in Old Town and Cișmigiu. The street
sequence matters because two ARCEN pins fall inside the outline east of
the house photographed. The January 2019 images looking toward
[the corner](https://www.mapillary.com/app/?pKey=378600416761234&focus=photo)
and [the three narrow frontages](https://www.mapillary.com/app/?pKey=868397297080213&focus=photo)
by **kaartcam** on Mapillary confirm the order by the arched openings,
the two stacked balconies, then the single balcony over Boarder's.

## Evidence

The photographs linked in this table are by **Magda Porcoțeanu** for
[ARCEN, Catalog București](https://catalogbucuresti.info/) on 17 February
2018. Heights are catalogue estimates, applied via
[shared-centre.js](../src/spots/shared-centre.js). The height includes
the pitched roof.

| Address and OSM outline | Height | Street features |
| --- | --- | --- |
| [Ion Brezoianu 8](https://www.openstreetmap.org/way/1151081659) | 6 m | [Corner balcony and crest](https://catalogbucuresti.info/img/2592/9070.jpeg), four upper openings facing Domnița Anastasia and [five facing Brezoianu](https://catalogbucuresti.info/img/2592/9071.jpeg), cream segmental heads and two larger ground-floor arches on Brezoianu. |
| [Domnița Anastasia 11](https://www.openstreetmap.org/way/1151081658) | 11 m | [Dark plaster, three bays, wine-red timber and two iron balconies](https://catalogbucuresti.info/img/2599/9102.jpeg). |
| [Domnița Anastasia 9](https://www.openstreetmap.org/way/1151081657) | 9 m | [Pale front with one iron balcony below the central ornament](https://catalogbucuresti.info/img/2606/9125.jpeg), three upper openings and dark brackets. |
| [Domnița Anastasia 7](https://www.openstreetmap.org/way/79427454) | 7 m | [Ten openings grouped in pairs over a carriage entrance and grilles](https://catalogbucuresti.info/img/2605/9120.jpeg), dark red panels under the windows and a carved frieze. |

## Reconstruction limits

The [relief](../src/spots/scenes/domnita-anastasia.js) follows the
original edges and cached ground datums. It preserves the two existing
shop floors. Window and arch proportions, tints, joinery, ornament and
rail patterns are approximations. The game uses its own shop displays.
No occupant names have been added based on historical photographs. The
chamfer follows the map even where the photo suggests a different
angle. The [smaller rear volume and shop](https://catalogbucuresti.info/img/2592/9072.jpeg)
at 8 lack a separate confirmed footprint in these extracts and retain
the shared envelope.

The block sits near the edge of both detailed visits. Six mapped road
segments use their existing coordinates and widths to carry the road
surface and kerbs to the junctions. Grassy edges and the grade at the
museum remain approximations in the outer terrain. No route, building
collision or source record changes.

[Regression checks](../dev/domnita-anastasia.test.mjs) cover both
visits, unchanged collision outlines, cache hits, open shop sightlines
and the geometry budget. The four fronts share two static meshes with
3,446 triangles total and hide beyond 190 m. The road surfaces use the
existing road renderer and have a separate cost.
