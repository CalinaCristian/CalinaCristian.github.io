# The cleared lot on Fifth Avenue North

Seattle Center omits three volumes across Fifth Avenue North from the
monorail. Both source extracts retain the OpenStreetMap footprints.
The [August 2023 Seattle design review, drawing page 14](https://www.seattle.gov/dpd/AppDocs/GroupMeetings/DRProposal3040199AgendaID15591.pdf#page=8)
shows the street buildings, the narrow gap to the rear storage building
and the alley at the east edge of the block.

| Site | Mapped footprint | City of Seattle demolition permit |
| --- | --- | --- |
| 112 Fifth Avenue N, office and restaurant | [1125131334](https://www.openstreetmap.org/way/1125131334) | [6927175-DM](https://services.seattle.gov/portal/customize/LinkToRecord.aspx?altId=6927175-DM) |
| 118 Fifth Avenue N, retail | [1125131333](https://www.openstreetmap.org/way/1125131333) | [6927174-DM](https://services.seattle.gov/portal/customize/LinkToRecord.aspx?altId=6927174-DM) |
| Accessory storage behind 118, beside the alley | [231714830](https://www.openstreetmap.org/way/231714830) | [6927174-DM](https://services.seattle.gov/portal/customize/LinkToRecord.aspx?altId=6927174-DM) |

The [city permit register](https://data.seattle.gov/resource/76t5-zqzr.json?%24where=permitnum%20in%20%28%276927175-DM%27%2C%276927174-DM%27%2C%276926751-DM%27%29)
records an issue date of 17 October 2024 for both permits and for
[6926751-DM](https://services.seattle.gov/portal/customize/LinkToRecord.aspx?altId=6926751-DM)
at 130, also called 124. Issue dates do not establish completion.

## Street evidence

Mapillary contributor quickness805 photographed the two street buildings
on [9 November 2024](https://www.mapillary.com/app/?pKey=866008642183890&focus=photo).
On 1 August 2025 the same contributor photographed the site from
[the north](https://www.mapillary.com/app/?pKey=4554425304777659&focus=photo),
[directly across Fifth](https://www.mapillary.com/app/?pKey=1239900777934541&focus=photo)
and [beside the garage](https://www.mapillary.com/app/?pKey=1099992421464253&focus=photo).
A fenced vacant lot opens to the alley and the base of The Century.
The monorail piers, grey garage with a dark roll-up door and detached
north shop establish which lot is visible.

On 21 January 2026 contributor kevatwork photographed the same ground
[looking south from John Street](https://www.mapillary.com/app/?pKey=1196723519106508&focus=photo)
and [down the alley](https://www.mapillary.com/app/?pKey=1606773680507207&focus=photo).
The long north building is still standing. The fenced bay behind the
former retail frontage is clear of a storage building. The exact dates
of removal are unknown. Street images via [Mapillary](https://www.mapillary.com/),
[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

## Scene scope and verification

Only [Seattle Center](../src/spots/scenes/seattle-center.js) sets aside
these three IDs. Each is an independent volume in the native plan.
Their IDs still mask the duplicate Seattle backdrop geometry. Both ground
painters skip the three silhouettes. The north building (231714824),
garage (231714831) and The Century (231714825) retain walls and collision.
The scene does not reconstruct temporary fencing or the proposed development.

`node --test game/dev/seattle-fifth-john.test.mjs game/dev/source-context-consumers.test.mjs`
checks the shipped plan, a fresh build, backdrop masks, paint, collision,
shop windows, tenants and points of interest. This change requires no
cache rebuild.
