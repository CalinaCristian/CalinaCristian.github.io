# Afluentului courtyard at Calea Plevnei

## Identifying the two footprints

In the ACTIV Property Services [Business Garden Bucharest gallery](https://www.spatii-de-birouri.ro/en/business-garden-bucharest), use [drone photograph 8](https://www.spatii-de-birouri.ro/uploads/spaii-birouri-de-nchiriat-n-business-garden-bucharest/business-garden-poza-drona-8.webp). The photograph is undated. At the left below the pedestrian crossing, follow Strada Afluentului away from Calea Plevnei. The small kiosk at the corner ([w1558619729](https://www.openstreetmap.org/way/1558619729)), the white car in the court and the long red roof to the rear ([w458458364](https://www.openstreetmap.org/way/458458364)) separate this group from the next street. The low red double bay is [w1453379409](https://www.openstreetmap.org/way/1453379409). Its narrow rear section extends towards the long building. The pale roof immediately beyond the bays is [w1453379408](https://www.openstreetmap.org/way/1453379408).

The corresponding north-up view is near the left edge of Esri World Imagery Wayback tile 19/189733/300106. Compare the [56102](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/56102/19/189733/300106) and [64001](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/64001/19/189733/300106) WV03 views from 2023 with [63116](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/63116/19/189733/300106) from 2025. In 64001 the small red roof at the street leads back to the short red return. The light roof immediately northeast shows a narrow parallel section ending at the notch. In 63116 the different view direction reveals the pale garage frame beside the yard. These checks establish adjacency and orientation. The images have different parallax, obstructions and lighting.

## Evidence limits

Coordinates are inclusive, from the top left of the original 1919 × 1372 WebP. Colours are median RGB values in the photograph. They include lighting and camera processing.

| Part | x | y | RGB | Use |
| --- | --- | --- | --- | --- |
| Rear upright of the double bay | 99–101 | 521–523 | 232, 233, 230 | One low-confidence point on the southwest elevation |
| Red roof | 75–89 | 497–503 | 138, 76, 90 | Main and adjoining short pitch |
| Pale roof | 12–29 | 493–509 | 204, 215, 224 | Main roof only |
| Narrow parallel section | 20–33 | 511–527 | 192, 203, 212 | Approximate strip tone including shadows along the seam |

The nine upright pixels range from 223–247, 220–245 and 221–246 in their respective channels. The patch is tiny. Mixed edges, compression and reflected light limit accuracy. The model applies it to the opaque southwest frame and gable only. Hidden surfaces keep their fallback finishes. No material or paint specification follows from this point. The broad pale strip at the edge of the neighbouring roof is also visible from above. It supplies **no** wall observation for w1453379408.

## In-game interpretation

- The paired dark bays and red ridge replace a two-storey hipped estimate. One visible tier, a ridge at 3.74 m, 2.79 m eaves, the return dropping to 2.50 m and 0.32 m recesses approximate the photograph. The recesses have dark backs to avoid implying an accessible interior. The smaller section has its own short pitch within the six mapped corners. Its openings are unclear and left out.
- The adjoining building keeps its 6.4 m style estimate. Its approximately 2 m wide southwest strip follows the notch. A 0.43 m drop conveys the break, whose exact vertical dimension is unknown. The dark mark on the larger roof does not identify a specific fixture. No vent was added. The unobstructed outer street walls keep their procedural treatment.
- Both structures retain their mapped outlines and collisions. The drawn triangles determine the roof contact heights. Changes to the outlines, explicit heights, storey or roof tags, assembly and passage data take precedence. The two cases are tested in [grozavesti-afluentului.test.mjs](../dev/grozavesti-afluentului.test.mjs).
