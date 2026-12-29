// ============================================================================
//  Seattle Center — one combined visit (spec 15 R15.7): the Space Needle
//  (1962; walk its base, ride up to the 520 ft observation level, the open-air
//  deck and The Loupe's turning glass floor), Chihuly Garden and Glass
//  (Glasshouse with the 30 m red/orange/yellow suspended sculpture; glass in
//  the garden beds — Dale Chihuly credited), actual mapped museum context, the 1962
//  ALWEG monorail with a train looping to the station, the Wright fountain. Activities (./seattle-center-activities.js):
//  "Up the Needle" (the ride here, then a Skyriser and the glass floor), the International Fountain dare, Sonic Bloom.
//  Artworks are modelled from descriptions (no photo textures).
//  Local frame: x east, z south; origin = Space Needle centre (OSM w12903132).
// ============================================================================
import * as THREE from '../../../vendor/three.module.min.js';
import { GeoBatch, M, rng, canvas, canvasTexture, clamp, lerp, headingFromBearing, alongPolyline, polylineLength, centroid, offsetPolyline, compactTriangles, capsuleGeometry, inPoly, distPolyline } from '../kit.js';
import { railing } from '../props.js';
import { seaNeedle, seaBackdrop, seaActivity } from './sea-common.js';
import { NEEDLE as NL, needlePavilion } from '../space-needle.js';
import { addTraffic } from '../cars.js';
import { photoHunt } from '../photo-hunt.js';
import { declareInterior } from '../precip-shelter.js';
import { activityFlow } from '../participation.js';
import { carriagewayTest, facadeMaterial, streetBands } from '../osm.js';
import {prepareSourceContext,addSourceContext} from '../source-context.js';
import { horizonCuller, solidShells, onRenderCamera, distanceHide } from '../frame-budget.js';
import { sourceRecord } from '../source-buildings.js';
import { internationalFountain } from './seattle-center-fountain.js';
import { needleNerve, fountainDare, sonicBloom, sonicBloomLayout } from './seattle-center-activities.js';
import { seattleCenterHeroes, ARENA, arenaParts } from './seattle-center-heroes.js';
import { mopopSkin, MOPOP_LOBES } from './seattle-center-mopop.js';
import { seattleCenterPlanting } from './seattle-center-trees.js';
import { buildChihuly } from './seattle-center-chihuly.js';
import { prepareGallery, buildGallery, paintPromenade } from './chihuly-gallery.js';
import { promenadeCanopy } from './seattle-center-promenade.js';
import { preparePacSciCanopies } from './seattle-center-pacsci.js';
import { buildPacSciBackdrop } from './seattle-center-pacsci-halls.js';
import { prepareFisherPavilion } from './seattle-center-fisher.js';
import { hyattSource, buildHyatt } from './seattle-center-hyatt.js';
import { buildAperture } from './seattle-center-aperture.js';
import { prepareGiftShops } from './seattle-center-gifts.js';
import { makeHeldHands } from '../../first-person-hands.js';
import { LevelLiquid, makeCrumbs, bake, at as placed, heldMesh, bakedMaterial, sipPose, pulse, headNod, steadyHeld, smooth } from '../eat-drink.js';

const NEEDLE = { x: 0.3, z: 0.7, y: 1.5 };
const MONO = [[-46, -86], [-23, -87], [-8, -87], [10, -88], [37, -89], [49, -88], [56, -87], [64, -86], [71, -83], [78, -80], [96, -62], [102, -54], [105, -50], [109, -43], [115, -39], [124, -30], [129, -10], [129, 60], [126, 160], [126, 300]];
const MONO_Y = 7.6; // guideway top above the plaza (≈ 2nd-floor level at MoPOP)
// Seattle Center station (OSM w161609433, building=train_station, layer 3): an elevated deck, not a building. The two station
// tracks are OSM w394955906 + w4755065 (north) and w394955955 + w161609432 (south), which diverge round the island platform;
// west of MoPOP the guideways follow them (east of x = 56 they keep the MONO offsets, the splice is inside MoPOP).
// Platforms w333355315 (south), w333355314 (island), w333355317 (north); concourse w637649471 (highway=pedestrian, at grade
// with the Center grounds south of it). Deck level: USGS 3DEP 1 m DEM at the concourse (47.62111, −122.34999) = 42.56 m,
// spot origin 40.5 m → +2.05; official panorama 1_C7cgJZv-E44e8HIqd5tg (on the concourse) @170 shows the plaza level with
// it and a ramp down to the east, @330 the platforms level with the concourse, a drop to trees behind the railings.
const TRK_N = [[-45.9, -86.4], [-23.4, -86.9], [-7.6, -87.3], [9.5, -87.8], [37, -88.8], [43.2, -88.8], [49.1, -88.4]];
const TRK_S = [[-45.2, -76.5], [-22.5, -78.8], [-7.3, -80.3], [10.1, -82], [30.6, -84.3], [36.1, -84.7], [43.1, -85], [49.4, -84.6]];
const STATION_DECK = 2.05, STATION_RAIL = STATION_DECK - 0.5; // platform at the car floor, ≈ 0.5 m over the beam top (estimate)
function monoS(x, z) { // arc length of the nearest point on the MONO centre line
    let best = 1e9, bs = 0, acc = 0;
    for (let i = 1; i < MONO.length; i++) { const [ax, az] = MONO[i - 1], [bx, bz] = MONO[i], dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz), t = clamp(((x - ax) * dx + (z - az) * dz) / (L * L), 0, 1), d = Math.hypot(ax + dx * t - x, az + dz * t - z);
        if (d < best) { best = d; bs = acc + t * L; } acc += L; }
    return bs;
}
// Museum parent/parts remain context, without an invented replacement mass.
// Their metal skins are not apartment façades or additional hero replacements.
const MOPOP_PARTS = new Set(['w161587742', 'w1092469435', 'w1534908988', 'w1534908989', 'w1534908990', 'w1534908991', 'w1534908992', 'w1534908993', 'w1534908994']);
const MOPOP_METAL = 'mopop-source-metal';

function mopopMetalMaterial() {
    const mat = facadeMaterial(MOPOP_METAL);
    if (mat.userData.mopopMetal) return mat;
    const c = canvas(256, 256), g = c.getContext('2d'), r = rng(2000);
    g.fillStyle = '#f4f4f4'; g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 16) for (let x = -16; x < 256; x += 32) {
        const xx = x + (y / 16 % 2) * 16, shade = 232 + Math.floor(r() * 20);
        g.fillStyle = `rgb(${shade},${shade},${shade})`; g.fillRect(xx, y, 31, 15);
    }
    mat.map.dispose(); mat.emissiveMap.dispose();
    mat.map = canvasTexture(c, { repeat: true }); mat.emissiveMap = null;
    mat.emissive.set('#000000'); mat.emissiveIntensity = 0;
    mat.metalness = 0.65; mat.roughness = 0.4;
    mat.userData.nightWindows = false; mat.userData.mopopMetal = true; mat.needsUpdate = true;
    return mat;
}

// All New Glass shows a second storefront-height curtain outside the boarding drum.
// The lift is triggered from the plaza. Glaze the shop's steel portal so the
// player can still see the displays and tell where the solid threshold is.
function pavilionGallery(pav) {
    const b = new GeoBatch(), sill = NL.pavH + .58, top = NL.drumTop - .86;
    const steel = '#303d4d', radius = NL.pavR, panes = 72;
    const pt = (a, y, r = radius) => [r * Math.cos(a), y, r * Math.sin(a)];
    for (let i = 0; i < panes; i++) {
        const a = i * 2 * Math.PI / panes, e = (i + 1) * 2 * Math.PI / panes;
        b.quad(pt(a, sill), pt(a, top), pt(e, top), pt(e, sill), '#6c93a0', 'gallery-glass');
        b.box(...pt(a, sill), .19, top - sill, .105, steel, 'metal', -a);
        for (const [y, h, r] of [[sill - .21, .42, .13], [sill + .85, .07, .04], [top - .28, .38, .13]]) {
            b.boxC(...pt((a + e) / 2, y, radius + r), .14, h, 2*(radius + r)*Math.tan((e-a)/2), steel, 'metal', -a);
        }
        // Opaque perimeter of the clerestory around a glazed central skylight.
        b.quad(pt(a, top), pt(a, top, radius - 2.65), pt(e, top, radius - 2.65), pt(e, top), '#6b7581', 'metal');
        b.quad(pt(a, top, radius - 2.65), pt(a, top, NL.drumR), pt(e, top, NL.drumR),
            pt(e, top, radius - 2.65), '#8ca5b2', 'gallery-glass');
        if (i % 3 === 0) b.rod(pt(a, top - .1), pt(a, top - .1, NL.drumR), .12, steel, 'metal', 4);
    }
    const half = Math.PI / 24, z = radius * Math.cos(half), w = radius * Math.sin(half);
    for (const side of [-1, 1]) {
        b.quad([0,.04,z], [w*side,.04,z], [w*side,2.5,z], [0,2.5,z], '#739995', 'gallery-glass');
        for (const x of [.034, w/2]) b.box(x*side, 0, z, .058, 2.5, .09, steel, 'metal');
        for (const y of [.06, 2.45]) b.boxC(w*side/2, y, z, w, .10, .08, steel, 'metal');
        b.box(.16*side, .81, z+.11, .039, .61, .04, '#c0cad1', 'metal');
        for (const y of [.86,1.37]) b.boxC(.16*side, y, z+.05, .039, .04, .12, '#889ba2', 'metal');
    }
    const glass = new THREE.MeshStandardMaterial({
        vertexColors: true, metalness: .32, roughness: .14, opacity: .55, transparent: true,
        emissive: 0xffdcb4, emissiveIntensity: .01, depthWrite: false, side: THREE.DoubleSide,
    });
    glass.userData.dayGlow = .01; glass.userData.nightGlow = .2; glass.forceSinglePass = true;
    const gallery = b.build('needle-gallery', { matOverrides: { 'gallery-glass': glass } });
    gallery.getObjectByName('needle-gallery:gallery-glass').castShadow = false;
    pav.add(gallery);
}

