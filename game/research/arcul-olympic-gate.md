# Tineretului sports centre gate beside Arcul de Triumf

[OSM way 1480168398](https://www.openstreetmap.org/way/1480168398) encloses the
three passages. The square towers sit on either side of the central opening.
The generic building previously placed residential windows down the supports.

## Court-side photographs

Both photographs are by rsandu, 2 December 2017, Mapillary,
[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

- The [northwest view](https://www.mapillary.com/app/?pKey=489395998871050&focus=photo)
  shows a smaller passage to the left, a recessed panel on each side of it,
  the stepped capitals, downpipe, ledges under the central beam and a paved apron.
- The [oblique view](https://www.mapillary.com/app/?pKey=1117474992082519&focus=photo)
  shows a blank end wall, narrow inset openings at the tops of the towers,
  shallow dark caps and the projecting eaves. The flags, bins and nearby
  advertising are outside this model. Their present arrangement is unknown.

## Map and model

The [builder](../src/spots/scenes/arcul-olympic-gate.js) checks the parent
and all fourteen parts together. Changes to the footprint or height profile
return the site to the standard renderer. The eleven solid parts carry
separate collision polygons at the mapped heights. The three 10 cm slabs
are ground finishes so a player can cross them on foot.

| OSM ways | Use |
|---|---|
| 1480168399, 1480168400 | Main piers, 8 m |
| 1480168402–1480168404 | Low return and outer supports, 4 m |
| 1480204940 | Lintel from 6.5 to 7 m |
| 1480168405, 1480168408, 1480168409 | Hipped spans starting at 7 m and 4 m |
| 1480168406, 1480168407 | Capped turrets up to 12 m |
| 1480168410–1480168412 | Paved openings |

The plaster tones are approximate. The photographs show cool winter shade.
The southwest return has no equivalent to the separate northeast part.
The trim closes that reveal visually. Cornice depths, the profile within each
mapped roof rise and the paving limits are estimates. Mapped trees stay in
place. The comparison uses a wider angle than the original photograph.

The [regression test](../dev/arcul-olympic-gate.test.mjs) walks the three
openings in 12.5 cm steps and casts rays through and above each passage.
