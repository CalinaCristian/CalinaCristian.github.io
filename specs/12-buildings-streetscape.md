# 12 — Buildings, businesses, streetscape, landmarks in districts

Owner roles: **world** (generic buildings, shopfronts, signs, furniture, trees), **landmarks** (hand-modelled
landmarks). Inputs: research JSON per district (spec 20). How to run a district reality pass: AGENTS.md → "District
reality pass".

## Requirements
R12.1 Every building fronting a chapter route uses researched height/storeys (incl. setback attics), facade colour,
material, window grid, balconies, roof shape/colour; others use OSM tags, aerial measurements and district style rules.
Real buildings and streets continue in a 600 m ring outside the playable area; boxes only beyond.
R12.2 Real ground-floor businesses with brand names, colours and logos-as-text at their real addresses and side of the
street, only from OSM, POIs or research. A hotel, fuel station or museum names its own building; signs sit on street
fronts (at the mapped entrance when one exists); a building under construction gets no fascia.
R12.3 Rooftop advertising signs where they exist (Piața Victoriei, Romană, Unirii …) with brand and position.
R12.4 Street furniture per street from research: lamp models/heights, trolleybus wires, tram poles, benches, bins,
bollards, metro 'M' totems, bus shelters (STB / King County Metro), traffic-light models (RO vs US), street-name plates.
Generic OSM classes (statues, busts, crosses, fountains, car parks, fuel pumps and canopies, places of worship) appear
at their mapped place as plain objects of their class, never a likeness.
R12.5 Trees: species look (chestnut/linden/plane in Bucharest; maples/conifers in Seattle), positions from OSM and
aerial crowns, seasonal colours (spec 18). A crown is an irregular mass of foliage clumps with its own light and shade
(lit top, dark underside and interior, leaf texture), on a tapered stem whose main limbs enter the crown; all of it is
procedural geometry and shader code. No tree LOD may carry more triangles than `game/dev/trees.test.mjs` allows, and a
far trunk draws its limbs only when the crowns are bare.
R12.6 Landmarks inside districts get a fidelity pass from research (landmarks role); facade photo textures
(CC-licensed, attributed) only for key buildings when they clearly improve fidelity within budget.
R12.6b **Lincoln Square (Bellevue)** is a hero landmark and the final CV stop: UiPath's Bellevue office moved there in
September 2025 (previously Plaza Center, 10900 NE 8th St, 2022–2025). Model the complex at high fidelity (towers,
podium, Westin/W, skybridges, the NE 8th St × Bellevue Way corner, signage); the `uipath-bel` door is the real entrance of
UiPath's tower.
R12.6c Shading without extra geometry, draw calls or textures: window glass mirrors the sky more the shallower the view
  and shows its room square-on; fleet paint has a clear coat (same rule) and road film on the sills; pedestrians carry
  contact shade on inner limbs and down-facing faces and a cloth weave up close.
R12.6d Detail that reads up close: every window shows its joinery (frame, mullions about every 0.75 m, a transom on tall
  openings; unlit at night) and a sill with its shadow, drawn in the wall shader with no extra triangles. Near-LOD cars
  have rounded shoulders and roof edges, smooth-shaded panels, corners rounded and bumpers bowed in plan, lamps lying in
  the body surface, and wheels with a rounded tyre, a dished rim and spokes. Near-LOD pedestrians have rounded shoes
  and hands, filled knees, elbows and shoulders (no box parts on the body), and a face with a nose bridge and tip,
  eyes with whites, irises and upper lids, brows in the hair colour and two lips.
R12.7 Budget per district: ≤ 1.5 M visible triangles, ≤ 400 draw calls at high, including traffic and the mirror.

## Acceptance
- Research coverage ≥ 90 % of buildings fronting chapter routes applied.
- `tools/osm/building-audit.py`, inside the playable area: 100 % of OSM footprints matched, median centroid offset 0 m,
  ≤ 2 trimmed below 60 % of their area, OSM-tagged heights 100 % within ±25 % / 2.5 m, roof flat/pitched vs aerial
  100 %; scenery ring ≥ 99 % heights and roofs; world.js shrinks / drops 0 at load (`world.stats`).
- Visual review: no "wrong height/colour/roof" or "missing shop" items on chapter routes.