// ---------------------------------------------------------------------------- Space Needle: tower, base pavilion, both public levels, elevator
/**
 * The tower and its rooms come from ../space-needle.js (OSM parts + Street View). This function places them, makes the
 * two public levels walkable (500 ft: The Loupe with its turning glass floor and the lounge; 520 ft: the observation
 * room with the cafe, the wine bar and the open-air deck; the stair between them) and runs the elevator ride.
 */
function buildNeedle(ctx) {
    const y = NEEDLE.y, X = NEEDLE.x, Z = NEEDLE.z, L = NL, TAU = Math.PI * 2;
    ctx.skipBuildings.add('w12903132');
    const n = seaNeedle({ detail: 1, visitorGlass: true }); n.position.set(X, y, Z); ctx.add(n);
    const pav = needlePavilion(); pavilionGallery(pav); pav.position.set(X, y, Z); ctx.add(pav);
    const N = n.userData;
    ctx.onNight((k) => { N.night(k); pav.userData.night(k); }); ctx.onUpdate((dt) => N.update(dt));
    const at = (r, a) => [X + Math.cos(a) * r, Z + Math.sin(a) * r];
    const ringPoly = (r, k = 48) => Array.from({ length: k }, (_, i) => at(r, i / k * TAU));
    const azOf = (px, pz) => Math.atan2(pz - Z, px - X), radOf = (px, pz) => Math.hypot(px - X, pz - Z);
    const past = (a, a0) => ((a - a0) % TAU + TAU) % TAU; // angle travelled from a0 to a, 0..2π
    // the pavilion's footprint (OSM way 12903132); the legs stand inside it
    ctx.poly(ringPoly(L.pavR + 0.15), { y0: y - 3, y1: y + L.drumTop + 1, roofHeightAt: () => y + L.drumTop + 1 }); // ground level only: the rooms 150 m above stand over it
    // ---- walls with a height band (both collision consumers read the band: on foot the end heights, the local walker y0 / y1)
    const wall = (a, b, y0, y1) => ctx.collider({ wall: true, ax: a[0], az: a[1], bx: b[0], bz: b[1], y0, y1, y0a: y0, y1a: y1, y0b: y0, y1b: y1, nx: 0, nz: 1, intended: true });
    const arcWall = (r, a0, a1, y0, y1) => { const k = Math.max(1, Math.ceil(Math.abs(a1 - a0) * r / 1.1)); for (let i = 0; i < k; i++) wall(at(r, a0 + (a1 - a0) * i / k), at(r, a0 + (a1 - a0) * (i + 1) / k), y0, y1); };
    const radWall = (a, r0, r1, y0, y1) => wall(at(r0, a), at(r1, a), y0, y1);
    const block = (r0, r1, a0, a1, y0, y1) => { arcWall(r0, a0, a1, y0, y1); arcWall(r1, a0, a1, y0, y1); radWall(a0, r0, r1, y0, y1); radWall(a1, r0, r1, y0, y1); };
    const LOUPE_Y = y + L.loupeY, DECK_Y = y + L.deckY, St = L.stair, lo = [LOUPE_Y - 0.5, LOUPE_Y + 2.6], hi = [DECK_Y - 0.5, DECK_Y + 2.6];
    // Follow the sloping Loupe glazing. At the next level the outdoor
    // observation ring starts at deckInR and stays open to the weather.
    declareInterior(ctx, { name: 'needle-loupe', circle: { x: X, z: Z, r: L.loupeWallR, topR: L.loupeTopR }, y0: LOUPE_Y, y1: y + L.loupeCeil });
    declareInterior(ctx, { name: 'needle-deck-hall', circle: { x: X, z: Z, r: L.deckInR }, y0: y + L.loupeCeil, y1: y + L.deckCeil });
    // ---- walkable floors. A floor is only seen from within 1.6 m below its underside, so the levels do not lift each other.
    ctx.ground.addPoly(ringPoly(L.loupeWallR - 0.08), (px, pz) => { const r = radOf(px, pz); return r < L.coreR - 0.05 ? NaN : r >= L.turnR0 && r <= L.turnR1 ? LOUPE_Y + 0.02 : LOUPE_Y; }, LOUPE_Y - 1);
    const inStairWell = (px, pz) => { const r = radOf(px, pz); return r < St.r1 + 0.05 && past(azOf(px, pz), St.a0) <= St.a1 - St.a0; };
    ctx.ground.addPoly(ringPoly(L.deckOutR + 0.1), (px, pz) => (radOf(px, pz) < L.coreR - 0.05 || inStairWell(px, pz) ? NaN : DECK_Y), DECK_Y - 1);
    // the stair: 34 risers on an arc against the core; cut in pieces so that the upper flight is not seen from the floor below it
    { const rise = (L.deckY - L.loupeY) / St.steps, da = (St.a1 - St.a0) / St.steps, PIECES = 12;
        const treadY = (px, pz) => LOUPE_Y + rise * (clamp(Math.floor(past(azOf(px, pz), St.a0) / da), 0, St.steps - 1) + 1);
        for (let k = 0; k < PIECES; k++) {
            const b0 = St.a0 + (St.a1 - St.a0) * k / PIECES, b1 = St.a0 + (St.a1 - St.a0) * (k + 1) / PIECES, poly = [];
            for (let i = 0; i <= 3; i++) poly.push(at(St.r0 - 0.04, b0 + (b1 - b0) * i / 3)); for (let i = 3; i >= 0; i--) poly.push(at(St.r1 + 0.04, b0 + (b1 - b0) * i / 3));
            ctx.ground.addPoly(poly, treadY, LOUPE_Y + rise * (Math.round((b0 - St.a0) / da) + 1) - 0.9);
        }
        arcWall(St.r1 + 0.12, St.a0, St.a1, lo[0], DECK_Y + 1.1);            // stringer / balustrade on the open side, floor to rail
        radWall(St.a1, L.coreR, St.r1 + 0.12, lo[0], DECK_Y - 0.5);          // closed under the head of the flight
        radWall(St.a0, L.coreR, St.r1 + 0.12, DECK_Y - 0.5, DECK_Y + 1.1);   // balustrade over the foot, upstairs
    }
    // ---- 500 ft: core, glazing, the lounge counter with its stools, the banquette
    arcWall(L.coreR + 0.05, 0, TAU, ...lo); arcWall(L.loupeWallR - 0.14, 0, TAU, ...lo);
    { const B = L.bar; block(B.r0 - 0.05, B.r1 + 0.78, B.a0 - 0.02, B.a1 + 0.02, ...lo); for (const a of [B.a0 - 0.02, B.a1 + 0.02]) radWall(a, L.coreR, B.r0, ...lo); }
    { const S = L.sofa; arcWall(S.r1 + 0.06, S.a0, S.a1, ...lo); for (const a of [S.a0, S.a1]) radWall(a, L.coreR, S.r1 + 0.06, ...lo); for (let i = 0; i < 4; i++) { const a = S.a0 + 0.1 + (S.a1 - S.a0 - 0.2) * i / 3; block(S.r1 + 0.45, S.r1 + 1.05, a - 0.04, a + 0.04, ...lo); } }
    // ---- 520 ft: core, glazed wall with its four doorways, the barrier, cafe, wine bar, tables, the glass benches
    arcWall(L.coreR + 0.05, 0, TAU, ...hi); arcWall(L.deckOutR - 0.08, 0, TAU, ...hi);
    { const gap = (L.doorHalf - 0.12) / L.deckInR, D = [...L.doorAz].sort((a, b) => a - b); D.forEach((d, i) => { const next = D[(i + 1) % D.length] + (i + 1 === D.length ? TAU : 0); arcWall(L.deckInR, d + gap, next - gap, ...hi); }); }
    { const C = L.cafe; block(C.r0 - 0.05, C.r1 + 0.12, C.a0 - 0.02, C.a1 + 0.02, ...hi); for (const a of [C.a0 - 0.02, C.a1 + 0.02]) radWall(a, L.coreR, C.r0, ...hi); }
    { const W = L.wine; block(W.r0 - 0.05, W.r1 + 0.76, W.a0 - 0.02, W.a1 + 0.02, ...hi); for (const a of [W.a0 - 0.02, W.a1 + 0.02]) radWall(a, L.coreR, W.r0, ...hi); }
    for (const t of L.deckTables) block(t.r - 0.45, t.r + 0.45, t.az - 0.09, t.az + 0.09, ...hi);
    for (let i = 0; i < L.benches; i++) { const a = (i + 0.5) / L.benches * TAU, hw = 0.9 / 15.9; arcWall(15.42, a - hw, a + hw, ...hi); for (const e of [a - hw, a + hw]) radWall(e, 15.42, L.deckOutR - 0.08, ...hi); }
    // the Loupe turns once every 45 min and carries whoever stands on it (real speed)
    const LOUPE_W = TAU / 2700;
    ctx.onUpdate((dt, s) => {
        N.loupe.rotation.y += LOUPE_W * dt;
        const p = s.ctl?.position; if (!p || ride || Math.abs(p.y - LOUPE_Y) > 0.6) return;
        const r = radOf(p.x, p.z); if (r < L.turnR0 || r > L.turnR1) return;
        const a = azOf(p.x, p.z) - LOUPE_W * dt; s.ctl.x = X + Math.cos(a) * r; s.ctl.z = Z + Math.sin(a) * r;
    });
    // soft pools of light under the entrance canopy (the rooms upstairs are lit by their own fittings)
    for (const [dx, dz] of [[-4, 22.5], [4, 22.5], [0, 26]]) ctx.lampPoints.push({ x: X + dx, z: Z + dz, h: 4, noPost: true });
    // ceiling light for the people upstairs at night (staff, guests): over the opaque floors only, clear of the glass floor
    for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * TAU; for (const [r, yy, h] of [[8.2, LOUPE_Y, 3.2], [9.6, DECK_Y, 2.7]]) { const [px, pz] = at(r, a); ctx.lampPoints.push({ x: px, z: pz, y: yy, h, noPost: true }); } }
    // ---- the ride (note 57): the gold car climbs the core to the observation level in 41 s; you stand in it and can look round.
    // OSM way 1136496123: the public approach meets the pavilion at (-0.7, 18.9), its south doorway.
    const door = { x: X - 0.7, z: Z + L.pavR + 0.9 };
    const cab = N.elevators[0], flow = activityFlow(ctx), ca = Math.cos(cab.a), sa = Math.sin(cab.a);
    const lobby = (yy) => ({ x: X + ca * (L.coreR + 1.4), z: Z + sa * (L.coreR + 1.4), yy });
    let ride = null;
    ctx.extras.needleElevator = { debug: () => ride && { t: ride.t, speed: ride.speed, y0: ride.y0, y1: ride.y1 } };
    // "Up the Needle" (spec 15 R15.11): the ride is its first beat; the Skyriser and the glass floor follow upstairs
    const onLevel = (s, yy) => Math.abs(s.ctl.position.y - yy) < 1.2;
    const nerve = needleNerve(ctx, { X, Z, L, DECK_Y, LOUPE_Y, loupe: N.loupe, turnRate: LOUPE_W, flow, riding: () => !!ride, onLevel });
    ctx.extras.needleNerve = nerve;
    ctx.onUpdate((dt, s) => {
        if (!ride) return;
        ride.t += dt * ride.speed;
        const k = clamp(ride.t / 41, 0, 1), e = k * k * (3 - 2 * k), yy = lerp(ride.y0, ride.y1, e);
        cab.pinned = true; cab.y = yy - y; cab.cab.position.y = cab.y;
        const px = X + ca * (L.cabR + 0.1), pz = Z + sa * (L.cabR + 0.1);
        const lk = s.input?.takeLook?.() || { dx: 0, dy: 0 }; ride.heading -= lk.dx * 0.0024; ride.pitch = clamp(ride.pitch - lk.dy * 0.0024, -1.3, 1.2);
        s.ctl.rig?.position.set(px, yy + 1.66, pz); s.ctl.rig?.rotation.set(ride.pitch, ride.heading, 0, 'YXZ');
        if (flow.run) { flow.run.progress.value = k; flow.run.status.textContent = `${Math.round(k * 100)}% · ${ride.speed > 1 ? 'Accelerated game ride' : 'Elevator moving'}`; }
        if (k >= 1) flow.complete();
    });
    const startRide = (s, up) => {
        const origin = { ...s.position, heading: s.ctl.heading, pitch: s.ctl.pitch }, from = up ? y + L.cabBaseY : Math.abs(s.ctl.position.y - LOUPE_Y) < 1.2 ? LOUPE_Y : DECK_Y;
        flow.begin(s, { title: up ? 'Up the Needle: the elevator' : 'Return to the plaza', action: 'Hurry the game ride (×4)', cameraRide: true,
            help: 'Look around while the gold car moves: the doors are behind you. Leave returns you to your starting floor without completing the ride.',
            started(s) { ride = { t: 0, speed: 1, y0: from, y1: up ? DECK_Y : y + L.cabBaseY, heading: Math.atan2(ca, sa) + Math.PI, pitch: up ? -.05 : .1 }; s.sound.play('whoosh'); },
            actioned(s, r) { if (ride) ride.speed = 4; r.busy = true; r.button.textContent = 'Enjoy the view'; },
            cancel(s) { ride = null; cab.pinned = false; s.ctl.enter(origin.x, origin.z, origin.heading, origin.y); s.ctl.pitch = origin.pitch; s.ctl.place?.(); },
            complete(s) {
                ride = null; cab.pinned = false;
                if (up) { const p = lobby(DECK_Y); s.ctl.y = DECK_Y; s.ctl.teleport(p.x, p.z, Math.atan2(ca, sa) + Math.PI); s.ctl.place?.(); nerve.beat(s, 'elevator', '🛗 520 ft up in 41 seconds', 'You are on the observation level.'); }
                else { s.ctl.y = y; s.ctl.teleport(door.x, door.z + 1.2, 0); s.ctl.place?.(); }
            },
        });
    };
    ctx.interactables.push({ kind: 'activity', x: door.x, z: door.z, y, r: 3, tourActivityIds: ['up-the-needle'], label: 'Up the Needle: ride the elevator (41 s)', cond: s => !ride && Math.abs(s.ctl.position.y - y) < 1.2, use: s => startRide(s, true) });
    for (const yy of [DECK_Y, LOUPE_Y]) { const p = lobby(yy); ctx.interactables.push({ kind: 'ride', x: p.x, z: p.z, y: yy, r: 2.4, label: 'Ride the elevator back down', cond: s => !ride && onLevel(s, yy), use: s => startRide(s, false) }); }
    // On the Loupe, manually frame the downward view through the glass.
    { const [hx, hz] = at(L.loupeTableR, Math.PI / 2 + 0.26), [tx, tz] = at(L.loupeTableR + 0.5, Math.PI / 2 + 0.34);
        ctx.extras.loupeLook = photoHunt(ctx, { x: hx, z: hz, y: LOUPE_Y, r: 3.2,
            cond: s => !ride && onLevel(s, LOUPE_Y), title: 'Look down through the glass floor',
            unavailable: 'The floor below you rotates at its real slow speed.',
            targets: [{ label: 'The view beneath the revolving glass', x: tx, z: tz, y: LOUPE_Y - .04, radius: .18, minDistance: .6, maxDistance: 5, surfaceTolerance: .15, holdSeconds: .75 }],
            onDone: s => done(s, 'lm-needle-loupe', '👀 Through The Loupe', 'You aimed down through the revolving glass and captured the view. The floor turns once every 45 minutes.') }); }
    // ---- one drink at The Loupe Lounge: an incidental, not a counted activity and not on the list (`offer: false`). A short
    // held-item sequence: order, then sips that only advance when their animation has played. No price: none is sourced.
    {
        const M0 = { level: LOUPE_Y, c: L.bar, out: 1.2, title: 'The Loupe Lounge', label: 'Order a cocktail at The Loupe Lounge',
            steps: ['Order a cocktail', 'Take a sip', 'Another sip', 'Finish the glass'], say: ['The bartender stirs it over one large ice cube…', 'Smoky. The city turns slowly under your feet.', 'The view is the garnish.', 'Gone. The floor has moved on without you.'],
            toast: ['🍸 One for the view', 'A cocktail at The Loupe Lounge, 500 ft up. The game has no sourced menu, so it names no price.'] };
        // what you hold, in the player's own right hand: a tumbler, the drink level in it, one large ice cube afloat
        const hold = new THREE.Group(); hold.name = 'needle-held-order'; hold.visible = false;
        const GLASS = { r0: .031, r1: .0355, y0: .009, y1: .084 }, FULL = .72, GRIP = { y: .03, r: .05, turn: .15 }, SCALE = 1.35, SIP = 1.4; // (drawn a third larger: it is seen past the hand)
        const clear = new THREE.MeshStandardMaterial({ color: '#dcecf0', emissive: '#dcecf0', emissiveIntensity: .22, transparent: true, opacity: .26, roughness: .08, side: THREE.DoubleSide, depthWrite: false });
        const vessel = new THREE.Group(), heldHands = makeHeldHands(); hold.add(vessel, heldHands.mesh); vessel.scale.setScalar(SCALE);
        const wall = heldMesh(vessel, new THREE.CylinderGeometry(.038, .034, .085, 18, 1, true), clear, 'tumbler'); wall.position.y = .043; wall.renderOrder = 3;
        heldMesh(vessel, bake([[new THREE.CylinderGeometry(.034, .034, .008, 18), '#c9dde2', placed(0, .004, 0)]]), bakedMaterial({ roughness: .2 }), 'tumbler-foot');
        const drink = new LevelLiquid({ ...GLASS, color: '#b9651f', emissive: '#b9651f', roughness: .15 }); vessel.add(drink.mesh);
        const ice = heldMesh(vessel, new THREE.BoxGeometry(.03, .03, .03), new THREE.MeshStandardMaterial({ color: '#eaf4f6', emissive: '#eaf4f6', emissiveIntensity: .2, transparent: true, opacity: .75, roughness: .1 }), 'ice'); ice.renderOrder = 2;
        const drops = makeCrumbs(hold, { max: 4 });
        let step = 0, anim = 0, clinked = false;
        const pose = (s, dt = 0) => {
            const u = anim, n = M0.steps.length, sips = n - 1, X = s.camera.aspect < 0.75 ? 0.09 : 0.23, Y = -0.33, Z = -0.62, was = FULL * Math.max(0, 1 - (step - 1) / sips), to = FULL * Math.max(0, 1 - step / sips);
            let level = step === 0 ? FULL : was, nod = 0;
            steadyHeld(hold, s.camera, step === 0 ? .3 * (1 - smooth((u - .7) / .3)) : 0); drink.update(dt); drops.update(dt); // (the order: it arrives as the bartender finishes)
            vessel.position.set(X, Y, Z); vessel.rotation.set(0, 0, 0);
            if (step > 0 && u > 0) { level = was + (to - was) * smooth((u - .44) / .26);
                sipPose(vessel, u, X, Y, Z, .0855 * SCALE, .038 * SCALE, Math.min(1.3, drink.pourTilt(level) + .1), .42, .7, .03); nod = -pulse(u, .4, .74) * (step === sips ? 1 : .6);
                if (!clinked && u > .46) { clinked = true; drink.kick(.4, 1.2); s.sound?.play?.('coin', .05); }     // the cube knocks the glass
                if (step === sips && u > .82 && clinked !== 2) { clinked = 2; drops.burst(vessel.position.x, vessel.position.y + .1, vessel.position.z + .04, 1, '#b9651f', .03, .004); } }
            drink.set(vessel, 0, level);
            // the cube rides the surface and slides to the low side of a tipped glass
            const tilt = vessel.rotation.x, down = Math.min(.012, Math.sin(tilt) * .02); ice.position.set(.003 + drink.sx * .02, Math.max(GLASS.y0 + .015, drink.top - .006 + Math.abs(down) * .4), down + drink.sz * .02); ice.rotation.set(-tilt + drink.sz * .5, .5, drink.sx * .5);
            heldHands.hold(1, vessel, GRIP); heldHands.rest(0); heldHands.write(); headNod(s.camera, nod);
        };
        const put = (s) => { headNod(s?.camera, 0); drops.clear(); hold.visible = false; hold.parent?.remove(hold); };
        const order = (s) => {
            flow.begin(s, { title: M0.title, action: M0.steps[0], focus: M0.focus, help: 'One drink with the view. It does not count as an activity.',
                started(s) { step = 0; anim = 0; s.camera.add(hold); hold.visible = true; pose(s); },
                actioned(s, r) { if (anim > 0) return; anim = 1e-4; clinked = false; r.busy = true; r.status.textContent = M0.say[step]; if (step === 0) s.sound?.play?.('coin'); },
                update(dt, s, r) {
                    if (anim > 0) { anim += dt / (step === 0 ? 1.6 : SIP); if (anim >= 1) { anim = 0; step++; r.busy = false; if (step >= M0.steps.length) { flow.complete(); return; } r.button.textContent = M0.steps[step]; } }
                    pose(s, dt); r.progress.value = (step + Math.min(1, anim)) / M0.steps.length;
                },
                cancel(s) { put(s); },
                complete(s) { put(s); s.ui.toast(M0.toast[0], M0.toast[1]); },
            });
        };
        ctx.extras.needleMenu = { order, debug: () => ({ step, anim, held: hold.visible && !!hold.parent }) };
        (ctx.extras.sceneCleanups ||= []).push(() => { put(); hold.traverse((o) => { o.geometry?.dispose?.(); o.material?.dispose?.(); }); });
        const mid = (M0.c.a0 + M0.c.a1) / 2, [ix, iz] = at(M0.c.r1 + M0.out, mid), [fx, fz] = at(M0.c.r0 - 0.4, mid);
        M0.focus = { x: fx, z: fz, y: M0.level + 1.35 };
        ctx.interactables.push({ kind: 'activity', offer: false, x: ix, z: iz, y: M0.level, r: 1.9, label: M0.label, cond: s => !ride && onLevel(s, M0.level), use: order });
    }
    // ---- people upstairs (fixed heights: the crowd's floor search is for the ground)
    const face = (a, inward) => Math.atan2((inward ? -1 : 1) * Math.cos(a), (inward ? -1 : 1) * Math.sin(a));
    const G = [], one = (r, a, yy, act, personas, o = {}) => { const [px, pz] = at(r, a), [lx, lz] = at(o.lookR ?? 60, a); G.push({ x: px, z: pz, r: 0.01, n: 1, act, look: [lx, lz], y: yy, personas, ...o }); };
    { const B = L.bar; one((L.coreR + B.r0) / 2 + 0.15, (B.a0 + B.a1) / 2, LOUPE_Y, 'watch', ['staff']);
        for (const i of [1, 2, 5, 7]) { const a = B.a0 + 0.06 + (B.a1 - B.a0 - 0.12) * i / (B.stools - 1); one(B.r1 + 0.52, a, LOUPE_Y + 0.76 - 0.45, 'sit', ['tourist_us', 'local', 'tech', 'tourist_de'], { yaw: face(a, true), fixedYaw: true, lookR: 0 }); } }
    for (const [a, p] of [[0.5, ['tourist_jp', 'photographer']], [2.3, ['tourist_us', 'kid']], [4.3, ['tourist_kr', 'tourist_cn']], [5.2, ['local', 'tourist_in']]]) one(L.loupeWallR - 0.62, a, LOUPE_Y + 0.012, 'watch', p);
    one(9.3, 1.25, LOUPE_Y, 'photo', ['tourist_es', 'tourist_ca'], { lookR: 12.4 });
    { const C = L.cafe, W = L.wine; one((L.coreR + C.r0) / 2 + 0.25, (C.a0 + C.a1) / 2 + 0.2, DECK_Y, 'watch', ['staff']); one((L.coreR + W.r0) / 2 + 0.2, (W.a0 + W.a1) / 2, DECK_Y, 'watch', ['staff']);
        for (const [i, a] of [C.a0 + 0.5, C.a0 + 0.62, C.a0 + 0.74].entries()) one(C.r1 + 0.75 + i * 0.05, a, DECK_Y, 'watch', ['tourist_us', 'tourist_cn', 'kid', 'tourist_in'], { lookR: 0 });
        for (const i of [1, 3]) { const a = W.a0 + 0.07 + (W.a1 - W.a0 - 0.14) * i / (W.stools - 1); one(W.r1 + 0.5, a, DECK_Y + 0.76 - 0.45, 'sit', ['tourist_de', 'local', 'tourist_ca'], { yaw: face(a, true), fixedYaw: true, lookR: 0 }); } }
    for (const [a, p] of [[0.38, ['tourist_us', 'photographer']], [1.75, ['tourist_cn', 'tourist_kr']], [3.3, ['tourist_jp', 'kid']], [4.75, ['tourist_es', 'tourist_us']], [5.85, ['tech', 'local']]]) one(L.deckInR + 1.0, a, DECK_Y, a > 3 ? 'photo' : 'watch', p);
    for (const [a, p] of [[1.05, ['tourist_in', 'tourist_ca']], [2.9, ['tourist_us', 'tourist_de']], [4.1, ['kid', 'local']]]) one(L.deckInR - 0.75, a, DECK_Y, 'watch', p);
    // a child on one of the Skyrisers, a parent standing by (the bench the visitor cannot take: needleNerve)
    // The glass rises to 50 cm at its inner lip (radius 15.5 m).
    one(15.85, nerve.kidBench, DECK_Y + 0.05, 'sit', ['kid'], { yaw: face(nerve.kidBench, true), fixedYaw: true, seat: { front: 0.375 }, r: 0, lookR: 0 });
    one(14.7, nerve.kidBench + 0.09, DECK_Y, 'watch', ['tourist_us', 'local'], { lookR: 16 });
    return { DECK_Y, LOUPE_Y, groups: G, door };
}

