# Seattle wall observations and exceptions

[Individual observations](wall-survey-seattle-extra.json) use one representative visible tone per OSM ID. The colour is a visual estimate under the photographed light. It does not specify the manufacturer's finish, every face, or today's paint condition. Glass and multi-material façades are especially sensitive to the view. An outline and its mapped part can describe the same wall. The Avenue north wing is one such case.

## Evidence

- [OSM](https://www.openstreetmap.org/copyright) footprints and active tags from the [Seattle extract](https://download.bbbike.org/osm/bbbike/Seattle/) identify the structure and the part. Coordinates of the packed rings locate them relative to street intersections and adjoining wings. The [municipal building layers](seattle-building-heights.md) help distinguish adjacent forms. Roof shape helps identify a structure but gives no wall colour.
- [King County](seattle-assessor.md) photos show individual elevations. Multi-building parcels need an independent visual match, such as the sequence of three separate mausoleum blocks or a named storefront. A parcel match alone does not identify an elevation. No assessor photo is included.
- [Avenue Bellevue, DCI Engineers](https://www.dci-engineers.com/work/avenue-bellevue) has two complementary views by Sozinho Imagery. The view from above the western tower also shows the exposed sides of Nordstrom and the Northeast Garage across NE 8th. [Bellevue Place](https://kdc.bellevuecollection.com/developments/bellevue-place/) shows the stepped office wing from the street side, including the pale mechanical enclosure and the west link.
- [The Bravern leasing plan, pages 9–11 and 13](https://cbaimage.commercialmls.com/content/upload/photos/pdf/FL/6914f4ca3c660a5a05fb2113_the_shops_at_the_bravern_retail_leasing_brochure_11.12.25.pdf#page=9) distinguishes the Hermès pavilion on the east side of the NE 8th court from the office base opposite it. The lower photograph on page 4 shows the NE 6th podium.

### The Bravern rooftop enclosure

The west face of [w1474780188](https://www.openstreetmap.org/way/1474780188) remains unresolved. The [DCI Engineers evening view](https://www.dci-engineers.com/uploads/projects/_carouselGallery/The20Bravern207_s.jpg) shows a small vertical panel on the narrow enclosure east of the larger louvred cap behind the former Neiman Marcus roof. In the 1468 × 1043 photograph the visible strip spans approximately x 554–586 and y 805–818. Strong warm lighting gives the panel an ochre cast. The foreground roof obscures the panel in the [daylight view](https://commons.wikimedia.org/wiki/File:The_Bravern_Building_2_and_The_Bravern_-_North_Tower.jpg). Neither view establishes the diffuse wall colour to use during the day. A [subsequent observation](wall-survey-bellevue-16.md) resolves the east face separately.

## Structures without an independent building façade

The following packed ways all have `building=roof` in the extract and an elevated canopy in the game. The tags identify a roof, irrespective of the presence of structures beneath it. Their posts, fascias or underlying rooms should not be counted as opaque wall observations for the roof.

| District | OSM ways |
| --- | --- |
| Bellevue | [w102742767](https://www.openstreetmap.org/way/102742767), [w1312371020](https://www.openstreetmap.org/way/1312371020) |
| SeaTac | [w364221558](https://www.openstreetmap.org/way/364221558), [w364221559](https://www.openstreetmap.org/way/364221559), [w469766789](https://www.openstreetmap.org/way/469766789), [w647214513](https://www.openstreetmap.org/way/647214513), [w647566517](https://www.openstreetmap.org/way/647566517), [w1167138987](https://www.openstreetmap.org/way/1167138987), [w433205179](https://www.openstreetmap.org/way/433205179), [w647566814](https://www.openstreetmap.org/way/647566814), [w647569414](https://www.openstreetmap.org/way/647569414), [w865527423](https://www.openstreetmap.org/way/865527423) |

In particular, [w433205179](https://www.openstreetmap.org/way/433205179) combines the fuel station POI with the 76 forecourt roof. The [assessor view](https://blue.kingcounty.com/Assessor/eRealProperty/MediaHandler.aspx?Media=8765451) shows exposed pump bays below a white fascia with an orange stripe. The shop behind the pumps has separate walls. A shop tint cannot describe this canopy.

| Other OSM record | Physical interpretation |
| --- | --- |
| [w688101298](https://www.openstreetmap.org/way/688101298) | `indoor=room`, `level=1`, `shop=vacant`. The whole polygon lies inside the [airport South Satellite](https://www.openstreetmap.org/way/23772637). The room has no independent building exterior. |
| [w838537614](https://www.openstreetmap.org/way/838537614) | `amenity=shelter`, `shelter_type=gazebo`, `bench=yes`. Treat as a shelter for review. These tags alone do not establish how much of each side is open. |
| [w1036137850](https://www.openstreetmap.org/way/1036137850) | `man_made=storage_tank`, `content=gas`. The cylindrical shell is visible below the line of fittings in the [2025](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2025/MapServer/tile/20/366874/168057) and [2023](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2023/MapServer/tile/19/183437/84028) county aerials. Its finish estimate describes the exposed curved side. |
| [w1064205117](https://www.openstreetmap.org/way/1064205117) | `man_made=tower`, `tower:type=cooling`. Review the industrial enclosure separately from conventional building façades. Other industrial footprints nearby do not inherit these tags. |

No remaining Seattle building is identified as wholly underground by the source tags. Multi-storey garages, accessible skybridges and plant enclosures can have visible exterior faces even when they lack occupied floors. Neither their use nor overlap with an outline warrants omitting their walls.
