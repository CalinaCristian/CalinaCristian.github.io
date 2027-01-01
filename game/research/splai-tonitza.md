# Splaiul Independenței 2J and Strada Nicolae Tonitza 11

The Old Town scene uses the outline of OSM way 1477365468 and its 24 building
parts as one block. [112 Patrimoniu](https://112patrimoniu.ro/sesizari/splaiul-independentei-2j-arh-nicolae-cucu-monument/)
identifies the river building as the 1937 Casa de pensii a CEC by Nicolae Cucu.

## Visible façades

- [Across the Dâmbovița](https://www.mapillary.com/app/?pKey=811237533163363&focus=photo)
  (kaartcam, January 2019). Four fluted piers separate five ranges of recessed
  windows. Smaller windows cross the upper band. The [east approach](https://www.mapillary.com/app/?pKey=1878111815861108&focus=photo)
  (SIMS, December 2022) shows the continuous canopy, steel supports and the
  pedestrian route in front of the shops. The two tenant names come from the
  scene's POIs. Their exact positions and interior furnishings are illustrative.
- [The stair end](https://www.mapillary.com/app/?pKey=547740727252489&focus=photo)
  (SIMS) has small red vent panels above patched render. Across the [parking
  entrance](https://www.mapillary.com/app/?pKey=6095137470525503&focus=photo)
  is way 657593239 with two dark display windows under a parapet. The single
  storey, dark base and window count follow the photos. The 4.15 m top, hatch
  positions and interior are estimates.
- [Property Index, Nicolae Tonitza 11](https://www.propertyindex.ro/residential/nicolae-tonitza-11).
  Photographs 2, 10 and 14 show the end wall, three residential rows, recessed
  windows, fins, entrance gate and closed ground-floor bays. The plaster wear,
  shutter positions, individual air conditioners and courtyard details are
  approximate. No attempt is made to reproduce the graffiti.
- The additional tone samples and their exact locations are in
  [wall-survey-splai-tonitza.json](wall-survey-splai-tonitza.json). Each
  applies to its own observed surface. Other faces use estimated materials.

## Geometry and uncertainty

The [municipal gazette, August 2012, volume 1, page 149](https://doc.pmb.ro/monitorul_oficial/2012/aug_2012/volumul_1.pdf#page=149)
refers to the adjoining cornices on both streets. The figures 24.61–27.74 m
and 14–17.20 m concern a neighbouring proposal. They constrain the scale used
here but do not measure this block. All heights in the fitted scene are estimates.
The river cornice is at 23.7 m with a setback to 27.7 m. The lower street rises
from 14 to 17.2 m. Intermediate volumes follow the mapped steps. The model uses
one terrain datum, clips shared wall faces, and closes two gaps totalling
4.32 m² inside the parent outline. The mapped canopy preserves headroom.

The separate OSM footway 781295489 runs 5.3 m from the road centre at
the parking aisle. A 9.3 m estimated carriageway preserves all three lanes
on 665694970 and 229477303 and leaves the footway outside the asphalt.
Only generated trees are excluded at this driveway. The street geometry
and all mapped trees remain in the source data.

The custom geometry is specific to the walking scene. The driving view uses
the shared colour observations where the source IDs match. Tests exercise
the spatial fit with and without the baked visibility cache, including the
fallback for changed source geometry.
