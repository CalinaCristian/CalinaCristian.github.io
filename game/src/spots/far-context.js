// ============================================================================
//  Far context of a visit (spec 15, "Far context"): what a high viewpoint sees beyond the visit's own OSM extract.
//  game/data/spots/<scene>-far.json.gz (tools/fetch-far-context.mjs) → one low-detail layer that is always in the
//  scene (nothing pops in): building prisms on their mapped outlines with their tagged height, the main roads and
//  railways as flat strips, water and green areas as flat polygons, a canopy of low crowns in the mapped parks and
//  woods, and warm points of light at night.
//
//  Mapped (OSM): every outline, road line, height / level tag and name. Estimated here: the height of a building
//  without a height or level tag (by footprint area), wall and roof colours, road widths without a lane tag, the
//  number and place of the crowns inside a mapped green polygon, the night lights.
//
//  buildFarContext(ctx, { scene, y, skip, trees }) → { group, stats, named, find(name) }
// ============================================================================
import * as THREE from '../../vendor/three.module.min.js';
import { inPoly, rng } from './kit.js';
import { spotWallColour } from './wall-review.js';

const WALLS = ['#d9d3c5', '#cfc8b8', '#e2dccd', '#bdb7aa', '#d8cdb5', '#c7cdc9', '#d9c3a5', '#cbbfae'], ROOFS = ['#8a8580', '#7d7873', '#96644f', '#8d6a58', '#77797c'];
const GLASS = ['#8fa3b6', '#7b8fa3', '#a6b4c0'];
const ROAD_W = { motorway: 16, trunk: 15, primary: 14, secondary: 10.5, tertiary: 8 };
const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
const area = (p) => { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; a += p[i][0] * q[1] - q[0] * p[i][1]; } return a / 2; };

/** the height of a far building: its OSM height, its levels (3.1 m each + 1 m), else an estimate by footprint area */
export function farHeight(b) {
    if (b.h) return b.h; if (b.l) return b.l * 3.1 + 1;
    const a = Math.abs(area(b.p)); return (a < 130 ? 2 : a < 420 ? 3 : a < 1600 ? 4 : 5) * 3.1 + 1 + (hash(b.id) % 3);
}

export async function loadFarContext(scene, signal) {
    const r = await fetch(new URL(`../../data/spots/${scene}-far.json.gz`, import.meta.url), { signal }); if (!r.ok) throw Error(`far context ${scene}: HTTP ${r.status}`);
    let bytes = new Uint8Array(await r.arrayBuffer());
    if (bytes[0] === 31 && bytes[1] === 139) bytes = new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
    return JSON.parse(new TextDecoder().decode(bytes));
}

class Soup { // positions + colours + indices of one merged mesh
    constructor() { this.pos = []; this.col = []; this.idx = []; this.n = 0; }
    v(x, y, z, c) { this.pos.push(x, y, z); this.col.push(c.r, c.g, c.b); return this.n++; }
    poly(p, y, c) { const base = this.n; for (const [x, z] of p) this.v(x, y, z, c); const tri = THREE.ShapeUtils.triangulateShape(p.map(([x, z]) => new THREE.Vector2(x, z)), []);
        // Earcut normalises the winding. In the XZ plane a positive signed area
        // points down, even when the source OSM ring was drawn clockwise.
        for (const [a, b, d] of tri) this.idx.push(base + a, base + d, base + b); }
    strip(p, w, y, c) { for (let i = 0; i + 1 < p.length; i++) { const [ax, az] = p[i], [bx, bz] = p[i + 1], L = Math.hypot(bx - ax, bz - az); if (L < .01) continue; const nx = -(bz - az) / L * w / 2, nz = (bx - ax) / L * w / 2;
            const a = this.v(ax + nx, y, az + nz, c), b = this.v(ax - nx, y, az - nz, c), d = this.v(bx - nx, y, bz - nz, c), e = this.v(bx + nx, y, bz + nz, c); this.idx.push(a, d, b, a, e, d); } }
    mesh(name, mat) { if (!this.n) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
        g.setIndex(this.n > 65535 ? new THREE.Uint32BufferAttribute(this.idx, 1) : new THREE.Uint16BufferAttribute(this.idx, 1)); g.computeVertexNormals(); g.computeBoundingSphere();
        const m = new THREE.Mesh(g, mat); m.name = name; m.matrixAutoUpdate = false; m.castShadow = false; m.receiveShadow = false; return m; }
}

