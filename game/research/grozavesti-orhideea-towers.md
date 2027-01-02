# Orhideea Towers · Șoseaua Orhideelor 15A

The drone photographs from [ACTIV Property Services](https://www.spatii-de-birouri.ro/en/bucharest-orhideea-towers) distinguish the high ribbed screen from the glazed link. The gallery does not give capture dates. This supplements the [original street survey](grozavesti-high.md#orhideea-towers).

## Matching the upper unit

[OSM way 1559344855](https://www.openstreetmap.org/way/1559344855) rises from the roof of [way 925541090](https://www.openstreetmap.org/way/925541090). Its rounded west end, straight east end and return into the taller north wing are visible in [photo 6](https://www.spatii-de-birouri.ro/uploads/spaii-birouri-de-nchiriat-n-orhideea-towers/orhideea-towers-poza-drona-6.webp). South is up in that photograph. The two wings are near the top, between the river and the larger office complex. The [east view in photo 5](https://www.spatii-de-birouri.ro/uploads/spaii-birouri-de-nchiriat-n-orhideea-towers/orhideea-towers-poza-drona-5.webp) gives the dark end elevation, while [photo 4](https://www.spatii-de-birouri.ro/uploads/spaii-birouri-de-nchiriat-n-orhideea-towers/orhideea-towers-poza-drona-4.webp) from the southwest shows the ribbed front, the curved return and the pale top separately.

The sample for `wall-survey-orhideea-link.json` comes from the visible south face in photo 4. On the 1919 × 1372 original, take the RGB median of x = 1044–1055 and y = 649–662 inclusive, with the origin at the upper left. It gives `#6f7880` on the ribs above the diagonal shadow. This is the appearance in that light, with the recesses between the ribs included. The backing and the material itself are unknown. The other edges use the same estimate. The screen has one observation independent of the linked glass and both towers.

## Elevations and contact

- [North wing](https://www.openstreetmap.org/way/740780913) retains 16 levels and 64 m.
- [South wing](https://www.openstreetmap.org/way/661134294) retains 12 levels and 50 m.
- The link retains 11 levels and 46 m. The upper unit has an explicit OSM minimum of 46 m. Its top lacks an OSM height.

In [photo 1](https://www.spatii-de-birouri.ro/uploads/spaii-birouri-de-nchiriat-n-orhideea-towers/orhideea-towers-poza-drona-1.webp) the front of the upper unit appears between the two sets of signs. Its top is about one storey below the upper roof in that view and photo 4. Using a roughly four-metre vertical pitch on the north wing, the model places the screen top at **59.5 m**, replacing the 52.4 m style estimate. This is an oblique estimate, subject to perspective and the height of the parapet. It changes no tagged height or floor count.

The current assembly and exposed surfaces must match their packed geometry signatures, dimensions and original rings before the refinement can apply. At that point edge 7 of the north wing rises from the screen top. Edge 12 of the screen remains hidden against the same wall. The separate cap and link decks follow only their own exposed roof fragments. The link's deck outside the cap stays at 46 m. The source surface arrays remain unmodified.

## Detail limits

Photo 1 and [photo 2](https://www.spatii-de-birouri.ro/uploads/spaii-birouri-de-nchiriat-n-orhideea-towers/orhideea-towers-poza-drona-2.webp) show the silver and darker panels and offset vertical strips. The model approximates their rhythm with 3.03 m bays over the existing glass, 7.8 cm projected fins and alternating tones. The screen has ribs at roughly 51 cm pitch. Exact dimensions, the panel sequence and colours in shade are uncertain. Tenant lettering is omitted.

The four banks at the ends of the wings in photo 6 use simple recessed wells with light equipment and rails. Their plans, 1.47 m recess and equipment profiles are estimates. Everything stays inside the two mapped outlines below their OSM tops. The same four well footprints and object positions are used for the roof contact test. The focused regression is `game/dev/grozavesti-orhideea-towers.test.mjs`.
