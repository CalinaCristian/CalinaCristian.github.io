# Biserica Scaune · Strada Scaune 2

The Old Town visit used to close the [whole church](https://www.openstreetmap.org/way/129321533) with a 14 m flat roof. That covered the actual bell chamber. The replacement uses the native rings and one common terrain datum. It is limited to this exact combination of map vertices, building types and height tags. A changed footprint, a new part or new height evidence returns ownership to the standard builder.

| Element | Source | Appearance |
| --- | --- | --- |
| Nave | [w1180454943](https://www.openstreetmap.org/way/1180454943), total 9 m with 1.4 m roof rise | [Parish front elevation](https://www.bisericascaune.ro/media/bisericascaune/foto/57/original/biserica_scaune_4.jpg) shows five glazed arches, the central door, a cross-shaped tablet and paving. [ARCEN 14534](https://catalogbucuresti.info/img/4082/14534.jpeg) shows the roof return over the curved wall and a narrow opening above a double band. [Window detail](https://catalogbucuresti.info/img/4082/14535.jpeg) shows stone and iron. |
| Square base | [w1180294455](https://www.openstreetmap.org/way/1180294455), total 10 m including 0.7 m roof | [Side elevation](https://catalogbucuresti.info/img/4082/14534.jpeg) shows the short square shaft below the narrower bell chamber. |
| Chamber | [w1180294456](https://www.openstreetmap.org/way/1180294456), 14 m | [Parish tower detail](https://www.bisericascaune.ro/media/bisericascaune/foto/57/original/dsc_0068.jpg) shows tall louvres below arched bands. The eight faces sit around the rounder mapped drum. |
| Cap | [w1182204629](https://www.openstreetmap.org/way/1182204629), 14–17 m | [High view of the entrance](https://www.bisericascaune.ro/media/bisericascaune/foto/57/original/dsc_0063.jpg) and [ARCEN 14533](https://catalogbucuresti.info/img/4082/14533.jpeg) show a wide overhang, a tiled cap and a small cross. |

The [parish gallery](https://www.bisericascaune.ro/poze/biserica_scaune-57) and ARCEN views show brown tiles. The prepared roof colour tag is `#778899`. The visit uses a procedural tile finish and leaves the tag and mapped heights unchanged. The driving assembly retains its existing roof treatment.

Three mapped wall polygons support 27 piers and 25 metal railings. The two existing gaps at [the front gate](https://www.openstreetmap.org/way/1459898902) and [the side gate](https://www.openstreetmap.org/way/1459898901) remain open. The front paving tapers toward the mapped gate. The boundary is outside the generic barrier radius. This location is scenery outside the focused Lipscani walk and is shown from inspection cameras in the gallery.

## Limits and checks

The photos are partial and historical. The roof ridge layout, overhang, projected trim, mirrored side details, joint spacing, door and window proportions, path width and division between the cap and cross are visual estimates. The tablet has no inscription. The rear is simplified. The hedge, gate leaves and other planting are absent. The entry is glazed and closed. No building interior is implied.

The church and day centre have separate regression checks in [scaune-church.test.mjs](../dev/scaune-church.test.mjs). A dense set of downward rays covers the mapped nave. The test checks both openings, the four parts' separate collider heights, the stepped [day centre](scaune-house.md) and the absence of duplicate generic shells in the shipped cache.
