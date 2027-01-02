# Western Avenue SkyBridge at Pike Place

The [market directory](https://www.pikeplacemarket.org/ufaq/can-i-walk-to-the-seattle-waterfront/) identifies the covered route from the Main Arcade to the garage. The walking scene models its exterior. No new walking route or garage interior is implied.

## Survey

[Seattle Council file 120924, attachment B](https://clerk.seattle.gov/~public/fnote/120924.pdf#page=6) shows the exterior and the view along the deck. A low, horizontally ribbed pale green parapet has a deeper green inner face and rail. Above it is a clear sightline, with a short screen by the doors. The model keeps the open sightline and the screen's framing. The white soffit ribs, green steelwork, splayed lower trusses and concrete bent are conspicuous from the road.

[Attachment C](https://clerk.seattle.gov/~public/fnote/120924.pdf#page=7) puts two columns on the west side and specifies a combined footprint of five square feet. Assuming equal square sections gives 0.482 m per side. The permit area over the right of way covers only part of the span.

Two Mapillary photographs by LowestPotential, 28 February 2026, locate the posts and show the finishes. Measurements below refer to 2048 × 1024 equirectangular images and the walking scene's local metres, with east positive x and south positive z.

| View | Camera (x, z) | Heading | South post u | North post u |
| --- | --- | --- | --- | --- |
| [South](https://www.mapillary.com/app/?pKey=1709588220301621&focus=photo) | −141.96, −7.55 | 235.05° | 1385 | 1418 |
| [North](https://www.mapillary.com/app/?pKey=1675376380232842&focus=photo) | −155.53, −29.10 | 231.13° | 730 | 794 |

Each pixel column u gives a bearing of heading + 360° × (u / 2048 − 0.5). Intersecting rays with directions (sin bearing, −cos bearing) gives rough positions (−155.39, −14.84) and (−157.59, −18.21). The two views support the west curb. These are approximate camera measurements, with up to 2.9 m offsets from the nearest corresponding eave vertices. The geometry keeps the [OSM roof](https://www.openstreetmap.org/way/296789534) and uses sections through its vertex pairs (0,7), (1,6) and (2,5). The two legs line up with the trusses 13% and 87% along the middle section, with their bases separately grounded. The roof ring guard prevents a changed footprint from leaving old colliders in the street.

On the southern panorama the median of x in [1664,1717) and y in [285,294) is sRGB (196, 229, 208), #c4e5d0. This is an illuminated strip of the eastern parapet only. The northern view is shaded. Steel, interior wall, rail, underside and pier finishes are visual estimates.

## Limits and checks

The 10.45 m rise from the Western Avenue road datum to the deck approximates the Main Arcade elevation and the observed sightline. The roof underside sits 3.06 m above the deck, with a 1.1 m parapet. Truss depths, bay spacing and member sizes are estimates. The value clearM records the model's truss bearing relative to that street datum and cannot be used for vehicle clearance. The garage stair, entrance doors, glazing, neighboring buildings and grades require further work for a full match.

Run `node --test game/dev/pike-skybridge.test.mjs game/dev/pike-streets.test.mjs` to check the two pier colliders against their geometry, the lower parapet and upper sightlines, the changed-plan fallback and the surrounding streets. Sixteen matching 1536 × 864 walking-scene camera poses on high at 13:00 in clear weather showed unchanged draw-call counts and 4,194 additional rendered triangles per frame, including renderer passes. These observations do not measure FPS.
