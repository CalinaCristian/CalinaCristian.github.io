// Chihuly Garden and Glass for scenes/seattle-center.js (split out by spec 22): the Glasshouse with its suspended
// sculpture and the garden glass.
import * as THREE from '../../../vendor/three.module.min.js';
import { GeoBatch, rng, clamp, lerp, polyBox, inPoly, distPolyline, compactTriangles } from '../kit.js';
import { buildGlasshouse } from './seattle-center-glasshouse.js';
import { galleryOpening, buildWalkway } from './chihuly-walkway.js';

// ---------------------------------------------------------------------------- Chihuly Glasshouse + suspended sculpture + garden glass
/** a Chihuly "Persian"-like form: a shallow ruffled bowl / trumpet with a wavy rim (lathe + rim displacement) */
function persianGeometry(seed = 1) {
    const prof = []; for (let i = 0; i <= 5; i++) { const t = i / 5; prof.push(new THREE.Vector2(0.04 + 0.5 * Math.pow(t, 1.4), 0.32 * t * t - 0.05 * t)); }
    const g = new THREE.LatheGeometry(prof, 13), p = g.attributes.position, r = rng(seed);
    const lobes = 5 + Math.floor(r() * 4), ph = r() * 6;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = p.getY(i), rr = Math.hypot(x, z), a = Math.atan2(z, x); p.setY(i, y + Math.sin(a * lobes + ph) * 0.07 * rr * 2.2); }
    g.computeVertexNormals(); return g;
}
function glassTendril() {
    const curve = new THREE.CatmullRomCurve3([
        [0, -.45, 0], [.09, -.15, .06], [-.08, .15, .14], [-.16, .34, 0],
        [-.04, .45, -.12], [.06, .37, -.06], [.025, .32, .005],
    ].map(p => new THREE.Vector3(...p)));
    const g = new THREE.TubeGeometry(curve, 12, 1, 5), p = g.attributes.position;
    const c = new THREE.Vector3(), v = new THREE.Vector3();
    for (let j = 0; j <= 12; j++) {
        const t = j / 12;
        curve.getPointAt(t, c);
        for (let i = j * 6; i < j * 6 + 6; i++) {
            v.fromBufferAttribute(p, i).lerp(c, 1 - .104 * (1 - t) ** .8);
            p.setXYZ(i, v.x, v.y, v.z);
        }
    }
    // The original tube normals follow the curve, including the seam at each ring.
    return g;
}
function glassForms(n, colors, { seed = 1, shape = 'tear' } = {}) {
    const g = shape === 'persian' ? persianGeometry(seed) : shape === 'sphere' ? new THREE.SphereGeometry(0.5, 12, 8) : shape === 'reed' ? new THREE.ConeGeometry(0.06, 1, 6) : glassTendril();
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
// The visitor map places Pacific Sun inside the circular walk, south of the
// Glasshouse. Use the actual garden boundary and reserve both sides of each
// path. The smaller planting and glass clusters are estimates within the beds.
function gardenLayout(data) {
    const garden = data.areas.find(a => a.id === 'w329416202').poly;
    const plaza = data.ways.find(w => w.id === 'w329416215').pts;
    const paths = data.ways.filter(w => w.k === 'footway' && w.pts.some(([x, z]) =>
        inPoly(x, z, garden) || inPoly(x, z, plaza)));
    const ring = paths.find(w => w.id === 'w329416212').pts;
    const box = polyBox(ring);
    const sunC = { x: (box.x0 + box.x1) / 2, z: (box.z0 + box.z1) / 2 };
    const margin = Math.min(box.x1 - box.x0, box.z1 - box.z0) / 2;
    const seats = data.furniture.bench;
    const inBed = (x, z, pad) => inPoly(x, z, garden) && distPolyline(x, z, garden).d > 1.7 + pad &&
        Math.hypot(x - sunC.x, z - sunC.z) > margin + pad &&
        seats.every(([bx, bz]) => Math.hypot(x - bx, z - bz) > 1.55 + pad) &&
        paths.every(w => distPolyline(x, z, w.pts).d > 1.45 + pad);
    // The game signs stand along the Galleries side of the mapped plaza, facing east.
    const edge = polyBox(plaza).x0;
    const plaques = [-9, -3, 3].map(z => ({ x: edge + 1.8, z, yaw: Math.PI / 2 }));
    const watch = ring.find(([x, z]) => x > sunC.x && z > sunC.z + 2);
    return { garden, sunC, inBed, plaques, watch };
}

// Keep the fixed instance budget. Fill the clusters with separated centres,
// falling back to a smaller count if the mapped paths leave too little room.
function cluster(batch, centres, count, pad, place) {
    const { im, r } = batch;
    const taken = [];
    for (let i = 0; i < count * 16 && taken.length < count; i++) {
        const [cx, cz, rx, rz] = centres[i % centres.length];
        const a = r() * 2 * Math.PI, d = Math.sqrt(r());
        const x = cx + Math.cos(a) * rx * d, z = cz + Math.sin(a) * rz * d;
        if (!pad(x, z) || taken.some(([u, v, sep]) => (x - u) ** 2 + (z - v) ** 2 < sep * sep)) continue;
        const sep = place(taken.length, x, z);
        taken.push([x, z, sep]);
    }
    im.count = taken.length;
}

function buildChihuly(ctx, gallery = null) {
    const d = ctx.data, g = ctx.ground;
    const gh = d.buildings.find((b) => b.id === 'w329416207');
    ctx.skipBuildings.add('w329416207');
    const { garden, sunC, inBed, plaques, watch } = gardenLayout(d);
    const G = buildGlasshouse(ctx, gh, gallery), { cx, cz, y0, H, HL } = G;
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
    const ab = new GeoBatch(), A = (la, y) => { const [x, z] = G.at(la, 0); return [x, y, z]; };
    ab.rod(A(L0, axisY + 0.6), A(L1, axisY + 0.6), 0.08, '#2c3236', 'metal', 6);
    for (let la = L0; la <= L1 + 0.01; la += G.bay) ab.rod(A(la, axisY + 0.6), A(la, y0 + H - 0.3), 0.015, '#9aa0a4', 'steel', 3);
    const base = g.heightAt(sunC.x, sunC.z);
    ab.cyl(sunC.x, base - .1, sunC.z, .25, 2.1, '#2c2923', 'metal', 10);
    ctx.add(ab.build('chihuly-armature'));
    S.im.name = 'chihuly-suspended'; ctx.add(S.im);
    ctx.onNight((k) => ctx.scene.traverse((o) => { const u = o.material?.userData?.glassNight; if (u) u.value = k; }));
    // interior lighting at night: warm downlights in the Glasshouse (render lamp points, no posts)
    for (let la = -HL + 4; la < HL - 2; la += 8) { const [x, z] = G.at(la, 0); ctx.lampPoints.push({ x, z, y: y0 + 0.02, h: H - 1, noPost: true }); }
    const sun = glassForms(260, ['#f7d21d', '#f9e04a', '#ef970e', '#ffe066', '#eb6917'], { seed: 3 });
    const centre = new THREE.Vector3(sunC.x, base + 2.05, sunC.z);
    const pos = new THREE.Vector3(), size = new THREE.Vector3(), twist = new THREE.Quaternion();
    for (let i = 0; i < sun.im.count; i++) {
        const t = 2 * sun.r() - 1, a = sun.r() * 2 * Math.PI, rad = Math.sqrt(1 - t * t);
        dir.set(rad * Math.cos(a), t, rad * Math.sin(a));
        q.setFromUnitVectors(up, dir).multiply(twist.setFromAxisAngle(up, sun.r() * Math.PI * 2));
        m4.compose(pos.copy(centre).addScaledVector(dir, 0.93), q, size.set(1.25, 1.65 + sun.r() * .75, 1.3));
        sun.im.setMatrixAt(i, m4);
    }
    ctx.circle(sunC.x, sunC.z, 1.95, 4.2);
    sun.im.name = 'chihuly-sun'; ctx.add(sun.im);
    const floats = glassForms(70, ['#1c4fd6', '#2e6cf2', '#0e2f9c', '#4c3fb8', '#1a8fb0', '#d9d4ff'], { seed: 11, shape: 'sphere' });
    floats.im.name = 'chihuly-floats';
    cluster(floats, [[-58, 18.3, 6, 4.5], [-54, 28, 10, 2.3]], 70, (x, z) => inBed(x, z, .54), (i, x, z) => {
        const s = .36 + floats.r() * .68;
        floats.im.setMatrixAt(i, m4.compose(pos.set(x, g.heightAt(x, z) + s * .46, z), q.identity(), size.setScalar(s)));
        return .52 + s * .5;
    });
    ctx.add(floats.im);
    const reeds = glassForms(160, ['#c4161c', '#e0282e', '#7a1fa2', '#2a2a2a', '#1d7a3a'], { seed: 13, shape: 'reed' });
    reeds.im.name = 'chihuly-reeds';
    cluster(reeds, [[-34.5, 12, 2.4, 4], [-34.6, -16.2, 3.8, 4], [-45.6, -20, 2.8, 6]], 160,
        (x, z) => inBed(x, z, .55), (i, x, z) => {
            const h = 1.5 + reeds.r() * 2.8;
            q.setFromEuler(e.set((reeds.r() - .5) * .16, 0, (reeds.r() - .5) * .16));
            reeds.im.setMatrixAt(i, m4.compose(pos.set(x, g.heightAt(x, z) + h / 2, z), q, size.set(1.2, h, 1.2)));
            return .3;
        });
    ctx.add(reeds.im);
    const rr = rng(21), bb = polyBox(garden), shrubs = [];
    for (let i = 0; i < 800 && shrubs.length < 135; i++) {
        const x = lerp(bb.x0, bb.x1, rr()), z = lerp(bb.z0, bb.z1, rr());
        if (!inBed(x, z, .8) || shrubs.some(t => Math.hypot(x - t.x, z - t.z) < 1.3)) continue;
        const near = mesh => {
            const a = mesh.instanceMatrix.array;
            for (let j = 12; j < mesh.count * 16; j += 16) if ((a[j] - x) ** 2 + (a[j + 2] - z) ** 2 < 1.44) return true;
            return false;
        };
        if (near(reeds.im) || near(floats.im)) continue;
        shrubs.push({ x, z, kind: 'shrub', s: .42 + rr() * .35, c: rr() < .25 ? '#5a3749' : '#4c6b35' });
    }
    ctx.trees.push(...shrubs);
    const staff = (() => { const [x, z] = G.at(HL + 1.3, G.doors[0].half + 0.9); return { x, z, look: G.at(HL + 9, G.doors[0].half + 0.9) }; })();
    const opening = galleryOpening(d);
    return { cx, cz, sunC, y0, H, glasshouse: G, staff, plaques, watch,
        wallOpenings: opening && !gallery ? [opening] : [],
        buildWalkway() { buildWalkway(ctx, opening, glassForms, gallery); },
        /** ground paint that has to go on after the mapped areas: the hall's floor and the paving from the mapped paths to its doors */
        paint(P) { const [dS, dW] = G.doors;
            // The dark mondo bed goes on after the OSM garden, inside the existing path.
            P.circle(sunC.x, sunC.z, 5.35, '#425533', 'grass');
            P.circle(sunC.x, sunC.z, 4.95, '#28232e', 'grass');
            P.poly(G.rect, '#77726a', 'slab');
            P.line([G.at(HL + 2.4, 0), [dS.x, dS.z]], 2.6, '#c7c2b6', 'slab', { cap: 'butt' }); P.line([G.at(dW.c, -G.HW - 2.4), [dW.x, dW.z]], 2.6, '#c7c2b6', 'slab', { cap: 'butt' }); },
        /** crowd routes: through the hall door to door, joined to the mapped ring path (w329416212) and the Art Plaza (w329416215) */
        crowdPaths: [[nearest('w329416212', G.sOut), ...G.route, nearest('w329416215', G.wOut, (x, z) => !G.inside(x, z, 1.5))].filter(Boolean)] };
}
export { buildChihuly };
