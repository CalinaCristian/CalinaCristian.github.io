# Elias Hospital and the neighbouring depot

The [hospital’s annotated aerial](https://spitalul-elias.ro/wp-content/uploads/2018/02/elias20.jpg) on the [Elias Hospital site](https://spitalul-elias.ro/) shows the southern boundary of the campus at Bd. Mărăști 17. The 2018 upload identifies the buildings at that time. Trees obscure the lower walls, and a dark overlay outside the hospital grounds affects the depot. The estimates describe visible exterior finishes. The aerial cannot confirm later alterations or present use.

## Southern pavilion

[OSM way 162545085](https://www.openstreetmap.org/way/162545085) is the detached paediatrics and dermatology pavilion immediately east of the short grey-roofed link. The south elevation has a warm ivory frame, salmon spandrels, inset dark windows and a continuous glazed strip under a muted red hipped roof. The projecting southeast end has wider solid piers. The four storeys come from the source extract. Its usual 13.6 m estimated total includes a 2.1 m roof allowance. The ridge positions, twelve bays along the main face, four on the projecting end, window divisions and reveal depths are visual estimates. The less visible sides use the same pier spacing as the end.

## Depot

[OSM way 162545109](https://www.openstreetmap.org/way/162545109) follows the long diagonal hall southwest of the pavilion. The aerial labels it Crucea Roșie Depozit Central. Above a deep blue base, the pale grey wall has high openings, taller grouped windows and a central rust-red loading canopy. The shallow grey pitched roof follows the source ring. The 8 m default total, 2 m roof rise, band heights, canopy dimensions and opening intervals are estimates. The far wall and ends carry the plain cladding. The outline gives no separate heights for the end volumes, so the model keeps a continuous ridge.

Both replacements use the scene survey colours and the original terrain-relative collision volumes. The geometry test in `game/dev/arcul-elias.test.mjs` checks the two source IDs, roof projection, elevations, wall colours and fallback for changed outlines or explicit source heights.