/** Howard S. Wright Memorial Fountain (OSM way 241876412, kerb 394259983): a ring kerb, shallow water and a cluster of
 *  upright jets, as on Street View. Jet heights and their rhythm are estimates. */
function buildFountain(ctx) {
    const d = ctx.data, g = ctx.ground, fw = d.areas.find((a) => a.id === 'w241876412'); if (!fw) return;
    const c = centroid(fw.poly), y0 = g.heightAt(c[0], c[1]), b = new GeoBatch(), R = 5.1;
    b.add(new THREE.CylinderGeometry(R, R, 0.42, 48, 1, true), 'stone', M(c[0], y0 + 0.21, c[1]), '#9b9891');
    b.add(new THREE.RingGeometry(R - 0.38, R, 48).rotateX(-Math.PI / 2), 'stone', M(c[0], y0 + 0.42, c[1]), '#aaa7a0');
    b.add(new THREE.CylinderGeometry(R - 0.38, R - 0.38, 0.2, 48, 1, true).scale(-1, 1, 1), 'stone', M(c[0], y0 + 0.32, c[1]), '#8d8a84');
    ctx.add(b.build('wright-fountain'));
    const water = new THREE.Mesh(new THREE.CircleGeometry(R - 0.38, 48), new THREE.MeshStandardMaterial({ color: '#3d6f80', roughness: 0.05, metalness: 0.3, emissive: new THREE.Color('#7fd0ff'), emissiveIntensity: 0 }));
    water.material.userData.nightEmissive = 0.25; water.rotation.x = -Math.PI / 2; water.position.set(c[0], y0 + 0.24, c[1]); water.name = 'wright-fountain-water'; ctx.add(water);
    const jm = new THREE.MeshStandardMaterial({ color: '#eef6fa', roughness: 0.3, transparent: true, opacity: 0.72, depthWrite: false, emissive: new THREE.Color('#dff3ff'), emissiveIntensity: 0.15 }); jm.userData.nightEmissive = 0.9; jm.name = 'wright-fountain-jets';
    const jg = new THREE.CylinderGeometry(0.035, 0.085, 1, 7, 1, true); jg.translate(0, 0.5, 0);
    const jets = []; for (let i = 0; i < 9; i++) { const a = i / 8 * Math.PI * 2, r = i === 8 ? 0 : 2.2, j = new THREE.Mesh(jg, jm); j.position.set(c[0] + Math.cos(a) * r, y0 + 0.24, c[1] + Math.sin(a) * r); j.castShadow = false; j.name = 'wright-fountain-jet'; ctx.add(j); jets.push(j); }
    let t = 0; ctx.onUpdate((dt) => { t += dt; jets.forEach((j, i) => { j.scale.y = (i === 8 ? 3.1 : 2.1) + Math.sin(t * 1.3 + i * 0.8) * 0.45 + Math.sin(t * 7 + i) * 0.06; }); });
    ctx.poly(Array.from({ length: 20 }, (_, i) => [c[0] + Math.cos(i / 20 * Math.PI * 2) * R, c[1] + Math.sin(i / 20 * Math.PI * 2) * R]), { y0: y0 - 3, y1: y0 + 1, roofHeightAt: () => y0 + 1 });
    ctx.lampPoints.push({ x: c[0], z: c[1], h: 3, noPost: true });
}

