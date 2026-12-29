# Block 110, Bulevardul Națiunile Unite

## What is mapped

Both the [west](https://www.openstreetmap.org/way/244021404) and [east](https://www.openstreetmap.org/way/53238150) outlines appear in the Old Town and Parliament extracts. The east outline is itself marked as a part. Its default apartment height used to fill the space above the gallery. One outline has an extra vertex on the internal join. Rounding creates a small overlap in Old Town and a small gap in Parliament when these envelopes are treated as two independent solids.

The five detailed rings tile the external perimeter in each extract. The [service gallery](https://www.openstreetmap.org/way/1473714483) is 4 m high. The [inner east](https://www.openstreetmap.org/way/1473714484) and [inner west](https://www.openstreetmap.org/way/1473714485) rise to 25 m. The [west](https://www.openstreetmap.org/way/1473714486) and [east](https://www.openstreetmap.org/way/1473714487) ends reach 22 m. They share a ground reference. The two envelopes retain their source identity on the collision bodies. On a change to the rings, shared vertices or height tags the [dedicated model](../src/spots/scenes/bloc-110.js) defers to the general renderer.

The [tests](../dev/bloc-110.test.mjs) compare the combined plan to the outer perimeter, cast rays at all five roofs, and check both scenes. The treatment runs before Old Town assigns fallback floor counts. Paving follows the facing edges of the [boulevard](https://www.openstreetmap.org/way/305920984), [Apolodor](https://www.openstreetmap.org/way/690300601), [Sfinții Apostoli](https://www.openstreetmap.org/way/23484595) and [rear lane](https://www.openstreetmap.org/way/23485337).

## What the cameras show

Mapillary contributor ovidiu_neagoe photographed the boulevard in October 2017. The [long view](https://www.mapillary.com/app/?pKey=165781528806407&focus=photo) shows vertical piers separating stacked balconies. A [corner view](https://www.mapillary.com/app/?pKey=2918911974987322&focus=photo) shows the coursed base and larger windows. The [Apolodor end](https://www.mapillary.com/app/?pKey=170524334976962&focus=photo) has curved glazing. A [closer frame](https://www.mapillary.com/app/?pKey=2756422658001859&focus=photo) by kaartcam in January 2019 shows burgundy framing near the pavement.

November 2017 photos by ovidiu_neagoe show the [blind return and wiring](https://www.mapillary.com/app/?pKey=495623628148587&focus=photo), [small corner windows](https://www.mapillary.com/app/?pKey=298773948404388&focus=photo), [rear balcony](https://www.mapillary.com/app/?pKey=242400511015947&focus=photo), [vent doors and high glazing](https://www.mapillary.com/app/?pKey=329969892140095&focus=photo) and [bars at the west end](https://www.mapillary.com/app/?pKey=1472268473116592&focus=photo).

The model keeps the mapped cream and grey finishes on the part cores. The lighter east and darker west wall panels use visual estimates #d8d0bd and #bfae9e. Window sizes and spacing, projections, blinds, balcony enclosure patterns, wiring and the unseen roof surface are approximate. The views are taken in the surrounding backdrop beyond the usual visitor walk. Street traffic, vegetation and current shop tenants cannot be established by those historical images.
