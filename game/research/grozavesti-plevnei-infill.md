# Calea Plevnei at CREDITCOOP and Afluentului

Two single-storey fronts in the Grozăvești driving district. Locations and outlines are from [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Street photographs are credited below to Mapillary contributors under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). These are historical views. Neither site has a measured height. Image coordinates start at the top left and describe half-open pixel rectangles in the cited rendition.

## Calea Plevnei 230

[House w1453379411](https://www.openstreetmap.org/way/1453379411) contains [number 230](https://www.openstreetmap.org/node/2616070447) at 44.4469574, 26.0658648. Its 6.49 m street edge is the eighth segment of the packed ring, immediately left of [CREDITCOOP at 228A](https://www.openstreetmap.org/way/458458366) as seen from the road.

* [rsandu, 12 February 2021, frame 315265856704529](https://www.mapillary.com/app/?pKey=315265856704529&focus=photo). The low wall at far right lies between the taller eaves at left and the bank. The plaster between the corner and the dark window, above the separate pink street wall, gives a median of `#b19884` at (1853,743)–(1868,755) in 2048 × 1152. Winter light and vine shadows affect the result.
* [rsandu, same drive, frame 938300040279965](https://www.mapillary.com/app/?pKey=938300040279965&focus=photo). A second angle shows the same one wide opening, low hip, dark eaves and metal support in front, immediately left of the pole. Plaster at (856,791)–(878,804) is `#ae998c`. This is a cross-check within the same sequence.
* [Esri World Imagery Wayback 12718](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/12718/19/189733/300105) and [4905](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/4905/19/189733/300105), including the adjoining row 189732, help separate the deep, stepped roof from the tall neighbour. These mosaic versions are for alignment only.

The review records the hip and preserves the 3.2 m eaves and estimated 1.359 m rise. On an irregular outline like this one the roof builder approximates both hips and pyramids with a distance field. The actual ridge and the roof colour under the snow remain unverified. Street details include the window guard, lintel, eaves, downpipe, salmon surround, recessed buff panels, dark gate and trellis rail. The photograph does not establish the sill, lower panels, back elevations, position of every bar or clearance to the fence. The shallow screen hugs the frontage to keep the public verge and original collision polygon clear.

## Afluentului junction

[Commercial w1558619729](https://www.openstreetmap.org/way/1558619729) contains the [convenience store](https://www.openstreetmap.org/node/2534635566) at 44.4465986, 26.0663416. The fourth edge faces Plevnei. The third faces the side street.

* [tavi, 25 April 2021, frame 2852400911689916](https://www.mapillary.com/app/?pKey=2852400911689916&focus=photo). The teal strip at the right of the glass, below the roadside billboard and above the brown screen, measures `#467a71` at (1600,639)–(1637,682) in 2048 × 1152. At right, the sunlit inset panel between the pale uprights measures `#e1dcc3` at (1680,655)–(1734,682). The model uses separate surfaces for these finishes.
* [tavi, 12 August 2019, frame 846496085966482](https://www.mapillary.com/app/?pKey=846496085966482&focus=photo). The strip at (881,300)–(898,319) in 1024 × 576 appears darker in shade, `#265c56`. The window and screen provide the same visual anchors below the blank billboard.
* [tavi, 25 April 2021, frame 908297956409623](https://www.mapillary.com/app/?pKey=908297956409623&focus=photo). The 224 plate at far right appears on the neighbouring yellow wall. The [mapped 224 node](https://www.openstreetmap.org/node/2616070444) falls in the shop outline and [224A](https://www.openstreetmap.org/node/2616079776) in the [adjacent outline](https://www.openstreetmap.org/way/458458364). No number is applied to the shop, and the yellow wall is excluded from its sample.

The front has a single furnished grocery window, thin canopy with striped edge and brown ribbed screen. The return has a lower buff barrier, pale framed panels and rails. The large independent advertising board is omitted. The exact stock, hidden entrance, bay width, upper trim, screen setbacks and rail spacing are approximations. The flat cap, original 3.2 m estimate and one OSM collider are unchanged. Unseen walls use the base finish and do not count as additional observations.

## Regression checks

`node --test game/dev/grozavesti-plevnei-infill.test.mjs` reads the district pack and exercises height and finish precedence, the two ordered outlines, party-wall clipping, grade returns, room fit and the absence of duplicate shops. Both buildings retain one collider and matching camera positions in the before and after game captures.
