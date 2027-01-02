# Building colours and tourist landmarks

The [Seattle Center station notes](monorail-station.md) separate the photographed concourse from the planned renovation. The open platform remains outside the wall colour total.

The [Palatul Poștelor field notes](mnir-portico.md) link the museum’s entrance, domes and rear doorway to the OSM outlines and photographs.

The [Zet field notes](zet.md) pair the park entrance and service wall with the restaurant's own exterior photographs.
The [Cișmigiu ticket booth](cismigiu-ticket-booth.md) uses a dated account and archival photos. Its present finish remains open.

## Reading the totals

| Map label | What the evidence supports |
| --- | --- |
| Mapped colour | An explicit OSM colour for the outline or part |
| Reviewed colour | An estimated colour based on a photograph or record, sometimes for one wall |
| Unresolved colour | No supported wall colour for this record |

Height, roof, window placement and shop layout need separate evidence.
For example, [Regina Elisabeta 35](shared-centre.md) has a wall colour
estimate, a catalogue height and three arches modelled from a photograph.
The depth of the balconies and the hidden sides are still approximate.
See also [Domnița Anastasia](domnita-anastasia.md) for a case where a
survey pin fell on the neighbouring house.

The district audit counts OSM ways and relations once per city. The playable subset excludes background scenery. A source colour is a resolved map tag. A reviewed tone is an estimate from a building-specific reference. The count of supported records adds those two categories. A site-wide palette, neighbourhood default or design estimate stays unresolved. Canopies, aircraft and covered outlines appear separately in the unresolved breakdown.

The visit audit counts records in the seven near extracts. A single building can have multiple parts. A record can also be replaced by a detailed model or hidden by other geometry. The combined total deduplicates shared IDs across visits and requires evidence in every occurrence. District and visit inventories overlap. Do not add their totals or treat them as a percentage of visual accuracy.

## Sources and checks

The optional geometry breakdown separates the thin exposed rim of an
elevated OSM roof slab from a full wall. The renderer uses a default slab
thickness of 18 cm. An exposed edge on a thicker volume or on a building
without the roof type still counts as wall geometry. These labels describe
what the saved mesh contains. They never supply a colour or remove an ID
from the survey.

