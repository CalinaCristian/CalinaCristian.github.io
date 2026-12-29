# Window detail on tourist streets

This is a shared rendering treatment for seven types of background building.
It changes no building's survey status. In particular, the number of bays,
curtain positions, light colours, frame materials and balcony locations are
estimates. Street-specific geometry can cover this treatment.

The [Știrbei apartment view](https://catalogbucuresti.info/img/7411/26294.jpg)
shows different shades and curtains on a single elevation. The
[balcony view](https://catalogbucuresti.info/img/7408/26284.jpg) and
[Domus offices](https://catalogbucuresti.info/img/7398/26253.jpg) show why
a solid parapet and a continuous glazed band need different treatment.
[Seattle's historic inventory](https://web.seattle.gov/dpd/historicalsite/QueryResult.aspx?ID=1071618307)
documents a double-hung sash example on wood siding in South Park. This is
a type reference. It gives no address-specific evidence for Fremont.

The existing 4 × 4 day tile now uses 128 pixels per bay. The light tile
keeps 64 pixels per bay. Red carries light transmission and green keeps
the frames and glass independent of the wall colour. Both maps shift
together by whole bays. A block with alternating enclosed balconies shifts
by pairs. The textures are shared and painted once per material. The
larger day tile costs about 1 MiB more per active type with RGBA8 mipmaps.
The change adds no meshes, draw calls or texture slots. At a distance the
material blends back to the whole-wall colour and mean room lighting.
Shop atlases, specialist brickwork, parking, malls and industrial materials
retain their previous treatment.
