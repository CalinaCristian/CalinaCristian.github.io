# Casa Moșilor, Calea Moșilor 51

The Unirii drive uses [OSM way 1078908511](https://www.openstreetmap.org/way/1078908511).
[ACTIVE Property Services](https://www.spatii-de-birouri.ro/en/bucharest-casa-mosilor)
identifies this address and lists a ground floor and seven upper floors.
The drive uses the [street review](bucharest-street-heights.md) estimate of 27.8 m.
The listing supports the floor count. The metre height and construction
details below are visual estimates.

## Photographic evidence

[Property INDEX](https://www.propertyindex.ro/residential/calea-mosilor-51)
provides two useful angles.

- [Across Calea Moșilor](https://www.propertyindex.ro/uploads/2025/10/Calea-Mosilor-51-8.jpg)
  shows the dark ground glazing, pale stone base, narrow recessed row,
  three continuous glass ribbons separated by blue-green panels,
  horizontal metal edges and the narrow stone pier on the right.
- [From the church side](https://www.propertyindex.ro/uploads/2025/10/Calea-Mosilor-51-3.jpg)
  shows a longer white return with horizontal windows, a stone end bay
  with punched windows, and a pale crown behind the curved front.

## Scope and limitations

The six matched walls are edges 1 through 6 of the ten-point packed ring,
counting from zero. The four short street chords carry the bow. Mitred
panel edges meet at each turn. The blue-green face projects about 0.68 m
outward, with the outermost metal edge about 0.81 m from the wall. Its
underside and end returns are closed. The upper floors sit behind that
projection on the original wall line. The actual rooftop setbacks are
simplified to keep the existing flat roof, source walls and collision mesh.

The drive retains the existing storefront mask and shop rendering. The
street chords use unlettered glazing. The photographs do not establish
current tenancy. The remaining walls, unseen rear details and the Old Town
visit stay outside this model. All geometry shares the existing wall and
detail batches.

The test in `game/dev/casa-mosilor.test.mjs` checks both ring directions,
joins, shop clearance, projection, triangle count and fallback on a changed
outline or profile. To compare the two photographs, use the clear summer
Unirii drive at 13:00 with a 58° vertical field of view. The frontal
camera is at `(-171, 1.77, -360)` facing `(-185, 12.5, -383)`. The oblique
camera is at `(-179, 1.77, -354)` facing `(-188, 13, -384)`.
