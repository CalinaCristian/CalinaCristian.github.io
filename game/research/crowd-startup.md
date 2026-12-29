# First frame and collision frame timing

These development measurements used Chrome on Windows, ANGLE Direct3D 11 and an RTX 5070. Times include local runtime work. File transfer, shader caches and drivers on another machine can change the result.

## Visitor scenes

The crowd vertex shader selects clothing, equipment, colours and silhouette offsets by exact integer part ID. All three meshes supply a single unnormalised unsigned byte per vertex. The revised dispatch replaces nested condition chains with independent part checks. The geometry, shader inputs, pose calculations and number of visible people stay the same.

For each city an offscreen test rendered 18 people with different clothes and poses, including the phone, flag, child, guitar, rider and skater. The old and new shaders gave identical colour, normal and packed-depth bytes at 1560 × 800 in all six passes. This sample does not exhaust every pose or driver.

Each launch used a fresh Chrome process on High, 1440 × 810, clear skies, summer at 11 am. The order was original, updated, updated, original, with the same rebuilt destination files throughout. Only the crowd module varied. Time runs from the visit action to a WebGL fence signalled after the first frame, polled at 5 ms intervals. The monitor can display the frame later.

| Destination | Original pair (ms) | Updated pair (ms) | Difference of medians (ms) | Warm GPU p50 / p95 before (ms) | Warm GPU p50 / p95 after (ms) |
| --- | --- | --- | ---: | --- | --- |
| Cișmigiu | 3934, 4506 | 3933, 3990 | −258.5 | 3.84 / 4.73 | 4.02 / 4.70 |
| Old Town | 5208, 5077 | 4845, 4629 | −405.5 | 3.87 / 4.58 | 3.88 / 4.56 |
| Pike Place | 6212, 6435 | 5911, 5742 | −497 | 4.78 / 5.63 | 4.81 / 5.58 |

Warm measurements used 190 stationary frames per run after lighting warm-up and 950 ms settling. The table averages each pair of percentiles. Median frame intervals stayed at 16.7 ms throughout. This small sample supports a shorter first wait on the test device. It does not establish a sustained FPS gain or measure a Blood migration.

## Basarab

The [driving harness](../dev/harness/basarab-drive.cjs) follows the same route with traffic, collisions, mirrors and the cockpit active at 2560 × 1440 on High. Each pass takes 18 seconds. The car is placed along the route by the test. The scenarios are independent of the visitor measurements.

The initial snowy runs at 15:00 with 409 vehicles and 560 people covered 400 m in each direction. Neither exceeded 25 ms between frames. A faster 08:00 sweep with 640 vehicles and 560 people had no intervals above 25 ms southwest. Three northeast sweeps each had a roughly 50 ms stall.

On a separate traced run, the first increase of the rage bar coincided with a Chrome GPU raster task that compiled a D3D shader. Two short isolation runs changed only the bar fill to a solid colour. Neither showed the long shader compile or a frame above 25 ms. The shipped CSS changes the fill from amber to red with the existing hot state.

| Accelerated northeast | Intervals over 25 ms in each pass | Longest intervals (ms) | Mean FPS per pass |
| --- | --- | --- | --- |
| Original gradient | 3, 2, 2 | 50, 49.9, 49.9 | 59.78, 59.84, 59.84 |
| Amber and red | 0, 1, 0 | 17, 41, 17.8 | 60, 59.95, 60 |

One 41 ms interval occurred about 1,189 m into the route after the change. These runs do not rule out other stalls. There were no browser page errors.

### Approach geometry and rendering load

The northbound ascent from Doina Cornea now follows the same width transition from ground level through the first rise. Previously the width adjustment began only once the deck rose 6 cm, with a 1.09 m step in the divider. The harness checks the actual generated widths, kerbs and lane centres over 14 edges. Traffic follows widths at each station and interpolates across deck joints.

A separate simulation sent a 4.5 × 1.8 m car along each lane and a 12 × 2.55 m bus along the outer lane. At 12 m/s and 60 updates per second the centre cross-section of the northeast bus exceeded the painted divider axis on 3 samples. Southwest the inner car, outer car and bus exceeded it on 28, 55 and 158 samples respectively. All four counts fell to zero. Repeats at 30 and 120 Hz and faster 60 Hz runs at 17 and 22 m/s also returned zero. There was no other traffic in this test. The tightest southwest bus margin to the axis was only 2 mm. Mirrors, vehicle overhang and clearance of the entire paint stripe remain unverified.

The railing batches share one geometry index across visible tiles. The mirror keeps simpler 3D shop interiors beyond 12 m while the main view retains details up to 48 m. The following paired runs used the accelerated clear-weather route, 640 vehicles, 560 pedestrians and an RTX 5070. Peak submissions refer to individual frames.

| Direction | Peak triangles before → after | Peak draw calls before → after | After, FPS | After, p95 interval | After, longest interval |
| --- | --- | --- | ---: | ---: | ---: |
| Northeast | 1,535,237 → 1,449,815 | 381 → 355 | 59.89 | 16.8 ms | 33.4 ms |
| Southwest | 1,625,800 → 1,480,682 | 425 → 391 | 59.95 | 16.9 ms | 33.5 ms |

At p95 cell processing rose from 0.8 to 1.1 ms northeast and from 0.8 to 1.2 ms southwest. The peak submission savings leave some GPU headroom. These capped runs cannot establish a percentage increase in FPS.

In the final 400 m snowy passes with 409 vehicles and 560 pedestrians, northeast averaged 60 FPS with 16.9 ms at p95 and a 29.4 ms maximum. Southwest averaged 59.95 FPS with 17 ms at p95 and a 33.2 ms maximum. Each pass had one interval above 25 ms, no interval above 50 ms and no page error. The local load times were 4.86 and 4.97 seconds. These figures describe this machine, weather, route and test duration.
