# 17 — Cockpit, in-car screen, mirror, HUD, text

Owner role: **cockpit-ui** (vehicles.js, office.js, flight.js, canvasText.js, style.css); HUD logic in hud.js by
**gameplay**.

## Requirements
R17.0 The player's car is the owner's own: a 2022 compact SUV in Amazon Gray, 4.50 × 1.865 × 1.65 m on a 2.68 m
  wheelbase (`PLAYER_CAR` in `game/src/vehicle-models.js`). The cockpit's bonnet, tailgate, mirror housings, collision
  body and shadow, and the parked exterior seen on foot (`tucson` model: full-width grille with daytime-light cells,
  low main lamps, cladded arches, tail light bar with two fangs per side) all use those numbers and that paint. It
  never appears in the traffic mix.
R17.0b Its body is a lofted surface, not a flat-sided extrusion: crowned bonnet and roof, rounded shoulders and nose,
  sides that tuck in at the sill and lean in above the shoulder, fenders slightly proud, wheel-arch openings, and
  glass that is part of the cabin surface. The paint is metallic (higher metalness, lower roughness than the fleet).
  The instrument panel never covers any part of the centre screen from the driver's eye.
R17.0a Its cabin follows that car's layout: a hoodless digital instrument panel standing on the dash (no visor), a
  gloss-black centre stack under the centre screen with touch climate read-outs, one slim vent slot and a bright line
  across the whole dash face, a rounded dash top, shift buttons instead of a lever, cup holders, the bright line carried along the doors, and a
  four-spoke wheel with a wide hub pad. Cabin trim reads
  neutral dark grey under a blue sky, and the bonnet shows over the dash from the driver's seat. Outside: a fine-celled
  grille field whose five outer cells per side are the daytime lights, main lamps in dark pods at the bumper corners,
  skid plates, twin-blade wheels, two pressed lines along the doors, a bright strip over the windows that widens down
  the rear pillar, a roof spoiler, and a tail light bar with two fangs per side.
R17.0b The driver is in the seat, seen in first person: hands, sleeved arms, and the body they belong to. The hands
  (`game/src/first-person-hands.js`, colours `PLAYER_ARM`, the one first-person hand of the game) have a palm, four
  fingers of three bending segments on a knuckle arc, a thumb on its own base with a web to the index finger, knuckles,
  tendons on the back of the hand and nails; each finger closes joint by joint onto what it holds and never cuts into
  it. They hold the wheel the way drivers do in that city (`DRIVER_HOLD`): in Bucharest the left hand is a closed fist
  over the top of the rim at twelve (the back of the hand a rounded dome toward the driver, the knuckle row on top,
  the fingers together down the far side, the thumb lying along the near face of the rim, the wrist coming up from
  below) and the right one lies on the gear selector, fingers a little apart; in Seattle both hands grip the rim
  firmly from outside at ten and two, backs of the hands toward the driver, thumbs along the near face of the rim
  pointing up toward twelve. The wrist is narrower than the hand and sits loose in the cuff. A hand on the rim turns with it for small angles and
  lets the rim slide through the grip beyond that, so the arms never cross or twist; the horn lays the right palm flat
  across the hub pad, fingers together, nothing through the spokes or the rim. The body (`game/src/first-person-body.js`) is a torso in the sleeves' jacket with a collar and a seat
  belt from the B-pillar across the chest to the buckle, hips on the seat cushion, thighs, knees and shins that pass
  under the rim, and shoes: the left foot rests on the dead pedal, the right foot pivots on its heel between the
  accelerator and the brake and presses the pedal the player's input asks for (both pedals move with it). The upper
  arms end in the body's shoulders, which follow the head's lean, turn a little with the look and come forward for a
  far hand, so no arm end, sleeve opening or gap shows at any look angle (±150° / ±40°, look-back). Nothing is drawn
  above the collar (the camera is the head) and no part of the body is in view when looking straight ahead. Body and
  hands are lit like the cabin (not glowing at night), hidden with the cockpit, cast no shadow, never enter the
  collision body or the mirror, and cost two draw calls and under 2,500 triangles without per-frame allocation.
R17.1 Centre nav screen in a proper housing on the console: fully visible and unoccluded at FOV 72–86 and aspect 16:9,
16:10, 21:9, phone landscape; tilted to the driver; instrument cluster readable behind the wheel.
R17.2 The mirror camera excludes all cockpit/cabin layers; correct position and frame. Enabling the mirror (e.g. after a
quality change) refreshes its view immediately, never showing a stale or black frame; Low keeps its mirror policy. Mirror
and display shader variants are prepared during setup.
R17.3 `fitText()` for every canvas text (office signs, station screens, gauges, taxi/brand signs, flight captions);
nothing overflows; texts needing > 2 lines are logged.
R17.4 No sky gaps through the dash/doors at wide FOV or when looking ±150°; thin pillars.
R17.5 HUD (DOM): no overlapping elements, nothing off-screen at 16:9/21:9/phone; touch controls don't cover the nav
screen.
R17.6 Instrument and navigation/media displays stay sharp at every quality tier (redrawn at bounded output resolution
with physical occlusion), including in the mirror; their work counts in the frame budget and causes no first-headlight
shader churn.
R17.7 Phone portrait: one mode-aware Map launcher and Menu at the top (weather, drone, camera and car exit through
Menu); movement / pedals and the contextual action below; a small collapsible mini-map above the left control zone; one
toast at a time. Outdoor launchers hide inside offices. World-map city tabs wrap so all five stay visible.

## Acceptance
- Visual QA cockpit detectors: screen fully in frustum and unoccluded at all four viewports; 0 canvas text overflows;
  0 HUD overlaps.
- Screenshots per viewport, portrait and landscape.
