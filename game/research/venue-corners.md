# Street heights at three Bucharest sites

These district overrides replace height estimates in four OSM footprints. The photographs show the number of visible floors. All dimensions in metres are estimates, and the district packs retain their original footprints. The Cișmigiu and Old Town visits share the last three estimates. The Old Town visit also follows the district's [AMCCRS](https://amccrs-pmb.ro/lista-imobile-2/) floor counts on Bărăției 50, Calea Moșilor 23, Baia de Fier 4 and Colței 2, 6, 14 and 22. Those seven use 3.2 m per above-ground floor including the roof allowance. The [visit cache test](../dev/spot-native-cache.test.mjs) checks the actual estimates against the district records.

| District and street | OSM footprint | Above-ground levels | Estimated top |
| --- | --- | ---: | ---: |
| Floreasca, Școala Floreasca 32 | [w472154307](https://www.openstreetmap.org/way/472154307) | 1 | 6.0 m |
| Romană background, Ion Brezoianu 54–56 | [w1453040668](https://www.openstreetmap.org/way/1453040668) | 7 | 22.4 m |
| Unirii background, Colței 23 | [w1069679921](https://www.openstreetmap.org/way/1069679921) | 9 | 26.1 m |
| Unirii background, Dimitrie Bolintineanu side | [w1069679922](https://www.openstreetmap.org/way/1069679922) | 8 | 23.2 m |

## Școala Floreasca 32

The [Property INDEX street view](https://www.propertyindex.ro/uploads/2025/12/Scoala-Floreasca-32-2.jpg) shows the narrow end beside the balconies of No. 34. The [angle from No. 30](https://www.propertyindex.ro/uploads/2025/12/Scoala-Floreasca-32-3.jpg) shows a single row of tall arches along the recessed side, below the same cornice. The tall blank wall behind the eaves belongs to the neighbouring block. The old 11.67 m profile allowed three levels. The replacement allows 5.2 m up to the eaves and 0.8 m for the shallow roof. A simple hip approximates the visible slopes. The ridge and rear roof joints are partly hidden.

## Ion Brezoianu 54–56

The [frontal photograph by Property INDEX](https://www.propertyindex.ro/uploads/2024/09/Ion-Brezoianu-54-56.jpg) shows six rows of windows in the middle of the façade above the darker entrance floor. The staggered balcony enclosures at either side can make the count difficult. The [view from below](https://www.propertyindex.ro/uploads/2024/05/Brezoianu-54-56-Patrimoniu-Arhitectural-Bucuresti-1.jpg) shows the continuous parapet and the much shorter No. 52bis at the right. Seven levels at an average of 3.2 m replace the 12.8 m estimate.

## Colței and Dimitrie Bolintineanu

The [Property INDEX view from Colței](https://www.propertyindex.ro/uploads/2024/07/Coltei-23-Patrimoniu-Arhitectural-Bucuresti-7.jpg) shows eight upper rows above the garage on the tall slab. The ochre two-storey house immediately to the left is [No. 21](https://www.propertyindex.ro/residential/coltei-21). The OSM address points are offset relative to these façades. Row 1206 of the [AMCCRS building list](https://amccrs-pmb.ro/lista-imobile-2/) records `S+P+8E` at Colței 23. The basement is below ground.

The [Property INDEX junction view](https://www.propertyindex.ro/uploads/2024/07/Coltei-23-Patrimoniu-Arhitectural-Bucuresti-5.jpg) shows the second footprint starting just beyond the blank wall with the narrow stair windows. Its entrance sits below six balcony tiers and a recessed upper storey. The side count comes from this photograph alone. The model uses 2.9 m per level on each side, following the district's apartment block convention. Both footprints previously stood at 12.8 m. The stepped height is retained, with the recessed upper storey simplified to the footprint below it.
