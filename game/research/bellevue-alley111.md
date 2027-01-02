# Alley 111, Bellevue

The [OSM building w243990028](https://www.openstreetmap.org/way/243990028) is on the northwest corner of NE 8th Street and 110th Avenue NE. [GGLO's project description and photographs](https://www.gglo.com/project/alley-111/) place the retail space and pedestrian alley under apartments, with a roof deck above. [The other design team](https://www.hdltcollaborative.com/projects/alley-111) describes 12 stories and floor-to-ceiling windows. The [King County assessment](https://blue.kingcounty.com/Assessor/eRealProperty/Detail.aspx?ParcelNbr=1403300060) also records 12 stories. The published sources disagree on unit count, which is not used in the model.

## Photographic observations

- [Skanska USA, southeast corner](https://edit.skanska.com/en/us/commercial-development/properties/alley111/contentassets/alley111-001.jpg) shows the NE 8th elevation on the left and 110th on the right. Vertical warm and cool gray solid panels alternate with residential windows. Horizontal pale slab ends wrap the glazed corner. The measured wall tone in [the existing survey](wall-survey-seattle.json) remains #a3a19a. Metal, trim and glazing tints are visual estimates.
- [Alliance Partition Systems, both street walls](https://images.squarespace-cdn.com/content/v1/6039828c2508662df5741377/809fdcdd-d88c-4d41-88f7-942240adc520/Alley111.10_1200w.jpg) shows the dark central pier on the longer elevation, a glazed base with light piers and the corner bands. The image is on the [contractor's project page](https://alliancepartitions.com/alley-111-luxury-apartments).
- [GGLO, entrance](https://www.gglo.com/wp-content/uploads/2020/04/2012033_00_N162_cropped_2000x1100-1.jpg) shows the sheltered doorway, warm canopy soffit, slim frames and lighter upper panel courses. No capture date is asserted for these project images. They serve as references only.

## Implementation and limits

The driving scene preserves all eight packed edges, including both west-side returns, a flat roof, 12 mapped levels and the current 43.2 m estimate. The height follows the game's OSM level conversion. It is not a surveyed roof elevation. The 34.70 m south wall and 68.52 m east wall follow packed edges 2 and 1. Distances along the east elevation run north from the southeast corner. Story Coffee and Minamoto are separate mapped premises at 35.73 and 52.23 m. Each has a 5.6 m clear bay centered on its pin. The grille ends at 32.38 m. The renderer leaves their signs and 3D interiors to the existing POI pass.

The 5.2 m podium, 11 residential bands, 5.28 m corner strip, pier widths, projections, canopy and door locations are visual approximations. The street photographs do not resolve every window. The courtyard and north returns use simplified panel groups. The roof deck, individual tenant décor, planted terraces, exterior graphics and roof lantern are outside this façade pass. The detector rejects a changed outline, a different source height, explicit new colors, structural cuts, passages and the building-level shop flag.

## Verification

Run `node --test game/dev/bellevue-alley111.test.mjs game/dev/seattle-individual-heights.test.mjs` from the repository root. The packed building yields 776 wall triangles and 1,214 detail triangles in existing cell batches. Tests check the eight edges from base to roof, shop clearances, unchanged input and fallback behavior.

Chrome in Bellevue free roam at 1280 × 800, High, clear summer 13:00, 58° vertical FOV. For each pose below, coordinates give the eye and target in metres.

| View | Eye (x, y, z) | Target (x, y, z) |
| --- | --- | --- |
| NE 8th Street | 236, 1.84, −280 | 193, 15, −342 |
| Southeast corner | 231, 2.50, −301 | 199, 17, −338 |
| Story Coffee | 219, 1.70, −371 | 209, 2.20, −371 |
| Minamoto | 219, 1.70, −387.5 | 209, 2.20, −387.5 |

Across 18 matched poses with and without the Alley 111 branch, scene draw calls stayed the same. The highest observed values after the change were 190 draw calls and 310,087 rendered triangles. The two gallery views added 2,154 and 1,930 rendered triangles respectively. These are scene counts from still captures with the mirror disabled. They do not measure frame rate or isolate geometry from changes in streamed content.
