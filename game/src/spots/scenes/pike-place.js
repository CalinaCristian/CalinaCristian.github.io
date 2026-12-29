// ============================================================================
//  Pike Place Market (1907) — the PUBLIC MARKET CENTER neon sign + clock on its
//  X-braced frame, FARMERS MARKET and MEET THE PRODUCER signs, the arcade with
//  produce / flower / fish stalls, Pike Place Fish (flying fish: catch one!),
//  Rachel the bronze pig (Georgia Gerber, 1986; drop a coin), the Gum Wall in
//  Post Alley (stick your gum), the original Starbucks queue, Victor Steinbrueck
//  Park poles and the view over Elliott Bay to the Great Wheel. Car-free
//  (trial since Apr 2025): no traffic on the brick street.
//  Local frame: x east, z south; origin = research spawn (Pike St at 1st Ave).
// ============================================================================
import * as THREE from '../../../vendor/three.module.min.js';
import { GeoBatch, M, rng, canvas, canvasTexture, inPoly, clamp, smooth, headingFromBearing, offsetPolyline, alongPolyline, polylineLength, distPolyline, lerp, polyBox } from '../kit.js';
import { meshSDF, sdEllipsoid, sdCapsule, sdSphere, smin, smax, noise3 } from '../sdf.js';
import { signBoard, canopy, stall, totemPole, railing } from '../props.js';
import { addTraffic } from '../cars.js';
import { buildingStyle, wallGeometry, facadeMaterial, facadeStyle } from '../osm.js';
import { seaActivity, seaWheel, seaBackdrop, signAtlas } from './sea-common.js';
import { coinDrop } from '../coin-drop.js';
import {prepareSourceContext,addSourceContext} from '../source-context.js';
import { SURVEY, profile, gradeStreets, gradeWesternEastBank, marketRoadOptions } from './pike-place-streets.js';
import { marketWestMaterial, prepareWestSide, westFaceDressing, westSideSigns } from './pike-place-westface.js';
import { skyBridge, SKYBRIDGE_ID } from './pike-place-skybridge.js';
import { prepareLower, buildLower, GUM } from './pike-place-lower.js';
import { prepareHalls, buildHalls, HALLS } from './pike-place-market.js';
import { buildShopSigns } from './pike-place-shops.js';
import { buildDoyle } from './pike-doyle.js';
import { buildThompson } from './pike-thompson.js';
import { addStarbucksCoffee } from './pike-starbucks.js';
import { addRachelLuck } from './pike-rachel.js';
import { marketFloors, floorWalls } from './pike-place-floors.js';
import { buildFishToss } from './pike-place-fish.js';
import { farmTables } from './pike-farm-tables.js';
import { prepareFacades, buildFacades, FACADE_IDS } from './pike-place-facades.js';
import { shopPane, shopPaneMaterial } from '../shop-pane.js';
import { horizonCuller, solidShells, onRenderCamera, distanceHide, boxDistanceHide } from '../frame-budget.js';

// ---------------------------------------------------------------------------- street profile (OSM centrelines; levels surveyed: pike-place-streets.js)
const PIKE_PLACE = [[-50, 33], [-60, 25], [-76, 10], [-91, -3], [-95, -6], [-103, -14], [-126, -34], [-141, -48], [-148, -53], [-151, -56], [-172, -75], [-179, -81], [-263, -155], [-270, -161]];
const PIKE_ST = [[18, 3], [0, 8], [-10, 14], [-25, 18], [-50, 33]];
const POST_ALLEY_S = [[-33.5, 73.3], [-25, 87.2], [0, 127.6], [11.1, 145.6]];   // the open alley south of the market (the stretch under it: pike-place-lower.js)
const SIGN = { x: -59.4, z: 47.8 };
const RACHEL_AT = { s: 1.6, off: -5.6 };            // on the arcade floor at the entrance under the sign (free-standing; the fish counter starts 4 m further north)
const RACHEL = (() => { const p = alongPolyline(PIKE_PLACE, RACHEL_AT.s); return { x: p.x - p.tz * RACHEL_AT.off, z: p.z + p.tx * RACHEL_AT.off, yaw: Math.atan2(p.tx, p.tz) + Math.PI * 0.75 }; })();
const STARBUCKS = { x: -203.8, z: -115.6 };
const ppLen = polylineLength(PIKE_PLACE);
// the open market front under the FARMERS MARKET fascia: the first 26 m of Pike Place (the sign corner + the Leland Hotel)
const OPEN_FRONT = [0, 6.5, 13, 19.5, 26].map((s) => { const p = alongPolyline(PIKE_PLACE, s); return [p.x, p.z]; });
const HALL_IDS = new Set([...Object.keys(HALLS), 'w231357660', 'w1271653800']);
const PP = profile(SURVEY.pikePlace), profileY = PP.yAt, ppAt = (x, z) => PP.at(x, z);   // level along Pike Place (−1.2 m at Pike St, −5.3 m at Virginia St)

// ---------------------------------------------------------------------------- Rachel the Piggy Bank (Georgia Gerber, 1986) — bronze, ≈ 168 cm long, 91 cm tall
function buildRachel(ctx) {
    const sdf = (x, y, z) => { // pig-local: snout toward +z
        let d = sdEllipsoid(x, y, z, 0, 0.56, 0, 0.36, 0.33, 0.68);
        d = smin(d, sdEllipsoid(x, y, z, 0, 0.62, 0.62, 0.25, 0.25, 0.26), 0.12); // head
        d = smin(d, sdCapsule(x, y, z, 0, 0.6, 0.78, 0, 0.58, 0.95, 0.12, 0.1), 0.06); // snout
        d = smax(d, -sdSphere(x, y, z, -0.04, 0.6, 0.99, 0.025), 0.01); d = smax(d, -sdSphere(x, y, z, 0.04, 0.6, 0.99, 0.025), 0.01); // nostrils
        for (const s of [-1, 1]) {
            d = smin(d, sdEllipsoid(x, y, z, s * 0.14, 0.86, 0.55, 0.08, 0.11, 0.03), 0.04); // ears
            for (const zz of [-0.42, 0.38]) d = smin(d, sdCapsule(x, y, z, s * 0.18, 0.45, zz, s * 0.19, 0.03, zz + 0.02, 0.075, 0.06), 0.06); // legs
        }
        d = smin(d, sdCapsule(x, y, z, 0, 0.62, -0.66, 0.03, 0.72, -0.76, 0.03), 0.03); // tail
        d = smax(d, -sdCapsule(x, y, z, 0, 0.9, -0.12, 0, 0.9, 0.06, 0.012), 0.005); // coin slot
        return d;
    };
    const geo = meshSDF(sdf, { min: [-0.5, 0, -0.85], max: [0.5, 1.0, 1.1], cell: 0.022, ao: 0.08,
        color: (x, y, z, nx, ny, nz, ao, o) => { o.set('#5b4128'); if (ny > 0.55 || z > 0.85) o.lerp(new THREE.Color('#c9a25d'), 0.75); return o.multiplyScalar(0.7 + 0.3 * ao); } });
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.85, roughness: 0.35 })); m.name = 'rachel'; m.castShadow = true;
    const y = ctx.ground.heightAt(RACHEL.x, RACHEL.z);
    m.position.set(RACHEL.x, y, RACHEL.z); m.rotation.y = RACHEL.yaw; // snout out toward the Pike St / Pike Place corner
    ctx.add(m); ctx.box(RACHEL.x, RACHEL.z, 0.3, 0.75, RACHEL.yaw, { prop: true, h: 0.9, y });
    ctx.ground.addBox(RACHEL.x, RACHEL.z, 0.25, 0.6, RACHEL.yaw, y, y + 0.88);
    return m;
}

