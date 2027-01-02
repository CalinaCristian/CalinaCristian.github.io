// ============================================================================
//  Dealul Arsenalului (Bucharest): the Palace of the Parliament seen from
//  Piața Constituției (spot `palace-parliament`), with the People's Salvation
//  Cathedral on its piazza behind it as part of the scene (its own area record
//  in the scene data: extent, crowd lines; not a visit).
//
//  Palace (Anca Petrescu & team, 1984–97): modelled from the OSM building and
//  its parts (outer wings 29 m, tier ring 58 m, central block 86 m; rel 2230391,
//  ways 283976783 / 232360843) — main front to the EAST on the Bd. Unirii axis:
//  arcaded rusticated base, tiers of arched windows between paired pilasters,
//  balustraded terraces, the central portico with the balcony, terraced front
//  gardens with retaining walls, conical thujas and the flower parterre, three
//  flags (EU · RO · NATO). Romania has no freedom of panorama: everything is
//  modelled (canvas façade tiles drawn procedurally), no photo textures.
//  Square: granite setts used as a car park, the curved 9-storey ministry blocks
//  (arcaded ground floor, loggia top storey), the first Bd. Unirii fountains,
//  the "București 1459" clock, boulevard candelabras. Cathedral: landmarks.js
//  model (bCathedral, read-only import) on its granite piazza; Calea 13
//  Septembrie blocks behind.
// ============================================================================
import * as THREE from '../../../vendor/three.module.min.js';
import { photoHunt } from '../photo-hunt.js';
import { compileRaceCourse } from '../race-course.js';
import { runnersRace } from '../runners-race.js';
import { addBikeRental } from '../bike.js';
import { addChristmasMarket } from './palace-xmas.js';
import { addPalaceQuiz } from './palace-quiz.js';
import { prepareAntim } from './antim.js';
import { prepareVigilentei } from './vigilentei.js';
import { prepareBloc110 } from './bloc-110.js';
import { prepareScoala128 } from './scoala-128.js';
import { palaceTrafficLanes } from './palace-traffic.js';
import { GeoBatch, M, rng, headingFromBearing, centroid, polyBox, inPoly, offsetPolyline, distPolyline, canvas, canvasTexture, fitDraw, obb } from '../kit.js';
import { spotWallColour } from '../wall-review.js';
import { clockFace } from '../props.js';
import { bucBackdrop, classicFacade, classicWalls, balustrade, balustradeMaterial, flagpole, palisade, hedge, osmPoly, placeLandmark, bucActivity, signAtlas } from '../buc.js';
import { addTraffic } from '../cars.js';
import { mappedTreeSizes, alleyHedges, poiSigns } from '../buc-streetscape.js';
import { stoneWall } from './buc-walls.js';
import { izvorHotel } from './izvor-hotel.js';
import { prepareArena } from './arena-centrala.js';
import { preparePorticoes } from './cathedral-porticoes.js';
import { prepareVeterinaryCampus } from './veterinary-campus.js';
import { prepareIzvorGarage } from './izvor-garage.js';
import { prepareVanatori } from './vanatori-lot.js';
import { veterinaryRoofData } from './veterinary-roofs.js';
import { addIzvorInstitute } from './izvor-institute.js';
import { addAntimElevations } from './antim-elevations.js';
import { addSabinelor } from './sabinelor.js';
import { addLuceafarului } from './luceafarului.js';
import { addSabinelorEight } from './sabinelor-eight.js';
import { prepareSabinelorStreet } from './sabinelor-street.js';
import { prepareGheorghieni } from './gheorghieni.js';
import { addJustitieiGarden } from './justitiei-garden.js';
import { addIunieGarage } from './iunie-garage.js';
import { addReginaService } from './regina-service.js';
import { gemenii } from './gemenii.js';
import { farCanopy } from './buc-green.js';
import { osmBarriers } from '../buc-barriers.js';

// The gates of the grounds' wall (OSM way 94522653, barrier=wall): its thirteen nodes tagged barrier=gate, [node id, lat, lon]
// (live OSM, 2026-11-12). Gate width and build are not mapped.
const WALL_GATES = [[11503769707, 44.430371, 26.0861948], [1886695700, 44.4303402, 26.0865609], [1886695710, 44.4301784, 26.088756], [1886699982, 44.4299907, 26.0908054],
    [1886699986, 44.4247383, 26.0903566], [11503769687, 44.4247592, 26.0887471], [1886701044, 44.4248567, 26.0871692], [10847065657, 44.4249416, 26.0856521], [11503769681, 44.4254877, 26.0785811],
    [7580904584, 44.4267804, 26.0790983], [11503769702, 44.4280699, 26.0796012], [6242510588, 44.4289689, 26.0804165], [6242510591, 44.4294385, 26.0816726]];

// Daylit ivory wall and lighter projecting courses, Commons Palace București 23 BG.
const CREAM = '#e9dfc9', CREAM2 = '#f0e8d8', ROOF = '#bdb6a7';
/** x of a roughly N–S polyline at z (null outside its z range) */
function xAtZ(pts, z) { for (let i = 1; i < pts.length; i++) { const [ax, az] = pts[i - 1], [bx, bz] = pts[i]; if ((az - z) * (bz - z) <= 0 && az !== bz) return ax + (bx - ax) * (z - az) / (bz - az); } return null; }
/** closed polygon grown outward by d metres */
function grow(poly, d) { const cw = poly.reduce((s, p, i) => { const q = poly[(i + 1) % poly.length]; return s + (q[0] - p[0]) * (q[1] + p[1]); }, 0) > 0; const o = offsetPolyline([...poly, poly[0], poly[1]], cw ? -d : d); return o.slice(1, poly.length + 1); }

function palaceGround(ctx) {
    const d = ctx.data, g = ctx.ground;
    const wall = d.ways.find((w) => w.id === 'w94522653_b')?.pts || [];
    const front = wall.filter(([x, z]) => x > -30 && Math.abs(z) < 300);
    const ret = (id, fb) => d.ways.find((w) => w.id === id)?.pts || [[fb, -300], [fb, 300]];
    const w89 = ret('w1444650053', -89), w49 = ret('w1444650060', -49), w13 = ret('w1444650056', -13);
    // (fidelity pass 2026-11-12) The palace stands on Dealul Arsenalului, well above the square: from Bd. Libertății the
    // lawns climb behind a tall first retaining wall and the building's base sits over the fence (Street View, May 2025).
    // The scene DEM is smeared by the building, so the levels are estimates fitted to the raw EU-DEM v1.1 transect across
    // the lawns (about +8 m at 40 m and +15 m at 60–80 m behind the fence) at the three mapped retaining walls:
    // platform 16 m (was 6.2 m), sloping lawns 5.5→8 m, 10.5→12.5 m and 15→16 m between the walls.
    const YP = 16; // palace platform above the square
    const at = (pts, z, fb) => xAtZ(pts, z) ?? fb;
    const ramp = (x, xa, xb, ya, yb) => ya + (yb - ya) * Math.max(0, Math.min(1, (xa - x) / Math.max(1, xa - xb)));
    // note 20: the esplanade outside the fence is flat paved ground at the level of Piața Constituției (no DEM dip
    // between the fence plinth and the square); the first lawn terrace behind the low plinth sits just above it
    const SQY = (x) => 0.2 - Math.max(0, x - 28) * 0.004;
    const terrace = (x, z) => {
        const xf = at(front, z, 20); if (x > xf) return null;
        const x13 = at(w13, z, -13), x49 = at(w49, z, -49), x89 = at(w89, z, -89);
        if (x > x13) return 0.8; if (x > x49) return ramp(x, x13, x49, 5.5, 8); if (x > x89) return ramp(x, x49, x89, 10.5, 12.5); return ramp(x, x89, x89 - 12, 15, YP);
    };
    // (round 2, 2026-11-12) The 16 m platform was applied to the whole box z −330…300, x −470…40: it carried Calea
    // 13 Septembrie and Bd. Națiunile Unite, which run outside the grounds' wall, up onto the hill and ended in a 13 m
    // cliff across the far kerb. The streets keep the DEM (it climbs from the square to about +15 m at Strada Uranus,
    // and stays near 0 along Izvor park); the hill starts at the mapped wall (OSM way 94522653) and its lawn banks
    // up to the terraces behind it, as seen over the wall from Calea 13 Septembrie (Street View, Aug 2024) and up the
    // visitors' drive from Bd. Națiunile Unite. The bank's width is an estimate; its first 17 m stay at street level
    // because the terrain mesh out here has 16 m cells (a bank starting at the wall buried the wall in the mesh).
    const ring = wall.length > 3 ? wall.slice(0, -1) : null, sideSegs = [], BANK0 = 17, BANK = 100;
    for (let i = 1; i < wall.length; i++) { const A = wall[i - 1], B = wall[i], isF = (p) => p[0] > -30 && Math.abs(p[1]) < 300; if (!(isF(A) && isF(B))) sideSegs.push([A[0], A[1], B[0] - A[0], B[1] - A[1], (B[0] - A[0]) ** 2 + (B[1] - A[1]) ** 2 || 1e-9]); }
    const sideDist = (x, z) => { let m = 1e9; for (const [ax, az, ex, ez, l2] of sideSegs) { const t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / l2)), q = Math.hypot(x - ax - ex * t, z - az - ez * t); if (q < m) m = q; } return m; };
    const smooth = (a, b2, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b2 - a))); return t * t * (3 - 2 * t); };
    g.mod((x, z, h) => {
        if (z < -345 || z > 305 || x < -470 || x > 40) return h;
        if (ring && !inPoly(x, z, ring)) return h;
        const t = terrace(x, z); if (t === null) return h;
        const v = x < -400 ? h + (YP - h) * Math.max(0, Math.min(1, (x + 470) / 70)) : t;
        return ring ? h + (v - h) * smooth(BANK0, BANK, sideDist(x, z)) : v;
    });
    // the square, the ring road, the sidewalk along the fence and the head of Bd. Unirii: one flat plane, gently falling east
    g.mod((x, z, h) => {
        if (x >= 330 || z <= -330 || z >= 330) return h;
        if (x > 28) return SQY(x);
        const xf = xAtZ(front, z); // outside the fence line (toward the square) → square level
        if (xf !== null && x > xf - 0.2) return SQY(x);
        if (xf === null && x > -40 && (z < -295 || z > 285)) return h + (SQY(x) - h) * Math.max(0, Math.min(1, (x + 40) / 40)); // past the fence ends
        return h;
    });
    return { YP, w89, w49, w13, front, wall, terrace };
}

