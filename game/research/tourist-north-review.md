# Cișmigiu and Arcul de Triumf

## Podul Mare

The [municipal engineering report](https://doc.pmb.ro/consiliu/sedinte/354/oz/6826.pdf#page=48) describes four ornamental piers, concrete parapets with metal grilles, an 11.80 m centre section and a clear width of 4.09 m. The [restored bridge photograph](https://cdn.g4media.ro/wp-content/uploads/2023/04/podul-mare-cismigiu.jpeg) shows pale moulded concrete, black lattice inserts, stepped capitals, enclosed globe lamps and a surface of small setts. The [reopening coverage](https://stirileprotv.ro/divers/bucurestenii-au-iesit-la-plimbare-in-parcul-cismigiu-dupa-finalizarea-lucrarilor-de-consolidare-la-podul-mare.html) also shows the lamps.

The scene matches the [crossing](https://www.openstreetmap.org/way/80943960) to its [arch outline](https://www.openstreetmap.org/way/1447243273). The new rails flank a 4.09 m corridor, with collisions along its edges and light points on four piers 11.80 m apart longitudinally. The paving pattern is procedural. The daylight view from either bank reads as a pale arch with dark open grilles. The 55 m detailed-tree radius keeps the placement budget intact.

The mapped crossing extends about 27.4 m between endpoints. The surveyed structure totals 24.30 m including two 6.25 m ramps. The scene keeps the mapped banks, estimated rise and constant area-derived width of about 5.06 m. It simplifies the widening at the ramps, the arch underside, pier mouldings, lamp ironwork, grille spacing and sett pattern.

## Arcul de Triumf

The [daylight aerial](https://resources.travellocal.com/wp/uploads/2026/03/16143046/Romania-Bucharest-Arch-of-Triumph-aerial-autumn-ss.jpg) shows light stone bollards joined by dark suspended chains. The [APIA view](https://static.apia.ro/template/images/single-img-1.jpg) shows a hard apron, a dark perimeter band with pale diamonds, and a darker strip through the arch.

The two [western](https://www.openstreetmap.org/way/1458985313) and [eastern](https://www.openstreetmap.org/way/1458985314) chain paths share 62 bollard locations with the furniture data. The stone jackets reuse those positions and each post has a single collision shape. A hard ground colour fills gaps between the mapped gravel and paving while preserving the asphalt service route. The diamond border is painted into the terrain and softens at ground level.

The model uses 54 hanging spans with matching collision walls. Six spans stay open for the mapped [signal approach](https://www.openstreetmap.org/way/1186890185) and [three](https://www.openstreetmap.org/way/1479986588) [island](https://www.openstreetmap.org/way/1479986589) [walks](https://www.openstreetmap.org/way/1479986590). These openings preserve playability. The photos do not establish the exact open bays, post profile, chain sag or diamond spacing.

## Cișmigiu path seating

The [park extract](https://api.openstreetmap.org/api/0.6/map.json?bbox=26.0875,44.4342,26.0937,44.4395) distinguishes six single seats (nodes 11193041094 through 11193041099), two metal bins (11193041116 and 11193041124), and benches with green paint, armrests and mapped directions (13563610134 and 13563610206). [A park photograph](https://commons.wikimedia.org/wiki/File:2017_Cismigiu,_banci_(2).jpg) shows green slats with dark supports. Applying this finish to untagged seats is an estimate.

The game retains the source coordinates. For 24 of the 44 mapped seats the rendered position and its collider move together toward the verge to clear the modelled path, by up to 3.85 m. These offsets accommodate the width of the walk and are not surveyed positions. The three affected walks are [80943966](https://www.openstreetmap.org/way/80943966), [753761843](https://www.openstreetmap.org/way/753761843) and [267943917](https://www.openstreetmap.org/way/267943917).

## Verification

The north scene tests cover source selection, bridge clearance and lamps, upward-facing continuous paving, individual bollard collisions and unobstructed walks. The desktop daytime guided crossing passed. Daylight views at both bridge approaches and beside the lake were below 1.46 million triangles, and the three island views below 1.03 million. Static audit counts with the features enabled match the comparison runs. Existing findings remain in both scenes, including geometry and overlapping-surface reports and three potential phantom colliders in Cișmigiu.