// ---------------------------------------------------------------------------- the PUBLIC MARKET CENTER sign + clock, FARMERS MARKET, MEET THE PRODUCER
// Offset channel letters and a recessed, ticked dial. See tourist-seattle-review.md.
// The two maps keep the red painted channels separate from the narrow lit tubes.
function marketNeon(surface, light, geometry, name, day = .38) {
    const material = new THREE.MeshStandardMaterial({
        map: canvasTexture(surface), emissiveMap: canvasTexture(light), emissive: 0xffffff,
        emissiveIntensity: day, side: THREE.DoubleSide, alphaTest: .33, roughness: .48,
    });
    material.userData.dayGlow = day;
    material.userData.nightGlow = 3.1;
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    return mesh;
}

function marketLetters() {
    const paths = {
        P: 'M4 100V0H20C64 0 60 54 18 54H4',
        U: 'M3 0V72C3 109 51 109 51 72V0',
        B: 'M4 100V0H21C55 0 55 46 20 46H4 M20 46C62 46 60 100 21 100H4',
        L: 'M4 0V100H51', I: 'M26 0V100',
        C: 'M51 4C-11 -26 -15 125 51 96',
        M: 'M1 100V0L27 70L53 0V100', A: 'M0 100L27 0L54 100M10 67H44',
        R: 'M4 100V0H20C64 0 60 54 18 54H4M22 54L54 100',
        K: 'M4 0V100M52 0L5 57M29 28L55 100',
        E: 'M51 0H4V100H51M4 48H45', T: 'M0 0H54M27 0V100',
        N: 'M3 100V0L51 100V0',
    };
    const face = canvas(1550, 960), glow = canvas(1550, 960);
    const paint = face.getContext('2d'), tube = glow.getContext('2d');
    for (const [word, start, top, step, height] of [
        ['PUBLIC', 327, 42, 171, 1.96], ['MARKET', 83, 363, 187, 2.26], ['CENTER', 296, 700, 177, 2.21],
    ]) {
        for (let i = 0; i < word.length; i++) {
            const path = new Path2D(paths[word[i]]);
            for (const [g, width, colour] of [
                [paint, 18, '#680f1a'], [paint, 15, '#c42431'], [paint, 3.5, '#ff7563'],
                [tube, 15, '#7e0612'], [tube, 5, '#fd3022'], [tube, 2.3, '#ffe6bd'],
            ]) {
                g.save();
                g.translate(start + i * step, top);
                g.scale(2, height);
                g.lineCap = 'square'; g.lineJoin = 'bevel';
                g.strokeStyle = colour; g.lineWidth = width; g.stroke(path);
                g.restore();
            }
        }
    }
    return marketNeon(face, glow, new THREE.PlaneGeometry(15.5, 9.6), 'neon:PUBLIC MARKET CENTER');
}

function marketClock() {
    const face = canvas(512, 512), glow = canvas(512, 512);
    const time = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', hourCycle: 'h23',
        hour: 'numeric', minute: 'numeric' }).formatToParts(new Date());
    const h = Number(time.find(p => p.type === 'hour').value), min = Number(time.find(p => p.type === 'minute').value);
    for (const c of [face, glow]) {
        const g = c.getContext('2d'), lit = c === glow;
        const disc = (radius, color) => {
            g.beginPath(); g.arc(0, 0, radius, 0, 2 * Math.PI); g.fillStyle = color; g.fill();
        };
        g.translate(256, 256);
        disc(256, lit ? '#250405' : '#faf4eb');
        disc(174, lit ? '#430706' : '#b1a7a4');
        disc(161, lit ? '#530706' : '#e6dfdb');
        g.font = 'bold 49px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        for (let i = 0; i < 60; i++) {
            const a = i * Math.PI / 30;
            g.save(); g.rotate(a); g.fillStyle = lit ? '#000' : '#343338'; g.fillRect(-10, -256, 20, 14); g.restore();
            if (i % 5 === 0) {
                g.fillStyle = lit ? '#ff7750' : '#ad1322';
                g.fillText(String(i / 5 || 12), 205 * Math.sin(a), -205 * Math.cos(a));
            }
        }
        for (const [angle, length, w] of [[(h + min / 60) * Math.PI / 6, 145, 13], [min * Math.PI / 30, 210, 10]]) {
            g.save(); g.rotate(angle); g.fillStyle = lit ? '#ff5535' : '#bf1828';
            g.beginPath(); g.moveTo(-w, 49); g.lineTo(-w, 32); g.lineTo(-5, 19);
            g.lineTo(-w, 18 - length); g.lineTo(0, -length); g.lineTo(w, 18 - length);
            g.lineTo(5, 19); g.lineTo(w, 32); g.lineTo(w, 49); g.closePath(); g.fill();
            g.lineWidth = 3; g.strokeStyle = lit ? '#ffdfb2' : '#f07362'; g.stroke(); g.restore();
        }
        disc(22, lit ? '#fc4733' : '#bb1720');
    }
    return marketNeon(face, glow, new THREE.CircleGeometry(1.9, 64), 'clock', .045);
}