// In each bay local +X points outwards. The back of every jamb, sill,
// pilaster, hood and keystone rests on or inside the opaque wall. Keep all
// four returns. Long cornices overhang the corners and need closed boxes.
const bayTrim = (() => {
    const box = new THREE.BoxGeometry();
    const { normal } = box.attributes;
    const vertices = Array.from({ length: normal.count }, (_, i) => i).filter(i => normal.getX(i) >= 0);
    const trim = new THREE.BufferGeometry();
    for (const [name, attr] of Object.entries(box.attributes)) {
        const values = vertices.flatMap(i => Array.from(attr.array.subarray(i * attr.itemSize, (i + 1) * attr.itemSize)));
        trim.setAttribute(name, new THREE.Float32BufferAttribute(values, attr.itemSize));
    }
    trim.setIndex(Array.from(box.index.array, i => vertices.indexOf(i)).filter(i => i >= 0));
    return trim;
})();

/**
 * note 61 / owner: modelled bays on top of the façade tiles — per storey a projecting cornice band, per bay edge a pair of
 * pilasters, per bay a window surround (jambs, head with keystone / pediment, sill) aligned with the tile's bays (wallGeometry
 * fits a whole number of bays per wall, so bay k of an edge is centred at (k + 0.5) · L / n).
 */
function modelledBays(b, poly, y0, nStoreys, floorH, bay, col, { winW = 0.34, arch = [] } = {}) {
    const p = polyArea2(poly) > 0 ? poly : [...poly].reverse(); // same orientation as wallGeometry (positive kit polyArea)
    const light = '#f1ebdd', shade = '#cfc4ae';
    for (let i = 0; i < p.length; i++) {
        const [ax, az] = p[i], [bx, bz] = p[(i + 1) % p.length], L = Math.hypot(bx - ax, bz - az); if (L < bay * 0.8) continue;
        const ux = (bx - ax) / L, uz = (bz - az) / L, nx = uz, nz = -ux, yaw = Math.atan2(ux, uz), n = Math.max(1, Math.round(L / bay)), bw = L / n;
        const at = (u, d) => [ax + ux * u + nx * d, az + uz * u + nz * d];
        const mounted = (x, y, z, w, h, d) => b.add(bayTrim, 'stone', M(x, y + h / 2, z, 0, yaw, 0, w, h, d), light);
        for (let f = 0; f < nStoreys; f++) {
            const yb = y0 + f * floorH, yt = yb + floorH;
            { const [cx, cz] = at(L / 2, 0.22); b.box(cx, yt - 0.6, cz, 0.44, 0.55, L + 0.4 + (i % 2) * 0.06, light, 'stone', yaw); b.box(cx, yt - 0.8, cz, 0.3, 0.2, L + 0.3 + (i % 2) * 0.06, shade, 'stone', yaw); } // storey cornice band
            for (let k = 0; k < n; k++) {
                for (const s of [-1, 1]) { const [px, pz] = at(k * bw + s * 0.42, 0.16); if (k === 0 && s < 0) continue; mounted(px, yb + 0.1, pz, 0.32, floorH - 0.85, 0.42); } // pilaster pair at the bay edge
                const uc = (k + 0.5) * bw, ww = bw * winW + 0.5, wb = yb + floorH * 0.24, wt = yb + floorH * 0.72;
                const [jx0, jz0] = at(uc - ww / 2, 0.12), [jx1, jz1] = at(uc + ww / 2, 0.12), [hx, hz] = at(uc, 0.14), [sx, sz] = at(uc, 0.16);
                mounted(jx0, wb, jz0, 0.24, wt - wb, 0.22); mounted(jx1, wb, jz1, 0.24, wt - wb, 0.22);
                mounted(sx, wb - 0.16, sz, 0.32, 0.16, ww + 0.5); // sill
                if (arch.includes(f)) mounted(hx, wt, hz, 0.3, 0.42, 0.42); // keystone of the arched storeys
                else { mounted(hx, wt, hz, 0.28, 0.22, ww + 0.4); mounted(hx, wt + 0.22, hz, 0.36, 0.14, ww + 0.7); } // lintel + projecting hood
            }
        }
    }
}
// The two returns of w232360843 project about five metres beyond the
// intermediate tier w283976783. Match its 0.8 m cornice depth and close the
// soffit on the upper part's own outline, leaving the setbacks open.
export function palaceCrown(b, fTop, cen, y2, y3, trim = b) {
    b.prism(cen, y2 - 0.8, y2, CREAM2, 'stone', { noTop: true, bottom: true });
    classicWalls(b, fTop, cen, y2, y3, CREAM, y2);
    b.prism(grow(cen, 0.9), y3 - 1.1, y3, CREAM2, 'stone', { noTop: true });
    b.flat(cen, y3, ROOF, 'roofs');
    balustrade(b, grow(cen, 0.5), y3, 1.2, { closed: true, colour: '#efe8da' });
    modelledBays(trim, cen, y2, 4, 6.75, 5.2, CREAM, { arch: [0, 3] });
    for (const [x, z] of cen) b.box(x, y2, z, 2.2, y3 - y2 + 0.35, 2.2, CREAM2, 'stone');
}
function buildPalace(ctx, G) {
    const d = ctx.data, b = new GeoBatch(), YP = G.YP;
    const outerB = d.buildings.find((x) => x.id === 'r2230391'), tier = osmPoly(d, 'w283976783'), cen = osmPoly(d, 'w232360843');
    for (const x of d.buildings) { const [cx, cz] = centroid(x.poly); if (x.id === 'r2230391' || (inPoly(cx, cz, outerB.poly) && x.part)) ctx.skipBuildings.add(x.id); }
    const outer = outerB.poly;
    const flood = '#ffcf94';
    const fWing = classicFacade('palace-wing', [
        { t: 'arcade', rustic: true, pil: 'pair', w: 0.48 }, { t: 'rect', pil: 'pair', rail: true, w: 0.4, top: 0.22 },
        { t: 'arch', pil: 'pair', w: 0.43, top: 0.2 }, { t: 'small', pil: 'pair', w: 0.28, top: 0.32, dentils: true },
    ], { bay: 6.2, floor: (26.5 - .6) / 4, flood, floodK: 1.05, lit: 0.15 });
    const fTier = classicFacade('palace-tier', [
        { t: 'arch', pil: 'pair', w: 0.34, top: 0.26 }, { t: 'rect', pil: 'pair', w: 0.3, top: 0.32 },
        { t: 'arch', pil: 'pair', w: 0.32, rail: true, top: 0.28 }, { t: 'small', pil: 'pair', w: 0.28, top: 0.36, dentils: true },
    ], { bay: 5.6, floor: 28 / 4, flood, floodK: 1.05, lit: 0.15 });
    const fTop = classicFacade('palace-top', [
        { t: 'arch', pil: 'pair', w: 0.38 }, { t: 'rect', pil: 'pair', w: 0.3, top: 0.3 },
        { t: 'small', pil: 'pair', w: 0.31, top: 0.26 }, { t: 'arch', pil: 'pair', w: 0.35, top: 0.2, dentils: true },
    ], { bay: 5.2, floor: 27 / 4, flood, floodK: 1.05, lit: 0.15 });
    const y1 = YP + 26.5, y2 = y1 + 28, y3 = y2 + 27;
    // plinth / terrace the palace stands on (stone, slightly larger than the footprint)
    b.prism(grow(outer, 4), YP - 3, YP + 0.6, '#cfc5b2', 'stone');
    classicWalls(b, fWing, outer, YP + 0.6, y1, CREAM, YP + 0.6);
    b.prism(grow(outer, 0.9), y1 - 0.9, y1, CREAM2, 'stone', { noTop: true });
    b.flat(outer, y1, ROOF, 'roofs');
    balustrade(b, grow(outer, 0.5), y1, 1.15, { closed: true, colour: '#efe8da' });
    classicWalls(b, fTier, tier, y1, y2, CREAM, y1);
    b.prism(grow(tier, 0.8), y2 - 0.8, y2, CREAM2, 'stone', { noTop: true });
    b.flat(tier, y2, ROOF, 'roofs');
    balustrade(b, grow(tier, 0.45), y2, 1.15, { closed: true, colour: '#efe8da' });
    // Keep every projecting window surround in the colour pass. Only
    // the structural tiers, main cornices and portico need to cast the
    // palace's shadow from the public square, hundreds of metres away.
    const trim = new GeoBatch();
    palaceCrown(b, fTop, cen, y2, y3, trim);
    modelledBays(trim, outer, YP + 0.6, 4, (y1 - YP - 0.6) / 4, 6.2, CREAM, { arch: [0, 2] });
    modelledBays(trim, tier, y1, 4, 7, 5.6, CREAM, { arch: [0, 2] });
    ctx.add(trim.build('palace-trim', { castShadow: false }));
    // roof pavilion on the central block + its flagpole
    const [ccx, ccz] = centroid(cen);
    b.box(ccx, y3, ccz, 12, 3.2, 26, CREAM, 'stone'); b.box(ccx, y3 + 3.2, ccz, 13, 0.6, 27, CREAM2, 'stone');
    const roofFlag = flagpole(ccx, y3 + 3.8, ccz, 9, 'ro', { yaw: Math.PI * 0.9 }); ctx.add(roofFlag.group);
    // ---- the east portico with the balcony (main entrance on the Bd. Unirii axis; OSM steps w178305826)
    const ax = -160, az = -10.5, PW = 54, PD = 15, py = YP + 4.2;
    b.box(ax + PD / 2, YP - 0.2, az, PD, 4.4, PW, '#d3c9b6', 'stone');                       // podium
    for (let i = 0; i < 14; i++) b.box(ax + PD + 0.4 + i * 0.42, YP - 0.2, az, 0.42, 4.4 - i * 0.31, PW * 0.62, '#d8cfbd', 'stone'); // ceremonial stair
    const colX = ax + PD - 1.6, colH = 13.5;
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { // six pairs of giant columns
        const z = az + (i - 2.5) * 8.6 + s * 1.15;
        b.cyl(colX, py, z, 0.95, 1.0, '#e9e2d3', 'stone', 12); b.cyl(colX, py + 1, z, 0.78, colH - 2.2, '#efe9dc', 'stone', 16, 0.9);
        b.box(colX, py + colH - 1.2, z, 2.1, 1.2, 2.1, '#e4dccb', 'stone');
        ctx.circle(colX, z, 0.9, 14, { y: py });
    }
    b.box(ax + PD / 2 + 0.6, py + colH, az, PD + 1.2, 2.6, PW + 2, '#e6dece', 'stone');         // entablature / balcony slab
    b.box(ax + PD / 2 + 0.6, py + colH + 2.6, az, PD + 2, 0.5, PW + 3, '#f0eadf', 'stone');
    balustrade(b, [[ax + PD + 1.4, az - PW / 2 - 1.2], [ax + PD + 1.4, az + PW / 2 + 1.2]], py + colH + 3.1, 1.2, { colour: '#f4efe5' });
    // recessed doors behind the colonnade (dark bronze) + arcade wall
    // The mapped wall runs diagonally behind the porch. Keep every door
    // clear of its projecting trim, including the northernmost bay.
    const east = outer.filter(([x,z]) => x > -170 && Math.abs(z) < 105);
    for (let i = 0; i < 5; i++) {
        const z = az + (i - 2) * 8.6, x = (xAtZ(east, z) ?? ax) + .85;
        b.box(x, py, z, .55, 7.5, 4.2, '#433b32', 'paint');
        b.add(new THREE.CylinderGeometry(2.1, 2.1, .57, 20), 'paint', M(x, py + 7.5, z, 0, 0, Math.PI / 2), '#433b32');
        b.box(x + .33, py, z, .14, 9.5, .12, '#918264', 'metal');
        b.box(x + .33, py + 7.4, z, .14, .14, 4.2, '#918264', 'metal');
    }
    ctx.box(ax + PD / 2, az, PD / 2, PW / 2, 0, { y0: YP - 1, y1: py + 20 });
    // side ramps (driveway up to the portico)
    // collisions: palace footprint
    ctx.poly(outer, { y0: YP - 5, y1: y3 + 10 });
    ctx.add(b.build('palace', { matOverrides: { [fWing.key]: fWing.mat, [fTier.key]: fTier.mat, [fTop.key]: fTop.mat, balustrade: balustradeMaterial() } }));
    return { outer, y3, roofFlag, portico: { x: ax + PD, z: az, y: py } };
}

