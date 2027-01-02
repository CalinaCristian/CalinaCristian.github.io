# Old Town façades along Slănic and Calea Victoriei

These details use the photographs in [the eastern survey](east16.md). They apply to the visit scene. The OSM outlines, heights, ownership of the surfaces, collisions and openings under the elevated links are unchanged. The dimensions of individual windows and mouldings are estimates.

## Spitalul Colțea

[Denisa Lungu’s photograph looking through the north link](https://catalogbucuresti.info/img/6944/24507.jpeg), taken for ARCEN on 11 November 2017, shows dark openings with curved heads between the supports on the left. The game repeats that paired arrangement along the 29.48 m exposed edge of [the long wing](https://www.openstreetmap.org/way/1474405989). Trees screen some bays. The four pairs and the spacing of joints follow the visible rhythm, with the count behind the trees uncertain.

In [kaartcam’s view of the car park](https://www.mapillary.com/app/?pKey=205308788085433&focus=photo) on 20 January 2019, the pale [projecting bay](https://www.openstreetmap.org/way/1474405991) behind the white car shows a central dark opening and angled sides. The model follows the three actual plan segments. Trees and parked cars obscure the edges of the opening and lower walls. The detailing on the chamfers is simplified.

At the [south link](https://catalogbucuresti.info/img/6944/24508.jpeg), Lungu’s photograph places a brown frame and two red courses between the roof of the glazed corridor and the pink clinic. The [landing](https://www.openstreetmap.org/way/1474384755) ends about 8 m above its own datum. The link rises to 9.2 m above the hospital datum. Its high window therefore sits on the hospital wall directly above the landing. The courses and lower wall are simplified. [The reverse approach](https://www.mapillary.com/app/?pKey=1943831142448652&focus=photo) confirms the position of the crossing.

The scene checks the lower spans and their exact matches on [the parent hospital](https://www.openstreetmap.org/relation/2184619) before adding detail. The north and central runs finish at the first clear course above the joint to cover the partial generic window heads. Existing upper storeys, most of the courtyard grounds, paving, trees and vehicles remain approximate.

## Franceză corner

Mădălina Bold photographed [the Orient corner](https://catalogbucuresti.info/img/11127/37120.jpg) and [the wall from the other direction](https://catalogbucuresti.info/img/11127/37122.jpg) for ARCEN on 3 November 2019. The Calea Victoriei face of [the first part](https://www.openstreetmap.org/way/657430463) has seven tall, blind rectangles, a short horizontal row beneath them and a lighter patch across the lower panels. The blank end continues to the canopy across [the final narrow strip](https://www.openstreetmap.org/way/657430464). The relief follows the bend between those two edges. The enclosing relation has no additional facing.

The wall height uses the scene’s existing 8 m part estimate. Panel depths and the colours of the stained lower band are approximate. Plaster grain is generated locally using the same material as Doamnei. The shop beside the canopy, the ornate elevation around the corner, utility cabinets, pavement and chimney stacks are outside this detail.

## Checks

The focused tests in `game/dev/old-town-relief.test.mjs` check the visible relief with rays against the actual cached walls. They cover both passages, the number of blind panels, material reuse, unchanged inputs, and rejection of conflicting source geometry. A paired Chrome check used the same scene and camera transforms with just the two detail calls disabled for the original view. The hospital adds 958 triangles to its existing paint and glass meshes. The Franceză wall uses one 318-triangle mesh sharing the Doamnei material. Neither helper registers frame callbacks.
