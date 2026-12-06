// The winter rink on a mapped `leisure=ice_rink` outline (Patinoarul Cișmigiu, OSM way 1508293151): the ice
// (rink-ice.js), boards with a kick strip, a snow bank and a gate, floodlight masts with strings of bulbs between
// them, the skate-rental hut on the shore with a gangway to the gate, the other skaters (rink-skaters.js, the crowd's
// 'skate' pose), an attendant at the hut, and the skating itself (skating.js). W / ↑ pushes off in strokes, A / D lean
// into a turn, S / ↓ is the snow-plough stop (the touch stick works too); three clean laps with the others is the
// activity. The outline and the place are mapped; the build of everything on it is estimated
// (game/research/bucharest-spots.md). Nothing here exists outside the winter season.
//
//   skateRink(ctx, { ring, y, stand: { x, z }, shore?: { x, z, ux, uz, y }, winter(s), source, onDone })
//     → { start(s), active(), debug(), body(), sim, skaters, gate, check() }
//   body(): what a first-person body needs while the visitor skates (skating.js `body`: phase, stride, lean, speed,
//   slip, plough, down, yaw), or null off the ice.
import * as THREE from '../../vendor/three.module.min.js';
import { GeoBatch, distPolyline, distSeg, textPlane } from './kit.js';
import { activityFlow } from './participation.js';
import { Crowd } from './people.js';
import { createSkating, skatingLane, SKATE } from './skating.js';
import { createRinkSkaters, STYLE } from './rink-skaters.js';
import { iceSheet, bladeMarks, iceSpray, iceGlints, iceReflections, skateFeet, rinkNight, MAX_FLOODS } from './rink-ice.js';
import { castPeople, createVoice, panelLine } from './spot-cast.js';
import { railing } from './props.js';

// [Romanian, English]; reviewed list: game/research/bucharest-spots.md
export const SKATE_LINES = {
    size: ['Ce mărime purtați?', 'What size do you wear?'],
    only42: ['Avem doar 42.', 'We only have 42.'],
    go: ['Trei ture, în sensul celorlalți. Și nu vă țineți de mantinelă!', "Three laps, the same way as the others. And don't hang on to the boards!"],
    kid: ['Nu-i nimic, nenea, și eu am căzut!', "It's all right, mister, I fell too!"],
    boards: ['Mantinela nu se dă la o parte!', "The boards won't step aside!"],
    lap: [['Una!', 'One!'], ['Două! Încă una.', 'Two! One more.']],
    done: ['Trei ture întregi. Și 42-ul v-a venit bine, nu?', 'Three whole laps. And the 42s fitted after all, didn\'t they?'],
    closed: ['Patinoarul se face la iarnă.', 'The rink goes up in winter.'],
};
// estimates (m): the boards, the gate, the masts and their strings, the hut
export const RINK_BUILD = { board: 1.05, kick: .2, gate: 2, masts: 8, mast: 6.2, string: 4.3, bulb: .78, sag: .45, hut: [3.4, 2.3, 2.35], gangway: 1.9 };
const WARM = new THREE.Color(1, .88, .7);

/** one vertex-coloured material for everything built on the rink: at night the floodlights and bulbs light it (its own
 *  colour, warm), so the edge of the rink shows on every quality tier, also where no real light reaches */
function litMaterial() {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7, metalness: .05 });
    m.onBeforeCompile = (sh) => { sh.uniforms.uRinkNight = rinkNight;
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uRinkNight;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.88, 0.7) * uRinkNight * 0.5;'); };
    m.customProgramCacheKey = () => 'rink-lit-1'; m.name = 'rink-lit';
    return m;
}

