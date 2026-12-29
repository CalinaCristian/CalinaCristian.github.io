# Seattle building evidence from King County and exterior photographs

This supplement covers **924 distinct OSM IDs**, 375 in Bellevue and 549 in SeaTac. It adds 918 assessor matches and six additional hotel wings. Of seven hotel wings identified by the city, one also has a county match. The overlap with the [earlier Seattle review](seattle-building-heights.md) is 407 IDs. Counts describe evidence for a footprint. The renderer can use a separate model or a mapped part instead of that footprint.

| Evidence | Bellevue | SeaTac | Total |
| --- | ---: | ---: | ---: |
| [County construction year](https://info.kingcounty.gov/assessor/DataDownload/default.aspx) | 375 | 543 | 918 |
| Commercial structural class | 114 | 31 | 145 |
| Positive residential brick/stone percentage | 27 | 22 | 49 |
| Wall material selected from dominant masonry or site photography | 27 | 8 | 35 |
| Specific exterior tint estimated from photos | 15 | 3 | 18 |
| Style correction or explicit facade selection | 77 | 12 | 89 |
| Added floor count | 21 | 5 | 26 |
| Revised height estimate | 4 | 2 | 6 |

## Assessor matching

The [Bellevue ledger](evidence/seattle-bellevue/assessor.csv) and [SeaTac ledger](evidence/seattle-seatac/assessor.csv) join the December 2026 [King County parcel snapshot](https://www.arcgis.com/home/item.html?id=b86f43b50cb141529113eb5173464e89) to the county's [residential extract](https://aqua.kingcounty.gov/extranet/assessor/Residential%20Building.zip) (December 18) and [commercial extract](https://aqua.kingcounty.gov/extranet/assessor/Commercial%20Building.zip) (December 25). Use the [official field definitions for homes](https://www5.kingcounty.gov/sdc?Layer=resbldg_extr), [commercial definitions](https://www5.kingcounty.gov/sdc?Layer=commbldg_extr) and [county lookup tables](https://aqua.kingcounty.gov/extranet/assessor/Lookup.zip), types 97 and 118. These files contain no assessor names, owner contact details, house addresses or parcel PINs. Object numbers identify source features in these snapshots and can change in future exports.

1. Match the mapped OSM footprint including holes to the [Bellevue building layer](https://services1.arcgis.com/EYzEZbDhXZjURPbP/arcgis/rest/services/Buildings/FeatureServer/0) or [SeaTac building layer](https://services3.arcgis.com/DLryYCwhA8W7Jq7Q/ArcGIS/rest/services/Building_Footprints/FeatureServer/0). Require at least 43 m², an intersection over union of 0.55 or more, at least 65% of both polygons covered and no runner-up above 0.19. In Bellevue require an active occupiable structure. Exclude duplicate OSM IDs and accessory categories such as carports and mapped roofs.
2. Select one parcel containing the centroid and at least 92% of the OSM footprint. Join [parcel PIN](https://services.arcgis.com/Ej0PsM5Aw677QF1W/arcgis/rest/services/PARCEL_AREA_439/FeatureServer/0) to concatenated Major and Minor. Require a single building record and reject multiple-building complexes. Exclude another municipal footprint at least half on the parcel if its area reaches both 40 m² and 30% of the candidate. In Bellevue use occupiable competitors only.
3. Require a year between 1850 and 2021, inclusive, to stay within the time of the elevation scan. Keep the standard residential completion code 0 or 100 and require commercial completion 100. Require positive storeys. Use the sum of first floor, attached garage and enclosed porch for the residential area cross-check or gross floor area divided by storeys for commercial buildings. Convert ft² to m² with 0.092903. Keep footprint-to-check ratios of 0.7–1.65. Exclude large tower floor-count conflicts and residential records on incompatible mapped uses.
4. Use the recorded year only when the mapped year is missing. Commercial construction codes describe the **structure**. Steel, concrete and timber frames do not determine the cladding. Residential percentages combine brick and stone. Use a masonry finish only at 75% or above (21 homes). Zero provides no usable material information. Neither percentage nor construction code supplies a tint. A single-unit residential record supports replacing an untyped apartment pattern with house windows on 67 sites.

The [OpenStreetMap](https://www.openstreetmap.org/copyright) cross-check used the [BBBike Seattle extract](https://download.bbbike.org/osm/bbbike/Seattle/) with a December 26, 2026 base timestamp. All 3,053 packed building IDs were present. All eleven building material tags and the sole explicit wall colour, `w1223091245` in Bellevue, were already represented. No additional roof materials or colours turned up. The game retains mapped dimensions and direct colour tags. City roof shapes and sampled roof colours remain covered by the original district workflow.

## Floors and height

For 20 flat-roofed buildings, King County supplies a whole storey count consistent with the existing estimated height at 2.65–4.25 m per floor. No changes to their total heights. For six further sites the independently matched assessment supports a separate reading of the [USGS LiDAR returns](seattle-building-heights.md). The first-pass ledgers still show the conservative automated decision. The following exceptions use p75 rounded to 0.1 m for a representative roof. Uneven grades, multiple roof planes or disagreement with an earlier city model make exact eaves uncertain.

| OSM ID | Building | County floors | Estimated metres |
| --- | --- | ---: | ---: |
| w44613299 | Midlake Apartments | 2 | 6.4 |
| w145896289 | Overlake Medical Pavilion | 9 | 38.2 |
| w210912351 | HKM office | 2 | 8.7 |
| w33724055 | KidsQuest Children's Museum | 2 | 11.0 |
| w374778142 | SeaTac Crest Motor Inn | 3 | 10.1 |
| w647567290 | Avion Apartments | 4 | 15.3 |

## Exterior references

The photos support the named facade features only. Hex tints are visual approximations. The single wall treatment simplifies different faces, base materials, accent panels and changes over time. An empty tint leaves colour selection to the existing source data or palette.

| OSM ID | Exterior reference | Visible feature used | Estimated tint |
| --- | --- | --- | --- |
| `r4547843` | [City Center Plaza](https://www.citycenterplaza.info/contact) | Reflective glazing facing the plaza | — |
| `r2597625` | [The Bellittini](https://www.bizjournals.com/seattle/news/2018/07/11/lytle-bellettini-west-partners-sells-to-mbk-senior.html) | Warm beige walls and balcony rows | #DBC8AD |
| `w30795527` | [Extended Stay America](https://www.extendedstayamerica.com/hotels/wa/seattle/bellevue-downtown) | Beige and brown hotel walls with regular windows | #D1B794 |
| `w55480138` | [First Congregational Church, Bellevue](https://www.blancalighting.com/work/bellevue-first-congregational-church) | Dark metal panels on the converted office building | #4B5056 |
| `w328903016` | [The Home Depot](https://www.loc8nearme.com/washington/bellevue/home-depot/270927/) | White field behind orange accents | #E6E1D6 |
| `w674014478` | [Cerasa Apartments](https://www.evergreenpoint.net/cerasa) | Warm brick between metal panels and orange balconies | #9F6752 |
| `w48995722` | [The Meyden](https://www.themeydenbellevue.com/) | Light stucco above brick and retail bays | #E4DDCE |
| `w192568972` | [Gregg's Bellevue Cycle](https://www.weinsteinau.com/projects/greggs-cycles) | Glazed bicycle showroom above street parking | — |
| `w192568975` | [Borgata Apartments](https://www.borgatabellevue.com/) | Beige and grey panels around private balconies | #CCBFAF |
| `w391935992` | [Park 88 Residences](https://www.park88.com/availability-by-floor-plan) | Broad glazing in metal frames | — |
| `w33725931` | [Meydenbauer Convention Center](https://www.visitbellevuewa.com/articles/post/meydenbauer-center-the-perfect-place-to-meet/) | Angular glass and metal theatre frontage | — |
| `w44336544` | [Library Square](https://www.apartments.com/library-square-bellevue-wa/1me65e6/) | Beige facade with small balconies | #DCC9AC |
| `w44336587` | [The Gardens at Town Square](https://www.aplaceformom.com/community/the-gardens-at-town-square-71221) | Beige walls with white trim and tall windows | #E1D3B8 |
| `w44391898` | [Nine Lake Bellevue](https://www.loopnet.com/Listing/9-Lake-Bellevue-Dr-Bellevue-WA/23311588/) | Brown office exterior with lake-facing balconies | #846450 |
| `w243990028` | [Alley 111](https://www.skanska.com/us/en/commercial-development/properties/alley111) | Glass and panelled upper floors | — |
| `w325852420` | [Skyline Tower](https://www.loopnet.com/Listing/10900-NE-4th-St-Bellevue-WA/6267728/) | Red-brown tower bands between dark windows | #884F42 |
| `w418863779` | [Bellevue City Hall](https://www.vincenthelton.com/bellevue-city-hall) | Horizontal metal cladding on the plaza side | — |
| `w160183437` | [The Crab Pot](https://tabelog.com/america/A5905/A590515/59002554/) | Grey timber exterior beside the lake | #939494 |
| `w145896289` | [Building 5 Medical Pavilion](https://www.overlakemedicalpavilion.com/) | Window bands set in light concrete | — |
| `w374778142` | [Crest Motor Inn - Sea-Tac](https://airportparkingreservations.com/lot-seatac-crest-motor-inn-sea) | Beige three-storey motel wing with brown trim | #CCB899 |
| `w246328444` | [Red Roof Inn](https://www.redroof.com/property/wa/seattle/rri304) | Red and brown brick guest wings | #A26750 |
| `w647567290` | [Avion Apartments](https://www.liveatavion.com/apartments/wa/seatac/photos) | Cream walls and red accents around four levels of windows | #E6D8B9 |
| `w160183271` | [40 Lake Bellevue](https://www.propertyshark.com/cre/commercial-property/us/wa/bellevue/40-lake-bellevue-drive-1/) | Beige walls and dark glazing on three office levels | #C6B8A5 |
| `w44613338` | [Brierwood Apartments](https://www.zumper.com/apartment-buildings/p821954/fantastic-location-wilburton-ne-8th-st-bellevue-wa) | Brick and stucco around an exterior stair | — |
| `w33724055` | [KidsQuest Children's Museum](https://www.parentmap.com/article/new-kidsquest-childrens-museum-downtown-bellevue-2017) | Grey walls with green entrance trim | #8C9792 |
| `w44611423` | [Bassett](https://stores.bassettfurniture.com/wa/bellevue/1152962/) | Glazed showroom between stone-clad entrance piers | — |
| `w160183571` | [I Love Sushi](https://www.loopnet.com/Listing/23-Lake-Bellevue-Dr-Bellevue-WA/3754368/) | White single-storey restaurant on piles | #E5E4DD |

The SeaTac municipal `FCode` and `Name` fields also identify Cedarbrook Lodge (`w647214563`, `w647214564`), Seattle Airport Hilton (`w348004785`, `w348004787`), Red Lion Hotel (`w647214559`), DoubleTree (`w647216767`) and SeaTac Inn (`w647567472`). Each matches its own city polygon with IoU at least 0.65, at least 72% coverage of each polygon and no runner-up above 0.17. These seven buildings have no linked shop tenants or mapped building type. They receive a regular window pattern without a speculative retail frontage. No tint is transferred from another hotel wing.

[Runtime entries](../src/building-review-wa-extra.js) and [offline checks](../dev/building-review-wa-extra.test.mjs) need no calls to county services or image hosts.
