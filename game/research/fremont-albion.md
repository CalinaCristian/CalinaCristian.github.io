# Garage behind 3647 Albion Place North

In [photograph 21](https://ssl.cdn-redfin.com/photo/1/bigphoto/658/1725658_21_1.jpg) from [NWMLS 1725658](https://www.redfin.com/WA/Seattle/3643-Albion-Pl-N-98103/home/119718), the photographer faces east from the alley along the driveway of 3643. The drive ends at covered parking below a narrow grey townhouse with a roof terrace. At the left edge, a pale wall meets the north side of that driveway. It has horizontal boards and a short row of high windows directly under a projecting eave.

## Attribution

[King County's 2021 orthophoto](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2021/MapServer/tile/20/366010/167931) shows the south projection of [OSM way 234934702](https://www.openstreetmap.org/way/234934702) immediately north of this driveway. The [2025 view](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2025/MapServer/tile/20/366010/167931) confirms the alignment. The next detached garage, [behind 3649](https://www.openstreetmap.org/way/234934640), is about 10 m farther north.

[Parcel 1972202145](https://blue.kingcounty.com/Assessor/eRealProperty/Detail.aspx?ParcelNbr=1972202145) records a 220 square foot detached garage at 3647. The [assessor photograph](https://blue.kingcounty.com/Assessor/eRealProperty/MediaHandler.aspx?Media=5843089) shows the main house from Albion Place. The detached structure is uphill and behind it. The [earlier view from Whitman](seattle-fremont-outbuildings.md) was obstructed by trees.

## Model

The median sRGB sample at x 17–145, y 476–522 of the 1086 × 724 driveway image is (186, 171, 163), or `#baaba3`. A second patch at x 33–110, y 562–603 yields (180, 165, 157). The survey records the south face in the lighting of the photograph. The other wall finishes remain unconfirmed.

[The detail pass](../src/spots/scenes/fremont-albion.js) adds overlapping boards, a shaded eave and a high window with a pale blue-green sash on the 3.7 m south-facing projection. The left end of the opening falls outside the photograph. Four lights approximate the span. Sill height, board pitch and projection depth are estimates. The existing [3 m height and gable](seattle-visit-heights.md), OSM footprint, collision, terrain and cached volume are unchanged. The recessed sides retain their generic openings.

Run `node --test game/dev/fremont-albion.test.mjs` to check source precedence, both cache paths, the colour and the depth of the siding, glazing and eave.