/** front gardens: retaining walls, the forecourt drive, flower parterre, hedges, flags, fence along Bd. Libertății */
function buildGardens(ctx, G, P) {
    const d = ctx.data, g = ctx.ground, b = new GeoBatch();
    for (const [pts, hi] of [[G.w89, 6.3], [G.w49, 4.6], [G.w13, 3.0]]) for (let i = 1; i < pts.length; i++) {
        const [ax, az] = pts[i - 1], [bx, bz] = pts[i], L = Math.hypot(bx - ax, bz - az); if (L < 0.3) continue;
        const cx = (ax + bx) / 2, cz = (az + bz) / 2, a = Math.atan2(bx - ax, bz - az), yt = g.heightAt(cx - 1.2, cz), yl = Math.min(yt - 1, g.heightAt(cx + 1.6, cz)) - 0.5;
        b.box(cx, yl, cz, 0.8, yt + 0.55 - yl, L + 0.15, '#d6ccb9', 'stone', a); b.box(cx, yt + 0.55, cz, 1.0, 0.16, L + 0.2, '#e2dac9', 'stone', a); void hi;
    }
    // forecourt drive loop (asphalt) + parterre in its centre
    const loop = d.ways.find((w) => w.id === 'w178305821')?.pts;
    if (loop) ctx.painter.line(loop, 7, '#7d7a74', 'asphalt');
    const parterre = osmPoly(d, 'w1444641325');
    if (parterre) {
        ctx.painter.poly(parterre, '#5f8240', 'grass');
        const [cx, cz] = centroid(parterre), bb = polyBox(parterre), hw = (bb.z1 - bb.z0) * 0.42, hd = (bb.x1 - bb.x0) * 0.32;
        ctx.painter.custom((x, T, k, isMask) => { // the "embroidered" parterre: lobes of red / gold / violet flowers edged in white
            if (isMask) return;
            const lobes = [[-0.62, '#c8323a'], [-0.31, '#d9b13a'], [0, '#c8323a'], [0.31, '#d9b13a'], [0.62, '#c8323a']];
            for (const [u, col] of lobes) {
                const [px, py] = T(cx, cz + u * hw * 1.55); const rz = hw * (u === 0 ? 0.36 : 0.27), rx = hd * 0.9;
                x.fillStyle = '#f2ecd9'; x.beginPath(); x.ellipse(px, py, (rx + 0.6) * k, (rz + 0.6) * k, 0, 0, 7); x.fill();
                x.fillStyle = col; x.beginPath(); x.ellipse(px, py, rx * k, rz * k, 0, 0, 7); x.fill();
                const r = rng(Math.round(u * 100) + 7); for (let q = 0; q < 180; q++) { const a = r() * 6.28, rr = Math.sqrt(r()); x.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.25)' : 'rgba(0,0,0,0.18)'; x.fillRect(px + Math.cos(a) * rx * rr * k, py + Math.sin(a) * rz * rr * k, Math.max(1, 0.2 * k), Math.max(1, 0.2 * k)); }
            }
        });
    }
    // floodlight projectors on the lawns (the palace is floodlit at night)
    for (const z of [-60, -30, 10, 40, 80]) { const x = -120, y = g.heightAt(x, z); b.box(x, y, z, 1.6, 0.4, 1.6, '#cfc8bb', 'stone'); for (let i = 0; i < 3; i++) b.cyl(x - 0.5 + i * 0.5, y + 0.4, z, 0.16, 0.3, '#2a2d30', 'metal', 8); }
    // hedges (OSM) near the front
    for (const w of d.ways) if (w.barrier === 'hedge' || w.k === 'hedge') { if (w.pts.some(([x, z]) => x > -200 && x < 40 && Math.abs(z) < 300)) hedge(ctx, b, w.pts, { h: 1.0, w: 0.8, colour: '#3a5a2c' }); }
    // three flags on the lawn facing the boulevard (EU · RO · NATO)
    const flags = [];
    // (fidelity pass 2026-11-12: Street View shows the three flags on masts right in front of the portico, about as tall as
    // its columns, not 26 m masts on the lawn by the fence; mast height is an estimate)
    for (const [z, k] of [[-17.5, 'eu'], [-10.5, 'ro'], [-3.5, 'nato']]) { const x = P.portico.x + 12, f = flagpole(x, g.heightAt(x, z), z, 14, k, { yaw: Math.PI * 0.85 }); ctx.add(f.group); flags.push(f); ctx.circle(x, z, 0.3, 14); }
    // the grounds' wall. Along Bd. Libertății (Street View, May 2025): a solid pale stone wall about 2.2 m high on a base
    // course, square stone piers with caps about every 8 m and a short wrought-iron grille between them.
    // (round 2, 2026-11-12) The other three sides were a 0.6 m plinth under a see-through palisade. OSM maps the whole
    // way as barrier=wall, and from Calea 13 Septembrie and Strada Izvor (Street View, Aug 2024) it is a solid cream
    // stone wall a little over head height: bays with a relief panel between square piers with pyramid caps, closed
    // iron gates between taller piers at the mapped gate nodes. Height, bay and gate width are estimates.
    const isFront = ([x, z]) => x > -30 && Math.abs(z) < 300, runs = []; let cur = null;
    // Along Bd. Națiunile Unite (Street View, 2024, at the visitors' gate) the same stone piers carry an iron grille on
    // a low base course instead of solid bays: the palace's north front is seen through it.
    const isNorth = ([x, z]) => z < -270 && x > -520;
    for (let i = 1; i < G.wall.length; i++) { const A = G.wall[i - 1], B = G.wall[i], f = isFront(A) && isFront(B) ? 'front' : isNorth(A) && isNorth(B) ? 'north' : 'solid'; if (cur && cur.f === f) cur.pts.push(B); else runs.push(cur = { f, pts: [A, B] }); }
    let mats = {};
    const gates = WALL_GATES.map(([id, lat, lon]) => ({ id: 'n' + id, ...ctx.ll(lat, lon) })), wallInfo = { source: 'w94522653', gates: [], solidM: 0 };
    // Wide vehicle entrance opposite the curved garage. The iron leaves
    // retain their original collision policy. See research/izvor-garage.md.
    gates.find(q => q.id === 'n6242510588').w = 9.6;
    ctx.extras.palaceWall = wallInfo;
    for (const run of runs) {
        if (run.f !== 'front') { const W = stoneWall(ctx, b, run.pts, run.f === 'north' ? { h: 0.6, grille: 1.75, bay: 4.4, gates, gateW: 5.2, endPier: false } : { h: 2.35, bay: 4.4, gates, gateW: 5.2, endPier: false }); mats = { ...mats, ...W.mats }; wallInfo.gates.push(...W.gates.map((q) => q.id)); wallInfo.solidM += Math.round(W.lengthM); continue; }
        mats = { ...mats, ...palisade(ctx, b, run.pts, { h: 0.85, plinth: 2.2, post: 1e6, plinthCol: '#d8cfbc' }) };
        let carry = 0;
        for (let i = 1; i < run.pts.length; i++) {
            const [ax, az] = run.pts[i - 1], [bx, bz] = run.pts[i], L = Math.hypot(bx - ax, bz - az); if (L < 0.2) continue; const a = Math.atan2(bx - ax, bz - az), cx = (ax + bx) / 2, cz = (az + bz) / 2, yb = Math.min(g.heightAt(ax, az), g.heightAt(bx, bz));
            b.box(cx, yb - 0.3, cz, 0.72, 0.85, L + 0.3, '#cfc5b1', 'stone', a); b.box(cx, yb + 2.2, cz, 0.6, 0.12, L + 0.3, '#e4dccb', 'stone', a); // base course, coping
            let u = carry;
            for (; u <= L; u += 8) { const x = ax + (bx - ax) * u / L, z = az + (bz - az) * u / L, y = g.heightAt(x, z); b.box(x, y - 0.37, z, 0.95, 3.57, 0.95, '#ddd4c2', 'stone', a); /* (round 2: the pier foot 7 cm below the base course: their undersides were coplanar, 40 audit z-fights) */ b.box(x, y + 3.2, z, 1.15, 0.2, 1.15, '#e8e0cf', 'stone', a); b.box(x, y + 3.4, z, 0.7, 0.22, 0.7, '#ddd4c2', 'stone', a); }
            carry = u - L;
        }
    }
    // Izvor park's edge on Bd. Națiunile Unite (OSM way 178307163, barrier=fence, no height): a low dark-green metal
    // fence, as seen across the boulevard from the visitors' gate (Street View, 2024). Height estimated.
    { const w = d.ways.find((q) => q.id === 'w178307163' || q.id === 'w178307163_b'); if (w?.pts.length > 1) { mats = { ...mats, ...palisade(ctx, b, w.pts, { h: 1.15, post: 2.5, postCol: '#24382b', colour: '#3d5c46' }) }; ctx.extras.izvorFence = w.id; } }
    ctx.add(b.build('palace-gardens', { matOverrides: { ...mats } }));
    return { flags };
}

