// ============================================================================
//  Grădina Cișmigiu (Bucharest): the oldest public garden (1847–54, Wilhelm
//  Mayer). The winding lake (OSM way 16292044) with rowing boats in summer and
//  the skating rink in winter, weeping willows, footbridges, the boat landing,
//  the Writers' Rotunda (12 busts round a ring), the chess players "La
//  Șahiști", the French Heroes monument, the 4-faced "Cișmigiu" pole clock at
//  the Regina Elisabeta gate, wooden benches everywhere.
//  Activities: table (backgammon) with Doru and the "Mat în două" chess bet at
//  La Șahiști; on the lake the boatman's errand to Podul Mare (spring to
//  autumn) or three laps on Patinoarul Cișmigiu (winter).
// ============================================================================
import * as THREE from '../../../vendor/three.module.min.js';
import { GeoBatch, M, rng, headingFromBearing, centroid, polyBox, inPoly, polyArea, offsetPolyline, distPolyline } from '../kit.js';
import { bucBackdrop, osmPoly, signAtlas, bucActivity, palisade } from '../buc.js';
import { freeBoat, reachableWater } from '../free-boat.js';
import { centralFronts } from './central-offices.js';
import { domnitaAnastasia, domnitaWays } from './domnita-anastasia.js';
import { prepareEforie } from './eforie-balconies.js';
import { prepareSplai } from './splai-petrom.js';
import { prepareRadissonCourt } from './cismigiu-radisson.js';
import { prepareCalvineum } from './cismigiu-calvineum.js';
import { prepareMonteCarlo } from './cismigiu-monte-carlo.js';
import { prepareBandstand } from './cismigiu-bandstand.js';
import { prepareTicketBooth } from './cismigiu-ticket-booth.js';
import { prepareCourts } from './cismigiu-courts.js';
import { apaNovaFront } from './apa-nova.js';
import { prepareSchituCourt } from './schitu-court.js';
import { prepareWestApartments, prepareParkResidence } from './cismigiu-apartments.js';
import { prepareBrezoianuPark } from './brezoianu-park.js';
import { prepareBrezoianuCourt } from './brezoianu-court.js';
import { prepareCobalcescu } from './cobalcescu-yard.js';
import { cretulescuArcade } from './cretulescu-arcade.js';
import { guardBlocEightRoof } from './cismigiu-bloc-eight.js';
import { prepareCretulescuChurch } from './cretulescu-church.js';
import { prepareDonaWing } from './dona-wing.js';
import { prepareCityHall } from './cismigiu-city-hall.js';
import { prepareCretulescu } from './cismigiu-cretulescu.js';
import { addStirbei } from './stirbei.js';
import { addEliade } from './eliade.js';
import { addKogalniceanu, kogalniceanuBackdrop } from './cismigiu-kogalniceanu.js';
import { addVenezia, veneziaBackdrop } from './hotel-venezia.js';
import { addPoiana } from './poiana-narciselor.js';
import { addConservatory } from './cismigiu-conservatory.js';
import { addElisabeta } from './elisabeta-south.js';
import { chessPuzzle } from '../chess-puzzle.js';
import { skateRink } from '../skate-rink.js';
import { castPeople, createVoice, panelLine, yawToward } from '../spot-cast.js';
import { parkFurniture, parkPathLook, drawParkSeats } from './cismigiu-furniture.js';
import { clockFace, railing } from '../props.js';
import { podulDeNuc } from './podul-de-nuc.js';
import { podulMare } from './podul-mare.js';
import { shortWaterRoute, dryLanding } from '../water-route.js';
import { backgammonGame } from '../backgammon-game.js';
import { addBikeRental } from '../bike.js';
import { bust, standingFigure } from '../buc-streetscape.js';
import { osmBarriers } from '../buc-barriers.js';
import { osmPlaces } from '../buc-places.js';

// Signed distance to a ring (m; > 0 outside, < 0 inside), sampled on a grid round it and read back bilinearly. Beyond the
// grid, `far` (positive: outside). Rows use a scanline for inside/outside.
export function ringDistance(ring, { pad = 14, res = 0.75, far = 1e3 } = {}) {
    const bb = polyBox(ring), x0 = bb.x0 - pad, z0 = bb.z0 - pad;
    const nx = Math.ceil((bb.x1 - bb.x0 + 2 * pad) / res) + 1, nz = Math.ceil((bb.z1 - bb.z0 + 2 * pad) / res) + 1;
    const D = new Float32Array(nx * nz);
    const edges = ring.map(([ax,az],i) => {
        const [bx,bz] = ring[(i+1)%ring.length], ex = bx-ax, ez = bz-az;
        return {ax, az, ex, ez, l2: ex*ex + ez*ez || 1e-9, centre2:0};
    });
    function distance2(x, z, e) {
        const px = x-e.ax, pz = z-e.az;
        const t = Math.max(0, Math.min(1, (px*e.ex + pz*e.ez) / e.l2));
        const dx = px-e.ex*t, dz = pz-e.ez*t;
        return dx*dx + dz*dz;
    }

    // A sample is at most R from its tile centre. The closest edge there
    // is at most d + R away at the sample, and any edge beyond d + 2R
    // at the centre must be farther. Keep ties and round the bound out.
    const side = 8, diameter = Math.SQRT2 * (side-1) * res;
    const nearby = [];
    for (let row=0; row<nz; row+=side) for (let col=0; col<nx; col+=side) {
        const x = x0 + (col + (side-1)/2)*res, z = z0 + (row + (side-1)/2)*res;
        let nearest = Infinity;
        for (const edge of edges) {
            edge.centre2 = distance2(x,z,edge);
            if (edge.centre2 < nearest) nearest = edge.centre2;
        }
        const limit = (Math.sqrt(nearest) + diameter + 1e-8) ** 2;
        nearby.length = 0;
        for (const edge of edges) if (edge.centre2 <= limit) nearby.push(edge);
        const endRow = Math.min(row+side,nz), endCol = Math.min(col+side,nx);
        for (let j=row; j<endRow; j++) for (let i=col; i<endCol; i++) {
            const sx = x0 + i*res, sz = z0 + j*res;
            let best = Infinity;
            for (let k=0; k<nearby.length; k++) best = Math.min(best,distance2(sx,sz,nearby[k]));
            D[i + j*nx] = Math.sqrt(best);
        }
    }
    // Inside/outside still needs all crossings of each row, including
    // distant segments. As before, a sample exactly on a crossing uses <.
    const xs = [];
    for (let j=0; j<nz; j++) {
        const z = z0 + j*res;
        xs.length = 0;
        for (const {ax, az, ex, ez} of edges)
            if ((az > z) !== (az+ez > z)) xs.push(ax + ex*(z-az)/ez);
        xs.sort((a,b)=>a-b);
        for (let i=0, c=0; i<nx; i++) {
            const x = x0 + i*res;
            while (c<xs.length && xs[c]<x) c++;
            if (c%2) D[i + j*nx] = -D[i + j*nx];
        }
    }
    return (x, z) => {
        const u = (x - x0) / res, v = (z - z0) / res; if (u < 0 || v < 0 || u >= nx - 1 || v >= nz - 1) return far;
        const i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j, k = i + j * nx;
        return (D[k] * (1 - fu) + D[k + 1] * fu) * (1 - fv) + (D[k + nx] * (1 - fu) + D[k + nx + 1] * fu) * fv;
    };
}
/** a closed ring offset by d (> 0 outward), per vertex along the bisector of its two edges */
function ringOffset(ring, d) {
    const n = ring.length, out = polyArea(ring) < 0 ? 1 : -1;
    return ring.map((p, i) => { const a = ring[(i + n - 1) % n], b = ring[(i + 1) % n], [px, pz] = p;
        let t1x = px - a[0], t1z = pz - a[1], t2x = b[0] - px, t2z = b[1] - pz; const l1 = Math.hypot(t1x, t1z) || 1, l2 = Math.hypot(t2x, t2z) || 1; t1x /= l1; t1z /= l1; t2x /= l2; t2z /= l2;
        const n1x = -t1z * out, n1z = t1x * out, n2x = -t2z * out, n2z = t2x * out; let mx = n1x + n2x, mz = n1z + n2z; const ml = Math.hypot(mx, mz) || 1; mx /= ml; mz /= ml;
        const k = d / Math.max(0.5, mx * n1x + mz * n1z); return [px + mx * k, pz + mz * k]; });
}

// `bridge:structure` of the garden's mapped bridge outlines (live OSM 2026-11-12; the spot extract drops the tag)
const BRIDGE_STRUCTURE = { w1447243273: 'arch', w1478446295: 'beam' };
// What the boatman at the Debarcader says ([Romanian, English]; reviewed list: game/research/bucharest-spots.md)
export const BOAT_LINES = {
    errand: ['Un tur până la Podul Mare și înapoi. Și barca o vreau întreagă!', 'One round to the Big Bridge and back. And I want the boat back in one piece!'],
    bridge: ['Ăla-i Podul Mare! Acum înapoi la debarcader!', "That's the Big Bridge! Now back to the landing!"],
    bank: ['Ușor cu malul, că nu-i al dumitale!', "Easy on the bank, it isn't yours!"],
    boat: ['Hei! Lacul e mare, e loc pentru toată lumea!', "Hey! The lake is big, there's room for everyone!"],
    done: ['V-ați descurcat. Mai rar, pe-aici.', "You managed. That's rarer than you'd think."],
};
const WRITERS = ['Mihai Eminescu', 'Ion Creangă', 'Ion Luca Caragiale', 'Vasile Alecsandri', 'George Coșbuc', 'Alexandru Vlahuță', 'Bogdan Petriceicu Hasdeu', 'Duiliu Zamfirescu', 'Titu Maiorescu', 'Nicolae Bălcescu', 'Alexandru Odobescu', 'Ștefan Octavian Iosif'];

