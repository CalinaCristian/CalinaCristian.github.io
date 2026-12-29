# Voința tennis court, Pipera

[OSM way 1284446102](https://www.openstreetmap.org/way/1284446102) is a
`building=grandstand` immediately north of
[clay court 885503362](https://www.openstreetmap.org/way/885503362) at
44.478187, 26.099075. The packed way spans 34.42 m by 19.05 m. Its south
edge coincides with the north end of the mapped court to the precision of
the decimetre pitch coordinates. The way has no mapped height or level
count. The 14 m previously rendered comes from the stadium and grandstand
fallback in `tools/osm/build-data.mjs`.

## Photographic checks

In [Esri World Imagery Wayback, release 22869](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/22869/19/189669/300153),
the four mapped corners project to approximately (63,45), (223,68),
(210,157) and (50,134) on this 256 px tile. The red clay, the distinct
hall on the west side and the curving lane along the north and east locate
the terrace. Three short blue seating sections occupy the south margin.
The broadest gap separates the western section from the closer eastern
pair. Behind them are a paved terrace with small furniture clusters, a
reddish square cover to the west and tree crowns toward the lane.
[Wayback release 12718](https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/12718/19/189669/300153)
shows the same layout with a different viewing offset. The images were
used as visual references only.

## Interpretation

The geometry uses the original ring and leaves the separate western
hall and mapped court unmodified. The four tiers per bank, seat pitch,
railings, roof shape, furnishings and tree centres are approximations.
The shelter ridge at 3.2 m is an estimate for a one-level shade structure
with 2.65 m of headroom. There is no measured elevation. The terrace
remains open, with independent collision volumes for the banks, roof,
posts and furniture. The garden trees use the district's seasonal
placement and trunk collision system. No storefront or tenant is inferred.

`game/dev/pipera-stand.test.mjs` checks the packed way, through aisle,
court clearance, shelter headroom, mesh budget and rejection of changed
source geometry or mapped heights.
