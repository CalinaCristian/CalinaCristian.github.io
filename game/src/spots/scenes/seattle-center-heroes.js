// ============================================================================
//  Seattle Center — mapped hero shapes that the generic OSM volumes do not carry (r2-sea-spots-b-2).
//  - Olympic Iliad (OSM n3211770187, Alexander Liberman, 1984; Seattle Office of Arts & Culture SC84.088, quoted in
//    the node's tags): "41 monumental-scale bright red rolled steel cylinders ranging in size from 48 to 64 in diameter,
//    piled on top of one another at various angles", H 45' × W 60' × D 30'. Count, diameters and envelope are literal;
//    the individual tube lengths, angles and the pile's arrangement are estimates inside that envelope (deterministic).
// ============================================================================
import * as THREE from '../../../vendor/three.module.min.js';

import { buildBuildings } from '../osm.js';
import { spotWallData } from '../wall-review.js';
import { signBoard } from '../props.js';

const FT = 0.3048, IN = 0.0254;
export const ILIAD = { ll: [47.6193785, -122.3500573], n: 41, dMin: 48 * IN, dMax: 64 * IN, H: 45 * FT, W: 60 * FT, D: 30 * FT };

// Fixed tube endpoints in local metres (+x north, +z east), outside diameter
// in inches and the two cut slopes. The two Seattle Office of Arts & Culture
// photos constrain the silhouettes, the exposed mouths and the sloping strut.
// https://publicartarchive.org/art/Olympic-Iliad/2ca9e98d
// https://seattlecenter.com/explore/arts/public-art
// The archive has no fabrication drawings. Back-side joints are inferred.
const STEEL = [
    // Feet of the arch, including the paired uprights and the diagonal toe.
    [-8,0,-1, -7.9,5.5,-1, 58,0,.95],
    [-1.7,0,-3.2, -1.65,7.4,-3.2, 61,0,-.28],
    [4.8,0,-2.8, 4.9,6.7,-2.8, 58,0,.54],
    [6.35,0,-1.95, 6.2,8.4,-1.95, 64,0,-.45],
    [1.4,0,3, 5.48,7.87,2.89, 64,0,1.17],
    // Low southern fan and the diagonal run up to the crown.
    [-8,3.85,.28, -4.4,6.65,.19, 64,-1.29,.29],
    [-7.2,2.9,-1.3, -3.55,6.8,-1.6, 59,.7,-.52],
    [-7.33,4.6,-2.32, -4.7,7.1,-1.78, 49,-.88,.68],
    [-6.5,4.99,1.34, -3.22,8.65,1.02, 53,-1.23,.39],
    [-5.66,3.93,.27, -1.87,8.01,.21, 55,-1.02,.71],
    [-5.13,5.08,-2.08, -1.85,8.44,-2.28, 56,-.76,.62],
    [-4.85,6.16,2.14, -.95,9.38,1.69, 55,-1.43,.32],
    [-4.49,6.94,-.37, .28,9.6,.05, 62,.17,-.6],
    [-4.55,6.85,-2.25, -1.5,9.5,-.62, 48,-.42,.82],
    [-3.24,5.35,.82, -.57,9.84,.96, 57,-1.39,.4],
    [-3,5.4,-1.54, -1.66,9.15,-1.18, 60,-.21,-.5],
    [-2.93,6.89,1.96, .35,9.12,1.71, 54,-.78,.27],
    [-2.96,7.02,-2.49, -.76,5.6,-2.45, 53,.29,-.5],
    // Long cross members, and the distinct upwards-facing flared ends.
    [-4.29,8.8,1.74, -2.8,9.24,-3.07, 60,0,-.42],
    [-3.44,11.79,-.36, -.04,8.19,-.91, 58,-.4,.42],
    [-3.05,8.74,-2.7, -.22,10.13,-1.83, 54,-.51,.55],
    [-2.45,8.73,1.88, 1.46,9.27,.92, 51,-.53,.26],
    [-1.56,8.06,-.82, -1.75,10.9,2.37, 52,.12,1.25],
    [-1.16,8.2,-2.53, .44,12.82,-1.87, 64,.6,.44],
    [-.48,10.51,-.92, -.48,10.17,3.32, 60,-.32,1.38],
    [-.86,8.14,2.5, 1.44,10.53,.64, 49,-1.12,.52],
    [.26,8.43,1.1, 3.36,10.89,2.09, 64,-1.12,1.33],
    [.57,8.65,-1.52, 4.62,12.06,-1.25, 58,-.37,.25],
    [.16,8.55,-2.8, 3.87,10.16,-2.67, 57,.65,.74],
    [1.23,9.25,.29, 4.26,11.25,.26, 58,-.37,-.68],
    // Northern return, crossing the strut at different depths.
    [.47,6.49,-2.14, 3.81,4.58,-2.24, 52,-1.26,.64],
    [1.95,7.88,1.52, 5.45,8.22,1.43, 60,-.3,.5],
    [2.2,7.35,-.8, 5.93,9.74,-.57, 58,-.65,.48],
    [2.9,10.76,1.27, 5.49,9.3,.9, 52,.9,-.28],
    [3.92,6.11,.43, 6.51,9.42,1.59, 61,-.56,.91],
    [3.88,3.53,2.08, 6.76,4.87,1.82, 61,-.25,1.34],
    [3.83,4.7,-1.67, 6.49,3.81,-2.3, 53,.44,-.68],
    [4.48,6.26,-2.19, 7.2,5.48,-1.1, 49,-.52,.38],
    [5.41,7.47,-2.34, 7.95,9.34,-2.28, 61,-.63,.61],
    [5.9,7.39,-2.75, 6.69,8.46,1.3, 52,-.17,-.45],
    [5.91,6.19,.07, 7.88,7.4,.34, 59,-1.1,1.02],
];

