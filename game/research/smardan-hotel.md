# Rembrandt Hotel and the Smârdan–Lipscani corner

[ARCEN’s Catalog București](https://catalogbucuresti.info/) documents the
three buildings at the northeast corner of the junction. Mădălina Bold
photographed them on **8 March 2020**. Antonia Flueraș completed all three
inventory cards on 25 February 2021. The heights and storey counts here
come from those cards. The [Old Town profiles](old-town-inventory.md)
retain the original OSM outlines and parts.

| Address and OSM building | ARCEN profile | Photographic evidence used |
| --- | --- | --- |
| [Smârdan 11](https://www.openstreetmap.org/way/1475160890) | 14531 · P+4E+2R · 22 m | [Straight on](https://catalogbucuresti.info/img/14531/46483.jpg) shows the brass-coloured grille above the right door, the three flagstaffs, the paired diamond transoms flanked by narrow windows on the second floor, the stone courses and the upper dormer. [From the north](https://catalogbucuresti.info/img/14531/46482.jpg) shows the projecting hotel sign on the left pier. |
| [Smârdan 13](https://www.openstreetmap.org/way/1456790593) | 14532 · P+3E · 13 m | [Smârdan elevation](https://catalogbucuresti.info/img/14532/46485.jpg) shows five main window axes, a short return, a circular stair window below the centre balcony, pale recessed plaster panels and the souvenir awning. The [diagonal entrance](https://catalogbucuresti.info/img/14532/46487.jpg) has a second balustraded balcony on scrolled brackets. Two window bays face Lipscani. |
| [Lipscani 29](https://www.openstreetmap.org/relation/19931924) | 14533 · P+6E+1R · 26 m | [Street elevation](https://catalogbucuresti.info/img/14533/46490.jpg) shows three vertical window groups, the darker rusticated base, a Greek key band, single outer and paired inner pilasters, fluted sections and square-scroll ironwork. The [oblique view](https://catalogbucuresti.info/img/14533/46489.jpg) shows the three air-conditioning units above the projecting middle cornice and the deep entrance lintel. |

## Interpretation in the Old Town walk

The [street model](../src/spots/scenes/smardan-hotel.js) mounts the details
on the final ground datum of the three existing solids. The short diagonal
entrance trim spans the two OSM edges at the bevel. The source collision
outline retains their bend. Lipscani 29 retains its courtyard. The two
upper hotel levels and the upper level of Lipscani 29 suggest the setbacks
through cladding, upper windows and projecting cornices. The depth of the
setbacks is unknown. The shared roof model keeps its existing pitched
surfaces. Bay widths, stone colours, projection depths, flag folds and
ornament are visual estimates. The pale centre flag carries no emblem.

The boards follow the local OSM records for
[Rembrandt Hotel](https://www.openstreetmap.org/node/2486324803),
[Pasteis de Nata](https://www.openstreetmap.org/node/8987690385),
[Tag Aperitivo Bar](https://www.openstreetmap.org/node/6324709233),
[Old Town Souvenirs](https://www.openstreetmap.org/node/2587594951) and
[Gregory’s](https://www.openstreetmap.org/node/6324709232). The latter has
a Lipscani 27 address on the corner footprint. The tenant names differ in
places from the 2020 photographs. The displays are illustrative. No named
ground-floor business is assigned to Lipscani 29.

All decoration uses original geometry and procedural textures. The
[regression tests](../dev/smardan-hotel.test.mjs) check the fit against
the mapped outlines, profiles, named tenants, collision solids and courtyard.