function buildSigns(ctx, roofY) {
    const grp = new THREE.Group(); grp.name = 'market-signs';
    const b = new GeoBatch();
    const yaw = 2.36; // faces up Pike St toward 1st Ave (bearing ≈ 45°)
    const fx = Math.sin(yaw), fz = Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
    const base = { x: SIGN.x, z: SIGN.z, y: roofY };
    const point = (u, h, d = -.12) => [base.x + rx*u + fx*d, base.y + h, base.z + rz*u + fz*d];
    const steel = (a, end, r) => b.rod(a, end, r, '#202126', 'metal', 5);
    for (const u of [-6.55, .72, 6.15]) {
        steel(point(u, 0), point(u, 9.05), .08);
        steel(point(u, 0, -2.1), point(u, 9.05), .045);
    }
    for (const h of [.28, 1.55, 3.6, 5.9, 7.14, 8.16, 9.05]) steel(point(-7, h), point(7, h), .05);
    for (const u of [-6.55, 6.15]) steel(point(u, 9.05), point(-u * .63, 0), .035);
    for (const u of [-5, -3, -1, 1, 3, 5]) steel(point(u, 0), point(u, 9), .018);
    const letters = marketLetters(), clock = marketClock();
    letters.position.set(...point(0, 4.8, .05)); clock.position.set(...point(5.5, 4.8, .23));
    letters.rotation.y = clock.rotation.y = yaw;
    b.rod(point(5.5, 4.8, -.08), point(5.5, 4.8, .22), 1.92, '#29292c', 'metal', 56);
    grp.add(letters, clock);
    // Arcade entrance. The painted surround remains dark beneath the paired neon borders.
    const fm = signBoard('FARMERS MARKET', 12.5, 1.35, {
        bg: '#a2a39a', fg: '#b41613', font: s => `500 ${s}px "Century Gothic", sans-serif`,
        frame: '#263930', glow: .12, night: .68,
        draw: (x, w, h) => {
            for (const [inset, line, colour] of [[.04,.09,'#263930'], [.075,.016,'#ff6b50'], [.1,.016,'#8ed759']]) {
                x.strokeStyle = colour; x.lineWidth = h * line;
                x.strokeRect(h * inset, h * inset, w - 2*h*inset, h - 2*h*inset);
            }
        },
    });
    const fmP = alongPolyline(PIKE_PLACE, 13.5), fmY = profileY(13.5) + 4.5;
    fm.position.set(fmP.x - fmP.tz * -4.72 + 0, fmY, fmP.z + fmP.tx * -4.72); fm.rotation.y = Math.atan2(-fmP.tz * 1, fmP.tx * 1) + Math.PI; grp.add(fm);
    fm.rotation.y = Math.atan2(-fmP.tz, fmP.tx); // face east (out of the arcade toward Pike Place)
    // MEET THE PRODUCER — pale letters on a dark board along the roof edge of the Leland Hotel, facing Pike Place (Street View)
    { const nx = 0.66, nz = -0.751, yaw2 = Math.atan2(nx, nz), x = -73.1, z = 28.5, y = ctx.extras.lelandRoof ?? profileY(20) + 13.4;
        const mp = signBoard('MEET THE PRODUCER', 10.2, 1.45, { bg: '#2c3a33', fg: '#eef0e4', bulbs: true, glow: 0.12, night: 1.6, font: (s) => `700 ${s}px Georgia, serif` });
        mp.position.set(x, y + 1.25, z); mp.rotation.y = yaw2; grp.add(mp);
        for (const u of [-4.4, 0, 4.4]) b.box(x + Math.cos(yaw2) * u - nx * 0.12, y, z - Math.sin(yaw2) * u - nz * 0.12, 0.12, 0.6, 0.12, '#222', 'metal'); }
    // PIKE PLACE FISH board over the fish counter (under the arcade at the corner)
    const pf = signBoard('PIKE PLACE FISH', 5.6, 0.85, { bg: '#efe6cc', fg: '#2b2b2b', font: (s) => `700 ${s}px Georgia, "Times New Roman", serif`, glow: 0.05, night: 0.5 });
    // Hang from the same offset canopy and grade as the two ice counters.
    // The old road-centre offset put the board out over the street.
    const fp = alongPolyline(offsetPolyline(OPEN_FRONT, -4.6), 8), floor = ppAt(fp.x, fp.z).y;
    pf.position.set(fp.x + fp.tz * 1.15, floor + 2.7, fp.z - fp.tx * 1.15);
    pf.rotation.y = Math.atan2(-fp.tz, fp.tx);
    for (const s of [-2.2, 2.2]) {
        const x = pf.position.x + s*fp.tx, z = pf.position.z + s*fp.tz;
        b.rod([x, floor+3.1, z], [x, ppAt(x,z).y+3.65, z], .022, '#273c32', 'metal', 5);
    }
    grp.add(pf);
    // LA SALLE HOTEL vertical blade on the building south of the sign
    const ls = signBoard('LA SALLE HOTEL', 4.2, 0.7, { bg: '#1d2a2a', fg: '#f3efe2', font: (s) => `700 ${s}px Georgia, serif`, glow: 0.1, night: 1.4 });
    ls.position.set(SIGN.x - 9.5, roofY - 1.2, SIGN.z + 9.0); ls.rotation.set(0, yaw + Math.PI / 2, Math.PI / 2); grp.add(ls);
    grp.add(b.build('sign-frames'));
    ctx.add(grp);
    return grp;
}

// ---------------------------------------------------------------------------- market arcade (west side of Pike Place) — hero façade over the OSM footprints
function buildArcade(ctx, tables, names = []) {
    const g = ctx.ground, b = new GeoBatch(), r = rng(31);
    const front = offsetPolyline(OPEN_FRONT, -4.6); // canopy edge line (west side): the open front at the sign corner (north of it the halls are closed: pike-place-market.js)
    const yS = (x, z) => ppAt(x, z).y;
    const lamps = [];
    canopy(b, front, 4.4, yS, { h: 3.5, every: 6, roof: '#3d5a47', col: '#2f4a3b', side: -1, lamps });
    // stalls under the canopy: fish at the corner, then produce / flowers / crafts
    const L = polylineLength(front); let k = 0;
    const boardItems = [];
    for (let s = 6.2; s < L - 3; s += 3.6) {
        const p = alongPolyline(front, s), nx = p.tz, nz = -p.tx; // pointing west into the arcade (−side)
        const x = p.x - p.tz * -1.8, z = p.z + p.tx * -1.8, yaw = Math.atan2(-nx, -nz);
        const kind = s < 13 ? 'fish' : (k % 4 === 2 ? 'flowers' : 'produce');
        if (kind === 'fish') stall(b, x, yS(p.x, p.z), z, yaw, { w: 3.3, kind, bare: true });
        else tables.add(b, { x, y: yS(p.x, p.z), z, yaw, w: 3.3, kind, seed: k + 3, arcade: true });
        if (kind === 'fish') (ctx.extras.fishStalls ||= []).push({ x, y: yS(p.x, p.z), z, yaw, w: 3.3 }); // Pike Place Fish lays its own salmon on this ice (pike-place-fish.js)
        // the vendor's board hangs from the canopy beam over the stall, facing the street (real OSM vendor names, note 51)
        if (kind !== 'fish') { const nm = names[k] || (kind === 'flowers' ? 'Fresh Flowers' : ['Fresh Produce', 'Local Fruit', 'Washington Apples', 'Farm Vegetables'][k % 4]);
            const pal = [['#1f3d2b', '#f2e9d0'], ['#f2e8cf', '#3a2a1a'], ['#5a1e1e', '#f6efe0'], ['#0b4f6c', '#f5f5f5'], ['#2b2b2b', '#f5e6b0']][k % 5];
            boardItems.push({ text: nm, w: 3.0, h: 0.42, x: x - nx * 0.45, y: yS(p.x, p.z) + 2.75, z: z - nz * 0.45, yaw: Math.atan2(-nx, -nz), bg: pal[0], fg: pal[1], depth: 0.04 });
            b.rod([x - nx * 0.45 - p.tx * 1.2, yS(p.x, p.z) + 2.97, z - nz * 0.45 - p.tz * 1.2], [x - nx * 0.45 - p.tx * 1.2, yS(p.x, p.z) + 3.5, z - nz * 0.45 - p.tz * 1.2], 0.01, '#222', 'metal', 3);
            b.rod([x - nx * 0.45 + p.tx * 1.2, yS(p.x, p.z) + 2.97, z - nz * 0.45 + p.tz * 1.2], [x - nx * 0.45 + p.tx * 1.2, yS(p.x, p.z) + 3.5, z - nz * 0.45 + p.tz * 1.2], 0.01, '#222', 'metal', 3); }
        ctx.box(x, z, 1.7, 0.6, yaw, { prop: true, h: 0.85 });
        k++;
    }
    // hanging lamps under the canopy (warm at night)
    for (const l of lamps) { b.rod([l.x, l.y + 0.6, l.z], [l.x, l.y + 0.15, l.z], 0.012, '#222', 'metal', 4); b.sphere(l.x, l.y, l.z, 0.16, 0.12, 0.16, '#fff2c8', 'glow'); }
    // the arcade building behind: storeys with cream stucco + green trim (Leland Hotel / Main Arcade), market interior dark behind
    ctx.add(b.build('arcade', { matOverrides: { farm: tables.material } }), signAtlas(boardItems, { name: 'stall-boards' }));
    // a few warm light pools under the canopy (not one per lamp: note 50, blown-out floor)
    ctx.lampPoints.push(...lamps.filter((_, i) => i % 5 === 2).map((l) => ({ x: l.x, z: l.z, y: l.y - 3.1, h: 3.0, noPost: true })));
}