const steps = 32;
function tube([x,y,z,X,Y,Z,d,cutA,cutB], scale) {
    const base = new THREE.Vector3(x,y,z).multiply(scale), tip = new THREE.Vector3(X,Y,Z).multiply(scale);
    const axis = tip.clone().sub(base).normalize();
    const side = new THREE.Vector3().crossVectors(axis,new THREE.Vector3(0,1,0)).normalize();
    const up = new THREE.Vector3().crossVectors(side,axis);
    const ring = (end, inside=false) => {
        const slope = end ? cutB : cutA;
        const towardLawn = y > 0 && Math.abs(axis.z)<.72;
        const cut = !end && y===0 ? -up.y/axis.y : towardLawn ? .32*slope : slope;
        const across = towardLawn ? (end?-1:1)*Math.sign(side.z)*Math.abs(slope)*.90 : 0;
        const radius = d*IN/2-(inside ? .047 : 0);
        const rimNormal = axis.clone().addScaledVector(up,-cut).addScaledVector(side,-across).normalize().multiplyScalar(end?1:-1);
        const out = [];
        for (let i=0; i<steps; i++) {
            const a=i*2*Math.PI/steps, h=Math.cos(a), s=Math.sin(a);
            const normal = up.clone().multiplyScalar(h).addScaledVector(side,s);
            const point = (end ? tip : base).clone().addScaledVector(normal,radius).addScaledVector(axis,radius*(h*cut+s*across));
            out.push({point, normal:inside ? normal.negate() : normal, rimNormal, h});
        }
        return out;
    };
    return {base,tip,ring,d:d*IN};
}

// Fit endpoint centres only. Scaling the completed sculpture would turn
// the circular sections into ellipses and change the nominal diameters.
function fitSteel() {
    const scale = new THREE.Vector3(1,1,1), box = new THREE.Box3();
    const target = new THREE.Vector3(ILIAD.W,ILIAD.H,ILIAD.D);
    for(let i=0;i<8;i++) {
        box.makeEmpty();
        const members = STEEL.map(row=>tube(row,scale));
        for(const t of members) for (const end of [false,true])
            for (const v of t.ring(end)) box.expandByPoint(v.point);
        const size = box.getSize(new THREE.Vector3());
        if(size.distanceTo(target)<.00001 || i===7) {
            const centre = box.getCenter(new THREE.Vector3());
            centre.y = box.min.y;
            for (const t of members) {t.base.sub(centre); t.tip.sub(centre);}
            return members;
        }
        scale.multiply(target.clone().divide(size));
    }
}
let fitted;
export function iliadPile() {
    return (fitted ??= fitSteel()).map(({base,tip,d})=>{
        const centre=base.clone().lerp(tip,.5), dir=tip.clone().sub(base), len=dir.length();
        return [...centre.toArray(),Math.atan2(-dir.z,dir.x),Math.asin(dir.y/len),len,d];
    });
}

