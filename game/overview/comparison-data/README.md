# Comparison data (overview `#comparisons`)

The current top-down game tiles of each district, shown beside live aerial imagery in `/game/overview/#comparisons`
by `../comparison-viewer.js` (+ `../comparison-viewer.css`). One tile set per district, all from one commit; capture and
publish with `tools/aerial/README.md` → "Game capture grid". There are no retakes, archives or street-level sets here.

## Files

- `catalog.json`: `{ schemaVersion, locations: [{ id, label, manifest }] }`.
- `<district>/manifest.json`: `gameSourceCommit`, `generatedAt`, `defaultTile`, `aerial` (`endpoint`, `attribution`),
  `description`, `coverageNote`, `reviewNote`, `locations` and `items`. Each item: `id`, `label`, `row`, `column`,
  `lat`, `lon` (WGS84 centre), `size` (m), `scope` (`core-touches` → playable area, `ring-touches` → nearby scenery,
  `outside-ring` → distant), `image`, `thumbnail`, `sha256`, the camera pose, conditions and `capturedAt`.
- `<district>/images/`, `thumbs/`: the game JPEGs as captured and their thumbnails.

## Reading the tiles

The default view shows tiles touching the playable area; the scenery ring (about 600 m around it) and the distant
background are optional filters. A tile touching the playable area does not make the whole square driveable. The tiles
show the game next to reality; they are not a claim of exact parity.

## Aerial imagery

Requested live from the Esri World Imagery MapServer `export` service: a north-up EPSG:3857 square, latitude-corrected
to the tile's ground size. No aerial imagery is stored in this repository or on the site server. Attribution: Esri,
Maxar, Earthstar Geographics, and the GIS User Community; acquisition dates are unknown. Responses are cached only in the
visitor's browser for 15 minutes (`../aerial.js`).