// ---------------------------------------------------------------------------- monorail: twin guideways on T-columns + a 4-car train looping through MoPOP
// Closed trackside gates. The original boarding platform is the island,
// with the two accessible gates per train (doors 2 and 7) painted yellow.
// Bay spacing is estimated from the mapped platform lengths.
function platformGates(ctx, dk, id, a, b, center, y) {
    const [ax, az] = a, [bx, bz] = b, len = Math.hypot(bx - ax, bz - az);
    const tx = (bx - ax) / len, tz = (bz - az) / len, yaw = -Math.atan2(tz, tx);
    const side = Math.sign(tx * (center[1] - az) - tz * (center[0] - ax));
    const bar = (d, h, width, height, colour) =>
        dk.box(ax + tx * d, y + h, az + tz * d, width, height, .06, colour, 'metal', yaw);
    const steel = '#c9cdd0', bay = len / 8;
    for (let i = 0; i < 8; i++) {
        const mid = (i + .5) * bay, outer = (bay - 1.75) / 2;
        const gate = id === 'w333355314' && (i === 1 || i === 6) ? '#ffc727' : steel;
        for (const sign of [-1, 1]) {
            bar(mid + sign * .92, 0, .085, 1.1, steel);
            bar(mid + sign * .81, .15, .058, .94, gate);
            for (const h of [.16, .61, 1.045]) bar(mid + sign * (.875 + outer / 2), h, outer, .055, steel);
        }
        for (const h of [.15, .45, .75, 1.03]) bar(mid, h, 1.63, .06, gate);
        bar(i * bay, 0, .085, 1.1, steel);
    }
    bar(len, 0, .085, 1.1, steel);
    ctx.collider({ wall: true, ax, az, bx, bz, y0a: y, y0b: y, y1a: y + 1.1, y1b: y + 1.1,
        y0: y, y1: y + 1.1, nx: -tz * side, nz: tx * side, x: (ax + bx) / 2, z: (az + bz) / 2,
        r: len / 2 + .5, source: id });
}

