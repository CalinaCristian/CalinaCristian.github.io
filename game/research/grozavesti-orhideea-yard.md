# Orhideea service yard, Șoseaua Grozăvești and the university annex

All geometry uses the packed OSM ways. The source of each historical photograph in this review is Esri World Imagery Wayback. Dates below use the acquisition field `SRC_DATE` from the corresponding metadata layer. Review the two adjacent tiles as a pair, with west on the left and north up. The photographs are references only.

## Orhideea loading bay

Two circular red structures stand on either side of a low rectangular structure in the rear court at Calea Giulești 1–3. To locate the group follow the dark gabled roof south of the Brico Dépôt store to the edge of the trees. The two circles below it have separate dark radial lines and a small rectangular roof between them. They resemble tanks. Their contents and purpose are unverified.

| Acquisition and credit | West | East |
|---|---|---|
| 3 May 2017, DigitalGlobe WV03 | [300097](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/239/19/189731/300097) | [300098](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/239/19/189731/300098) |
| 19 February 2019, Maxar WV03 | [300097](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/6049/19/189731/300097) | [300098](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/6049/19/189731/300098) |
| 22 November 2020, Maxar WV03 | [300097](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/4905/19/189731/300097) | [300098](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/4905/19/189731/300098) |
| 30 June 2023, Maxar WV03 | [300097](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/56102/19/189731/300097) | [300098](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/56102/19/189731/300098) |
| 26 July 2023, Vantor WV03 | [300097](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/64001/19/189731/300097) | [300098](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/64001/19/189731/300098) |
| 5 September 2025, Vantor LG03 | [300097](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/63116/19/189731/300097) | [300098](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/63116/19/189731/300098) |

### Two historical partial wall observations

The November view displaces the two circular caps to the southwest relative to the bases. Both caps have pale surfaces with a dark radial mark. Beyond each rim is a deeper red crescent. The orientation of this exposed side matches the displacement on the much taller building to the north. The narrow crescents contract considerably at the other view angles. Only the upper northeast side of each shell is sampled. Coordinates are original tile pixels from the top left, inclusive. Channel medians round half up.

| Packed way | November 2020 tile | Selection | Median RGB | Render swatch |
|---|---|---|---|---|
| [West w1331454040](https://www.openstreetmap.org/way/1331454040) | 300097, bottom right | x 231–236, y 153–156, 24 pixels | 98.5, 20.5, 15 | `#63150f` |
| [East w1331454039](https://www.openstreetmap.org/way/1331454039) | 300098, left of lane | x 67–73, y 117–120, 28 pixels | 130.5, 54, 36.5 | `#833625` |

These small shaded areas do not establish daylight paint, current condition or a difference in paint specification. Both observations have limited colour accuracy due to shadow, compression, pixel mixing and the acquisition date. The surrounding paving, rectangular service room and red tops are excluded from the samples. The model extends each partial observation around the corresponding shell and uses separate estimated colours for the caps.

### Reconciling the outlines

All three OSM ways have the same approximate dimensions, 11.2 × 6.74 m, and explicit 3 m heights. The imagery repeatedly shows circles about 40–45 display pixels (roughly 9 m) across at the two ends. The middle roof is rectangular. To keep both visible circles inside the mapped outlines the model uses **6.57 m diameter bodies** centred on low rectangular pads. The diameter is constrained by OSM. Each roof has a shallow circular cap and a radial strip. The precise slope, pad, rim profiles and widths are modelling estimates.

The original OSM rectangle still defines collision and the 3 m top over its whole area. At the corners a player may reach this boundary before touching the curved wall. The pad makes this difference visible. Checks of both end views and the eastern road edge show that no rectangular shed face remains behind either round form.

The dark roof on [w247015174](https://www.openstreetmap.org/way/247015174) has a pale narrow strip near its centre. It is easiest to see in the 2017 and June 2023 eastern tiles. Its function is unknown. The model retains the 3 m height. **No wall observation** was made for this building.

### Loading area and vegetation

The 2017, July 2023 and September 2025 images show vehicles, stacks and paved lanes to the east and south of the service room. The game previously drew lawn and a group of trees through this area. The new ground mask covers the main hardstanding and stops at the tree line. It suppresses only raster grass. The kerb positions are estimates. No individual stack, parked vehicle or painted marking is treated as permanent.

The tree review excludes seven unlabelled aerial detections. All seven have the aerial bit set, no taxon and no recorded circumference. Each must also match its exact location, packed size and crown radius. Below are local X and Z in metres.

- **Along the warehouse shadow** are (156.9, −702.1), (161.2, −704.7), (168.0, −708.1).
- **Among the loading materials and vehicles** are (142.4, −712.4), (157.8, −720.9), (162.1, −721.7), (162.1, −746.5).

All six nearby detections at or beyond the tree line remain. No OSM tree node, planted row or area of mapped grass was removed. The exclusion occurs after placement to preserve the random stream for every other tree. Mesh and prop collider use the same exclusion set.

## Two separate roof checks

**[w314810189](https://www.openstreetmap.org/way/314810189)**, north of Cărămidarii de Sus. The blue north–south structure is separate from the broad white east–west roof. The [November 2020 view](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/4905/19/189742/300098) shows the ridge. The [June 2023 view](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/56102/19/189742/300098) and [September 2025 view](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/63116/19/189742/300098) show a short and a long panel group on the southern slope. Four and six dark panels approximate their subdivisions. They are not identified as solar panels or rooflights. The new shallow gable has an estimated 0.45 m rise within the existing 3.2 m height for one OSM level. No wall colour was taken from the adjacent blue building.

**[w191048842](https://www.openstreetmap.org/way/191048842)**, Politehnica campus, between the mapped JL and JD buildings. The [municipality’s land records, pp. 17–18](https://doc.pmb.ro/consiliu/sedinte/421/oz/9673.pdf#page=17) identify JL and JD separately. Their names and dimensions are not assigned to the smaller packed way. The [April 2020 Maxar WV02 oblique](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/48376/19/189748/300088) and the [November 2020 Maxar WV03 oblique](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/4905/19/189748/300088) show a much narrower exposed end than on the adjacent multi-storey wing. In the [western](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/64001/19/189748/300087) and [eastern](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/64001/19/189748/300088) July 2023 views and [western](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/63116/19/189748/300087) and [eastern](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/63116/19/189748/300088) September 2025 views, the lower roof runs from a darker red western section through a white strip to a larger peach section. The short projected end and small shadow support a low volume. The model replaces the 13.794 m apartment and shop fallback with one estimated 4.55 m tier, using a flat approximation of the three sections. Height, number of levels and exposed walls are uncertain. The thin white edge is insufficiently distinct from flashing or parked vehicles to use as a wall sample. **No wall observation** was added.

## Checks

`game/dev/grozavesti-orhideea-yard.test.mjs` checks the round mesh bounds and normals, source heights, rooftop clearances, campus roof coverage, changed-source fallbacks, exact detection signatures and limits of the pavement mask. The browser checks used the same 44 poses in both versions. The extra road-edge baseline restored the original two fallback colours in memory before applying the geometry changes. OSM rings and the single collision entry for each way are unchanged.