// ---------------------------------------------------------------------------- the original Starbucks (1912 Pike Place, Soames-Dunn Building)
function buildStarbucks(ctx) {
    const grp = new THREE.Group(); grp.name = 'original-starbucks';
    const d = distPolyline(STARBUCKS.x, STARBUCKS.z, PIKE_PLACE), ux = STARBUCKS.x - d.cx, uz = STARBUCKS.z - d.cz, ul = Math.hypot(ux, uz) || 1;
    const fx = -ux / ul, fz = -uz / ul, yaw = Math.atan2(fx, fz);
    // on its building line: where the line from the street to the mapped shop meets the footprint that holds it
    let face = 6.0; { const host = ctx.data.buildings.find((bd) => bd.k !== 'roof' && !bd.part && inPoly(STARBUCKS.x, STARBUCKS.z, bd.poly)), dx = ux / ul, dz = uz / ul;
        if (host) { let best = 1e9; for (let i = 0; i < host.poly.length; i++) { const [ax, az] = host.poly[i], [bx, bz] = host.poly[(i + 1) % host.poly.length], ex = bx - ax, ez = bz - az, den = dx * ez - dz * ex; if (Math.abs(den) < 1e-9) continue;
            const t = ((ax - d.cx) * ez - (az - d.cz) * ex) / den, q = ((ax - d.cx) * dz - (az - d.cz) * dx) / den; if (t > 0 && q >= 0 && q <= 1 && t < best) best = t; } if (best < 30) face = best; } }
    const x = d.cx + ux / ul * face, z = d.cz + uz / ul * face, y = ctx.ground.heightAt(x - ux / ul * 1.2, z - uz / ul * 1.2);
    // storefront: dark brown wood frame, big windows, transom; 2-storey building above it is the OSM extrusion
    const b = new GeoBatch(), rx = Math.cos(yaw), rz = -Math.sin(yaw);
    b.box(x, y, z, 6.2, 3.25, 0.3, '#4a2c1e', 'wood', yaw);
    for (const u of [-1.9, 1.9]) {
        shopPane(ctx, b, x + rx * u + fx * .185, y + .6, z + rz * u + fz * .185, yaw, 1.9, 2.3, 0);
        b.box(x + rx * u + fx * .20, y + 2.4, z + rz * u + fz * .20, 1.9, .065, .06, '#4a2c1e', 'wood', yaw);
    }
    b.box(x + fx * 0.16, y, z + fz * 0.16, 1.3, 2.4, 0.06, '#2b1a12', 'wood', yaw);
    b.box(x + fx * .198, y + .78, z + fz * .198, .94, 1.38, .012, '#1f3237', 'glass', yaw);
    b.box(x + rx * .54 + fx * .228, y + .92, z + rz * .54 + fz * .228, .035, .31, .052, '#bb9659', 'metal', yaw);
    grp.add(b.build('starbucks-front', { matOverrides: { 'pp-shop': shopPaneMaterial() } }));
    // Street View: a pale band along the canopy's edge over the front with the name in plain dark capitals
    const word = signBoard('S T A R B U C K S', 5.6, 0.6, { bg: '#f1ede2', fg: '#2a2a2a', depth: 0.06, font: (s) => `800 ${s}px "Helvetica Neue", Arial, sans-serif`, glow: 0.05, night: 0.9 });
    word.position.set(x + fx * 2.45, y + 3.42, z + fz * 2.45); word.rotation.y = yaw; grp.add(word);
    ctx.add(grp);
    // queue along the sidewalk (front = door), going south-east down Pike Place
    const t = alongPolyline(PIKE_PLACE, 0); void t;
    const along = [-(PIKE_PLACE[12][0] - PIKE_PLACE[11][0]), -(PIKE_PLACE[12][1] - PIKE_PLACE[11][1])]; const al = Math.hypot(...along);
    const qx = along[0] / al, qz = along[1] / al;
    const line = [[x + fx * 0.9, z + fz * 0.9], [x + fx * 0.9 + qx * 9, z + fz * 0.9 + qz * 9]];
    return { x, z, yaw, line, fx, fz };
}

