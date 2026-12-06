// Chihuly Garden and Glass for scenes/seattle-center.js (split out by spec 22): the Glasshouse with its suspended
// sculpture and the garden glass.
import * as THREE from '../../../vendor/three.module.min.js';
import { GeoBatch, rng, clamp, lerp, polyBox, inPoly, compactTriangles } from '../kit.js';
import { buildGlasshouse } from './seattle-center-glasshouse.js';

// ---------------------------------------------------------------------------- Chihuly Glasshouse + suspended sculpture + garden glass
/** a Chihuly "Persian"-like form: a shallow ruffled bowl / trumpet with a wavy rim (lathe + rim displacement) */
function persianGeometry(seed = 1) {
    const prof = []; for (let i = 0; i <= 5; i++) { const t = i / 5; prof.push(new THREE.Vector2(0.04 + 0.5 * Math.pow(t, 1.4), 0.32 * t * t - 0.05 * t)); }
    const g = new THREE.LatheGeometry(prof, 13), p = g.attributes.position, r = rng(seed);
    const lobes = 5 + Math.floor(r() * 4), ph = r() * 6;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = p.getY(i), rr = Math.hypot(x, z), a = Math.atan2(z, x); p.setY(i, y + Math.sin(a * lobes + ph) * 0.07 * rr * 2.2); }
    g.computeVertexNormals(); return g;
}
function glassForms(n, colors, { seed = 1, shape = 'tear' } = {}) {
    const g = shape === 'persian' ? persianGeometry(seed) : shape === 'sphere' ? new THREE.SphereGeometry(0.5, 14, 10) : shape === 'reed' ? new THREE.ConeGeometry(0.06, 1, 6) : (() => { const c = new THREE.ConeGeometry(0.16, 0.9, 7, 4); const p = c.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), a = y * 4; const x = p.getX(i), z = p.getZ(i); p.setXYZ(i, x * Math.cos(a) - z * Math.sin(a) + Math.sin(y * 6) * 0.05, y, x * Math.sin(a) + z * Math.cos(a)); } c.computeVertexNormals(); return c; })();
    const m = new THREE.MeshStandardMaterial({ roughness: 0.08, metalness: 0.0, transparent: true, opacity: 0.8, side: shape === 'persian' ? THREE.DoubleSide : THREE.FrontSide, emissive: '#ffffff', emissiveIntensity: 0.0, envMapIntensity: 1.6 });
    // These open bowls are thin glass surfaces, not enclosed solids. Draw both
    // faces together instead of submitting all 1,300 backfaces, then all fronts.
    // Geometry and opacity stay identical; only transparency blend order changes.
    m.forceSinglePass = shape === 'persian';
    // translucent glass: light through it (view-dependent, glowing face-on) + its own colour lit at night
    const GU = { uNight: { value: 0 } };
    m.onBeforeCompile = (sh) => { sh.uniforms.uNight = GU.uNight; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNight;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n { float fr = abs(dot(normalize(vViewPosition), normal)); totalEmissiveRadiance = diffuseColor.rgb * (0.28 + 0.5 * fr + uNight * 0.9); }'); };
    m.customProgramCacheKey = () => 'spotGlass2';
    m.userData.glassNight = GU.uNight;
    compactTriangles(g);
    const im = new THREE.InstancedMesh(g, m, n); im.castShadow = false; im.receiveShadow = false;
    const r = rng(seed), col = new THREE.Color();
    for (let i = 0; i < n; i++) im.setColorAt(i, col.set(colors[Math.floor(r() * colors.length)]));
    return { im, r };
}
function buildChihuly(ctx) {
    const d = ctx.data, g = ctx.ground;
    const gh = d.buildings.find((b) => b.id === 'w329416207');
    ctx.skipBuildings.add('w329416207');
    // (bb: the footprint's bounding box, kept for the garden layout west of the hall; the hall itself stands on the mapped
    // rectangle, see seattle-center-glasshouse.js)
    const bb = polyBox(gh.poly), D = bb.z1 - bb.z0;
    const G = buildGlasshouse(ctx, gh), { cx, cz, y0, H, HL } = G;
    /** the node of a mapped way nearest a point (the crowd's route network joins lines at shared nodes) */
    const nearest = (id, [px, pz], ok = () => true) => { let best = null, bd = 12; for (const [x, z] of d.ways.find((w) => w.id === id)?.pts || []) { const dd = Math.hypot(x - px, z - pz); if (dd < bd && ok(x, z)) { bd = dd; best = [x, z]; } } return best; };
    // the suspended sculpture: ≈ 30 m of red / orange / yellow / amber forms hanging under the ridge
    // ≈ 30 m long mass of ruffled red / orange / amber / yellow "Persian" forms layered under the ridge, opening outward
    const S = glassForms(1300, ['#c8161d', '#d7261e', '#e8541c', '#f07a1a', '#f6a21f', '#f9c63a', '#b8340f', '#e03a24', '#ff8c2a'], { seed: 7, shape: 'persian' });
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), r = S.r, up = new THREE.Vector3(0, 1, 0), dir = new THREE.Vector3();
    const axisY = y0 + H - 3.4, L0 = -HL + 3, L1 = HL - 3; // along the hall's own axis
    for (let i = 0; i < 1300; i++) {
        const t = r(), la = lerp(L0, L1, t), env = Math.sin(Math.PI * clamp(t * 1.08 - 0.04, 0, 1)) ** 0.5; // tapered ends
        const a = -Math.PI * (0.05 + 0.9 * r()) - Math.PI * 0 , rad = (1.6 + 1.3 * env) * (0.75 + 0.3 * r());          // lower half of the section (hangs)
        const [x, z] = G.at(la, Math.cos(a) * rad * 1.25), y = axisY + Math.sin(a) * rad * 0.9 + 0.8;
        { const [ex, ez] = G.at((r() - 0.5) * 0.6, Math.cos(a) * 1.25); dir.set(ex - cx, Math.sin(a) * 0.9, ez - cz).normalize(); } q.setFromUnitVectors(up, dir);
        q.multiply(new THREE.Quaternion().setFromEuler(e.set(0, r() * 6.28, 0)));
        const sc = (0.9 + r() * 1.5) * (0.7 + 0.5 * env); m4.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(sc, sc * (0.8 + r() * 0.5), sc)); S.im.setMatrixAt(i, m4);
    }
    // the hanging steel armature + cables to the ridge
    { const ab = new GeoBatch(), A = (la, y) => { const [x, z] = G.at(la, 0); return [x, y, z]; }; ab.rod(A(L0, axisY + 0.6), A(L1, axisY + 0.6), 0.08, '#2c3236', 'metal', 6); for (let la = L0; la <= L1 + 0.01; la += G.bay) ab.rod(A(la, axisY + 0.6), A(la, y0 + H - 0.3), 0.015, '#9aa0a4', 'steel', 3); ctx.add(ab.build('chihuly-armature')); }
    S.im.name = 'chihuly-suspended'; ctx.add(S.im);
    ctx.onNight((k) => ctx.scene.traverse((o) => { const u = o.material?.userData?.glassNight; if (u) u.value = k; }));
    // interior lighting at night: warm downlights in the Glasshouse (render lamp points, no posts)
    for (let la = -HL + 4; la < HL - 2; la += 8) { const [x, z] = G.at(la, 0); ctx.lampPoints.push({ x, z, y: y0 + 0.02, h: H - 1, noPost: true }); }
    // garden glass (outside, west of the Glasshouse): the yellow "sun", blue floats, red reeds, purple / white forms in the beds
    const sunC = { x: bb.x0 - 16, z: cz - 2 };
    const sun = glassForms(260, ['#f7d21d', '#f9e04a', '#f2b80f', '#ffe066'], { seed: 3 });
    for (let i = 0; i < 260; i++) { const r2 = sun.r, v = new THREE.Vector3(r2() - 0.5, r2() - 0.3, r2() - 0.5).normalize(); q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v); m4.compose(new THREE.Vector3(sunC.x + v.x * 0.9, g.heightAt(sunC.x, sunC.z) + 1.6 + v.y * 0.9, sunC.z + v.z * 0.9), q, new THREE.Vector3(1.4, 2.2, 1.4)); sun.im.setMatrixAt(i, m4); }
    sun.im.name = 'chihuly-sun'; ctx.add(sun.im);
    const floats = glassForms(70, ['#1c4fd6', '#2e6cf2', '#0e2f9c', '#4c3fb8', '#1a8fb0', '#d9d4ff'], { seed: 11, shape: 'sphere' });
    for (let i = 0; i < 70; i++) { const r2 = floats.r, x = bb.x0 - 30 + r2() * 14, z = cz + 6 + r2() * 12, s = 0.4 + r2() * 0.9; m4.compose(new THREE.Vector3(x, g.heightAt(x, z) + s * 0.4, z), q.identity(), new THREE.Vector3(s, s, s)); floats.im.setMatrixAt(i, m4); }
    ctx.add(floats.im);
    const reeds = glassForms(160, ['#c4161c', '#e0282e', '#7a1fa2', '#2a2a2a', '#1d7a3a'], { seed: 13, shape: 'reed' });
    for (let i = 0; i < 160; i++) { const r2 = reeds.r, x = bb.x0 - 34 + r2() * 26, z = cz - 22 + r2() * 10, h = 1.5 + r2() * 2.8; q.setFromEuler(e.set((r2() - 0.5) * 0.25, 0, (r2() - 0.5) * 0.25)); m4.compose(new THREE.Vector3(x, g.heightAt(x, z) + h / 2, z), q, new THREE.Vector3(1.2, h, 1.2)); reeds.im.setMatrixAt(i, m4); }
    ctx.add(reeds.im);
    // planting beds (dark mulch + dense shrubs) and the curved paths are painted; shrubs as instanced crowns
    const P = ctx.painter;
    P.circle(sunC.x, sunC.z, 6.5, '#2d6a2a', 'grass'); P.circle(sunC.x, sunC.z, 5.6, '#1d1a17', 'dirt');
    P.custom((x, T, k, isMask) => { if (isMask) return; x.strokeStyle = '#b9b5ab'; x.lineWidth = 3.2 * k; x.lineCap = 'round'; x.beginPath(); const [a1, a2] = T(bb.x0 - 4, bb.z0 - 6), [b1, b2] = T(sunC.x - 9, sunC.z - 14), [c1, c2] = T(sunC.x - 14, sunC.z + 8), [d1, d2] = T(bb.x0 - 4, bb.z1 + 4); x.moveTo(a1, a2); x.bezierCurveTo(b1, b2, c1, c2, d1, d2); x.stroke(); });
    const rr = rng(21), plaza = d.ways.find((w) => w.id === 'w329416215')?.pts; // (no shrub on the mapped Art Plaza paving or in the hall)
    for (let i = 0; i < 160; i++) { const x = bb.x0 - 40 + rr() * 38, z = bb.z0 - 14 + rr() * (D + 26); if (Math.hypot(x - sunC.x, z - sunC.z) < 7 || G.inside(x, z, 1.5) || (plaza && inPoly(x, z, plaza))) continue; ctx.trees.push({ x, z, kind: 'broad', s: rr() < 0.18 ? 0.45 + rr() * 0.3 : 0.22 + rr() * 0.15, c: rr() < 0.3 ? '#5a3a4a' : undefined }); }
    const staff = (() => { const [x, z] = G.at(HL + 1.3, G.doors[0].half + 0.9); return { x, z, look: G.at(HL + 9, G.doors[0].half + 0.9) }; })();
    return { cx, cz, bb, sunC, y0, H, glasshouse: G, staff,
        /** ground paint that has to go on after the mapped areas: the hall's floor and the paving from the mapped paths to its doors */
        paint(P) { const [dS, dW] = G.doors;
            P.poly(G.rect, '#77726a', 'slab');
            P.line([G.at(HL + 2.4, 0), [dS.x, dS.z]], 2.6, '#c7c2b6', 'slab', { cap: 'butt' }); P.line([G.at(dW.c, -G.HW - 2.4), [dW.x, dW.z]], 2.6, '#c7c2b6', 'slab', { cap: 'butt' }); },
        /** crowd routes: through the hall door to door, joined to the mapped ring path (w329416212) and the Art Plaza (w329416215) */
        crowdPaths: [[nearest('w329416212', G.sOut), ...G.route, nearest('w329416215', G.wOut, (x, z) => !G.inside(x, z, 1.5))].filter(Boolean)] };
}
export { buildChihuly };
