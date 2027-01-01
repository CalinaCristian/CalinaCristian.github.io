# Casa Olimpică and Muzeul Sportului

The Arcul de Triumf visit uses the OSM parts of [way 162545079](https://www.openstreetmap.org/way/162545079) on Alexandru Constantinescu. The photographs document the street frontage and the concave public entrance. The roof, rear rooms and unobserved sides retain the existing model.

## Street evidence

- [Mapillary 244885290759152](https://www.mapillary.com/app/?pKey=244885290759152&focus=photo) and [the adjacent view](https://www.mapillary.com/app/?pKey=290507995958808&focus=photo) show a narrow light pier between the tennis enclosure and dark green-blue glazing. The two endpoints of the OSM street edge of `w1480159853` are 1.43 m apart in the local extract. The glazing is `w1480159852`. Horizontal joints cross the white face of `w1480159856` above the glass. Both images are by kaartcam, January 2019.
- [Mapillary 616204679288934](https://www.mapillary.com/app/?pKey=616204679288934&focus=photo) shows how the white panel courses turn toward the curved entrance. It also places the museum name above the colonnade, clear of the glass. Photograph by kaartcam, January 2019.
- [The COSR headquarters photo](https://www.cosr.ro/img/75b16fb4-8fb2-41da-8b52-3af9c454d19f/sediu-cosr1920.jpg) shows the concave panel grid, central badge, two lines of blue capitals and pale cylindrical columns under the overhang. [Mapillary 354250529379194](https://www.mapillary.com/app/?pKey=354250529379194&focus=photo), by rsandu in June 2018, shows the dark joints between entrance panes and the setback behind the columns. The entrance uses the existing ground-floor glazing `w1480159851`, intermediate band `w1480159855`, upper walls `w1480159861` and cap `w1480159862`.

The three survey sources for these parts are `spot-survey-frontage.json`, `spot-survey-arc-extended.json` and the existing OSM material tags. Colours, pane spacing, column positions, lettering and joint sizes are estimates. Eight courses run up the upper wall. The simplified lettering and badge use the same filtered surface as the panel joints. The glass, frames and twelve round posts use geometry. The model does not reproduce the museum interior.

## Forecourt

[Mapillary 465747344496914](https://www.mapillary.com/app/?pKey=465747344496914&focus=photo) shows grey-brown stone setts around a circular tree bed. [Mapillary 354250529379194](https://www.mapillary.com/app/?pKey=354250529379194&focus=photo) shows the light strip at the base of the columns. Both photographs are by rsandu, June 2018. The inner edge follows the 13 vertices along the curved side of [the 10 cm platform](https://www.openstreetmap.org/way/1480159863). The outer boundary and the tree wells around the existing trunks are estimates. The paving uses the terrain shader’s staggered setts, a simplification of the radial pattern.

The local terrain approaches within 4 cm of the platform top, with a 3.4 m transition beyond the 2 m strip along each side. The road and sidewalk remain outside this area. The ground colour and grade change at scene construction after the original OSM volumes are resolved. This adds no separate paving mesh.

## Verification

The scene matches both endpoints and both height limits of each of 54 wall quads. If a required part no longer matches, the full automatic façade and its sign remain. Otherwise only those triangles are removed before automatic window processing. The scene reuses the source geometry cache, roof, surveyed colours and building collisions. The added columns have individual collision circles.

Run `node --test game/dev/arcul-cosr.test.mjs` for cold and cached visits, ray checks through both storefront and cladding, geometry limits and the changed-source fallback. At 13:00 in clear summer weather, face the west pier from local (−188, −159) toward (−181, −172) or look at the curved entrance from (−149, −159) toward (−149, −178). Check that no sash windows, isolated cornices or floating cream sign remain over the corrected surfaces.