// La Șahiști is a single mapped attraction, not six surveyed table positions.
// Run the two estimated rows parallel to w39517732 (1.05 m south per 3.4 m
// east), with the middle table of the near row on the node, clear of the kerb.
export function drawChessTables(ctx, b, ch) {
    // All park grades are in place. Apply the backdrop's street settlement
    // now so the stools and both games share the final walking surface.
    ctx.ground.settle();
    const tables = [];
    for (let i = 0; i < 6; i++) {
        const col = i % 3 - 1, x = ch.x + col * 3.4, z = ch.z + col * 1.05 + Math.floor(i / 3) * 3.6;
        const y = ctx.ground.heightAt(x, z);
        b.cyl(x, y, z, .22, .72, '#b8b3a8', 'concrete', 8);
        b.box(x, y + .72, z, .95, .08, .95, '#cfcac0', 'concrete');
        // Backgammon (index 2) and the chess problem (4) supply their own boards.
        if (i !== 2 && i !== 4) {
            b.box(x, y + .805, z, .6, .01, .6, '#3a3a3a', 'paint');
            for (let rank = 0; rank < 8; rank++) for (let file = 0; file < 8; file++) if ((rank + file) % 2 === 0)
                b.box(x + (file - 3.5) * .075, y + .816, z + (rank - 3.5) * .075, .075, .003, .075, '#e8e4d8', 'paint');
        }
        for (const s of [-1, 1]) {
            const sx = x + s * .95;
            b.box(sx, y, z, .4, .45, .4, '#b8b3a8', 'concrete');
            ctx.box(sx, z, .2, .2, 0, { prop: true, y, h: .45 });
        }
        ctx.box(x, z, .55, .55, 0, { prop: true, y, h: .8 });
        tables.push({ x, z, y });
    }
    return tables;
}

