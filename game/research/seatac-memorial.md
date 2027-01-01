# Washington Memorial Park, SeaTac

[OSM way 439265091](https://www.openstreetmap.org/way/439265091) is the freestanding six-sided building west of the large mausoleum. [Bonney Watson](https://bonneywatson.com/cemetery/) shows [pink stone panels, blue-grey piers, high glazing and a pale projecting roof edge](https://bonneywatson.com/wp-content/uploads/2025/10/DSC04723-min.jpg). The clipped shrubs and roof corners match the [2025 King County overhead](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2025/MapServer/tile/20/366859/168072).

[SeaTac footprint](https://services3.arcgis.com/DLryYCwhA8W7Jq7Q/ArcGIS/rest/services/Building_Footprints/FeatureServer/0) object 17262 reports 22.7 ft overall and 14.8 ft at the eaves. The [height ledger](evidence/seattle-seatac/building-heights.csv) retains its Gable classification. Both the [2019](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2019/MapServer/tile/20/366859/168072) and [2023 aerials](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2023/MapServer/tile/20/366859/168072) show hips on all six sides and a smaller raised cap. The [scene model](../src/seatac-memorial.js) follows those edges within the original 4.5–6.9 m range and keeps the mapped wall perimeter.

The cap width of 26% of the main span, the 46 cm step, the apron depth, the trim colours and the mullion spacing are visual estimates. Only the visible elevation supports the glazing pattern repeated on the other sides. The model omits fine inscriptions. The cap and main roof share the same triangles for rendering and collision. The decorative apron sits outside the footprint.

## Three mausoleum blocks along the east path

[King County assessor photo 4078023](https://blue.kingcounty.com/Assessor/eRealProperty/MediaHandler.aspx?Media=4078023) looks up the row from the south. The square southern block has three stone bays facing the path and memorial tablets on its end. The longer middle block has a dark inset. The split block stands beyond it. The three separate roof plates match the 2025 county tiles below. SeaTac footprint 16965 combines the north and middle sections. Both it and 17191 in the south report flat roofs. The game keeps all three OSM outlines, including the north recess and both gaps.

| OSM way | 2025 aerial | Interior returns, median elevation | East ground returns, median elevation | Model height |
| --- | --- | --- | --- | --- |
| [647569260](https://www.openstreetmap.org/way/647569260) | [North](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2025/MapServer/tile/20/366854/168074) | 1,068 at 134.435 m | 171 at 130.170 m | 4.3 m |
| [647566531](https://www.openstreetmap.org/way/647566531) | [Middle](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2025/MapServer/tile/20/366855/168074) | 2,273 at 134.080 m | 194 at 129.075 m | 5.0 m |
| [647569907](https://www.openstreetmap.org/way/647569907) | [South](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2025/MapServer/tile/20/366856/168074) | 545 at 133.430 m | 73 at 128.400 m | 5.0 m |

The [USGS King County 2021 cloud](https://s3-us-west-2.amazonaws.com/usgs-lidar-public/WA_KingCo_1_2021/ept.json) shows a steep cross slope. Median ground on the west stands roughly 4 m above the path. For each block, project EPT levels 4–10 into the SeaTac game frame. Take the median class 1 elevation inside its OSM polygon inset by 1.35 m. Subtract the median class 2 elevation along that block's north–south extent from 0.7 to 4 m east of its easternmost vertex. Round the difference to 0.1 m. The southern roof has some high tree returns. The north and south end slices of that block both show a lower roof surface around 133.3–133.4 m.

These estimates describe exposed height on the path side of a flat game terrain. They retain the automatic survey's exclusions for mismatched outlines and slope in the district ledger. The facing colours come from the existing [wall review](wall-survey-seattle-extra.json). Bay depths, coping colour, the memorial grid and its repetition on less visible ends are visual approximations. The uphill side is plain. There are no inscriptions or invented storey counts.

## Two outbuildings in the eastern yard

[Way 647566885](https://www.openstreetmap.org/way/647566885) and [way 1299559359](https://www.openstreetmap.org/way/1299559359) both lie within King County parcel 2823049080. The [SeaTac planning submission](https://www.seatacwa.gov/home/showpublisheddocument/37947/638623341455070000#page=1) identifies the parcel as part of Washington Memorial Park. The [assessor photographs](https://blue.kingcounty.com/Assessor/eRealProperty/Detail.aspx?ParcelNbr=2823049080) include the nearby florist, office and garages. None gave a secure match to these two smaller buildings. Their former residential shutters were procedural. The [service building model](../src/seatac-service-buildings.js) uses a simple panel treatment as a placeholder. Neither vertical finish is verified.

### Two stacks above the western gable

Two round openings near the north end of this roof are visible in [2019](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2019/MapServer/tile/20/366857/168077), [2021](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2021/MapServer/tile/20/366857/168077) and [2025](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2025/MapServer/tile/20/366857/168077). The centres in the 2019 tile are around (172, 24) and (201, 7) in pixels. The [wider 2025 aerial](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2025/MapServer/tile/19/183428/84038) shows the path and trees. Retain SeaTac object 15892's gabled form, one storey and nominal ridge height of 4.4 m. Its 12 ft eave measurement implies only a 0.7 m rise. A denser check supports a steeper roof.

Use the same 2021 point cloud and projection as above. Measure relative to city base 383.8 ft (116.98 m). Centre the local frame at (−760.499, −632.230) in district metres with lateral axis u = (0.980395, −0.197040) and longitudinal axis v = (0.197040, 0.980395). The median ground elevations in the strips immediately north, east and south are within 0.10 m of the city base. Use half-metre-wide transverse bins between 2.8 and 4.9 m above that base.

| v range | West slope, u and median height | Ridge, u and median height | East slope, u and median height |
| --- | --- | --- | --- |
| −5 to 0 m | −2.5 m, 3.23 m | 1 m, 4.55 m | 4.5 m, 3.24 m |
| 0 to 6 m | −2 m, 3.25 m | 1.5 m, 4.55 m | 4.5 m, 3.30 m |

The model uses that 1.3 m rise with a 3.1 m eave and aligns the ridge with the original OSM plan. The ten returns above 5 m within |u| < 1 and −3.6 < v < −0.4 have median height 6.33 m. Two similar returns between u = 2 and 4 give 6.18 and 5.99 m. The rims use 6.3 and 6.1 m, with lower confidence in the second. Their positions follow the observed separation relative to the ridge, adjusted to the mapped roof. Radii, lip thickness, metal appearance and opening depth are visual estimates. No use is assigned to either stack.

### Low roof east of the trees

Retain the [4 m height estimate](seattle-building-heights.md). Sample the clearer east strip of the [2019 aerial](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2019/MapServer/tile/20/366856/168078). Pixel columns 133–156 and rows 150–215 inclusive have median sRGB (183, 178, 172), or `#b7b2ac`. Over the same area the medians are (195, 188, 170) in [2021](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2021/MapServer/tile/20/366856/168078) and (179, 176, 155) in [2025](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2025/MapServer/tile/20/366856/168078). Tree shadow makes the later images less consistent. The 2019 estimate applies to the roof only.

The [tests](../dev/seatac-roof-sections.test.mjs) check source overrides, both original outlines, roof slopes, stack clearances and the continuing absence of verified wall colours.