// A single indexed mesh. Each wall has an inside, outside and a rolled edge.
export function iliadSteel(footOffsets = null) {
    const P=[], N=[], C=[], I=[];
    for (const member of (fitted ??= fitSteel())) {
        const offset = footOffsets?.get(member);
        const ring=(end,inside,rim) => {
            for (const {point,normal,rimNormal,h} of member.ring(end,inside)) {
                if (!end && offset) point.add(offset);
                const k=rim ? 1.17 : inside ? .34 : .91+.09*h;
                P.push(...point.toArray()); N.push(...(rim ? rimNormal : normal).toArray()); C.push(k,k,k);
            }
        };
        const surface=(draw) => {
            const base=P.length/3;
            draw();
            for(let i=0;i<steps;i++) {
                const a=base+i, b=base+(i+1)%steps;
                I.push(a,b,a+steps,b,b+steps,a+steps);
            }
        };
        surface(()=>{ring(false,false,false); ring(true,false,false);});
        surface(()=>{ring(true,true,false); ring(false,true,false);});
        surface(()=>{ring(false,true,true); ring(false,false,true);});
        surface(()=>{ring(true,false,true); ring(true,true,true);});
    }
    const geo=new THREE.BufferGeometry();
    for(const [name,data] of [['position',P],['normal',N],['color',C]]) geo.setAttribute(name,new THREE.Float32BufferAttribute(data,3));
    geo.setIndex(I); geo.computeBoundingBox();

    return geo;
}

function olympicIliad(ctx, { yaw = Math.PI / 2 } = {}) {
    const p = ctx.ll(...ILIAD.ll), g = ctx.ground, y0 = g.heightAt(p.x, p.z);
    const c=Math.cos(yaw), sn=Math.sin(yaw);
    // The lawn drops towards the south. Fit each horizontal cut to the
    // lowest point on its rim with 2 cm of cover for terrain interpolation.
    // Sliding along the tube axis preserves its radius and upper joint.
    const offsets = new Map();
    for (const member of (fitted ??= fitSteel())) {
        const {base,tip,d} = member;
        if (base.y >= .001) continue;
        let footY = Infinity;
        for (const {point:{x,z}} of member.ring(false)) {
            footY = Math.min(footY, g.heightAt(p.x+x*c+z*sn, p.z-x*sn+z*c));
        }
        footY -= .02;
        const offset = tip.clone().sub(base).multiplyScalar((footY-y0-base.y)/(tip.y-base.y));
        offsets.set(member,offset);
        const foot = base.clone().add(offset), height = tip.y-foot.y;
        // Keep the space below the arch open to visitors.
        for (const h of (Math.abs(tip.x-base.x)>1 ? [0,.75,1.5] : [0])) {
            const {x:u,z:v}=foot.clone().lerp(tip,h/height);
            ctx.circle(p.x+u*c+v*sn,p.z-u*sn+v*c,d*.5+.025,h ? 2 : height,{y:footY,source:'n3211770187'});
        }
    }
    const geo = iliadSteel(offsets);
    const m = new THREE.MeshStandardMaterial({ color: '#da2926', vertexColors: true, roughness: .33, metalness: .19 });
    const mesh = new THREE.Mesh(geo,m); mesh.name = m.name = 'olympic-iliad'; mesh.castShadow = true; mesh.receiveShadow = true;
    mesh.rotation.y=yaw; mesh.position.set(p.x,y0,p.z);
    ctx.add(mesh);
    return { x: p.x, z: p.z, y0 };
}