function buildMonorail(ctx) {
    const g = ctx.ground, b = new GeoBatch(), L = polylineLength(MONO);
    // beam top: the station level (STATION_RAIL) up to the platforms' east end, then an even grade to the 5th Ave N corner,
    // where the old rule (MONO_Y above the ground) takes over. The USGS DEM gives the concourse at 42.6 m and 5th Ave at
    // 34.2 m: a near-level beam, not one that follows the ground 7.6 m up through the station.
    const S_A = monoS(2, -87.6), S_B = monoS(124, -30), Y_B = Math.max(g.heightAt(124, -30), -6) + MONO_Y;
    const yAt = (x, z) => { const s = monoS(x, z); if (s <= S_A) return STATION_RAIL; if (s >= S_B) return Math.max(g.heightAt(x, z), -6) + MONO_Y; return STATION_RAIL + (Y_B - STATION_RAIL) * (s - S_A) / (S_B - S_A); };
    const splice = (trk, off) => [...trk, ...offsetPolyline(MONO, off).filter(([x]) => x > 56)];
    const lines = [splice(TRK_N, -2.0), splice(TRK_S, 2.0)];
    for (const line of lines) {
        const Ll = polylineLength(line);
        for (let s = 0; s < Ll; s += 3) {
            // Adjacent spans share an edge; the old extra 5 cm made every
            // guideway top overlap the next one and visibly depth-fight.
            const a = alongPolyline(line, s), c = alongPolyline(line, Math.min(Ll, s + 3));
            const ya = yAt(a.x, a.z), yc = yAt(c.x, c.z);
            const nx = -a.tz, nz = a.tx, ncx = -c.tz, ncz = c.tx;
            b.quad([a.x + nx * 0.45, ya, a.z + nz * 0.45], [c.x + ncx * 0.45, yc, c.z + ncz * 0.45], [c.x - ncx * 0.45, yc, c.z - ncz * 0.45], [a.x - nx * 0.45, ya, a.z - nz * 0.45], '#b4b0a6', 'concrete');
            b.quad([a.x + nx * 0.45, ya - 1.4, a.z + nz * 0.45], [c.x + ncx * 0.45, yc - 1.4, c.z + ncz * 0.45], [c.x + ncx * 0.45, yc, c.z + ncz * 0.45], [a.x + nx * 0.45, ya, a.z + nz * 0.45], '#a8a49a', 'concrete');
            b.quad([c.x - ncx * 0.45, yc - 1.4, c.z - ncz * 0.45], [a.x - nx * 0.45, ya - 1.4, a.z - nz * 0.45], [a.x - nx * 0.45, ya, a.z - nz * 0.45], [c.x - ncx * 0.45, yc, c.z - ncz * 0.45], '#a8a49a', 'concrete');
        }
    }
    for (const line of lines) { // west of MoPOP the two beams run apart (round the island platform): one column under each
        const Ll = polylineLength(line);
        for (let s = 4; s < Ll; s += 10.5) { const p = alongPolyline(line, s); if (p.x > 44) break;
            const gy = g.heightAt(p.x, p.z), top = yAt(p.x, p.z) - 1.4; if (top - gy < 0.3) continue;
            b.box(p.x, gy, p.z, 0.9, top - gy, 1.1, '#b9b5ab', 'concrete', Math.atan2(p.tx, p.tz)); ctx.circle(p.x, p.z, 0.6, top); }
    }
    for (let s = 6; s < L; s += 21) { // T-columns between the beams (not inside MoPOP, not west of it: see above)
        const p = alongPolyline(MONO, s); if (p.x <= 44 || (p.x > 44 && p.x < 116 && p.z > -165 && p.z < -56)) continue;
        const gy = g.heightAt(p.x, p.z), top = yAt(p.x, p.z) - 1.4;
        b.box(p.x, gy, p.z, 1.3, top - gy, 1.3, '#b9b5ab', 'concrete', Math.atan2(p.tx, p.tz));
        b.box(p.x, top - 0.8, p.z, 5.6, 0.8, 1.4, '#b9b5ab', 'concrete', Math.atan2(-p.tz, p.tx));
        ctx.circle(p.x, p.z, 0.75, top);
    }
    ctx.add(b.build('monorail-guideway'));
    // train: 4 articulated cars (red livery on this line), straddling the north beam
    const train = new THREE.Group(); train.name = 'monorail-train';
    const carG = capsuleGeometry(1.45, 8.6, 6, 14); carG.rotateZ(Math.PI / 2); carG.scale(1, 1.05, 0.98); compactTriangles(carG);
    const red = new THREE.MeshStandardMaterial({ color: '#c8102e', metalness: 0.3, roughness: 0.35 }), win = new THREE.MeshStandardMaterial({ color: '#1a2630', metalness: 0.6, roughness: 0.1 }), white = new THREE.MeshStandardMaterial({ color: '#eef0f0', roughness: 0.5 });
    const cars = [];
    for (let i = 0; i < 4; i++) {
        const c = new THREE.Group(), body = new THREE.Mesh(carG, red), band = new THREE.Mesh(new THREE.BoxGeometry(11.2, 0.9, 2.95), win), skirt = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.9, 2.6), white);
        c.name = i === 0 ? 'monorail-leading-car' : `monorail-car-${i + 1}`;
        band.position.y = 0.35; skirt.position.y = -1.25; body.castShadow = true; c.add(body, band, skirt); train.add(c); cars.push(c);
    }
    ctx.add(train);
    const line = lines[0], LL = polylineLength(line);
    // s = the train's west end; the cars keep their order when it reverses (it used to jump a train length at each end) and it
    // stops alongside the platforms (west end 3 m from the track end) instead of 26 m out, beside the empty concourse
    const SPAN = 3 * 11.6, S0 = 3, S1 = LL - 30 - SPAN;
    let s = 40, dir = 1, wait = 0;
    ctx.onUpdate((dt, session) => {
        if (wait > 0) wait -= dt; else { s += dir * 12 * dt; if (s > S1) { s = S1; dir = -1; wait = 6; } if (s < S0) { s = S0; dir = 1; wait = 12; } }
        cars.forEach((c, i) => { const p = alongPolyline(line, s + i * 11.6), q = alongPolyline(line, s + i * 11.6 + 0.5); c.position.set(p.x, yAt(p.x, p.z) + 1.55, p.z); c.rotation.y = Math.atan2(-(q.z - p.z), q.x - p.x); });
        session.spot.ctx.extras.trainPos = (dir > 0 ? cars[3] : cars[0]).position;
    });
    // station (west end). Round 3 (r2-sea-spots-b-2): official panorama 1_C7cgJZv-E44e8HIqd5tg (47.62111,-122.34999, the
    // concourse) looking 330° shows a curved translucent canopy (frosted panels on arched ribs) over the platforms on dark
    // steel columns, a black fascia over the entrance (drawn plain: see below). Extent: the three mapped platforms
    // (w333355314/5/7, x −47…+2) and the concourse (w637649471, x −59…−46) it also covers. Rise, rib spacing and column rows are estimates.
    // Round 3 review: the station outline w161609433 (building=train_station, layer 3) was drawn as a 3-storey windowed block
    // under the canopy. It is the elevated station: the platforms are decks at STATION_DECK on columns (OSM outlines, slab
    // depth and column spacing estimated), white railings on the outer and east edges (the panorama), walkable (floor) with
    // edge walls; the concourse is the ground raised to the deck (it is at grade with the plaza south of it).
    ctx.skipBuildings.add('w161609433');
    { const dk = new GeoBatch(), way = (id) => ctx.data.ways.find((w) => w.id === id)?.pts, DY = STATION_DECK, SLAB = 0.45;
      const rails = [['w333355315', [[1.5, -79.2], [1.7, -77.7], [1.9, -75.5], [0.1, -75.4], [-7.1, -74.7], [-45.8, -70.9]]],
                     ['w333355314', [[0.6, -83.1], [0.5, -84.6], [0.3, -86.2]]],
                     ['w333355317', [[-47.4, -91.9], [0.6, -93.3], [0.7, -91.4], [0.7, -89.6]]]];
      for (const [id, edge] of rails) {
          const poly = way(id); if (!poly) continue; const ring = poly.slice(0, poly.length - 1);
          dk.prism(ring, DY - SLAB, DY, '#b3afa5', 'concrete', { bottom: true }); g.addPoly(ring, DY, DY - SLAB, { name: 'monorail-platform-' + id });
          for (let i = 0; i < ring.length; i++) { const [ax, az] = ring[i], [bx, bz] = ring[(i + 1) % ring.length], Le = Math.hypot(bx - ax, bz - az);
              // Only the track-facing long edges. Keep all west concourse accesses open.
              if (Le > 40 && !edge.some(([x,z]) => x === ax && z === az && edge.some(([u,v]) => u === bx && v === bz))) {
                  platformGates(ctx, dk, id, [ax, az], [bx, bz], centroid(ring), DY);
              }
              for (let t = 1.5; t < Le - 1; t += 7.5) {
                  const x = ax + (bx - ax) * t / Le, z = az + (bz - az) * t / Le, gy = g.heightAt(x, z);
                  if (DY - SLAB - gy < 0.4) continue;
                  // Keep posts below the deck even when later ground conformance raises the plaza.
                  dk.cyl(x, gy, z, 0.22, DY - SLAB - gy, '#9d998f', 'concrete', 8);
                  ctx.circle(x, z, 0.22, DY - SLAB - gy, { y: gy, y0: gy, y1: DY - SLAB, source: id });
              } }
          railing(dk, edge, () => DY, { color: '#e9e9e4', post: 1.8 });
          for (let i = 1; i < edge.length; i++) { const [ax, az] = edge[i - 1], [bx, bz] = edge[i]; ctx.collider({ wall: true, ax, az, bx, bz, y0a: DY - 0.3, y1a: DY + 1.2, y0b: DY - 0.3, y1b: DY + 1.2, x: (ax + bx) / 2, z: (az + bz) / 2, r: Math.hypot(bx - ax, bz - az) / 2 + 0.5 }); }
      }
      ctx.add(dk.build('monorail-platforms')); }
    { const st = new GeoBatch(), z0 = -94, z1 = -69.5, x0 = -60, x1 = 3, yb = STATION_DECK + 3.0, rise = 2.4, N = 10, ribs = [];
      const arcY = (t) => yb + rise * Math.sin(Math.PI * t), arcZ = (t) => z0 + (z1 - z0) * t;
      const pos = []; for (let i = 0; i < N; i++) { const ta = i / N, tb = (i + 1) / N; pos.push(x0, arcY(ta), arcZ(ta), x1, arcY(ta), arcZ(ta), x1, arcY(tb), arcZ(tb), x0, arcY(ta), arcZ(ta), x1, arcY(tb), arcZ(tb), x0, arcY(tb), arcZ(tb)); }
      const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); cg.computeVertexNormals();
      const cm = new THREE.MeshStandardMaterial({ color: '#eef1ef', roughness: 0.55, transparent: true, opacity: 0.62, side: THREE.DoubleSide, depthWrite: false }); cm.name = 'monorail-canopy';
      const canopy = new THREE.Mesh(cg, cm); canopy.name = 'monorail-station-canopy'; canopy.renderOrder = 2; ctx.add(canopy);
      for (let x = x0; x <= x1 + 0.01; x += 5.5) { for (let i = 0; i < N; i++) st.rod([x, arcY(i / N), arcZ(i / N)], [x, arcY((i + 1) / N), arcZ((i + 1) / N)], 0.09, '#2a2d30', 'steel', 6); ribs.push(x); }
      for (let x = x0 + 2; x <= x1; x += 11) for (const z of [z0 + 0.4, z1 - 0.4]) { const gy = g.heightAt(x, z); st.cyl(x, gy, z, 0.22, yb - gy, '#2a2d30', 'steel', 8); ctx.circle(x, z, 0.25, yb - gy); }
      st.box(-50, yb - 0.15, z1 + 0.3, 20, 2.0, 0.4, '#151617', 'paint'); // the black fascia over the concourse entrance (south side, west end)
      ctx.add(st.build('monorail-station'));
      // (no lettering on the fascia: its text was read off the panorama, which is comparison-only; OSM names the station
      // only "Seattle Center" and no other source for the sign's wording was found)
      ctx.extras.monorailStation = { canopy: [x0, z0, x1, z1], ribs: ribs.length, source: 'panorama 1_C7cgJZv-E44e8HIqd5tg @330' }; }
    return { cars };
}

