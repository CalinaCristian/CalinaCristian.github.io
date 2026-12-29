# Heights and street elevations in central Bucharest

[Catalog București](https://catalogbucuresti.info/) is a building inventory by
[ARCEN](https://cultural.oar.archi/organization/asociatia-romana-pentru-cultura-educatie-si-normalitate-arcen/).
The [local ledger](evidence/bucharest-visits/arcen.tsv) records each matched
pin, address, profile year, floor notation, height in metres and a link to a
photograph. The profile years range from 2017 to 2022. Individual pictures
can be older. The game uses no embedded street photographs for these walls.

## Scope and limitations

The 436 records give 174 placements in Old Town, 139 at Parliament, 106 at
Cișmigiu and 45 at Arcul de Triumf. There are 28 overlaps. The Unirii drive
also has 253 of these outlines including scenery, and Romană has 12.
The [street sequence](shared-centre.md) places record 2599 next door to its
map pin. That building now has an individual profile outside this ledger.
Of the remaining records, 434 already had separate wall colour evidence.
This work adds information about their massing. It contributes zero new
colour observations.

The first pass used a unique survey pin inside each local OSM polygon, at
least one metre from an edge and outside its courtyards. We excluded
ambiguous pins, conflicting addresses, mixed heights and outlines with
parts, mapped measurements or existing individual models. The scene and
district tests project the points again using each extract's origin. The
original OSM coordinates and tags remain unchanged. A pin tells us which
building an inventory entry describes. It cannot establish the shape of
every roof or the finishes of every elevation.

The game treats the inventory's numeric height as the estimated total
including the roof. It counts P as the ground floor, Mz as a mezzanine,
numbered storeys as upper floors and R as recessed floors. D and S sit below
the ground floor and M belongs to the attic. The renderer simplifies
pitched roofs to hipped roofs with estimated rises. Roof terraces are flat.
The ledger's roof and rise columns describe these choices. Upper setbacks,
dormers, weathering and window layouts generally remain approximate.
Only 121 unambiguous residential and eight office outlines use a new occupancy
hint to suppress unsupported retail glazing. Mapped shops take priority.

The previous heights were building type defaults for 290 of the 437 records
in at least one visit. In 104 cases the change exceeds five metres. Street
lights under the eaves at Lipscani 82 and Gabroveni 26 and 41 lose four
spans where the former model allowed less than three metres of clearance
after the inventory correction.

Sapienței 2A is present in two extracts. Their rounded polygons produce
roof rises of 1.973 and 1.991 m. The ledger uses 1.98 m. Each visit retains
its fitted roof. Neither number is a measured roof rise.

Two records have a documented profile and unresolved colour. The screen at
[Smârdan 21](https://catalogbucuresti.info/img/14556/46551.jpg) hides the
wall. The 2021 inventory records four levels and 13 m. The photograph for
[Știrbei Vodă 65, corp 2](https://catalogbucuresti.info/img/7532/26611.jpg)
shows an access lane with several different finishes. The 2019 profile
records 25 m for the rear block with a recessed top storey. The street
building, the neighbours and their finishes are separate.

See the individual street models [near Antim](antim-elevations.md),
[on Știrbei Vodă](stirbei.md) and [in Piața Mihail Kogălniceanu](kogalniceanu-3.md).

## Strada Ion C. Filitti

Ioana Axente's photographs for ARCEN are dated 30 November 2020. The two
inventory profiles date to 2021. Both buildings previously stood 7.2 m tall
in the game and used the same shop and upper window layout.

- **[No. 4](https://www.openstreetmap.org/way/1456412451)** has a
  [blue-grey panelled façade](https://catalogbucuresti.info/img/15231/48406.jpg)
  and a [ribbed hotel entrance](https://catalogbucuresti.info/img/15231/48405.jpg).
  The profile gives 25 m and P+5+2R. The model follows the five front edges
  of the OSM ring and alternates narrow and wide openings. The two upper
  recesses are simplified within the envelope. The dark entrance identifies
  the [hotel](https://www.openstreetmap.org/node/7613023119). Five furnished
  bays use the [mapped restaurant](https://www.openstreetmap.org/node/7613023117)
  as the trade reference. Their furniture and the lettering are approximate.
- **[No. 6](https://www.openstreetmap.org/way/1456412453)** has a
  [projecting bay with angled windows and vertical fins](https://catalogbucuresti.info/img/15232/48408.jpg)
  above a [recessed entrance](https://catalogbucuresti.info/img/15232/48407.jpg).
  The inventory gives 22 m and P+5+M. The model has a closed soffit,
  horizontal courses, window grilles and a central relief. The warm brown
  estimate also has a [separate source](https://www.propertyindex.ro/residential/ion-c-filitti-6).
  The depth of the bay, window sizes and grille spacing are visual estimates.

These additional façades apply to the Old Town visit. The Unirii drive
shares their heights and roof estimates. Street trim uses two material
batches and the shared sign atlas. Collision, roof geometry and the solid
walls use the source renderer. A changed street edge or a missing hotel
tenant disables the affected detail.

## Rebuilding

Run `node tools/osm/build-visit-profiles.mjs --write` after editing the
ledger. Without the flag the generator checks the shipped table. Rebuild
the affected visit geometry with `game/dev/harness/tourist-source-bake.cjs`
and run `node --test game/dev/bucharest-inventory.test.mjs game/dev/spot-native-cache.test.mjs`.
The tests cover pin containment, OSM overrides, source volume tops, collision
footprints, the two Filitti elevations and the matched restaurant.