/** the two curved 9-storey government blocks wrapping the square (arcaded ground floor, loggia on the top storey) */
function buildMinistries(ctx) {
    const d = ctx.data, g = ctx.ground, b = new GeoBatch();
    const fGF = classicFacade('min-arcade', [{ t: 'arcade', rustic: true, w: 0.56 }, { t: 'arcade', rustic: true, w: 0.56 }, { t: 'arcade', w: 0.56 }, { t: 'arcade', w: 0.56 }], { bay: 4.6, floor: 6.4, lit: 0.6 });
    const fMid = classicFacade('min-mid', [{ t: 'rect', w: 0.36, rail: true, pil: true }, { t: 'pediment', w: 0.34, top: 0.36, pil: true }, { t: 'rect', w: 0.36, pil: true }, { t: 'arch', w: 0.34, rail: true, pil: true }], { bay: 4.6, floor: 3.25, lit: 0.35 });
    const fTop = classicFacade('min-loggia', [{ t: 'loggia' }, { t: 'loggia' }, { t: 'loggia' }, { t: 'loggia' }], { bay: 4.6, floor: 3.6, lit: 0.3 });
    const blocks = [];
    for (const id of ['w41474365', 'w207162869']) {
        const bd = d.buildings.find((x) => x.id === id); if (!bd) continue; ctx.skipBuildings.add(id);
        const p = bd.poly; let y0 = 1e9; for (const [x, z] of p) y0 = Math.min(y0, g.heightAt(x, z)); y0 -= 0.3;
        const col = spotWallColour(bd) || '#e3dccb';
        classicWalls(b, fGF, p, y0, y0 + 6.4, col, y0);
        classicWalls(b, fMid, p, y0 + 6.4, y0 + 29.4, col, y0 + 6.4);
        b.prism(grow(p, 0.6), y0 + 29.0, y0 + 29.6, '#ece6d8', 'stone', { noTop: true });
        classicWalls(b, fTop, p, y0 + 29.6, y0 + 33.2, col, y0 + 29.6);
        b.prism(grow(p, 0.9), y0 + 33.2, y0 + 34.2, '#ece6d8', 'stone', { noTop: true });
        b.flat(p, y0 + 34.2, '#a9a397', 'roofs');
        ctx.poly(p, { y0, y1: y0 + 35 });
        blocks.push(bd);
    }
    ctx.add(b.build('ministries', { matOverrides: { [fGF.key]: fGF.mat, [fMid.key]: fMid.mat, [fTop.key]: fTop.mat } }));
    return blocks;
}

/** the first Bd. Unirii fountains (basins with ceramic-tiled rims and jets) + the "București 1459" clock */
function buildSquareProps(ctx) {
    const d = ctx.data, g = ctx.ground, b = new GeoBatch(), jets = [];
    for (const id of ['w1177217420', 'w1177217423']) {
        const p = osmPoly(d, id); if (!p) continue; ctx.skipAreas.add(id);
        const y = Math.min(...p.map(([x, z]) => g.heightAt(x, z)));
        const rim = grow(p, 0.5);
        b.prism(rim, y - 0.2, y + 0.75, '#d9cfb8', 'stone'); // rim (water drawn on top)
        b.flat(p, y + 0.55, '#3d6470', 'water');
        const bb = polyBox(p);
        for (let x = bb.x0 + 2; x < bb.x1 - 1; x += 3.2) for (const z of [(bb.z0 + bb.z1) / 2]) jets.push([x, y + 0.55, z]);
        ctx.poly(rim, { y0: y - 1, y1: y + 0.75, prop: true });
    }
    const jetGeo = new THREE.CylinderGeometry(0.04, 0.18, 1, 6, 1, true); jetGeo.translate(0, 0.5, 0);
    const jm = new THREE.MeshStandardMaterial({ color: '#e9f4f7', transparent: true, opacity: 0.55, roughness: 0.1, depthWrite: false });
    const jet = new THREE.InstancedMesh(jetGeo, jm, Math.max(1, jets.length)); jet.name = 'fountain-jets';
    const m4 = new THREE.Matrix4();
    const setJets = (t) => { jets.forEach(([x, y, z], i) => { const h = 2.6 + Math.sin(t * 1.3 + i * 0.7) * 0.6; m4.makeScale(1, h, 1).setPosition(x, y, z); jet.setMatrixAt(i, m4); }); jet.instanceMatrix.needsUpdate = true; };
    setJets(0); ctx.add(jet);
    ctx.onUpdate((dt, s) => setJets(s.t));
    // the pole clock "București 1459" at the east edge of the square (OSM n6049432585)
    const cp = d.pois.find((p) => p.id === 'n6049432585') || { x: 161.7, z: 11.8 };
    { const y = g.heightAt(cp.x, cp.z); b.cyl(cp.x, y, cp.z, 0.35, 0.8, '#2b3a34', 'metal', 10); b.cyl(cp.x, y + 0.8, cp.z, 0.13, 3.6, '#2b3a34', 'metal', 10); b.box(cp.x, y + 4.4, cp.z, 1.25, 1.25, 1.25, '#2b3a34', 'metal'); b.cyl(cp.x, y + 5.65, cp.z, 0.08, 0.5, '#c6a14a', 'bronze', 8, 0.2);
        for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, c = clockFace(1.05, { timeZone: 'Europe/Bucharest', ink: '#1d1d1d', ring: '#1d1d1d' }); c.position.set(cp.x + Math.sin(a) * 0.64, y + 5.03, cp.z + Math.cos(a) * 0.64); c.rotation.y = a; ctx.add(c); }
        ctx.circle(cp.x, cp.z, 0.4, 5); }
    ctx.add(b.build('square-props'));
    return { clock: cp };
}

