# SeaTac rooftops and covered parking

Geometry follows [OpenStreetMap](https://www.openstreetmap.org/copyright). The [City of SeaTac footprint layer](https://services3.arcgis.com/DLryYCwhA8W7Jq7Q/ArcGIS/rest/services/Building_Footprints/FeatureServer/0) supplies independent locations and building classifications. District coordinates are metres east and south. Heights use the [USGS King County 2021 point cloud](https://s3-us-west-2.amazonaws.com/usgs-lidar-public/WA_KingCo_1_2021/ept.json) and [survey ledger](evidence/seattle-seatac/roof-sections.csv). The cloud has no photographic colour channels. These observations provide **no new verified wall colours**.

## Bow Lake, 18113 31st Avenue S

The [county address points](https://services.arcgis.com/Ej0PsM5Aw677QF1W/ArcGIS/rest/services/SiteAddressPoints_Distribution/FeatureServer/0) locate this home between 18109 and 18117. The lower home in the [2023 county tile](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2023/MapServer/tile/20/366922/168085) has a strip of light roof along its south side, also visible [in 2025](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2025/MapServer/tile/20/366922/168085). City footprint 226 includes more than the [OSM house](https://www.openstreetmap.org/way/647216805).

Take the south end of the street front at (−557.8348, 1060.7994) as the origin. Measure across towards the north end and back perpendicular to that edge. The medians below use class 1 points over 1.6 m above the surrounding 104.11 m datum, within 0.2 m of each position. The datum uses 1,047 class 2 returns between 0.7 and 7 m outside the ring, with EPT depths 4 through 10.

| Across front (m) | 4–8 m back | 9–14.9 m back |
| ---: | ---: | ---: |
| −3.0 | 2.55 | 2.90 |
| −2.5 | 2.56 | 2.90 |
| 0.0 | 3.13 | 3.04 |
| 3.0 | 3.49 | 3.41 |
| 5.0 | 3.21 | 3.13 |

The model uses 3.1 m eaves and a 3.4 m crest. The lower parking roof sits 1.05 m behind the street front, measures approximately 8.4 by 3.4 m and reaches 2.55 m. The underside and posts are estimates. The [2023 listing](seatac-bow-fronts.md) resolves the street window and ribbed cladding. The collision model retains the mapped house and checks neighbouring footprints and road ribbons before adding the cover. The rear return has a separate, higher signal and is omitted. The neighbouring [18109 carport](wall-survey-seattle-bow-lake.md) has its own footprint and driveway surface.

## Windsor Heights

[OSM 647568722](https://www.openstreetmap.org/way/647568722) lies beside the parking area in the bottom right of the [2021 county tile](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2021/MapServer/tile/20/366896/168084). City 17225 records a one-storey, gabled Windsor Heights outbuilding. Its eastern corners are at x −573.15 and −573.25, about 1.2 m east of the OSM east wall. A deep inset within OSM loses the eastern slope.

Measure west from x −574.3734 in 0.4 m strips. Negative positions lie east of the OSM wall. Use the same class 1 height filter and the local datum of 122.61 m from 1,407 surrounding ground returns.

| Strip centre (m) | z 390.18–393.68 | z 393.68–397.88 |
| ---: | ---: | ---: |
| −1.3 | 2.65 | 2.63 |
| −0.5 | 2.91 | 2.88 |
| 1.1 | 3.28 | 3.27 |
| 2.3 | 3.03 | 3.01 |
| 5.1 | 2.60 | 2.60 |

The [2019 assessor photograph and aerial](seatac-cascade.md) place a covered porch on the west side. The north–south ridge is centred on the enclosure east of the porch. The 3.2 m crest preserves the survey's rounded 95th percentile. The [housing authority](https://www.kcha.org/find-housing/search-for-housing/windsor-heights/) describes the overall property. The use of this small structure remains unconfirmed.

## Skybridge hotel and service lot

The [2019](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2019/MapServer/tile/20/366894/168078), [2023](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2023/MapServer/tile/20/366894/168078) and [2025](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2025/MapServer/tile/20/366894/168078) county images show two low roofs on the hotel service side, with parking east of them. The [south outline](https://www.openstreetmap.org/way/647567754) wraps around an equipment recess. City 17154 shows this return against the hotel. The [north outline](https://www.openstreetmap.org/way/647567992) carries a small roof fixture. Its position uses the 2023 image at roughly (125, 70) in the 256 px tile. Its size and profile are estimates. Both retain their individual [survey heights](seatac-roof-sections.md). The game uses neutral panels in place of unsubstantiated retail displays.

At [1276579146](https://www.openstreetmap.org/way/1276579146) the [2023 image](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2023/MapServer/tile/20/366921/168081) shows two adjoining ribbed tops. Pixel medians for half-open boxes (181, 18, 197, 112) and (205, 23, 221, 119) give approximate roof colours #d8d2bf and #d3cdb8. Only the tops use these samples. The model fits both tops into the one OSM ring. The container-like side ribbing is an estimate. The [2025 tile](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2025/MapServer/tile/20/366921/168081) has deep shadow and a vehicle near the north end. Whether both boxes remain there is uncertain.

## Cascade courtyard, Hilton Seattle Airport

The [hotel wayfinding sign photographed in March 2026](https://upgradedpoints.com/wp-content/uploads/2026/04/Hilton-Seattle-Airport-Conference-Center-map.jpg) places the guest passage on the **east** edge of Cascade courtyard between the main hotel and rooms 2131–2242. On that sign north points right. The passage runs to the right of the red location marker. The [conference plan](https://images.squarespace-cdn.com/content/v1/6476f16d69facb6ffbb08840/30340eee-e4fe-4d71-a744-c5d04eadbfe7/SiteMap.jpg) uses north at the top. The [review photos](https://upgradedpoints.com/travel/hotels/hilton-seattle-airport-conference-center-review/) show other parts of the courtyard. They do not establish the wall colour of this link.

Use the [mapped footprint](https://www.openstreetmap.org/way/1035290129) for the location and collision outline. The [2019 county aerial](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2019/MapServer/tile/20/366905/168082) resolves three small features near the western edge of the 2.2 m wide roof. Their silhouettes remain visible in [2025](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2025/MapServer/tile/20/366905/168082). The roof returns sit roughly 1.2 m east of the ring. Sample the section in the survey frame and transfer its **relative** dimensions to OSM.

For z 604–626 m, use the local datum 108.24 m. The table shows return counts and median heights in metres, with west x −635.55 to −634.90 and east x −633.55 to −632.95. The east reading becomes the roof height in the ledger. City 16997 covers only a partial match, so its one-floor entry is not used.

| Band above datum | West | East |
| --- | --- | --- |
| 0.83–1.13 | 26 at 0.95 | 20 at 0.97 |
| 1.30–2.70 | 6 at 1.66 | 10 at 2.16 |
| 2.80–3.12 | 44 at 2.97 | 39 at 2.96 |
| 3.68–3.98 | 0 | 20 at 3.81 |
| 4.95–5.65 | 111 at 5.21 | 127 at 5.46 |

Between x −635.7 and −632.8, restrict to 5.7–6.4 m above datum. In z ranges 609–611, 615–618 and 623.5–626.5, groups of 10, 10 and 12 returns centre at z 609.97, 616.93 and 625.08 m with median heights 6.12, 6.12 and 6.13 m. The small rooftop fittings are visual details outside the sloped roof collision profile.

The hotel map establishes a guest corridor. [Two assessor views](seatac-cascade.md) show glass on both levels with an opaque inter-storey band. The measured west panel now has a local swatch. The glazing, bars and other faces use estimated tones. The continuous collision boundary remains intact.

## Concourse B

The [Port's gate map](https://www.portseattle.org/sites/default/files/2025-03/Web-ConcB_03.25.25.pdf#page=1) locates the lower boarding area by B11. The [2021 overhead view](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2021/MapServer/tile/20/366920/168050) shows the light upper surface at the bend of the [mapped link](https://www.openstreetmap.org/way/1340862557). In the [district LiDAR sample](seattle-building-heights.md), 136 ground points give a median of 115.60 m. Inside each leg by 0.4 m the median class 1 heights relative to that ground are 3.41 m east (24 returns), 3.21 m on the diagonal (46) and 3.12 m west (551). The game retains the OSM single storey and its estimated 3.2 m eaves, removes the inferred residential roof rise, and uses an approximate continuous level top. The [B11 apron photograph](seatac-b11.md) resolves an open western end and repeated supports above low side screens. The panel finish and upper glazing remain unverified.