// ---------------------------------------------------------------------------- Victor Steinbrueck Park
// The bay carve in build() (everything west of x = −315 pushed down to the shore) cut through the park and the block north
// of it: the top of the bluff ends at the park's west wall, a line through (−277, −83) and (−343, −146) — the OSM park
// edge, where the 1 m DEM drops from −6 to −14 … −18. East of that line the ground keeps its own level.
const STEINBRUECK_Y = -5.7;
function benchFoot(x, z) { return 1 - smooth(-4, 0, (x + 277) * 0.692 - (z + 83) * 0.721); }
// The two poles (James Bender, 1984) at their OSM nodes: "Farmer's Pole" n3211770167 (50 ft) and the untitled Haida-style
// pole n3211770169 (no height mapped: the same height is an estimate) — stylised, no reproduced carving
function buildSteinbrueck(ctx) {
    const b = new GeoBatch(), g = ctx.ground;
    for (const [x, z, h, sd] of [[-297.6, -110.4, 15.2, 3], [-320.3, -130.7, 15.2, 8]]) { totemPole(b, x, g.heightAt(x, z), z, h, 0.5, { seed: sd }); ctx.circle(x, z, 0.5, h); }
    // the park is a lid on the bluff: where its edge drops to the slope below (its west wall over Western Ave, the south-east
    // corner), a railing runs along it and the walker cannot step off (the flood test from the spawn fell 10–30 m there)
    const park = ctx.data.areas.find((a) => a.id === 'w14026690');
    if (park) { const P = park.poly, runs = []; let run = null;
        for (let i = 0; i < P.length; i++) { const A = P[i], B = P[(i + 1) % P.length], L = Math.hypot(B[0] - A[0], B[1] - A[1]), n = Math.max(1, Math.round(L / 1.5)); let nx = (B[1] - A[1]) / L, nz = -(B[0] - A[0]) / L;
            if (inPoly((A[0] + B[0]) / 2 + nx * 0.5, (A[1] + B[1]) / 2 + nz * 0.5, P)) { nx = -nx; nz = -nz; } // outward
            for (let k = 0; k <= n; k++) { const x = A[0] + (B[0] - A[0]) * k / n, z = A[1] + (B[1] - A[1]) * k / n, drop = g.heightAt(x - nx * 1.0, z - nz * 1.0) - g.heightAt(x + nx * 2.5, z + nz * 2.5);
                if (drop > 1.5) { const p = [x - nx * 0.35, z - nz * 0.35]; if (!run) runs.push(run = []); if (!run.length || Math.hypot(p[0] - run[run.length - 1][0], p[1] - run[run.length - 1][1]) > 0.05) run.push(p); } else run = null; }
        }
        const rb = new GeoBatch(), yAt = (x, z) => g.heightAt(x, z);
        for (const r of runs) { if (r.length < 2) continue; railing(rb, r, yAt, { h: 1.07 });
            for (let i = 1; i < r.length; i++) { const [ax, az] = r[i - 1], [bx, bz] = r[i], L = Math.hypot(bx - ax, bz - az) || 1; ctx.collider({ wall: true, ax, az, bx, bz, y0a: yAt(ax, az) - 1, y1a: yAt(ax, az) + 1.3, y0b: yAt(bx, bz) - 1, y1b: yAt(bx, bz) + 1.3, nx: (bz - az) / L, nz: -(bx - ax) / L }); } }
        ctx.add(rb.build('steinbrueck-rail')); ctx.extras.steinbrueckRail = runs.reduce((a, r) => a + r.length, 0);
    }
}

// ---------------------------------------------------------------------------- 1st Ave: three-globe lamp posts
// The official panorama at 1st Ave x Pike St (id tT8x8F7kggeRi_KoY1vLng) shows the avenue lit by low posts carrying three
// white globes (one on top, two on a cross arm) at both Pike St corners and up the avenue; the tall cobra heads stand on
// Pike Place itself. The lamp points the street generator put along 1st Ave keep their places and their light and get
// this post instead of the cobra mast (post height and globe size are estimates from that view).
const FIRST_AVE = [[59, 126], [54, 118], [10, 46], [-2, 27], [-10, 14], [-20, -3], [-39, -34], [-48, -48], [-72, -89], [-81, -104], [-104, -141], [-137, -174], [-206, -233]];
function buildGlobeLamps(ctx) {
    const b = new GeoBatch(), H = 4.3, dark = '#1f2a25'; let n = 0;
    for (const p of ctx.lampPoints) {
        if (p.noPost || p.keepOnRoad || ctx.onRoad?.(p.x, p.z, 0.25)) continue; // (points in a carriageway are dropped by the finisher: leave them to it)
        const q = distPolyline(p.x, p.z, FIRST_AVE); if (q.d > 16) continue;
        const y = p.y ?? ctx.ground.heightAt(p.x, p.z), ax = (p.x - q.cx) / (q.d || 1), az = (p.z - q.cz) / (q.d || 1), tx = -az, tz = ax; // cross arm along the kerb
        b.cyl(p.x, y, p.z, 0.17, 0.9, dark, 'metal', 8); b.cyl(p.x, y + 0.9, p.z, 0.075, H - 0.9, dark, 'metal', 8);
        b.rod([p.x - tx * 0.55, y + H - 0.55, p.z - tz * 0.55], [p.x + tx * 0.55, y + H - 0.55, p.z + tz * 0.55], 0.035, dark, 'metal', 5);
        for (const [u, up] of [[-0.55, -0.3], [0.55, -0.3], [0, 0.22]]) b.sphere(p.x + tx * u, y + H + up, p.z + tz * u, 0.21, 0.21, 0.21, '#f4f1e6', 'glow', 8, 6);
        ctx.circle(p.x, p.z, 0.17, H, { y }); p.noPost = true; p.h = H; p.y = y; n++;
    }
    if (n) ctx.add(b.build('first-ave-globe-lamps'));
    ctx.extras.globeLamps = n;
}

