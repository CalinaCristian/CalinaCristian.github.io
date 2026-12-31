# One Main Street Condos, Bellevue

[OSM way 192567185](https://www.openstreetmap.org/way/192567185) at 10000 Main
Street has ten levels in the packed Bellevue district. The
[height comparison](evidence/seattle-bellevue/building-heights.csv) retains
the existing 36 m model height. The source footprint and flat roof stay in
place. The 36 m figure is an estimate from levels.

## Street evidence

[BEE Engineers](https://www.bee-engineers.com/projects/one-main-street-condos)
designed and inspected the envelope. Their project description places 57
residences on nine floors over a commercial ground floor. The project
photographs show pale vertical framing, large glazed openings and balconies
with thin dark rails.

[Rick Franz's Windermere listing for unit 605](https://www.windermere.com/listing/WA/Bellevue/10000-Main-Street-605-98004/226028879)
identifies the 2009 building, brick and concrete exterior, full-height
windows and a southwest terrace. The
[exterior photograph from Northwest MLS](https://i1.moxi.onl/img-pr/i/d16e50a6dcf73ee9818db8b85cd18312c2e88596/0_2_gallery.jpg)
informs the buff upper frame (`#d4c8aa` in the district wall survey),
the western brick base and the contrast between the glazing and projecting
slabs. The [entrance photograph](https://fpo-tour-files.imgix.net/2026_04/491355/presentation/JCH01694.jpg?h=1276&w=1920)
from the [HomeDiary gallery](https://my.homediary.com/story/491355)
shows the dark metal canopy and glazed doors.

## Model limits

[The street model](../src/one-main.js) follows the twelve contiguous
south-facing edges and returns, indexed 0–6 and 12–16 in the packed ring.
The two edges at the back of the Main Street recess carry the entrance.
The long flank and rear walls keep the district finish.

The 4.55 m retail level, five balcony stacks, window subdivisions and
projecting slabs are estimates from the photographs. A deeper slab on the
southwest sixth floor suggests the terrace. This treatment preserves the
single roof outline and does not reproduce the full terrace area or the
upper setbacks. The ten glazed retail openings use the existing neutral
display layouts. The tenant boundaries, merchandise and shop signs remain
unverified.

[The regression test](../dev/one-main.test.mjs) checks the packed edges in
both directions, all nine balcony levels, the placement of the display
windows, the static triangle budget and fallback for changed dimensions.