// The three steel-framed glass canopies keep their 4.3 m mapped heights and rings.
// Member sizes, frame stations and post spacing are visual estimates.
export function glassCanopy(ctx, id, posts) {
    const bd = ctx.data.buildings.find(b => b.id === id); if (!bd?.poly || bd.k !== 'roof' || !/glass/.test(bd.mat || '')) return null;
    ctx.skipBuildings.add(id);
    const r = sourceRecord(bd, 0, ctx.ground), y = r.datum + r.height, ring = bd.poly, b = new GeoBatch();
    const glass = new THREE.MeshStandardMaterial({ color: '#c5d8da', transparent: true, opacity: .32, roughness: .08, metalness: .1, side: THREE.DoubleSide, depthWrite: false });
    glass.forceSinglePass = true;
    b.flat(ring, y, '#ffffff', 'canopyGlass');
    const steel = '#57636b';
    const path = ctx.data.ways.find(w => w.id === 'w1136496123')?.pts;
    const frame = ([ax,az], [bx,bz], h, w) => {
        const length = Math.hypot(bx - ax, bz - az);
        b.box((ax + bx) / 2, y - h, (az + bz) / 2, length + .04, h, w, steel, 'metal', Math.atan2(az - bz, bx - ax));
    };
    for (let i = 0; i < ring.length; i++) {
        const [ax, az] = ring[i], [bx, bz] = ring[(i + 1) % ring.length], L = Math.hypot(bx - ax, bz - az);
        frame(ring[i], ring[(i+1) % ring.length], .23, .14);
        for (let t = 0; t < L; t += 7) {
            const x = ax + (bx - ax) * t / L, z = az + (bz - az) * t / L, g0 = ctx.ground.heightAt(x, z);
            // The public footway shares a vertex with the canopy at (-.2, 22.6).
            // It is a crossing, not a support point. Shared roof corners also
            // need just one column and a single matching collider.
            if (path && distPolyline(x, z, path).d < 1.2) continue;
            if (y - g0 <= 1.8 || posts.some(p => Math.hypot(x - p.x, z - p.z) < 1.2)) continue;
            posts.push({ x, z });
            b.cyl(x, g0, z, .09, y - g0, steel, 'metal', 8);
            ctx.circle(x, z, .15, y - g0);
        }
    }
    // Cross beams run between the two mapped arcs. The lighter glazing bars follow
    // the queue around the bend. Each pair is [inside edge, outside edge].
    const stations = {
        w241876407: [[7,9],[6,10],[4,11],[2,11],[23,12],[21,13],[19,14],[18,15]],
        w394260006: [[0,9],[1,8],[2,7],[3,6],[4,5]],
        w394260012: [[0,6],[2,5],[3,4]],
    }[id];
    let previous;
    for (const [i, j] of stations || []) {
        const a = ring[i], end = ring[j];
        if (!a || !end) continue;
        frame(a, end, .18, .12);
        const bars = [.25,.5,.75].map(t => [lerp(a[0],end[0],t), lerp(a[1],end[1],t)]);
        if (previous) bars.forEach((p, k) => frame(previous[k], p, .075, .055));
        previous = bars;
    }
    const mesh = b.build('glass-canopy-' + id, { castShadow: false, matOverrides: { canopyGlass: glass } });
    ctx.add(mesh);
    return [...ring, ring[0]];
}

