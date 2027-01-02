# School on Strada Gheorghe Brătianu 54 and the yard west of Alexandrina

The [school elevations](../src/spots/scenes/arcul-school.js) use three separate [OpenStreetMap](https://www.openstreetmap.org/copyright) outlines. Each keeps its existing level count, height, local terrain datum and solid collision boundary. The [scene builder](../src/spots/scenes/arcul-homes.js) checks the source geometry and tags before replacing a generic building. The [tests](../dev/arcul-homes.test.mjs) also check the recesses, steps on sloping ground and three roof sections.

## Two school wings

The [CNCR profile](https://cncr.ro/shkolyi.html), published 20 February 2019, shows the [west elevation](https://cncr.ro/assets/images/school.jpg). The photograph itself is undated. Compare [58991](https://catalogbucuresti.info/img/19184/58991.jpg) and [58992](https://catalogbucuresti.info/img/19184/58992.jpg), taken by Monica Buică on 4 January 2022 for ARCEN / Catalog București. Inventory 19184 places the pin at 44.464045, 26.082189 and specifies the principal building on a parcel with four buildings. Both school finishes were [previously surveyed](spot-survey-arc-return.json).

* [w1077209818](https://www.openstreetmap.org/way/1077209818) has two rows of wide windows with transoms. Red piers and white panels break up the yellow wall above the red base. At the southern end three narrow axes have small basement windows below. The right edge of the photograph shows the stepped entrance with an arch and crossed white ornaments. Its depth, step count, exact location along this wall and openings concealed by trees are estimates. The stairs start at the pavement beside the door. The door is closed.
* [w1077209819](https://www.openstreetmap.org/way/1077209819) is the L-shaped northwest return. The upper wall, red fascia and pale trim are visible at the turn. A [view of the site from above](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/12718/19/189697/300128) shows the window rhythm along its western side. The repeated lower bays and concealed ends of both wings are simplified.

ARCEN records a ground floor and one upper floor, 8 m and a pitched roof for the principal building. The renderer retains its existing 7.2 m estimate for each two-level outline. The [continuation south](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/12718/19/189698/300128) shows a pale roof over the long wing. The model uses a red fascia, a pale flat top on the principal and a grey top on the return. The exact pitch, ridge and difference in height at the junction are unresolved.

## Detached outbuilding

[w1077209822](https://www.openstreetmap.org/way/1077209822) is the narrow, roughly 30 × 9.6 m outline west of Alexandrina 11. In the upper left of the [5 September 2025 oblique view](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/12718/19/189697/300129), a thin light face is exposed beneath two separate eaves. The longer light building further south on the same tile is the already surveyed w1077209820. The [20 May 2025 view](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/22869/19/189697/300129) separates the small pale projection at the southern end from the west wall and confirms the three roof sections. Both views are Esri World Imagery Wayback, Vantor LG03 and GE01 respectively.

The [new wall observation](spot-survey-arcul24.json) uses the southern exposed patch beneath the grey eave. Pixel rectangles below start at the top left of the unscaled tiles and exclude the right and lower bounds. Values are channel medians under the lighting in the images.

| View | Patch in pixels | Colour | Surface |
|---|---|---|---|
| 12718 | (68,126)–(71,131) | #f7f6ea | West wall, southern section |
| 12718 | (56,83)–(60,87) | #f9eadb | Warmer light beneath the red eave |
| 22869 | (57,31)–(74,44) | #596865 | Northern roof |
| 22869 | (68,70)–(79,90) | #af5545 | Middle roof |
| 22869 | (76,124)–(88,136) | #6a6b66 | Southern roof |

Highlights approach clipping. The wall evidence supports a light off-white appearance only. The model keeps the 4 m top and divides the roof at approximately 36% and 73% of its length from the north. Two small dark breaks on the west face suggest openings. Their dimensions and positions are estimates. Trees hide most of the wall. Other elevations remain plain.

## Still unresolved

Shadows and tree crowns obscure the sports hall w1077209823 and connector w1077209824. For w1077209821 and w1077209825 the narrow edges cannot be reliably separated from the paved ground. ARCEN photographs of [Alexandrina 9](https://catalogbucuresti.info/img/8579/29554.jpg) and [Alexandrina 11](https://catalogbucuresti.info/img/8583/29566.jpg) do not resolve those walls. All four remain unscored. The [divided property at Șonțu 5 and 7](arc-homes.md), w384221086, already has two distinct finishes within one outline and stays outside the single-colour count.
