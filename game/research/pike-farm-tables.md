# Pike Place farm tables

## Sources and interpretation

The Market’s [Vilog Farm entry](https://www.pikeplacemarket.org/vendor/vilog-farm/) places farm tables in the Main Arcade. Its [Chang Farm](https://www.pikeplacemarket.org/vendor/chang-farm/) and [Thao Flowers](https://www.pikeplacemarket.org/vendor/thao-flowers/) profiles document hand-arranged bouquets including dahlias and sunflowers. [Frank’s Quality Produce](https://www.pikeplacemarket.org/vendor/quality-produce/) describes the daily preparation of its fruit and vegetable displays.

- [Visitor7’s Pike Place produce photograph, 30 November 2011](https://commons.wikimedia.org/wiki/File:Pike_Place_Market_Produce_1_(Seattle,_Washington).jpg) shows dense blocks of fruit in rising rows, green bin edges, many cards and a line of pendant work lamps.
- [Seattle Met’s market guide](https://www.seattlemet.com/news-and-city-life/2018/06/the-complete-revised-guide-to-pike-place-market-1) includes a [close view of peaches and nectarines](https://res.cloudinary.com/sagacity/image/upload/c_crop%2Ch_3333%2Cw_5000%2Cx_0%2Cy_0/c_limit%2Cdpr_auto%2Cf_auto%2Cfl_lossy%2Cq_80%2Cw_1200/0718-pike-place-fruit_dfogtx.jpg). The wooden dividers and contrasting light cards informed the bin fronts.
- [Argus Reisen’s Pike Place flower stand](https://www.argusreisen.de/assets/data/Bild333174.jpg) shows several tiers of closely packed bouquets under shaded lamps. [Jason Leung’s photograph, 15 September 2025](https://unsplash.com/photos/vibrant-flower-stall-with-sunflowers-and-dahlias-xpeP9bu1oIQ) informed the paper folds, petal colours and mixed bunches. The second photograph is a styling reference only.

The displays use original geometry, lettering and painted textures. No photographs are embedded. Crop selection, daily arrangement, card placement, woodwork, fixture count and dimensions are approximations. Generic product labels avoid assigning named vendors or prices to individual tables.

## Placement and checks

The current scene has 17 produce and nine flower displays across the three non-seafood Main Arcade counters, eight north pop-ups and 15 open frontage displays. Each keeps the existing table centre and collision box. The north pop-ups use the street-facing yaw, with the low edge of the produce tray toward pedestrians. The two interactive salmon counters and separate decorative fish displays are unchanged.

All three groups share one material and one generated texture for the stock and cards. The 70 m distance rule hides those small items with the market planters. The frames and slatted crates remain visible. This is scene construction and has no effect on the saved map geometry.

`game/dev/pike-farm-tables.test.mjs` checks contact with the sloping tray, clearance of the item cards, street-facing signs, shared material, triangle budget and presence of both interactive fish stalls. For a walking-height check on a clear morning, look southwest from local (−62.29, 27.10) for flowers, (−64.92, 24.64) for vegetables and (−164.87, −66.39) for the north fruit stand.