// Two ways half a kilometre away inherited a Space Needle Loop coordinate
// in the local extract. Restore their shared crossing (OSM node 14361952499)
// before preparing streets, crowd paths and terrain. Never alter the extract.
function restoreSixthAvenue(ctx) {
    let changed = false;
    const ways = ctx.data.ways.map(w => {
        if (w.id !== 'w239827009' && w.id !== 'w1147253715') return w;
        const i = w.pts.findIndex(([x,z]) => x === -4.2 && z === 36.6);
        if (!(w.pts[i-1]?.[0] > 350 && w.pts[i+1]?.[0] > 350)) return w;
        const p = ctx.ll(47.6176014, -122.3437382), pts = w.pts.slice();
        pts[i] = [p.x, p.z];
        changed = true;
        return { ...w, pts };
    });
    if (!changed) return;
    ctx.data = { ...ctx.data, ways };
    ctx.painter.ways = ways;
    ctx.onRoad = carriagewayTest(ctx.data);
    if (ctx.ground.pendingConform) ctx.ground.pendingConform.lines = streetBands(ctx.data).lines;
}

// ============================================================================
export default {
    env: { fogFar: 4200 },
    async build(ctx) {
        restoreSixthAvenue(ctx);
        // Cleared lot at 112 and 118 Fifth Ave N, including the rear store. Keep 124/130.
        // See research/seattle-fifth-john.md. Retain the source IDs for the backdrop mask.
        ctx.retiredSourceIds = new Set(['w231714830', 'w1125131333', 'w1125131334']);
        // Keep Fisher Pavilion and the Denny Way canopy in the 2 m terrain.
        // The 40 m surround cannot resolve a 2.5 m walk at its existing
        // texel size. Share the seam with the surround and reuse the atlas.
        const inner = ctx.innerBox();
        inner.x0 = Math.min(inner.x0, -264);
        inner.z1 = Math.max(inner.z1, 232);
        ctx.terrainOpts = { inner, bg: '#8f8b82', bgMask: 'slab', innerPx: 2048, outerPad: 0, skirt: 0 };
        await prepareSourceContext(ctx,{replaceNativeSourceIds:['r20085315']});
        const g = ctx.ground, d = ctx.data;
        // plaza level around the Needle base (flat), gentle elsewhere
        const plaza = []; for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2; plaza.push([NEEDLE.x + Math.cos(a) * 34, NEEDLE.z + Math.sin(a) * 34]); }
        g.flatten(plaza, NEEDLE.y, 10);
        { const cc = d.ways.find((w) => w.id === 'w637649471'); if (cc) g.flatten(cc.pts.slice(0, -1), STATION_DECK, 6); } // the monorail concourse, at the deck level (see STATION_DECK)
        ctx.treeLod = { cap: Infinity, near: 90, max: 700, force: true };
        { const c = []; for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; c.push([NEEDLE.x + Math.cos(a) * 26, NEEDLE.z + Math.sin(a) * 26]); } ctx.exclude.push(c); } // the Needle's OSM parts → hero model
        { const fw = d.areas.find((a) => a.id === 'w241876412'); if (fw) { const c = centroid(fw.poly); ctx.exclude.push(Array.from({ length: 16 }, (_, i) => [c[0] + Math.cos(i / 16 * Math.PI * 2) * 6.2, c[1] + Math.sin(i / 16 * Math.PI * 2) * 6.2])); } } // no generated tree in the fountain
        const bloomAt = sonicBloomLayout(d); // Sonic Bloom (OSM node 8442509712): no generated tree among the five stems
        if (bloomAt) ctx.exclude.push(Array.from({ length: 16 }, (_, i) => [bloomAt.x + Math.cos(i / 16 * Math.PI * 2) * 10, bloomAt.z + Math.sin(i / 16 * Math.PI * 2) * 10]));
        const needle = buildNeedle(ctx);
        const posts = ctx.extras.queuePosts = [];
        const canopies = ['w241876407', 'w394260006', 'w394260012'].map(id => glassCanopy(ctx, id, posts)).filter(Boolean);
        const promenade = promenadeCanopy(ctx, posts);
        if (promenade) canopies.push(promenade);
        ctx.exclude.push(...canopies);
        const gallery = prepareGallery(ctx);
        const chi = buildChihuly(ctx, gallery);
        if (gallery) buildGallery(ctx, gallery);
        // Cut at the actual glazing. Otherwise sloping terrain triangles
        // from the path poke through the slab along the west wall in snow.
        (ctx.terrainOpts.cutouts ??= []).push(chi.glasshouse.rect);
        g.addFloor(chi.glasshouse.rect, chi.glasshouse.y0);
        buildMonorail(ctx);
        mopopMetalMaterial(); // literal source solids remain ordinary museum context
        // MoPOP: the outline (way 161587742, 14.2 m, no colour) was drawn as a volume of its own and wrapped the seven coloured lobes
        // (ways 1534908988–94, 18–22 m) in a plain wall up to 14 m; the Sky Church room (way 1092469435) has the same footprint as
        // the maroon lobe. Street View (5th Ave N, 47.62138,-122.34768 looking 240°) shows the coloured metal down to the ground.
        ctx.skipBuildings.add('w161587742'); ctx.skipBuildings.add('w1092469435');
        for (const id of MOPOP_LOBES) ctx.skipBuildings.add(id); // (r3-sea-spots-b-4) the lobes as curved metal masses: seattle-center-mopop.js
        ctx.skipBuildings.add('w394955907'); // the International Fountain's dome (roof:shape=dome): drawn by seattle-center-fountain.js
        ctx.skipBuildings.add(ARENA); // Climate Pledge Arena: its parts + the glass wall and fascia by seattle-center-heroes.js (round 3)
        const arenaP = arenaParts(d); // drawn by seattle-center-heroes.js with the arena (round 3)
        const buildPacSciCanopies = preparePacSciCanopies(ctx);
        const fisher = prepareFisherPavilion(ctx);
        const hotel = hyattSource(d);
        const gifts = prepareGiftShops(d);
        buildPacSciBackdrop(ctx, { paint: {}, wallOpenings: [...chi.wallOpenings,...gifts.openings], filter: (b) => !arenaP.has(b.id), style: (b) => MOPOP_PARTS.has(b.id) ? MOPOP_METAL : hotel?.id === b.id ? 'industrial' : undefined,
            streetTreeOpts: { spacing: 12, prob: 0.7 }, areaTreeOpts: { conifer: 0.4 } });
        buildHyatt(ctx, hotel);
        buildAperture(ctx);
        gifts.build(ctx);
        buildPacSciCanopies();
        fisher?.paintLanding();
        chi.buildWalkway();
        ctx.extras.mopopSkin = mopopSkin(ctx);
        seattleCenterPlanting(ctx, { needle: { x: NEEDLE.x, z: NEEDLE.z, pavR: NL.pavR } }); // live OSM trees, the Armory's woods, the pavilion's beds
        // Keep generated crowns out of the glazing and the covered walkway clear. Retain mapped trees.
        ctx.trees = ctx.trees.filter(t => {
            if (t.z < 19 || t.z > 47 || t.x < -106 || t.x > 21) return true;
            if (!canopies.some(poly => inPoly(t.x, t.z, poly) || distPolyline(t.x, t.z, poly).d < 2.8)) return true;
            return d.trees.some(([x, z]) => Math.hypot(x - t.x, z - t.z) < .2);
        });
        const P = ctx.painter;
        P.circle(NEEDLE.x, NEEDLE.z, 30, '#b4afa6', 'slab'); P.circle(NEEDLE.x, NEEDLE.z, NL.pavR + 0.4, '#8d8a84', 'slab');
        chi.paint(P); // the Glasshouse floor and the paving to its doors, over the mapped garden areas
        if (gallery) paintPromenade(ctx);
        buildFountain(ctx);
        // the International Fountain (OSM w35352476), west of the spot extract: the native ground grows to take it
        const intl = internationalFountain(ctx);
        fountainDare(ctx, intl, { toward: [NEEDLE.x, NEEDLE.z] });
        sonicBloom(ctx, bloomAt);
        const heroes = seattleCenterHeroes(ctx);
        // the city around the grounds (seen from the deck: 360°) — real towers, blocks, ground, Elliott Bay + ferries, mountains
        // frame budget (frame-budget.js): the city as one multi-draw per material, culled per 120 m cell by the frustum and by
        // the skyline of the mapped solid blocks around the walker (nothing is hidden from the deck or the drone)
        { const { cityBatch } = addSourceContext(ctx);
          (ctx.extras.finishers ||= []).push(() => { if (!cityBatch) return;
            const cull = horizonCuller({ occluders: solidShells(ctx), items: cityBatch.items });
            const trunks = []; ctx.scene.traverse((o) => { if (o.isInstancedMesh && /^treeTrunks .* far$/.test(o.name)) trunks.push(o); }); const far = distanceHide(trunks, 500);
            ctx.extras.horizonCull = cull.stats; ctx.extras.trunkLod = far.stats; onRenderCamera(ctx.scene, (cam) => { cull.update(cam); far.update(cam); }); }); }
        ctx.extras.seaBackdrop = seaBackdrop(ctx, { needle: false, towers: false, bay: false, clear: 380, eyeY: 1.6 });
        // 5th Ave / Broad St traffic
        addTraffic(ctx, { lanes: [{ pts: [[129, 160], [129, -20], [129, -174], [130, -219], [124, -305]], n: 3, speed: 10 }, { pts: [[124, -305], [130, -219], [129, -174], [129, -20], [129, 160]].map(([x, z]) => [x - 5, z]), n: 3, speed: 10 }, { pts: [[7, 120], [18, 108], [40, 83], [79, 34], [103, 6], [129, -20]], n: 2, speed: 10 }] });
        // ---- plaques (Needle 5, Chihuly 3) with artist / architect credits
        const S = d.spots, needleY = NEEDLE.y;
        S['space-needle'].plaques.forEach((pl, i) => {
            const a = Math.PI / 2 + (i - 2) * .32, dx = 26 * Math.cos(a), dz = 26 * Math.sin(a);
            // The printed +Z face and the reading prompt both face the pavilion.
            ctx.plaque(pl, NEEDLE.x + dx, NEEDLE.z + dz, Math.atan2(-dx, -dz), {
                credit: i === 0 ? 'Space Needle (1962): John Graham Jr., Edward E. Carlson, Victor Steinbrueck.' : null
            });
        });
        S['chihuly'].plaques.forEach((pl, i) => {
            const { x, z, yaw } = chi.plaques[i];
            ctx.plaque(pl, x, z, yaw, { credit: 'Glass © Dale Chihuly — modelled in 3-D from public descriptions.', style: 'city' });
        });
        void needleY;
        // ---- challenges
        ctx.challenge('space-needle', { r: 16, tol: 45, pitch: 60, cond: (s) => s.camera.getWorldDirection(new THREE.Vector3()).y > 0.42, condHint: 'Look straight up the legs.' });
        // Visitor exercises use actual looking and shutters. Their guide rings
        // are temporary game aids, not invented museum hardware.
        ctx.extras.chihulyFraming = photoHunt(ctx, { x: chi.cx + 3, z: chi.cz, title: 'Frame the Chihuly suspended sculpture',
            unavailable: 'Dale Chihuly’s suspended forms are modelled from public descriptions.',
            targets: [.2, .5, .8].map((t, i) => ({ label: ['North hanging forms', 'Central hanging forms', 'South hanging forms'][i], ...chi.glasshouse.axis(lerp(0.1, 0.9, t), chi.H - 4.6), radius: .65, surfaceTolerance: 1.2, holdSeconds: .35 })),
            onDone: s => seaActivity(s, 'lm-chihuly-glasshouse', 'space-needle', '🌺 Glasshouse details framed', 'You framed three parts of Dale Chihuly’s suspended sculpture using your own camera view.') });
        // ---- spawn
        // Arrive on the mapped public approach, 8.3 m from the entrance;
        // the fountain/photo arrival remains freely reachable to the south.
        ctx.spawns['space-needle'] = { x: 0.2, z: 27.2, heading: 0 };
        // ---- crowd
        ctx.crowdCfg = {
            personas: { tourist_us: 5, local: 2, tech: 1.5, tourist_cn: 2, tourist_kr: 1.5, tourist_jp: 1.5, tourist_de: 1, tourist_es: 1, tourist_ca: 1.5, tourist_in: 1.5, kid: 2, photographer: 1 },
            walkers: 40,
            paths: [...d.ways.filter((w) => (w.k === 'pedestrian' || w.k === 'footway') && w.pts.length > 1 && !w.layer && w.indoor !== 'yes').map((w) => w.pts), ...chi.crowdPaths],
            groups: [
                { line: [[NEEDLE.x + 1.6, NEEDLE.z + 20.6], [NEEDLE.x + 6.5, NEEDLE.z + 21.6], [NEEDLE.x + 10.5, NEEDLE.z + 24.6]], n: 10, act: 'queue', personas: ['tourist_us', 'tourist_cn', 'tourist_in', 'tourist_kr', 'kid', 'tourist_es'] },
                ...(bloomAt ? [{ x: bloomAt.x + 9, z: bloomAt.z - 8, r: 2.5, n: 4, act: 'photo', look: [bloomAt.x, bloomAt.z], personas: ['tourist_us', 'kid', 'tourist_jp', 'local'] }] : []),
                { x: NEEDLE.x - 2, z: NEEDLE.z + 34, r: 3, n: 7, act: 'photo', look: [NEEDLE.x, NEEDLE.z], personas: ['tourist_us', 'tourist_cn', 'tourist_jp', 'photographer'] },
                { x: NEEDLE.x + 8, z: NEEDLE.z + 44, r: 4, n: 5, act: 'watch', look: [NEEDLE.x, NEEDLE.z], personas: ['tourist_de', 'tourist_ca', 'local'] },
                { x: NEEDLE.x - 12, z: NEEDLE.z + 40, r: 0.5, n: 1, act: 'perform', look: [NEEDLE.x, NEEDLE.z + 34], personas: ['busker'], prop: 'guitar' },
                { ...chi.glasshouse.axis(0.3), r: 5, n: 8, act: 'photo', look: [chi.cx, chi.cz], y: chi.y0, personas: ['tourist_us', 'tourist_kr', 'tourist_jp', 'tourist_cn', 'photographer'] },
                { x: chi.watch[0], z: chi.watch[1], r: 1.1, n: 4, act: 'watch', look: [chi.sunC.x, chi.sunC.z], personas: ['tourist_us', 'tourist_de', 'kid'] },
                { x: chi.staff.x, z: chi.staff.z, r: 0.3, n: 1, act: 'watch', look: chi.staff.look, personas: ['staff'] }, // beside the garden door
                { x: 111.3, z: -73.5, r: 1.2, n: 3, act: 'watch', look: [111.3, -76], personas: ['local', 'tourist_us'] },
                { x: -20, z: -78, r: 3, n: 6, act: 'watch', look: [-40, -86], personas: ['tourist_us', 'local', 'tech', 'kid'] },
                ...needle.groups,
                // people down in the fountain's bowl and on its rim
                { x: intl.cx + 19, z: intl.cz + 7, r: 4.5, n: 6, act: 'watch', look: [intl.cx, intl.cz], personas: ['kid', 'tourist_us', 'local', 'kid'] }, // on the slope, outside the ring of jets
                { x: intl.cx - 14, z: intl.cz - 15, r: 4, n: 4, act: 'photo', look: [intl.cx, intl.cz], personas: ['tourist_jp', 'tourist_us', 'photographer'] },
                ...(heroes.groups || []),
            ],
        };
        // ---- sounds
        ctx.sound('crowd', NEEDLE.x, NEEDLE.z + 25, 70, 1.1); ctx.sound('crowd', chi.cx, chi.cz, 40, 0.6); ctx.sound('traffic', 129, -60, 90, 0.8); ctx.sound('birds', chi.sunC.x, chi.sunC.z, 60, 1); ctx.sound('hum', 60, -86, 50, 0.6);
        ctx.extras.deckY = needle.DECK_Y;
    },
};
