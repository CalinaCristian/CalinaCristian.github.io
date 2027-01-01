# DATA 1 courtyard, 744 N 34th Street, Fremont

[OSM relation 7296784, version 2](https://www.openstreetmap.org/relation/7296784/history/2)
records outer way 390099393 and inner way 497065170. The [full relation](https://api.openstreetmap.org/api/0.6/relation/7296784/full.json)
identifies a 20.8 m five-level glass part and a 5.2 m single-level part on
the inner ring. The visit extract retained the three records but omitted
the relation's inner role. The result was a solid roof at the upper level.

The Fremont adapter checks both 19-vertex outer outlines and the four
corners of the inner way against the extract. It uses the original rings.
The first 5.2 m are assigned to the supporting office envelope, with the
glass ring above. The terrain datum stays at the outer footprint, including
for the lower part and rooftop enclosures. The planner clips coincident
surfaces to one cap. No OSM tag, source ID or height observation changes.
A refreshed relation with its own hole bypasses this adapter.

[Weber Thompson's project record](https://www.weberthompson.com/project/data-1/)
describes the daylit court. Its [courtyard photograph](https://www.weberthompson.com/wp-content/uploads/2020/05/Data1_LA_07.jpg)
shows blue-grey glazing, pale metal framing, a projecting window over two
glazed storeys, light pavers, dark planters and outdoor seating. The
[Esri World Imagery view](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/183010/83961)
shows the narrow white projection at the eastern end of the long opening.
The model approximates its width, depth and sill from these views. The
paving tone, frame spacing, furniture dimensions and layout are estimates.
The site credits Built Work Photography and Weber Thompson. Neither photo
nor aerial is embedded in the game.

The inner way represents a terrace top with no independent exposed facade.
It provides no additional wall colour observation. The glass wall survey for
the office and the upper relation remains in use.
