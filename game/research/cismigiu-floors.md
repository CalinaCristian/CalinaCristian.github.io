# Cișmigiu building floor counts

[The visit](../src/spots/reviewed-floors.js) uses the recorded number of occupied levels above ground.
Basements are excluded. A mansard contributes to the silhouette but adds no extra row to the main wall.
The scene estimates heights and roof pitches. These sources provide no measured roof elevations.

| OSM building | Above ground | Main wall rows | Evidence |
| --- | ---: | ---: | --- |
| [Cișmigiu House, Ostașilor 8](https://www.openstreetmap.org/way/1158251739) | 7 | 7 | [Cons-Construct](https://www.consconstruct.ro/index.html) lists the ground floor, three upper levels and three more set back. [Korter](https://korter.ro/cismigiu-house-bucuresti) corroborates the total. |
| [Volo Hotel, Schitu Măgureanu 6](https://www.openstreetmap.org/way/163639742) | 8 | 7 | [ISU București-Ilfov, p. 217, row 55, permit 1030345](https://isubif.igsu.ro/resources/faa6660a-2031-4666-825e-221eea0424f1.pdf#page=217) records a basement, ground floor, six upper storeys and mansard. |
| [Hotel Venezia, Pompiliu Eliade 2](https://www.openstreetmap.org/way/170814776) | 6 | 5 | [Hotel directory](https://en.quierohotel.com/hotels-bucarest-hotel-venezia-1C28035.htm) lists six floors. The [operator’s exterior](https://assets.builderassets.com/site-media/988/bucharest-venezia_exterior-4.jpg) shows four rows above the entrance and a fifth in the mansard. |

The Ostașilor [address node](https://www.openstreetmap.org/node/2845424247) is inside the
[apartment building](https://catalogbucuresti.info/img/10170/34351.jpg). The [ISU register, p. 278](https://isubif.igsu.ro/resources/faa6660a-2031-4666-825e-221eea0424f1.pdf#page=278)
confirms 28 apartments and Sector 1, matching the project manager’s sector despite a discrepancy in the listing.
The visit represents all seven levels on the single mapped outline. The three upper setbacks have no measured depths here.

For Volo, the register gives a conflicting sector and abbreviates the street type. The [hotel listing](https://www.bucuresti-hotel.com/hotels/volo_hotel.php)
and [entrance photograph](https://www.mapillary.com/app/?pKey=379961743182060&focus=photo) identify the same
hotel, street and number. Its [rounded balcony corner](https://www.hotels.com/ho353753/volo-hotel-bucharest-romania/)
matches the southwest corner of the outline. The rooftop form is an estimate based on the permit.

The [regression tests](../dev/cismigiu-floors.test.mjs) check the profiles, their projected roof coverage
and precedence of mapped dimensions, revised footprints and building parts.
