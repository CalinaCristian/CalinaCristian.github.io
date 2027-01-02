# Bloc 101, Bulevardul Corneliu Coposu 3

## Old Town Visit

[OSM way 658582909](https://www.openstreetmap.org/way/658582909) follows the
outside of both rounded ends and the central bow. Six smaller building parts
lie inside it. In the current Visit geometry these have no exposed wall or
roof faces. The photo survey assigns tones to some of these parts. The
visible surface for those tones is the corresponding stretch of the parent.
All edge numbers below are zero-based in the packed Old Town parent ring.

| Parent edges | Photo evidence | Treatment |
| --- | --- | --- |
| 7–18 | [Eastern end, ARCEN 43771](https://catalogbucuresti.info/img/13554/43771.jpg) | The former ING corner has light sand uprights, recessed casements and a higher projecting band below the crown. The light field uses the w658582912 sample, #d2c6b1. |
| 19–33 | [Full elevation, ARCEN 43772](https://catalogbucuresti.info/img/13554/43772.jpg) and [central bay, 43774](https://catalogbucuresti.info/img/13554/43774.jpg) | Three bays between broad outer piers on each side. Three lower balcony bands on 22–29 give way to five tighter curves on 24–27 with alternating open and glazed sections. The inset field uses w658582913, #c7baa4. |
| 34–43 | [Western end, ARCEN 43773](https://catalogbucuresti.info/img/13554/43773.jpg) | The pharmacy end has a purple-tinted glazed band behind a light rail. The upper wall uses w658582914, #cec1ac. The deepest band terminates against the short straight reveal at 33 to keep the inside corner clear. |
| 44–48 | [Bărăției return, Property INDEX](https://www.propertyindex.ro/uploads/2023/11/Bd-Corneliu-Coposu-3-Patrimoniu-Arhitectural-Property-Index-1.jpg) and [Mapillary street view](https://www.mapillary.com/app/?pKey=133927672114605&focus=photo) | Two blank piers separate the paired casements. A shorter stack of enclosed balconies sits back from the pharmacy end. The field uses w658582915, #cbbfae. |

The broad sand-coloured piers use the parent sample #d3c7ac from
[kaartcam, January 2019](https://www.mapillary.com/app/?pKey=316700059821440&focus=photo).
The colour records are in [the central survey](wall-survey-mapillary-central.json),
[the eastern corner survey](wall-survey-old-addresses.json) and
[the other three elevations](wall-survey-east16.json). ARCEN credits Ioana
Axente for catalogue entry 13554. The catalogue date and embedded camera
dates differ, so shop names in these photos serve as landmarks only.

## Dimensions and limits

The [height review](route-profiles.md) identifies a ground floor and eight
residential floors. The existing 28 m flat-top estimate stays in force.
The Visit shop zone occupies the first 4.30 m above the building datum.
Eight estimated 2.80 m tiers leave 1.30 m for the parapet. The steps and
curvature come from the OSM ring. Projection depths, pane divisions,
individual condenser positions and trim colours are approximations.
The upper slot is rendered as a recessed shadow on the existing solid.
Glazing shares the scene's window material. The photos are references
only. No image is applied as a façade.

The module adds two batched meshes above the storefronts. The existing
scene supplies the ground-floor openings, occupants, roof and collisions.
The relief switches off beyond 185 m from the centre of this frontage.
The other edges, courtyards and drive scene retain their existing rendering.
A changed ring, newly supplied measurements or finishes, a revised height
review, or a newly exposed part invalidates the overlay. The
[fixture tests](../dev/coposu.test.mjs) check both rounded ends and all five
central balcony joins against the packed ring, along with source integrity,
shop clearance, roof height, draw count and duplicate triangles.
