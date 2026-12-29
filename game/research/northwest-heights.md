# Pipera and Grozăvești street-height checks

These four footprints had flat roof profiles with a `style estimate` and no OSM height or floor count in the district packs. The review changes only their estimated dimensions and façade style. The metre values are rounded estimates from street photographs. No surveyed elevation was available. A future OSM height or level count takes precedence.

| OpenStreetMap way | Packed height | Reviewed height | Above-ground levels |
| --- | ---: | ---: | ---: |
| [Aurel Vlaicu Office Building](https://www.openstreetmap.org/way/62183415) | 11.6 m | 28 m | 8 |
| [Aurel Vlaicu metro entrance](https://www.openstreetmap.org/way/302720874) | 36 m | 6 m | 1 |
| [Edmond Nicolau campus hall](https://www.openstreetmap.org/way/231123140) | 23.2 m | 5 m | 1 |
| [Vasile Milea 2P](https://www.openstreetmap.org/way/413703560) | 11.6 m | 21 m | 6 |

## Aurel Vlaicu Office Building

The packed building name and the Bread & Spices bakery identify the office at Șoseaua Pipera 4. ACTIV Property Services lists two basements, ground and seven upper floors. Bliss separately reports eight above ground and two underground. [ACTIV property sheet](https://www.spatii-de-birouri.ro/bucuresti-aurel-vlaicu-office-building) · [Bliss building details](https://blissimobiliare.ro/ansamblu-birouri-aurel-vlaicu-office-building-floreasca-business-park-promenada-mall-bucuresti-304)

The glass façade wraps the chamfered corner. A repeating group of three panel rows spans one office floor. The shot from across the road shows the same three rows beside each upper window of the solid end strip, with the bakery below. [Mapillary, rsandu, 20 October 2017](https://www.mapillary.com/app/?pKey=798947154138180&focus=photo) · [Mapillary, rsandu, 8 January 2018](https://www.mapillary.com/app/?pKey=3554103784690499&focus=photo)

For scale I used the 12.88 m short side of the mapped rectangle. On the 1024 × 768 October view, the two vertical edges run approximately from (420,81) to (326,760) and (690,198) to (757,700). I back-projected these lines with the photo's perspective calibration, intersected their planes to get the vertical direction, then scaled the façade plane to the mapped width. Extending the roof edges past the chamfer puts the near corner around (387,67) to (396,70), opposite (690,198). Six repeats from (420,81) down to (333,708) span about 20.9–21.4 m after perspective correction, or roughly 3.5 m each. The January view shows the bakery occupying roughly one more such interval below the offices. Eight intervals give about 28 m. The roof sign is excluded. The chamfer and partly hidden base limit precision.

## Aurel Vlaicu metro entrance

The pack links both the station and subway entrance to this way. The metro emblem, glazed doors above the steps, low white fascia and adjoining kiosks identify a one-storey surface hall. The view across the planted strip shows the station name over the billboard. The towers stand behind it. [Mapillary, rsandu, 18 August 2017](https://www.mapillary.com/app/?pKey=578428649877159&focus=photo) · [Mapillary, rsandu, 12 October 2017](https://www.mapillary.com/app/?pKey=862601957655054&focus=photo)

In the October view the roof edge to plinth runs roughly from (465,362) to (480,528) at the mapped north wall. At about 29 m from the camera, a 166 px span and focal length of 792 px give about 6.1 m. The steps and recesses make the lower edge approximate. The review uses 6 m for the single above-ground volume.

## Edmond Nicolau campus hall

The college sign on the gatehouse, the blue bin and the fence identify the foreground. Behind them is a separate white hall with one high window band, a yellow pipe and a continuous low roof. The taller building alongside it has a separate mapped footprint. [Mapillary, rsandu, 10 August 2017](https://www.mapillary.com/app/?pKey=473168470408962&focus=photo) · [Mapillary, rsandu, 16 January 2018, hall](https://www.mapillary.com/app/?pKey=186302376652949&focus=photo) · [Mapillary, rsandu, 16 January 2018, adjacent wing](https://www.mapillary.com/app/?pKey=986313201773674&focus=photo)

In the January 16 view the roof to base at (338,237) and (347,432) spans about 195 px at 22 m with a 784 px focal length. In a second view the same wall spans roughly 144 px at 27.7 m with a 795 px focal length, around (650,255) to (678,399). The resulting estimates of 5.5 m and 5.0 m support a rounded 5 m hall. [Mapillary, rsandu, 19 January 2018](https://www.mapillary.com/app/?pKey=569004007416939&focus=photo)

For both low buildings the scale check uses the camera's computed position and orientation, the distance along the viewing ray to the mapped wall, and the focal length at 1024 px image width. Occlusion, camera pose and small offsets between the wall and footprint can shift the estimate. No dimensions transfer to other buildings.

## Vasile Milea 2P, Grozăvești

The Enel point in the pack matches the 2P address in the 2021 reopening announcement. The leasing sheet identifies the office beside the Basarab approach and gives a lower ground floor, ground and five upper floors. The six above-ground levels exclude the partially buried storey. [Enel reopening, 2 March 2021](https://cronicaromana.net/2021/03/02/enel-energie-muntenia-redeschide-magazinul-din-zona-grozavesti/) · [ACTIV property sheet and façade photographs](https://www.spatii-de-birouri.ro/bucuresti-vasile-milea-2p)

The long glazed face has a beige surround and stepped returns at the right. These match the 17.6 m edge and stepped end on the mapped outline. The opposite angle shows the stepped wall through the trees. [Mapillary, kaartcam, January 2019, front](https://www.mapillary.com/app/?pKey=768895080655998&focus=photo) · [Mapillary, kaartcam, January 2019, side](https://www.mapillary.com/app/?pKey=303958797900247&focus=photo)

I used the mapped corners for scale because the camera's nominal focal length did not reproduce the front width. From the recorded camera position their bearings differ by about 27°, at ranges of 33 m and 20 m. Fitting the two bearings to x ≈ 283 and 463 on the 1024 × 576 front view gives an effective focal length around 315 px and optical depths near 27 m and 20 m. The visible vertical spans of about 260 and 300 px imply roughly 22 m and 19 m. The rounded estimate of 21 m is less certain than the level count. The fence covers part of the base and the roofline reaches the frame edge.

Run `node --test game/dev/northwest-heights.test.mjs` to check the packed identities, runtime floor counts, roof heights, office rendering style and OSM precedence.
