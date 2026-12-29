# Former wood silo at 1318 Western Avenue

The Pike Place visit omits the upright cylinder at [OSM way 232079818](https://www.openstreetmap.org/way/232079818)
near 47.60691, −122.33955. The local 16-sided outline spans about 9.5 m around scene position (24, 229).
Its 8 m model height was a fallback for an unmeasured building.

## Evidence

Farallon Consulting’s 11 May 2023 [Seattle Steam Parcel investigation, section 2, PDF page 10](https://apps.ecology.wa.gov/cleanupsearch/document/125768#page=10)
identifies the receiving building and exterior silo and dates decommissioning to 2021.
[The site plan](https://apps.ecology.wa.gov/cleanupsearch/document/125768#page=38) places the silo beside the southeast end
of the rectangular building. Decommissioning alone leaves the question of the cylinder’s physical presence open.

On 28 February 2026, Mapillary contributor LowestPotential photographed this frontage from
[about 25 m south](https://www.mapillary.com/app/?pKey=1245404957657234&focus=photo) and
[about 17 m southwest](https://www.mapillary.com/app/?pKey=1767562741048843&focus=photo).
In the right side of both panoramas the grey receiving building and the Harbor Steps tower bracket a low,
rectangular fenced bay. There is clear space over the bay where the round tank would rise. These views support
removing the above-ground model. They establish neither a demolition date nor the state of any buried structures.
No wall colour is assigned to the silo.

## Scene scope and verification

Only Pike Place sets `retiredSourceIds`. Both source datasets retain the outline. Its native identity still masks
the duplicate Seattle backdrop geometry and collision. Both ground painters omit the silhouette. The native
building planner retains the isolated volume in its cache signature and skips its walls, roof and collision
together when emitting the scene. This requires an isolated volume with no shared building assembly.

`node --test game/dev/pike-retired-silo.test.mjs` loads the actual Pike scene and signed Seattle backdrop
with local assets, then passes the freshly computed native plan to the second load. It checks the cache hit,
source membership, both paint layers and the adjoining buildings `w140628794` and `w363197073`.
The test exercises a matching in-memory plan independently of the age of the native cache shipped in the scene JSON.
