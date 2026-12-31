# Strada Constantin F. Robescu 18 and 16

[OSM way 263312825](https://www.openstreetmap.org/way/263312825) is one building outline. [Address node 2846303373](https://www.openstreetmap.org/node/2846303373) locates number 18. The [street review](bucharest-street-heights.md) estimates one main storey and a 5.8 m flat envelope. The old Unirii pack gave this outline a 28.8 m civic block with a portico.

## Photographs

[Property INDEX, Constantin F. Robescu 18](https://www.propertyindex.ro/residential/constantin-f-robescu-18) documents two distinct finishes along the street.

* The [front view](https://www.propertyindex.ro/uploads/2024/08/Constantin-F-Robescu-18-1.jpg) and [closer view](https://www.propertyindex.ro/uploads/2024/08/Constantin-F-Robescu-18-1-Copy.jpg) show broad outer windows with three lights around a close pair with two lights. White rectangular panels sit above and below the dark timber windows. Two downpipes turn out at the cornice.
* The [view towards the church](https://www.propertyindex.ro/uploads/2024/08/Constantin-F-Robescu-18-2.jpg) shows the fluted dividing pier and the grey end of number 16. The light frames have broad lower panes below transoms. A narrow ornamental frieze sits above them.
* The [side view](https://www.propertyindex.ro/uploads/2024/08/Constantin-F-Robescu-18-4.jpg) and [corner view](https://www.propertyindex.ro/uploads/2024/08/Constantin-F-Robescu-18-5.jpg) show the same ochre wall, two windows and another pipe behind the gate.

## Model

[The wall emitter](../src/robescu-18.js) follows the 20.55 m north street edge and 9.78 m east return. The ochre at number 18 uses the [existing wall survey](wall-survey-addressed.json) value `#b89962`. The grey at number 16 is an estimate of the lighter neutral plaster in the shaded photograph. Its boundary is about 70% of the way from the east corner. Both portions keep the same building, roof and collision footprint.

The relief includes stepped sills and cornices, rustication, small brackets, a zinc cap and downpipes. Number 16 has a simplified repeating frieze. The exact bay positions, relief depths, two small basement grilles and the apparent reflections on the panes are estimates. The two street finishes do not establish the appearance of the rear walls. The other seven edges keep the district's standard treatment. The gate, vehicles, temporary trailer and graffiti are outside this model.

The street face adds 46 triangles to the wall batch and 1,644 to the detail batch. The return uses 18 and 670 respectively. Neither requires a separate material, texture download or draw call. [Focused tests](../dev/robescu-18.test.mjs) check both polygon windings, the split between the two finishes, the window counts, trim bounds and fallback on changed geometry.

## In-game check

Chrome captures at 1280 × 800 used the Unirii drive, high quality, summer, clear weather and 13:00. Camera position in district metres was `[87.85, 1.77, -314.65]` looking at `[78.42, 2.74, -304.4]` with a 58° vertical field of view. The archived `7b5aa009` build and the revised scene showed 217 draw calls each in that view. The revised frame shows all six street windows with the ochre section on the viewer's left. A second view from the west checked the alignment against the church. No browser errors were recorded.
