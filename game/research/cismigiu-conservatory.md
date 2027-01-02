# Universitatea Națională de Muzică · Cișmigiu visit

[OSM way 753761847](https://www.openstreetmap.org/way/753761847) is the newer university wing along Strada Poiana Narciselor. [ARCEN 7414, Poiana Narciselor 4–6](https://catalogbucuresti.info/img/7414/26301.jpg) records the new wing as a teaching building at ground plus four floors. Monica Buică's inventory gives a photograph date of 19 October 2019. Its pin at approximately 44.439393 N, 26.091271 E falls inside this polygon, at local (5.65, −265.91). The [university's contact page](https://www.unmb.ro/despre-noi/contact/) identifies the institution. The street photo and mapped corner locate the entrance.

## Rendering

The photograph looks along the street from the corner with the blank brick return. From the left of the entrance one can count four rows of brown divided windows over the ground floor, with light concrete bands that widen below the windows. Several condensers sit just below the upper openings. The curtain wall under the silver canopy has paired doors at the left, steps in front, and small flags beside the jamb. The red brick turns a corner without the repeated sash windows in the original game model.

The scene adds these details on zero-based OSM edges 9–10, 10–11 and 11–0. The façade follows the small change in bearing at vertex 10. The narrow return terminates at (−18.2, −289.1), where the mapped edge of [way 232297325](https://www.openstreetmap.org/way/232297325) begins. The elevated grille, planting and sculpture beyond this corner are outside the rendered patch. [Mapillary contributor baditaflorin, 10 December 2014](https://www.mapillary.com/app/?pKey=522673232447542&focus=photo), CC BY-SA 4.0, shows the grille and plinth separately but does not resolve the height transition to the older building.

The render retains all five mapped levels. The packed envelope is 16.8 m high above datum. The ARCEN estimate of 16 m and pitched roof is useful context, but the oblique photograph does not resolve the roof behind the coping. Footprint, roof, collision and terrain data are unchanged. The façade enhancement is visual, with a shallow non-enterable entrance and steps. The local paving samples grade and stops short of the roadway.

Window spacing, the partly obscured eastern continuation, band depth, stair and canopy dimensions and the small folded flags are estimates. The flag devices and plaque lettering are omitted. The small procedural textures approximate brick courses and reflected light in the glass. They contain no original photo pixels. The building already has a wall observation and counts once.

## Checks

Run `node --test game/dev/cismigiu-conservatory.test.mjs game/dev/poiana-narciselor.test.mjs`. The guard checks the original polygon, level count and cached envelope. Camera rays probe the plain return, the four glazed upper rows, the concrete and the doors beneath the canopy. The standalone batch contains three static meshes and 2,976 triangles on the current map.
