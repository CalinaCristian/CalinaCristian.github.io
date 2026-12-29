# District drive checks

## Checking registered windows in motion

Local Chrome, headless with GPU enabled. The test intercepted external requests. The car started on a shop-rich public road edge, with ordinary traffic and W input for roughly six seconds. Calea Floreasca on Low used a fixed sideways glance at Maxbet and moft. Speed is peak game speed, distance is displacement. Traffic blocked part of the shorter Bellevue and Banul Antonache passes.

| Route | Preset | m | km/h | Main views | Opening checks | Far to near swaps |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Strada Banul Antonache | High | 47.2 | 48.5 | 364 | 11,091 | 1 |
| Calea Floreasca | High | 82.9 | 68.5 | 332 | 12,524 | 20 |
| Bulevardul General Gheorghe Magheru | High | 78.6 | 67.5 | 338 | 29,436 | 29 |
| Bellevue Way Northeast | High | 78.4 | 67.8 | 389 | 15,133 | 22 |
| International Boulevard | High | 78.7 | 67.8 | 379 | 1,660 | 4 |
| Calea Floreasca | Low | 79.3 | 68.0 | 393 | 20,470 | 22 |
| Bellevue Way Northeast | Low | 22.0 | 46.7 | 377 | 8,296 | 7 |
| **Total** | | | | **2,572** | **98,610** | **105** |

For each main-camera update the harness independently projected the registered bay centres and compared each eligible front-facing, open, in-frame bay within 144 m against the instance rows. All checks matched including the 48 m near/far change. Mesh after-render counters also confirmed submission for all active batches. No browser errors. The drive test checks registered windows, may include physically occluded ones and makes no pixel-level claim. Main-camera samples may include extra passes per animation frame. Interiors beyond 144 m intentionally drop out.

## Which shop walls had no rooms?

Each district was built with its packed OSM data in a local browser. The check compared the number of room placements before and after the wall generator processed a section. It included both normal and archetype shop strips. The threshold of 1.25 m matches the minimum span in [the generator](../src/district-shopfront.js). This count measures calls and includes short or ineligible walls. A call is not a business.

| Drive district | Shop wall calls | Empty before at ≥ 1.25 m | Empty after at ≥ 1.25 m |
| --- | ---: | ---: | ---: |
| Bellevue | 582 | 20 | 0 |
| Floreasca | 184 | 0 | 0 |
| Grozăvești | 399 | 4 | 0 |
| Otopeni | 68 | 11 | 0 |
| Pipera | 265 | 1 | 0 |
| Romană | 559 | 1 | 0 |
| SeaTac | 287 | 1 | 0 |
| Unirii | 534 | 3 | 0 |
| **All eight** | **2,878** | **41** | **0** |

The eleven Otopeni failures shared [two low gables](otopeni-hei.md). The other thirty narrow spans crossed shutter boundaries. Those sections now retry one centred bay in the same coordinate system as the glazing. Replaying the 41 affected wall runs on their original rings produced 65 bays on 23 distinct OSM IDs, including 35 bays under those two gables. [Tests](../dev/low-shopfront.test.mjs) check clearance, minimum width and shutter timing. Tourist scenes and custom landmarks have separate builders. An open display does not establish its tenant, merchandise or real layout.

## Repeated pedestrian impacts

The [regression test](../dev/pedestrian-repeated-crash.test.mjs) exercises repeated hits and the transition back to walking on a raised sidewalk. A pedestrian can no longer save a fallen state as its recovery destination. Three Chrome runs staged contacts by placing the bumper beside live walkers. All 67 pedestrians recovered, comprising 25 in Floreasca, 18 in Bellevue and 24 in Grozăvești.

An additional three sessions of about 21 seconds each forced impacts during recovery. Each pedestrian reached the crowd renderer with ten valid bone transforms. The Bellevue car also travelled 45.7 m with forward input.

| District | Preset | Impacts | Distinct people | During recovery | Still down at exit |
| --- | --- | ---: | ---: | ---: | ---: |
| Floreasca | High | 67 | 53 | 14 | 0 |
| Grozăvești | High | 74 | 60 | 19 | 0 |
| Bellevue | Low | 68 | 54 | 15 | 0 |

The local checks recorded no invalid states, stale animation rows, page errors or WebGL context loss. Scripted contacts cover recovery transitions under load. Other traffic patterns and devices can behave differently.
