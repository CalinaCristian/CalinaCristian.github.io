# 3615 Whitman Avenue North, Fremont

[OSM way 234934608](https://www.openstreetmap.org/way/234934608) has two quite
different elevations. The street and garage face east onto Whitman. A camera
at local (49.07, −77.83) looks at the rear garden from the direction of
Winslow Place North. The [King County parcel](https://blue.kingcounty.com/Assessor/eRealProperty/Detail.aspx?ParcelNbr=8603200000)
records one condominium building, built in 1989. The game retains the
22-point OSM ring and the existing [11 m height estimate](seattle-visit-heights.md)
above the uphill reference.

## Photographic evidence

- The [King County Department of Assessments view](https://blue.kingcounty.com/Assessor/eRealProperty/MediaHandler.aspx?Media=7458280)
  looks from the northeast. It shows three upper window rows on a projecting
  off-white wing, stacked recesses at its left, dark rails, the exposed north
  return, shrubs and steps beside the adjoining property. The white handrail
  borders that side path. The photo leaves ownership of the stair unclear.
- The [front view](https://ssl.cdn-redfin.com/photo/1/bigphoto/240/2316240_0.jpg)
  shows the lower garage and pedestrian door, three levels of black picket
  balconies, paired dark windows, a gable vent, and deeper recesses with solid
  half walls and two horizontal rails on the right. The lower window behind
  planting belongs to the downhill level.
- The [garden view](https://ssl.cdn-redfin.com/photo/1/bigphoto/240/2316240_20_0.jpg)
  shows the recessed rear decks, roll-up awning, kitchen window, steps and
  timber lattice around the yard. The [floor plan](https://ssl.cdn-redfin.com/photo/1/bigphoto/240/2316240_21_0.jpg)
  gives context for the different openings along the rear and side of unit
  203. Both exterior views and the plan come from
  [NWMLS as distributed by MLS Grid, listing 2316240](https://www.redfin.com/WA/Seattle/3615-Whitman-Ave-N-98103/unit-203/home/17383379),
  listed by John Anderson, KW Greater Seattle. The plan is marked CubiCasa.
- The [Winslow street view](https://www.mapillary.com/app/?pKey=223400129198445&focus=photo)
  by damnitgetmybeer on Mapillary, 22 March 2020, shows the wood fence with
  lattice and the different colour of the next property. A
  [second view](https://www.mapillary.com/app/?pKey=893362404840988&focus=photo)
  in that sequence shows the adjacent row of small garages. The model keeps
  those separate from the single opening on Whitman.

## Geometry and limits

The [2021 USGS King County LiDAR](https://s3-us-west-2.amazonaws.com/usgs-lidar-public/WA_KingCo_1_2021/ept.json)
supports a main ridge running east–west. To reproduce the section, project
class 1 returns into the Fremont visit frame as in the
[height survey](seattle-visit-heights.md). Use one-metre bins and take
the 65th percentile in each. From x = 55 to 75 the band at z = −80 to
−79 clusters around 49.5 m elevation. Across the north return, z = −87
to −86, the smaller roof peaks occur near x = 58, 66 and 75. The model
fits the gables to the OSM walls within the inherited 11 m allowance.
The scan and the outline differ slightly in plan. Roof pitches, setbacks,
the 1.91 m and 1.51 m balcony depths, the partially hidden side windows,
garden grade, retaining stones and vegetation are approximations. The
photographs do not establish every rear and side detail or current planting.

The [scene module](../src/spots/scenes/fremont-whitman.js) replaces exactly
44 wall triangles and 20 roof triangles in the rendered mesh. It declines
the replacement if the source, outline, adjacent party wall or triangle
counts change. The signed source cache, building collider and map geometry
remain intact. The lateral garden fences have separate collision boxes and
the steps have walkable tops. Both meshes together have 7,754 triangles.
In the matched street view, including shadow rendering, draw calls went
from 189 to 193 and submitted triangles from 546,704 to 562,084. These
counts describe that view only. No photographs are embedded in the game.

The [regression tests](../dev/fremont-whitman.test.mjs) cover source changes,
warm and fresh scene loads, the garage, three recessed balconies on each
side and a pitched roof below the original collision ceiling.
