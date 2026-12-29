# Smârdan 19–27 in the Old Town walk

The four models follow the east side of Strada Smârdan, south of Lipscani.
The [ARCEN Catalog București](https://catalogbucuresti.info/) photographs
are by **Mădălina Bold**, 8 March 2020. Antonia Flueraș prepared the
inventory cards on 25–26 February 2021. **Property INDEX** supplies the
second set of views. The file paths show August 2024 uploads. Capture dates
are unconfirmed. The game uses original geometry and embeds no photographs.

| ARCEN address and OSM outline | ARCEN views | Property INDEX views | Street detail used |
| --- | --- | --- | --- |
| [19](https://www.openstreetmap.org/way/1560544910) | [14539](https://catalogbucuresti.info/img/14539/46503.jpg), [second view](https://catalogbucuresti.info/img/14539/46504.jpg) | [Columns](https://www.propertyindex.ro/uploads/2024/08/Smardan-17-07.jpg) | Two column shafts between central balconies, horizontal courses, seven rectangular bays and a closer row of nine arched openings. |
| [21](https://www.openstreetmap.org/way/1560544911) | [14556](https://catalogbucuresti.info/img/14556/46551.jpg) | [Cover](https://www.propertyindex.ro/uploads/2024/08/Smardan-19-4.jpg) | Protective cloth above dark hoarding. A folded surface and muted red band suggest the cover without reproducing its graphics. The wall colour and openings behind it remain unknown. |
| [23–25](https://www.openstreetmap.org/way/1560544915) | [14557](https://catalogbucuresti.info/img/14557/46553.jpg) | [Loggia](https://www.propertyindex.ro/uploads/2024/08/Smardan-23-04.jpg), [paired façades](https://www.propertyindex.ro/uploads/2024/08/Smardan-25-03.jpg) | Ochre loggia with three arches over a large round-headed opening. The adjacent pale four-bay frontage has two outer iron balconies and a stone balustrade. |
| [27](https://www.openstreetmap.org/way/1553990624) | [14558](https://catalogbucuresti.info/img/14558/46554.jpg) | [Street elevation](https://www.propertyindex.ro/uploads/2024/08/Smardan-27-03.jpg) | Chamfered projecting bay, seven openings across the longer wall, continuous iron balcony and dormers. |

## Interpretation and limits

The first two Property INDEX filenames use different numbers from ARCEN.
Their visual sequence places the protective cover next to the ochre loggia.
The model uses the [inventory addresses](smardan-streets.md) and retains the
unidentified strip w1560544907 between the columns and the screen. The
construction cover reflects the available photographs. Its current presence
is unconfirmed. A new mapped shop or wall colour at 21 disables the screen.

The [existing height estimates](bucharest-inventory.md) remain 12, 13, 13
and 13 metres. The visible tiers at 23–25 and 27 follow the photographs.
The inventory counts more levels than are clearly visible on the street.
The geometry leaves the original heights, roofs, footprints and collision
volumes intact. Bay proportions, projection depths, tints, dormer shapes and
the split of the shared edge at approximately 35% are estimates from the
views. Shop interiors and awnings remain illustrative. The two repositioned
name boards use the OSM entries for
[St. Patrick](https://www.openstreetmap.org/node/1416513554) and
[Pinacoteca Vernissage](https://www.openstreetmap.org/node/10775973110).
The placement applies only while each POI remains within its outline.

The [street module](../src/spots/scenes/smardan-fronts.js) replaces generic
trim on these four outlines in the Old Town visit. Six matched daylight
views at 1350 × 759 showed one extra draw call and 8,894–9,010 additional
submitted triangles per view. The [focused tests](../dev/smardan-fronts.test.mjs)
check that the trim fits one mesh under 10,000 triangles, that the source
cache is reused and that open shop glazing remains clear at eye level.
