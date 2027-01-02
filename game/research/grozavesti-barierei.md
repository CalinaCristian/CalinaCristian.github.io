# The pale flank off Strada Barierei

[OSM w539570313](https://www.openstreetmap.org/way/539570313) is the narrow, approximately 18 × 5.7 m building behind the gate near [address node 14](https://www.openstreetmap.org/node/2889767595). The gate node is just outside its outline. The nearby addresses [12](https://www.openstreetmap.org/node/2889767592) and [16](https://www.openstreetmap.org/node/6944351022) fix the order along the street. No house number is placed on the model.

## Identifying the wall

In [Esri World Imagery Wayback, Vantor LG03, 5 September 2025](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/63116/19/189734/300108), find the narrow grey hip at lower left. Immediately below it is a pale, elongated surface, then the strip of vegetation before the next red roof. A silvery roof abuts the opposite side. The OSM corners project to approximately (37,154), (105,204), (90,226), (22,176) in this 256 × 256 tile. The last two points bound the southwest flank. The projected street node lies near (21,170).

[The reverse oblique, Maxar WV03, 22 November 2020](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/4905/19/189734/300108) hides this face under the displaced roof. [Vantor WV03, 26 July 2023](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/64001/19/189734/300108) exposes much less of it. The changing width, junction at the street end and boundary with vegetation identify the pale strip in the 2025 oblique as a wall below the eave. The slight image offsets do not change the OSM ring.

## Swatch and limits

From the top left of the 2025 tile use integer coordinates and inclusive ranges. For each y set `x = floor(55 + 1.41 × (y − 180))`. Two three-pixel bands sit within the flank away from the grey roof and foliage.

| y | Columns | Sample size | RGB median |
|---|---|---|---|
| 168–178 | x−4 to x−2 | 33 | 220, 217, 193 |
| 198–208 | x−6 to x−4 | 33 | 226, 224, 207 |

The pooled channel median is `#dfdfca`. This is a partial side, viewed from above at 0.34 m nominal source resolution. Street paint and individual openings cannot be verified. The renderer leaves this flank plain with a narrow eave trim and preserves the other faces. It adds a grey hip with an estimated rise of 1.14 m while keeping the previous **estimated** total of 6.40 m, existing level field and collision footprint. No measurement of construction height is implied. Nearby roofs with only thin edging or uncertain wall exposure remain unsampled.