// ---------------------------------------------------------------------------- the People's Salvation Cathedral
// Heights from the 2013 section drawing (Vanel Exim, chief designer Constantin Amaiei; Commons ref
// "Catedrala Mântuirii Neamului ... profil față înălțime"): walls 41.4 m, nave block 51.8–62.8 m, crossing 71.8 m,
// Pantocrator drum 71.8–97.8 m, ribbed gilded dome to 121 m, lantern to 127 m, cross to 133 m; footprint and parts
// from OSM (way 232332568 + building:parts 128273…/128328…). White stone, gilded ribbed domes, arched windows
// framed by colonnettes, neo-Brâncovenesc niches; west bell tower over the porch.
const GOLD = '#c9a24e', WHITE = '#ece8df', WHITE2 = '#f4f1ea';
function goldDome(b, cx, y, cz, r, h, { seg = 24, half = null, ribs = true, neck = 0.06 } = {}) {
    const prof = [[0.001, 0], [1.02, 0], [1.04, 0.05], [1.0, 0.12], [0.97, 0.3], [0.88, 0.52], [0.7, 0.74], [0.45, 0.9], [0.2 + neck, 0.98], [0.001, 1]].map(([a, c]) => new THREE.Vector2(a * r, c * h));
    const g = half === null ? new THREE.LatheGeometry(prof, seg) : new THREE.LatheGeometry(prof, seg / 2, half - Math.PI / 2, Math.PI);
    const n = seg;
    b.add(g, 'bronze', M(cx, y, cz), ribs ? (x, yy, z) => { const a = Math.atan2(z - cz, x - cx), f = Math.abs(((a / (Math.PI * 2)) * n % 1 + 1) % 1 - 0.5); return f < 0.08 ? '#8f6f2c' : (yy - y) / h > 0.96 ? '#d8b866' : GOLD; } : GOLD, { roughness: 0.32, metalness: 0.9 });
    g.dispose();
}
function cross(b, x, y, z, h) { b.box(x, y, z, 0.35, h, 0.35, '#d9b862', 'bronze'); b.box(x, y + h * 0.66, z, h * 0.5, 0.3, 0.3, '#d9b862', 'bronze'); b.box(x, y + h * 0.42, z, h * 0.32, 0.25, 0.25, '#d9b862', 'bronze', 0.3); }
function ringPoly(cx, cz, r, n) { const o = []; for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * Math.PI * 2; o.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); } return o; }
function frustumRoof(b, poly, y, h, col = GOLD) { const o = obb(poly); if (!o) return; const g = new THREE.CylinderGeometry(Math.SQRT1_2 * 0.55, Math.SQRT1_2, 1, 4, 1); g.rotateY(Math.PI / 4); b.add(g, 'bronze', M(o.cx, y + h / 2, o.cz, 0, -o.angle, 0, o.len, h, o.wid), col, { roughness: 0.35, metalness: 0.85 }); g.dispose(); }
function buildCathedralModel(ctx, PY) {
    const d = ctx.data, b = new GeoBatch(), part = (id) => osmPoly(d, id);
    // walls 41.4 m = 3 bands of 13.8 m: tall arched ground windows, tall arched windows between pilasters, a frieze of
    // blind niches (ocnițe) under the gilded cornice; drums = 2 bands of 13 m: small windows, tall arches with colonnettes
    const fWall = classicFacade('cath-wall', [
        { t: 'arch', w: 0.3, top: 0.18, bottom: 0.06, pil: true }, { t: 'arch', w: 0.26, top: 0.1, bottom: 0.12, pil: 'pair' },
        { t: 'niches', n: 4, top: 0.3, bottom: 0.2 }, { t: 'blank' },
    ], { bay: 7.2, floor: 13.8, flood: '#ffe0a8', floodK: 0.5, lit: 0.1 });
    const fDrum = classicFacade('cath-drum', [
        { t: 'small', w: 0.26, top: 0.42, pil: 'pair' }, { t: 'arch', w: 0.38, pil: 'pair', top: 0.12, bottom: 0.1 },
        { t: 'niches', n: 3 }, { t: 'blank' },
    ], { bay: 5.4, floor: 13, flood: '#ffe0a8', floodK: 0.55, lit: 0.1 });
    const fTower = classicFacade('cath-tower', [
        { t: 'niches', n: 3, top: 0.4 }, { t: 'arch', w: 0.34, pil: 'pair', top: 0.12, bottom: 0.08 }, { t: 'blank' }, { t: 'arch', w: 0.3, pil: true, top: 0.2 },
    ], { bay: 5.2, floor: 7.2, flood: '#ffe0a8', floodK: 0.5, lit: 0.1 });
    const main = part('w232332568'), Y = (h) => PY + h;
    // stylobate + walls to 41.4 m
    b.prism(grow(main, 2.2), PY - 1.5, PY + 0.9, '#cfc8ba', 'stone');
    classicWalls(b, fWall, main, Y(0.9), Y(41.4), WHITE, Y(0.9));
    b.prism(grow(main, 1.0), Y(40.4), Y(41.4), '#dcc48a', 'stone', { noTop: true });  // gilded cornice band
    b.flat(main, Y(41.4), '#d9d4c8', 'roofs');
    // nave and crossing blocks with gilded mansard roofs
    for (const [id, top, roof] of [['w1282747246', 55.8, 7], ['w1282747249', 65.6, 6.2]]) { const p = part(id); if (!p) continue; classicWalls(b, fTower, p, Y(41.4), Y(top), WHITE, Y(41.4)); b.prism(grow(p, 0.7), Y(top - 0.8), Y(top), WHITE2, 'stone', { noTop: true }); frustumRoof(b, p, Y(top), roof); }
    // Pantocrator tower: drum, ribbed dome, lantern, cross
    const dp = part('w1282747250'), [mx, mz] = dp ? centroid(dp) : [-639, 162];
    const drum = ringPoly(mx, mz, 14, 16);
    classicWalls(b, fDrum, drum, Y(71.8), Y(97.8), WHITE, Y(71.8));
    b.prism(ringPoly(mx, mz, 15.2, 16), Y(70.6), Y(71.8), '#dcc48a', 'stone'); b.prism(ringPoly(mx, mz, 15, 16), Y(97.8), Y(99.2), WHITE2, 'stone');
    b.prism(ringPoly(mx, mz, 14.6, 24), Y(99.2), Y(100.2), '#c9a24e', 'bronze');
    goldDome(b, mx, Y(100.2), mz, 14.4, 21, { seg: 32 });
    classicWalls(b, fTower, ringPoly(mx, mz, 2.9, 10), Y(121), Y(125.6), WHITE, Y(121));
    goldDome(b, mx, Y(125.6), mz, 3.1, 2.6, { seg: 12, ribs: false }); cross(b, mx, Y(128), mz, 5.2);
    // west bell tower over the porch (OSM part 78 m), two flanking towers (71 m), six corner turrets (72 m)
    const bt = part('w1282739666');
    if (bt) { // square base to the nave cornice, a narrower belfry stage with tall openings, octagonal drum, gilded dome
        const [bx, bz] = centroid(bt), sq = (h) => [[bx - h, bz - h], [bx + h, bz - h], [bx + h, bz + h], [bx - h, bz + h]];
        classicWalls(b, fTower, bt, Y(41.4), Y(50.5), WHITE, Y(41.4)); b.prism(grow(bt, 0.8), Y(50.5), Y(51.6), WHITE2, 'stone');
        classicWalls(b, fDrum, sq(8.5), Y(51.6), Y(64.6), WHITE, Y(51.6) - 13); b.prism(sq(9.4), Y(64.6), Y(65.8), '#dcc48a', 'stone');
        classicWalls(b, fDrum, ringPoly(bx, bz, 6.4, 8), Y(65.8), Y(71.6), WHITE, Y(65.8)); b.prism(ringPoly(bx, bz, 7.0, 8), Y(71.6), Y(72.4), WHITE2, 'stone');
        goldDome(b, bx, Y(72.4), bz, 6.8, 6.6, { seg: 16 }); cross(b, bx, Y(79), bz, 4.2);
    }
    const turrets = [];
    for (const id of ['w1282739667', 'w1282747245']) { const p = part(id); if (p) turrets.push([...centroid(p), 4.6, 56, 63.6, 7]); }
    for (const id of ['w1283287481', 'w1283287482', 'w1283287485', 'w1283287486', 'w1283287487', 'w1283287488']) { const p = part(id); if (!p) continue; const [cx, cz] = centroid(p); const rr = Math.max(3.2, Math.sqrt(Math.abs(polyArea2(p)) / Math.PI)); turrets.push([cx, cz, rr, 41.4, 62.8, 8.4]); }
    for (const [cx, cz, rr, y0, y1, dh] of turrets) { classicWalls(b, fDrum, ringPoly(cx, cz, rr, 10), Y(y0), Y(y1), WHITE, Y(y0)); b.prism(ringPoly(cx, cz, rr + 0.6, 10), Y(y1), Y(y1 + 0.8), WHITE2, 'stone'); goldDome(b, cx, Y(y1 + 0.8), cz, rr + 0.2, dh, { seg: 16 }); cross(b, cx, Y(y1 + 0.8 + dh), cz, 3.2); }
    // transept ends + east apse: half drums with gilded semi-domes
    const [ccx, ccz] = centroid(main);
    for (const [id, top, dh] of [['w1282747247', 52, 9], ['w1282747248', 52, 9], ['w1283287489', 47, 11]]) {
        const p = part(id); if (!p) continue; const [cx, cz] = centroid(p); classicWalls(b, fTower, p, Y(41.4), Y(top), WHITE, Y(41.4)); b.prism(grow(p, 0.6), Y(top - 0.7), Y(top), WHITE2, 'stone', { noTop: true });
        const bb = polyBox(p), rr = Math.min(bb.x1 - bb.x0, bb.z1 - bb.z0) * 0.5; const dir = Math.atan2(cz - ccz, cx - ccx);
        b.flat(p, Y(top), '#d9d4c8', 'roofs'); goldDome(b, cx, Y(top), cz, rr * 0.92, dh, { seg: 20, half: -dir }); cross(b, cx, Y(top + dh), cz, 2.6);
    }
    // open west porch (pridvor): arcade of white columns under a gilded roof, in front of the bell tower
    if (bt) { const bb = polyBox(bt), x = bb.x0 - 6.5, zc = (bb.z0 + bb.z1) / 2, W = bb.z1 - bb.z0 + 6;
        b.box(x + 3, PY, zc, 9, 0.9, W, '#d8d1c3', 'stone');
        for (let i = 0; i <= 6; i++) { const z = zc - W / 2 + 1 + i * (W - 2) / 6; b.cyl(x - 0.6, Y(0.9), z, 0.7, 1.0, WHITE2, 'stone', 10); b.cyl(x - 0.6, Y(1.9), z, 0.55, 11, WHITE2, 'stone', 12); b.box(x - 0.6, Y(12.9), z, 1.6, 0.8, 1.6, '#e9e2d2', 'stone'); ctx.circle(x - 0.6, z, 0.6, 13, { y: PY }); }
        b.box(x + 2.5, Y(13.7), zc, 8.5, 1.8, W + 1, WHITE, 'stone'); frustumRoof(b, [[x - 2, zc - W / 2 - 0.5], [x + 6.8, zc - W / 2 - 0.5], [x + 6.8, zc + W / 2 + 0.5], [x - 2, zc + W / 2 + 0.5]], Y(15.5), 3.2);
        // the main portal + Ascension stained-glass window above it (west face)
        b.box(bb.x0 - 0.3, Y(0.9), zc, 0.4, 9.5, 6.5, '#5a4a36', 'paint'); b.box(bb.x0 - 0.35, Y(19), zc, 0.3, 11, 4.2, '#2e3e55', 'glass'); b.box(bb.x0 - 0.45, Y(30.2), zc, 0.3, 1.2, 5.2, '#dcc48a', 'stone');
    }
    ctx.add(b.build('cathedral', { matOverrides: { [fWall.key]: fWall.mat, [fDrum.key]: fDrum.mat, [fTower.key]: fTower.mat } }));
    return { x: mx, z: mz };
}
function polyArea2(p) { let a = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) a += (p[j][0] - p[i][0]) * (p[j][1] + p[i][1]); return a / 2; }

