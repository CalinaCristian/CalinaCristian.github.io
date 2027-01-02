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
* The [service return](wall-survey-bellevue-service.json) has **partial evidence** in the same courtyard photograph. Between 49.5% and 57% across the image, just right of the bronze pier, a warm grey solid wall carries a small dark sign under a boxed soffit. The corner sits behind the garden, before the sloping handrail. Page 10 shows the stepped service enclosure in this opening, with the double doors farther west. The photographed corner in shade informs the estimate `#ab9b89`. The photographer cannot see the doors or the north side here. Their finishes and the soffit height are approximations.

## Bellevue Way approach

The [city access drawing, page 15](https://bellevuewa.gov/sites/default/files/media/pdf_document/2022/22-113949-LP.pdf#page=15) and the leasing plan agree on an enclosure north of the vehicular entry and a long backing wall on the south. Page 10 shows the stair entrance at its northwest corner, three piers opposite and an enlarged backing panel towards Bellevue Way. These elements stay within 23 cm of the original OSM outlines. The [entrance illustration](https://s.hdnux.com/photos/01/00/37/35/16906058/5/rawImage.jpg) published by [SeattlePI](https://www.seattlepi.com/lifestyle/food/article/Bellevue-restaurant-michelin-restaurant-star-13605294.php) informed the angular relief on the two ends. It predates completion. Neither the final signs nor the wall finishes of 1223667608 and 1223667609 are photographically confirmed. These two parts retain neutral material defaults. Bay spacing, ironmongery and trim depths are estimates.

The [assessor photograph from NE 8th Street](https://blue.kingcounty.com/Assessor/eRealProperty/MediaHandler.aspx?Media=7868798) shows the other entrance. [The view from near the Hyatt](https://blue.kingcounty.com/Assessor/eRealProperty/MediaHandler.aspx?Media=7819905) puts trees and the next building in front of the Bellevue Way approach. Neither resolves the two remaining wall colours.

## Roof above the vehicle approach

The [oblique photograph by Sozinho Imagery for DCI Engineers](https://www.dci-engineers.com/uploads/projects/_simpleGallery/Avenue-MUST-CREDIT_Sozinho-Imagery_OK-1.jpg) puts two planted beds on the narrow roof along the north boundary. Their outlines follow the [2025 King County west tile](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2025/MapServer/tile/20/366154/168346), [turn at the court](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2025/MapServer/tile/20/366155/168347), [east bed](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2025/MapServer/tile/20/366154/168348) and [its south edge](https://gismaps.kingcounty.gov/arcgis/rest/services/BaseMaps/KingCo_Aerial_2025/MapServer/tile/20/366155/168348). Use adjacent columns 168346–168349 and rows 366154–366155 at zoom 20.

Coordinates start at the northwest pixel of that block. The northern corner, long edge over the approach and end of the backing wall show a shift of about 18 pixels east and 22 south relative to OSM. Remove that shift before converting the bed measurements into the district plane at about 9.94 pixels per metre. The OSM outline stays fixed. The curved path and beds are simplified. The planted areas cover about 207 and 300 m² after subtracting the three pale panels. The aerial gives no reliable elevation for those panels, so the model keeps them flush.

The roof colours use sRGB channel medians. On the west bed, 112 × 34 pixels from (125,177) give (115,121,66). On the east bed, 43 × 33 pixels from (615,205) give (114,117,65). A 180 × 11 strip from (119,158) gives (165,164,140) for the path. These samples describe the aerial appearance in 2025. They give no evidence for walls under the drive.

The [contractor’s construction photograph](https://cdn.prod.website-files.com/667efb768de1b5efa39bc480/67819f9e1299ac2751e1b817_Avenue%20Tight%20Urban%20Street-1.webp) on the [VECA project page](https://www.veca.com/project/avenue-bellevue) shows a concrete stair tower beside an unfinished steel frame on the narrow east approach. It does not show the finished cladding.

## Checks

Run `node --test game/dev/bellevue-avenue.test.mjs`. The tests load the actual Bellevue district, check all five OSM parts after overlap cutting, sample both lanes for vehicle collisions, check the relief, supports and wall swatches, and verify fallback when the source or road dimensions change.

Chrome free roam at high quality also showed the open court from both street entrances and the pedestrian approach. Comparison views use the same camera coordinates, lighting and weather on the baseline and revised build.
