// The Chihuly Glasshouse for scenes/seattle-center-chihuly.js: the steel-and-glass hall on its mapped footprint (OSM way
// 329416207, a 31.4 × 14.5 m rectangle turned 18° from north), its glazing, its two sliding entrances and the collision
// and crowd routes that go with them. Sources and estimates: game/research/seattle-spots.md → "Chihuly Glasshouse".
//
// Local frame: `a` along the ridge (north gable −L/2 → south gable +L/2), `b` across it (east positive), heights above
// the floor. Everything a body meets is in this frame too, so the doorway in the colliders is the drawn doorway.
import * as THREE from '../../../vendor/three.module.min.js';
import { GeoBatch, clamp } from '../kit.js';
import { declareInterior } from '../precip-shelter.js';

const H = 12.2, EAVE = 7.4, KNEE = { b: 0.72, y: 10.4 };   // 40 ft ridge (operator); eave and knee of the arched section: estimates
const KERB = 0.25, HEAD = 2.6, ROWS = [KERB, HEAD, 5.0, EAVE]; // sill, door head, transoms (estimates)
const ARC = 8;                                             // roof segments per side; every other node is a gable mullion
const STEEL = '#5a6166', PORTAL = '#24282b', SILL = '#8f8c85', HANDLE = '#d9dcdd';

/** The glazing: one transparent draw. Each pane carries its size, so the shader draws its gasket, the reflection that
 *  grows at grazing angles and, on panes a walker can reach, the two bands of safety dots at 1.0 and 1.5 m. */