/**
 * o: { scene, y (level of the far ground), groundAt(x, z) (terrain height where the visit has terrain, else null),
 *      skip(b) (far buildings not to draw, e.g. under a placed landmark), cell = 1200 (m, one building mesh per cell),
 *      treeBox ({x0,x1,z0,z1}: no crowns inside, the visit plants its own there), treeArea = 420 (m² of green per crown) }
 */
export async function buildFarContext(ctx, o) {
    const data = o.data || await loadFarContext(o.scene), y = o.y, C = new THREE.Color(), col = (hex, k = 1) => C.clone().set(hex).multiplyScalar(k);
    const group = new THREE.Group(); group.name = 'far-context'; const stats = { buildings: 0, estimatedHeights: 0, triangles: 0, drawCalls: 0, crowns: 0, lights: 0 };
    const lambert = new THREE.MeshLambertMaterial({ vertexColors: true }), flatMat = new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
    const add = (m) => { if (!m) return; group.add(m); stats.drawCalls++; stats.triangles += m.geometry.index.count / 3; };
    // ---- ground layers (stacked well apart: they are only ever seen from far)
    const flat = new Soup();
    for (const w of data.water) flat.poly(w.p, y + .5, col('#5c7d93'));
    const GREEN = { park: '#63774a', garden: '#677b4d', wood: '#55693f', forest: '#55693f', grass: '#72864f', meadow: '#768a52', pitch: '#6d8c4e', stadium: '#6d8c4e', cemetery: '#6a7a55' };
    // The far layer has a constant altitude. A second copy of a near
    // sports ground can sit above the real terrain and bury lane markings.
    // Keep the polygons for named views and the tree exclusion below.
    for (const g of data.green) if (!o.nearTurf?.has(g.id))
        flat.poly(g.p, y + (g.k === 'pitch' ? 1.3 : .9), col(GREEN[g.k] || '#63774a'));
    for (const r of data.rails) flat.strip(r.p, 3.2, y + 1.6, col('#5b554e'));
    for (const r of data.roads) flat.strip(r.p, r.ln ? Math.max(6.5, r.ln * 3.3) : (ROAD_W[r.k] || 8) * (r.o ? .6 : 1), y + 1.9, col('#63666a'));
    add(flat.mesh('far-ground', flatMat));
    // ---- buildings: one mesh per cell, so the narrow view of the binoculars draws only what it looks at
    const cell = o.cell || 1200, cells = new Map(), lights = [], named = [];
    for (const b of data.buildings) {
        if (o.skip?.(b)) continue; const p = b.p, n = p.length; let cx = 0, cz = 0; for (const q of p) { cx += q[0] / n; cz += q[1] / n; }
        const key = Math.floor(cx / cell) + ':' + Math.floor(cz / cell); let S = cells.get(key); if (!S) cells.set(key, S = new Soup());
        const h = farHeight(b), hsh = hash(b.id), g0 = o.groundAt?.(cx, cz), base = (g0 ?? y) - 1.5, top = (g0 ?? y) + h;
        const tint = spotWallColour(b);
        const wall = tint ? col(tint) : col(h > 45 && (hsh & 3) ? GLASS[hsh % GLASS.length] : WALLS[hsh % WALLS.length], .92 + ((hsh >> 5) % 9) / 100);
        const roof = col(b.rc || ROOFS[(hsh >> 9) % ROOFS.length]);
        if (!b.h && !b.l) stats.estimatedHeights++; stats.buildings++;
        const ccw = area(p) < 0;
        for (let i = 0; i < n; i++) { const [ax, az] = p[i], [bx, bz] = p[(i + 1) % n];
            const a = S.v(ax, base, az, wall), q = S.v(bx, base, bz, wall), c = S.v(bx, top, bz, wall), d = S.v(ax, top, az, wall); if (ccw) S.idx.push(a, q, c, a, c, d); else S.idx.push(a, c, q, a, d, c); }
        S.poly(p, top, roof);
        if (b.n) named.push({ id: b.id, name: b.n, x: cx, z: cz, y: top, h });
        const nl = Math.min(6, 1 + Math.floor(h / 9)); for (let k = 0; k < nl; k++) { const i = (hsh + k * 7) % n, j = (i + 1) % n, t = ((hsh >> (k + 3)) % 100) / 100; lights.push(p[i][0] + (p[j][0] - p[i][0]) * t, (g0 ?? y) + 2 + (h - 3) * (((hsh >> (2 * k)) % 97) / 97), p[i][1] + (p[j][1] - p[i][1]) * t); }
    }
    for (const [key, S] of cells) add(S.mesh('far-buildings:' + key, lambert));
    // ---- the canopy of the mapped parks, woods and cemeteries (positions and count estimated)
    const TB = o.treeBox, per = o.treeArea || 420, r = rng(o.seed || 4127), spots = [];
    const wet = data.water.map((w) => w.p), open = data.green.filter((g) => g.k === 'pitch' || g.k === 'stadium').map((g) => g.p);
    for (const g of data.green) { if (!['park', 'garden', 'wood', 'forest', 'cemetery'].includes(g.k)) continue;
        let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of g.p) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
        const want = Math.min(2600, Math.round(Math.abs(area(g.p)) / per * (g.k === 'cemetery' || g.k === 'garden' ? .6 : 1)));
        for (let k = 0, tries = 0; k < want && tries < want * 6; tries++) { const x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0);
            if (!inPoly(x, z, g.p) || (TB && x > TB.x0 && x < TB.x1 && z > TB.z0 && z < TB.z1) || wet.some((p) => inPoly(x, z, p)) || open.some((p) => inPoly(x, z, p))) continue;
            spots.push([x, z, 5.5 + r() * 3.5, r()]); k++; } }
    if (spots.length) { const geo = new THREE.IcosahedronGeometry(1, 0), im = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ color: '#ffffff' }), spots.length), M = new THREE.Matrix4();
        spots.forEach(([x, z, s, t], i) => { const g0 = o.groundAt?.(x, z) ?? y; M.makeScale(s, s * .8, s).setPosition(x, g0 + 4 + s * .7, z); im.setMatrixAt(i, M); im.setColorAt(i, C.set(t < .5 ? '#4f6b3a' : t < .85 ? '#5a7742' : '#465f37')); });
        im.name = 'far-canopy'; im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; im.castShadow = false; im.frustumCulled = false; group.add(im); stats.drawCalls++; stats.triangles += 20 * spots.length; stats.crowns = spots.length; }
    // ---- night: lit windows and the lamps of the main roads, as points (shown by the scene's night hook)
    for (const rd of data.roads) for (let i = 0; i + 1 < rd.p.length; i++) { const [ax, az] = rd.p[i], [bx, bz] = rd.p[i + 1], L = Math.hypot(bx - ax, bz - az); for (let s = 20; s < L; s += 55) lights.push(ax + (bx - ax) * s / L, y + 9, az + (bz - az) * s / L); }
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(lights, 3));
    const glow = new THREE.Points(pg, new THREE.PointsMaterial({ color: '#ffd9a0', size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, fog: true })); glow.name = 'far-lights'; glow.visible = false; glow.frustumCulled = false; group.add(glow); stats.lights = lights.length / 3;
    ctx.onNight?.((k) => { glow.visible = k > .02; glow.material.opacity = .85 * k; });
    ctx.add(group);
    return { group, stats, data, y, named: [...named, ...data.named.filter((q) => !named.some((m) => m.id === q.id))], find: (re) => named.find((q) => re.test(q.name)) || data.named.find((q) => re.test(q.name)) || null,
        area: (re, list = [...data.water, ...data.green]) => list.find((q) => q.n && re.test(q.n)) || null };
}
