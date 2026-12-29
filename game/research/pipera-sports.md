# Voința sports grounds, Pipera

The [club gallery](https://nastase-marica.ro/galerie/) identifies the layout
from both ends. In the [view looking south](https://nastase-marica.ro/wp-content/uploads/2023/03/88_n.jpeg) the blue seating of
the [north terrace](pipera-stand.md) is just below the camera. The clay,
shallow brown roof on the right, narrow white hall and open football ground
line up with the mapped lane. The [other end](https://nastase-marica.ro/wp-content/uploads/2023/03/87_n.jpeg) shows all three
halls in relation to the main stand. The photo dates and dimensions of the
covered structures are uncertain. The game depicts the configuration with
all three tennis covers installed, even in summer.

## Seating and clear ground

* [East stand](https://www.openstreetmap.org/way/1284446104). The
  [midfield photograph](https://nastase-marica.ro/wp-content/uploads/2023/03/283774703_342200538018386_4996219763544001215_n.jpg) shows banks of blue seats separated
  by pale steps, a central tunnel and [two pitch-side shelters](https://nastase-marica.ro/wp-content/uploads/2023/03/86_n.jpeg).
  Model nine rows of seats in each bank, a 3.26 m opening and a top rail
  at 4.6 m. The subdivisions, stairs and heights are estimates. Collisions
  stop at the stepped seating and shelters and leave the central aisle open.
  On the [aerial](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/56102/19/189671/300155) the area just west of the
  first row is a clear track. Four small detected crowns there conflict
  with both views. The renderer skips precisely the four aerial candidates
  and their colliders after generation, preserving real tree nodes.
* [West shelter](https://www.openstreetmap.org/way/1284446101). On the
  [western tile](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/56102/19/189669/300152) the low roof stops short
  of the clay, which agrees with the glimpse of a dark return at the
  right of the club photo. The pale bays, muted green trim, 3.8 m
  height and apron steps are approximations. There is too little of
  that wall visible to mark its colour as verified.
* [East edge of the northern courts](https://www.openstreetmap.org/way/1284446110).
  In [release 56102](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/56102/19/189669/300155),
  [12718](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/12718/19/189669/300155) and
  [22869](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/22869/19/189669/300155), the marked area between the
  clay and the parking lane reads as a flat paved apron. Preserve the
  four corners of the grandstand way as a walkable surface at 0.16 m.
  The presence of portable seating cannot be established.

## Roofs

* [Northern hall](https://www.openstreetmap.org/way/885503364). Use the
  complete building outline. The [pitch view](https://nastase-marica.ro/wp-content/uploads/2023/03/83_n.jpeg) and the view
  from the north show a white arch over a navy base. Model a 3.1 m skirt
  and a narrow arch rising to 10.8 m. The short end faces the clay.
* [Two](https://www.openstreetmap.org/way/885503366)
  [courts](https://www.openstreetmap.org/way/885503367) and
  [three](https://www.openstreetmap.org/way/885503368)
  [courts](https://www.openstreetmap.org/way/885503369)
  [further south](https://www.openstreetmap.org/way/885503370) align
  with the [paired](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/56102/19/189671/300153) and
  [triple](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/56102/19/189672/300153) covers. Use the four exterior
  OSM corners in each group. The 13.5 m ridges run across the courts.
  These seasonal structures remain sports props. They do not change
  the OSM building inventory. Courts stay in place beneath the covers.
  The skins enclose the play areas. Door leaves are decorative. Membrane
  seam spacing and doors are estimates. Collision follows the same arch
  sections as the visible surface.
* Open canopies at the [north](https://www.openstreetmap.org/way/885503358)
  and [south](https://www.openstreetmap.org/way/885503359) ends retain the
  packed 4.15 m clearance estimate and the native roof and post collision
  path. Use shallow gables with an estimated 7.1 m ridge and two rows
  of supports, following the [shelter interior](https://nastase-marica.ro/wp-content/uploads/2023/03/289309332_359541856284254_2535623232141806983_n.jpg) and
  [open end](https://nastase-marica.ro/wp-content/uploads/2023/03/241749804_181163467455428_5820714197162304617_n.jpg). The dark arrays on the south slopes follow
  the [north tile](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/56102/19/189670/300154) and
  [south tile](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/56102/19/189672/300154). Module count is schematic.
  The satellite releases and club gallery need not be contemporaneous.

All imagery is reference material. The installation uses static mesh batches.
Run `node --test game/dev/pipera-sports.test.mjs game/dev/pipera-stand.test.mjs`
to check the survey against the packed ways, clearance, mesh bounds and the
fallback for changed plans or new tags.