export function skateRink(ctx, { ring, y, stand, shore = null, winter, source, onDone }) {
    const flow = activityFlow(ctx), closed = [...ring, ring[0]], iceY = y, B = RINK_BUILD, G = ctx.ground;
    const cx = ring.reduce((a, p) => a + p[0], 0) / ring.length, cz = ring.reduce((a, p) => a + p[1], 0) / ring.length;
    const root = new THREE.Group(); root.name = 'winter-rink'; root.visible = false; root.userData.noFloor = true; ctx.add(root);
    const walk = new THREE.Group(); walk.name = 'winter-rink-gangway'; walk.visible = false; ctx.add(walk);   // (a floor people walk on)
    const summer = new THREE.Group(); summer.name = 'rink-shore-gate-closed'; ctx.add(summer);                // (the lake railing across the gangway's place, the rest of the year)
    const seasonal = []; // colliders of things that are only there in winter (or only outside it): [collider, winter?]
    const wall = (ax, az, bx, bz, y0, y1, inWinter = true) => { const c = ctx.collider({ wall: true, ax, az, bx, bz, y0a: y0, y1a: y1, y0b: y0, y1b: y1, x: (ax + bx) / 2, z: (az + bz) / 2, r: Math.hypot(bx - ax, bz - az) / 2 + .5 }); seasonal.push({ c, y0, y1, inWinter }); return c; };
    const lit = litMaterial(), b = new GeoBatch(), V = ([x, z], yy) => [x, yy, z];
    const both = (p0, p1, p2, p3, c) => { b.quad(p0, p1, p2, p3, c, 'paint'); b.quad(p1, p0, p3, p2, c, 'paint'); };
    // ---- where things are: the gate is the point of the outline nearest the hut; the visitor steps on a few metres in
    const cq = distPolyline(stand.x, stand.z, closed), toRink = Math.atan2(cq.cx - stand.x, cq.cz - stand.z);
    const inX = cx - cq.cx, inZ = cz - cq.cz, inL = Math.hypot(inX, inZ) || 1, gate = { x: cq.cx, z: cq.cz, nx: inX / inL, nz: inZ / inL, w: B.gate }; // (n: onto the ice)
    const lanes = [skatingLane(ring, .62), skatingLane(ring, .8)];
    const entry = (() => { const x = gate.x + gate.nx * 3.2, z = gate.z + gate.nz * 3.2, k = distPolyline(x, z, lanes[1]), a = lanes[1][k.i], c = lanes[1][k.i + 1], t = Math.atan2(c[0] - a[0], c[1] - a[1]); return { x, z, yaw: t }; })();

    // ---- the ice, its platform edge, the boards (white panels, a blue kick strip and top rail), a snow bank, the gate
    const outward = (A, C) => { let nx = -(C[1] - A[1]), nz = C[0] - A[0]; const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l; const mx = (A[0] + C[0]) / 2, mz = (A[1] + C[1]) / 2; if (nx * (mx - cx) + nz * (mz - cz) < 0) { nx = -nx; nz = -nz; } return [nx, nz]; };
    for (let i = 1; i < closed.length; i++) {
        const A = closed[i - 1], C = closed[i], L = Math.hypot(C[0] - A[0], C[1] - A[1]) || 1, [ox, oz] = outward(A, C);
        ctx.collider({ wall: true, ax: A[0], az: A[1], bx: C[0], bz: C[1], y0a: iceY - 2, y1a: iceY + 1.2, y0b: iceY - 2, y1b: iceY + 1.2, x: (A[0] + C[0]) / 2, z: (A[1] + C[1]) / 2, r: L / 2 + .5 });
        // (the gate: the boards open B.gate wide round the point nearest the hut)
        const q = distSeg(gate.x, gate.z, A[0], A[1], C[0], C[1]), h = q.d < B.gate / 2 ? Math.sqrt((B.gate / 2) ** 2 - q.d * q.d) / L : 0, at = (t) => [A[0] + (C[0] - A[0]) * t, A[1] + (C[1] - A[1]) * t];
        const pieces = h > 0 ? [[0, Math.max(0, q.t - h)], [Math.min(1, q.t + h), 1]].filter(([t0, t1]) => t1 - t0 > 1e-3) : [[0, 1]];
        for (const [t0, t1] of pieces) { const P = at(t0), Q = at(t1);
            both(V(P, iceY), V(Q, iceY), V(Q, iceY + B.kick), V(P, iceY + B.kick), '#2f5d8a'); both(V(P, iceY + B.kick), V(Q, iceY + B.kick), V(Q, iceY + B.board), V(P, iceY + B.board), '#f1f3f4');
            b.rod(V(P, iceY + B.board + .03), V(Q, iceY + B.board + .03), .05, '#2f5d8a', 'paint', 5); b.rod(V(P, iceY), V(P, iceY + B.board + .05), .05, '#2f5d8a', 'paint', 5);
            if (t1 < 1) b.rod(V(Q, iceY), V(Q, iceY + B.board + .05), .05, '#2f5d8a', 'paint', 5);
            // shovelled snow along the foot of the boards, on the ice side
            const Pi = [P[0] - ox * .34, P[1] - oz * .34], Qi = [Q[0] - ox * .34, Q[1] - oz * .34]; b.quad(V(Pi, iceY + .012), V(Qi, iceY + .012), V(Q, iceY + .17), V(P, iceY + .17), '#f4f7fa', 'paint'); }
        // the edge of the platform the ice is laid on, down to the water
        const Po = [A[0] + ox * .1, A[1] + oz * .1], Qo = [C[0] + ox * .1, C[1] + oz * .1]; b.quad(V(Po, iceY - .5), V(Qo, iceY - .5), V(Qo, iceY + B.kick), V(Po, iceY + B.kick), '#27496b', 'paint'); b.quad(V(A, iceY + .02), V(C, iceY + .02), V(Qo, iceY + .02), V(Po, iceY + .02), '#27496b', 'paint');
    }
    // the gate: two posts and a leaf swung open onto the gangway
    { const tx = -gate.nz, tz = gate.nx; for (const s of [-1, 1]) b.box(gate.x + tx * s * B.gate / 2, iceY, gate.z + tz * s * B.gate / 2, .1, B.board + .35, .1, '#2f5d8a', 'paint', Math.atan2(tx, tz));
        const hx = gate.x + tx * B.gate / 2, hz = gate.z + tz * B.gate / 2, ex = hx - gate.nx * (B.gate - .15) + tx * .25, ez = hz - gate.nz * (B.gate - .15) + tz * .25; both([hx, iceY + .12, hz], [ex, iceY + .12, ez], [ex, iceY + B.board, ez], [hx, iceY + B.board, hz], '#f1f3f4'); b.rod([hx, iceY + B.board + .03, hz], [ex, iceY + B.board + .03, ez], .04, '#2f5d8a', 'paint', 5); }

    // ---- floodlight masts on the boards, strings of bulbs from mast to mast
    const per = (() => { const cum = [0]; for (let i = 1; i < closed.length; i++) cum.push(cum[i - 1] + Math.hypot(closed[i][0] - closed[i - 1][0], closed[i][1] - closed[i - 1][1])); const L = cum[cum.length - 1];
        return { L, at(s) { s = ((s % L) + L) % L; let i = 1; while (i < closed.length - 1 && cum[i] < s) i++; const t = (s - cum[i - 1]) / (cum[i] - cum[i - 1] || 1), A = closed[i - 1], C = closed[i]; return { x: A[0] + (C[0] - A[0]) * t, z: A[1] + (C[1] - A[1]) * t, o: outward(A, C) }; }, of(x, z) { const q = distPolyline(x, z, closed); return cum[q.i] + Math.hypot(q.cx - closed[q.i][0], q.cz - closed[q.i][1]); } }; })();
    const masts = [], lens = new GeoBatch(), bulbs = [], rinkLamps = [], floods = [], glints = [];
    { const s0 = per.of(gate.x, gate.z) + per.L / B.masts / 2;
        for (let i = 0; i < B.masts; i++) { const p = per.at(s0 + i * per.L / B.masts), [ox, oz] = p.o, x = p.x + ox * .16, z = p.z + oz * .16, yaw = Math.atan2(-ox, -oz), top = iceY + B.mast;
            b.cyl(x, iceY - .4, z, .07, B.mast + .4, '#3a4046', 'paint', 6, .7); b.rod([x, top - .1, z], [x - ox * 1.1, top + .12, z - oz * 1.1], .035, '#3a4046', 'paint', 5);
            for (const sd of [-1, 1]) { const hx = x - ox * 1.05 - oz * sd * .28, hz = z - oz * 1.05 + ox * sd * .28; b.boxC(hx, top + .1, hz, .36, .12, .3, '#2b3035', 'paint', yaw, .5); lens.boxC(hx - ox * .05, top + .03, hz - oz * .05, .3, .03, .24, '#ffffff', 'glow', yaw, .5); }
            const m = { x, z, ox, oz, hx: x - ox * 1.05, hz: z - oz * 1.05, top }; masts.push(m);
            // the real lights the game's lamp pool gives the nearest masts (render-lamps.js), a pool on the ice under each
            rinkLamps.push({ x: m.hx, z: m.hz, y: iceY, h: (B.mast + .1) / .9625, noPost: true });
            floods.push({ x: m.x - ox * 7.5, z: m.z - oz * 7.5 }); glints.push({ x: m.hx, y: top, z: m.hz, size: .45, gain: 1.5 });
            }
        for (let i = 0; i < masts.length; i++) { const A = masts[i], C = masts[(i + 1) % masts.length], L = Math.hypot(C.x - A.x, C.z - A.z), n = Math.max(2, Math.round(L / B.bulb)), ys = iceY + B.string; let prev = null;
            for (let k = 0; k <= n; k++) { const t = k / n, x = A.x + (C.x - A.x) * t, z = A.z + (C.z - A.z) * t, yy = ys - B.sag * 4 * t * (1 - t), cur = [x, yy, z];
                if (prev) both(prev, cur, [cur[0], cur[1] + .014, cur[2]], [prev[0], prev[1] + .014, prev[2]], '#1b1d20');
                if (k > 0 && k < n) { bulbs.push([x, yy - .05, z]); if (k % 2) glints.push({ x, y: yy - .05, z, size: .1, gain: .55 }); } prev = cur; } }
    }
    // ---- the rental hut on the shore, its counter to the alley (a timber cabin: estimated), the attendant in front of it
    const hut = { x: stand.x + Math.sin(toRink) * 2.55, z: stand.z + Math.cos(toRink) * 2.55, fx: -Math.sin(toRink), fz: -Math.cos(toRink) }; hut.ux = hut.fz; hut.uz = -hut.fx; hut.y = G.heightAt(hut.x, hut.z);
    let sign = null;
    { const [W, D, H] = B.hut, yaw = Math.atan2(hut.fx, hut.fz), P = (u, v, yy = 0) => [hut.x + hut.ux * u + hut.fx * v, hut.y + yy, hut.z + hut.uz * u + hut.fz * v], bx = (u, v, y0, w, h, d, c) => { const p = P(u, v, y0); b.box(p[0], p[1], p[2], w, h, d, c, 'paint', yaw); };
        bx(0, 0, -.25, W + .2, .37, D + .2, '#6b5236');                                                   // plinth
        bx(0, -D / 2 + .05, .12, W, H - .12, .1, '#8a6a48'); for (const s of [-1, 1]) bx(s * (W / 2 - .05), 0, .12, .1, H - .12, D, '#8a6a48');   // back and sides
        bx(0, D / 2 - .05, .12, W, .95, .1, '#7c5d3e'); bx(0, D / 2 - .05, 1.92, W, H - 1.92, .1, '#7c5d3e');   // the counter's wall and the fascia over the opening
        for (const s of [-1, 1]) bx(s * (W / 2 - .06), D / 2 - .05, 1.07, .12, .85, .1, '#7c5d3e');
        bx(0, D / 2 + .08, 1.03, W - .1, .05, .42, '#5e4630');                                             // counter top
        { const p = P(0, .1, H); b.box(p[0], p[1], p[2], W + .5, .09, D + .7, '#4b3a2a', 'paint', yaw, .07); b.box(p[0], p[1] + .08, p[2], W + .44, .1, D + .62, '#f4f7fa', 'paint', yaw, .07); }   // the roof, snow on it
        for (const [sy, c] of [[.95, '#5e4630'], [1.45, '#5e4630']]) bx(0, -D / 2 + .3, sy, W - .3, .04, .4, c);    // two shelves of skates behind the counter
        for (let k = 0; k < 9; k++) for (const [sy, col] of [[.99, k % 2 ? '#e9e9e4' : '#17181a'], [1.49, k % 3 ? '#17181a' : '#e9e9e4']]) { bx(-W / 2 + .45 + k * .31, -D / 2 + .3, sy + .035, .09, .2, .26, col); bx(-W / 2 + .45 + k * .31, -D / 2 + .3, sy, .02, .035, .3, '#c9ccd2'); }
        { const p = P(0, -D / 2 + .11, 1.72), g = new THREE.BoxGeometry(W - .24, .5, .02); lens.add(g, 'glow', new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw), new THREE.Vector3(1, 1, 1)), '#ffffff'); g.dispose(); }   // the lit back of the hut
        sign = textPlane('ÎNCHIRIERI PATINE', 2.5, .3, { bg: '#f1f3f4', fg: '#2f5d8a', border: '#2f5d8a', emissive: true, emissiveIntensity: .12 }); const sp = P(0, D / 2 + .012, 2.12); sign.position.set(...sp); sign.rotation.y = yaw; root.add(sign);
        const c = ctx.box(hut.x, hut.z, W / 2 + .1, D / 2 + .1, Math.atan2(-hut.uz, hut.ux), { y0: hut.y - 2, y1: hut.y + H + .5 }); seasonal.push({ c, y0: hut.y - 2, y1: hut.y + H + .5, inWinter: true, box: true });
        rinkLamps.push({ x: hut.x + hut.fx * 1.6, z: hut.z + hut.fz * 1.6, y: hut.y, h: 2.3 / .9625, noPost: true });   // (the light of the open counter on the people in front of it)
    }
    // ---- the gangway from the shore to the gate (timber, handrails), where the lake railing has its gate
    let gangway = null;
    if (shore) {
        const ax = shore.x, az = shore.z, gx = gate.x - gate.nx * .05, gz = gate.z - gate.nz * .05, L = Math.hypot(gx - ax, gz - az) || 1, dx = (gx - ax) / L, dz = (gz - az) / L, sx = -dz, sz = dx, hw = B.gangway / 2, y0 = shore.y + .02, y1 = iceY + .1;
        const s0 = -.75, yAt = (s) => y0 + (y1 - y0) * Math.max(0, Math.min(1, (s - .3) / (L - 1.3))), at = (s, o, dy = 0) => [ax + dx * s + sx * o, yAt(s) + dy, az + dz * s + sz * o], n = Math.max(2, Math.ceil(L / 1.1)), d = new GeoBatch();
        for (let k = 0; k < n; k++) { const sa = s0 + (L - s0) * k / n, sb = s0 + (L - s0) * (k + 1) / n, c = k % 3 ? '#8a6a48' : '#7c5d3e';
            d.quad(at(sa, -hw), at(sa, hw), at(sb - .03, hw), at(sb - .03, -hw), c, 'paint'); d.quad(at(sa, hw, -.1), at(sa, -hw, -.1), at(sb, -hw, -.1), at(sb, hw, -.1), '#5e4630', 'paint');
            for (const o of [-hw, hw]) { d.quad(at(sa, o), at(sb, o), at(sb, o, -.1), at(sa, o, -.1), '#6b5236', 'paint'); d.quad(at(sb, o), at(sa, o), at(sa, o, -.1), at(sb, o, -.1), '#6b5236', 'paint'); } }
        for (let s = 1.2; s < L - .6; s += 2.6) for (const o of [-hw + .12, hw - .12]) { const p = at(s, o); d.cyl(p[0], shore.level - 1.2, p[2], .08, p[1] - shore.level + 1.1, '#4b3a2a', 'paint', 6); }
        for (const o of [-hw + .06, hw - .06]) { const line = [0, L - .12].map((s) => { const p = at(s, o); return [p[0], p[2]]; }); railing(d, line, (x, z) => yAt((x - ax) * dx + (z - az) * dz), { h: 1, post: 1.9, color: '#5e4630', r: .028 }); wall(line[0][0], line[0][1], line[1][0], line[1][1], shore.level - 3, y0 + 2.2); }
        const deck = d.build('winter-rink-gangway-deck', { matOverrides: { paint: lit, metal: lit } }); walk.add(deck);
        G.addPoly([at(s0, -hw), at(s0, hw), at(L, hw), at(L, -hw)].map(([x, , z]) => [x, z]), (x, z) => yAt((x - ax) * dx + (z - az) * dz), shore.level - 2);
        // the rest of the year the lake railing runs across (drawn like the lake's own), with its collider
        const e0 = [ax - shore.ux * shore.w / 2, az - shore.uz * shore.w / 2], e1 = [ax + shore.ux * shore.w / 2, az + shore.uz * shore.w / 2], sr = new GeoBatch();
        railing(sr, [e0, e1], () => shore.y, { h: .75, post: 2.4, color: '#22292a', r: .022 }); summer.add(sr.build('rink-shore-railing'));
        wall(e0[0], e0[1], e1[0], e1[1], shore.level - 3, shore.level + 4, false);
        gangway = { from: { x: ax, z: az }, to: { x: gx, z: gz }, length: +L.toFixed(1), width: B.gangway, landing: { x: ax + dx * (L - 1.1), z: az + dz * (L - 1.1) } };
    }
    root.add(b.build('winter-rink-built', { matOverrides: { paint: lit } }));
    const glow = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, color: '#4a4c50' }), lensMesh = lens.build('winter-rink-lights', { castShadow: false, matOverrides: { glow } }); root.add(lensMesh);
    const ice = iceSheet(ring, iceY, { floods: floods.slice(0, MAX_FLOODS).map((f) => ({ x: f.x, z: f.z })) }); root.add(ice);
    const bulbGeo = new THREE.OctahedronGeometry(.05); bulbGeo.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(bulbGeo.attributes.position.count * 3).fill(1), 3));
    const bulbMesh = new THREE.InstancedMesh(bulbGeo, glow, bulbs.length); { const m = new THREE.Matrix4(); bulbs.forEach((p, i) => bulbMesh.setMatrixAt(i, m.makeTranslation(p[0], p[1], p[2]))); }
    bulbMesh.name = 'winter-rink-bulbs'; bulbMesh.castShadow = false; bulbMesh.frustumCulled = false; root.add(bulbMesh);
    const glintMesh = iceGlints(ring, iceY, glints); root.add(glintMesh);
    const marks = bladeMarks(iceY + .006), spray = iceSpray(iceY), mirror = iceReflections(ring, iceY, 16); root.add(mirror.mesh, marks.mesh, spray.points);
    ctx.onNight((k) => { rinkNight.value = k; glow.color.setRGB(.29 + 1.4 * k, .3 + .78 * k, .31 + .14 * k); glintMesh.visible = k > .02; if (sign) sign.material.emissiveIntensity = .12 + .7 * k; });

    // ---- the other skaters: rink-skaters.js moves them, the crowd draws them in its 'skate' pose
    const sim = createRinkSkaters(ring);
    const skaters = new Crowd({ ground: G, city: 'bucharest', walkers: 0, paths: [], seed: 1883, personas: { local_young: 1 },
        groups: sim.bodies.map((q) => ({ x: q.x, z: q.z, r: 0, n: 1, act: 'watch', y: iceY, personas: [q.persona], fixedYaw: true, yaw: q.yaw })) });
    skaters.group.name = 'winter-rink-skaters'; skaters.group.visible = false; ctx.add(skaters.group);
    skaters.peds.forEach((p, i) => { const q = sim.bodies[i]; p.driven = true; p.pose = null; p.kid = q.kid; p.skate = q.skate; p.role = q.unit.role; });
    let me = null; // (the visitor on the ice: the others skate round them)
    const stepSkaters = (dt) => {
        sim.step(dt, me);
        skaters.peds.forEach((p, i) => { const q = sim.bodies[i]; p.x = q.x; p.z = q.z; p.y = iceY; p.yaw = p.tyaw = q.yaw; p.speed = q.speed; p.pose = null;
            skateFeet(q.x, q.z, q.yaw, q.skate.phase, q.skate.k, q.skate.style === STYLE.plough ? 1 : 0, (f, x, z, on) => marks.mark(i * 2 + f, x, z, on && q.speed > .3));
            if (q.skate.style === STYLE.plough && q.speed > 1.2 && Math.random() < dt * 9) spray.burst(q.x + Math.sin(q.yaw) * .25, q.z + Math.cos(q.yaw) * .25, Math.sin(q.yaw), Math.cos(q.yaw), 3, q.speed * .5); });
        skaters.peds.forEach((p, i) => mirror.set(i, p.x, p.z, (p.kid ? 1.25 : 1.7), p.kid ? .24 : .3)); mirror.show(skaters.peds.length);
        skaters.update(dt, null, null);
    };
    // ---- the attendant in front of the hut (fictional), facing whoever comes up the alley
    const cast = castPeople(ctx, [{ x: stand.x, y: G.heightAt(stand.x, stand.z), z: stand.z, yaw: toRink /* (her back to the hut, facing the alley) */, pose: 'stand', dress: { top: '#b3262e', bottom: '#2b2f36', skin: '#d9b08f', hair: '#3a2a20', acc: '#f1f3f4' } }], { name: 'rink-attendant-fictional' });
    cast.object.visible = false;
    const voice = createVoice(), ATT = {}, KID = {}, attMouth = cast.mouth(0);
    let ride = null, rewarded = false, strokeT = 0;
    const fade = (then) => { const o = document.createElement('div'); o.style.cssText = 'position:fixed;inset:0;background:#000;opacity:0;transition:opacity .25s;pointer-events:none;z-index:40'; document.body.append(o);
        requestAnimationFrame(() => { o.style.opacity = '1'; }); setTimeout(() => { then(); o.style.opacity = '0'; setTimeout(() => o.remove(), 300); }, 260); };
    const restore = (s) => { if (!ride) return; const back = ride.back; ride = null; me = null; s.ctl.active = true; s.ctl.teleport(back.x, back.z, back.heading); s.ctl.place?.(); };
    const api = {
        active: () => !!ride, entry, lanes, skaters, sim, gate, hut, gangway, masts, attendant: { fictional: true, ...stand }, source, marks, spray,
        counts: { masts: masts.length, bulbs: bulbs.length, glints: glints.length, skaters: sim.bodies.length },
        debug: () => ride && { phase: ride.phase, ...(ride.sk ? { ...ride.sk.state, speed: ride.sk.speed } : {}) },
        /** the skating state a first-person body poses from (skating.js `body`), or null when the visitor is not on the ice */
        body: () => (ride?.sk ? ride.sk.body : null),
        /** how the skaters stand right now (the rink check): the least clearance between two of them (or one and the visitor), and what each is shown doing */
        check: () => ({ ...sim.clearance(me), shown: skaters.peds.map((p) => p.shown), slow: sim.units.map((u) => +u.slow.toFixed(1)), states: sim.units.map((u) => u.state), t: sim.t }),
        /** dev / the rink check: run the skaters `dt` on; somebody standing on the ice at { x, z } (null = nobody) */
        step: (dt) => stepSkaters(dt), standOn: (at) => { if (!ride) me = at ? { x: at.x, z: at.z, vx: 0, vz: 0, r: SKATE.body } : null; },
        start(s) {
            if (ride) return false;
            if (!winter(s)) { s.ui.toast('⛸ ' + SKATE_LINES.closed[0], SKATE_LINES.closed[1] + ' Choose winter to skate; in the other seasons the boats are out.'); return false; }
            const touch = document.body.classList.contains('touch'), E = touch ? '' : ' (E)';
            return flow.begin(s, { title: '⛸ Patinoarul Cișmigiu', action: 'Tell her your shoe size' + E, cameraRide: true, ride: true,
                help: (touch ? 'Stick up pushes off, sideways leans into a turn, down is the snow-plough stop.' : 'W / ↑ push off, A / D lean into a turn, S / ↓ snow-plough stop; look with the mouse.') + ' Three laps the way the others skate. Hitting the boards at speed or a skater is a fall, and that lap starts again.',
                started(_s, r) { const p = s.position; ride = { phase: 'ask', t: 0, look: 0, pitch: -.05, tumble: 0, sway: 0, back: { x: p.x, z: p.z, heading: s.ctl.heading } }; rewarded = false;
                    voice.onLine = panelLine(r);
                    voice.say(s, ATT, attMouth, SKATE_LINES.size, { now: true }); r.status.textContent = 'The attendant looks at your shoes.'; s.ctl.active = false; },
                actioned(_s, r) {
                    if (ride.phase === 'ask') { ride.phase = 'fit'; ride.t = 0; r.busy = true; voice.say(s, ATT, attMouth, SKATE_LINES.only42, { now: true }); voice.say(s, ATT, attMouth, SKATE_LINES.go); r.status.textContent = 'You lace up a pair of 42s.'; }
                    else if (ride.phase === 'skate') { r.busy = true; ride.phase = 'leaving'; fade(() => flow.cancel('ashore')); }
                },
                update(dt, _s, r) {
                    if (!ride) return; ride.t += dt; voice.update(dt, s);
                    if (ride.phase === 'ask' || ride.phase === 'fit') { // (still standing by the attendant, looking at her)
                        const lk = s.input?.takeLook?.(); void lk;
                        if (ride.phase === 'fit' && ride.t > 3.4) { ride.phase = 'lacing'; fade(() => { if (!ride) return; ride.phase = 'skate'; ride.sk = createSkating(ring, entry); r.busy = false; r.button.textContent = 'Leave the ice' + E; r.ui.querySelector('[data-leave]').hidden = true; }); }
                        return; }
                    if (ride.phase !== 'skate') return;
                    const inp = s.input || {}, sk = ride.sk, st = sk.state, events = sk.step(dt, { push: Math.max(-1, Math.min(1, inp.throttle || 0)), turn: Math.max(-1, Math.min(1, inp.steer || 0)) }, sim.bodies);
                    me = { x: st.x, z: st.z, vx: st.vx, vz: st.vz, r: SKATE.body };
                    strokeT -= dt;
                    for (const e of events) {
                        if (e === 'fall-boards' || e === 'fall-skater') { s.sound?.play?.('thump', .5); const kid = skaters.peds.filter((p) => p.kid).sort((a, c) => Math.hypot(a.x - st.x, a.z - st.z) - Math.hypot(c.x - st.x, c.z - st.z))[0];
                            if (st.falls % 2 === 1 || e === 'fall-skater') voice.say(s, KID, { get x() { return kid.x; }, y: iceY + 1.35, get z() { return kid.z; } }, SKATE_LINES.kid, { now: true }); else voice.say(s, ATT, attMouth, SKATE_LINES.boards, { now: true }); }
                        else if (e === 'lap' && st.laps < SKATE.laps) { s.sound?.play?.('chime', .15); voice.say(s, ATT, attMouth, SKATE_LINES.lap[st.laps - 1], { now: true }); }
                        else if (e === 'done' && !rewarded) { rewarded = true; s.sound?.play?.('chime', .2); voice.say(s, ATT, attMouth, SKATE_LINES.done, { now: true }); onDone?.(s); }
                        else if (e === 'stroke' && strokeT <= 0) { strokeT = .3; s.sound?.play?.('blade', .5 + .08 * sk.speed); }
                        else if (e === 'spray') { const l = Math.hypot(st.vx, st.vz) || 1; spray.burst(st.x + st.vx / l * .3, st.z + st.vz / l * .3, st.vx / l, st.vz / l, 9, 1 + sk.speed * .45); s.sound?.play?.('scrape', .4 + .08 * sk.speed); }
                    }
                    // the lines the visitor's own blades leave
                    if (st.down <= 0) skateFeet(st.x, st.z, st.yaw, st.stroke, st.stride, st.plough, (f, x, z, on) => marks.mark(1000 + f, x, z, on && sk.speed > .3, .25)); else { marks.mark(1000, 0, 0, false); marks.mark(1001, 0, 0, false); }
                    // the fall: a tumble forward onto the ice, a moment down, up again
                    const down = st.down > 0 ? Math.min(1, (SKATE.down - st.down) / .35, st.down / .5) : 0; ride.tumble += (down - ride.tumble) * Math.min(1, dt * 10);
                    const lk = inp.takeLook?.() || { dx: 0, dy: 0 }; ride.look = Math.max(-2.4, Math.min(2.4, ride.look - lk.dx * .0024)); ride.pitch = Math.max(-1.3, Math.min(.8, ride.pitch - lk.dy * .0024)); // (down to the skater's own boots)
                    if (Math.abs(lk.dx) < .01 && sk.speed > .5) ride.look *= Math.max(0, 1 - dt * .6);
                    // the head rides the stroke: over the carrying leg (away from the pushing one), down a little in each push,
                    // rolling into a turn and with the stroke, a touch forward at speed
                    const k = ride.tumble, sp = Math.min(1, sk.speed / 4), sn = Math.sin(st.stroke), sway = -.06 * st.stride * sn, dip = .035 * st.stride * Math.abs(sn) + .05 * st.plough + .03 * st.stride;
                    ride.sway += (sway - ride.sway) * Math.min(1, dt * 12);
                    s.ctl.rig.position.set(st.x - Math.cos(st.yaw) * ride.sway, iceY + 1.62 - dip - 1.15 * k, st.z + Math.sin(st.yaw) * ride.sway);
                    s.ctl.rig.rotation.set((ride.pitch - .03 * sp * st.stride) * (1 - k) - .95 * k, st.yaw + Math.PI + ride.look * (1 - k), (-st.lean * .15 * sp - .028 * st.stride * sn) * (1 - k) + .5 * k, 'YXZ');
                    s.ctl.body?.skate(dt, { x: st.x, y: iceY, z: st.z, heading: st.yaw + Math.PI, speed: sk.speed, push: inp.throttle || 0, pitch: ride.pitch, down: k, rig: s.ctl.rig }); // the skater's own legs, boots and blades (first-person-walk.js)
                    s.ctl.x = st.x; s.ctl.z = st.z;
                    r.progress.value = Math.min(1, (st.laps + Math.max(0, st.lapAngle) / (Math.PI * 2)) / SKATE.laps);
                    r.status.textContent = st.down > 0 ? 'Down on the ice… that lap starts again.' : st.done ? `Three laps done · ${sk.speed.toFixed(1)} m/s · skate on, or leave the ice` : `Lap ${Math.min(SKATE.laps, st.laps + 1)} of ${SKATE.laps} · ${sk.speed.toFixed(1)} m/s${st.wrongWay > 1.5 ? ' · the others skate the other way' : ''}`;
                },
                cancel() { restore(s); },
                complete() { restore(s); },
            });
        },
    };
    let shown = null;
    ctx.onUpdate((dt, s) => { const on = !!winter(s);
        if (shown !== on) { shown = on; root.visible = walk.visible = on; summer.visible = !on; skaters.group.visible = on; cast.object.visible = on;
            for (const q of seasonal) { const live = q.inWinter === on, y0 = live ? q.y0 : 1e6, y1 = live ? q.y1 : 1e6 + 1; if (q.box) { q.c.y0 = y0; q.c.y1 = y1; } else { q.c.y0a = q.c.y0b = y0; q.c.y1a = q.c.y1b = y1; } }
            // the masts' and the hut's lights join the visit's lamps for the season (light pools, and real lights for the nearest)
            if (s.r3d?.setLamps && s.spot?.lamps) s.r3d.setLamps(on ? [...s.spot.lamps, ...rinkLamps] : s.spot.lamps, { headMesh: s.spot.lampHeadMesh }); }
        if (on) { const d = Math.min(.1, dt); stepSkaters(d); marks.update(d); spray.update(d); } if (!ride) voice.update(dt, s); });
    (ctx.extras.sceneCleanups ||= []).push(() => { skaters.dispose(); skaters.group.removeFromParent(); marks.dispose(); spray.dispose(); mirror.dispose(); });
    return api;
}
