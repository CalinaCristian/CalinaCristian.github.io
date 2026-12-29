# Street elevations around Arcul de Triumf

[Catalog București](https://catalogbucuresti.info/) records different heights, materials and dates at individual addresses. We located each survey pin in the saved tourist extract and checked the street, corners and adjoining rooflines against the photographs. A single mapped outline sometimes contains several surveyed addresses. The numbered links lead to the ARCEN photographs. The notes in [the wall survey](spot-survey-arc-homes.json) give the colour observations and dates. Swatches refer to a photographed wall in the lighting shown.

## Street fronts and divided properties

[The scene builder](../src/spots/scenes/arcul-homes.js) uses the original OSM rings. A change of height across a ring also splits its solid. The split positions between observed wings are estimates. Widths, reveal depths, shutters, railings, roof angles, arrangement on hidden returns and the grain of the plaster are approximations. All heights below are in metres.

| OSM way | What the source supports | Local interpretation |
|---|---|---|
| w162545115 | [Kiseleff 55, vila 3](https://catalogbucuresti.info/img/11810/39178.jpg) | Three rows in 9 m, white belts, flat cornice, service line and ground shutters. |
| w496849738 | Mărăști 33, [street](https://catalogbucuresti.info/img/13125/42671.jpg) and [rear](https://catalogbucuresti.info/img/13126/42672.jpg) | A parapet and recessed loggia on the 7 m front, with a 9 m rear section. |
| w496849765 | Sănătescu 60, [north](https://catalogbucuresti.info/img/14776/47162.jpg) and [south](https://catalogbucuresti.info/img/15202/48301.jpg) | 7 m street end with three upper openings and 10 m rear under separate hips. |
| w389742094 | [Sănătescu 62](https://catalogbucuresti.info/img/14778/47165.jpg) | Exposed garage base below two rows, grey frame and pale brick panel. The card says 10 m. The renderer retains the two OSM levels and their existing height estimate of 7.2 m. |
| w384221127 | [Uruguay 13](https://catalogbucuresti.info/img/8282/28746.jpg) | 9 m including the upper row. Terracotta bays, recessed balcony and terrace railing. The partly exposed basement and ramp are omitted. |
| w501046937 | [Alexandrina 32](https://catalogbucuresti.info/img/8375/28968.jpg) | 6 m at the tower with paired windows and a planter. The lower wing with dormer and entry is estimated at 3.95 m. |
| w1157428528 | [Mărăști 8](https://catalogbucuresti.info/img/11314/37686.jpg) | Open sky over the abandoned shell, arch daylight and a low barrier. The tag supplies one level and the photograph shows the roof missing. |
| w580708746 | Sănătescu [54](https://catalogbucuresti.info/img/14619/46779.jpg), [annex](https://catalogbucuresti.info/img/15139/48149.jpg) and [56](https://catalogbucuresti.info/img/14699/46970.jpg) | Warm wall and portico at 6 m, 4 m return and pale 9 m section. |
| w384221086 | Șonțu [5](https://catalogbucuresti.info/img/19073/58716.jpg) and [7](https://catalogbucuresti.info/img/19074/58717.jpg) | Both 12 m. White to the south, cream to the north with a pink balcony. The stair notch divides the two fronts. |

The last two rows stay out of the single-colour count. Both have distinct finishes within one footprint. [Geometry tests](../dev/arcul-homes.test.mjs) check the area and interior of the combined solids, mapped levels, open roof, recessed openings and fallback to source tags.

## Clucerului court and the rear block on Mărăști

The [court survey](spot-survey-clucerului-court.json) identifies the visible wall, photographer and date for each outline. The archive shows the clinic and the lane end from the ground. The other six records use oblique views with visible walls. Paint estimates from those narrow surfaces carry more uncertainty, especially in shade. No unseen elevation has been checked. The windows on those sides, depths of setbacks, dormer sizes and landscaping are estimates. The model uses the surveyed total height in metres and simplifies partially buried levels.

| Archive view | OSM way | Height | Model and limits |
|---|---|---:|---|
| [Clucerului 82B](https://catalogbucuresti.info/img/12409/40752.jpg) | w162545102 | 8 | Two full rows and gabled dormers above the long balcony. |
| [Clucerului, narrow house](https://catalogbucuresti.info/img/12410/40753.jpg) | w162545125 | 10 | Flat roof and projecting entrance canopy. Trees obscure the lower floor. |
| [Clucerului 78B](https://catalogbucuresti.info/img/12411/40754.jpg) | w162545131 | 10 | Wraparound terraces, white parapets and a recessed upper floor in brown. |
| [Clucerului 82E](https://catalogbucuresti.info/img/12412/40755.jpg) | w497994453 | 10 | [Dental One Center](https://www.dentalonecenter.com/ro/contact/). Arched openings above tall windows, iron railings, inset pavilion, burgundy roofs and entrance steps. The garage and fence remain outside this model. |
| [Clucerului, lane end](https://catalogbucuresti.info/img/12413/40757.jpg) | w162545121 | 10 | Pale front beneath an orange roof. Two horizontal balcony rails face the lane. |
| [Clucerului, corner villa](https://catalogbucuresti.info/img/12414/40758.jpg) | w384221082 | 10 | Cream walls, arches, chamfered corner balconies and two dormers. The model simplifies the stepped roof. |
| [Clucerului, main house](https://catalogbucuresti.info/img/12415/40759.jpg) | w384221080 | 7 | Two rows with a dark belt. The plum roof belongs to the larger house. The nearby annex at ARCEN 12416 falls outside this outline. |
| [Mărăști 41, corp 2](https://catalogbucuresti.info/img/16633/51938.png) | w389741982 | 16 | The rear building has a broad window band and cooler upper storey. The roof pitch and concealed ground floor are estimates. |

## Nicolae Racotă

Bl. 76A at [Nicolae Racotă 8](https://www.openstreetmap.org/node/2390783031), w203592791, has a ground floor, ten upper floors and a technical floor according to [Sector 1, page 131, row 578](https://primariasector1.ro/wp-content/uploads/2025/06/proiect-modificare-hcl-modernizare-lifturi.pdf#page=131). [RIEVA](https://rieva.ro/cladire/14778-strada-nicolae-racota-8) estimates 31 m. We use that estimate for the main walls. The service enclosure above that height has an estimated position and size. [Realkom 5034](https://realkom.ro/anunt/vanzari-apartamente/realkom-agentie-imobiliara-1-mai-oferta-vanzare-apartament-3-camere-arcul-de-triumf/5034) shows long white-framed balcony enclosures, narrow stair vents and staggered coral panels at the entrance corner.

The courtyard photograph from that apartment shows cream returns and faded turquoise balcony strips on the stepped neighbouring footprint w488056483, [number 12–14](https://www.openstreetmap.org/node/2390778818). At least eight tiers are visible, with the roof cut off. Eight rows and 23.5 m are provisional. Both OSM nodes are addresses. The entrance positions follow the photographs and are approximate. Sources for the wall estimates and the excluded Șonțu 2A outline are in the [northern survey](spot-survey-arc-north.json).

The road pass supplements the visit's clipped street data with [the service drive](https://www.openstreetmap.org/way/23623282) and [the one-way street](https://www.openstreetmap.org/way/118972468) from OpenStreetMap contributors. The points are projected at the Arc origin and rounded to 0.1 m. Widths, pavement edges, parking layout and vehicle placement are visual estimates. The photographic evidence does not establish current parking occupancy. These street surfaces do not change routing.

## Other heights

Further estimates from the survey cards use the following totals. Roof rooms and partial basements do not introduce full extra window rows.

| Group | OSM way and ARCEN reference | Total |
|---|---|---|
| Sănătescu 52 | [w496849763](https://catalogbucuresti.info/img/14295/45831.jpg) | 10 m |
| Alexandrina 21 and 23 | [w1150146423](https://catalogbucuresti.info/img/8370/28948.jpg), [w1150146422](https://catalogbucuresti.info/img/8369/28944.jpg) | 12 m each |
| Delavrancea 26 | [w541467045](https://catalogbucuresti.info/img/12394/40722.jpg) | 6 m, pin near boundary |

Roof colours from above cannot establish wall colours. The Delavrancea record supplies no wall observation. Height records reside in [wall-review.js](../src/spots/wall-review.js), with explicit source tags taking priority. Geometry and map attribution are in [the source inventory](wall-evidence.md).