// ============================================================================
export default {
    env: { fogFar: 3200 },
    async build(ctx) {
        // The Western Ave wood silo is gone in the Feb 2026 street views (research/pike-western-silo.md).
        // Keep its source identity in both plans so the surrounding city cannot draw it a second time.
        ctx.retiredSourceIds = new Set(['w232079818']);
        await prepareSourceContext(ctx,{heroSourceIds:['w12903132']}); // The existing source-named Needle model is already visible across the city.
        const g = ctx.ground, d = ctx.data, sp = ctx.spot('pike-place');
        // ---- ground: Pike Place, Pike St, Post Alley at their real levels; Elliott Bay below the bluff
        gradeStreets(g); gradeWesternEastBank(g, d.buildings.filter((b) => !b.part).map((b) => b.poly)); // every street at its surveyed level (Pike St is nearly flat; the steep cobbles are the ramp into Post Alley)
        g.flatten([[-58.4, 39.9], [-61.3, 41.6], [-54.9, 51.8], [-53.6, 53.8], [-50.3, 51.7], [-44, 47.9], [-46.6, 40.3], [-51, 39.5]], SURVEY.pikeSt[3][2], 2); // the market-level floor under the sign, out to the deck over Post Alley
        // … and the wedge between the sign corner, the LaSalle Hotel and the top of the espresso corner (under the OSM roof
        // w1275882967): the bluff showed through it as a 3–4 m pit at the edge of the market floor
        g.flatten([[-54.9, 51.8], [-53.6, 53.8], [-56.6, 56.4], [-60.5, 55.6]], SURVEY.pikeSt[3][2], 0);
        g.mod((x,z,h)=>{const t=d.terrain,dx=Math.max(t.x0-x,0,x-(t.x0+(t.nx-1)*t.d)),dz=Math.max(t.z0-z,0,z-(t.z0+(t.nz-1)*t.d)),weight=1-smooth(0,t.d,Math.hypot(dx,dz));
            const local=x < -335 ? Math.min(h,-40) : x < -315 ? Math.min(h,lerp(-31,-40,(-315-x)/20)) : h;return lerp(h,local,weight*benchFoot(x,z));});
        // Victor Steinbrueck Park is a level lid on top of the bluff: USGS 3DEP 1 m DEM (EPQS, 2026-11-12) 30.7–31.5 m NAVD88
        // (−5.3 … −6.1 here) at 24 points over the whole OSM park (way 14026690) and under Market Place Two, and 8–10 m less
        // just beyond its west wall. The 20 m grid smears that edge into a slope; the park takes the surveyed level.
        { const park = d.areas.find((a) => a.id === 'w14026690'); if (park) g.flatten(park.poly, STEINBRUECK_Y, 2.5); }
        ctx.waterLevel=g.waterY=1-d.origin.elev; // Literal coast mask supplies the actual water mesh.
        // ---- paint
        ctx.terrainOpts = { bg: '#6d6a60', bgMask: 'slab', brickAngle: 0.72, innerPx: 2048, outerPad: 0, skirt: 0 };
        ctx.treeLod = { cap: Infinity, near: 90, max: 700, force: true };
        ctx.skipBuildings = new Set(['w231357660', 'w1271653801', 'w1271653800', 'w1275882970', 'w1275882966', SKYBRIDGE_ID]); // (SKYBRIDGE_ID: the Western Ave SkyBridge, pike-place-skybridge.js)
        // + the covered stretch of Post Alley (open alley here) // hero arcade replaces these footprints
        ctx.exclude.push([...offsetPolyline(PIKE_ST, -11), ...offsetPolyline(PIKE_ST, 11).reverse()]); // no street trees on lower Pike St (open view to the sign)
        // … nor on the 1st Ave sidewalk in front of the Corner Market (Pike St to 13 m north): OSM maps no tree there and the
        // panoramas at 1st Ave x Pike St (tT8x8F7kggeRi_KoY1vLng, looking 235° / 265°) show the corner open
        ctx.exclude.push([[-42, -10], [-14, -10], [-8, 14], [-42, 14]]);
        prepareLower(ctx); prepareHalls(ctx); prepareFacades(ctx);
        // (r3-sea-spots-b-5) the Pike Place Market Parking garage (w184870422, building=parking amenity=parking) took the
        // generic shop ground floor (amenity on a tall urban volume), so its long Western Ave wall read as shopfront glazing;
        // panorama iFZRr4o9WP2yFdlbuLUkeQ shows a garage wall there. The parking style stays (building=parking).
        { const gp = ctx.data.buildings.find((b) => b.id === 'w184870422'); if (gp && gp.k === 'parking') delete gp.amenity; }
        const westStyle = prepareWestSide(ctx); // (r3-sea-spots-b-5) Western Ave west side, Market Place One / Two (pike-place-westface.js)
        ctx.roadOpts = marketRoadOptions(ctx.terrainOpts.innerStep);
        ctx.osmBackdrop({ paint: {}, shopStyle: 'bucshop', streetTreeOpts: { spacing: 14, prob: 0.5, kinds: ['primary', 'secondary', 'tertiary'] }, lampOpts: { kinds: ['primary', 'secondary', 'tertiary'] }, style: (b) => westStyle(b) || (/hotel|apartments/.test(b.k) && (b.h || 0) < 25 ? 'brick' : buildingStyle(b, true)) });
        buildGlobeLamps(ctx);
        { const W = profile(SURVEY.western); skyBridge(ctx, { roadYAt: (x, z) => W.at(x, z).y }); } // the green truss over Western Ave (sea-spots-a-13)
        const P = ctx.painter;
        P.line(PIKE_PLACE, 17, '#a39e93', 'slab'); P.line(PIKE_PLACE, 9.2, '#8c4b39', 'brick', { cap: 'butt' }); // (under the street geometry, roads.js)
        P.line(SURVEY.pikeSt, 9.4, '#8c4b39', 'brick', { cap: 'butt' }); // keep the blurred underpaint inside the 10 m brick street
        P.line(POST_ALLEY_S, 5.4, '#6f6a66', 'cobble');
        const lower = buildLower(ctx, { seaActivity });
        // hero arcade replacing the Main Arcade footprints: storeys drop down the bluff to the west (below street level),
        // an open market floor at street level (stalls under the canopy, dark hall behind), cream stucco + green trim above
        {
            const bb = new GeoBatch(), floors = [], walls = [];
            const mains = d.buildings.filter((b) => b.id === 'w231357660' || b.id === 'w1271653800'); // the sign corner + the Leland Hotel
            for (const m of mains) {
                let top = -1e9; for (const [x, z] of m.poly) top = Math.max(top, ppAt(x, z).y);
                floors.push({ poly: m.poly, y: () => top }); // the market floor (pike-place-floors.js): the bluff falls away under it
                const hotel = m.id === 'w1271653800', hh = hotel ? 13.4 : 5.6, bottom = Math.min(...m.poly.map(([x, z]) => g.base(x, z))) - 2;
                if (hotel) ctx.extras.lelandRoof = top + hh; // (its upper storeys: pike-place-facades.js)
                else bb.prism(m.poly, top + 3.9, top + hh, '#e9dfc6', 'paint', { noTop: true }); // the corner is one storey: the sign stands on its roof
                if (top - 0.15 > bottom) { const low = wallGeometry(m.poly, bottom, top - 0.15, facadeStyle('apartment'), bottom, '#f6f4ee'); // round 3: white walls, red steel sash (pike-place-westface.js)
                 bb.add(low, 'f-apartment', null, low.userData.col); }
                // the market-floor storey is enclosed except on the Pike Place / Pike St fronts (no see-through to the bay, note 49)
                for (let i = 0; i < m.poly.length; i++) { const [ax, az] = m.poly[i], [bx, bz] = m.poly[(i + 1) % m.poly.length], mx = (ax + bx) / 2, mz = (az + bz) / 2;
                    if (Math.hypot(bx - ax, bz - az) < 0.5 || distPolyline(mx, mz, PIKE_PLACE).d < 7 || distPolyline(mx, mz, PIKE_ST).d < 8) continue;
                    walls.push({ a: [ax, az], b: [bx, bz], y0: top - 0.5, y1: top + 3.95 });
                    bb.quad([ax, top - 0.2, az], [bx, top - 0.2, bz], [bx, top + 3.95, bz], [ax, top + 3.95, az], '#d9cfb6', 'concrete'); const L = Math.hypot(bx - ax, bz - az), ox = (bz - az) / L * 0.08, oz = -(bx - ax) / L * 0.08; bb.quad([bx + ox, top - 0.2, bz + oz], [ax + ox, top - 0.2, az + oz], [ax + ox, top + 3.95, az + oz], [bx + ox, top + 3.95, bz + oz], '#3a332c', 'concrete'); }
                bb.flat(m.poly, top + hh, '#77736c', 'roofs');
                bb.prism(m.poly, top + 3.75, top + 3.9, '#3b3631', 'concrete', { bottom: true, noTop: true }); // ceiling of the market floor
                if (m.id === 'w231357660') ctx.extras.signRoof = top + hh;
            }
            // green cornice / trim band above the canopy along the arcade front
            const trim = offsetPolyline(OPEN_FRONT, -5.0);
            for (let i = 1; i < trim.length; i++) { const [ax, az] = trim[i - 1], [bx, bz] = trim[i], ya = ppAt(ax, az).y, yb = ppAt(bx, bz).y; bb.quad([ax, ya + 3.9, az], [bx, yb + 3.9, bz], [bx, yb + 4.5, bz], [ax, ya + 4.5, az], '#2f5a44', 'paint'); { const L = Math.hypot(bx - ax, bz - az) || 1, ox = (bz - az) / L * 0.06, oz = -(bx - ax) / L * 0.06; bb.quad([bx + ox, yb + 3.9, bz + oz], [ax + ox, ya + 3.9, az + oz], [ax + ox, ya + 4.5, az + oz], [bx + ox, yb + 4.5, bz + oz], '#2f5a44', 'paint'); } }
            ctx.add(bb.build('main-arcade', { matOverrides: { 'f-brick': facadeMaterial('brick'), 'f-apartment': marketWestMaterial() } }));
            marketFloors(ctx, floors); floorWalls(ctx, walls);
        }
        const tables = farmTables();
        buildHalls(ctx, { line: PIKE_PLACE, at: ppAt }, tables);
        { const W = profile(SURVEY.western); ctx.extras.westFace = westFaceDressing(ctx, W); ctx.extras.westSideSigns = westSideSigns(ctx, W); } // colonnade + lettering, PARKING sign
        buildFacades(ctx, { at: ppAt }, { low: HALL_IDS, tables }); // each market building's own front
        buildArcade(ctx, tables);
        tables.disposeTemplates();
        // every mapped business at its own frontage; the hero storefronts below carry their own signs
        const doyle = buildDoyle(ctx), thompson = buildThompson(ctx);
        buildShopSigns(ctx, { skip: (p) => doyle?.has(p.id) || thompson?.(p) || (/starbucks/i.test(p.name) && Math.hypot(p.x - STARBUCKS.x, p.z - STARBUCKS.z) < 12) || /^(Pike Place Fish Market|Market Theater|Ghost Alley Espresso)$/.test(p.name),
            // awnings along Pike Place and Pike St (Street View: green-and-white stripes on the Corner Market and the Sanitary Market)
            awning: (W) => { const mx = (W.ax + W.bx) / 2, mz = (W.az + W.bz) / 2; if (HALL_IDS.has(W.host.id) || (FACADE_IDS.has(W.host.id) && !/^(w206858876|w206858888)$/.test(W.host.id)) || /^(w1190291980|w231360587)$/.test(W.host.id) || Math.min(distPolyline(mx, mz, PIKE_PLACE).d, distPolyline(mx, mz, PIKE_ST).d) > 17) return null;
                return /^(w206858876|w206858888)$/.test(W.host.id) ? 'stripe' : ['#2f5a44', '#7a2e1d', '#1f3a52', '#3b3b3b'][Math.abs(Math.round(mx * 7 + mz * 3)) % 4]; } });
        buildSigns(ctx, ctx.extras.signRoof ?? profileY(0) + 10.8);
        buildRachel(ctx);
        const fish = buildFishToss(ctx, { line: PIKE_PLACE, seaActivity }); // Pike Place Fish Market: the everyday toss + the catch challenge (pike-place-fish.js)
        const sb = buildStarbucks(ctx);
        ctx.extras.starbucksCoffee = addStarbucksCoffee(ctx, sb); // (owner, 2026-11-15) the first Starbucks: stand in its line, get a name on the cup
        buildSteinbrueck(ctx);
        // Elliott Bay view: the Great Wheel at Pier 57 (≈ 370 m south of MarketFront)
        { const w = ctx.ll(47.60617, -122.3425), wh = seaWheel(w.x, -33.5, w.z, -0.35, { spin: true }); ctx.add(wh.group); ctx.onUpdate((dt, s) => wh.update(dt, s.nightK, s.t)); }
        // the city + bay context: downtown towers beyond the OSM extract, ferries on the Bainbridge run, port cranes, the Olympics
        const { cityBatch } = addSourceContext(ctx); // one multi-draw per material, culled per 120 m cell (frame-budget.js)
        // … and not submitted at all while a cell is wholly behind the nearer blocks' skyline (in the market's streets most of
        // the city is): recomputed from the rendering camera, so the camera, the drone and captures get their own answer
        (ctx.extras.finishers ||= []).push(() => { if (!cityBatch) return;
            const cull = horizonCuller({ occluders: solidShells(ctx), items: [...cityBatch.items, ...(ctx.extras.facadeItems || [])] });
            // far-LOD trunks of the mapped city trees: under a pixel wide beyond 500 m, their crowns stay
            const trunks = []; ctx.scene.traverse((o) => { if (o.isInstancedMesh && /^treeTrunks .* far$/.test(o.name)) trunks.push(o); }); const far = distanceHide(trunks, 500);
            // Hide baskets, planters and farm-table detail beyond 70 m. The wood counters remain visible.
            const plants = []; ctx.scene.traverse((o) => { if ((o.isMesh || o.isBatchedMesh) && /^(market-halls|market-facades|arcade):(plant|farm)$/.test(o.name)) plants.push(o); }); const flora = boxDistanceHide(plants, 70);
            ctx.extras.horizonCull = cull.stats; ctx.extras.trunkLod = far.stats; ctx.extras.plantLod = flora.stats; onRenderCamera(ctx.scene, (cam) => { cull.update(cam); far.update(cam); flora.update(cam); }); });
        ctx.extras.seaBackdrop = seaBackdrop(ctx, { clear: 330, needle: true, towers: false, bay: false, eyeY: 1.6 });
        // MarketFront viewpoint railing
        { const b = new GeoBatch(); railing(b, [[-268, -98], [-262, -72], [-250, -50], [-238, -36]], (x, z) => g.heightAt(x, z)); ctx.add(b.build('marketfront-rail')); }
        // 1st Ave traffic (Pike Place itself is car-free)
        const firstAve = FIRST_AVE;
        addTraffic(ctx, { lanes: [{ pts: offsetPolyline(firstAve, 3.2), n: 4, speed: 8.5 }, { pts: offsetPolyline([...firstAve].reverse(), 3.2), n: 4, speed: 8.5 }] });
        // ---- plaques (6) — Rachel credited to Georgia Gerber
        const PL = sp.plaques;
        const nearPP = (s, side, extra = 0) => { const p = alongPolyline(PIKE_PLACE, s); return [p.x - p.tz * side * (6.6 + extra), p.z + p.tx * side * (6.6 + extra), Math.atan2(p.tz * side, -p.tx * side)]; };
        ctx.plaque(PL[0], ...[-24, 22.5, -2.3]);
        ctx.plaque(PL[1], -45.5, 33.0, -2.1);
        ctx.plaque(PL[2], RACHEL.x + 1.6, RACHEL.z - 1.3, -2.2, { credit: 'Rachel © 1986 Georgia Gerber — bronze, modelled in 3-D from public descriptions.' });
        ctx.plaque(PL[3], ...nearPP(14, 1, 0.5));
        ctx.plaque(PL[4], GUM.x + 1.7, GUM.z - 3.4, -1.0, { y: lower.floorY(GUM.x + 1.7, GUM.z - 3.4) });
        ctx.plaque(PL[5], sb.x + Math.cos(sb.yaw) * 4.5 + Math.sin(sb.yaw) * 1.2, sb.z - Math.sin(sb.yaw) * 4.5 + Math.cos(sb.yaw) * 1.2, sb.yaw);
        // ---- Rachel: rub the snout, then the coin (pike-rachel.js; an incidental, not a listed activity)
        const rachelY = ctx.ground.heightAt(RACHEL.x, RACHEL.z);
        const rachelCoin = coinDrop(ctx, new THREE.Vector3(RACHEL.x, rachelY + .91, RACHEL.z), { title: 'Rachel the Piggy Bank', help: 'Now the donation: drop the coin into the slot on her back. You can look around; Leave or Esc puts it away.',
            onDone(s) { s.progress.coins = (s.progress.coins || 0) + 1; s.ui.toast('🪙 Clink', `Coin #${s.progress.coins}. Snout rubbed, coin given: by Market legend that is good luck, and the coins fund the Market's social services.`); } });
        ctx.extras.rachelCoin = rachelCoin;
        ctx.extras.rachelLuck = addRachelLuck(ctx, { x: RACHEL.x, z: RACHEL.z, coin: rachelCoin, snout: new THREE.Vector3(RACHEL.x + Math.sin(RACHEL.yaw) * .97, rachelY + .59, RACHEL.z + Math.cos(RACHEL.yaw) * .97) });
        // ---- postcard challenge (blue hour best: the neon glows)
        (() => { const ic = ctx.spot('pike-place').photo.iconic, a = (ic.heading_deg ?? 229) * Math.PI / 180; return ctx.challenge('pike-place', { x: ic.x + Math.sin(a) * 26, z: ic.z - Math.cos(a) * 26, pitch: 12, r: 12, tol: 30 }); })() // 26 m down Pike St: the sign + clock fill the frame;
        // ---- crowd (dense): fish-throw audience, mongers, Starbucks queue, gum-wall selfies, buskers, vendors, walkers
        const pp = (s, off) => { const p = alongPolyline(PIKE_PLACE, s); return [p.x - p.tz * off, p.z + p.tx * off]; };
        const vendors = []; for (let s = 15; s < 25; s += 4.5) { const [x, z] = pp(s, -7.05); vendors.push({ x, z, r: 0.2, n: 1, act: 'watch', look: pp(s, 0), personas: ['vendor'] }); }
        const [fwx, fwz] = pp(6, 3.0), [bx1, bz1] = pp(110, 4.5), [bx2, bz2] = pp(240, 4.6);
        ctx.crowdCfg = {
            personas: { tourist_us: 5, local: 3, tech: 1.5, tourist_cn: 2, tourist_kr: 1.2, tourist_jp: 1.2, tourist_de: 1, tourist_es: 1.2, tourist_ca: 1.5, tourist_in: 1.2, kid: 1.2, photographer: 0.6 },
            walkers: 46,
            paths: [PIKE_PLACE, offsetPolyline(PIKE_PLACE, 3.2), offsetPolyline(PIKE_PLACE, -2.6), PIKE_ST, lower.rampLine, [lower.rampLine[2], ...lower.alleyLine, ...POST_ALLEY_S], offsetPolyline(firstAve, 9.2), offsetPolyline(firstAve, -9.2), [[-140, -58], [-122, -69], [-93, -87]], [[-172, -75], [-144, -108], [-120, -136]]],
            groups: [
                // Pike Place Fish: two mongers out front of the ice and a far man behind them, one catching and wrapping behind the counter (pike-place-fish.js)
                ...fish.throwers.map((t) => ({ x: t.x, z: t.z, r: 0.05, n: 1, act: 'watch', yaw: t.yaw, fixedYaw: true, personas: ['fishmonger'] })),
                { x: fish.crew.x, z: fish.crew.z, r: 0.05, n: 1, act: 'watch', yaw: fish.crew.yaw, fixedYaw: true, personas: ['fishmonger'] },
                { x: fwx, z: fwz, r: 3.2, n: 14, act: 'watch', look: [fish.catcher.x, fish.catcher.z], personas: ['tourist_us', 'tourist_cn', 'tourist_jp', 'tourist_kr', 'tourist_de', 'tourist_es', 'tourist_in', 'kid', 'local'] },
                { x: fwx - 1.5, z: fwz + 2.5, r: 1.2, n: 3, act: 'photo', look: [fish.catcher.x, fish.catcher.z], personas: ['tourist_us', 'tourist_cn', 'photographer'] },
                { x: RACHEL.x + 2.4, z: RACHEL.z + 1.6, r: 1.2, n: 3, act: 'photo', look: [RACHEL.x, RACHEL.z], personas: ['tourist_us', 'tourist_in', 'tourist_es'] },
                { x: RACHEL.x + 0.6, z: RACHEL.z + 0.9, r: 0.3, n: 1, act: 'pose', look: [RACHEL.x + 4, RACHEL.z + 3], personas: ['kid'] },
                { x: GUM.x - 0.4, z: GUM.z - 1.5, r: 1.6, n: 6, act: 'photo', look: [GUM.x + 2.6, GUM.z - 1.2], y: lower.floorY, personas: ['tourist_us', 'tourist_kr', 'tourist_cn', 'tourist_ca', 'kid'] },
                { x: GUM.x + 1.5, z: GUM.z + 4, r: 0.7, n: 2, act: 'pose', look: [GUM.x - 1.5, GUM.z + 3], y: lower.floorY, personas: ['tourist_us', 'tourist_es'] },
                { line: sb.line, n: 11, act: 'queue', personas: ['tourist_us', 'tourist_cn', 'tourist_jp', 'tourist_kr', 'tourist_in', 'tourist_ca', 'tech'], spacing: 0.85 },
                { x: bx2, z: bz2, r: 0.2, n: 1, act: 'perform', look: pp(240, -2), personas: ['busker'], prop: 'guitar' },
                { x: bx1, z: bz1, r: 0.2, n: 1, act: 'perform', look: pp(110, -2), personas: ['busker'], prop: 'guitar' },
                { x: -24, z: 21, r: 1.5, n: 4, act: 'watch', look: [SIGN.x, SIGN.z], personas: ['tourist_us', 'tourist_cn', 'tourist_de'] },
                { x: -30, z: 24, r: 0.3, n: 1, act: 'guide', look: [-24, 21], personas: ['guide'], prop: 'flag' },
                { x: -240, z: -50, r: 4, n: 6, act: 'watch', look: [-400, 0], personas: ['tourist_us', 'local', 'tourist_jp', 'tourist_es'] },
                ...vendors,
            ],
        };
        // ---- sounds: crowd murmur, fish calls, gulls over the bay, 1st Ave traffic
        ctx.sound('crowd', -60, 30, 60, 1.2); ctx.sound('crowd', -150, -60, 70, 1); ctx.sound('calls', fish.throwers[0].x, fish.throwers[0].z, 40, 1);
        ctx.sound('gulls', -240, -40, 160, 1); ctx.sound('traffic', -10, 10, 50, 0.6); ctx.sound('bell', -150, -60, 200, 0.5);
        // top of Pike St, the sign straight ahead — 9 m down from the 1st Avenue centreline (L34: the old spawn stood in the
        // 1st Ave carriageway, a car brushing past the player)
        ctx.spawns['pike-place'] = { x: -17.3, z: 18.0, heading: headingFromBearing(240) };
        ctx.minY = -60;
    },
};
