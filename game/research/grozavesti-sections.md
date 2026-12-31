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

## Calea Plevnei and Doamna Despina

The OSM address sequence from [198](https://www.openstreetmap.org/node/2616070431)
to [210](https://www.openstreetmap.org/node/2616070437) locates the buildings
along the even side. The shop at the gate has its own small footprint.
The [wall observations](wall-survey-plevnei.json) record which surface was
visible. Heights below are model estimates in metres above street level.

### Plevnei 202

[Way 529355527](https://www.openstreetmap.org/way/529355527) contains
[address 202](https://www.openstreetmap.org/node/2616070433). The
[ACTIV Property Services listing](https://www.spatii-de-birouri.ro/plevnei-202)
described a 2011 office with a semi-basement, ground floor and four upper floors
(D+P+4). The old listing is intermittently unavailable. The
[corner](https://www.spatii-de-birouri.ro/uploads/birouri-de-inchiriat-in-plevnei-202/plevnei-202-poza-drona-1.webp),
[side](https://www.spatii-de-birouri.ro/uploads/birouri-de-inchiriat-in-plevnei-202/plevnei-202-poza-drona-2.webp)
and [front](https://www.spatii-de-birouri.ro/uploads/birouri-de-inchiriat-in-plevnei-202/plevnei-202-poza-drona-3.webp)
views show the glazed corner on two piers, an open stair, the salmon stair
wall, inset balconies and a smaller top floor.

The model places the soffit at 4.35 m. Three rows of roughly 3.35 m lead to
the terrace at 14.42 m and the setback roof reaches 17.8 m. The entrance
uses separate solids for piers, steps, enclosing walls and overhead slab.
The two roof levels use the same triangulation for drawing and collision.
Stair dimensions, setbacks, railings and rooftop aerials are approximate.
The interior and basement are inaccessible.

### Neighbours and former industrial buildings

| OSM way | Model and evidence |
| --- | --- |
| [458458369](https://www.openstreetmap.org/way/458458369) | 210 retains the mapped mansard and levels. [The corner at Barierei](https://www.mapillary.com/app/?pKey=1375432896174325&focus=photo) has a red base and cream upper walls. The small openings in the roof are omitted. |
| [1558562978](https://www.openstreetmap.org/way/1558562978) | At the grocer, [only the fascia](https://www.mapillary.com/app/?pKey=1242578914002895&focus=photo) supports a wall swatch. |
| [529355520](https://www.openstreetmap.org/way/529355520) | 206 has a sand-coloured upper row and brown hip in the [crossing view](https://www.spatii-de-birouri.ro/uploads/birouri-de-inchiriat-in-plevnei-202/plevnei-202-poza-drona-4.webp) and [street approach](https://www.mapillary.com/app/?pKey=1721243958596807&focus=photo). Allow 10.35 m overall including a 1.14 m hip. |
| [539570307](https://www.openstreetmap.org/way/539570307) | 204 is the [pale blue corner beside the crossing](https://www.mapillary.com/app/?pKey=195795009056527&focus=photo). Its roof in the crossing view suggests one tall level, about 4.65 m. |
| [529355529](https://www.openstreetmap.org/way/529355529) | 198–200 has [two buff levels](https://www.mapillary.com/app/?pKey=174139671282587&focus=photo) under a red metal hip visible in the office aerial. Estimate 9.1 m including the 2.13 m rise. |
| [784590439](https://www.openstreetmap.org/way/784590439) | The former exchange has [one row of shallow arches](https://www.mapillary.com/app/?pKey=323655069158564&focus=photo) and a parapet. Estimate 5.35 m. |
| [529355536](https://www.openstreetmap.org/way/529355536) | Manutanța flour silo. [The loading side](https://www.mapillary.com/app/?pKey=305968370905810&focus=photo) and [the gable](https://www.mapillary.com/app/?pKey=504593970725681&focus=photo) show three window tiers, a high vent band and a metal roof. Estimate 15.2 m including a 2.85 m gable. See also [UAUIM on the former complex](https://arhive-de-atelier.uauim.ro/2022/despre-regenerare-urbana-si-conversie-functionala-in-bucuresti-trei-proiecte). |
| [529355542](https://www.openstreetmap.org/way/529355542) | The parallel wing appears between the foreground parapet and the taller gable. Estimate 8.35 m from the visible roof and comparison with the silo. Only the upper return is visible. The single volume says nothing about the internal floors. |
| [529355522](https://www.openstreetmap.org/way/529355522) | [143](https://www.openstreetmap.org/node/2616081675) has a [low cream return with brown pilasters](https://www.mapillary.com/app/?pKey=643533862057794&focus=photo). Estimate 5.95 m with a shallow hip. |
| [399596702](https://www.openstreetmap.org/way/399596702) | [143A](https://www.openstreetmap.org/node/2616081674) is the taller [ochre wing](https://www.mapillary.com/app/?pKey=249233986981887&focus=photo). [The second angle](https://www.mapillary.com/app/?pKey=1283126462463352&focus=photo) supports two window rows. Use 8.3 m to the eaves and a 3.15 m hip in place of the old 22.88 m estimate. |

## Politehnica campus

The [Sector 6 aerial from May 2022](https://www.primarie6.ro/primarie_sector6/sites/default/files/2022-05/WhatsApp%20Image%202022-05-25%20at%2014.45.23.jpeg)
and the [university overview](https://international.upb.ro/assets/img/contact_new.png)
place [Corp AN](https://www.openstreetmap.org/way/1217713450) behind the
circular roof. A 7.6 m perimeter carries the 13.2 m auditorium block with
two rows of five monitors. The raised footprint fits inside the mapped ring.

* [JG](https://www.openstreetmap.org/way/1217774934) appears at lower right in the university overview. The [2026 facilities plan](https://upb.ro/wp-content/uploads/2026/02/Plan-operational-2026_1.pdf) identifies its use as a metallurgy hall. Its fascia above a high glazed band and seven pairs of roof lights informed the 9.65 m hall.
* [JD](https://www.openstreetmap.org/way/191047731) runs across the axis of JG. [Esri World Imagery](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/18/94874/150043) and [Wayback 4905](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/4905/18/94874/150043) show two rows of six roof lights. The inferred 10.2 m span height depends on apparent displacement and the comparison to JG.
* [JH](https://www.openstreetmap.org/way/191047730) has [two glazed rows](https://www.mapillary.com/app/?pKey=1101858417002220&focus=photo) with [a light structural grid](https://www.mapillary.com/app/?pKey=955931068484941&focus=photo). Estimate 7.35 m.
* [JE](https://www.openstreetmap.org/way/1217774935) has a second floor confirmed by the [doctoral school address for JE201](https://doctorat.transport.upb.ro/contact/). The model uses three tiers and deep fins on the lawn side visible in the JD aerial. Estimate 12.65 m.
* [Sala Sport](https://www.openstreetmap.org/way/28240564) is the light roof north of the courts in the [east tile](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/18/94874/150044) and [earlier imagery](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/4905/18/94874/150044). The roughly 24 by 45 m core and projecting return suggest a sports hall. One 10.6 m volume with upper glazing replaces five apartment rows and a generated shop. Glazing positions remain uncertain.

Roof lights, vents and aerials are visual details without individual collision.
No surveyed elevations are available for these campus models. Hidden walls,
glazing subdivisions and roof colours remain approximate.