function glazingMaterial() {
    const m = new THREE.MeshStandardMaterial({ color: '#bfdcdf', transparent: true, opacity: 0.2, roughness: 0.04, metalness: 0, envMapIntensity: 1.8, depthWrite: false, side: THREE.DoubleSide });
    const U = { uGlassNight: { value: 0 } };
    m.onBeforeCompile = (sh) => {
        sh.uniforms.uGlassNight = U.uGlassNight;
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aPane;\nvarying vec3 vPane;\nvarying vec2 vPaneUv;')
            .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPane = aPane; vPaneUv = uv;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uGlassNight;\nvarying vec3 vPane;\nvarying vec2 vPaneUv;')
            .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{
    float fr = pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 2.4);
    // sky by day, the lit room by night, mirrored more the shallower the view
    vec3 mirror = mix(vec3(0.62, 0.74, 0.86), vec3(0.20, 0.15, 0.10), uGlassNight);
    float a = mix(diffuseColor.a, 0.72, fr);
    vec3 col = mix(diffuseColor.rgb, mirror * 1.25, fr * 0.8);
    totalEmissiveRadiance += mirror * (0.10 + 0.5 * fr) + vec3(1.0, 0.72, 0.42) * 0.05 * uGlassNight;
    // gasket: 22 mm of dark seal round every pane (never thinner than a pixel and a half, so the grid holds at distance)
    vec2 m2 = min(vPaneUv, 1.0 - vPaneUv) * vPane.xy, px = fwidth(vPaneUv * vPane.xy);
    float gx = 1.0 - smoothstep(max(0.022, px.x * 1.5), max(0.022, px.x * 1.5) + px.x, m2.x), gy = 1.0 - smoothstep(max(0.022, px.y * 1.5), max(0.022, px.y * 1.5) + px.y, m2.y);
    float gasket = max(gx, gy) * clamp(0.035 / max(max(px.x, px.y), 1e-4), 0.25, 1.0);
    col = mix(col, vec3(0.07, 0.08, 0.09), gasket); a = mix(a, 0.92, gasket);
    // manifestation: frosted dots, 24 mm on a 60 mm grid, in two 0.12 m bands; a frosted stripe once the dots are sub-pixel
    if (vPane.z > -1.0) {
        float hy = vPane.z + vPaneUv.y * vPane.y, band = max(1.0 - smoothstep(0.05, 0.062, abs(hy - 1.0)), 1.0 - smoothstep(0.05, 0.062, abs(hy - 1.5)));
        vec2 q = vec2(vPaneUv.x * vPane.x, hy) / 0.06, c = fract(q) - 0.5;
        float aa = max(fwidth(q.x), fwidth(q.y)), dot1 = 1.0 - smoothstep(0.2 - aa, 0.2 + aa, length(c));
        float frost = band * mix(dot1, 0.14, clamp(aa * 1.6, 0.0, 1.0)) * (1.0 - gasket);
        col = mix(col, vec3(0.93, 0.95, 0.95), frost); a = mix(a, 0.9, frost);
        totalEmissiveRadiance += vec3(0.5, 0.52, 0.52) * frost * (1.0 - 0.75 * uGlassNight);
    }
    diffuseColor.rgb = col; diffuseColor.a = a;
}`);
    };
    m.customProgramCacheKey = () => 'spotGlasshouseGlazing1';
    m.name = 'spot-glasshouse'; m.forceSinglePass = true; m.userData.night = (k) => { U.uGlassNight.value = k; };
    return m;
}

// Jaga Climate Systems' installation view shows a white header, a linear
// grille and a passage with glazed doors on its east side. The exhibition
// hall beyond this threshold is outside the walkable Glasshouse.
function galleryPortal(b, at, yaw, floor, top, half) {
    const white = '#e6e8e5', aluminium = '#a1abac', dark = '#283137';
    const head = Math.min(3.26, top - .6), divider = half * .31;
    const box = (left, right, bottom, height, depth, back, colour, key = 'paint') => {
        const [x, z] = at((left + right) / 2, back + depth / 2);
        b.box(x, floor + bottom, z, right - left, height, depth, colour, key, yaw);
    };
    box(-half, half, head, top-head, .53, .04, white);
    for (const s of [-half, divider, half-.19]) box(s,s+.19,0,head,.53,.04,white);
    box(-half+.28,divider-.22,head+.21,.17,.025,.57,aluminium);
    for (let i = 0; i < 3; i++) box(-half+.29,divider-.23,head+.23+i*.052,.027,.018,.595,dark);
    // Dark central recess, tall transom and the paired leaves beside it.
    box(-half+.19,divider,.01,head-.01,.04,.045,'#1e272d','darkglass');
    for (let i = 0; i <= 5; i++) {
        const x = -half+.23 + (half+divider-.27)*i/5;
        box(x-.025,x+.025,.03,head-.03,.055,.085,dark);
    }
    box(-half+.19,divider,head-.6,.055,.06,.085,dark);
    const left = divider+.19, right = half-.19, centre = (left+right)/2;
    box(left,right,.02,head-.02,.064,.12,'#536a70','darkglass');
    for (const x of [left+.03,centre,right-.03]) box(x-.032,x+.032,0,2.59,.068,.184,aluminium);
    for (const base of [.04,2.57]) box(left,right,base,.085,.07,.184,aluminium);
    for (const sign of [-1,1]) {
        const x = centre+sign*.115;
        box(x-.02,x+.02,.88,.48,.071,.2,white);
    }
}

/** @returns the hall's frame, sizes, doors and routes; see buildChihuly for what the scene does with them */
export function buildGlasshouse(ctx, gh, gallery = null) {
    const g = ctx.ground;
    // ---- the mapped rectangle: long axis u (pointing south), v = east of it
    const ring = gh.poly; let L = 0, ux = 0, uz = 1;
    for (let i = 0; i < ring.length; i++) { const p = ring[i], q = ring[(i + 1) % ring.length], dx = q[0] - p[0], dz = q[1] - p[1], d = Math.hypot(dx, dz); if (d > L) { L = d; ux = dx / d; uz = dz / d; } }
    if (uz < 0) { ux = -ux; uz = -uz; }
    const vx = uz, vz = -ux;
    let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9;
    for (const [x, z] of ring) { const a = x * ux + z * uz, b = x * vx + z * vz; a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, b); b1 = Math.max(b1, b); }
    const ca = (a0 + a1) / 2, cb = (b0 + b1) / 2, cx = ca * ux + cb * vx, cz = ca * uz + cb * vz, HL = (a1 - a0) / 2, HW = (b1 - b0) / 2;
    const at = (a, b) => [cx + ux * a + vx * b, cz + uz * a + vz * b];
    const rect = [at(-HL, -HW), at(-HL, HW), at(HL, HW), at(HL, -HW)];
    const y0 = g.heightAt(cx, cz);
    g.flatten(rect, y0, 4); // a level floor: the natural ground falls 0.5 m across the hall
    const W3 = (a, b, y) => { const [x, z] = at(a, b); return [x, y0 + y, z]; };

    // ---- the arched section: eave → knee → ridge on one curve per side (nodes at even steps of b, shared by ribs and panes)
    const Kb = 2 * KNEE.b * HW - 0.5 * HW, Ky = 2 * KNEE.y - 0.5 * (EAVE + H);
    const prof = (b) => { const t = Math.abs(b) / HW; if (t >= 1) return EAVE; let lo = 0, hi = 1; // lo: at the eave (b = HW), hi: at the ridge
        for (let i = 0; i < 24; i++) { const k = (lo + hi) / 2, bb = ((1 - k) * (1 - k) * HW + 2 * k * (1 - k) * Kb) / HW; if (bb > t) lo = k; else hi = k; }
        const k = (lo + hi) / 2; return (1 - k) * (1 - k) * EAVE + 2 * k * (1 - k) * Ky + k * k * H; };
    const nodes = []; for (let i = -ARC; i <= ARC; i++) { const b = HW * i / ARC; nodes.push([b, prof(b)]); }

    // ---- bays and doors. Two entrances, each four glass panels of which the middle two stand slid open:
    //      south gable (garden side, where the mapped footway ring w329416212 comes to the wall) and the west wall bay south
    //      of the middle (Art Plaza side, the mapped pedestrian area w329416215)
    const NB = Math.max(4, Math.round(2 * HL / 3.14)), bay = 2 * HL / NB, col = 2 * HW / ARC;
    const wBay = Math.floor(NB / 2); // the bay from the middle frame southward
    const doors = [
        { id: 'south', wall: 'S', c: 0, w: 2 * col, out: [ux, uz], along: [vx, vz], p: at(HL, 0) },
        { id: 'west', wall: 'W', c: -HL + (wBay + 0.5) * bay, w: bay, out: [-vx, -vz], along: [ux, uz], p: at(-HL + (wBay + 0.5) * bay, -HW) },
    ];
    for (const d of doors) { d.half = d.w / 2; d.clear = d.w / 4; d.x = d.p[0]; d.z = d.p[1]; } // half: the door bay; clear: the walkable opening
    const [dS, dW] = doors;

    // ---- glass
    const pos = [], uv = [], pane = [];
    /** a pane from its four corners (bottom a, bottom b, top b, top a), its size in metres and its height above the floor
     *  (`reach`: null for panes nobody can touch) */
    const quad = (p0, p1, p2, p3, w, h, reach = null) => {
        const same = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 1e-3;
        for (const [a, b, c, t] of [[p0, p1, p2, [0, 0, 1, 0, 1, 1]], [p0, p2, p3, [0, 0, 1, 1, 0, 1]]]) { // (a gable pane under the arch can be a triangle)
            if (same(a, b) || same(b, c) || same(a, c)) continue;
            pos.push(...a, ...b, ...c); uv.push(...t); for (let i = 0; i < 3; i++) pane.push(w, h, reach === null ? -100 : reach);
        }
    };
    const wallPane = (pa, pb, ya, yb, off = 0, n = [0, 0]) => { // vertical pane between two plan points, optionally set back along n
        const A = [pa[0] + n[0] * off, pa[1] + n[1] * off], B = [pb[0] + n[0] * off, pb[1] + n[1] * off], w = Math.hypot(B[0] - A[0], B[1] - A[1]);
        quad([A[0], y0 + ya, A[1]], [B[0], y0 + ya, B[1]], [B[0], y0 + yb, B[1]], [A[0], y0 + yb, A[1]], w, yb - ya, ya < 2 ? ya : null);
    };
    // long walls: two panes per bay, three rows; the door bay keeps its transom rows
    for (const side of [-1, 1]) for (let i = 0; i < NB; i++) for (let h = 0; h < 2; h++) {
        const s0 = -HL + (i + h / 2) * bay, s1 = s0 + bay / 2, door = side < 0 && i === wBay;
        for (let r = door ? 1 : 0; r < ROWS.length - 1; r++) wallPane(at(s0, side * HW), at(s1, side * HW), ROWS[r], ROWS[r + 1]);
    }
    // gables: a pane per column and row, cut by the arch
    const GROWS = [...ROWS, 10.0, H];
    // The exhibition hall closes the lower north gable. The clerestory
    // above its low connector still looks out to the sky.
    const link = gallery ? gallery.ceiling - y0 : 0, portal = 2 * col;
    for (const end of [-1, 1]) for (let c = 0; c < ARC; c++) {
        const bA = -HW + c * col, bB = bA + col, door = end > 0 && Math.abs((bA + bB) / 2) < dS.half;
        for (let r = door ? 1 : 0; r < GROWS.length - 1; r++) {
            const yb = Math.max(GROWS[r], end < 0 ? link : 0), tA = Math.min(GROWS[r + 1], prof(bA)), tB = Math.min(GROWS[r + 1], prof(bB)); if (tA <= yb + 0.01 && tB <= yb + 0.01) continue;
            quad(W3(end * HL, bA, yb), W3(end * HL, bB, yb), W3(end * HL, bB, Math.max(tB, yb)), W3(end * HL, bA, Math.max(tA, yb)), col, Math.max(tA, tB) - yb, yb < 2 ? yb : null);
        }
    }
    // roof: a pane per half bay and arc segment
    for (let i = 0; i < NB * 2; i++) for (let k = 0; k < nodes.length - 1; k++) {
        const s0 = -HL + i * bay / 2, s1 = s0 + bay / 2, [bA, yA] = nodes[k], [bB, yB] = nodes[k + 1];
        quad(W3(s0, bA, yA), W3(s1, bA, yA), W3(s1, bB, yB), W3(s0, bB, yB), bay / 2, Math.hypot(bB - bA, yB - yA));
    }
    // the doors: per entrance two fixed outer panels in the wall plane and the two sliding leaves parked in front of them
    const leaves = [];
    for (const d of doors) { const q = d.w / 4, [ox, oz] = d.out, [lx, lz] = d.along, P = (s) => [d.x + lx * s, d.z + lz * s];
        for (const s of [-2, 1]) wallPane(P(s * q), P((s + 1) * q), 0.02, HEAD);
        for (const s of [-2, 1]) { wallPane(P(s * q + (s < 0 ? 0.06 : -0.06)), P((s + 1) * q + (s < 0 ? 0.06 : -0.06)), 0.04, HEAD - 0.08, -0.09, d.out); leaves.push({ d, s, q, P, ox, oz, lx, lz }); }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute('aPane', new THREE.Float32BufferAttribute(pane, 3));
    geo.computeVertexNormals();
    const glass = glazingMaterial(), glassMesh = new THREE.Mesh(geo, glass);
    glassMesh.name = 'glasshouse-glass'; glassMesh.renderOrder = 3; glassMesh.castShadow = false; glassMesh.receiveShadow = false; ctx.add(glassMesh);
    ctx.onNight((k) => glass.userData.night(k));
    declareInterior(ctx, { poly: rect, y0: y0 - 1, y1: y0 + H, name: 'chihuly-glasshouse' }); // glazed roof: no rain or snow inside

    // ---- steel: arched frames on the bay lines, glazing bars between them, purlins, transoms, gable mullions
    const b = new GeoBatch(), fine = new GeoBatch();
    // The heated slab is a separate surface just below the door thresholds.
    // Outdoor pavement around it retains its weather shader. The flush
    // grilles share edges with the slab, so they cannot fight for depth.
    const floor = (start, end, left, right, tone, key = 'concrete') => {
        b.flat([at(start, left), at(start, right), at(end, right), at(end, left)], y0, tone, key);
    };
    const slab = '#77726a', edge = HW - .42, trim = HW - .16;
    floor(-HL, HL, -edge, edge, slab);
    // 173 ft of trench convectors (Jaga). Estimate a run on each long
    // side, split around the west entrance. See seattle-glasshouse-floor.md.
    const run = (173 * .3048 + dW.w) / 4;
    for (const sign of [-1, 1]) {
        const strip = (a, end, l, r, col, key) => floor(a, end, sign * l, sign * r, col, key);
        strip(-HL, HL, trim, HW, slab);
        strip(-HL, -run, edge, trim, slab);
        strip(run, HL, edge, trim, slab);
        const spans = sign === 1 ? [[-run, run]] : [[-run, dW.c - dW.half], [dW.c + dW.half, run]];
        if (sign < 0) strip(dW.c - dW.half, dW.c + dW.half, edge, trim, slab);
        const step = (trim - edge) / 13;
        for (const [a, end] of spans) for (let k = 0; k < 13; k++) {
            strip(a, end, edge + k * step, edge + (k + 1) * step, k % 2 ? '#373737' : '#898783', 'metal');
        }
    }
    const rib = (a, r, B, n) => { for (let k = 0; k < nodes.length - 1; k++) B.rod(W3(a, ...nodes[k]), W3(a, ...nodes[k + 1]), r, STEEL, 'metal', n); for (const s of [-1, 1]) B.rod(W3(a, s * HW, 0), W3(a, s * HW, EAVE), r, STEEL, 'metal', n); };
    for (let i = 0; i <= NB; i++) rib(-HL + i * bay, i === 0 || i === NB ? 0.1 : 0.085, b, 6);
    for (let i = 0; i < NB; i++) { const a = -HL + (i + 0.5) * bay; // glazing bars at the half bays (not through the open doorway)
        for (let k = 0; k < nodes.length - 1; k++) fine.rod(W3(a, ...nodes[k]), W3(a, ...nodes[k + 1]), 0.03, STEEL, 'metal', 4);
        for (const s of [-1, 1]) fine.rod(W3(a, s * HW, s < 0 && i === wBay ? HEAD : KERB), W3(a, s * HW, EAVE), 0.03, STEEL, 'metal', 4); }
    nodes.forEach(([nb, ny], k) => { const edge = k === 0 || k === nodes.length - 1, ridge = k === ARC; // purlins
        if (edge || ridge || k % 2 === 0) b.rod(W3(-HL, nb, ny), W3(HL, nb, ny), edge || ridge ? 0.075 : 0.045, STEEL, 'metal', 5); else fine.rod(W3(-HL, nb, ny), W3(HL, nb, ny), 0.022, STEEL, 'metal', 4); });
    for (const y of ROWS.slice(1, -1)) for (const s of [-1, 1]) fine.rod(W3(-HL, s * HW, y), W3(HL, s * HW, y), 0.035, STEEL, 'metal', 4); // wall transoms
    for (const end of [-1, 1]) {
        for (let c = 1; c < ARC; c++) { const bb = -HW + c * col, door = end > 0 && Math.abs(bb) < dS.half - 0.01; // gable mullions (the middle one stops at the door head)
            const start = end < 0 && Math.abs(bb) < portal - .01 ? link : 0;
            (c % 2 ? fine : b).rod(W3(end * HL, bb, door ? HEAD : start), W3(end * HL, bb, prof(bb)), c % 2 ? 0.035 : 0.06, STEEL, 'metal', c % 2 ? 4 : 5); }
        for (const y of GROWS.slice(1, -1)) { const half = y <= EAVE ? HW : (() => { let lo = 0, hi = HW; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (prof(m) > y) lo = m; else hi = m; } return lo; })();
            if (end < 0 && y < link) {
                for (const s of [-1, 1]) fine.rod(W3(-HL, s * portal, y), W3(-HL, s * half, y), .035, STEEL, 'metal', 4);
            } else fine.rod(W3(end * HL, -half, y), W3(end * HL, half, y), y === EAVE ? 0.06 : 0.035, STEEL, 'metal', 4); }
    }
    // ---- sill: a concrete kerb with a steel cap under every wall, open at the two doors
    const kerbRun = (pa, pb) => { const dx = pb[0] - pa[0], dz = pb[1] - pa[1], len = Math.hypot(dx, dz), ry = Math.atan2(-dz, dx), mx = (pa[0] + pb[0]) / 2, mz = (pa[1] + pb[1]) / 2;
        b.box(mx, y0 - 0.2, mz, len, KERB + 0.15, 0.26, SILL, 'concrete', ry); b.box(mx, y0 + KERB - 0.05, mz, len, 0.05, 0.3, STEEL, 'metal', ry); };
    const walls = [ // plan runs of solid wall: [from, to] per side, split at the doors
        [at(-HL, -HW), at(-HL, HW)], [at(-HL, HW), at(HL, HW)],
        [at(HL, HW), at(HL, dS.w / 2)], [at(HL, -dS.w / 2), at(HL, -HW)],
        [at(HL, -HW), at(dW.c + dW.w / 2, -HW)], [at(dW.c - dW.w / 2, -HW), at(-HL, -HW)],
    ];
    if (gallery) {
        walls.shift();
        for (const s of [-1, 1]) kerbRun(at(-HL, s * portal), at(-HL, s * HW));
        galleryPortal(b, (u, depth) => at(-HL + depth, u), Math.atan2(ux, uz), y0, link, portal);
    }
    for (const [pa, pb] of walls) kerbRun(pa, pb);
    // ---- the entrances
    for (const d of doors) { const q = d.w / 4, [ox, oz] = d.out, [lx, lz] = d.along, ry = Math.atan2(-lz, lx), P = (s, o = 0) => [d.x + lx * s + ox * o, d.z + lz * s + oz * o];
        // portal: jambs and a head twice as heavy as the framing, in a darker finish
        for (const s of [-2, 2]) { const [x, z] = P(s * q); b.box(x, y0, z, 0.2, HEAD + 0.22, 0.26, PORTAL, 'paint', ry); }
        { const [x, z] = P(0); b.box(x, y0 + HEAD, z, d.w + 0.2, 0.22, 0.3, PORTAL, 'paint', ry); b.box(x, y0, z, d.w, 0.025, 0.24, PORTAL, 'metal', ry); // head, floor track
 }
        for (const s of [-1, 1]) { const [x, z] = P(s * q); b.box(x, y0, z, 0.07, HEAD, 0.07, PORTAL, 'paint', ry); } // meeting stiles of the fixed panels
        // lit strip under the head, and the light it gives at night (inside and outside the threshold)
        { const [x, z] = P(0); b.box(x, y0 + HEAD - 0.035, z, 2 * q - 0.2, 0.03, 0.1, '#ffe9c4', 'glow', ry); }
        for (const o of [1.1, -1.1]) { const [x, z] = P(0, o); ctx.lampPoints.push({ x, z, y: y0 + 0.02, h: HEAD - 0.1, noPost: true }); }
        // entrance mat outside, in front of the opening
        { const [x, z] = P(0, 0.95); b.box(x, y0, z, 2 * q + 0.5, 0.018, 1.5, '#2b2c2e', 'rubber', ry); }
    }
    for (const { d, s, q, P, ox, oz, lx, lz } of leaves) { // each open leaf: stiles, rails and a pull handle on the leading edge, both faces
        const e0 = s * q + (s < 0 ? 0.06 : -0.06), e1 = e0 + q, ry = Math.atan2(-lz, lx), in_ = -0.09, lead = s < 0 ? e1 : e0;
        const Q = (t, o = in_) => { const [x, z] = P(t); return [x + ox * o, z + oz * o]; };
        for (const t of [e0 + 0.03, e1 - 0.03]) { const [x, z] = Q(t); b.box(x, y0 + 0.03, z, 0.06, HEAD - 0.1, 0.05, PORTAL, 'paint', ry); }
        { const [x, z] = Q((e0 + e1) / 2); b.box(x, y0 + 0.03, z, q, 0.1, 0.05, PORTAL, 'paint', ry); b.box(x, y0 + HEAD - 0.15, z, q, 0.08, 0.05, PORTAL, 'paint', ry); }
        for (const o of [in_ - 0.07, in_ + 0.07]) { const [x, z] = Q(lead + (s < 0 ? -0.09 : 0.09), o); b.cyl(x, y0 + 0.75, z, 0.022, 0.85, HANDLE, 'chrome', 8); for (const hy of [0.85, 1.5]) { const [sx, sz] = Q(lead + (s < 0 ? -0.09 : 0.09), (o + in_) / 2); b.box(sx, y0 + hy, sz, 0.03, 0.03, 0.07, HANDLE, 'chrome', ry); } }
        void d;
    }
    ctx.add(b.build('glasshouse-frame'));
    ctx.add(fine.build('glasshouse-glazing-bars', { castShadow: false }));

    // ---- what a body meets: the four glass walls, open exactly at the two slid-open doorways
    const wallC = (pa, pb) => ctx.collider({ wall: true, ax: pa[0], az: pa[1], bx: pb[0], bz: pb[1], y0a: y0 - 1, y1a: y0 + 8, y0b: y0 - 1, y1b: y0 + 8, nx: 0, nz: 1, intended: true, source: 'w329416207' });
    const solid = [
        [at(-HL, -HW), at(-HL, HW)], [at(-HL, HW), at(HL, HW)],
        [at(HL, HW), at(HL, dS.clear)], [at(HL, -dS.clear), at(HL, -HW)],
        [at(HL, -HW), at(dW.c + dW.clear, -HW)], [at(dW.c - dW.clear, -HW), at(-HL, -HW)],
    ];
    if (gallery) solid.shift(); // the connector polygon owns this shared wall
    for (const [pa, pb] of solid) wallC(pa, pb);

    // ---- routes: through the hall from one door to the other, joined to the mapped paths at both ends
    const sOut = at(HL + 1.6, 0), wOut = at(dW.c, -HW - 1.6);
    const route = [sOut, at(HL, 0), at(HL - 2.2, 0), at(clamp(dW.c + 4, -HL + 3, HL - 4), 0), at(dW.c, -HW + 2.4), at(dW.c, -HW), wOut];
    return { cx, cz, y0, H, HL, HW, at, W3, rect, prof, doors, route, sOut, wOut, glass, bay,
        /** a point on the hall's long axis: t 0 at the north gable, 1 at the south gable */
        axis: (t, y = 0) => { const [x, z] = at(-HL + 2 * HL * t, 0); return { x, y: y0 + y, z }; },
        inside: (x, z, pad = 0) => { const a = (x - cx) * ux + (z - cz) * uz, bb = (x - cx) * vx + (z - cz) * vz; return Math.abs(a) < HL + pad && Math.abs(bb) < HW + pad; } };
}
