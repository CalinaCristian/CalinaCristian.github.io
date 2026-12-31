# Avenue Bellevue, north wing

## Why the motor court was blocked

The [layer 1 retail outline](https://www.openstreetmap.org/way/1223091246) and [upper floor](https://www.openstreetmap.org/way/1223091251) share all 35 vertices. Extruding the outline to ground level filled the court. The overlap pass then removed all five mapped parts, leaving a tunnel cut through a solid storefront along [Avenue Square](https://www.openstreetmap.org/way/1222672054).

The [February 2026 leasing plans, pages 10–11](https://cbaimage.commercialmls.com/content/upload/photos/pdf/FL/69a0cbaeccbe2f637ccf1d6d_avenue_bellevue_retail_brochure_february_2026.pdf#page=10) distinguish the open ground floor from the retail floor above. The [architect's site description](https://www.weberthompson.com/project/avenue-bellevue/) provides wider context.

| OSM part | What the ground plan shows | Mapped area |
| --- | --- | ---: |
| [1223667608](https://www.openstreetmap.org/way/1223667608) | Backing wall along the south side | 38.39 m² |
| [1223667609](https://www.openstreetmap.org/way/1223667609) | Stair enclosure near the eastern entrance | 26.04 m² |
| [1223667610](https://www.openstreetmap.org/way/1223667610) | Square enclosure between the drive and garden | 9.31 m² |
| [1223667611](https://www.openstreetmap.org/way/1223667611) | Service enclosure with doors on the north side | 25.87 m² |

These four footprints total 99.61 m² under a 1,082.20 m² plate. The game keeps the outline as their parent and uses the original five OSM part rings for visible geometry and collision. The single-level ground parts retain their estimated 4.2 m tops inside the floor above. The underside starts 3.44 m above model zero, preserving the covered road's estimated 3.2 m clearance above its 0.24 m surface. The upper floor roof retains the district estimate of 7.2 m. Neither the levels nor the alignments provide a surveyed height.

## What the photographs support

* [Sozinho Imagery for DCI Engineers](https://www.dci-engineers.com/uploads/projects/_simpleGallery/Avenue-MUST-CREDIT_Sozinho-Imagery_OK-5.jpg) shows the curved upper wing between the towers, its continuous dark glass and bronze vertical fins. The existing upper wall estimate is `#836550`. [Project page](https://www.dci-engineers.com/work/avenue-bellevue)
* The [courtyard photograph](https://static.wixstatic.com/media/f152da_c4bb582a9acd4e5fbee08c21f1651c93~mv2.jpg/v1/fit/w_2500%2Ch_1330%2Cal_c/f152da_c4bb582a9acd4e5fbee08c21f1651c93~mv2.jpg) from [Art on the Avenue](https://www.avenue.art/) shows a pale round column, light soffit, bronze fascia, louvres above the glass and warm horizontal panels behind the garden. The garden enclosure and its visible panelled return use the existing estimate `#ba9375`.
* The other three ground parts have no individual colour evidence. They use neutral material defaults. The model does not assign any new verified wall or roof colours. The side and rear bay spacing, columns, recesses and trims are approximations. Landscaping, public artwork, adjoining towers and shop interiors are separate from this correction.

## Checks

Run `node --test game/dev/bellevue-avenue.test.mjs`. The tests load the actual Bellevue district, check all five OSM parts after overlap cutting, sample both lanes for vehicle collisions, check supports and both existing swatches, and verify fallback when the source or road dimensions change.

Chrome free roam at high quality also showed the open court from both street entrances and the pedestrian approach. The two comparison views use the same camera coordinates, lighting and weather on the baseline and revised build.
