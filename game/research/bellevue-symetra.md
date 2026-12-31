# Symetra Center, 777 108th Avenue NE

The Bellevue pack models [one 25-storey office](https://www.openstreetmap.org/way/210294281) and eight smaller outlines. The overlap pass removes each smaller volume because the parent covers it. Extruding that whole parent to its 99 m peak filled in three terraces on 108th Avenue and erased the upper setbacks.

[OpenStreetMap contributors](https://www.openstreetmap.org/copyright) identify all eight ways as parts of the building. The [central part](https://www.openstreetmap.org/way/418863771) also has 25 levels. [Sterling Realty](https://sterlingrealty.com/properties/symetra-center) confirms the storey count. Its [exterior photo](https://sterlingrealty.com/wp-content/uploads/777-108th-Exterior-img-2-750x422.jpg) and the [leasing broker's photograph](https://www.broderickgroup.com/wp-content/uploads/2023/07/BuildingPhoto-1060x800.jpg) show the upper lettering, the folding glass wall with horizontal bands, and the low setback beside the street.

## Roof measurements

This pass uses [the 2021 USGS King County point cloud](https://s3-us-west-2.amazonaws.com/usgs-lidar-public/WA_KingCo_1_2021/ept.json) and the [original Bellevue height ledger](evidence/seattle-bellevue/building-heights.csv). Those rows carry an uncertainty flag because narrow or partially covered outlines are poor candidates for district-wide automation. A second measurement treats all parts as one building. The ground reference is the median of 2,926 class 2 samples in the 0.7–7 m band around the parent. It is 55.05 m, with the 10th and 90th percentiles 1.59 m apart. For each way the table gives the median of class 1 returns at least 0.75 m inside the footprint after subtracting that shared reference. The ledger used separate ground samples for each part.

| OSM way | Returns | Ledger median (m) | Shared median (m) | Model (m) |
| --- | ---: | ---: | ---: | ---: |
| [418863771](https://www.openstreetmap.org/way/418863771) | 13,492 | 95.24 | 95.26 | 95.3 |
| [418863772](https://www.openstreetmap.org/way/418863772) | 346 | 82.20 | 82.22 | 82.2 |
| [418863773](https://www.openstreetmap.org/way/418863773) | 445 | 86.16 | 86.19 | 86.2 |
| [418863774](https://www.openstreetmap.org/way/418863774) | 583 | 90.80 | 90.83 | 90.8 |
| [418863775](https://www.openstreetmap.org/way/418863775) | 494 | 90.78 | 90.83 | 90.8 |
| [418863776](https://www.openstreetmap.org/way/418863776) | 720 | 16.32 | 16.36 | 16.4 |
| [418863777](https://www.openstreetmap.org/way/418863777) | 1,088 | 9.03 | 9.05 | 9.05 |
| [418863778](https://www.openstreetmap.org/way/418863778) | 748 | 12.69 | 12.70 | 12.7 |

The first five rows are high sections, correcting the earlier colour survey’s description of those five as podiums. The last three form the low terraces. Some narrow ways include ground and neighbouring tower returns. The two sets of medians agree within 0.1 m, but the actual accuracy is limited by slope, registration and survey date.

The northwest remainder has 373 returns with a 5.43 m median. The southwest remainder has 1,198 returns with concentrations near 82.2 and 86.2 m. The dividing line joins the outer step to the midpoint of the opposite inner edge. On the central roof, the upper decile begins near 96.94 m and a smaller cluster rises to approximately 99 m. The model simplifies these into a 97 m equipment room and a smaller cap at the original 99 m peak. Their outlines, the southwest dividing line, the floor spacing and the lettering are estimates.

## Runtime checks

The [renderer](../src/bellevue-symetra.js) reads all eight rings after the overlap pass and draws one exterior and roof on the original office record. The outer boundary, street sign, tenant rules and both service portals remain with that record. The same triangles supply roof clearance for collision. A missing way, changed profile, new shop flag or separately drawn member keeps the standard extrusion. This work adds no district height or colour coverage credit.

Run `node --test --test-isolation=none game/dev/bellevue-symetra.test.mjs` to check the ledger join, roof coverage, terrace collision, exposed wall area, signs and fallback paths.
