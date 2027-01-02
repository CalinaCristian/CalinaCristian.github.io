# Palatul Victoria, the two stair halls and the front steps

The Romană drive renders [the Palace](https://www.openstreetmap.org/way/23554419) from a union of OSM building parts. The wall finish survey can identify three more of those parts directly. The side elevations use existing stone fins and the arcade uses the existing columns. The archived [OAR București competition brief, pp. 16–17](https://www.oar-bucuresti.ro/evenimente/expo_concurs_palatul_victoria/mapa.pdf#page=17) gives architectural context for the travertine and the reception rooms.

## What can be seen

- [North staircase, w1516952174](https://www.openstreetmap.org/way/1516952174). In [kaartcam's view of 17 January 2019](https://www.mapillary.com/app/?pKey=2927796370841251&focus=photo) the three strips of glass are to the right of the nine arches. [A second frame](https://www.mapillary.com/app/?pKey=276098604225578&focus=photo) helps separate the glass from the pale vertical ribs. In the 1024 × 576 reference, the median of a 7 × 5 patch around (902, 120) in the middle strip gives #7c9eb1. The local north wall lies around x = −47.96 m. The three exposed sections lie between z = 7.04 and 15.19 m.
- [South staircase, w1517060718](https://www.openstreetmap.org/way/1517060718). From [the car park on 18 January 2019](https://www.mapillary.com/app/?pKey=470689287572703&focus=photo) the strips are on the left. [An adjacent view](https://www.mapillary.com/app/?pKey=217299336560337&focus=photo) confirms their position. The 7 × 5 patch around (404, 212) in the left strip of the 1024 × 576 frame gives #b6b096. Here the three sections lie near x = 47.99 m, between z = 6.06 and 14.29 m.

All four street photographs are by kaartcam on Mapillary under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). These readings describe light reflected in glass. The stone ribs retain the palace finish. The vertical changes in the lower panes approximate reflected buildings and street shadows.

- [Entrance steps, w1516914669](https://www.openstreetmap.org/way/1516914669). [Bloomberg's front view](https://www.insurancejournal.com/app/uploads/2022/05/romanian-prime-ministers-office-in-bucharest-bloomberg-scaled.jpg), published by [Insurance Journal on 2 May 2022](https://www.insurancejournal.com/news/international/2022/05/02/665419.htm), shows a continuous flight across the frontage. The riser just right of the left runner gives #c6b29a from x = 248–261 and y = 467–468 in the 1120 × 748 rendition.

## Reconstruction limits

The two long side walls take their planes from the 9–14 m union and the setback windows from the 20–23 m union. Each side now has nine round-headed ground windows, tall multi-pane windows, the short upper lights and a raised balustrade. Pane dimensions, metalwork and ornamental relief are visual estimates. The top of the mapped structure still appears taller than the photographs suggest. The reconstruction keeps the mapped heights.

At the front the one-metre rise is divided into five equal risers as a modelling estimate. The outline follows the skewed front of the mapped steps. The lip of the landing extends 4 cm into the stair run to keep the column cutouts inside the deck after coordinate rounding. Three green runners are centred on clear openings. Their widths and exact placement are estimates. The rendered treads preserve the existing solid collision envelope. They do not add individual physics steps.

No wall finish is assigned to w1516914667 or w1516914668 inside the court, or to the high roof volumes w1516977740 and w1516977743 through w1516977747. A view of their roof surfaces cannot establish the finish of the sides.

## Checks

Run `node --test game/dev/victoria-front.test.mjs game/dev/victoria-sides.test.mjs`. These tests check the arcade, glass recesses, arches, tread heights, source polygons and collision. The isolated palace builder produces 7,650 solid triangles and 672 glass triangles. The comparison views use the Romană landmark renderer with identical camera poses before and after each adjustment.
