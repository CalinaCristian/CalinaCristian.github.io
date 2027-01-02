# MarketFront, the grand staircase and Market Porch

## Why the roof had to change

In the Pike Place visit, the one-level part [w495805546](https://www.openstreetmap.org/way/495805546) is a 113.8 m² ring inside [MarketFront](https://www.openstreetmap.org/way/184870424). Both generic caps had the same 4.3 m height. The part had zero exposed wall bands or roof cells and players at the lower stair could see the underside of the building. The stairs through it are open to the sky. The masonry cheeks retain the landings. This pass preserves the record and adds **zero** wall-colour observations.

- The [Washington ASLA MarketFront plan, p. 3](https://www.wasla.org/assets/docs/awards/Pike%20Place%20MarketFront.pdf#page=3) locates the grand staircase. The [foot of the stairs, p. 9](https://www.wasla.org/assets/docs/awards/Pike%20Place%20MarketFront.pdf#page=9) shows concrete flights, handrails, a timber deck above a glazed corner, a seat at the low retaining wall and crossed supports under the grain bin. Compare the [produce pavilion, p. 13](https://www.wasla.org/assets/docs/awards/Pike%20Place%20MarketFront.pdf#page=13) and the [earlier aerial, p. 5](https://www.wasla.org/assets/docs/awards/Pike%20Place%20MarketFront.pdf#page=5).
- [Mithun's existing-conditions drawing, printed page 3](https://www.seattle.gov/documents/Departments/Neighborhoods/HistoricPreservation/HistoricDistricts/PikePlaceMarket/2026/MHC032526MarketFrontPlazaEnhancementsPP.pdf#page=4) shows the upper returns and the walk along the occupied deck. The proposals on later pages were excluded. The [Market Historical Commission minutes, item 071316.21](https://www.seattle.gov/documents/Departments/Neighborhoods/HistoricPreservation/HistoricDistricts/PikePlaceMarket/MeetingDocuments/mhc7-13-16_minutes.pdf#page=5) identify the brewery grain silos.
- King County imagery from [2021](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2021/MapServer/tile/20/366193/167938) and [2025](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2025/MapServer/tile/20/366193/167938) locates the cut relative to the glass hall and housing. The [completed waterfront aerial, p. 3](https://wasla.memberclicks.net/assets/WASLA%202025_Overlook%20Walk%20and%20Ocean%20Pavilion%20on%20Waterfront%20Seattle_Project%20Images%201.pdf#page=3) documents the later public approach. The 2021 survey predates this link.

## Levels

Use the [USGS King County 2021 point cloud](https://s3-us-west-2.amazonaws.com/usgs-lidar-public/WA_KingCo_1_2021/ept.json) with the [visit projection](seattle-visit-heights.md). For each mapped stair segment sample class 1 returns inside a 0.60 m radius every roughly 0.72 m. Read the median profile along the line. The local datum subtracts 36.8 m. Plateaux and roof heights are rounded.

| OSM element | Elevation in m | Local target in m |
|---|---:|---:|
| w184870424 porch and foot of w495805545 | 25.9 | −10.90 |
| w495805545 intermediate landing, roughly 29–48% of run | 27.0 | −9.80 |
| w495805535, landing below the centre flight | 29.27 | −7.53 |
| w495805536, fork | 31.4 | −5.40 |
| w495805543 and w495805544, plaza on w495805538 | 33.0–33.2 | −3.75 |
| w495805547 pavilion | 37.1 | +0.29 roof base |
| w495805548 lower housing, w495805540 upper housing, w495805541 head | 34.7, 37.9, 40.55 | −2.00, +1.14, +3.73 |

For the two grain bins, start at the fork (−216.2, −58.3). In the horizontal basis (0.8, 0.6), (0.6, −0.8), the two clusters at 34.1–35.1 m centre near (6.69, −12.17) and (6.93, −8.04). Their median returns were 34.56 and 34.55 m. These are pieces of equipment. The cap, legs, vessels and retaining seat are approximations.

## Implementation limits and checks

[The scene module](../src/spots/scenes/pike-marketfront.js) checks all seven source rings, six mapped paths, the visit datum and three named tenants before replacing the generic geometry. It keeps the garage outline and trims the upper deck locally to clear the east return. The OSM stairs give walking lines. The wider bottom flight shifts sideways to leave space for the bins. The new w1233097252 stair starts on the [existing Overlook Walk](https://www.openstreetmap.org/way/1233097252) level of −20.05 m, with a short level crossing for Bluff Walk. This connection interpolates between the game levels. Its slope and landing lengths are estimates.

[Honest Biscuits](https://www.pikeplacemarket.org/vendor/honest-biscuits/) n5148653621, [Indi Chocolate](https://www.pikeplacemarket.org/vendor/indi-chocolate/) n9721756911 and [Old Stove Brewing Co.](https://www.oldstove.com/pikeplace) n5148653622 keep individual frontages and names. Bay widths, window divisions, retail displays, step counts, railing details and support spacing are illustrative. Secondary routes, planting and the garage interior remain incomplete. Existing wall finishes come from the [Seattle](spot-survey-seattle.json), [Mapillary detail](spot-survey-mapillary-detail.json) and [Uptown tail](spot-survey-uptown-tail.json) surveys.

[The test](../dev/pike-marketfront.test.mjs) checks the cache, one representation per shop, source mismatches, finite geometry and travel in both directions from the bridge through the porch and each upper return. It samples the routes at intervals up to 0.086 m with a 0.32 m collision radius and requires each vertical change to stay under 0.19 m. The [Overlook Walk tests](../dev/pike-overlook.test.mjs) also check the lower crossing and the aquarium connection.
