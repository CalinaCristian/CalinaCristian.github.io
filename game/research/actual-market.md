# Actual Market, Piața Sfântul Ștefan 17

## Identification

[Catalog București](https://catalogbucuresti.info/) entry 17707, prepared by Burlacu Stefania on 14 September 2021, records a ground-floor shop with a pitched roof and an overall height of 4 m. The cadastral description places the Cerchez house and an annex on one former parcel numbered 13B. It describes subdivision and extension of the annex out to the street. The inventory uses the address displayed on the shop.

[OpenStreetMap address node 7153728635](https://www.openstreetmap.org/node/7153728635) lies within the gap but carries Strada Sfântul Ștefan 13A. Its tags give an address only. The printed 17 is based on the photographed fascia. There is no shop polygon in the Unirii pack. The model preserves [the southern building](https://www.openstreetmap.org/way/418249649), [the northern building](https://www.openstreetmap.org/way/178837511) and [the rear range](https://www.openstreetmap.org/way/178837519). The nearby archive pin on the southern boundary gives no evidence for recolouring that building. The shop adds no OSM wall observation.

## Street evidence

Nistor Cristina photographed the shop for Catalog București on 14 March 2020.

- [Front elevation](https://catalogbucuresti.info/img/17707/54849.jpg) fixes the three red canopy sections and end badges, address, ACTUAL MARKET and NON STOP lettering, raised left display, central entrance, low right window, grey frames, illustrated food graphics, blue bin and tiled steps. Between the red end pipes, the doorway occupies approximately the central fifth of the span. Its right leaf is open.
- [Detail view](https://catalogbucuresti.info/img/17707/54848.jpg) shows the blue bin on the upper step, the food prints and the lower sash divisions. The [street context](https://catalogbucuresti.info/img/17707/54850.jpg) establishes the two-storey neighbour to the viewer’s left and the building under scaffolding to the right.
- [Street photo by kaartcam, 2019, via Mapillary](https://www.mapillary.com/app/?pKey=337701501287848&focus=photo) confirms the under-canopy lights, deep doorway and the arched windows immediately to the right before scaffolding. [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
- [Esri World Imagery Wayback, December 2023](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/56102/19/189758/300178) shows the narrow red roof at the street between the two larger roofs. Its rear boundary is difficult to distinguish.

## Fit and limits

The street wall spans approximately 10.14 m from (572.094, −538.402) to (574.056, −548.347) in the Unirii driving projection. These positions follow the two nearest packed corners with clearance at both ends. The model estimates 7.5 m of depth, a skewed rear wall, a low ridge parallel to the frontage and 0.94 m of canopy projection. The pavement datum is 0.18 m and the highest seam reaches 4.18 m. Two 0.16 m steps lead up to the entrance. The wall and threshold have separate collision polygons. The reconstruction is omitted if the adjoining footprints change, a new footprint occupies the gap or the canopy edge reaches a road ribbon.

Food motifs use small coloured cutouts with open space between them. Shelving, checkout, cooler, cartons, produce and lamps are original 3D geometry visible behind the frames. The interior layout, stock, exact colours, hidden roof geometry, rear depth, tread dimensions and canopy projection are estimates. Signs represent the photographed period. The photographs do not establish current occupancy or opening hours. No image is embedded in the mesh.

The standalone [geometry tests](../dev/actual-market.test.mjs) check the packed site, changed neighbours, street and canopy clearance, duplicate faces, sign placement and sightlines through the displays and door.

## Adjoining villas at 13 and 13B

[OSM way 418249649](https://www.openstreetmap.org/way/418249649) combines two neighbouring houses under a single outline. The [view of the group from the south](https://catalogbucuresti.info/img/17642/thumbnail/54678_300x300.jpg) shows the ochre property at number 12 separated by a conifer and driveway from numbers 13 and 13B. The [driveway](https://www.mapillary.com/app/?pKey=204039578202051&focus=photo) and [join between the houses](https://www.mapillary.com/app/?pKey=164899698974038&focus=photo) are visible in kaartcam’s 2019 Mapillary sequence, CC BY-SA 4.0. The gap between this footprint and [way 541428914](https://www.openstreetmap.org/way/541428914) is about 9.4 m on the north–south axis. The bright red and darker tiled roofs meet at the rear jog in the Wayback view above.

ARCEN’s Catalog București profiles for both houses were prepared by Burlacu Stefania in 2021. Nistor Cristina took the photographs on 14 March 2020. The point at 44.434106, 26.116002 for number 13 falls south of the house. The point for 13B at 44.434367, 26.116090 falls in the southern half of the joint outline. The relative positions in the same photograph, the gate number, the distinctive windows and the rear return determine the split.

- **Number 13, ARCEN 17644**, has a basement, ground floor, upper floor and attic (D+P+1+M). The profile gives 10 m and a pitched roof. The [paired view](https://catalogbucuresti.info/img/17644/54680.jpg) shows the warmer peach wall, projecting glazed upper bay, high arched window, four tall windows, small dark porch and recessed balcony at the join. The southern volume uses an estimated 7.7 m eaves line, muted tile and an approximate peach colour of `#d7b291`.
- **Number 13B, ARCEN 17646**, is a 1926 house by Cristofi Cerchez listed as P+1, 8 m with a pitched roof. The [front](https://catalogbucuresti.info/img/17646/54687.jpg) shows the 13B gate pier, lighter render, crossed timber fence, twin lower windows and two roof masses beside the market. The [upper elevation](https://catalogbucuresti.info/img/17646/54689.jpg), [loggia](https://catalogbucuresti.info/img/17646/54690.jpg) and [decorated sash](https://catalogbucuresti.info/img/17646/54691.jpg) supply the four carved parapet panels, timber posts, rosettes and alternating discs and diamonds. The northern volume retains `#d1b484` and uses an estimated eaves height of 6.45 m.

The model extends the OSM rear return to the street to divide the roof planes. The shared 10 m envelope is the taller house’s maximum. Collision samples the same triangles as the rendered roofs, reaching 8 m over 13B. Both roof projections together cover the original 363.57 m² outline. Street walls are set back inside this footprint with fencing at the front. The setbacks, upper roof subdivisions, exact pitch, finish colours and window dimensions are estimates. The smaller carvings, timberwork, fence, porch and oriel are simplified. The rear faces are unverified. These are two architectural records for one mapped way.
