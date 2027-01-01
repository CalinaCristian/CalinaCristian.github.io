# Otopeni, Mărășești and the airport approach

## Where the 2014 outlines are now open ground

Both OpenStreetMap ways still return version 1 and only `building=yes`.
Their 2014 outlines coincide with roofs visible in the older imagery. The
[ground pass](../src/otopeni-ground.js) keeps the source records for the
audit. It suppresses only the unchanged estimated blocks, before extrusion
and collision generation. A change of tags, profile, use, footprint or
assembly invalidates each exception independently. The replacement areas
do not supply any wall-colour or height observation.

* [Way 303678263](https://www.openstreetmap.org/way/303678263/history),
  16 September 2014, 44.5695072° N, 26.0711531° E. A rusty pitched
  [roof in 2020](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/47568/19/189482/300112)
  crosses the south tile edge. In September 2025 continuous grass extends
  across the [north](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/12718/19/189482/300112)
  and [south](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/12718/19/189483/300112)
  parts of the site, ending at the curved road. The 11.6 m slab disappears
  and two rectangular gaps in the existing grass mask are filled.
* [Way 312547055](https://www.openstreetmap.org/way/312547055/history),
  13 November 2014, 44.5600153° N, 26.0705608° E. The dark hip behind
  the hotel spans the [west](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/47568/19/189502/300111)
  and [east](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/47568/19/189502/300112)
  tiles. By September 2025, painted bays extend across the
  [west half](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/12718/19/189502/300111)
  towards the [hotel drive](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/12718/19/189502/300112).
  The 14.4 m slab and its four estimated levels disappear. The model
  represents two facing rows within the old outline. Counts, setbacks
  and surface colour are approximate.

The [Esri catalogue](https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/identify?geometry=26.0711531%2C44.5695072&geometryType=esriGeometryPoint&sr=4326&mapExtent=26.0706%2C44.5690%2C26.0716%2C44.5700&imageDisplay=1024%2C680%2C96&returnGeometry=false&layers=all&tolerance=1&f=json)
lists the Vantor coverage as 5 September 2025, 0.34 m resolution with
8.47 m positional accuracy. Compare the surrounding drive, field and hotel
as well as the site centres. This is a visual interpretation for the game.
No exact demolition date or cadastral boundary is established.

### Independent check against later satellite data

Copernicus Sentinel-2 L2A, tile 35TMK from Element 84 Earth Search.
For each WGS84 centre above, project to EPSG 32635 and take the containing
10 m pixel of the red and near-infrared COGs. The table gives the stored
band values directly, in B04 / B08 order. Each scene ID links to the
asset metadata.

| Observation | Airport field | Hotel parking |
| --- | ---: | ---: |
| [29 June 2020](https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a/items/S2A_35TMK_20200629_1_L2A) | 1158 / 2702 | 742 / 1438 |
| [28 June 2026](https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a/items/S2C_35TMK_20260628_0_L2A) | 592 / 3035 | 1653 / 2207 |
| [13 August 2020](https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a/items/S2B_35TMK_20200813_1_L2A) | 1212 / 2360 | 714 / 1320 |
| [17 August 2026](https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a/items/S2C_35TMK_20260817_0_L2A) | 858 / 2281 | 1236 / 1948 |
| [22 August 2026](https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a/items/S2B_35TMK_20260822_0_L2A) | 931 / 2220 | 1271 / 1857 |

In June and August the airport pixel becomes greener relative to its red
reflectance. The hotel pixel becomes considerably brighter with a smaller
relative vegetation signal. Seasonal changes, mixed pixels and registration
error limit this check to broad land cover. The detailed evidence for
removing the two estimated blocks comes from the paired high-resolution
views above.

## Street elevations

The [fronts](../src/otopeni-dn1-front.js) use the two photographed edges.
The [heights](../src/building-review-otopeni-dn1.js) include the roof and
remain estimates. New explicit OSM dimensions take precedence.

* **312547041, Calea Bucureștilor 182.** [Mapillary, 21 January 2019](https://www.mapillary.com/app/?pKey=473960137170083&focus=photo)
  and [the approach past the neighbouring gate](https://www.mapillary.com/app/?pKey=486320695905271&focus=photo),
  both by kaartcam. The west wall has a small left window, door hood,
  tricolour and a red timber gable under grey metal. The hedge obscures
  the sill and lower door. One storey, around 3.1 m to the eaves and
  5.05 m overall, from the entry proportions and pitch of the gable.
* **545777384, north of the parking at 204.** The
  [operator's barrier view](https://bucharestairportparking.ro/photos/bariera-cctv-parcare-aeroport-otopeni.webp)
  and [aisle view](https://bucharestairportparking.ro/photos/parcare-aeroport-otopeni-bucharest-airport-hotel.webp)
  show a sheltered upper balcony and brown shutter below red trim.
  The green-framed pale screen and shrubs obscure most of the lower wall.
  The 8.5 m model allows 6.3 m for two tiers plus a grey hip. The
  [roof image](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/12718/19/189506/300111)
  shows joined sections. The game simplifies the ridge and omits the small
  dormer. Screen height and setback, rail spacing and shutter widths are
  estimates. Operator photos are undated.

## Relative roof scale

Compare the exposed wall bands and shadow lengths within the same capture,
using the [nearby reference heights](otopeni-dn1.md#scale-and-placement).
These support broad visual tiers. Foliage, relief displacement and
overhangs make any precise height or interior floor count uncertain.
Only 546176713 adds a [historic wall estimate](wall-survey-otopeni-marasesti.json).

* **546176713 and 546176744**, south of Mărășești. The [April oblique](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/47568/19/189511/300111)
  and [November view](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/4905/19/189511/300111)
  expose a narrow pale east return below the first red roof. Compare
  [near overhead](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/239/19/189511/300111)
  and [the later view](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/12718/19/189511/300111).
  The adjoining orange roof extends almost to the road. Both show short
  north shadows and low returns. Use one visual tier at 3.4 m each,
  with 1.6 m of rise on the narrow roof and 2 m on the stepped one.
  Colour of the orange-roofed house's walls remains unverified.
* **312546984**. [Silver hip and vents](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/4905/19/189510/300112)
  to the west of the red L. The [shallow west return](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/12718/19/189510/300112)
  suggests one visual tier at 3.2 m, plus 1.7 m of rise. The narrow
  pale strip may include trim so the wall colour stays open.
* **413592035**. The [warm west face](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/12718/19/189512/300111)
  below the intersecting grey pitches has two parallel opening bands.
  Compare the [chamfered north end](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/239/19/189512/300111)
  behind the lower cross ridge. A single hip approximates these roofs
  at 9.2 m overall, with 6.6 m for the two visible tiers.
