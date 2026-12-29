# Grozăvești building heights and underground station

## Low hall by Cămin Artifex

[Way 105581534](https://www.openstreetmap.org/way/105581534) sits east of the dormitory. [The entrance seen by kaartcam in January 2019](https://www.mapillary.com/app/?pKey=463361074896973&focus=photo) shows a single tall row of glazing beside paired brown doors above steps. The additional windows belong to the separate building behind it. [The aerial view](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/189747/300091) shows the broad apron on the east and light south wall. The model allows about 1 m for the raised base, 3.7 m for the glazed tier and 0.8 m to the top of the parapet. The steps, framing and estimated 5.5 m height are visual approximations. Street reference from Mapillary, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

## Politehnica metro station

[Way 277295266, version 15](https://www.openstreetmap.org/way/277295266/history)
identifies the Metrorex station as `building=train_station`, `location=underground`
and `layer=-1`. The [OSM source tags](https://api.openstreetmap.org/api/0.6/way/277295266/15.json)
give no depth in metres. The 27-vertex outline covers about 5,490 m² in the
game projection. Its 8.7 m style estimate has no meaning above the street.

The record stays in the district with its original polygon and POI associations.
The underground classification excludes it from street-level building queries,
roof and wall meshes, road-clearance checks and surface collision. The four
mapped subway entrances retain their ordinary metro markers, subject to the
same road-clearance rules as other entrances. The underground concourse
has no walkable interior. The review checks the station type and name and
defers to conflicting source tags in a new pack.

## The ARC at Șoseaua Orhideelor 27–29

[Way 1523961376](https://www.openstreetmap.org/way/1523961376) has the L-shaped
outline beside Pasajul Basarab. [PPF’s project description](https://www.ppfrealestate.com/en/projects/arc-project)
locates it by Basarab metro. The [STRABAG construction photographs](https://www.autodesk.com/customer-stories/strabag-the-arc-story)
show the installed curtain wall along the bridge.

For the floor count, the [developer’s notice of permit 383/06/O/63461,
17 November 2026](https://app.anuntul.ro/anunt-conform-legii-nr-169-2026-nVM1rD)
distinguishes two basements, ground, eight standard floors, two recessed
floors and a plant level. This gives **11 occupied floors above grade**.
[ACTIV’s leasing specifications](https://www.spatii-de-birouri.ro/inchiriere-vanzare/bucuresti-arc)
also give ground plus ten floors and 3 m clear height with raised floors
and radiant ceilings.

The model uses **44 m** to the occupied roof, allowing about 4 m per floor
including slabs and services. This is an estimate. The [city planning
document](https://doc.pmb.ro/monitorul_oficial/2019/sept_2019/HCGMB_514.pdf)
sets a 51 m maximum. The single mapped extrusion simplifies the two recessed
storeys and omits the partial plant volume. The construction tag stays on
the building and no tenant or sign is added.

## UPB electronics faculty, Leu A

The [campus plan, page 2](https://etti.upb.ro/wp-content/uploads/2025/09/HARTI-CAMPUS-UPB.pdf#page=2)
distinguishes [Leu A](https://www.openstreetmap.org/way/170952561) from the
[adjacent southern building](https://www.openstreetmap.org/way/858929008).
The [faculty’s room guide](https://etti.upb.ro/2026/09/27/ghid-pentru-primele-zile-la-etti/)
lists eight upper floors in A and three in B. A [university notice](https://posturivacante.upb.ro/wp-content/uploads/2026/05/anunt-concurs-editor-imagine-1.pdf#page=1)
also locates a room on the eighth floor of A.

The [west-end view](https://photos.wikimapia.org/p/00/03/82/76/69_big.jpg)
shows a long narrow upper block with a brick end and repeated windows.
In the Esri World Imagery [western tile](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/18/94879/150046)
and [eastern tile](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/18/94879/150047),
the main light roof strip runs nearly east–west. At about 0.426 m/pixel
its roughly 34-pixel depth gives 14.5 m. The high roof appears displaced
towards the northeast in the oblique image. Aligning the bar with the
mapped wings and leaving out projecting end structures gives an estimated
90 × 14.7 m upper footprint. [Lower wings south of the bar](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/18/94880/150046)
remain at the existing **14.5 m** podium estimate.

In the 700-pixel photograph the end spans about 95 pixels and adjacent
openings are about 25 pixels apart vertically. This suggests roughly
3.8 m per floor, subject to foreshortening. The model places five rows
above the podium, giving **33.5 m** overall for ground plus eight floors.
The podium stands in for the bottom four levels. These heights and the
division between upper and lower floors are estimates.

The upper volume carries the same source ID. It rests entirely inside
the original ring, with its own roof query and vertical collision limits.
The podium keeps the sign, entrances and footprint. The extra volume
requires the matching estimated flat base and stops applying if the source
gains mapped levels, height, a courtyard or an assembly.
