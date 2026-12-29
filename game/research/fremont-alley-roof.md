# The round pavilion near Linden Avenue North

[Way 234930210](https://www.openstreetmap.org/way/234930210) is a
16-sided outline 5.8 by 5.9 m, centred at 47.651788, −122.349129.
The local source carries `building=yes` without a height or roof shape.
The [2019 county photograph](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2019/MapServer/tile/20/366010/167920)
and [clear 2021 view](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2021/MapServer/tile/20/366010/167920)
show a light circular roof with a small dark centre on the west side of
a rectangular platform. The [2025 view](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2025/MapServer/tile/20/366010/167920)
still shows the pale western edge through foliage. The rectangular building
immediately south is a different footprint.

The 2021 tile's 1,736 pixels 11 to under 26 pixels from (77, 197) have
median sRGB (206, 200, 186). The 69 pixels within 5 pixels have median
(88, 82, 80). The model uses these roof tones only. The wall keeps the
game's existing procedural tint for this location. Its material, colour
and openings remain unverified. The central disk's construction and use
are unknown.

## Height and shape

Use the [USGS 2021 point cloud](https://s3-us-west-2.amazonaws.com/usgs-lidar-public/WA_KingCo_1_2021/ept.json)
in [visit coordinates](seattle-visit-heights.md). Class 2 elevations
3 m west to 2 m east and 4 to 5.8 m north of the OSM polygon centroid give
37.30 m median (25 points, p10–p90 of 37.28–37.33 m). The alley to the
west is several metres lower. Use the immediate uphill platform.

Select class 1 returns within 4 m of the centroid between 39.8 and 41.65 m
to exclude the platform and the upper tree canopy. Fit elevation against
radius within 3.05 m of trial centres on a 5 cm grid, trimming residuals
over 16 cm. The best centre is 0.60 m west and 0.90 m north. The resulting
profile is approximately 41.76 − 0.537 × radius in metres, with 295 of 318
selected returns in the fit. The median elevation falls from 41.405 m for
the four central returns inside 0.7 m, to 41.19 m at 0.75–1.5 m and
40.39 m at 2.25–2.85 m. The slope confirms a low cone.

The [scene helper](../src/spots/scenes/fremont-alley-roof.js) preserves the
original ring and uses the fitted relative heights above the game terrain.
The eave is at 2.85 m and the cap rises from 4.02 to 4.20 m. The collider
retains the same plan and upper limit. The inferred centre offset was
used only to fit the measurements. No change was made to the map or OSM
coordinates. A remap or explicit building attributes disable the helper.