export default {
    env: { fogFar: 2600, ambientCity: 0.2, groundAlbedo: 0.1 },
    async build(ctx) {
        const g = ctx.ground, d = ctx.data, sp = ctx.spot('cismigiu'), r = rng(41);
        const T0 = g.heightAt(0, 0); g.mod((x, z, h) => T0 + (h - T0) * 0.5);
        const lake = osmPoly(d, 'w16292044');
        const landing = d.pois.find(p => p.id === 'n473428602');
        let level = T0 - 1.3, lakeD = null, shoreY = T0, rinkSite = null;
        // where the rink's plaque and its hut's attendant stand: on the mapped lakeside alley nearest the rink (OSM
        // w1508293151, laid on the lake itself), off the kerb; the attendant 2.4 m along the alley from the plaque
        function rinkPlace() { const ring = osmPoly(d, 'w1508293151'); if (!ring || !lakeD) return null; const [rx, rz] = centroid(ring); let best = null;
            for (const w of shorePaths) { if (!['footway', 'path', 'pedestrian'].includes(w.k) || w.layer) continue; for (let i = 1; i < w.pts.length; i++) { const [ax, az] = w.pts[i - 1], [bx, bz] = w.pts[i], L = Math.hypot(bx - ax, bz - az); for (let t = 0; t <= L; t += 1) { const x = ax + (bx - ax) * t / L, z = az + (bz - az) * t / L; if (lakeD(x, z) < 3.5) continue; const dd = Math.hypot(x - rx, z - rz); if (!best || dd < best.d) best = { d: dd, x, z }; } } }
            if (!best) return null; const dl = Math.hypot(rx - best.x, rz - best.z) || 1, sx = -(rz - best.z) / dl, sz = (rx - best.x) / dl;
            return { ring, best, stand: [[best.x + sx * 2.4, best.z + sz * 2.4], [best.x - sx * 2.4, best.z - sz * 2.4]].sort((m, n) => lakeD(n[0], n[1]) - lakeD(m[0], m[1]))[0] }; }
        const winterSeason = s => s.r3d?.weather?.season ? s.r3d.weather.season === 'winter' : [12,1,2].includes(+new Intl.DateTimeFormat('en', {timeZone:'Europe/Bucharest',month:'numeric'}).format(s.r3d?.simDate || s.host.date || new Date()));
        // (owner, 2026-11-11: "cismigiu gardens still look terrible ... a FULL visual refresh") The lake was a flat sheet over a
        // terrain pushed down inside the outline, drawn by 3 m grid cells as a jagged stepped bank, water spilling past the
        // railing. Now: the lawns ease down to one shore height, the terrain is cut exactly along the mapped outline, and a
        // granite kerb edges the water 0.4 m below it, as round the real lake. Shore height and kerb sizes are estimates.
        if (lake) {
            ctx.skipAreas.add('w16292044');
            const outside = ringOffset(lake, 2.5); let s = 0; for (const [x, z] of outside) s += g.heightAt(x, z);
            shoreY = s / outside.length; level = shoreY - 0.42; lakeD = ringDistance(lake);
            const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
            g.mod((x, z, h) => { const sd = lakeD(x, z); if (sd >= 12) return h; if (sd >= 0) return shoreY + (h - shoreY) * smooth(1.2, 12, sd); return sd > -0.4 ? shoreY + (level - 1.4 - shoreY) * (-sd / 0.4) : level - 1.4; });
            const w = ctx.water(level, polyBox(lake), [], { color: '#3d5a50' }), wr = ringOffset(lake, 0.12), wg = new THREE.BufferGeometry();
            const tris = THREE.ShapeUtils.triangulateShape(wr.map(([x, z]) => new THREE.Vector2(x, z)), []), wp = [];
            for (const [x, z] of wr) wp.push(x, 0, z);
            const idx = []; for (const [a, b2, c] of tris) { const ax = wr[a], bx = wr[b2], cx = wr[c], up = (bx[0] - ax[0]) * (cx[1] - ax[1]) - (bx[1] - ax[1]) * (cx[0] - ax[0]); idx.push(...(up < 0 ? [a, b2, c] : [a, c, b2])); }
            wg.setAttribute('position', new THREE.Float32BufferAttribute(wp, 3)); wg.setIndex(idx); wg.computeVertexNormals();
            w.geometry.dispose(); w.geometry = wg; w.position.set(0, level, 0);
        }
        // (round 3, 2026-11-13) Lacul Lebedelor (OSM relation 12837108, natural=water, with two mapped islets as inner rings)
        // was only a faint blue paint on the lawn with trees standing in it. It is now water: the terrain is cut inside the
        // outer ring (the islets stay land), a water sheet is triangulated with the islets as holes, and a stone kerb edges
        // the outer ring and both islets like the main lake. Shore height and kerb build are estimates (no current panorama).
        const swan = d.areas.find((a) => a.id === 'r12837108'), swanWater = (x, z) => !!swan && inPoly(x, z, swan.poly) && !(swan.holes || []).some((h) => inPoly(x, z, h));
        let swanInfo = null;
        if (swan) {
            ctx.skipAreas.add(swan.id);
            const outside = ringOffset(swan.poly, 2.5); let s = 0; for (const [x, z] of outside) s += g.heightAt(x, z);
            const sy = s / outside.length, lv = sy - 0.42, bed = Math.min(lv, level) - 1.4, bb = polyBox(swan.poly);
            g.mod((x, z, h) => (x < bb.x0 || x > bb.x1 || z < bb.z0 || z > bb.z1 || !swanWater(x, z) ? h : bed));
            const wg = new THREE.BufferGeometry(), V2 = (r2) => r2.map(([x, z]) => new THREE.Vector2(x, z)), rings = [swan.poly, ...(swan.holes || [])];
            const tris = THREE.ShapeUtils.triangulateShape(V2(swan.poly), (swan.holes || []).map(V2)), all = rings.flat(), wp = [], idx = [];
            for (const [x, z] of all) wp.push(x, 0, z);
            for (const [a, b2, c] of tris) { const A = all[a], B = all[b2], C = all[c], up = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]); idx.push(...(up < 0 ? [a, b2, c] : [a, c, b2])); }
            wg.setAttribute('position', new THREE.Float32BufferAttribute(wp, 3)); wg.setIndex(idx); wg.computeVertexNormals();
            const main = ctx.extras.water, wm = new THREE.Mesh(wg, main?.material || new THREE.MeshStandardMaterial({ color: '#3d5a50', roughness: 0.15 })); wm.name = 'water-lebedelor'; wm.position.set(0, lv, 0); wm.receiveShadow = true; ctx.add(wm);
            const kb = new GeoBatch(), yTop = sy + 0.07, V = ([x, z], y) => [x, y, z];
            for (const [ri, ring] of rings.entries()) { const O = ringOffset(ring, ri ? -0.45 : 0.45), n = ring.length; // islets: the kerb lies on the island side
                for (let i = 0; i < n; i++) { const P0 = ring[i], P1 = ring[(i + 1) % n], O0 = O[i], O1 = O[(i + 1) % n];
                    kb.quad(V(P0, yTop), V(P1, yTop), V(O1, yTop), V(O0, yTop), '#bdb6a8', 'stone'); kb.quad(V(O0, yTop), V(O1, yTop), V(P1, yTop), V(P0, yTop), '#bdb6a8', 'stone');
                    for (const [ya, yb2, c] of [[yTop, lv + 0.1, '#a9a294'], [lv + 0.1, bed + 0.15, '#4c4b40']]) { kb.quad(V(P0, ya), V(P1, ya), V(P1, yb2), V(P0, yb2), c, 'stone'); kb.quad(V(P0, yb2), V(P1, yb2), V(P1, ya), V(P0, ya), c, 'stone'); } } }
            ctx.add(kb.build('lebedelor-kerb', { castShadow: false }));
            // the mapped fountain in the lake (OSM w843007163, amenity=fountain): a single white jet at its centre (height estimated)
            const fq = osmPoly(d, 'w843007163'); if (fq && swanWater(...centroid(fq))) { const [fx, fz] = centroid(fq); ctx.skipAreas.add('w843007163'); const jg = new THREE.CylinderGeometry(0.05, 0.22, 3.2, 8, 1, true); jg.translate(0, 1.6, 0); const jm = new THREE.Mesh(jg, new THREE.MeshStandardMaterial({ color: '#e9f4f7', transparent: true, opacity: 0.55, roughness: 0.1, depthWrite: false })); jm.name = 'fountain-jet-lebedelor'; jm.position.set(fx, lv, fz); ctx.add(jm); }
            swanInfo = { source: swan.id, level: +lv.toFixed(2), shoreY: +sy.toFixed(2), islets: (swan.holes || []).length };
            ctx.extras.swanLake = swanInfo;
        }
        const b = new GeoBatch(), signs = [];
        // (owner, 2026-11-11: bikes for Cișmigiu) A docking station on a
        // paved pad beside the arrival alley (OSM way 39305680), on the side away from the lake. No station is mapped here:
        // its place, size and name are estimates.
        const bikeDock = (() => {
            const w = d.ways.find((w) => w.id === 'w39305680'); if (!w) return null;
            const X = -7.6, Z = -78.4, q = distPolyline(X, Z, w.pts), [ax, az] = w.pts[q.i], [bx, bz] = w.pts[q.i + 1], L = Math.hypot(bx - ax, bz - az) || 1, tx = (bx - ax) / L, tz = (bz - az) / L;
            let nx = -tz, nz = tx; if ((X - q.cx) * nx + (Z - q.cz) * nz < 0) { nx = -nx; nz = -nz; } // (n: from the alley to the dock)
            const x = q.cx + nx * 3.3, z = q.cz + nz * 3.3, P = (u, v) => [q.cx + tx * u + nx * v, q.cz + tz * u + nz * v];
            return { x, z, heading: Math.atan2(nx, nz), n: 6, pad: [P(-3.6, 1.4), P(3.6, 1.4), P(3.6, 4.7), P(-3.6, 4.7)] };
        })();
        // Footbridges over the lake follow the mapped ways. Podul de Nuc has an asphalt deck and sculpted cement rails.
        const bridges = lake ? d.ways.filter((w) => w.bridge && w.bridge !== 'no' && ['footway', 'path', 'pedestrian'].includes(w.k) && w.pts.some(([x, z]) => inPoly(x, z, lake) || distPolyline(x, z, [...lake, lake[0]]).d < 8 || swanWater(x, z))) : [];
        const shorePaths = d.ways.filter((w) => ['footway', 'path', 'pedestrian', 'steps'].includes(w.k) && !(w.bridge && w.bridge !== 'no'));
        // (round 3, 2026-11-13) a deck is as wide as its mapped man_made=bridge outline where one holds it (Podul Mare
        // w1447243273: 5 m, not 2.8 m), and keeps the outline's structure tag: `bridge:structure=beam` (Podul de Nuc,
        // w1478446295) is a flat beam deck, `arch` (Podul Mare) or untagged keeps the arched deck. Rise is an estimate.
        const outlines = d.areas.filter((a) => a.man_made === 'bridge' && a.poly?.length > 2), bridgeInfo = [];
        for (const w of bridges) {
            const pts = w.pts, Ltot = (() => { let L = 0; for (let k = 1; k < pts.length; k++) L += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]); return L; })(); if (Ltot < 2) continue;
            const mid = pts[Math.floor(pts.length / 2)], ol = outlines.find((a) => inPoly(mid[0], mid[1], a.poly) || inPoly((pts[0][0] + pts[pts.length - 1][0]) / 2, (pts[0][1] + pts[pts.length - 1][1]) / 2, a.poly));
            const olW = ol ? Math.abs(polyArea(ol.poly)) / Math.max(1, Ltot) : null, beam = (ol?.['bridge:structure'] || BRIDGE_STRUCTURE[ol?.id]) === 'beam';
            const walnut = podulDeNuc.matches(w, ol), main = podulMare.matches(w, ol);
            const finish = walnut ? podulDeNuc : main ? podulMare :
                { deck: '#b9ada0', fascia: '#eeeae1', soffit: '#cfc8bb', material: 'stone' };
            const ya = g.heightAt(...pts[0]), yb = g.heightAt(...pts[pts.length - 1]), rise = beam ? 0.3 : Math.min(1.6, 0.5 + Ltot * 0.06), W = olW ? Math.max(2.2, Math.min(7, olW)) : 2.8;
            bridgeInfo.push({ way: w.id, outline: ol?.id || null, name: ol?.name || null, W: +W.toFixed(2), beam });
            const samp = []; { let acc = 0; for (let k = 1; k < pts.length; k++) { const [ax, az] = pts[k - 1], [bx, bz] = pts[k], L = Math.hypot(bx - ax, bz - az); const n = Math.max(1, Math.ceil(L / 0.6)); for (let q = (k === 1 ? 0 : 1); q <= n; q++) { const t = q / n; samp.push({ x: ax + (bx - ax) * t, z: az + (bz - az) * t, s: acc + L * t }); } acc += L; } }
            const yAtS = (sv) => { const t = Math.max(0, Math.min(1, sv / Ltot)); return ya + (yb - ya) * t + Math.sin(t * Math.PI) * rise + 0.06; };
            samp.forEach((q, k) => { const a = samp[Math.max(0, k - 1)], c = samp[Math.min(samp.length - 1, k + 1)], dx = c.x - a.x, dz = c.z - a.z, L = Math.hypot(dx, dz) || 1; q.nx = -dz / L; q.nz = dx / L; q.y = yAtS(q.s); });
            // deck ribbon (top + both fascias down to a shallow arch soffit)
            for (let k = 1; k < samp.length; k++) {
                const A = samp[k - 1], B = samp[k], hw = W / 2;
                const P = (q, sd, dy) => [q.x + q.nx * sd * hw, q.y + dy, q.z + q.nz * sd * hw];
                if (main) podulMare.pave(b, A, B, W, P);
                else b.quad(P(A, 1, 0), P(B, 1, 0), P(B, -1, 0), P(A, -1, 0), finish.deck, finish.material);
                b.quad(P(A, -1, 0), P(B, -1, 0), P(B, 1, 0), P(A, 1, 0), finish.deck, finish.material);
                if (walnut) podulDeNuc.curb(b, A, B, hw, P);
                const dA = 0.35 + (1 - Math.sin(Math.max(0, Math.min(1, A.s / Ltot)) * Math.PI)) * 0.25, dB = 0.35 + (1 - Math.sin(Math.max(0, Math.min(1, B.s / Ltot)) * Math.PI)) * 0.25;
                for (const sd of [-1, 1]) { const a0 = P(A, sd * 1.04, 0.08), b0 = P(B, sd * 1.04, 0.08), a1 = P(A, sd * 1.04, -dA), b1 = P(B, sd * 1.04, -dB); b.quad(a1, b1, b0, a0, finish.fascia, finish.material); b.quad(a0, b0, b1, a1, finish.fascia, finish.material); }
                b.quad(P(A, -1.04, -dA), P(B, -1.04, -dB), P(B, 1.04, -dB), P(A, 1.04, -dA), finish.soffit, finish.material);
            }
            for (const sd of [-1, 1]) {
                const railEdge = main ? podulMare.clearWidth / 2 : W / 2 - .08;
                const rp = samp.map((q) => [q.x + q.nx * sd * railEdge, q.z + q.nz * sd * railEdge]), yOf = (x, z) => { let bi = 0, bd = 1e9; rp.forEach(([px, pz], k) => { const dd = (px - x) ** 2 + (pz - z) ** 2; if (dd < bd) { bd = dd; bi = k; } }); return samp[bi].y; };
                if (walnut) podulDeNuc.railing(b, rp, samp, sd);
                else if (main) podulMare.railing(b, ctx, rp, samp, sd);
                else railing(b, rp, yOf, { h: 1.05, post: 1.2, color: '#1f2a26', r: 0.025 });
                for (let k = 1; k < rp.length; k++) { const [ax, az] = rp[k - 1], [bx, bz] = rp[k]; ctx.collider({ wall: true, ax, az, bx, bz, y0a: samp[k - 1].y - 0.3, y1a: samp[k - 1].y + 1.1, y0b: samp[k].y - 0.3, y1b: samp[k].y + 1.1, x: (ax + bx) / 2, z: (az + bz) / 2, r: Math.hypot(bx - ax, bz - az) / 2 + 0.5 }); }
            }
            const deck = [...samp.map((q) => [q.x + q.nx * (W / 2 - 0.1), q.z + q.nz * (W / 2 - 0.1)]), ...samp.map((q) => [q.x - q.nx * (W / 2 - 0.1), q.z - q.nz * (W / 2 - 0.1)]).reverse()];
            g.addPoly(deck, (x, z) => { let bi = 0, bd = 1e9; samp.forEach((q, k) => { const dd = (q.x - x) ** 2 + (q.z - z) ** 2; if (dd < bd) { bd = dd; bi = k; } }); return samp[bi].y; }, level - 2);
            w._samp = samp;
        }
        ctx.extras.bridges = bridgeInfo;
        const monte = prepareMonteCarlo(ctx, lake, shoreY);
        const bandstand = prepareBandstand(ctx);
        const finishTicketBooth = prepareTicketBooth(ctx);
        // lake edge: a granite kerb (0.45 m coping, a vertical face down into the water, darker below the waterline) on a dark
        // lake bed; a low cast-iron railing on the coping, open at the landing, the bridge heads and paths reaching the shore;
        // weeping willows on the banks, leaning over the water
        if (lake) {
            const n = lake.length, Oc = ringOffset(lake, 0.45), yTop = shoreY + 0.07, yBed = level - 1.25, kerb = new GeoBatch();
            for (let i = 0; i < n; i++) {
                const P0 = lake[i], P1 = lake[(i + 1) % n], O0 = Oc[i], O1 = Oc[(i + 1) % n], V = ([x, z], y) => [x, y, z];
                if (monte?.glazed((P0[0]+P1[0])/2, (P0[1]+P1[1])/2)) continue;
                kerb.quad(V(P0, yTop), V(P1, yTop), V(O1, yTop), V(O0, yTop), '#bdb6a8', 'stone'); kerb.quad(V(O0, yTop), V(O1, yTop), V(P1, yTop), V(P0, yTop), '#bdb6a8', 'stone');
                for (const [ya, yb, c] of [[yTop, level + 0.1, '#a9a294'], [level + 0.1, yBed, '#4c4b40']]) { kerb.quad(V(P0, ya), V(P1, ya), V(P1, yb), V(P0, yb), c, 'stone'); kerb.quad(V(P0, yb), V(P1, yb), V(P1, ya), V(P0, ya), c, 'stone'); }
                kerb.quad(V(O0, yTop), V(O1, yTop), V(O1, shoreY - 0.3), V(O0, shoreY - 0.3), '#a59e90', 'stone'); kerb.quad(V(O0, shoreY - 0.3), V(O1, shoreY - 0.3), V(O1, yTop), V(O0, yTop), '#a59e90', 'stone');
            }
            kerb.flat(lake, yBed, '#2c362d', 'stone');
            ctx.add(kerb.build('cismigiu-lake-kerb', { castShadow: false }));
            ctx.extras.lakeShore = { level, shoreY, kerbTop: yTop };
            // the Debarcader (boat landing, OSM node 473428602): a timber landing stage on piles out from the kerb, with three
            // rowing boats moored along it. Its size and build are estimates.
            if (landing) {
                const q = distPolyline(landing.x, landing.z, [...lake, lake[0]]), [ax, az] = lake[q.i], [bx, bz] = lake[(q.i + 1) % n], el = Math.hypot(bx - ax, bz - az) || 1;
                const ux = (bx - ax) / el, uz = (bz - az) / el; let nx = -uz, nz = ux; if (lakeD(q.cx + nx, q.cz + nz) > 0) { nx = -nx; nz = -nz; } // (n: into the water)
                const st = new GeoBatch(), yD = yTop + 0.02, D = 3.2, Wd = 7, P = (u, v, y) => [q.cx + ux * u + nx * v, y, q.cz + uz * u + nz * v], yaw = Math.atan2(ux, uz);
                for (let k = 0; k < 14; k++) { const u0 = -Wd / 2 + k * Wd / 14 + .02, u1 = u0 + Wd / 14 - .04; const c = k % 3 ? '#8a6a48' : '#7c5d3e'; st.quad(P(u0, -.3, yD), P(u0, D, yD), P(u1, D, yD), P(u1, -.3, yD), c, 'wood'); st.quad(P(u1, -.3, yD), P(u1, D, yD), P(u0, D, yD), P(u0, -.3, yD), c, 'wood'); st.box(...P((u0 + u1) / 2, D / 2 - .15, yD - .12), D + .3, .12, u1 - u0, '#5e4630', 'wood', yaw); }
                for (const u of [-Wd / 2 + .2, 0, Wd / 2 - .2]) for (const v of [1.1, D - .15]) { const [x, , z] = P(u, v, 0); st.cyl(x, level - 1.2, z, .11, yD - level + 1.15, '#4b3a2a', 'wood', 8); }
                st.box(...P(0, D - .08, yD - .22), .16, .2, Wd, '#6b5236', 'wood', yaw);
                for (const u of [-Wd / 2 + .2, Wd / 2 - .2]) { const [x, , z] = P(u, D - .15, 0); st.cyl(x, yD, z, .07, .55, '#3c3026', 'wood', 8); }
                ctx.add(st.build('cismigiu-debarcader'));
                g.addPoly([P(-Wd / 2, -.3, 0), P(Wd / 2, -.3, 0), P(Wd / 2, D, 0), P(-Wd / 2, D, 0)].map(([x, , z]) => [x, z]), yD, level - 2);
                for (let k = 0; k < 3; k++) { const [x, , z] = P(-2.2 + k * 2.2, D + 1.05, 0), m = new THREE.Group(), hull = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), new THREE.MeshStandardMaterial({ color: ['#e8e2d2', '#2f5a7a', '#e8e2d2'][k], roughness: 0.6 })); hull.scale.set(0.75, 0.42, 2.0); m.add(hull);
                    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.06, 0.3), new THREE.MeshStandardMaterial({ color: '#7a5a3c' })); seat.position.y = -0.05; m.add(seat); m.position.set(x, level + .02, z); m.rotation.y = Math.atan2(nx, nz) + (k - 1) * .06; ctx.add(m);
                    ctx.onUpdate((dt, s2) => { m.visible = !winterSeason(s2); m.position.y = level + .02 + Math.sin(s2.t * 1.1 + k) * .02; }); }
            }
            const lw = ringOffset(lake, 0.24); lw.push(lw[0]);
            // the rink's gangway (winter) lands on the kerb at the point of the lake's edge nearest the rink's gate: the railing
            // has a 2.5 m gate there (skate-rink.js closes it with a railing of its own the rest of the year)
            rinkSite = rinkPlace();
            if (rinkSite) { const st = rinkSite.stand, gq = distPolyline(st[0], st[1], [...rinkSite.ring, rinkSite.ring[0]]), k = distPolyline(gq.cx, gq.cz, lw), A = lw[k.i], C = lw[k.i + 1], L = Math.hypot(C[0] - A[0], C[1] - A[1]) || 1, ux = (C[0] - A[0]) / L, uz = (C[1] - A[1]) / L, half = Math.min(1.25, L * k.t - .05, L * (1 - k.t) - .05);
                if (half > .9) { lw.splice(k.i + 1, 0, [k.cx - ux * half, k.cz - uz * half], [k.cx + ux * half, k.cz + uz * half]); rinkSite.shore = { x: k.cx, z: k.cz, ux, uz, y: yTop, level, w: half * 2 }; } }
            const open = (x, z) => (rinkSite?.shore && Math.hypot(x - rinkSite.shore.x, z - rinkSite.shore.z) < rinkSite.shore.w / 2 - .04) || (landing && Math.hypot(x - landing.x, z - landing.z) < 8) || bridges.some((w) => distPolyline(x, z, w.pts).d < 2.6) || shorePaths.some((w) => { const e0 = w.pts[0], e1 = w.pts[w.pts.length - 1]; return [e0, e1].some(([ex, ez]) => Math.hypot(ex - x, ez - z) < 2.2) && distPolyline(x, z, w.pts).d < 1.8; });
            let run = []; const flush = () => { if (run.length >= 2) { railing(b, run, () => yTop, { h: 0.75, post: 2.4, color: '#22292a', r: 0.022 }); for (let i = 1; i < run.length; i++) { const [ax, az] = run[i - 1], [bx, bz] = run[i]; ctx.collider({ wall: true, ax, az, bx, bz, y0a: level - 3, y1a: level + 4, y0b: level - 3, y1b: level + 4, x: (ax + bx) / 2, z: (az + bz) / 2, r: Math.hypot(bx - ax, bz - az) / 2 + 0.5 }); } } run = []; };
            for (let i = 0; i < lw.length; i++) {
                const [x, z] = lw[i];
                if (open(x, z)) { flush(); continue; }
                if (i > 0) {
                    const mx = (x + lw[i-1][0]) / 2, mz = (z + lw[i-1][1]) / 2;
                    if (open(mx,mz) || monte?.glazed(mx,mz)) flush();
                }
                run.push([x,z]);
            }
            flush();
            // willows: about every 14 m of bank, 2.2-3.4 m back from the kerb (their curtains hang out over the water)
            const ends = shorePaths.flatMap(w => [w.pts[0], w.pts[w.pts.length - 1]]), back0 = ringOffset(lake, 1);
            for (let acc = 0, i = 0; i < n; i++) { const [x, z] = lake[i], [x2, z2] = lake[(i + 1) % n]; acc += Math.hypot(x2 - x, z2 - z); if (acc < 14) continue; acc = r() * 4;
                const back = 2.2 + r() * 1.2, tx = x + (back0[i][0] - x) * back, tz = z + (back0[i][1] - z) * back;
                if (lakeD(tx, tz) < 1.8 || bridges.some((w) => distPolyline(tx, tz, w.pts).d < 6) || (landing && Math.hypot(tx - landing.x, tz - landing.z) < 10) || ends.some(([ex2, ez2]) => Math.hypot(ex2 - tx, ez2 - tz) < 4)) continue;
                ctx.trees.push({ x: tx, z: tz, kind: 'willow', willow: true, s: 0.9 + r() * 0.3, c: r.pick(['#9cb457', '#a5bb5e', '#92ad50', '#aac163']) }); }
        }
        // rowing boats (summer) moored at the landing + drifting; in winter the rink is up (OSM ice_rink area)
        const boats = [];
        if (lake) { const bb = polyBox(lake); for (let i = 0; i < 9; i++) { let x = 0, z = 0; for (let k = 0; k < 40; k++) { x = bb.x0 + r() * (bb.x1 - bb.x0); z = bb.z0 + r() * (bb.z1 - bb.z0); if (inPoly(x, z, lake) && distPolyline(x, z, [...lake, lake[0]]).d > 6) break; } const m = new THREE.Group(); const hull = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), new THREE.MeshStandardMaterial({ color: r.pick(['#e8e2d2', '#2f5a7a', '#c8323a', '#e8e2d2']), roughness: 0.6 })); hull.scale.set(0.75, 0.42, 2.0); hull.rotation.x = Math.PI; hull.position.y = 0.05; hull.rotation.x = 0; m.add(hull); const seat = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.06, 0.3), new THREE.MeshStandardMaterial({ color: '#7a5a3c' })); seat.position.y = -0.05; m.add(seat); m.position.set(x, level + 0.02, z); m.rotation.y = r() * 6.28; ctx.add(m); boats.push({ m, a: r() * 6.28, cx: x, cz: z }); }
            ctx.onUpdate((dt, s) => { const winter = winterSeason(s); for (const q of boats) { q.m.visible = !winter; if (winter) continue; q.a += dt * 0.05; const nx = q.cx + Math.cos(q.a) * 5, nz = q.cz + Math.sin(q.a) * 5; if (inPoly(nx, nz, lake)) { q.m.position.x = nx; q.m.position.z = nz; q.m.rotation.y = -q.a; } q.m.position.y = level + 0.02 + Math.sin(s.t * 1.3 + q.a * 3) * 0.03; } }); }
        const rink = osmPoly(d, 'w1508293151');
        // (the rink itself, its boards, skaters and attendant: skate-rink.js, built below once its plaque has a place)
        // the Writers' Rotunda: 12 busts on plinths round a paved circle
        const park = osmPoly(d, 'w16291869'), furniture = park && parkFurniture(d,park);
        const rot = d.pois.find((p) => p.id === 'n473428600') || { x: -162.6, z: 27.1 };
        // (fidelity pass 2026-11-12) OSM maps the twelve busts one by one (nodes 10877381995–10877399406): they stand on a ring
        // of about 21 m radius, not 10.5 m, and the twelfth writer is B. P. Hasdeu (the scene had Delavrancea). Each bust now
        // stands on its mapped node under its mapped name; ring paving and bench places are estimates.
        const rotBusts = (() => { const m = d.pois.filter((q) => q.artwork_type === 'bust' && q.name && Math.hypot(q.x - rot.x, q.z - rot.z) < 34); return m.length === 12 ? m.map((q) => ({ name: q.name, x: q.x, z: q.z })) : WRITERS.map((name, i) => { const a = i / 12 * Math.PI * 2; return { name, x: rot.x + Math.cos(a) * 21, z: rot.z + Math.sin(a) * 21 }; }); })();
        const rotR = rotBusts.reduce((t, q) => t + Math.hypot(q.x - rot.x, q.z - rot.z), 0) / 12;
        { const y = g.heightAt(rot.x, rot.z); ctx.painter.custom((x, T, k) => { const [px, py] = T(rot.x, rot.z); x.fillStyle = '#b8b0a2'; x.beginPath(); x.arc(px, py, (rotR + 3) * k, 0, 7); x.fill(); x.fillStyle = '#6c8a44'; x.beginPath(); x.arc(px, py, (rotR - 4.5) * k, 0, 7); x.fill(); });
            rotBusts.forEach(({ name: nm, x, z }) => { const yaw = Math.atan2(rot.x - x, rot.z - z); b.box(x, y, z, 0.7, 1.75, 0.7, '#d8d4cb', 'stone', yaw); b.box(x, y + 1.75, z, 0.82, 0.1, 0.82, '#e4e0d7', 'stone', yaw); b.sphere(x, y + 2.02, z, 0.42, 0.2, 0.24, '#f1efe9', 'stone', 10, 6); b.cyl(x, y + 2.1, z, 0.08, 0.16, '#f1efe9', 'stone', 8); b.sphere(x, y + 2.42, z, 0.15, 0.19, 0.17, '#f1efe9', 'stone', 10, 8); ctx.circle(x, z, 0.5, 2.8); signs.push({ x: x + Math.sin(yaw) * 0.42, y: y + 1.05, z: z + Math.cos(yaw) * 0.42, yaw, w: 0.78, h: 0.24, text: nm.toUpperCase(), bg: '#d8d4cb', fg: '#2a2a2a', border: false }); });
            const angs = rotBusts.map((q) => Math.atan2(q.z - rot.z, q.x - rot.x)).sort((m, n) => m - n);
            for (let i = 0; i < 12; i++) { const a0 = angs[i], a1 = i < 11 ? angs[i + 1] : angs[0] + Math.PI * 2; if (a1 - a0 < 0.3) continue; const a = (a0 + a1) / 2; furniture?.extra(rot.x + Math.cos(a) * (rotR + 0.6), rot.z + Math.sin(a) * (rotR + 0.6), Math.atan2(-Math.cos(a), -Math.sin(a)), 'rotunda'); } }
        // "La Șahiști": concrete chess tables, players, onlookers
        const ch = d.pois.find((p) => p.id === 'n473428599') || { x: -134.5, z: 78.6 };
        const chessTables = drawChessTables(ctx, b, ch);
        const spectators = { x: ch.x, z: chessTables[4].z + 2.2, r: 2.5 };
        // French Heroes monument, Sissi Stefanidi spring, the pole clock at the Regina Elisabeta gate
        const fh = d.pois.find((p) => p.id === 'n473428601'); if (fh) { const y = g.heightAt(fh.x, fh.z); b.box(fh.x, y, fh.z, 3.2, 1.0, 3.2, '#bdb6a8', 'stone'); b.box(fh.x, y + 1, fh.z, 2.2, 3.2, 1.6, '#d6cfc0', 'stone'); b.sphere(fh.x, y + 4.8, fh.z, 0.55, 0.9, 0.5, '#3f4a3c', 'bronze', 10, 8); ctx.box(fh.x, fh.z, 1.6, 1.6, 0, { y0: y - 1, y1: y + 6 }); }
        const ck = d.pois.find((p) => p.id === 'n10864971740'); if (ck) { const y = g.heightAt(ck.x, ck.z); b.cyl(ck.x, y, ck.z, 0.12, 4.2, '#25332c', 'metal', 8); b.box(ck.x, y + 4.2, ck.z, 0.9, 0.9, 0.9, '#25332c', 'metal'); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, c = clockFace(0.78, { timeZone: 'Europe/Bucharest', ink: '#1d1d1d', ring: '#1d1d1d' }); c.position.set(ck.x + Math.sin(a) * 0.46, y + 4.65, ck.z + Math.cos(a) * 0.46); c.rotation.y = a; ctx.add(c); } signs.push({ x: ck.x, y: y + 5.45, z: ck.z + 0.46, yaw: 0, w: 1.2, h: 0.28, text: 'CIȘMIGIU', bg: '#25332c', fg: '#e8d9a8', border: false }); ctx.circle(ck.x, ck.z, 0.2, 5); }
        // (fidelity pass 2026-11-12) the other mapped busts, statues and memorials of the garden, each at its OSM node with a
        // name plate (stylised volumes; makers are not credited: no sourced text). Each faces the nearest alley.
        { const alleys = d.ways.filter((w) => ['footway', 'path', 'pedestrian'].includes(w.k)), face = (q) => { let m = null; for (const w of alleys) { const c = distPolyline(q.x, q.z, w.pts); if (!m || c.d < m.d) m = c; } return m ? Math.atan2(m.cx - q.x, m.cz - q.z) : 0; };
            const plate = (q, yaw, hy, w = 0.9) => signs.push({ x: q.x + Math.sin(yaw) * 0.36, y: g.heightAt(q.x, q.z) + hy, z: q.z + Math.cos(yaw) * 0.36, yaw, w, h: 0.22, text: q.name.toUpperCase(), bg: '#d8d4cb', fg: '#2a2a2a', border: false });
            for (const q of d.pois) { if (!q.name || rotBusts.some((m) => Math.hypot(m.x - q.x, m.z - q.z) < 0.5) || q.id === 'n473428601') continue; const yaw = face(q);
                if (q.artwork_type === 'bust') { bust(b, ctx, q.x, q.z, yaw, { plinth: 1.8 }); plate(q, yaw, 1.05, 0.6); }
                else if (q.artwork_type === 'statue' || (q.historic === 'memorial' && q.memorial === 'statue')) { standingFigure(b, ctx, q.x, q.z, yaw, q.historic ? { h: 3.4, plinth: 2.6, pw: 1.8 } : { h: 1.9, plinth: 0.8, pw: 1.0, metal: '#e9e6dd', mat: 'stone' }); }
                else if (q.historic === 'memorial' && ['stele', 'war_memorial'].includes(q.memorial)) { const y = g.heightAt(q.x, q.z); b.box(q.x, y, q.z, 1.6, 0.3, 1.0, '#bdb6a8', 'stone', yaw); b.box(q.x, y + 0.3, q.z, 1.1, 2.3, 0.5, '#d6cfc0', 'stone', yaw); ctx.box(q.x, q.z, 0.8, 0.5, yaw, { y0: y - 1, y1: y + 2.8 }); plate({ ...q, x: q.x - Math.sin(yaw) * 0.1, z: q.z - Math.cos(yaw) * 0.1 }, yaw, 1.5, 0.9); }
                else if (q.amenity === 'fountain') { const y = g.heightAt(q.x, q.z); b.box(q.x, y, q.z, 1.8, 0.5, 1.2, '#bdb6a8', 'stone', yaw); b.box(q.x - Math.sin(yaw) * 0.35, y + 0.5, q.z - Math.cos(yaw) * 0.35, 1.5, 1.5, 0.45, '#d6cfc0', 'stone', yaw); b.box(q.x + Math.sin(yaw) * 0.2, y + 0.5, q.z + Math.cos(yaw) * 0.2, 1.0, 0.06, 0.5, '#4d6a70', 'water', yaw); ctx.box(q.x, q.z, 0.9, 0.6, yaw, { y0: y - 1, y1: y + 2 }); plate(q, yaw, 1.7, 1.2); } }
        }
        const matOverrides = b.parts.has('mare-setts') ? { 'mare-setts': podulMare.paving() } : {};
        ctx.add(b.build('cismigiu', { matOverrides }));
        const SA = signAtlas(signs, { name: 'cismigiu-signs', night: 0.3 }); if (SA) ctx.add(SA);
        // ground, dense old trees, lamps, benches (OSM benches + rows along the lake)
        ctx.terrainOpts = { bg: '#6a8444', bgMask: 'grass', innerPx: 2048, innerStep: 2, outerStep: 16, outerPad: 600, cutouts: lake ? [lake] : [] };
        ctx.roadOpts = { pad: 90, look: { cell: 96 } }; // (street geometry only near the park: the canopy leaves little of the triangle budget)
        ctx.roadOpts.detailWays = new Set(domnitaWays);
        // The shared backdrop still owns bins, other furniture and seats
        // outside the garden. Only park benches use the row layout below.
        const finishEforie = prepareEforie(ctx);
        const finishSplai = prepareSplai(ctx);
        const finishRadisson = prepareRadissonCourt(ctx);
        const finishChapel = prepareCalvineum(ctx);
        const finishSchitu = prepareSchituCourt(ctx);
        const west = prepareWestApartments(ctx);
        const finishResidence = prepareParkResidence(ctx);
        const finishBrezoianu = prepareBrezoianuPark(ctx);
        const finishBrezoianuCourt = prepareBrezoianuCourt(ctx);
        const finishCobalcescu = prepareCobalcescu(ctx);
        guardBlocEightRoof(ctx);
        const finishCretulescuChurch = prepareCretulescuChurch(ctx);
        const finishDona = prepareDonaWing(ctx);
        const finishCityHall = prepareCityHall(ctx);
        const finishCretulescu = prepareCretulescu(ctx);
        const courts = prepareCourts(ctx);
        if (furniture) ctx.data = furniture.backdrop;
        try {
            ctx.data = veneziaBackdrop(kogalniceanuBackdrop(ctx.data));
            if (courts) ctx.data = courts.backdrop(ctx.data);
            bucBackdrop(ctx, { wallOpenings:west?.openings, lampStyle: 'lantern', lampColor: '#22262a', lampH: 4.2, lampPad: 5, treeLod: { cap: 1800, near: 55, max: 165 }, lampOpts: { spacing: 26, kinds: ['footway', 'path', 'pedestrian'] }, streetTreeOpts: { kinds: ['secondary', 'tertiary'], prob: 0.6 }, areaTreeOpts: { kinds: ['wood', 'forest', 'park'], density: 1 / 140, conifer: 0.08 } });
        } finally { ctx.data = d; }
        centralFronts(ctx);
        domnitaAnastasia(ctx);
        finishEforie?.();
        finishSplai?.();
        finishRadisson?.();
        finishChapel?.();
        monte?.finish();
        bandstand?.finish();
        finishTicketBooth?.();
        finishSchitu?.();
        west?.finish();
        finishResidence?.();
        finishBrezoianu?.();
        finishBrezoianuCourt?.();
        finishCobalcescu?.();
        cretulescuArcade(ctx);
        finishCretulescuChurch?.();
        finishDona?.();
        finishCityHall?.();
        finishCretulescu?.();
        addStirbei(ctx);
        addKogalniceanu(ctx);
        addVenezia(ctx);
        addEliade(ctx);
        addPoiana(ctx);
        addConservatory(ctx);
        addElisabeta(ctx);
        courts?.finish();
        apaNovaFront(ctx);
        if (furniture) {
            // Only add the estimated lakeside seats on dry land with the
            // entire bench clear of paved paths, kerbs and mapped furniture.
            if (lake) {
                const line = offsetPolyline([...lake, lake[0]], polyArea(lake)>0 ? -4.2 : 4.2);
                for (let i=3; i<line.length; i+=9) {
                    const [x,z] = line[i], [u,v] = line[i-1];
                    if (monte?.contains(x,z)) continue;
                    if (Math.hypot(x-ch.x,z-ch.z)<8 || lakeD(x,z)<1.4 || swanWater(x,z)) continue;
                    furniture.extra(x,z,Math.atan2(u-x,v-z)+Math.PI/2,'lake');
                }
            }
            const batch = new GeoBatch();
            drawParkSeats(ctx,batch,furniture.seats);
            ctx.add(batch.build('cismigiu-benches'));
            ctx.extras.parkFurniture = { seats:furniture.seats, bins:furniture.bins, summary:furniture.summary };
        }
        // (round 2, 2026-11-12) The garden's front on Bd. Regina Elisabeta is closed by a green iron railing on a low
        // stone base, with the trees right behind it (Street View from Bd. Regina Elisabeta 59, looking east). OSM maps
        // only its three pieces round the gate recess (ways 1478446281 / 1478446287 / 1478446288, fence_type=metal);
        // the two straight stretches follow the mapped park outline (way 16291869) from the school's corner to the
        // recess and from the recess to the east corner: a documented Street View exception, heights estimated.
        // The lawns ran open to the kerb. The other sides were not seen and stay open.
        if (park) { const fb = new GeoBatch(), runs = [], pc = (x, z) => park.find(([px, pz]) => Math.hypot(px - x, pz - z) < 2.5);
            for (const id of ['w1478446281', 'w1478446287', 'w1478446288']) { const w = d.ways.find((q) => q.id === id || q.id === id + '_b'); if (w?.pts.length > 1) runs.push({ id, pts: w.pts }); }
            const a0 = pc(-40.4, 252.2), a1 = pc(30.7, 252.3), e0 = pc(56.1, 251.6), e1 = pc(165, 249); if (a0 && a1) runs.push({ id: 'w16291869 (west of the gate)', pts: [a0, a1] }); if (e0 && e1) runs.push({ id: 'w16291869 (east of the gate)', pts: [e0, e1] });
            let fm = {}; for (const q of runs) fm = { ...fm, ...palisade(ctx, fb, q.pts, { h: 1.45, plinth: 0.45, post: 2.6, plinthCol: '#c2bbad', postCol: '#24402c', colour: '#3f6a48' }) };
            if (runs.length) { ctx.add(fb.build('cismigiu-front-railing', { matOverrides: fm })); ctx.extras.frontRailing = runs.map((q) => q.id); } }
        // (owner, 2026-11-11, spot pass: plain grey path strips, one flat green) Lawns mottled in greens and straw; the alleys
        // redrawn by their mapped surface (asphalt, paving stones, setts) with a stone kerb, at estimated widths (untagged in
        // OSM: asphalt 3 m, paving 2.6 m, setts 2.4 m); low green hoop borders along the lawn edges, as in Bucharest parks.
        if (park) {
            const pr = rng(77), pb = polyBox(park);
            ctx.painter.custom((x, T, k, isMask) => { if (isMask) return; x.save(); x.beginPath(); park.forEach(([wx, wz], i) => { const [px, py] = T(wx, wz); if (i) x.lineTo(px, py); else x.moveTo(px, py); }); x.closePath(); x.clip();
                for (let i = 0; i < 2600; i++) { const wx = pb.x0 + pr() * (pb.x1 - pb.x0), wz = pb.z0 + pr() * (pb.z1 - pb.z0), [px, py] = T(wx, wz), rr = (2 + pr() * 7) * k;
                    x.fillStyle = pr() < 0.55 ? `rgba(48,74,30,${0.05 + pr() * 0.07})` : pr() < 0.6 ? `rgba(150,150,80,${0.05 + pr() * 0.06})` : `rgba(110,140,60,${0.05 + pr() * 0.06})`; x.beginPath(); x.ellipse(px, py, rr, rr * (0.5 + pr() * 0.5), pr() * 3, 0, 7); x.fill(); }
                x.restore(); });
            const parkWays = furniture.ways, look = parkPathLook;
            if (bikeDock) {
                // The flush rectangular pad meets the alley without a stone lip.
                const [a,b,c,d] = bikeDock.pad, mid = (p,q) => [(p[0]+q[0])/2,(p[1]+q[1])/2];
                ctx.painter.line([mid(a,d),mid(b,c)], Math.hypot(a[0]-d[0],a[1]-d[1]), '#aaa497', 'slab', { path: true, cap: 'butt' });
            }
            for (const w of parkWays) {
                const { W, c, m, border } = look(w);
                ctx.painter.line(w.pts, W, c, m, { path: true, border });
            }
            // hoop borders: a strip of overlapping low hoops (alpha-tested), 0.45 m off the kerb, broken where another alley,
            // a bridge or the lake comes close
            const hoopTex = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d'); x.clearRect(0, 0, 256, 64); x.strokeStyle = '#ffffff'; x.lineWidth = 3.2;
                for (let i = -1; i < 9; i++) { x.beginPath(); x.arc(i * 32 + 16, 64, 30, Math.PI, 2 * Math.PI); x.stroke(); }
                const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; })();
            const hoopMat = new THREE.MeshStandardMaterial({ map: hoopTex, color: '#2e4a34', alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.6, metalness: 0.3 });
            const segs = new Map(), cell = 8, key = (i, j) => i + ',' + j;
            for (const w of d.ways) { if (!['footway', 'path', 'pedestrian', 'cycleway', 'service', 'steps'].includes(w.k)) continue; const hw = (w.k === 'footway' || w.k === 'path' || w.k === 'pedestrian' ? look(w).W : 4) / 2;
                for (let i = 1; i < w.pts.length; i++) { const a = w.pts[i - 1], c2 = w.pts[i]; for (let ci = Math.floor(Math.min(a[0], c2[0]) / cell) - 1; ci <= Math.floor(Math.max(a[0], c2[0]) / cell) + 1; ci++) for (let cj = Math.floor(Math.min(a[1], c2[1]) / cell) - 1; cj <= Math.floor(Math.max(a[1], c2[1]) / cell) + 1; cj++) { const k2 = key(ci, cj); if (!segs.has(k2)) segs.set(k2, []); segs.get(k2).push([a, c2, hw, w]); } } }
            const clearOf = (x, z, own) => { for (const [a, c2, hw, w] of segs.get(key(Math.floor(x / cell), Math.floor(z / cell))) || []) { if (w === own) continue; const ex = c2[0] - a[0], ez = c2[1] - a[1], l2 = ex * ex + ez * ez || 1, t = Math.max(0, Math.min(1, ((x - a[0]) * ex + (z - a[1]) * ez) / l2)); if (Math.hypot(x - a[0] - ex * t, z - a[1] - ez * t) < hw + 0.6) return false; } return true; };
            const hb = new GeoBatch(); let hoopM = 0;
            for (const w of parkWays) { if (w.surface === 'dirt') continue; const off = look(w).W / 2 + 0.18 + 0.45;
                for (const sd of [-1, 1]) { const line = offsetPolyline(w.pts, sd * off); let run = [];
                    const flush = () => { for (let i = 1; i < run.length; i++) { const [ax, az] = run[i - 1], [bx, bz] = run[i], l = Math.hypot(bx - ax, bz - az), ya = g.heightAt(ax, az), yb = g.heightAt(bx, bz); hoopM += l; hb.quad([ax, ya, az], [bx, yb, bz], [bx, yb + 0.32, bz], [ax, ya + 0.32, az], '#ffffff', 'hoop', [0, 0, l / 0.5, 0, l / 0.5, 1, 0, 1]); } run = []; };
                    for (let i = 1; i < line.length; i++) { const [ax, az] = line[i - 1], [bx, bz] = line[i], l = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(l / 1)); for (let q = (i === 1 ? 0 : 1); q <= n; q++) { const x = ax + (bx - ax) * q / n, z = az + (bz - az) * q / n;
                        const ok = inPoly(x, z, park) && clearOf(x, z, w) && !furniture.blockedHoop(x,z) && !(lakeD && lakeD(x, z) < 1.5) && !bridges.some((bw) => distPolyline(x, z, bw.pts).d < 4) && !(bikeDock && Math.hypot(x - bikeDock.x, z - bikeDock.z) < 4.6);
                        // Leave an opening from the alley to the chess tables.
                        const entrance = w.id === 'w39517732' && sd > 0 && Math.hypot(x - ch.x, z - ch.z) < 5.5;
                        if (ok && !entrance && !monte?.contains(x,z) && !bandstand?.hasApron(x,z)) run.push([x, z]); else flush(); } }
                    flush(); } }
            if (hoopM) { ctx.add(hb.build('cismigiu-hoop-borders', { castShadow: false, matOverrides: { hoop: hoopMat } })); ctx.extras.hoopBordersM = Math.round(hoopM); }
        }
        if (park) { for (const w of d.ways) { if (!['footway', 'path'].includes(w.k) || !w.pts.some(([x, z]) => inPoly(x, z, park))) continue; for (let i = 1; i < w.pts.length; i++) { const [ax, az] = w.pts[i - 1], [bx, bz] = w.pts[i], L = Math.hypot(bx - ax, bz - az); if (L < 1) continue; const nx = -(bz - az) / L, nz = (bx - ax) / L; for (let t = r() * 10; t < L; t += 9 + r() * 5) for (const sd of [-1, 1]) { if (r() < 0.35) continue; const x = ax + (bx - ax) * t / L + nx * sd * (3.6 + r() * 2), z = az + (bz - az) * t / L + nz * sd * (3.6 + r() * 2); if (lake && (inPoly(x, z, lake) || distPolyline(x, z, [...lake, lake[0]]).d < 2.5)) continue; if (Math.hypot(x - rot.x, z - rot.z) < rotR + 4 || Math.hypot(x - ch.x, z - ch.z) < 7) continue; ctx.trees.push({ x, z, kind: r() < 0.08 ? 'con' : 'broad', s: 1.2 + r() * 0.6 }); } } } }
        ctx.trees = ctx.trees.filter((t) => !(lake && inPoly(t.x, t.z, lake)) && !swanWater(t.x, t.z));
        // keep the alleys clear (no trunks on the paths) and the postcard view along the lake open
        const paths = d.ways.filter((w) => ['footway', 'path', 'pedestrian', 'cycleway', 'service'].includes(w.k));
        ctx.trees = ctx.trees.filter((t) => !paths.some((w) => distPolyline(t.x, t.z, w.pts).d < 2.6));
        if (bikeDock) ctx.trees = ctx.trees.filter((t) => Math.hypot(t.x - bikeDock.x, t.z - bikeDock.z) > 4.5);
        // (and none of these inferred trees where the rink's rental hut stands: 2.55 m from the stand towards the ice, skate-rink.js)
        if (rinkSite) { const st = rinkSite.stand, gq = distPolyline(st[0], st[1], [...rinkSite.ring, rinkSite.ring[0]]), gl = Math.hypot(gq.cx - st[0], gq.cz - st[1]) || 1, hx = st[0] + (gq.cx - st[0]) / gl * 2.55, hz = st[1] + (gq.cz - st[1]) / gl * 2.55; ctx.trees = ctx.trees.filter((t) => Math.hypot(t.x - hx, t.z - hz) > 3.4); }
        const ic = sp.photo.iconic; let shore = { x: ic.x, z: ic.z };
        if (lake) { const q = distPolyline(ic.x, ic.z, [...lake, lake[0]]), [lx, lz] = centroid(lake), inside = inPoly(ic.x, ic.z, lake); const ox = q.cx - lx, oz = q.cz - lz, L = Math.hypot(ox, oz) || 1; shore = { x: q.cx + ox / L * 3.2, z: q.cz + oz / L * 3.2 }; void inside; }
        const view = (t) => { const a = (320 * Math.PI) / 180, fx = Math.sin(a), fz = -Math.cos(a), u = (t.x - shore.x) * fx + (t.z - shore.z) * fz; if (u < -3 || u > 120) return true; const v = Math.abs((t.x - shore.x) * fz - (t.z - shore.z) * fx); return v > 3 + u * 0.18; };
        ctx.trees = ctx.trees.filter(view);
        ctx.extras.shore = shore;
        if (furniture) {
            ctx.trees = ctx.trees.filter(t => !furniture.blockedTree(t,spectators) ||
                d.trees.some(([x,z]) => t.x===x && t.z===z));
            // At forks generated lamps can land on adjacent walks or in
            // the trees beside the tables. Keep mapped and bridge lights.
            const chessTrees = ctx.trees.filter(t => Math.hypot(t.x-ch.x,t.z-ch.z)<10);
            ctx.lampPoints = ctx.lampPoints.filter(p => p.noPost || !inPoly(p.x,p.z,park) ||
                d.furniture.street_lamp.some(([x,z]) => p.x===x && p.z===z) ||
                (!furniture.blockedPost(p.x,p.z) && !chessTrees.some(t=>Math.hypot(t.x-p.x,t.z-p.z)<.55)));
        }
        monte?.clearInferredProps();
        bandstand?.clearInferredProps();
        // plaques, fun, postcard
        const PL = sp.plaques;
        if (ck) ctx.plaque(PL[0], ck.x + 3, ck.z - 3, Math.PI, { style: 'park', credit: 'Laid out by Wilhelm Mayer (from 1847), completed by Franz Harrer.' });
        ctx.plaque(PL[1], -110.4 + 2.5, -11.4 + 1.5, 0, { style: 'park' });
        // (round 3, 2026-11-13) the rink (OSM w1508293151) is laid on the lake itself: 18 m west of its centre the plaque
        // stood in the water (terrain −1.97 m, no walk surface). It now stands on the nearest mapped lakeside alley,
        // off the kerb, facing the rink.
        if (rink) { const [rx, rz] = centroid(rink), best = rinkSite?.best || rinkPlace()?.best || null;
            const px = best ? best.x : rx - 18, pz = best ? best.z : rz; ctx.plaque(PL[2], px, pz, Math.atan2(rx - px, rz - pz) + Math.PI, { style: 'park' }); ctx.extras.rinkPlaque = { x: +px.toFixed(1), z: +pz.toFixed(1), onAlley: !!best };
            // winter: skating on the mapped rink (laid on the frozen lake, a little above the water sheet). The attendant
            // stands on the same alley, 2.4 m along it from the plaque.
            if (best && lakeD) { const cand = (rinkSite || rinkPlace()).stand;
                const rinkApi = skateRink(ctx, { ring: rink, y: level + .07, stand: { x: cand[0], z: cand[1] }, shore: rinkSite?.shore || null, winter: winterSeason, source: 'w1508293151',
                    onDone: s => bucActivity(s, 'cismigiu', 'skating', '⛸ Three laps on Patinoarul Cișmigiu', 'Three clean laps with the other skaters, in a pair of 42s.') });
                ctx.extras.skating = rinkApi;
                ctx.interactables.push({ kind: 'skating', x: cand[0], z: cand[1], source: 'w1508293151', r: 2.4, label: 'Skate on Patinoarul Cișmigiu (winter)', tourActivityIds: ['skating'], tourAvailable: winterSeason, cond: () => !rinkApi.active(), use: s => rinkApi.start(s) });
                // (the same at the gate, for whoever walked down the gangway first)
                if (rinkApi.gangway) ctx.interactables.push({ kind: 'skating', x: rinkApi.gangway.landing.x, z: rinkApi.gangway.landing.z, source: 'w1508293151', r: 1.8, label: 'Step onto the ice (winter)', cond: s => winterSeason(s) && !rinkApi.active(), use: s => rinkApi.start(s) }); } }
        ctx.plaque(PL[3], rot.x + rotR + 4.5, rot.z + 2, Math.PI / 2, { style: 'bronze', credit: 'Writers\' Rotunda (1943); busts by several sculptors.' });
        ctx.plaque(PL[4], -40, 40, Math.PI / 2, { style: 'park' });
        { const {x,z,y}=chessTables[4];chessPuzzle(ctx,{x,z,y:y+.8,source:ch.id,onDone:s=>bucActivity(s,'cismigiu','chess-problem','♟️ Mat în două','You solved the regular\'s problem before his clock ran out and won the bet at La Șahiști.'),onGame:s=>bucActivity(s,'cismigiu','chess-game','♟️ O partidă la La Șahiști','You played the regular a whole game of chess and did not lose.')}); }
        { const {x,z,y}=chessTables[2];backgammonGame(ctx,{x,z,y:y+.8,source:ch.id,onDone:s=>bucActivity(s,'cismigiu','backgammon','🎲 A match at La Șahiști','You bore off all fifteen checkers and beat Doru, a park regular.')}); }
        if (bikeDock) { ctx.extras.bikeRental = addBikeRental(ctx, { x: bikeDock.x, z: bikeDock.z, heading: bikeDock.heading, n: bikeDock.n, name: 'Cișmigiu bike stand', colour: '#2f8f46' }); ctx.extras.bikeRentalSource = { sourced: false, estimatedLayout: true, x: bikeDock.x, z: bikeDock.z, displayedBikes: bikeDock.n }; }
        // activity: the boatman's errand from the landing to Podul Mare and back (the rink replaces the boats in winter)
        if (lake) {
            const loop = landing && shortWaterRoute(lake, landing, { avoid: (x, z) => bridges.some(w => distPolyline(x, z, w.pts).d < 4) });
            const rb = new THREE.Group(); { const hull = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#e8e2d2', roughness: 0.6 })); hull.scale.set(0.75, 0.42, 2.0); rb.add(hull); const seat = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.06, 0.3), new THREE.MeshStandardMaterial({ color: '#7a5a3c' })); seat.position.y = -0.05; rb.add(seat); }
            if (loop) {
                // The real Debarcader POI is the shore access, not the former
                // invented trigger 250 m away. Only a short, validated course
                // near this landing is used; all of the lake remains scenery.
                ctx.add(rb);
                // (owner, 2026-11-15: "the boat rowing is dumb", "wasd to control, go anywhere, exit anytime") a boat you steer
                // over the whole lake (free-boat.js), clear of the bridges, E to go ashore. The goal is the boatman's errand:
                // row to the mapped Podul Mare (way 80943960, outline 1447243273) and back to the Debarcader. Nothing marks
                // the two places on the water: the panel names the next one, how far it is and which way it lies.
                const approach = dryLanding(lake, landing), bigBridge = bridges.find((w) => bridgeInfo.some((q) => q.way === w.id && q.name === 'Podul Mare'));
                // the boatman (fictional) stands on the bank beside the landing, facing whoever walks up
                const man = (() => { const q = distPolyline(approach.x, approach.z, [...lake, lake[0]]), [ax, az] = lake[q.i], [bx, bz] = lake[(q.i + 1) % lake.length], l = Math.hypot(bx - ax, bz - az) || 1; let best = null;
                    for (const sd of [1, -1]) for (const u of [1.7, 2.3, 3]) { const x = approach.x + (bx - ax) / l * u * sd, z = approach.z + (bz - az) / l * u * sd; if (!best && lakeD(x, z) > 1.2) best = { x, z }; }
                    return best || { x: approach.x + 1.7, z: approach.z }; })();
                const boatman = castPeople(ctx, [{ x: man.x, y: g.heightAt(man.x, man.z), z: man.z, yaw: yawToward(man, approach), pose: 'stand', dress: { top: '#2f4f6a', bottom: '#3a3a36', skin: '#c99f7d', hair: '#8d8a84', acc: '#e8e2d2', flags: 4 } }], { name: 'cismigiu-boatman-fictional' });
                const voice = createVoice(), MAN = {}, mouth = boatman.mouth(0), shout = (s, line) => { voice.onLine = panelLine(ctx.extras.participation?.run); voice.say(s, MAN, mouth, line, { now: true }); };
                ctx.onUpdate((dt, s) => { voice.update(dt, s); const on = !winterSeason(s); if (boatman.object.visible !== on) boatman.object.visible = on; });
                const ride = freeBoat(ctx, rb, { poly: lake, y: level + .02, home: { x: loop[0][0], z: loop[0][1] }, approach, reach: 220, speed: 2,
                    avoid: (x, z) => bridges.some(w => distPolyline(x, z, w.pts).d < 4), title: '🚣 The boatman\'s errand',
                    errand: {
                        help: 'The errand: row to Podul Mare and back to the landing; the panel says how far and which way. Mind the bank and the other boats. ',
                        gates(water, start) { const cells = reachableWater(water, start, { reach: 220 }); let best = null; if (!bigBridge) return [];
                            for (const [x, z] of cells) { const dd = distPolyline(x, z, bigBridge.pts).d; if (!best || dd < best.d) best = { d: dd, x, z }; }
                            return best ? [{ x: best.x, z: best.z, r: 7, name: 'Podul Mare' }, { x: start.x, z: start.z, r: 5, name: 'Debarcader' }] : []; },
                        hazards: () => boats.filter((q) => q.m.visible).map((q) => ({ x: q.m.position.x, z: q.m.position.z, r: 1.3 })),
                        onStart: (s) => shout(s, BOAT_LINES.errand),
                        onGate: (s, i, last) => shout(s, last ? BOAT_LINES.done : BOAT_LINES.bridge),
                        onBump: (s, kind) => shout(s, BOAT_LINES[kind]),
                    },
                    onDone: s => bucActivity(s, 'cismigiu', 'rowboat', '🚣 To Podul Mare and back', 'You rowed the boatman\'s errand on Lake Cișmigiu and brought the boat back whole. Row on, or E to go ashore.') });
                // (owner, 2026-11-12: "row a boat seems to never work") The gate used to need a calendar month of April to
                // October as well, so from November to March the landing only ever answered "Boats are seasonal". It now
                // follows the season the game shows: closed only in winter.
                const inSeason = s => !winterSeason(s);
                ctx.extras.rowboat = { ride, path: loop, source: landing.id, landing, approach, boatman: { fictional: true, ...man }, bridge: bigBridge?.id || null };
                ctx.interactables.push({ kind: 'rowboat', x: approach.x, z: approach.z, source: landing.id, r: 3, label: 'Row the boatman\'s errand to Podul Mare (warm season)', tourActivityIds: ['rowboat'], tourAvailable: inSeason, cond: () => !ride.active(), use: s => { if (!inSeason(s)) { s.ui.toast('🚣 No boats in winter', 'The boats are put away for the winter: the rink is up on the lake instead.'); return; } ride.start(s); } });
            }
        }
        ctx.challenge('cismigiu', { x: ctx.extras.shore.x, z: ctx.extras.shore.z, r: 12, tol: 30 });
        // crowd
        // (round 4) the mapped walls, fences and hedges this scene does not draw itself (buc-barriers.js)
        osmBarriers(ctx, { skip: ['w1478446281', 'w1478446287', 'w1478446288'] });
        // (round 4) mapped unnamed waterfalls, viewpoints and playgrounds (buc-places.js)
        osmPlaces(ctx);
        ctx.crowdCfg = {
            personas: { local_elder: 3.5, local_young: 3, local_parent: 2, kid: 1.4, tourist_fr: 1, tourist_it: 1 },
            walkers: 40, paths: ctx.footLines(),
            groups: [
                ...chessTables.slice(0, 4).filter((_,i)=>i!==2).flatMap(({ x, z, y }) => [-1, 1].map(s => ({
                    x: x + s * 0.95, z, y, r: 0, n: 1, act: 'sit', fixedYaw: true,
                    yaw: -s * Math.PI / 2, personas: ['local_elder'],
                }))),
                { ...spectators, n: 6, act: 'watch', look: [ch.x, ch.z], personas: ['local_elder', 'local_elder', 'local_young'] },
                { x: rot.x + 6, z: rot.z - 5, r: 3, n: 4, act: 'photo', look: [rot.x, rot.z], personas: ['tourist_fr', 'tourist_it', 'local_young'] },
                { x: -40, z: 30, r: 3, n: 5, act: 'watch', look: [-60, 20], personas: ['kid', 'local_parent'] },
                { x: -10, z: 120, r: 0.3, n: 1, act: 'watch', personas: ['vendor'] },
            ],
        };
        ctx.sound('birds', -60, 0, 160, 1); ctx.sound('water', -60, 20, 70, 0.4); ctx.sound('crowd', ch.x, ch.z, 25, 0.5); ctx.sound('traffic', 30, 230, 120, 0.6); ctx.sound('crows', -100, -100, 160, 0.5);
        // spawn on the lakeside alley nearest the postcard point, facing along it (the direction closest to the 320° view)
        { const sh = ctx.extras.shore; let best = null; for (const w of d.ways) { if (!['footway', 'path', 'pedestrian'].includes(w.k) || w.bridge) continue; const q = distPolyline(sh.x, sh.z, w.pts); if (q.d > 4 && (!best || q.d < best.q.d)) best = { q, w }; }
            if (best) { const [ax, az] = best.w.pts[best.q.i], [bx, bz] = best.w.pts[best.q.i + 1]; let br = Math.atan2(bx - ax, -(bz - az)) * 180 / Math.PI; const df = (a) => Math.abs(((a - 320) % 360 + 540) % 360 - 180); if (df(br + 180) < df(br)) br += 180; ctx.spawns['cismigiu'] = { x: best.q.cx, z: best.q.cz, heading: headingFromBearing(br) }; }
            else ctx.spawns['cismigiu'] = { x: sh.x + 4, z: sh.z + 5, heading: headingFromBearing(320) }; }
    },
};
