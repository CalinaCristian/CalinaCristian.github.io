# Bucharest municipal building register

The [AMCCRS public building list](https://amccrs-pmb.ro/lista-imobile-2/) provides the construction year and floor configuration for individual addresses. It is a selective register, not a citywide inventory. The game uses the ordinary above-ground floor count for twelve mapped buildings. It makes no inference about a building’s present condition from an entry or its absence.

## Address coverage

The 2026 table has 2,801 rows. Across the six district dossiers, 1,707 records have both address fields, representing 1,657 different OSM IDs. The exact address check found 114 records. The exclusion columns below are mutually exclusive and apply in order.

| District | Addressed | Exact | No packed ID | Multiple outlines | Existing height or floors | Complex code | Special use | Applied |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Grozăvești | 344 | 3 | 1 | 0 | 2 | 0 | 0 | 0 |
| Unirii | 372 | 77 | 0 | 1 | 53 | 13 | 0 | 10 |
| Romană | 375 | 31 | 5 | 0 | 23 | 1 | 0 | 2 |
| Otopeni | 143 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Pipera | 145 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Floreasca | 328 | 3 | 0 | 0 | 2 | 0 | 1 | 0 |
| **Total** | **1,707** | **114** | **6** | **1** | **80** | **14** | **1** | **12** |

Compare the complete street name, including street type, and the complete house number. Ignore case, whitespace and Romanian diacritics. Keep letters and ranges distinct. Do not geocode to a neighbouring parcel. Require one register record, one dossier OSM ID and one packed footprint. If a construction year is available in the dossier, require agreement. Seismic classifications, ownership, remarks and technical expert information are outside this comparison.

Only ordinary house or apartment geometries with an untagged style estimate qualify. The one otherwise matching Floreasca building is the large Circul Globus auditorium, where an ordinary storey multiplier would not describe the high roof. Entries indicating a partial basement, attic, mezzanine, mansard or recessed storey are excluded rather than forcing them into a uniform height model.

## From floors to metres

The [retained source fields](evidence/bucharest-register.json) match [twelve reviewed ways](../src/building-review-register.js). Every retained entry uses `S+P+nE`. The basement does not add a visible storey. The ground floor and n upper storeys produce n + 1 wall levels. AMCCRS supplies no metre measurement here.

The game's non-glass, non-bloc [height rule](../../tools/osm/build-data.mjs) assigns 3.2 m per storey. None of these twelve buildings has a shop-height allowance. Multiply the resulting wall height by the source profile’s existing ratio of total height to eave height and round to 0.1 m. This preserves the profile proportions when the review scales a pitched roof. Ten total heights change. Two buildings on Aleea Dealul Mitropoliei retain the prior 12.8 m estimate and gain four explicit storeys.

| OSM way | Address | AMCCRS row | Year listed | Wall levels | Estimated total m |
| --- | --- | ---: | ---: | ---: | ---: |
| w658281440 | Calea Moșilor 23 | 1889 | 1900 | 3 | 9.6 |
| w417208608 | Calea Moșilor 98 | 1898 | 1935 | 3 | 11.6 |
| w1153352849 | Aleea Dealul Mitropoliei 5 | 1309 | 1927 | 4 | 12.8 |
| w1153352852 | Aleea Dealul Mitropoliei 7 | 1310 | 1896 | 4 | 12.8 |
| w658582890 | Strada Baia de Fier 4 | 17 | 1922 | 3 | 9.6 |
| w658281427 | Strada Bărăției 50 | 27 | 1824 | 2 | 6.4 |
| w1069684966 | Strada Colței 2 | 1198 | 1935 | 2 | 6.4 |
| w1069684964 | Strada Colței 6 | 2528 | 1920 | 2 | 6.4 |
| w1069684978 | Strada Colței 14 | 66 | 1900 | 4 | 12.8 |
| w1069684982 | Strada Colței 22 | 1205 | 1870 | 2 | 6.4 |
| w186600602 | Calea Griviței 23 | 1549 | 1928 | 5 | 19.4 |
| w1183964550 | Strada Grigore Alexandrescu 82 | 1530 | 1949 | 4 | 15.5 |

Run `node tools/osm/audit-building-register.mjs game/research/evidence/bucharest-register.json` to check the published subset against the current packs. Passing the full official JSON table instead reproduces the coverage check, including duplicate detection and exclusions. The command makes no network calls and prints only aggregate counts, OSM IDs and the floor and height decisions.
