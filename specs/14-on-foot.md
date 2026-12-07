# 14 — On foot (GTA-style)

Owner role: **gameplay** (`onfoot.js`, `game-foot.js`, hooks in main.js/input.js/hud.js).

The player can leave the car and walk, run and jump, GTA-style.

## Requirements
R14.1 `Enter` (+ touch button) near/at the car: exit on the driver's side (short animation: door opens, camera steps out); get back in within 3 m of the driver's door.
R14.2 First person on foot: mouse look (pointer lock / hold-right / touch drag), WASD, Shift run (2×), Space jump, crouch optional; head bob; footstep sounds by surface.
R14.3 Collisions: buildings, props, walls, vehicles (cars can bump/push you; cars yield at crossings and honk); can't walk through the parked player car.
R14.4 The car stays where parked (hazard lights), is an obstacle for traffic; traffic routes around it.
R14.5 Walk into CV offices through the door; walking nav route on the dash map/minimap (sidewalk preferred); speed-limit HUD hidden on foot.
R14.6 Reusable `OnFootController` (contract in 01) used by the office interiors and tourist spots (spec 15).
R14.7 Photo mode works on foot (spec 16).
R14.8 Car finding uses the distance chip, map/walking route, V to return and T to call the car (no on-foot key-fob
action; L is the driving headlight control). Cockpit meshes, including the mirror glass, stay hidden on foot, during car
calls and camera changes.
R14.9 The walker sees their own body when they look down (`game/src/first-person-walk.js`, carried by both walkers:
`OnFootController` in the districts and `LocalWalker` in the visits; the driver's clothes, body of
`first-person-figure.js`, hands of `first-person-hands.js`): chest and belly, hips, legs and shoes, and the arms at
the sides. The legs step with the distance walked: one cycle covers `GAIT.cycle(speed)` metres and a standing foot's
point on the ground goes back exactly as fast as the walker goes forward (heel first, then the ball as the foot rolls
onto its toes), so feet do not slide at any speed, forward, backward or sideways; standing brings the feet together;
in a jump the legs hang. The arms hang relaxed at the sides (fingers loosely curled, the thumb by the index finger, the
palm toward the thigh) and each swings forward as the other side's foot lands, a little bent at the elbow; running bends
them about 90° and pumps them with the hands in loose fists. Every hand stays in line with its forearm; looking ahead the
hands stay out of view, looking down they show at the sides, and amplitude and bend follow the speed, so starting and
stopping never jump. The
body stands in the scene under the eye, turned with the walker's heading, never with the look; looking down takes the
hips back a little so the chest does not hide the feet. It costs two draw calls (body, arms), casts no shadow, has no
collider, and the near plane never cuts it open. It is hidden whenever the walker is not in control (camera rides, the
car, boats and the bike have their own rigs), while the camera is away from the eye, and its arms are hidden while a
visit shows hands of its own (a held glass, the fish, the dance).

## Acceptance
- Exit/enter works in every district; can't fall through the world; can't get stuck (R reset on foot → nearest sidewalk).
- Harness scenario `foot`: exit, walk 200 m along sidewalks, cross at a zebra, enter an office, return, drive away — no issues.
