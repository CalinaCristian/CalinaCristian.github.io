# Skybridge Seattle Airport Hotel · 17338 International Boulevard

The [OSM building w246328436](https://www.openstreetmap.org/way/246328436) records twelve levels and one perimeter. The former model filled the entire perimeter to 39.4 m, leaving a short tunnel under a twelve-storey wing along the driveway. The tower actually stands behind a one-storey entrance and a separate western hall. The upper lounge projects beyond the window wall on two sides.

## Identifying the exterior

The [Marriott hotel gallery](https://www.marriott.com/en-us/hotels/seaaa-skybridge-seattle-airport-hotel/photos/) and [Hollander Hospitality](https://www.hollanderhospitality.com/ac-by-marriott-seattle-airport) identify the property and its rebranding. The older property photographs show Crowne Plaza signage and the city layer still names Holiday Inn. Match the footprint, bowed upper storey, side vents, entry roof and street address across sources. The game keeps the packed Skybridge name and POI. The small entrance plaque is an interpretation for navigation. The historical signs are omitted.

King County Department of Assessments photographs give the following views.

- [South](https://blue.kingcounty.com/Assessor/eRealProperty/MediaHandler.aspx?Media=6124800) shows the window grid, light horizontal panels, darker vertical fins and projecting lounge.
- [Southwest](https://blue.kingcounty.com/Assessor/eRealProperty/MediaHandler.aspx?Media=2846437) and [high western detail](https://blue.kingcounty.com/Assessor/eRealProperty/MediaHandler.aspx?Media=3143318) show the separate meeting wing and the vertical row of vents on the slab end.
- [Drop-off](https://blue.kingcounty.com/Assessor/eRealProperty/MediaHandler.aspx?Media=3143319) shows the open drive, wide fascia, support piers and shallow hipped roof.
- [North](https://blue.kingcounty.com/Assessor/eRealProperty/MediaHandler.aspx?Media=3143316), [northwest](https://blue.kingcounty.com/Assessor/eRealProperty/MediaHandler.aspx?Media=3143315) and [office return](https://blue.kingcounty.com/Assessor/eRealProperty/MediaHandler.aspx?Media=3143317) show the second projecting bow, side vents and partial lower glazing.

## Height checks

The [City of SeaTac building layer](https://services3.arcgis.com/DLryYCwhA8W7Jq7Q/ArcGIS/rest/services/Building_Footprints/FeatureServer/0) describes mostly unverified 2016 heights. Object 16824 places the flat main roof 116.8 ft above grade. Objects 16920 and 17134 begin 104.8 ft above the tower base and rise another 12 ft. Objects 16951 and 17064 distinguish the hipped drive and hall roofs. Objects 17104, 17154 and 17122 identify the 15–15.2 ft low wings. Object 17043 identifies the rooftop equipment room. The outlines are offset by a few metres relative to OSM. The model uses the packed perimeter, including both driveway nodes, and fits the internal divisions to it.

The [USGS King County 2021 cloud](https://s3-us-west-2.amazonaws.com/usgs-lidar-public/WA_KingCo_1_2021/ept.json) and [King County 2023 aerial](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2023/MapServer/tile/19/183447/84038) ([north tile](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2023/MapServer/tile/19/183446/84038)) cross-check those components. Samples use district x and z in metres, class 1 returns and a local 107.48 m ground reference. The last two rows report the 95th percentile to distinguish ridges from eaves. Other rows are medians.

| Component | x | z | Returns | Sample above ground | Model |
| --- | --- | --- | ---: | ---: | ---: |
| Tower | −799…−748 | 316…333 | 11,731 | 35.16 m | 35.16 m |
| South upper bow | −771…−756 | 334.5…337.5 | 416 | 35.15 m | 35.16 m |
| Equipment room | −782…−773 | 324…328 | 530 | 39.04 m | 39.4 m packed maximum |
| Lobby | −779…−747 | 341…344 | 26 | 4.51 m | 4.54 m |
| Hall | −814…−801 | 320…343 | 112 | 7.55 m | 7.78 m ridge |
| Drive | −790…−782 | 350…366 | 52 | 7.44 m | 7.48 m ridge |

## Implementation and limits

The [mapped service road](https://www.openstreetmap.org/way/333925964) retains its 11 ft legal height. The existing district estimate adds clearance and the road datum for a 3.7928 m underside. Four supports stand outside the six-metre estimated passage. Separate collision bands keep the space below the canopy and projecting upper lounge open. The two roof ridges use the same triangles for rendering and height tests.

The tower has a lobby, ten regular bands and one glazed crown. The front's fourteen nominal bays, pane divisions, lower windows obscured by vehicles and vegetation, column widths, southern curve, grille details, trim tones and roof pitches are visual estimates. The north curve follows the source vertices. The exact current branding, paint codes and appearance after renovation remain unverified. This is a geometry improvement for one previously surveyed building. It adds no additional confirmed wall colours.

The regression in `game/dev/seatac-skybridge.test.mjs` checks the actual packed source record, changed-source fallbacks, original POI, finite geometry, measured roof steps, passage width and clearance. At 1600 × 900, high quality, 13:00, summer clear, 58° vertical field of view, the south comparison uses camera (−811, 1.74, 399) looking at (−775, 16.8, 325). Both captures submitted 177 draws. The replacement contributes 4,168 triangles in the existing solid and roof batches. Full-frame triangle counts also depend on other visible geometry and moving actors.
