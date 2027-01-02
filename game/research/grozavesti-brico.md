# Grozăvești · Brico Dépôt link and the block on Ghercu

Two separate buildings appear in [ACTIV Property Services’ drone gallery for The Bridge 3](https://www.spatii-de-birouri.ro/en/bucharest-the-bridge-3). The capture dates are unpublished. The wall records in `wall-survey-brico-ghercu.json` describe small exposures. Colours are RGB medians from the linked images, with zero-based coordinates and exclusive right and bottom edges. Neither is a paint specification.

## Brico service yard

[OSM w1559923422](https://www.openstreetmap.org/way/1559923422) closes the north side of the forecourt. In [drone photo 4](https://www.spatii-de-birouri.ro/uploads/spaii-birouri-de-nchiriat-n-the-bridge-3/the-bridge-3-poza-drona-4.webp) look near (731, 374) on the 1919 × 1372 original, between the red roof of the western hall and the red-trimmed white shop. A tree covers the left half of the rose frontage. The exposed plaster just below the panel and left of the arch, (732, 373) to (739, 378), gives `#d9a3be`. The small dark roof fits the narrow strip between the two halls in [Vantor LG03, 5 September 2025](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/12718/19/189730/300098), along the lower edge of the tile and [immediately south](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/12718/19/189731/300098).

The model keeps the seven OSM vertices, 14 m total, two levels and gable. One mapped roof level accounts for the existing 2.6 m estimated rise. The south face uses four high dark vents and two openings. A framed pale panel omits the unreadable advertisement. The shade of the roof, openings, arch profile and panel dimensions are estimates. The projection of rose onto the other faces is uncertain. No change to the adjacent shop or hall.

The endpoint of [service road w1559923420](https://www.openstreetmap.org/way/1559923420) lies at the bend between edges 4 and 5. The arch spans the two existing wall cuts. The opening under the arc retains its rectangular clearance and flat soffit. Its width of 6 m and clear height of 3.1 m above the road come from the game's vehicle corridor estimates. The opening has no new collider.

## Strada Sergent Constantin Ghercu

[OSM w553088731](https://www.openstreetmap.org/way/553088731) is the 11.43 × 19 m block west of the former club and just south of [the seven-storey block](https://www.openstreetmap.org/way/553089031). In [drone photo 5](https://www.spatii-de-birouri.ro/uploads/spaii-birouri-de-nchiriat-n-the-bridge-3/the-bridge-3-poza-drona-5.webp), south is up. The orange-red ridge near (1660, 1266) is at the lower right beside a lower red metal roof, with paired roof lights, pale curved balcony fronts to the south and dark horizontal openings between tall grey returns to the east. The lower screen under the light beam on the street is consistent with [Mapillary contributor SIMS, 28 August 2025, CC BY-SA 4.0](https://www.mapillary.com/app/?pKey=1145430354112749&focus=photo). At 44.445082, 26.058071, look northwest through the trees to the left of the adjoining glazed wing. The street frontage is partly obscured.

Three Esri World Imagery Wayback views of the same parcel give complementary checks.

- [Maxar WV03, 22 November 2020](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/4905/19/189736/300093) shows the opposing east elevation under the gable, including the dark bands.
- [WV03, 26 July 2023](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/64001/19/189736/300093) gives a near-plan view of the roof. The broad cream strip is absent from this view, ruling out a similar horizontal surface.
- [Vantor LG03, 5 September 2025](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/12718/19/189736/300093) exposes the west flank, immediately to the left of the red roof. The rectangle (161, 125) to (166, 136) gives `#fbf5dd`. No value in that 5 × 11 pixel patch reaches 255. Adjacent areas clip in direct sun, so the brightness is especially uncertain. Four small dark marks fall in the direction of the parallax and are modeled as stacked openings.

In that last view the west face spans about 43 pixels sideways, comparable to the roughly 42–47 pixels of the seven-storey block to the north in the same image. The latter has a game estimate of 20.3 m from its OSM floor count. The new model takes 20.3 m for the eaves and adds 1.7 m to the ridge, replacing the previous 11.6 m flat extrusion. Both the seven-level interpretation and 22 m total are estimates. The building keeps its OSM perimeter and its collision roof follows that gable. The paired light patches use the roof planes. The gallery radii, exact number of openings and framing are approximations. The projection of the balconies is decorative. The vegetation remains in place.

### Address uncertainty

Sector 6 records include [the planning decision for Ghercu 12](https://primarie6.ro/primarie_sector6/sites/default/files/2021-11/78-2010%20Hotarare%20PUD%20Ghercu%20Constantin%2012.pdf#page=1), [permit 759 of 20 December 2017](https://primarie6.ro/primarie_sector6/sites/default/files/2021-10/RPT_Site-2017.pdf#page=2) and [permit 29 of 24 February 2026](https://www.primarie6.ro/primarie_sector6/sites/default/files/2026-03/AC%20februarie%202026.pdf#page=3). The mixed-use project includes a setback level. None of these documents establishes the correspondence of number 12 to this specific OSM outline. These records supply local context only. The game uses the oblique estimate and assigns no house number from them.

## Checks

`game/dev/grozavesti-brico.test.mjs` exercises the district pack, passage clearance, the joint between both halves of the arch, roof geometry, light positions and fallback when source outlines, measurements or passages change. The 18 matched camera pairs retained the same collider count, building-centre hit and draw-call count in each view. These comparisons cover geometry and rendering only.
