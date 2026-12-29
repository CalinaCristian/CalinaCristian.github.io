# The south side of Lipscani, numbers 24–28

These elevations cover the turn onto Smârdan, the bank of balconies next
door and the narrow frontage before Diverta. All three retain the source
footprints, heights and collision rings in the Old Town visit. The
[height notes](smardan-streets.md) explain the inventory estimates and
the displaced survey pin at 28.

## Evidence by address

The ARCEN photographs below are by **Mădălina Bold**, taken on 8 March
2020 for [Catalog București](https://catalogbucuresti.info/). Antonia
Flueraș prepared the records for 24 and 26 on 25 February 2021.

* **[Lipscani 24](https://www.openstreetmap.org/way/1560544918)**.
  [The junction](https://catalogbucuresti.info/img/14538/46500.jpg)
  shows a curved corner entrance, a round-headed window beneath a
  rectangular one, a decorated frieze and a dormer. [The Lipscani
  view](https://catalogbucuresti.info/img/14538/46499.jpg) shows the
  long iron balcony spanning three arches. The [Smârdan
  side](https://catalogbucuresti.info/img/14538/46502.jpg) has a
  shorter balcony on the middle bay and a separate end bay. The
  [2019 upper-storey view](https://www.mapillary.com/app/?pKey=872458206643685&focus=photo)
  and [street view](https://www.mapillary.com/app/?pKey=170667234961802&focus=photo)
  by Mapillary contributor **rsandu** also show the ochre and cream
  contrast, cornice and timber door. The decorative relief is original
  simplified artwork.
* **[Lipscani 26](https://www.openstreetmap.org/way/1560544913)**.
  [The view toward the corner](https://catalogbucuresti.info/img/14537/46496.jpg)
  and [the paired balconies](https://catalogbucuresti.info/img/14537/46497.jpg)
  show a flatter, pale facade. Two sets of three tall openings
  flank a wider strip of banded plaster. Each has a bowed balcony at
  the upper arch. A narrow seventh bay is visible at the left in
  [the wider view](https://catalogbucuresti.info/img/14537/46498.jpg).
  Small roof windows sit in a sloping metal face.
* **[Lipscani 28](https://www.openstreetmap.org/way/1560544909)**.
  [ARCEN 14536](https://catalogbucuresti.info/img/14536/46495.jpg)
  and the later [Property INDEX photograph](https://www.propertyindex.ro/uploads/2024/08/Lipscani-28-03.jpg)
  agree on the projecting balcony with a light cover, trailing plants,
  three moulded upper openings and the raised centre of the parapet.
  The Property INDEX path indicates an August 2024 upload. The capture
  date is unknown. The adjacent liquor shop occupies a gap between
  the mapped outlines. Its map point and existing in-game representation
  remain separate from the restaurant.

## Scope and checks

The 12, 12 and 10 m inventory heights are estimates. Depths of the
balconies, joinery, ornamental patterns, window spacing, roof slopes,
plant cover and tints are reconstructed. The upper street elevations
and corner entrance are modelled in relief. The ground-floor interiors
and the backs of the buildings remain illustrative. Existing name
boards for the hostel, restaurant and corner business move only while
their OSM points lie in the corresponding outline. No photographs
are distributed in the game.

The [scene module](../src/spots/scenes/lipscani-corner.js) fits the
final cached solids. It replaces generic trim on these three outlines
with two static meshes totalling 6,066 triangles. A matched 1366 × 768
daylight game view at the corner submitted 1,420,766 triangles and 271
draw calls, up from 1,415,328 triangles and 269 calls. These counts
describe that view only. Frame rate depends on the device.

The [regression checks](../dev/lipscani-corner.test.mjs) cover future
OSM changes, cache reuse, sign heights, unobstructed shop views and the
geometry budget. The same junction exposed a 57 cm discrepancy at
Smârdan 19 between early trim placement and the final terrain. The
visit now settles the ground before fitting the adjoining street.