// ---------------------------------------------------------------------------- Climate Pledge Arena (OSM w25123756)
// Round 3. OSM: building=stadium, height 35 (the total top), and its building:parts: the roof w411521517 (white,
// roof:shape=pyramidal, min_height 8, height 33), the east buttress w1352666990 (skillion, 11 m), the south atria
// w1352647807 / w1352647810 (skillion, glass), w1352647812 (8 m, white), the Alaska Airlines Atrium w1270549342. The
// parent outline was drawn as a 35 m box of apartment windows that hid every part. Official panoramas (2026-11-13):
// xLh7PyEOCxKVuesNWAzPBw on 1st Ave N looking 270°: a glass curtain wall under a thin white roof fascia, a white sloped
// concrete A-frame (the mapped skillion buttress) at the middle of the east side; jLP72IlkxVljWg52cvsHAA on Thomas St
// looking 10° / 60°: the south side green-tinted glass with white mullions. Now: the parts are drawn as mapped (untagged
// colours white, glass parts as glass), the parent outline as the glass wall up to the roof part's min_height (8 m) with a
// white fascia; the parent's three narrow spurs (east x > −290.5, west x < −414.5, north z < −239.5: the buttress feet)
// are left to the parts. Mullion spacing and the fascia depth are estimates.
export const ARENA = 'w25123756';
export function arenaParts(d) { const bd = d.buildings.find((q) => q.id === ARENA); if (!bd) return new Set(); const out = new Set();
    for (const b of d.buildings) { if (!b.part || !b.poly?.length) continue; let x = 0, z = 0; for (const p of b.poly) { x += p[0] / b.poly.length; z += p[1] / b.poly.length; } if (inPolyXZ(x, z, bd.poly)) out.add(b.id); }
    return out; }
function inPolyXZ(x, z, p) { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const xi = p[i][0], zi = p[i][1], xj = p[j][0], zj = p[j][1]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; }
function climatePledgeArena(ctx) {
    const d = spotWallData(ctx.data), bd = d.buildings.find((q) => q.id === ARENA); if (!bd) return null;
    const g = ctx.ground, parts = arenaParts(d), roofPart = d.buildings.find((q) => q.id === 'w411521517');
    const y0 = Math.min(...bd.poly.map(([x, z]) => g.heightAt(x, z))), EAVE = roofPart?.minH ?? 8;
    // the parts, natively (source plan), untagged colours white
    const clone = { ...d, buildings: d.buildings.map((q) => (parts.has(q.id) && !q.c ? { ...q, c: '#e9e7e1' } : q)) };
    const B = buildBuildings(clone, g, { skip: new Set([...ctx.skipBuildings].filter((id) => id !== ARENA)), urban: false, filter: (q) => parts.has(q.id), /* the parent's skip would take its member parts with it */ style: (q) => (/glass/.test(q.mat || '') ? 'office' : 'concrete') });
    ctx.add(B.group); ctx.colliders.push(...B.colliders);
    // the buttresses and other solid parts are plain white concrete (no window tiles on a solid A-frame)
    const plain = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide }); plain.name = 'arena-concrete';
    for (const m of B.group.children) if (/:f-concrete$/.test(m.name)) m.material = plain;
    const spur = ([x, z]) => x > -290.5 || x < -414.5 || z < -239.5, P = bd.poly.filter((p) => !spur(p)), n = P.length;
    const glass = new THREE.MeshStandardMaterial({ color: '#4d5f60', roughness: 0.1, metalness: 0.5, envMapIntensity: 1.3, side: THREE.DoubleSide }); glass.name = 'arena-glass';
    const white = new THREE.MeshStandardMaterial({ color: '#eceae4', roughness: 0.7, side: THREE.DoubleSide }); white.name = 'arena-white';
    const wpos = [], fpos = [], mull = [];
    const partEdges = d.buildings.filter((q) => parts.has(q.id) && (q.minH || 0) < 1).flatMap((q) => q.poly.map((p, i) => [p, q.poly[(i + 1) % q.poly.length]]));
    const onPart = (x, z) => partEdges.some(([A, C]) => { const dx = C[0] - A[0], dz = C[1] - A[1], L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - A[0]) * dx + (z - A[1]) * dz) / L2)); return Math.hypot(x - A[0] - dx * t, z - A[1] - dz * t) < 0.6; });
    let skipped = 0;
    for (let i = 0; i < n; i++) { const [ax, az] = P[i], [bx, bz] = P[(i + 1) % n]; const L = Math.hypot(bx - ax, bz - az); if (L < 0.05) continue;
        if (onPart((ax + bx) / 2, (az + bz) / 2)) { skipped++; continue; } // a ground-level part (the glass atria) draws this wall itself
        wpos.push(ax, y0 - 0.5, az, bx, y0 - 0.5, bz, bx, y0 + EAVE - 0.9, bz, ax, y0 - 0.5, az, bx, y0 + EAVE - 0.9, bz, ax, y0 + EAVE - 0.9, az);
        fpos.push(ax, y0 + EAVE - 0.9, az, bx, y0 + EAVE - 0.9, bz, bx, y0 + EAVE + 0.3, bz, ax, y0 + EAVE - 0.9, az, bx, y0 + EAVE + 0.3, bz, ax, y0 + EAVE + 0.3, az);
        for (let t = 1.6; t < L; t += 1.6) mull.push([ax + (bx - ax) * t / L, az + (bz - az) * t / L]); }
    const mk = (pos, m, name) => { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals(); const me = new THREE.Mesh(geo, m); me.name = name; me.castShadow = true; me.receiveShadow = true; ctx.add(me); return me; };
    mk(wpos, glass, 'arena-glass-wall'); mk(fpos, white, 'arena-fascia');
    const mg = new THREE.BoxGeometry(0.14, EAVE - 0.9, 0.14); mg.translate(0, (EAVE - 0.9) / 2, 0); const mi = new THREE.InstancedMesh(mg, white, mull.length); mi.name = 'arena-mullions';
    const m4 = new THREE.Matrix4(); mull.forEach(([x, z], i) => { m4.makeTranslation(x, y0 - 0.2, z); mi.setMatrixAt(i, m4); }); ctx.add(mi);
    ctx.poly(P, { y0: y0 - 30, y1: y0 + EAVE + 0.3 });
    const aFrames = arenaAFrames(ctx, bd, y0), lettering = arenaLettering(ctx, P, y0, EAVE);
    return { aFrames, lettering, sourceId: ARENA, parts: [...parts], rendered: B.sourceMembers.map((m) => m.source), heroSkip: B.sourceGeometry.heroReplacements, wallTop: EAVE, mullions: mull.length, wallsLeftToParts: skipped, basis: 'parent outline and parts literal (OSM, untagged colours white); glass wall and fascia from panoramas' };
}

