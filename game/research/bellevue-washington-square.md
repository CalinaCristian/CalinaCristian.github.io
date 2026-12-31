# Washington Square, Bellevue

The two [residential towers](https://www.dci-engineers.com/work/washington-square-condominium-towers) share a courtyard along NE 9th Place. The [west address is 10610 and the east address is 10650](https://downtownbellevue.com/real-estate/condos/washington-square/). The structural engineers’ [exterior view](https://www.dci-engineers.com/uploads/projects/_simpleGallery/Washington20Square20Coversmall.jpg), [courtyard view](https://www.dci-engineers.com/uploads/projects/_simpleGallery/tall_courtyoardsm.jpg) and [street elevation](https://www.dci-engineers.com/uploads/projects/_simpleGallery/DSC_3265.jpg) show blue-grey glazing, pale vertical members and recessed balconies over masonry and glass.

## Evidence

The [OSM](https://www.openstreetmap.org/copyright) district includes a larger outline and a tower part at each address. Neither pair carries an explicit height in metres. DCI describes both towers as 25 storeys. The [west part](https://www.openstreetmap.org/way/604028614) has 24 levels in OSM and the [east part](https://www.openstreetmap.org/way/604028622) has 25. Both OSM counts are retained. The earlier height formula set both broad bases to 57.6 m and placed the glass tower surfaces above that elevation. A single median for the outer outline mixes returns from the podium, tower roof and equipment.

For the [King County 2021 point cloud](https://s3-us-west-2.amazonaws.com/usgs-lidar-public/WA_KingCo_1_2021/ept.json) the road side is a better common datum than the median around the entire sloping block. Within the 0.7–7 m band around each outer ring, select class 2 ground returns south of the southernmost footprint point minus 3 m in district z. The west side has 165 returns with median 49.49 m and the east has 108 with median 49.51 m. Model heights below use 49.50 m for both.

| Position | OSM outline or part | Class 1 returns | Median (m) | 90th percentile (m) | In game (m) |
| --- | --- | ---: | ---: | ---: | --- |
| West podium | [100354135](https://www.openstreetmap.org/way/100354135) | 563 | 11.16 | 11.24 | 11.2 |
| West tower | [604028614](https://www.openstreetmap.org/way/604028614) | 11,675 | 68.30 | 72.38 | 68.3 roof, 72.4 equipment |
| East podium | [100354134](https://www.openstreetmap.org/way/100354134) | 590 | 14.73 | 14.82 | 14.7 |
| East tower | [604028622](https://www.openstreetmap.org/way/604028622) | 11,663 | 71.87 | 75.97 | 71.9 roof, 76.0 equipment |

Tower samples exclude a 1 m perimeter. For the podiums, subtract the tower from the outer polygon, inset the remainder 1 m and use the northernmost 14 m where the wider roofs are visible from above. The two roof medians set the principal roof plates. The 90th percentile estimates the high mechanical enclosures, simplified to rectangles within their measured clusters. The lower wings use a common elevation on each building. Variations along the uphill side, exact balcony details and the division into three and four lower floors remain approximations.

## Checks

The [runtime adjustment](../src/bellevue-washington-square.js) follows validation of the original assembly and its physical surface. It copies the wall intervals before changing vertical bounds. The prepared roof cells still describe the exposed podium, including the shared edge at the west tower. Existing tenant names and signs remain assigned to their original records. [Tests](../dev/bellevue-washington-square.test.mjs) cover the two assemblies, roof area, collision, preserved levels and source geometry, and fallback when a dimension or exterior changes.
