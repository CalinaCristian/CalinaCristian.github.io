# Strada Bălcești and the Electrecord east wing

The Unirii pack retains six original OSM outlines. The street addresses
and the nearby building profiles disagree in two places. Follow the
photographed sequence of houses and roof colours through the block.
The survey heights are estimates. They give no dimensions for the
sills, cornices, steps, railings, basement, dormers or roof pitch.

## What the façades show

Horia Pașa photographed the street for ARCEN Catalog București on
22 November 2020. The survey cards were compiled in 2021.

* [No. 5, w414198181](https://catalogbucuresti.info/img/13061/42429.jpg).
  ARCEN 13061 gives D+P+2E at 10 m. Two open balconies sit above a double
  window. The pink rounded end is simplified. The [numbered door](https://catalogbucuresti.info/img/13061/42428.jpg)
  and return are on the left. The model keeps the X Hostel name from
  the pack on a small plate. Its location and current occupancy are uncertain.
* [No. 7, w197737745](https://catalogbucuresti.info/img/13063/42436.jpg).
  ARCEN 13063 gives D+P at 5 m. Pins 13063 and 13065 are almost coincident.
  [Looking north from number 5](https://catalogbucuresti.info/img/13061/42430.jpg)
  puts the three tall ochre surrounds, two condensers, graphite plinth
  and plain cornice immediately beside that three-storey building.
  The former assignment from [number 9](https://catalogbucuresti.info/img/13065/42441.jpg)
  incorrectly gave the colour of the dormer house across the entrance court.
* [Behind 7, w197737744](https://www.booking.com/hotel/ro/central-guesthouse.html).
  ARCEN 13066 gives P+1E+M at 7 m. The [Bucharest listing](https://www.apartamente-bucuresti.com/hotels/central_guesthouse.php)
  confirms the address. Property photo 222702979 shows two raised entries
  and a luggage ramp between windows with timber frames, condensers,
  pipes, square paving and planters. The east end of the court leads
  to the street. The [2024 aerial release](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/16453/19/189765/300165)
  shows the dark upper roof behind the silver one, south of the red
  inn courtyard. The photograph covers a section of the north side.
  The other elevations, full opening count and separate western structure
  cannot be verified. The game keeps its original single outline.
* [No. 8, w414198187](https://catalogbucuresti.info/img/13064/42437.jpg).
  ARCEN 13064 gives D+P at 5 m. The intervening bands and three tall windows
  face numbers 7 and 9. The adjoining [black gate](https://catalogbucuresti.info/img/13064/42438.jpg)
  separates this house from the next. The 28.8 m automated civic volume
  with a colonnade extended into the street. The revised pitched roof
  follows the sixteen source vertices. The three rear ridges are inferred.
* [No. 9, w851521883](https://catalogbucuresti.info/img/13065/42439.jpg).
  ARCEN 13065 and 13067 record 5 m for the front and rear structures.
  The blue street plate, peaked entrance with two pairs of columns,
  low blue-grey plinth, three dormers and [barred street windows](https://catalogbucuresti.info/img/13065/42441.jpg)
  establish which side faces the inner court. The game retains the L-shaped
  source plan and a simplified mansard, including where the yard was
  omitted from the outline. The sign is a gameplay label.

## Corneliu Coposu 11

[The wing east of Electrecord](https://catalogbucuresti.info/img/13011/42290.jpg)
continues beyond the three blind arches on [w197737747](romana-unirii-profiles.md).
The change of footprint matches the projecting bay in w197737746 with
two small arched windows over green doors, a paired upper opening, a
lunette and five brackets. Three different sill heights and two lower
doors distinguish the easternmost stretch. The [adjoining pink house](https://catalogbucuresti.info/img/13061/42427.jpg)
locates the right edge. The wall sample belongs to that wing alone.
The adjoining 11 m ARCEN 13011 figure supplies the estimated top. The
tower rises above the side cornice and has its own cap. The courtyard
side, main ridge and internal divisions are uncertain.

## Checks

The [regression tests](../dev/balcesti.test.mjs) split every plan along
the emitted triangles and check coverage, collision heights, tread
footprints, luggage ramp and source overrides. The custom details require
the matching outline and use the real named occupants when present.
No street photographs are rendered on the walls.