/** the cathedral piazza (granite slabs on the hill), the landmarks.js model, bell sounds */
function buildCathedral(ctx) {
    const d = ctx.data, g = ctx.ground;
    const cat = d.buildings.find((x) => x.id === 'w232332568'); if (!cat) return null;
    // Canonical source IDs and the shared whole-footprint membership rule
    // determine replacements; a nearby part's centroid cannot erase it.
    ctx.skipBuildings.add(cat.id);
    const piazzaSource=d.areas.find(a=>a.id==='r16698908');
    const piazza=piazzaSource?.poly||[[-768,96],[-570,96],[-570,216],[-768,216]];
    // The four covered galleries west of the mapped piazza are separate ways.
    ctx.extras.cathedralContext={piazzaSource:piazzaSource?.source||null,piazza};
    const yc = g.heightAt(-654, 158);
    const PY = Math.round(yc * 10) / 10;
    g.flatten(piazza, PY, 18);
    const paintPiazza = () => {
        ctx.painter.poly(piazza, '#c8c2b6', 'slab');
        ctx.painter.custom((x, T, k, isMask) => { if (isMask) return; x.save(); x.beginPath(); piazza.forEach(([px,pz],i)=>{const [sx,sy]=T(px,pz);if(i)x.lineTo(sx,sy);else x.moveTo(sx,sy);});x.closePath();x.clip(); x.strokeStyle = 'rgba(120,112,100,0.35)'; x.lineWidth = Math.max(1, 0.12 * k); for (let q = -768; q <= -570; q += 6) { const [a, b0] = T(q, 96), [, b1] = T(q, 216); x.beginPath(); x.moveTo(a, b0); x.lineTo(a, b1); x.stroke(); } for (let q = 96; q <= 216; q += 6) { const [a0, bb] = T(-768, q), [a1] = T(-570, q); x.beginPath(); x.moveTo(a0, bb); x.lineTo(a1, bb); x.stroke(); } x.restore(); });
    };
    ctx.exclude.push(piazza);
    // landmarks.js bCathedral (fixed 2026-11-07: white drums, ribbed gilded domes, floodlit) reads better than the spot's
    // own model (kept below as buildCathedralModel for reference / fallback)
    const L0 = placeLandmark(ctx, 'cathedral', { y: PY, colliderH: 140 }), lm = L0 ? { x: L0.x, z: L0.z } : buildCathedralModel(ctx, PY);
    for (const id of L0?.lm.sourceIds || []) ctx.skipBuildings.add(id);
    ctx.poly(cat.poly, { y0: PY - 2, y1: PY + 140 });
    const walls = new GeoBatch();
    // Retaining-wall positions come from six mapped ways. Keep their source
    // gaps open. Wall height/material remain estimates; no invented rectangle.
    for(const w of d.ways.filter(w=>/^w122360703[0-5]$/.test(w.id)))for(let i=1;i<w.pts.length;i++){
        const [ax,az]=w.pts[i-1],[bx,bz]=w.pts[i],ya=g.heightAt(ax,az),yb=g.heightAt(bx,bz);
        walls.quad([ax,ya-.3,az],[bx,yb-.3,bz],[bx,yb+1,bz],[ax,ya+1,az],'#bdb6a8','stone');
        ctx.collider({wall:true,ax,az,bx,bz,y0a:ya-.3,y1a:ya+1,y0b:yb-.3,y1b:yb+1,source:w.id});
    }
    const wallMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, side: THREE.DoubleSide });
    ctx.add(walls.build('cathedral-source-retaining-walls', { matOverrides: { stone: wallMaterial } }));
    return { PY, x: lm?.x ?? -654, z: lm?.z ?? 158, paintPiazza };
}

