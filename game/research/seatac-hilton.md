# Hilton Seattle Airport & Conference Center

[OSM relation 5186200](https://www.openstreetmap.org/relation/5186200) is one four-level outline at 17620 International Boulevard with a garden cut-out. It wraps a hotel, low halls and a covered drop-off. The [conference site plan](https://images.squarespace-cdn.com/content/v1/6476f16d69facb6ffbb08840/30340eee-e4fe-4d71-a744-c5d04eadbfe7/SiteMap.jpg) places the entrance on the south of the western wing. [OSM way 333925965](https://www.openstreetmap.org/way/333925965) runs east to west under this projection. The adjacent [Cascade connector](seatac-service-buildings.md#cascade-courtyard-hilton-seattle-airport) is a separate way. It remains outside this model.

## Photographic checks

* The [Explore Seattle Southside photograph](https://files.idss.com/C418/d7880f59-b86c-49fa-b8f4-59bb9583f207.png) on the [hotel offer](https://www.seattlesouthside.com/deals/park-go-at-hilton-seattle-airport/) shows a pale return on the left, broad square piers with individual sconces and a horizontal cornice below the coping. [Betty’s Vacation](https://www.bettysvacation.com/wp-content/uploads/2022/12/3-hilton-seattle-airport.webp) shows the covered lane in use.
* [SoCalPark, from the parking area](https://socalpark.com/storage/media/877063376.jpg) shows the two pairs of piers, separate sign tower, three narrow lights in the tower and four paired windows on the return above the low wing. [Hospitality Online, west wing](https://assets.talentronic.com/photos/employers/234823/887438_o.jpg) shows a raised central sign bay and divided green windows. Capture dates are unknown. The hotel retains the existing [wall survey estimate](seattle-building-heights.md) for the main wings. Buff trim and glass colours are visual estimates. No new building is credited with a verified wall colour.

## Roofs and clearance

The [USGS 2021 King County cloud](https://s3-us-west-2.amazonaws.com/usgs-lidar-public/WA_KingCo_1_2021/ept.json) was checked in the Seattle district projection. For class 1 and 2 points between −829 and −710 m east and 529 and 670 m south of the origin, the median class 2 return is 108.18 m. Sample medians above this reference follow. Tree cover, the local grade and elevated equipment affect individual returns.

| X range | Z range | Part | Median above datum |
| --- | --- | --- | ---: |
| −812 to −796 | 542 to 618 | West wing | 11.91 m |
| −794 to −767 | 625 to 635 | Canopy | 6.91 m |
| −756 to −738 | 592 to 623 | Hall | 7.06 m |
| −730 to −715 | 601 to 651 | Service side | 4.73 m |

The model uses the existing 12.8 m estimate for the guest roofs, 7.25 m at the canopy, 7.05 m at the hall and 5.25 m on the service side including estimated parapets. The west return above the drive has a 90th percentile of 15.97 m within x −802 to −793, z 614 to 623. Three 16 m raised sections simplify the high returns at this corner and above the west and north wings. The source roof profile and both POI records remain unchanged. The visible height and collision bands use the same stepped polygons.

The 4.55 m canopy underside and pier positions are estimates. The full mapped lane, including its two end nodes, keeps the 3 m width and at least the original 3.10 m vehicle clearance. The general tunnel walls would fill the open sides, so the renderer substitutes the surveyed drive and pier geometry here. The 48 exterior vertices and all 15 garden vertices are checked alongside road dimensions and the source profile before selecting this model. The [tests](../dev/seatac-hilton.test.mjs) compare partition areas and check clearance and solid surfaces.

The four-level guest rhythm away from the entrance, service-side openings, trim depths, colour under different lighting and the simplified signs remain approximations. No current reference resolves every return. Landscape beds and flags in the arrival photos are not included.
