# Calea Floreasca south of the Albac junction

The Floreasca and Romană packs share three footprints here. Each row in
[the wall survey](wall-survey-floreasca-south.json) applies to both copies.
Mapillary contributor [kaartcam](https://www.mapillary.com/app/?pKey=943621506483367&focus=photo)
photographed this stretch on 17 January 2019. These views establish the appearance
on that date. They do not establish the present occupants or exact dimensions.

## East pavement

[No. 30](https://www.openstreetmap.org/node/2525570125) sits beside the driveway.
[The 14-edge footprint](https://www.openstreetmap.org/way/669019900) has a bowed
street end and a second curve on the driveway side. Both are visible in
[the oblique view](https://www.mapillary.com/app/?pKey=943621506483367&focus=photo).
[The view from the north](https://www.mapillary.com/app/?pKey=1323422861371847&focus=photo)
shows the pale entrance frame beside the low white house. The dark ground floor and
three bands of blue glass give four levels. Allowing roughly 3.55 m per level and
a small parapet gives 14.3 m. The silver blade marks the pointed corner. The model
keeps the OSM outline through all four floors. The alternating projections in
the photo are simplified. The far side of the building uses the same glass and
metal pattern by extrapolation.

[No. 28](https://www.openstreetmap.org/node/2525570123) is the
[11.64 m frontage](https://www.openstreetmap.org/way/547626902) south of the drive.
[The closer view](https://www.mapillary.com/app/?pKey=763320757881972&focus=photo)
places it between the curved glass and the white house with round openings.
Three small windows over the left door align with three rows of windows to the
right. Two projecting balconies sit over the raised ground floor. The estimate
of 11.4 m allows about 3.25 m per floor plus plinth and parapet. The model closes
the roof at the parapet. The roof behind it and the side elevations remain
unverified.

## West pavement

[The narrow end wall](https://www.openstreetmap.org/way/1100942491) stands
between the gate at [15](https://www.openstreetmap.org/node/2525570114) and
the ochre bay at [17](https://www.openstreetmap.org/node/2525570115).
[The frontal view](https://www.mapillary.com/app/?pKey=518711219284943&focus=photo)
shows a single shutter and grille in the right half of the 5.39 m wall.
[The LIAL side](https://www.mapillary.com/app/?pKey=505145243952828&focus=photo)
shows high openings along the return. [The Genin side](https://www.mapillary.com/app/?pKey=1231655337252444&focus=photo)
confirms the ochre wall and restaurant frontage are separate. The fit uses
a shutter width of about half the wall and a total height of 6.2 m from the
apparent height-to-width ratio. Two levels and a flat roof are approximations.
Neither neighbouring shop is assigned to this wall.

## Colour and scope

A few median RGB samples from the 2019 photographs gave blue glass
`#34517b` and `#19477b`, shaded grey render around the balconies
`#959396` and the shaded white end `#c0bfc5` and `#bbbdc3`. The survey
estimates daylight tones after allowing for winter shade, reflected sky and
nearby neutral trim. A photo sample includes lighting and cannot directly
measure material reflectance. The two east-facing images need a half turn
when displayed from their cached previews.

Both districts retain their OSM footprints. The local wall builder uses the
existing static meshes. It replaces only the street walls on the two houses.
Measured heights and tagged roof geometry take precedence. Tests in
[floreasca-south.test.mjs](../dev/floreasca-south.test.mjs) read both packed
districts, check the curtain-wall area, constrain projections, and bound the
triangle count for the three custom treatments.