export default {
    env: { fogFar: 5200, ambientCity: 0.3, groundAlbedo: 0.15 },
    async build(ctx) {
        const g = ctx.ground, d = ctx.data, spP = ctx.spot('palace-parliament');
        const G = palaceGround(ctx);
        const C = buildCathedral(ctx);
        const finishPorticoes = C && preparePorticoes(ctx,C.PY);
        const P = buildPalace(ctx, G);
        const GD = buildGardens(ctx, G, P);
        buildMinistries(ctx);
        const finishArena = prepareArena(ctx);
        const finishCampus = prepareVeterinaryCampus(ctx);
        const finishGarage = prepareIzvorGarage(ctx);
        const finishVanatori = prepareVanatori(ctx);
        const finishGheorghieni = prepareGheorghieni(ctx);
        const antim = prepareAntim(ctx);
        const finishVigilentei = prepareVigilentei(ctx);
        const finishBloc110 = prepareBloc110(ctx);
        const finishScoala128 = prepareScoala128(ctx);
        const SQ = buildSquareProps(ctx);
        // square: granite setts (OSM parking area w219710325)
        const sq = osmPoly(d, 'w219710325');
        ctx.terrainOpts = { bg: '#7c8a55', bgMask: 'grass', innerPx: 2048, innerStep: 5, outerStep: 16, outerPad: 900 };
        // Keep the low single-storey fallback on the other garage rows.
        for (const q of d.buildings) if (q.k === 'garages' && q.h == null && q.lv == null &&
            q.id !== 'w393036569' && !ctx.skipBuildings.has(q.id)) { q.lv = 1; q.k = 'garage'; }
        // the square is one paved surface (a car park most of the year): its mapped parking aisles are not asphalt strips
        if (sq) ctx.roadOpts = { skip: (w) => w.k === 'service' && w.pts.filter((p) => inPoly(p[0], p[1], sq)).length >= w.pts.length * 0.6 };
        // Keep the planted rows. Small species batches also need low crowns
        // beyond the square, particularly with the surrounding skyline visible.
        const paintSabinelor=prepareSabinelorStreet(ctx);
        const roofData = veterinaryRoofData(d,ctx.skipBuildings);
        ctx.data = roofData;
        try {
            bucBackdrop(ctx, { ...antim?.options, treeLod: { cap: 6000, max: 240, near: 55, force: true }, lampPad: 25, lampStyle: 'candelabra', lampColor: '#2c2f2c', lampOpts: { spacing: 50, kinds: ['primary'] }, streetTreeOpts: { spacing: 10, prob: 0.8, kinds: ['primary', 'secondary', 'tertiary', 'residential'] } });
        } finally { ctx.data = d; }
        izvorHotel(ctx);
        finishVanatori?.();
        antim?.finish();
        finishVigilentei?.();
        finishBloc110?.();
        const schoolSigns = finishScoala128?.() || [];
        finishArena?.();
        const campus = finishCampus?.(roofData);
        addIzvorInstitute(ctx,roofData);
        addAntimElevations(ctx);
        const sabinelorFinish=addSabinelor(ctx);
        addSabinelorEight(ctx,sabinelorFinish);
        finishGheorghieni?.();
        paintSabinelor?.();
        addLuceafarului(ctx);
        addJustitieiGarden(ctx);
        addIunieGarage(ctx);
        addReginaService(ctx);
        const garageCars = finishGarage?.() || [];
        const signed = new Set(gemenii(ctx).map(s => s.source));
        C?.paintPiazza();
        finishPorticoes?.();
        if (sq) {
            ctx.painter.poly(sq, '#8e8a84', 'cobble');
            ctx.painter.custom((x, T, k, isMask) => { if (isMask) return; x.strokeStyle = 'rgba(240,238,230,0.55)'; x.lineWidth = Math.max(1, 0.12 * k); const bb = polyBox(sq); for (let px = bb.x0 + 6; px < bb.x1 - 4; px += 5.4) { for (let pz = bb.z0 + 8; pz < bb.z1 - 8; pz += 12) { if (!inPoly(px, pz, sq) || Math.abs(pz + 10) < 9) continue; const [a, c0] = T(px, pz), [, c1] = T(px, pz + 5); x.beginPath(); x.moveTo(a, c0); x.lineTo(a, c1); x.stroke(); } } });
        }
        // trees: species-specific shapes (clipped thuja cones on the palace slopes, firs), no trees on the square
        ctx.trees = ctx.trees.filter((t) => !(sq && inPoly(t.x, t.z, sq)) && !inPoly(t.x, t.z, P.outer));
        // the view down the axis from the clock / Bd. Unirii head to the palace stays open (median gardens: low planting only)
        // (fidelity pass 2026-11-12) That strip was 52 m wide round z = -8 all the way to x = 290, but the boulevard's axis
        // runs at z ≈ +13 there: it removed the whole mapped north tree row (107 trees) and kept the south one. Now: the
        // square's axis up to the boulevard head, then only the median between the two mapped carriageways.
        const zEB = (x) => 20 + Math.max(0, x - 172) * 0.077, zWB = (x) => 4 + Math.max(0, x - 171) * 0.06;
        ctx.trees = ctx.trees.filter((t) => !(t.x > -20 && t.x < 150 && Math.abs(t.z + 8) < 26) && !(t.x >= 150 && t.x < 320 && t.z > zWB(t.x) - 1 && t.z < zEB(t.x) + 1));
        // mapped trees at their surveyed heights (the young limes and chestnuts on Calea 13 Septembrie are 5–12 m, not one
        // nominal crown that hid the cathedral); no generated street trees where the survey covers the street
        ctx.extras.mappedTrees = mappedTreeSizes(ctx);
        // (round 3, 2026-11-13) name signs of the mapped venues facing the two walks: Bd. Unirii 1–8 at the head of the
        // boulevard (Stadio, Mega Image, The Coffee Shop, La Rosta, Haute Pepper …) and Calea 13 Septembrie 69–87 across
        // from the cathedral (Help Net, Drogheria Vector, Froo, Mega Image, Twin Dent, Allucinante …). Names, positions and
        // kinds from the OSM nodes (live OSM 2026-11-12: none tagged disused); one sign per venue on its own building's
        // street face. Lettering colours are the brands' public colours where known, else a neutral estimate.
        { const boxes = Object.values(d.spots).map((s) => polyBox(s.extent.polygon)), near = (x, z) => boxes.some((e) => x > e.x0 - 130 && x < e.x1 + 130 && z > e.z0 - 60 && z < e.z1 + 60); // the street fronts seen from the walks
            const closed = (p) => Object.keys(p).some((k) => /^(disused|abandoned|was)(:|$)/.test(k));
            const S = poiSigns(ctx, { inside: near, max: 60, accept: (p) => !closed(p) && (!!(p.shop && p.shop !== 'vacant') || ['restaurant', 'cafe', 'bar', 'pub', 'fast_food', 'ice_cream', 'bank', 'pharmacy', 'dentist', 'clinic', 'money_transfer', 'bicycle_rental'].includes(p.amenity) || p.tourism === 'hotel') });
            S.signs = S.signs.filter(s => !signed.has(s.source));
            ctx.extras.venueSigns = { signs: S.signs.map((q) => ({ source: q.source, text: q.text })), skipped: S.skipped };
            const SA = signAtlas(S.signs.concat(campus?.signs || [], schoolSigns), { name: 'venue-signs', night: 0.7 }); if (SA) ctx.add(SA); }
        // clipped hedges along the mapped promenade alleys of Bd. Unirii (Street View, May 2025: both sides of the brick
        // alleys run between shoulder-high hedges under the trees). Not mapped in OSM: offsets and height are estimates.
        { const hb = new GeoBatch(), foot = d.ways.filter((w) => ['footway', 'path', 'pedestrian', 'cycleway', 'service', 'residential', 'primary', 'secondary', 'tertiary'].includes(w.k));
            for (const id of ['w1532236230', 'w1522615963', 'w1532236231']) { const w = d.ways.find((q) => q.id === id); if (!w) continue;
                const pts = w.pts.filter(([x]) => x < 430); if (pts.length < 2) continue;
                alleyHedges(ctx, hb, pts, { off: 2.4, h: 1.25, open: (x, z) => x < 172 || foot.some((q) => q !== w && distPolyline(x, z, q.pts).d < (q.k === 'footway' || q.k === 'path' ? 2.6 : 5.5)) || d.buildings.some((bd) => !bd.part && inPoly(x, z, bd.poly)) }); }
            ctx.add(hb.build('unirii-alley-hedges')); }
        for (const [x, z, , sp] of d.trees) { if (!/Thuja|Juniperus|Taxus|Abies|Picea|Pinus/.test(sp)) continue; const t = ctx.trees.find((q) => Math.abs(q.x - x) < 0.01 && Math.abs(q.z - z) < 0.01); if (!t) continue; t.kind = 'con'; if (/Thuja|Juniperus|Taxus/.test(sp)) { t.s = 0.42 + ((x * 7 + z * 3) % 1 + 1) % 1 * 0.12; t.sy = 1.35; t.c = '#2f5233'; } }
        // parked cars on the square (rows, most of the year it is a car park)
        const parked = [], r = rng(31);
        if (sq) { const bb = polyBox(sq); for (let px = bb.x0 + 10; px < bb.x1 - 8; px += 11) for (let pz = bb.z0 + 12; pz < bb.z1 - 12; pz += 2.6) { if (!inPoly(px, pz, sq) || !inPoly(px + 6, pz, sq) || Math.abs(pz + 10) < 9 || r() > 0.55) continue; for (const k of [0, 5.6]) if (r() < 0.8) parked.push({ x: px + k, z: pz + (r() - 0.5) * 0.3, yaw: Math.PI / 2 + (k ? Math.PI : 0) + (r() - 0.5) * 0.08 }); } }
        addTraffic(ctx, { merge: true, parked: parked.filter((q, i) => i % 2 === 0).slice(0, 60).concat(campus?.parked || [],garageCars),
            lanes: palaceTrafficLanes(d), mappedLanes: true });
        // flags + flag on the roof wave in the real wind
        ctx.onUpdate((dt, s) => { const w = s.r3d.weather?.windKmh ?? 12; for (const f of GD.flags) f.update(s.t, w); P.roofFlag.update(s.t, w); });
        // plaques: palace (along the square's west edge facing the palace)
        const PL = spP.plaques;
        PL.forEach((pl, i) => ctx.plaque(pl, 44 + (i % 2) * 0.1, -60 + i * 22, -Math.PI / 2, { style: 'park', credit: i === 1 ? 'Chief architect Anca Petrescu (1950–2013) with a team of about 700 architects.' : null }));
        // Balcony geometry remains; a visitor does not teleport through the
        // unmodelled halls. The public square supplies three real facade views.
        {const pt=P.portico;photoHunt(ctx,{x:44,z:-16,title:'Frame the Palace facade',unavailable:'Interior and balcony access require an organised visit; they are unavailable in this scene.',targets:[
            {label:'The central balcony over the boulevard',x:pt.x,y:pt.y+17,z:pt.z,radius:4},
            {label:'The north wing',x:pt.x-18,y:pt.y+18,z:pt.z-78,radius:5},
            {label:'The south wing',x:pt.x-18,y:pt.y+18,z:pt.z+78,radius:5},
        ],onDone:s=>bucActivity(s,'palace-parliament','balcony','📷 Three Palace details','You framed the balcony and both wings from the public square.')});}
        // The marathon's finishing straight: the Bucharest Marathon (October) finishes on Piața Constituției (sources:
        // game/research/activities.md). Two runners and the visitor run the strip of setts the parked rows leave clear on the
        // square's axis, towards the palace; the people standing along the last metres turn, clap and shout. The run is 80 m
        // here (the east rim lane starts it, and it stops well short of Bd. Libertății so that nobody finishes in the
        // traffic), so it is "the finishing straight", not a measured 195 m. Where
        // the real finish line is drawn on the square is not established: no arch, banner or painted line is added.
        {
            const straight = compileRaceCourse([[138, -10], [58, -10]], { open: true }), at = straight.at(0), floor = g.heightAt(at.x, at.z);
            let cheerAt = 0, shoutAt = 0, turned = 0;
            const fans = (s) => s.spot.crowd?.peds.filter((p) => p.group?.finish && !p.hidden) || [];
            const onState = (q, s) => {
                const F = fans(s); if (!F.length) return;
                const say = (p, ro, en) => { const b = s.ui.bubbles?.say(s.spot.crowd._headRef(p), ro, en, 'friendly', 'ro'); if (b) b.dataset.prio = '1'; }, any = () => F[Math.floor(Math.random() * F.length)];
                if (q.state === 'running') {
                    const first = Math.max(q.progress, ...q.rivals.map((r) => r.progress)), lead = straight.at(first); turned = s.t;
                    for (const p of F) { p._homeYaw ??= p.home.yaw; p.home.yaw = Math.atan2(lead.x - p.x, lead.z - p.z); }
                    if (q.length - first > 55) return; // they notice the runners on the last fifty metres
                    if (s.t > cheerAt) { cheerAt = s.t + .35; const p = any(); p.pose = 'cheer'; p.poseT = 1.3; }
                    if (s.t > shoutAt) { shoutAt = s.t + 2.6; say(any(), 'Hai, hai, hai!', 'Go, go, go!'); }
                } else if (q.state === 'won' || q.state === 'lost') {
                    for (const p of F) { p.pose = 'cheer'; p.poseT = 1.2 + Math.random() * 1.6; }
                    if (q.state === 'won') say(any(), 'Bravo!', 'Well done!'); else say(any(), 'Aproape! Mai încearcă.', 'So close! Try again.');
                }
            };
            ctx.onUpdate((dt, s) => { if (turned && s.t - turned > 5) { turned = 0; for (const p of fans(s)) if (p._homeYaw !== undefined) { p.home.yaw = p._homeYaw; p._homeYaw = undefined; } } });
            const runners = runnersRace(ctx, straight, { floor, spot: 'palace-parliament', activity: 'palace-sprint', name: 'palace-race-opponents', routeName: 'virtual-palace-race-course', seed: 1984, onState,
                title: '🏁 Ultima linie dreaptă · the finishing straight', action: 'Start the run',
                help: () => `The Bucharest Marathon finishes on this square. Run its last ${Math.round(straight.length)} m against two runners, straight at the palace: follow the blue lane to the tape. ${document.body.classList.contains('touch') ? 'Move with the stick: pushed all the way, you run.' : 'WASD to walk, hold Shift to run.'}`,
                wonTitle: '🏁 First across on Piața Constituției', wonBody: (len, sec) => `You beat both runners over the last ${len} m in ${sec} s. The 42.1 km before it are left as an exercise.`,
                lostBody: 'Walk back to the start and try again: run, do not stroll.', returningBody: 'They are walking back up the straight to the start.' });
            ctx.interactables.push({ x: at.x, z: at.z, y: floor, r: 2.3, cond: s => s.spot.entry.id === 'palace-parliament', label: 'Run the marathon\'s finishing straight', tourActivityIds: ['palace-sprint'], use: runners.begin });
            ctx.extras.palaceRace = { course: straight, floor, get race() { return runners.race; }, get returning() { return runners.returning; }, opponents: runners.opponents };
        }
        // "Ghici cât?" with the guide's group (palace-quiz.js): the group and its guide stand on the setts by the east rim
        const QUIZ = { x: 137, z: 17 };
        addPalaceQuiz(ctx, { x: QUIZ.x + 3.2, z: QUIZ.z });
        // 27 November to 27 December: the Christmas market on the empty north-east part of the square (palace-xmas.js)
        const XMAS = { x: 86, z: -38 }; addChristmasMarket(ctx, XMAS);
        // postcards
        // postcard: the frontal view across Piața Constituției on the Bd. Unirii axis (the Bd. Libertății sidewalk, ≈ 190 m from the east front)
        ctx.challenge('palace-parliament', { view: [-160, -10.5], x: 31, z: -10.5, heading: 270, pitch: 14, r: 18, tol: 26 });
        // crowd
        const cl = SQ.clock, cat = C || { x: -654, z: 158, PY: 14 };
        // (round 4) the mapped walls, fences and hedges this scene does not draw itself (buc-barriers.js)
        osmBarriers(ctx, { skip: ['w94522653', 'w178307163'] });
        ctx.crowdCfg = {
            personas: { tourist_uk: 2, tourist_de: 2, tourist_us: 1.5, tourist_bg: 1.5, local_young: 3, local_elder: 2, local_parent: 1.5, kid: 0.8 },
            walkers: 46, paths: ctx.footLines().filter((l) => !l.some(([x, z]) => x < 12 && x > -480 && z > -320 && z < 292)),
            groups: [
                // the tour group on the setts by the east rim, its guide in front of it with the palace behind her ("Ghici cât?")
                { x: QUIZ.x, z: QUIZ.z, r: 2.5, n: 9, act: 'photo', look: [-200, -10], personas: ['tourist_uk', 'tourist_de', 'tourist_us', 'tourist_bg'], quiz: true },
                { x: QUIZ.x - 4.2, z: QUIZ.z, r: 0.2, n: 1, act: 'guide', look: [QUIZ.x, QUIZ.z], personas: ['tour_guide'], prop: 'umbrella', quizGuide: true },
                // people along the last metres of the axis strip, either side of it, looking at the palace (they cheer the runners)
                { x: 62, z: -15.6, r: 1.5, n: 4, act: 'photo', look: [-160, -10], personas: ['tourist_bg', 'tourist_us', 'local_young'], finish: true },
                { x: 72, z: -4.4, r: 1.5, n: 4, act: 'watch', look: [-160, -10], personas: ['local_young', 'local_parent', 'tourist_uk'], finish: true },
                { x: 78, z: -15.8, r: 1.3, n: 3, act: 'watch', look: [-160, -10], personas: ['local_elder', 'local_parent', 'kid'], finish: true },
                { x: 61, z: -4.2, r: 1.2, n: 3, act: 'photo', look: [-160, -10], personas: ['tourist_de', 'tourist_us', 'local_young'], finish: true },
                // the market's people (palace-xmas.js shows them on its dates only)
                { x: XMAS.x + 13.5, z: XMAS.z - 6.6, r: 0.1, n: 1, act: 'watch', look: [XMAS.x + 13.5, XMAS.z], personas: ['vendor'], xmas: true, xmasVendor: true },
                { x: XMAS.x + 5, z: XMAS.z + .5, r: 1.5, n: 4, act: 'watch', look: [XMAS.x + 4.5, XMAS.z - 6.5], personas: ['local_parent', 'kid', 'local_elder', 'local_young'], xmas: true },
                { x: XMAS.x + 23, z: XMAS.z + 1, r: 1.6, n: 4, act: 'photo', look: [XMAS.x + 42, XMAS.z], personas: ['tourist_uk', 'tourist_de', 'local_young', 'tourist_us'], xmas: true },
                { x: XMAS.x + 30, z: XMAS.z + 2.4, r: 1.2, n: 3, act: 'watch', look: [XMAS.x + 31.5, XMAS.z + 6.5], personas: ['local_young', 'local_parent', 'tourist_bg'], xmas: true },
                { x: XMAS.x + 18, z: XMAS.z - 3.4, r: 0.6, n: 2, act: 'watch', look: [XMAS.x + 18, XMAS.z - 6.5], personas: ['local_elder', 'local_young'], xmas: true },
                { x: 51, z: -42, r: 0.4, n: 1, act: 'watch', look: [-100, -42], personas: ['guard'] },
                { x: 46, z: 46, r: 0.4, n: 1, act: 'watch', look: [-100, 46], personas: ['guard'] },
                { x: cat.x - 70, z: cat.z + 34, r: 5, n: 8, act: 'watch', look: [cat.x, cat.z], personas: ['local_elder', 'local_parent', 'tourist_bg', 'tourist_us'], y: cat.PY },
                { x: -742, z: 194, r: 2, n: 4, act: 'watch', look: [-742, 190], personas: ['local_elder', 'local_elder', 'local_parent'], y: cat.PY },
                { x: cat.x - 95, z: cat.z + 10, r: 0.4, n: 1, act: 'guide', look: [cat.x - 70, cat.z + 34], personas: ['tour_guide'], y: cat.PY },
                { x: cat.x - 40, z: cat.z + 46, r: 0.5, n: 1, act: 'watch', look: [cat.x, cat.z], personas: ['guard'], y: cat.PY },
            ],
        };
        ctx.sound('traffic', 30, 0, 140, 1); ctx.sound('traffic', 150, -10, 110, 0.8); ctx.sound('wind', 95, 0, 160, 0.6); ctx.sound('water', 200, 14, 40, 0.6);
        ctx.sound('crowd', QUIZ.x, QUIZ.z, 30, 0.4); ctx.sound('traffic', -500, 285, 160, 0.7); ctx.sound('bell', cat.x, cat.z, 400, 0.6); ctx.sound('wind', cat.x, cat.z, 120, 0.5);
        // The palace visit's bike stand is the mapped I'Velo dock on Bd. Libertății (OSM n11064727155, branch "Ministerul
        // Mediului", capacity 10). The row's direction (along the building line, bikes facing the boulevard) and the six
        // bikes shown are estimates. The other mapped dock (n11064727154, Strada Izvor) has no walking route from the
        // square in this scene and is not built.
        { const dock = d.pois.find((p) => p.id === 'n11064727155' && p.amenity === 'bicycle_rental');
            if (dock) { ctx.extras.bikeRental = addBikeRental(ctx, { x: dock.x, z: dock.z, heading: Math.PI / 2, n: 6, name: 'I\'Velo', colour: '#d7262e' });
                ctx.extras.bikeRentalSource = { sourced: true, id: dock.id, branch: dock.branch, capacity: +dock.capacity, x: dock.x, z: dock.z, displayedBikes: 6, estimated: 'row direction, bikes shown' }; } }
        // Start just inside the square, across the east carriageway from
        // the clock. Leave room for both the guide and the arrival group.
        ctx.spawns['palace-parliament'] = { x: cl.x - 20, z: cl.z - 6, heading: headingFromBearing(268) };
        // (round 2) The loader's cap kept the 1400 trees nearest the two walks and deleted the rest: Izvor park (308
        // mapped trees north of Bd. Națiunile Unite) and the streets beyond stood bare, where a tree line closes the
        // view (Street View, 2024). The same 1400 stay in the stock builder; all the others are drawn as far canopy.
        ctx.extras.farCanopy = farCanopy(ctx, { near: 1400 });
        void distPolyline; void canvas; void canvasTexture; void fitDraw;
    },
};