// (r3-sea-spots-b-4) The other A-frames. Only the east buttress is a mapped part (w1352666990: skillion, 11 m, 4.6 m wide,
// foot 15.5 m outside the glass wall, top 10.1 m inside it); the parent outline maps the feet of the west and north ones as
// the same 4.6 m spurs (west x < −413.6, north z < −239.1). Those two are drawn here with the east part's section: a white
// concrete wedge from the ground at the spur's outer end up to 11 m, 10.1 m inside the wall line. The south side has no
// spur (the atria cover it). Section copied from the east part; the inner end is an estimate.
function arenaAFrames(ctx, bd, y0) {
    const east = ctx.data.buildings.find((q) => q.id === 'w1352666990'), H = east?.h ?? 11, INNER = 10.1, P = bd.poly, out = [];
    const spur = (sel) => { const pts = P.filter(sel); if (pts.length < 4) return null; const xs = pts.map((p) => p[0]), zs = pts.map((p) => p[1]); return { x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) }; };
    const geo = new THREE.BufferGeometry(), pos = [];
    // wedge: foot (outer end, ground) → top (inner end, H); w = width across, (fx, fz) foot centre, (ux, uz) toward the building
    const wedge = (fx, fz, ux, uz, len, w) => { const vx = -uz * w / 2, vz = ux * w / 2, tx = fx + ux * len, tz = fz + uz * len, yb = y0 - 0.3, yt = y0 + H;
        const A = [fx + vx, yb, fz + vz], B = [fx - vx, yb, fz - vz], C = [tx - vx, yb, tz - vz], D = [tx + vx, yb, tz + vz], E = [tx - vx, yt, tz - vz], F = [tx + vx, yt, tz + vz];
        const q = (a, b, c, d) => pos.push(...a, ...b, ...c, ...a, ...c, ...d), t = (a, b, c) => pos.push(...a, ...b, ...c);
        q(A, B, E, F); /* sloped face */ t(A, F, D); t(B, C, E); /* sides */ q(C, D, F, E); /* inner end */
        ctx.poly([[A[0], A[2]], [B[0], B[2]], [C[0], C[2]], [D[0], D[2]]], { y0: y0 - 1, y1: y0 + H }); };
    const w = spur((p) => p[0] < -415), n = spur((p) => p[1] < -241); // the spur vertices only (the walls wander ±0.5 m)
    if (w) { const W = w.z1 - w.z0, len = (-413.6 + INNER) - w.x0; wedge(w.x0, (w.z0 + w.z1) / 2, 1, 0, len, W); out.push({ side: 'west', foot: [+w.x0.toFixed(1), +((w.z0 + w.z1) / 2).toFixed(1)], len: +len.toFixed(1), width: +W.toFixed(1) }); }
    if (n) { const W = n.x1 - n.x0, len = (-239.1 + INNER) - n.z0; wedge((n.x0 + n.x1) / 2, n.z0, 0, 1, len, W); out.push({ side: 'north', foot: [+((n.x0 + n.x1) / 2).toFixed(1), +n.z0.toFixed(1)], len: +len.toFixed(1), width: +W.toFixed(1) }); }
    if (!pos.length) return out;
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals();
    const m = new THREE.MeshStandardMaterial({ color: '#e9e7e1', roughness: 0.75, side: THREE.DoubleSide }); m.name = 'arena-aframe';
    const me = new THREE.Mesh(geo, m); me.name = 'arena-aframes'; me.castShadow = true; me.receiveShadow = true; ctx.add(me);
    return out;
}
// (r3-sea-spots-b-4) "CLIMATE PLEDGE ARENA" lettering: noted as missing in the panorama review (seattle-spots.md), without
// its place. Put on the white fascia of the longest east-facing glass wall (1st Ave N, the side the review looked at),
// dark green letters filling the fascia band. Face, letter colour and size are estimates.
function arenaLettering(ctx, P, y0, EAVE) {
    let best = null; const n = P.length, A = P.reduce((s, p, i) => s + p[0] * P[(i + 1) % n][1] - P[(i + 1) % n][0] * p[1], 0) > 0 ? 1 : -1;
    for (let i = 0; i < n; i++) { const [ax, az] = P[i], [bx, bz] = P[(i + 1) % n], L = Math.hypot(bx - ax, bz - az); if (L < 20) continue; const nx = A * (bz - az) / L, nz = -A * (bx - ax) / L; if (nx < 0.9) continue; if (!best || L > best.L) best = { L, mx: (ax + bx) / 2, mz: (az + bz) / 2, nx, nz }; }
    if (!best) return null;
    const w = Math.min(26, best.L * 0.7), sg = signBoard('CLIMATE PLEDGE ARENA', w, 1.0, { bg: '#eceae4', fg: '#1f4d3b', font: (s) => `800 ${s}px "Helvetica Neue", Arial, sans-serif`, frame: '#eceae4', depth: 0.06 });
    sg.position.set(best.mx + best.nx * 0.05, y0 + EAVE - 0.3, best.mz + best.nz * 0.05); sg.rotation.y = Math.atan2(best.nx, best.nz); ctx.add(sg);
    return { at: [+best.mx.toFixed(1), +best.mz.toFixed(1)], width: +w.toFixed(1) };
}

export function seattleCenterHeroes(ctx) {
    const iliad = olympicIliad(ctx), arena = climatePledgeArena(ctx);
    ctx.extras.seattleCenterHeroes = { arena, iliad: { sourceId: 'n3211770187', ...iliad, envelope: [ILIAD.W, ILIAD.D, ILIAD.H], tubes: ILIAD.n, basis: 'count, diameters, envelope literal (OSM tags); arrangement estimated' } };
    return { groups: [{ x: iliad.x + 14, z: iliad.z + 6, r: 3, n: 3, act: 'photo', look: [iliad.x, iliad.z], personas: ['tourist_us', 'tourist_de', 'photographer'] }] };
}
