# Sfântul Ioan Piață, Bulevardul I.C. Brătianu 39

[OSM w1151976895](https://www.openstreetmap.org/way/1151976895) is the outer church outline. [The parish](https://www.bisericasfantulioanpiata.ro/) identifies the baptism scene over the entrance and the two mosaics in the porch as Peter and Paul. [Anda Pintilie’s 2018 photographs](https://doxologia.ro/foto-sfantul-ioan-piata-biserica-breslasilor-boiangii-cojocari-din-bucuresti) and [Silviu Cluci’s January 2026 photographs](https://doxologia.ro/foto-pe-urmele-sfantului-ierarh-iosif-cel-milostiv-la-biserica-sfantul-ioan-piata-din-bucuresti) show the same three-arch porch, the eastern apse and two different domed towers. The game uses original geometry for the door and ornament. Mosaic subjects, ironwork and carved capitals are simplified.

## West entrance

The [ARCEN detail](https://catalogbucuresti.info/img/6804/23948.jpeg) looks east. Image left is north. Four white shafts stand on separate square stone pedestals in front of a recessed door. The double gate on the left, dark ramp on the right and four gold-toned capitals distinguish the parts even when an iron rail obscures the bases. The [wall ledger](wall-survey-ioan-piata.json) gives the individual median sample coordinates in the 1600 × 1068 photograph. The 2026 [close view](https://doxologia.ro/sites/default/files/styles/max_1300x1300/public/articol/2026/01/biserica-sf-ioan-piata-bucuresti-2026-foto-silviu-cluci-wm_6114.jpg) confirms the sequence. These are readings under the lighting at capture. Wear, shadow and exposure affect the result.

| Location from north to south | Base | Shaft |
| --- | --- | --- |
| North end | w1474142646 | w1474142647 |
| Left of door | w1474142651 | w1474142650 |
| Right of door | w1474142655 | w1474142654 |
| South end | w1474142653 | w1474142652 |

The stair cheeks are w1474142656 and w1474142649. Their end faces have different degrees of soiling. The tread geometry follows the mapped 255° descent, and the rightmost strip under the metal rail is a continuous inclined surface. The lower parts retain their tagged collision intervals, including the raised landing. The lintel starts at 5 m. Two nearly coincident transom records w1474245549 and w1474245550 share one visible doorway surround.

## Roof and interpretation

The two gable directions follow the source roof axes. The western octagon reaches 17 m and the main drum reaches 20 m, including their 2 m zinc domes. Crosses project above the roof surfaces. The square under the eastern drum, w658283902, has a tagged 1 m pyramidal roof but no total height. Its old 17 m style estimate would cover the lower windows of the drum. The square roof now starts at an estimated 12.19 m above the two gables. The lower 12 m building part remains at its source height. The curved east wall follows the apse vertices. Side windows, carved joints, trim, hardware, and the positions of the interior icons are visual approximations.

The [model](../src/ioan-piata.js) checks the original rings and tags before substituting the complete assembly. Openings and the ramp are tested against the rendered triangles. All details share the district’s opaque geometry batch. No external image loads in gameplay.

## Matching the Old Town visit

The Old Town visit includes the same church in the background. Ten ways survive in the decimetre extract. Both the parent outline and the landing omit one short edge ending at (372.9, 210.7). The visit model verifies the ten geometries, heights and roof tags against the reprojected Unirii data. It retains the visit's own vertices for these ten and projects the twelve omitted OSM details from the district. This adds no new survey observations to the visit inventory.

The January 2026 Doxologia view from Brătianu shows an iron gate across the left side of the paved approach and a clear path on the right. The corners of w1448367605 and w1524375502 bound the 9.4 m opening. The rendered gate occupies roughly 58% of the width, leaving about 4 m clear. Its position, ornament, height and paving joints are estimates. The eastern fence, signage, wiring and exact mosaic artwork remain unverified or incomplete.
