# Seattle walking boundaries

## Seattle Center

The local extract put the same point at (−4.2, 36.6) on Space Needle Loop
and on a stretch of Sixth Avenue about 500 m away. That sent four lanes
through the Howard S. Wright Memorial Fountain. The full OSM records of
[Sixth Avenue, version 16](https://www.openstreetmap.org/way/239827009/history/16)
and [the crossing, version 5](https://www.openstreetmap.org/way/1147253715/history/5)
share [node 14361952499](https://www.openstreetmap.org/node/14361952499)
at 47.6176014, −122.3437382. The Seattle Center scene restores that point
on these two ways only if the bad point and distant neighbours still match.
The [loop](https://www.openstreetmap.org/way/12903131) and original extract
stay intact. Paths, surface rendering and terrain use the corrected copy.

The [city's Uptown survey, p. 87](https://www.seattle.gov/documents/Departments/OPCD/OngoingInitiatives/UptownFrameworkFuture/UptownAnalysisInterventionsReport2014.pdf#page=87)
shows the glass entrance. [SpaceBase](https://seattlecenter.com/explore/shops)
occupies the base. The game models a closed pair of glass doors and side
panes in the existing south portal. Pane sizes and hardware are estimates.
The player boards the lift at the threshold. The store remains a display.

The [station's existing layout, p. 11](https://seattlecenter.com/Documents/About/PlansAndProjects/SeattleCenterMonorailStationReconfigurationE_Seattle%20Center.pdf#page=11)
and [monorail operator](https://www.seattlemonorail.com/accessibility/)
describe boarding from the island, with yellow accessible gates at doors
2 and 7 of each train. The scene represents closed gates on the four
track-facing edges of [the island](https://www.openstreetmap.org/way/333355314)
and [two](https://www.openstreetmap.org/way/333355315)
[side platforms](https://www.openstreetmap.org/way/333355317).
Rail spacing and dimensions are estimates. All three west approaches stay
open. Each support ends beneath the platform and the underside is visible
from below. The proposed automated doors are outside this model.

The seven curved MoPOP walls meet the ground at different elevations.
The walker now tests each rendered shell at local waist height, using
the same OSM lobes and curved profiles as the visible mesh.

## Pike Place

The [canopy photo](https://www.mapillary.com/app/?pKey=3058345657828900)
shows the railing along the drop above the descent into Post Alley.
Its start now follows the first solid section of the retaining edge.
The stair opening remains clear. See [the fork survey](pike-first-fork.md).

## Checks and limits

The old visibility test ignored every mesh whose name started with
`sky`. This hid the visible SkyBridge pier at (−141, −16.21) from the
test. The filter now includes `skybridge` and its children, leaving the
sky and overlay exclusions in place. No physics probe was relaxed.
Separately, a body centred exactly on a polygon edge previously received
a zero push. The shared resolver now uses the free-space normal in that
case and a bisector at a vertex, reversing direction for courtyard holes.

The noon walk used a 160 m radius and 0.5 m steps. Each entry counts
blocked steps without visible geometry, then distinct groups.

| Scene | Original scene and checker | Repaired scene, original checker | Repaired scene and checker |
| --- | ---: | ---: | ---: |
| Seattle Center | 275 / 30 | 0 / 0 | 0 / 0 |
| Pike Place | 17 / 2 | 12 / 1 | 0 / 0 |

On the original scene only five Pike Place steps in one group remained
after the filter correction. At noon and 23:00 the final checker inspected
7,878 blocked steps at Seattle Center and 12,772 at Pike Place per run,
with zero invisible groups in these samples. All nine Seattle Center and
six Pike Place plaques were reachable at both hours. This grid samples
reachable walking terrain and does not prove every possible approach.

```sh
node --test game/dev/collision-boundary.test.mjs game/dev/seattle-center-walkability.test.mjs game/dev/pike-streets.test.mjs
node game/dev/harness/tourist-invisible-walls-check.cjs --spots=pike-place,space-needle --hours=12,23
node game/dev/harness/tourist-guide-path-check.cjs --spots=space-needle,pike-place --hours=12,23 --kinds=plaque
```
