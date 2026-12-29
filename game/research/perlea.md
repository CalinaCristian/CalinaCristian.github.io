# Courtyard and corner apartments in the Cișmigiu visit

The original near extract supplies the outlines. The [scene](../src/spots/scenes/cismigiu-apartments.js) checks them before substituting six individual buildings. [The cache test](../dev/spot-native-cache.test.mjs) checks the rendered height and collision ring for each one. Only the observed elevations have this level of detail. Reverse walls, balcony depths, finishes, glazing and roof details are approximations.

## Ionel Perlea 4

At [No. 4](https://www.openstreetmap.org/way/163639743) the [property listing](https://www.propertyindex.ro/residential/ionel-perlea-4) locates the building at 44.434915, 26.087103 inside the small detached outline. The [courtyard elevation](https://www.propertyindex.ro/uploads/2024/10/Ionel-Perlea-4-6.jpg) matches the [front](https://catalogbucuresti.info/img/2628/9213.jpeg) and [side](https://catalogbucuresti.info/img/2628/9214.jpeg) views by Andreea Dobrescu, 17 February 2018, ARCEN 2628. The catalogue gives a ground floor and three upper levels, 12 m and a pitched roof. The game estimates a low hip. The three stepped faces have a garage, projecting stair bay and two recessed balconies. The courtyard is paved.

Five segments of [Calea Plevnei 11–13](https://www.openstreetmap.org/way/163639755) inside that court used to repeat the exterior retail frontage. Their ground floor now has plain walls with residential windows. The shop layer remains on the [outer street](https://catalogbucuresti.info/img/10848/36341.jpg). The renderer only adds infill where a shop face was removed. The seven-level slab keeps the normal source geometry and colliders.

## Johann Gutenberg and Silfidelor

The [view along the square](https://catalogbucuresti.info/img/2632/9223.jpeg) shows a straight central apartment front flanked by two rounded buildings. ARCEN 2632 identifies [Gutenberg 14](https://www.openstreetmap.org/way/163639740) from its address and [balcony pattern](https://catalogbucuresti.info/img/2632/9222.jpeg). The survey records eight levels and a flat roof. Its approximate 18 m height would give just 2.25 m per level. To avoid compressing the glazing the game uses an estimated 2.9 m per level, 23.2 m overall. Alexandra Dinu photographed the block on 17 February 2018.

At [No. 16](https://www.openstreetmap.org/way/251681733), [ARCEN 2633](https://catalogbucuresti.info/img/2633/9224.jpeg) and the [view from across the street](https://www.propertyindex.ro/uploads/2024/09/Johann-Gutenberg-16-01.jpg) show the dark stair window, curved balconies and smaller top windows. The recorded ground floor, five upper floors and attic guide the seven rows. The survey's 16 m is approximate. The model estimates 21.5 m by comparison with No. 14.

[Silfidelor 4](https://www.openstreetmap.org/way/163639751) has a second, smaller [rounded corner](https://www.propertyindex.ro/uploads/2024/09/Silfidelor-4-02.jpg) to the right of No. 14. The model estimates seven levels and 22.3 m from the relative heights. The parapet and any roof set-back have not been measured. Both rounded fronts use curved slabs outside the original corner segments above head height. The base keeps each original polygon.

## Gheorghe Lazăr

[ARCEN 10321](https://catalogbucuresti.info/img/10321/34831.jpg) shows three neighbours in order from the pink mansard on the corner. The [closer view of the middle one](https://catalogbucuresti.info/img/10342/34888.jpg), ARCEN 10342, places ivory roughcast beside a bank of recessed balconies. Both photographs are by Alexandra Ioniță, 19 October 2019. The OSM address is [5A](https://www.openstreetmap.org/way/39340326), while the survey uses No. 7. The pins, building shapes and adjacency establish the match. This corrects an earlier reference to the opposite side of the intersection. The five OSM levels take precedence. ARCEN lists a slope, whose geometry above the parapet is unresolved.

Beyond it, the [six mapped levels of 5B](https://www.openstreetmap.org/way/39340327) have warm ochre projections in a darker frame. The pattern below the visible bays and the flat top remain inferred. The colour observations for this group are in [the new survey](spot-survey-perlea.json) and [the corrected sightline](spot-survey-garden-sightlines.json).
