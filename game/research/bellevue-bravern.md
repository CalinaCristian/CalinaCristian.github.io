# The Bravern residential towers

The [south tower](https://www.openstreetmap.org/way/1474780176) and [north tower](https://www.openstreetmap.org/way/1474780185) have separate 28-level parts inside the [residential outline](https://www.openstreetmap.org/way/57883221). The prepared parts cover 99.965% of this outline. Three narrow residual polygons inherit the lowest ground part's 7.2 m elevation. The outline does not represent an independent residential tower. Both tower parts retain their OSM level counts and horizontal outlines.

[DCI Engineers](https://www.dci-engineers.com/work/the-bravern) lists 33 storeys including a four-level podium. [PCL's account](https://www.enr.com/articles/18957-the-bravern-signature-residences-towers-3-and-4) describes 29 residential levels and a combination of glass, precast concrete and metal panels. OSM and building descriptions use different floor conventions. The OSM tags provide no heights in metres. The model takes its elevations directly from the [King County 2021 point cloud](https://s3-us-west-2.amazonaws.com/usgs-lidar-public/WA_KingCo_1_2021/ept.json).

## Roof measurements

Use the [Bellevue method](seattle-building-heights.md) at EPT depths 4–9. The common ground reference is 49.38 m, the median of 631 class 2 returns in the exterior band 0.7–7 m from the outer residential ring. The west side has a 51.40 m median and the east 46.38 m. The game flattens the site. This alone introduces a few metres of uncertainty at individual entrances.

Sample class 1 returns on the two towers. These checks use rectangular windows in the district's x-east, z-south coordinates, in metres. The heights in the table are absolute elevations. The game column subtracts the common ground reference and uses the same rounded step for each tower.

| Feature | South x and z | Returns | Median m | North x and z | Returns | Median m | Game m |
| --- | --- | ---: | ---: | --- | ---: | ---: | ---: |
| Low terrace | 132…155, −132…−131 | 331 | 148.29 | 165…181, −226…−223 | 763 | 148.34 | 98.9 |
| First setback | 119…120, −157…−137 | 443 | 151.91 | 163…180, −221…−218 | 879 | 155.11 | 105.7 |
| Second setback | 121…123, −155…−137 | 548 | 159.16 | 165…178, −214…−211 | 577 | 159.25 | 109.9 |
| High equipment | 134…144, −150…−143 | 1,273 | 163.85 | 165…179, −205…−203 | 489 | 163.69 | 114.4 |
| Ridge | 131…132, −151…−135 | 511 | 164.60 | 157…181, −201…−199.5 | 748 | 166.22 | 116.9 |

The narrow south terrace window straddles the lower roof. Its upper quartile reaches 155.70 m and a 0.2 m histogram of the entire south part inset 0.8 m has 1,303 returns in the 155.2 m bin. Similarly the narrow south ridge has a 166.30 m upper quartile. The north windows isolate both levels more clearly. Those two common heights use the north plate and ridge clusters. The [runtime geometry](../src/bellevue-bravern.js) simplifies the footprints of the upper levels to nested polygons fitted to the point clusters. Each terrace lies inside the original part and has its own surface for roof contact and shadows.

## Street corner

The [two-level south frontage](https://www.openstreetmap.org/way/1474780177) follows NE 6th Street from the southwest step to the projected centre of the south balcony stack. The [shorter west return](https://www.openstreetmap.org/way/1474780193) runs towards the break in the podium along 110th Avenue NE. Both appear in the [2022 corner photograph](https://commons.wikimedia.org/wiki/File:The_Bravern_-_South_Tower_2022-07-30.jpg). The western marker sign and the 6th Street sign establish orientation. A light warm surround, grey foot, recessed glazing and paired upper bays extend around the corner. The fitted openings have estimated recesses of 12–16 cm. Both parts retain the OSM two-level estimate of 7.4 m. LiDAR samples near these thin projecting edges include returns from higher floors and ground. Neither offers an independent roof height. The treatment ends at the passage and does not extend to the small separate wing to the north.

## Above the retail deck

The [2019 King County orthophoto](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2019/MapServer/tile/20/366162/168375) locates the slim rectangular screen east of the larger cover. The [2023 tile](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2023/MapServer/tile/20/366162/168375) provides a second view. Both have pale edges. [DCI Engineers’ west view](https://www.dci-engineers.com/uploads/projects/_carouselGallery/The20Bravern207_s.jpg) shows a dark open band above the larger enclosure and a much lower cap to the east. The game formerly placed the same row of shop windows on each.

For this pair the common reference is the retail roof itself. Use class 1 points as above. The deck control window at x 137…149, z −241.4…−236.4 isolates 64 returns with median 65.24 m. Use the 90th percentile inside each OSM polygon inset by 45 cm to separate the top from returns at the lower deck and inside the screens. Subtract the control median, round to decimetres and add the difference to the existing 7.4 m game deck.

| OSM part | Samples | Upper quartile | 90th percentile | Rise above deck | Model top |
| --- | ---: | ---: | ---: | ---: | ---: |
| [1474780187](https://www.openstreetmap.org/way/1474780187) | 473 | 72.29 | 72.35 | 7.1 | 14.5 |
| [1474780188](https://www.openstreetmap.org/way/1474780188) | 210 | 69.11 | 69.18 | 3.9 | 11.3 |

The [upper survey](wall-survey-bellevue-upper.json) identifies the west wall of 1474780187. The [west photograph](https://framerusercontent.com/images/0ayxMm5WYu5Z0TXDxORpteOc9I.jpeg) on [Paragon Construction Consulting's project page](https://www.paragoncc.com/projects/the-bravern-signature-residences) resolves the narrow supports and the shadow gap beneath the larger screen. At x 420–532, y 806–845 in the 1,440 × 1,027 image, the solid lower housing has horizontal courses. The equipment inside stops below the upper slats. On the narrower enclosure immediately to the right, the lit portion varies from orange to pale brown over a few metres. As in the [evening view](wall-survey-seattle-extra.md#the-bravern-rooftop-enclosure), its west face remains unsuitable for daylight sampling. The Paragon page supplies no capture date.

The [reverse view in the office brochure](wall-survey-bellevue-16.md) resolves the long east panel of 1474780188. Only that panel takes the observed cool grey, from model heights 8.6 to 11.1 m. The dark band below it approximates a shadowed recess. Its lower boundary is obscured, so the height of that band is estimated. The opposite walls keep their previous neutral material.

For the heights of the individual components, use all 529 class 1 returns inside the 1474780187 ring without the inset. Select three non-overlapping bands above the deck and subtract 65.24 m from each median, then add the game's 7.4 m deck height.

| Absolute band in metres, upper end excluded | Returns | Median m | Model elevation m |
| --- | ---: | ---: | ---: |
| 68.6 to 69.6 | 184 | 69.09 | 11.3 |
| 69.6 to 72.0 | 77 | 70.80 | 13.0 |
| 72.0 to 73.0 | 166 | 72.33 | 14.5 |

The [2019 county image one tile west](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2019/MapServer/tile/20/366162/168374) shows fine north–south slats, also visible in [2021](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2021/MapServer/tile/20/366162/168374). They repeat roughly every two pixels at zoom 20, close to the resolution limit. The [model](../src/bellevue-bravern.js) groups them into 35 contrasting strips on a continuous contact surface. The smaller screen has four transverse joints visible in the adjacent 2019 tile. The post count, equipment outline, screen thickness and trim details are estimates. The game keeps both rooftop equipment footprints solid and the space below the slatted cap is visual only.

The [next tile east](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2019/MapServer/tile/20/366162/168376) shows the stepped end of the residential return near the bottom of the image. The [daylight west view](https://commons.wikimedia.org/wiki/File:The_Bravern_Building_2_and_The_Bravern_-_North_Tower.jpg) informs the silver frame and glazing on 1474780181. Only 20 returns fall within the inset of adjacent [1474780180](https://www.openstreetmap.org/way/1474780180). They range from 67.17 m to 78.03 m between the 10th and 90th percentiles. Both parts therefore retain their relative four- and five-level OSM heights. The [northeast balcony](wall-survey-bellevue-16.md#corner-balcony-at-the-north-residential-tower) uses the measured projection of the OSM corner, with a recessed window below, glazed front rail and light east panel. The 1.04 m guard above the 13.8 m slab is visual detail.

The [assessor complex drawing](https://blue.kingcounty.com/Assessor/eRealProperty/MediaHandler.aspx?Media=2112417) separates the office buildings, residential towers and shops. The [arched retail frontage](https://blue.kingcounty.com/Assessor/eRealProperty/MediaHandler.aspx?Media=2112429) is a different elevation. Its pale finish does not establish either missing wall tone.

## Street appearance

[Xnatedawgx's daylight view at NE 6th Street](https://commons.wikimedia.org/wiki/File:The_Bravern_-_South_Tower_2022-07-30.jpg) identifies the [south glazing tone](wall-survey-bellevue-bravern.json), bowed balconies and pale frames over the buff lower floors. [DCI's west elevation](https://www.dci-engineers.com/uploads/projects/_carouselGallery/The20Bravern207_s.jpg) confirms both west balcony stacks and the different orientation of the two ridges. The [north survey](wall-survey-seattle.json) identifies the warmer vertical piers. Balconies use the mapped outer edges and an estimated 1.1 m recess. Exact glazing colours vary with light and view. Spacing of frames, individual rails, roof equipment, retail bays and the allocation of residential window rows are approximations. The existing south passage follows [w820174288](https://www.openstreetmap.org/way/820174288) and keeps its previous clearance.
