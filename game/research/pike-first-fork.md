# Pike Street at First Avenue

The [Economy Market view](https://www.mapillary.com/app/?pKey=1492668011462360)
and the [view across First Avenue](https://www.mapillary.com/app/?pKey=1066654674400622)
on 10 April 2024 show continuous red paving across the fork. The gray setts
begin at the descent alongside Economy Market. The [information canopy
view](https://www.mapillary.com/app/?pKey=3058345657828900) on 16 March 2022
shows the separate concrete walk and railing behind the brick.

The game uses the two street centrelines
[8071901](https://www.openstreetmap.org/way/8071901) and
[1027523808](https://www.openstreetmap.org/way/1027523808). The latter maps
paving stones without specifying their colour. The [two brick](https://www.openstreetmap.org/way/550806360)
[footways](https://www.openstreetmap.org/way/1151100351) cross them at
local (−25.4, 17.8) and (−19.4, 26.3). The straight edge between these
points approximates the limit of the continuous brick beside the canopy.
The street planner clips the infill to the exposed gap and gives it the
same height as the adjoining paving. Lane widths and markings stay unchanged.

The [lower ramp](https://www.openstreetmap.org/way/52563652) already follows
the surveyed descent in `pike-place-lower.js`. The ordinary street renderer
had also drawn this way across the top of the cut, about 3.6 m above the
walkable floor near the foot of the ramp. Only the surveyed floor now renders
there. The OSM record and the ramp path remain intact.

Recheck with `node --test game/dev/pike-streets.test.mjs`. From local
(−10, 14) look along 237° and from (−17, 27) look back along 343°. From
(−20.6, 27.1) look down the ramp along 237° toward the theatre.
