# Covaci and Șepcari at Piața Sfântul Anton

These six street elevations use [OpenStreetMap](https://www.openstreetmap.org/copyright)
footprints and the [ARCEN Catalog București](https://catalogbucuresti.info/)
height estimates, including the pitched roofs. The photographs establish the
frontage sequence, colour families and visible features. The reconstruction
uses original geometry and drawn details. No photograph is used as a texture.

## Street evidence

| Address and OSM outline | Height and profile | Details and photographs |
| --- | --- | --- |
| [Covaci 16](https://www.openstreetmap.org/way/658220781) | 4 m, P | Cafeneaua Veche has a single storey, [four openings on the square](https://catalogbucuresti.info/img/14076/45209.jpg), a [splayed corner and long arcade](https://catalogbucuresti.info/img/14076/45210.jpg), [modelled cornice](https://catalogbucuresti.info/img/14076/45211.jpg), [lantern brackets](https://catalogbucuresti.info/img/14076/45212.jpg) and [radial fanlights](https://catalogbucuresti.info/img/14076/45213.jpg). See also [the restoration architect's photographs](https://www.popaescu.com/projects/cafenea). |
| [Covaci 14](https://www.openstreetmap.org/way/658220790) | 10 m, P+2E+M | The [mapped grocery](https://www.openstreetmap.org/node/7613013081) identifies this narrow frontage beside the café even though the ARCEN pin falls to its east. The [shop fascia](https://catalogbucuresti.info/img/13756/44333.jpg) sits below [two large windows, the iron balcony and a four-bay attic](https://catalogbucuresti.info/img/13756/44334.jpg). |
| [Șepcari 22](https://www.openstreetmap.org/way/658220784) | 10 m, P+2E | [Galeria Anton](https://catalogbucuresti.info/img/14078/45218.jpg) has six [round-headed openings](https://catalogbucuresti.info/img/14078/45219.jpg), rectangular upper windows with alternating pediments and two central balconies. The [head-on view](https://www.propertyindex.ro/uploads/2024/08/Sepcari-22-09.jpg) confirms the shop entrance and canopies. The profile applies to the parent outline. The individual parts retain their source dimensions. |
| [Șepcari 16](https://www.openstreetmap.org/way/658204358) | 7 m, P+1E | Lacrimi și Sfinți has [one row of seven windows](https://catalogbucuresti.info/img/14242/45660.jpg), [timber frames, medallions and flanking mouldings](https://catalogbucuresti.info/img/14242/45661.jpg) and a [cream awning](https://www.propertyindex.ro/uploads/2024/08/Sepcari-16-7.jpg). |
| [Șepcari 12–14](https://www.openstreetmap.org/way/658204355) | 22 m, P+4+2R | Oldtown Boutique Hotel has [four lower window pairs and a dark glass balcony in a projecting white frame](https://catalogbucuresti.info/img/6940/24488.jpeg). Its [entrance and lettering](https://catalogbucuresti.info/img/6940/24489.jpeg) sit at the right end beside number 10. |
| [Șepcari 10](https://www.openstreetmap.org/way/658204352) | 13 m, P+3 | The narrower house has [three bays, medallions and an iron balcony](https://catalogbucuresti.info/img/6939/24484.jpeg). Its [entrance and corbels](https://catalogbucuresti.info/img/6939/24485.jpeg) are separate from the hotel. A [brick party wall](https://www.propertyindex.ro/uploads/2024/08/Sepcari-12-14-11.jpg) faces the low shop at number 8. |

**Photo credits**. Dana Drăgoiu photographed Covaci 16 and Șepcari 22 on
1 November 2020, Șepcari 16 on 20 November and Covaci 14 on 22 November
for ARCEN. Tudor Rusu photographed Șepcari 10 and 12–14 on 11 November
2017 for ARCEN. Property INDEX hosts the newer comparison images in
its August 2024 directory. The photographer and capture dates are unknown.

## Why the hotel sign moves one frontage

The OSM extract identifies way 658204352 as the hotel. ARCEN's pin for
12–14 also falls on this outline. The [oblique street view](https://catalogbucuresti.info/img/6940/24490.jpeg)
and [newer view of all three buildings](https://www.propertyindex.ro/uploads/2024/08/Sepcari-12-14-08.jpg)
show Lacrimi și Sfinți, the hotel, then the three-bay house. The hotel
directly adjoins number 16. Its wider frontage matches the 10.9 m edge
of way 658204355 rather than the next 8.5 m edge. The
[aerial roof boundaries](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/56102/19/189766/300159)
and the [restaurant at 12–14](https://www.openstreetmap.org/node/10778202974)
support that placement. The game preserves the OSM IDs, names and outlines.
The model keeps the restaurant's mapped name, My Italy. [The hotel](https://hoteloldtown.ro/despre-noi/)
and the newer photo show Toro.

## Limits and checks

The two recessed hotel levels are suggested by stepped relief on a
solid envelope. The precise setbacks, ornament, bay depths, surface
colours, curtains and opening sizes are approximate. The grocery and
number 10 retain their original game shop windows. The other four
fronts use 26 individually placed furnished panes. Furnishings are
illustrative and number 10's current tenant is unconfirmed. The café
sign uses the longer OSM name.

[The regression tests](../dev/covaci-corner.test.mjs) check the source
rings, cache reuse, retained colliders, tenant placement, varied fittings
and a three-draw budget. The close detail drops out beyond 195 m from the
group centre. An opaque backing remains across both replaced shop faces.