Geometry and mapped tags are from [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0. Each wall survey entry identifies a way or relation, a reference link and the observed part of the frontage. Use `wall-survey-*.json` for a district ID, including those shared by a visit. Use `spot-survey-*.json` for a visit-specific ID. A `complex-survey-*.json` entry is an estimate for a group. An individual observation supersedes it.

The Mapillary entries credit the photographer in the note and link to the original photo in the source field. See [Mapillary's imagery guidance](https://help.mapillary.com/hc/en-us/articles/115001770409-CC-BY-SA-license-for-open-data) and [CC BY-SA](https://creativecommons.org/licenses/by-sa/4.0/). A view angle is the approximate bearing from the camera toward the mapped wall. Distances are in metres. Candidate selection uses the camera position, orientation, facing direction, visible angular width and intersections with other mapped buildings. A human-readable description of the visible surface accompanies each accepted estimate. A clear line on the map alone is insufficient. Check for trees, intervening vehicles, photos from a different level and business names that contradict the match.

A single visible street wall cannot establish the colour of every elevation. Sun, reflections, age, repainting and camera processing affect the estimate. Some facades have multiple finishes. A representative swatch does not describe every shop or detail. Only the resulting local lookups ship in the renderer. No photo or credential is needed to play or rebuild them.

KartaView entries reference the sequence and zero-based frame, with the public contributor number, photo ID and date in the note. See [KartaView](https://kartaview.org/) and [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Neighbouring views help locate the correct side of a street when the camera is turning. The [Romanian Athenaeum dossier](athenaeum.md) links the observations to the model.

The far Bucharest skylines also use available individual wall colours. Seattle applies reviewed colours to its validated, decoded wall geometry once before visibility selection. Only vertices with conflicting owners need splitting. Neither pass contributes extra records to the near-scene counts.

## Visits

Run `node tools/osm/spot-wall-coverage.mjs --csv Tourist-walls.csv` to export one line per mapped occurrence, including unresolved walls. The reference column contains an OSM link, a survey link or a prior research identifier. Match the latter by OSM ID in the district report. Use the unique total in the terminal for combined coverage.

- [Parliament, the National Cathedral and Old Town](tourist-central-review.md)
- [Izvor gate, garage and parking apron](izvor-garage.md)
- [Palatul Nifon and the church forecourt](nifon.md)
- [Franceză 22 and 24 and the other elevation at Filitti 17](franceza.md)
- [Antim Monastery, including the entrance vault and the church porch](antim.md)
- [Vigilenței houses and the separately documented apartment proposal](vigilentei.md)
- [Piața Unirii glass railings, paving and fountain basins](unirii-crossings.md)
- [The Triangle Building at Pike Place](pike-triangle.md)
- [Sanitary Public Market balconies, windows and counters](pike-returns.md)
- [Arcul de Triumf and Cișmigiu Gardens](tourist-north-review.md)
- [Tineretului sports centre gate and forecourt](arcul-olympic-gate.md)
- [Two park elevations on Ion Brezoianu 53B and 55](brezoianu-park.md)
- [The replacement wing on General Nicolae Dona](dona-wing.md)
- [Block 110 on Bulevardul Națiunile Unite](bloc-110.md)
- [Doamnei, Kalinderu and the printing courts](doamnei.md)
- [Bucharest survey heights and the two façades on Ion C. Filitti](bucharest-inventory.md)
- [George Enescu courtyard, Lahovari 5A, Povernei and Popa Soare](enescu.md)
- [Vasile Lucaciu 49 and 51](lucaciu-houses.md)
- [Orhideelor and the terraces at Bloc Luther](grozavesti-high.md)
- [Pipera workshops and school](pipera-halls.md)
- [The Bravern in Bellevue](bellevue-bravern.md) and [Washington Memorial Park in SeaTac](seatac-memorial-plot.md)
- [Avenue Bellevue and its covered lane](bellevue-avenue.md)
- [Floreasca Emergency Hospital](floreasca-hospital.md)
- [Street profiles for 75 Bucharest buildings](bucharest-street-heights.md)
- [Nicolae Tonitza 8, 8A and 10](tonitza.md) and [the Slănic gate at Colțea](old-town-east-sightlines.md)
- [Victoria Palace arcade](victoria-front.md) and [the residential blocks south of Parliament](parliament-south.md)
- [Symetra Center](bellevue-symetra.md), [Key Center](bellevue-key-center.md) and [Washington Square](bellevue-washington-square.md) in Bellevue
- [Casa Moșilor](casa-mosilor.md), [George-Ionescu Gion 13](gion.md) and [Constantin F. Robescu 16 and 18](robescu-18.md)
- [Rembrandt Hotel on Smârdan](smardan-hotel.md)
- [Institute entrance and roofs on the veterinary campus](veterinary-campus.md)
- [Gheorghieni 36 and the limits of the planning records](gheorghieni-36.md)
- [School 128 on Strada Ion Creangă](scoala-128.md)
- [Calea Moșilor enclosure](mosilor-enclosure.md)
- [Piața Universității garage entrance](university-steps.md)
- [Alia Residence and the Kiseleff villas](averescu.md)
- [The Arc, Nicolae Racotă, Clucerului and Mărăști elevations](arc-homes.md)
- [Village Museum houses, workshops and outbuildings](arc-village.md)
- [Schitu Măgureanu 13 and the shared courtyard](schitu-court.md)
- [Ionel Perlea 4, Gutenberg 14 and 16, Silfidelor 4 and Gheorghe Lazăr](perlea.md)
- [Hanul Verde and the open terrace on Șelari](hanul-verde.md)
- [Smârdan 33, the two shop elevations](smardan-33.md)
- [Izvor, Sirenelor and the university gate](izvor-profiles.md)
- [The separate upper wing of Hotel Parliament](izvor-hotel.md)
- [Apartment blocks at 13 Septembrie and Națiunile Unite](izvor-blocks.md)
- [Basarab bridge approach, Sfânta Vineri Nouă and the railway buildings](route-profiles.md#basarab-and-șoseaua-nicolae-titulescu)
- [City Hall opposite Cișmigiu](cismigiu-city-hall.md)
- [The clay court and seating bowl at Arena Centrală](arena-centrala.md)
- [The two low shops on Lipscani, Covaci 13 and Franceză 5](lipscani-profiles.md)
- [Pasajul Francez, Covaci 11 and Gabroveni 18 and 20](pasajul-francez.md)
- [Votive wall and canopy at Sfântul Anton](anton-candles.md)
- [Sfântul Dumitru Poștă belfry](dumitru-bells.md)
- [Sfântul Dumitru 3, Jeonjuu and District 42](dumitru-restaurants.md)
- [Stavropoleos bell tower and western gallery](stavropoleos-belfry.md)
- [Blocul Tehnoimport and the Academiei setbacks](tehnoimport.md)
- [Conservatory entrance and brick return](cismigiu-conservatory.md)
- [11 Iunie garage](iunie-garage.md) and [the service yard by Piața Regina Maria](regina-service.md)
- [Alley 111 in Bellevue](bellevue-alley111.md)
- [Sfântul Dumitru Poștă church and entrance](dumitru-church.md)
- [Pike Place, Seattle Center and Fremont](tourist-seattle-review.md)
- [Fremont and Seattle Center heights and North 36th Street](seattle-visit-heights.md)
- [Seattle Center Armory](seattle-armory.md) and [Thompson Seattle](pike-thompson.md)
- [SeaTac roof sections and point cloud checks](seatac-roof-sections.md)
- [International Place towers and 13 Coins](seatac-international-place.md)
- [KeyBank](keybank.md), [One Main Street](one-main.md) and [555 Tower pavilion](555-pavilion.md) in Bellevue
- [Plaza East at 11100 NE 8th Street](plaza-east.md)
- [Thirteen Fremont homes completed after the laser survey](fremont-permit-heights.md)
- [Produce and flower tables at Pike Place](pike-farm-tables.md)
- [Corner Market clock parapets, brickwork and lettering](pike-corner.md)
- [Pike Street, First Avenue and Post Alley](pike-first-fork.md)
- [The Seattle Center promenade](seattle-center-promenade.md)
- [Glasshouse floor and indoor winter weather](seattle-glasshouse-floor.md)
- [Seattle Center and Pike Place walking boundaries](seattle-walkability.md)
- [Former Western Avenue silo and current sight lines](pike-western-silo.md)
- [Fifth Avenue North cleared lots and retained neighbours](seattle-fifth-john.md)
- [Calea Floreasca office façades and shop rows](floreasca-drive.md)
- [The One Herăstrău Plaza glazed passage](pipera-plaza.md)
- [Bellevue office towers](wall-survey-bellevue-towers.json) and [BellCentre](wall-survey-bellcentre.json)
- [Amman, Iorga and Tudor Vianu floor counts](address-floors.md)
- [Școala Floreasca, Ion Brezoianu and the Colței corner](venue-corners.md)
- [11 Iunie, Justiției and Gheorghe Lazăr](venue-west.md)
- [Garibaldi, Chopin, Bizet, Aghireș and Bach](garibaldi-plan.md)
- [Coposu and Hristo Botev](gts-coposu.md)
- [Povernei and nearby courtyards](uipath-romana.md)
- [Lascăr Catargiu precinct](romana-police.md)
- [Hermes and One High District](pipera-yard.md)
- [Căderea Bastiliei and the houses on Amiral Vasile Urseanu](romana-approach.md)
- [DN1 sheds and open concrete structure](otopeni-scale.md)
- [Otopeni frontages on DN1 and Mărăști](otopeni-dn1.md)
- [Cămin Artifex and the Politehnica station](grozavesti-sections.md)
- [The Bărăției tower, footway and bookshop](baratia-gate.md)
- [Coposu 1D and the turret facing Strada Bărăției](coposu-turret.md)
- [The three houses on Puțul lui Zamfir](zamfir.md)
- [Calea Plevnei 230 and the shop on Afluentului](grozavesti-plevnei-infill.md)
- [Overlook Walk and the café above Alaskan Way](pike-overlook27.md)

For the three central Bucharest skylines, request building ways and multipolygon building relations with geometry from [Overpass](https://overpass-api.de/) in the bounds given in [the extractor](../src/spots/tools/fetch-far-context.mjs). Run it with `--scene=buc-parliament`, `--scene=buc-old-town` or `--scene=cismigiu` and the documented buildings-only arguments. Each compressed file records its source date and bounds. Small distant buildings are omitted, outer contours simplified, and missing heights estimated by area. These silhouettes are outside the near-colour count.
