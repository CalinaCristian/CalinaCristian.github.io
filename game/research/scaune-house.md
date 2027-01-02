# Scaune 4 · Centrul de zi „Sfânta Muceniță Sofia”

[OSM w1182204623](https://www.openstreetmap.org/way/1182204623) is the day centre behind the iron fence at Strada Scaune 4. [Catalog București](https://catalogbucuresti.info/) entry 4083, prepared by Maria Degeratu, identifies the joined property with Biserica Scaune at number 2. The record gives P+2+M, a pitched roof and 13 m overall. The photos are by Tiberiu Marcu, 11 November 2017.

- [Front](https://catalogbucuresti.info/img/4083/14537.jpeg) shows the stair bay with a horizontal slit, rectangular window and arched upper opening. Low red hipped roofs cover two shorter bays. The paired arches, grey spandrels, recessed portal and blue sign identify the elevation.
- [Left oblique](https://catalogbucuresti.info/img/4083/14538.jpeg) shows the dark base, the paired arches continuing around the return, smaller side windows and downpipes.
- [Church side](https://catalogbucuresti.info/img/4083/14539.jpeg) shows two rows of four arched openings behind projecting balcony parapets, railings and brick piers under the entrance. The [church view](https://catalogbucuresti.info/img/4082/14536.jpeg) confirms their relative positions.

## Model limits

The upper silhouette uses the documented 13 m height and the surveyed perimeter in both projections. Individual eaves, roof pitches, floor heights, windows, the projected sign, steps and balcony depths are visual estimates. The sign has light strokes because the lettering is indistinct. The rear remains plain. The iron perimeter fence is separate from this model. The steps and porch are visual only. The building collision stays at the mapped façade and does not create a walkable interior.

The 19-point outline includes a four-point rear extension [w1182204624](https://www.openstreetmap.org/way/1182204624) at 3 m. The solid below the upper storeys encloses the [1 m plinth](https://www.openstreetmap.org/way/1182204627) and [3 m lower volume](https://www.openstreetmap.org/way/1182204628). Those literal heights stay in the source records. The upper envelope is inferred from the catalogue at the parent level. It has a separate collider from the low rear projection.

## Scene checks

In driving, the accepted parts assembly drops the parent. Two style estimates above the outer bays then clip the measured lower members into pieces. The shared renderer replaces their draw calls together only after checking the original rings, measurement sources, assembly membership and overlap cutters. It retains the source records for inspection. In Old Town the left bay [w1182204626](https://www.openstreetmap.org/way/1182204626) has no separate record. The model uses parent edges 15–17 there and the [right bay](https://www.openstreetmap.org/way/1182204625) at edge 2. The centre projects forward on edges 18, 0 and 1. See [east16.md](east16.md) for the wall observations.

Run `node --test game/dev/scaune-house.test.mjs` to check the Unirii extrusion, fallback guards, roof coverage and the two scene footprints.
