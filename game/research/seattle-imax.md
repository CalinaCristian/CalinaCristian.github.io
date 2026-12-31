# Boeing IMAX Theater at Pacific Science Center

The east addition appears on the [landmark nomination plan, figure 5](https://pauldorpat.com/wp-content/uploads/2023/05/2010-02-26-LPBCurrentNomPacScienceCtrrevised722010.pdf#page=51).
The [1998 construction account and interview with Denis Laming](https://www.djc.com/news/ae/10041393.html?action=get&id=10041393&query=Clair+Enlow)
identifies a white oblate spheroid made of 241 fiberglass composite panels beside
the blue-green glazed gallery. The [1998 addition](https://www.openstreetmap.org/way/394955878)
is separate from the [Laser Dome hall](seattle-pacsci-halls.md).

## Lower exterior

In [kevatwork's 23 October 2025 photograph](https://www.mapillary.com/app/?pKey=1996141041220307&focus=photo)
the camera stands at about (−69.32, 65.90) in the Seattle Center scene.
Look west-southwest toward (−92.1, 80.4). Long vertical joints continue down
the white panels as they curve inward at the foot of the shell. The concrete
ledge projects in front. Its dark joints run down to the planting. The
[2011 view by Jim Steinhart](https://travelphotobase.com/v/USWA/WASC0242.HTM)
identifies the same theatre. The [survey colour](spot-survey-seattle-imax.json)
estimates the pale lower cladding in daylight. Shade makes this surface
look greyer. The upper roof keeps its mapped white finish. The
[concrete base](https://www.openstreetmap.org/way/394955877) and
[gallery glazing](https://www.openstreetmap.org/way/394955876) each retain
their own survey. Mapillary imagery via [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

## Section and limits

The [2021 King County lidar](https://s3-us-west-2.amazonaws.com/usgs-lidar-public/WA_KingCo_1_2021/ept.json)
confirms a rounded upper envelope and a low, flat outer ledge. Use the
[local projection](seattle-visit-heights.md) and class 1 returns. In the
eastward section with x above −92 m and z between 75.4 and 85.4 m, group
returns by horizontal radius about (−92, 80.4), in metres.

| Radius | Returns | Median elevation |
|---|---:|---:|
| 12–13 m | 98 | 56.91 m |
| 14–15 m | 98 | 55.62 m |
| 16–17 m | 105 | 53.87 m |
| 17–18 m | 93 | 52.52 m |
| 19–20 m | 59 | 44.58 m |
| 20–21 m | 100 | 44.56 m |

The renderer keeps the OSM 12 m total and 10 m roof rise. The west wing
shares the museum's uphill datum. The displayed 2 m ledge follows the
lower path using the high point along the arc. The actual lidar height
range is larger. The 17.8 m radius follows the mapped width. The
lower curvature, 48 longitudinal divisions, glazing bays and shrub
spacing are visual approximations. Individual panel boundaries, hidden
elevations and the interior remain unverified.

The [scene code](../src/spots/scenes/seattle-center-imax.js) trims only
the part of the parent roof covering the east bay, its old curved
elevation and the generic dome mesh. The [regression test](../dev/seattle-imax.test.mjs)
checks sightlines across the cap and ledge, rejects changed rings and
confirms that the four OSM records, solid collision and signed plan remain
intact. The theatre is closed scenery. The gameplay collision still uses
the original building volumes.
