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
  are on the wheel: two sleeved arms with hands. The hand is the one first-person hand of the game
  (`game/src/first-person-hands.js`, skin in `game/src/hand-skin.js`, colours `PLAYER_ARM`): a single continuous,
  smooth-shaded skin for the palm, four fingers, the thumb and the wrist (rounded fingertips, knuckles, webs between
  the fingers, nails and creases as tones), carried by sixteen bones; every phalanx bends until it lies on what the
  hand holds and never passes through it. The hands hold the wheel the way drivers do in that city (`DRIVER_HOLD`): in
  Bucharest the left hand is a loose fist over the top of the rim at twelve (the rim under the palm, the fingers
  together curled down its far side, the thumb in beside the index finger, never out sideways) and the right one rests
  palm down on the gear selector (the heel of the hand on its housing, the index finger on a button, the other fingers
  loosely curled onto the housing, the thumb in beside them); in Seattle both hands grip the rim at ten and two from
  outside. A hand on the rim holds it in a power grip: the rim runs diagonally across the palm from the base of the
  index finger to the heel of the hand, the fingers round it and the thumb wrapped round it the other way on the
  driver's side (a thumb of normal length, not lying out along the rim). Every joint bends only the way a hand's does: no
  thumb or finger bent backwards or standing off what it holds. The hands turn the wheel the way drivers do
  (`rimGrips`): a hand on the rim rides with it, the grip turning with the rim, the back of each hand toward the driver
  (never the palm turned up to the eye), the wrist bending only within its range and the forearm following; small
  corrections move no grip. At a big turn in Seattle the hands go hand over hand: a hand carried past what its wrist
  and arm reach (down past about four o'clock on its own side, or over the top to about ten o'clock on the other
  side) lets go, lifts off the rim with its fingers open and travels on a short eased arc (about 0.15–0.3 s) to grip
  again upstream, crossing over the other arm toward the top at least a hand's width from it; once it holds, the hand
  under it lets go and goes back to its own side. The two arms never pass through each other: as the crossing hand comes
  the hand under it slides on along the rim to make room, the crossing hand travels on an arc lifted toward the
  driver, the arm under drops its elbow and grips more from outside, and it leaves low, in across the wheel's face under
  that forearm; the elbows stay out on their own sides. The other hand always
  keeps holding and turning the wheel: never are both hands off the rim, and a hand that cannot let go yet lets the rim
  slide through its grip at the edge of its reach (and then lets go as soon as the other one holds). While the wheel
  unwinds a hand grips again at its own home point of the rim, and back at straight ahead with the wheel still the
  hands go home one at a time. In Bucharest only the left hand steers and the right one never leaves the gear
  selector: a turn the left hand can follow it follows; past its reach (over the top past about half past one, or
  down its side to about twenty to ten, while the wheel keeps turning that way for a moment) it lets go and grips again further back on the left of the rim (about half past
  nine to pull up and over at a right turn, just left of twelve to pull down at a left one), as often as the turn
  needs, the wheel unheld during each short move; while the wheel unwinds it slides back through the loose fist, and
  back at straight ahead the fist slides (or, from far round, moves) back to twelve. Quick taps, small stick nudges
  and quick reversals never make it let go: the fist rides with the rim near twelve and slides back, and a regripping
  hand moves no faster than a hand does. The wheel turns at a hand's pace whatever the input: the drawn wheel follows
  the steering input through a rate- and acceleration-limited ramp (`steerWheel`), so a key tap of 0.1–0.25 s turns it
  about 7–35° at a standstill and less at speed, and a held key reaches full lock (about 90°, less at speed) in under a
  second; the car's handling does not depend on it. The elbow of an arm that crosses
  over the wheel lifts out and up (the forearm comes in along the top, not across the hub). The grips follow only the steering history, the same at any frame rate
  (`game/dev/rim-grips.test.mjs`; the arms' clearance: `game/dev/driver-arms-clear.test.mjs`). The horn puts the right palm flat on the hub
  pad. The body (`game/src/first-person-body.js`) is a torso in the sleeves' jacket with
  a collar and a seat belt from the B-pillar across the chest to the buckle, hips on the seat cushion, thighs, knees and
  shins that pass under the rim, and shoes: the left foot rests on the dead pedal, the right foot pivots on its heel
  between the accelerator and the brake and presses the pedal the player's input asks for (both pedals move with it).
  The upper arms end in the body's shoulders, which follow the head's lean, turn a little with the look and come
  forward for a far hand, so no arm end, sleeve opening or gap shows at any look angle (±150° / ±40°, look-back).
  Nothing is drawn above the collar (the camera is the head) and no part of the body is in view when looking straight
  ahead. Body and hands are lit like the cabin (not glowing at night), are hidden with the cockpit, cast no shadow,
  never enter the collision body or the mirror, and cost two draw calls (about 14,000 triangles per hand skin, 612 for
  the body) without per-frame
  allocation.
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
shader churn. When both maps are visible, the dashboard navigation and HUD minimap both keep updating during
slow frames. On desktop at 20 FPS each display refreshes at least once every two frames.
R17.7 One map launcher: the Map button at the top right next to Menu (☰ / ⏸) on every device does what `M` does (the
district map in the story, the world map while roaming or flying the drone, the spot map in a tourist spot, whose
mini-map is display-only on touch); the district map's 🌍 button and Menu reach the world map. Phones (portrait and
landscape): the chapter line, NEXT and the turn instruction share one compact top-left card (one line each; the turn two
lines at most in portrait); a district change shows the district name in the chapter line for a few seconds; no progress
line or street caption over it in the story; the mini-map is small with a corner collapse chip (portrait: top right
under the speed limit and fuel; landscape: left under the card); one one-line toast at a time; speech bubbles wrap, stay
on screen and never overlap each other or the HUD; left / right HUD elements keep clear of the landscape safe areas.
Portrait: weather, drone, camera and car exit through Menu; Rear and Horn sit right above the pedals. Outdoor launchers
hide inside offices. World-map city tabs wrap so all five stay visible.

## Acceptance
- Visual QA cockpit detectors: screen fully in frustum and unoccluded at all four viewports; 0 canvas text overflows;
  0 HUD overlaps.
- Screenshots per viewport, portrait and landscape.
