# Aviației Tower II, the Kinetic Flagship podium

[OSM w1289605671](https://www.openstreetmap.org/way/1289605671) in the Pipera driving scene is the L-shaped base by the access lane. It keeps the mapped nine-point outline, 6 m top, two levels, flat roof and shop node. The [clinic](https://www.kinetic.ro/locatii/flagship/) gives the address as Bd. Dimitrie Pompeiu 2E. [Raport de joc, October 2025, p. 25](https://www.frf.ro/wp-content/uploads/2025/12/59_FRF_RAPORT_DE_JOC_10_2025.pdf#page=25) identifies the ground-floor location.

## Photo check

* Iosif Popescu photographed the opening for [GOLAZO.ro](https://golazo.ro/regina-maria-kinetic-clinica-recuperare-bucuresti-investite-151921), published 10 October 2025. The [street photograph](<https://golazo.ro/storage/2025-10-09/199004/Kinetic-(2).JPG>) carries a 9 October 2025 capture date. The median of the cladding between the emblem and the letters in the 1200 by 800 original is RGB (161, 160, 159), or `#a1a09f`. Sample x=523..554, y=224..299 inclusive. The surface is in shade. This is a photographic tone rather than a calibrated specification for the construction material.
* From the west lane facing north-east, the low wall ends to the left. The recessed corner of [the earlier block w757263469](https://www.openstreetmap.org/way/757263469) is visible beyond and [w1289605666](https://www.openstreetmap.org/way/1289605666) is set back to the right. The mapped Kinetic shop point lies just inside the north end of the podium. These anchors distinguish the low frontage from the adjacent towers. The [aerial view](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/12718/19/189670/300166) is a plan check only. The opening gallery also shows a pool beneath glazing, but a precise roof cutout cannot be placed from those views.
* The [developer's description](https://www.aviatieitower.ro/ro/locatie/) predates the opening photographs. The earlier exclusions in [Pipera court](pipera-court.md) and [the earlier street survey](pipera18.md) still apply to the rendering. Only the opening photograph supports this wall colour.

## Extent and checks

The photographed section covers about 12.8 m from vertex 0 towards vertex 1. I estimated the spacing of the joints, the three dark panes, the projecting white K and the dark letters from the converging panel lines, the mapped height and a 24 mm lens. The cladding grid, fine red line pattern, garden grasses and two low lights are simplified. The panel and garden dimensions are estimates. Only this section of the west elevation is verified. The game uses the same base colour elsewhere on this footprint and keeps generic windows on the unseen part.

The normal clipping step keeps the service opening for [w1339943929](https://www.openstreetmap.org/way/1339943929). The new work stops at the clipped boundary and preserves the lintel. The existing road clearances and collider are unchanged. Guard tests cover the district data, measured height, cut and an altered footprint. Run `node --test game/dev/pipera-kinetic.test.mjs`.

For the comparison, look from (−410.68815, 1.77, 271.93491) towards (−407.14686, 3.58, 265.04309), with 53.13° vertical field of view at 1200 by 800. This camera reproduces the general oblique view. The adjacent apartment buildings remain approximate.
