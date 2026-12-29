// Invisible obstacles of the tourist visits (spec 15 R15.13): every place where the walker is stopped has something
// drawn there. The check floods the walkable area of a visit from its arrival point on a grid, asking the walker's own
// collision (OnFootController.collide), ground steps and the visit boundary at each step, and for every blocked step
// tests the drawn scene (the visible triangles in the walker's body volume ahead). A stop with nothing drawn is an
// invisible wall; stops are grouped by the collider (or hidden person, ledge, boundary) that causes them. Each group is
// then re-tested from beside it (level-of-detail and culling follow the player) and walked into with the real W key.
// With --ride, the same places are ridden into on the rented bike (real E / W keys) where the visit has a bike stand.
//
//   node game/dev/harness/tourist-invisible-walls-check.cjs [--spots=old-town-lipscani,cismigiu | --spots=all]
//        [--hours=12,23] [--step=0.5] [--radius=160] [--shots=6] [--ride] [--streets] [--crowd[=minutes]] [--out=<dir>]
//
// Without --spots: the menu visits (MENU_ORDER). --streets also walks (and with --ride rides) the visit's own street
// graph (the crowd paths) with real keys and lists every stall. --crowd runs the visit's crowd (default 3 simulated
// minutes; a pile at a blocked route needs 10) with the player standing beside walls and in the narrow passages, and
// lists the people who walk without getting anywhere, stand inside one another or in a wall, the largest bunch of
// bodies and the people at the bike stand, with pictures in <out>/crowd. Serves the repo itself; exit code 1 on an
// invisible stop or a crowd finding. Writes <out>/results.json and, per group, a picture from the walker's eye with a JSON beside it.
// The visit boundary is a game limit: every open stretch of it must have the edge line drawn on the ground (`edge`).
const fs = require('node:fs'), path = require('node:path'), http = require('node:http');
// The SkyBridge is solid scenery, including its concrete pier on Western Ave.
// The old "sky" prefix discarded the whole group before any triangle test.
const ignoredMesh = /^(waypoint-route|tour-route|sky(?!bridge)|bubble)/i;
module.exports = { ignoredMesh };
const arg = (k, d) => { const a = process.argv.find((q) => q === `--${k}` || q.startsWith(`--${k}=`)); return a ? (a.includes('=') ? a.slice(k.length + 3) : true) : d; };
const root = path.resolve(arg('root', path.join(__dirname, '../../..'))), out = path.resolve(arg('out', '/tmp/tourist-invisible-walls'));
const HOURS = String(arg('hours', '12,23')).split(',').map(Number), STEP = +arg('step', 0.5), RADIUS = +arg('radius', 160), SHOTS = +arg('shots', 6);
const RIDE = !!arg('ride', false), STREETS = !!arg('streets', false), CROWD = arg('crowd', false) === true ? 3 : +arg('crowd', 0);

const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.gz': 'application/gzip', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const server = http.createServer((req, res) => {
    const f = path.join(root, decodeURIComponent(req.url.split('?')[0])) + (req.url.split('?')[0].endsWith('/') ? 'index.html' : '');
    if (!f.startsWith(root)) { res.writeHead(403).end(); return; }
    fs.readFile(f, (e, b) => { if (e) { res.writeHead(404).end(); return; } res.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); res.end(b); });
});

/** before the game loads: remember where each collider record was made (file:line of the code that first stored it) */
function recordColliderOrigins() {
    const origin = new WeakMap(), push = Array.prototype.push;
    // eslint-disable-next-line no-extend-native
    Array.prototype.push = function (...items) {
        for (const c of items) if (c !== null && typeof c === 'object' && !origin.has(c) && typeof c.x === 'number' && typeof c.z === 'number' && (c.hw !== undefined || c.poly !== undefined || c.wall)) {
            const frames = (new Error().stack || '').split('\n').slice(2).map((l) => (/([\w.-]+\.js):(\d+)/.exec(l) || []).slice(1).join(':')).filter(Boolean);
            origin.set(c, frames.filter((f, i) => frames.indexOf(f) === i).slice(0, 3).join(' < '));
        }
        return push.apply(this, items);
    };
    window.__colliderOrigin = origin;
}

/** in the page: tools shared by the sweep, the re-test and the played probes */
async function install(ignore) {
    const ignoredMesh = new RegExp(ignore, 'i');
    const s = game.spot, S = s.spot, g = S.ground, ex = S.ctx.extras, ctl = s.ctl, THREE = await import('/game/vendor/three.module.min.js');
    const { collideBuildings } = await import('/game/src/world-collide.js');
    const W = window.__walls = { THREE, collide: (await import('/game/src/spots/walker.js')).collide };
    window.step = (n = 1, dt = 0.05) => { for (let i = 0; i < n; i++) { game.syncModalControls?.(); s.update(dt); } };
    // ---- the walker's own static collision, on a stand-in body
    const probe = Object.create(Object.getPrototypeOf(ctl)); Object.assign(probe, { colliders: S.colliders, obstacles: null, traffic: null, jumpY: 0, t: 0, heading: 0, pitch: 0 });
    W.pushed = (x, z, y) => { probe.x = x; probe.z = z; probe.y = y; probe.collide(); return Math.hypot(probe.x - x, probe.z - z) > 1e-4; };
    W.hits = (x, z, y) => { const list = []; S.colliders.query(x, z, 3, (b) => { if (b.y0a === undefined && b.prop && (b.h ?? 3) + (b.y ?? 0) < y + 0.3) return; if (collideBuildings([b], x, z, 0.3, y + 0.2)) list.push(b); }); return list; };
    const ids = new Map(); W.colliderId = (b) => { if (!ids.has(b)) ids.set(b, ids.size); return ids.get(b); };
    W.describe = (b) => ({ id: W.colliderId(b), shape: b.wall ? 'wall' : b.poly ? 'polygon' : b.prop && b.hw === b.r ? 'circle' : 'box',
        x: +(+b.x).toFixed(2), z: +(+b.z).toFixed(2), ...(b.wall ? { a: [b.ax, b.az].map((v) => +v.toFixed(2)), b: [b.bx, b.bz].map((v) => +v.toFixed(2)), y: [b.y0a, b.y1a].map((v) => +(+v).toFixed(2)) } : b.poly ? { vertices: b.poly.length } : b.prop && b.hw === b.r ? { r: +b.r.toFixed(2) } : { hw: +b.hw.toFixed(2), hd: +b.hd.toFixed(2), angle: +(b.angle || 0).toFixed(2) }),
        ...(b.h !== undefined ? { h: +(+b.h).toFixed(2) } : {}), ...(b.y !== undefined ? { baseY: +(+b.y).toFixed(2) } : {}), ...(b.y0 !== undefined ? { band: [b.y0, b.y1].map((v) => +(+v).toFixed(2)) } : {}),
        ...(b.source || b.name || b.tag ? { source: String(b.source || b.name || b.tag) } : {}), madeAt: window.__colliderOrigin?.get(b) || null });
    // ---- what is drawn: visible triangles in a box
    const shown = (o) => { for (let a = o; a; a = a.parent) if (!a.visible) return false; return true; };
    const seeable = (m) => !!m && m.visible !== false && m.colorWrite !== false && !(m.transparent && m.opacity < 0.05);
    const skip = (o) => { for (let a = o; a; a = a.parent) if (ignoredMesh.test(a.name || '') || a === S.crowd?.group) return true; return false; };
    W.meshes = () => { const list = []; S.scene.updateMatrixWorld(true); S.scene.traverse((o) => { if (!o.isMesh || !o.geometry?.attributes?.position || !shown(o) || skip(o)) return; const m = o.material; if (!(Array.isArray(m) ? m.some(seeable) : seeable(m))) return; list.push(o); }); return list; };
    const v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], im = new THREE.Matrix4(), mw = new THREE.Matrix4(), bs = new THREE.Sphere(), bb = new THREE.Box3(), tri = new THREE.Triangle();
    /** calls cb(ax, ay, az, bx, by, bz, cx, cy, cz, mesh) for the world triangles of `mesh` whose bounds meet `box` (null: all) */
    W.triangles = (mesh, box, cb) => {
        const geo = mesh.geometry, pos = geo.attributes.position, idx = geo.index, n = mesh.isInstancedMesh ? mesh.count : 1;
        if (!geo.boundingSphere) geo.computeBoundingSphere();
        const first = geo.drawRange.start || 0, count = Math.min(geo.drawRange.count, (idx ? idx.count : pos.count) - first);
        for (let i = 0; i < n; i++) {
            if (mesh.isInstancedMesh) { mesh.getMatrixAt(i, im); mw.multiplyMatrices(mesh.matrixWorld, im); } else mw.copy(mesh.matrixWorld);
            if (box) { bs.copy(geo.boundingSphere).applyMatrix4(mw); if (!(bs.radius > 0) || !box.intersectsSphere(bs)) continue; }
            for (let k = first; k + 2 < first + count; k += 3) {
                for (let q = 0; q < 3; q++) v[q].fromBufferAttribute(pos, idx ? idx.getX(k + q) : k + q).applyMatrix4(mw);
                if (box) { if (Math.max(v[0].x, v[1].x, v[2].x) < box.min.x || Math.min(v[0].x, v[1].x, v[2].x) > box.max.x || Math.max(v[0].z, v[1].z, v[2].z) < box.min.z || Math.min(v[0].z, v[1].z, v[2].z) > box.max.z || Math.max(v[0].y, v[1].y, v[2].y) < box.min.y || Math.min(v[0].y, v[1].y, v[2].y) > box.max.y) continue; }
                cb(v[0], v[1], v[2], mesh);
            }
        }
    };
    /** the names of the visible meshes with a triangle in the box (exact triangle / box test), [] when nothing is drawn */
    W.drawnIn = (box, meshes = W.meshes()) => { const names = new Set(); for (const m of meshes) { if (names.has(m.name || m.type)) continue; W.triangles(m, box, (a, b, c) => { if (names.has(m.name || m.type)) return; tri.set(a, b, c); if (box.intersectsTriangle(tri)) names.add(m.name || m.type); }); } return [...names]; };
    /** the body volume a walker at f (feet y) meets on the way to n: from in front of the body to half a metre past n */
    W.aheadBox = (f, n, y, reach = 0.5) => { const dx = n.x - f.x, dz = n.z - f.z, L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L, a = [f.x + ux * 0.1, f.z + uz * 0.1], b = [n.x + ux * reach, n.z + uz * reach], w = 0.5;
        return bb.clone().set(new THREE.Vector3(Math.min(a[0], b[0]) - Math.abs(uz) * w, y + 0.3, Math.min(a[1], b[1]) - Math.abs(ux) * w), new THREE.Vector3(Math.max(a[0], b[0]) + Math.abs(uz) * w, y + 1.75, Math.max(a[1], b[1]) + Math.abs(ux) * w)); };
    W.people = () => (S.crowd ? S.crowd.obstacles(0, 0, 1e9) : []);
    W.extra = () => ex.obstacles?.() || [];
    /** an oriented obstacle box (a person, a car) holds the walker's body at (x, z)? */
    W.inBody = (o, x, z, y, r = 0.3) => { if (Math.abs((o.y ?? y) - y) > 1.3) return false; const dx = x - o.x, dz = z - o.z, f = dx * o.fx + dz * o.fz, l = dx * -o.fz + dz * o.fx; return Math.abs(f) < o.length / 2 + r && Math.abs(l) < o.width / 2 + r; };
    W.inside = (x, z) => !(ex.walkBoundary && !ex.walkBoundary.inside(x, z)) && !(g.walkInside && !g.walkInside(x, z));
    W.pose = (x, z, heading, y) => { s.ctl.enter(x, z, heading, y); s.ctl.vx = s.ctl.vz = 0; s.input.flush?.(); s.input.keys?.clear?.(); };
    return { walker: s.walkerKind, colliders: S.colliders.length, people: S.crowd?.peds.length || 0, hidden: S.crowd?.peds.filter((p) => p.hidden).length || 0, boundary: !!ex.walkBoundary, bike: !!ex.bikeRental, spawn: [ctl.x, ctl.z, ctl.y].map((q) => +q.toFixed(2)) };
}

/** in the page: flood the walkable area, list the blocked steps with nothing drawn */
function sweep({ STEP, RADIUS }) {
    const W = window.__walls, THREE = W.THREE, s = game.spot, S = s.spot, g = S.ground, ex = S.ctx.extras, ctl = s.ctl;
    const STEP_UP = 0.7, key = (i, j) => i + ',' + j, x0 = ctl.x, z0 = ctl.z;
    const cells = new Map(), queue = [], blockedSteps = [];
    const seeds = [[ctl.x, ctl.z, ctl.y], ...Object.values(S.spawns || {}).filter((p) => Math.hypot(p.x - x0, p.z - z0) < RADIUS).map((p) => [p.x, p.z, p.y ?? g.groundAt(p.x, p.z, g.heightAt(p.x, p.z) + 1)])];
    for (const [x, z, y] of seeds) { const i = Math.round((x - x0) / STEP), j = Math.round((z - z0) / STEP), cx = x0 + i * STEP, cz = z0 + j * STEP, cy = g.groundAt(cx, cz, y + 0.3);
        if (!cells.has(key(i, j)) && Number.isFinite(cy) && Math.abs(cy - y) < 1 && !W.pushed(cx, cz, cy)) { const c = { i, j, x: cx, z: cz, y: cy }; cells.set(key(i, j), c); queue.push(c); } }
    let edge = 0, water = 0;
    const edgeSteps = [];
    for (let q = 0; q < queue.length && queue.length < 600000; q++) {
        const f = queue[q];
        for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const i = f.i + di, j = f.j + dj; if (cells.has(key(i, j))) continue;
            const n = { i, j, x: x0 + i * STEP, z: z0 + j * STEP };
            if (Math.hypot(n.x - x0, n.z - z0) > RADIUS) continue;
            const h = g.groundAt(n.x, n.z, f.y);
            if (!Number.isFinite(h) || h > f.y + 40) { water++; continue; }                      // open water / a steep sculpture face: its own drawn thing
            if (h - f.y > STEP_UP) { blockedSteps.push({ kind: 'ledge', f, n, rise: +(h - f.y).toFixed(2) }); continue; }
            if (W.pushed(n.x, n.z, h)) { blockedSteps.push({ kind: 'collider', f, n, y: h }); continue; }
            if (!W.inside(n.x, n.z)) { edge++; edgeSteps.push({ f, n }); continue; }
            n.y = h; cells.set(key(i, j), n); queue.push(n);
        }
    }
    // ---- drawn triangles near the walkable area, in 2 m buckets
    let bx0 = Infinity, bz0 = Infinity, bx1 = -Infinity, bz1 = -Infinity, by0 = Infinity, by1 = -Infinity;
    for (const c of queue) { bx0 = Math.min(bx0, c.x); bx1 = Math.max(bx1, c.x); bz0 = Math.min(bz0, c.z); bz1 = Math.max(bz1, c.z); by0 = Math.min(by0, c.y); by1 = Math.max(by1, c.y); }
    const area = new THREE.Box3(new THREE.Vector3(bx0 - 3, by0 + 0.25, bz0 - 3), new THREE.Vector3(bx1 + 3, by1 + 1.8, bz1 + 3));
    const B = 2, buckets = new Map(), store = [], names = [], bkey = (i, j) => i * 65536 + j;
    for (const m of W.meshes()) W.triangles(m, area, (a, b, c) => {
        const t = store.length / 9; store.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z); names.push(m.name || m.type);
        const i0 = Math.floor((Math.max(bx0 - 3, Math.min(a.x, b.x, c.x)) - bx0) / B), i1 = Math.floor((Math.min(bx1 + 3, Math.max(a.x, b.x, c.x)) - bx0) / B), j0 = Math.floor((Math.max(bz0 - 3, Math.min(a.z, b.z, c.z)) - bz0) / B), j1 = Math.floor((Math.min(bz1 + 3, Math.max(a.z, b.z, c.z)) - bz0) / B);
        for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const k = bkey(i + 8, j + 8); let l = buckets.get(k); if (!l) buckets.set(k, l = []); l.push(t); }
    });
    const tri = new THREE.Triangle(), seenT = new Set();
    const drawn = (box) => { seenT.clear(); const i0 = Math.floor((box.min.x - bx0) / B), i1 = Math.floor((box.max.x - bx0) / B), j0 = Math.floor((box.min.z - bz0) / B), j1 = Math.floor((box.max.z - bz0) / B);
        for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) for (const t of buckets.get(bkey(i + 8, j + 8)) || []) { if (seenT.has(t)) continue; seenT.add(t); const o = t * 9;
            if (Math.max(store[o + 1], store[o + 4], store[o + 7]) < box.min.y || Math.min(store[o + 1], store[o + 4], store[o + 7]) > box.max.y) continue;
            tri.a.set(store[o], store[o + 1], store[o + 2]); tri.b.set(store[o + 3], store[o + 4], store[o + 5]); tri.c.set(store[o + 6], store[o + 7], store[o + 8]); if (box.intersectsTriangle(tri)) return names[t]; }
        return null; };
    // ---- blocked steps with nothing drawn, grouped by cause
    const groups = new Map(); let solid = 0;
    const add = (id, kind, cause, st) => { let G = groups.get(id); if (!G) groups.set(id, G = { kind, cause, steps: 0, sx: 0, sz: 0, eg: [] }); G.steps++; G.sx += st.n.x; G.sz += st.n.z; if (G.eg.length < 40) G.eg.push({ f: [st.f.x, st.f.z, st.f.y], n: [st.n.x, st.n.z] }); };
    for (const st of blockedSteps) {
        if (drawn(W.aheadBox(st.f, st.n, st.f.y))) { solid++; continue; }
        if (st.kind === 'ledge') { add('ledge:' + Math.round(st.n.x / 3) + ':' + Math.round(st.n.z / 3), 'ledge', { rise: st.rise }, st); continue; }
        const hit = W.hits(st.n.x, st.n.z, st.y); if (!hit.length) { add('unknown:' + Math.round(st.n.x / 3) + ':' + Math.round(st.n.z / 3), 'collider', { shape: 'unknown' }, st); continue; }
        for (const b of hit) add('c' + W.colliderId(b), 'collider', W.describe(b), st);
    }
    // ---- people and cars: an obstacle that is not drawn, where the walker can go
    const reach = (x, z) => { const i = Math.round((x - x0) / STEP), j = Math.round((z - z0) / STEP); for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const c = cells.get(key(i + a, j + b)); if (c) return c; } return null; };
    const people = W.people(); let hiddenPeople = 0;
    for (const o of people) { const p = o.ped; if (!p?.hidden) continue; const c = reach(o.x, o.z); if (!c || Math.abs((o.y ?? c.y) - c.y) > 1.3) continue; hiddenPeople++;
        add('person:' + p.id, 'hidden-person', { x: +o.x.toFixed(2), z: +o.z.toFixed(2), act: p.act, group: Object.keys(p.group || {}).filter((k) => ['party', 'club', 'tour', 'wcpFan'].includes(k) && p.group[k]).join(',') || null, persona: p.persona || null }, { f: c, n: { x: o.x, z: o.z } }); }
    const out = { cells: queue.length, areaM2: Math.round(queue.length * STEP * STEP), blockedSteps: blockedSteps.length, drawnStops: solid, water, edgeSteps: edge, triangles: store.length / 9, obstaclesPeople: people.length, hiddenPeopleInReach: hiddenPeople, groups: [] };
    for (const [id, G] of groups) out.groups.push({ id, kind: G.kind, steps: G.steps, x: +(G.sx / G.steps).toFixed(2), z: +(G.sz / G.steps).toFixed(2), cause: G.cause, eg: G.eg });
    out.groups.sort((a, b) => b.steps - a.steps);
    // the visit edge: steps that leave the boundary over open ground (no wall within a metre beyond); each needs the edge
    // line drawn on the ground there
    { const open = edgeSteps.filter((e) => !drawn(W.aheadBox(e.f, e.n, e.f.y, 1.2))), runs = [], meshes = W.meshes().filter((m) => /edge-mark/.test(m.name || '')); let unmarked = 0;
        for (const e of open) { const y = g.groundAt(e.n.x, e.n.z, e.f.y), marked = meshes.length && W.drawnIn(new THREE.Box3(new THREE.Vector3(Math.min(e.f.x, e.n.x) - 0.7, y - 0.15, Math.min(e.f.z, e.n.z) - 0.7), new THREE.Vector3(Math.max(e.f.x, e.n.x) + 0.7, y + 0.2, Math.max(e.f.z, e.n.z) + 0.7)), meshes).length > 0;
            if (marked) continue; unmarked++; let r = runs.find((q) => Math.hypot(q.x - e.n.x, q.z - e.n.z) < 6); if (!r) runs.push(r = { x: e.n.x, z: e.n.z, steps: 0, f: [e.f.x, e.f.z, e.f.y], n: [e.n.x, e.n.z] }); r.steps++; }
        out.edge = { openSteps: open.length, openM: +(open.length * STEP).toFixed(1), unmarkedSteps: unmarked, runs: runs.map((r) => ({ ...r, widthM: +(r.steps * STEP).toFixed(1) })) }; }
    window.__walls.cells = cells; window.__walls.cellAt = (x, z) => cells.get(key(Math.round((x - x0) / STEP), Math.round((z - z0) / STEP)));
    return out;
}

/** in the page: stand beside a group (so level of detail and culling are the player's) and test again what is drawn */
function retest({ group }) {
    const W = window.__walls, s = game.spot, kept = [];
    for (const e of group.eg) {
        const [fx, fz, fy] = e.f, [nx, nz] = e.n, heading = Math.atan2(-(nx - fx), -(nz - fz));
        if (!kept.length || kept.length < 3) { W.pose(fx, fz, heading, fy); step(2); }
        const names = W.drawnIn(W.aheadBox({ x: fx, z: fz }, { x: nx, z: nz }, fy));
        if (!names.length) kept.push(e); else e.drawn = names;
        if (kept.length >= 3 && group.kind !== 'collider') break;
    }
    void s; return { invisible: kept.length, of: group.eg.length, eg: kept[0] || null, drawn: group.eg.find((e) => e.drawn)?.drawn || null };
}

/** in the page: the pose for a played probe (back along the approach while it stays free), facing the stop */
function approach({ eg, back }) {
    const W = window.__walls, [fx, fz, fy] = eg.f, [nx, nz] = eg.n, L = Math.hypot(nx - fx, nz - fz) || 1, ux = (nx - fx) / L, uz = (nz - fz) / L;
    let sx = fx, sz = fz, sy = fy;
    for (let d = 0.25; d <= back; d += 0.25) { const x = fx - ux * d, z = fz - uz * d, c = W.cellAt(x, z); if (!c || Math.abs(c.y - sy) > 0.3 || W.pushed(x, z, c.y) || !W.inside(x, z)) break; sx = x; sz = z; sy = c.y; }
    const heading = Math.atan2(-ux, -uz); W.pose(sx, sz, heading, sy); step(2);
    const c = game.spot.ctl; c.pitch = 0; c.place?.(); game.drawFrame();
    return { x: sx, z: sz, y: sy, heading, toStop: Math.hypot(nx - sx, nz - sz), ux, uz };
}

/** in the page: run the crowd for `minutes` with the player standing beside walls and in the narrow passages of the
 *  visit's paths, and log the people who (a) walk without getting anywhere for 2 s, (b) stand within 0.25 m of someone
 *  else for 2 s, (c) are inside or within 0.15 m of a wall for 2 s */
function crowdSweep({ minutes, places: nPlaces }) {
    const W = window.__walls, s = game.spot, S = s.spot, C = S.crowd, g = S.ground; if (!C) return null;
    const clear = (x, z, y) => { for (let r = 0.4; r <= 3; r += 0.2) { const h = W.collide(S.colliders, x, z, r, y + 0.25); if (h) return { r, h }; } return { r: 3.2, h: null }; };
    const places = [{ x: s.ctl.x, z: s.ctl.z, y: s.ctl.y, what: 'arrival' }], cand = [];
    for (const path of S.ctx.crowdCfg?.paths || []) for (const [x, z] of path) { const c = W.cellAt(x, z); if (!c) continue; const k = clear(x, z, c.y); if (k.h && k.r <= 2.4) cand.push({ x, z, y: c.y, r: k.r, h: k.h }); }
    cand.sort((a, b) => a.r - b.r);
    for (const q of cand) { if (places.length >= nPlaces) break; if (places.some((p) => Math.hypot(p.x - q.x, p.z - q.z) < 30)) continue;
        // beside the wall: from the path point toward the nearest wall, as far as the body goes
        const L = Math.hypot(q.h.px, q.h.pz) || 1; let px = q.x, pz = q.z; for (let d = 0.1; d <= 2; d += 0.1) { const x = q.x - q.h.px / L * d, z = q.z - q.h.pz / L * d; if (W.pushed(x, z, q.y) || !W.inside(x, z)) break; px = x; pz = z; }
        places.push({ x: px, z: pz, y: q.y, what: `beside a wall, path clearance ${q.r.toFixed(1)} m` }); }
    const T = new Map(), ev = { inPlace: [], close: [], wall: [] }, steps = Math.round(minutes * 60 / 0.05), per = Math.ceil(steps / places.length);
    const rec = (p) => { let t = T.get(p); if (!t) T.set(p, t = { rx: p.x, rz: p.z, still: 0, close: 0, wall: 0, done: {} }); return t; };
    const who = (p) => ({ id: p.id, act: p.act, x: +p.x.toFixed(2), z: +p.z.toFixed(2), y: +p.y.toFixed(2), t: +(s.t).toFixed(0) });
    const walking = new Set(), close = new Set(), wall = new Set();
    // bodies bunched together: people on their feet whose bodies overlap (centres under 0.35 m apart, chained) (a pile at a blocked route grows with time)
    const clusters = () => { const live = C.peds.filter((p) => !p.hidden && p.act !== 'sit' && !p.seated && !p.groundSit && !p.group?.line), seen = new Set(); let best = { size: 1 };
        for (const p of live) { if (seen.has(p)) continue; const comp = [p]; seen.add(p); for (let k = 0; k < comp.length; k++) for (const q of live) if (!seen.has(q) && Math.abs(q.y - comp[k].y) < 1 && Math.hypot(q.x - comp[k].x, q.z - comp[k].z) < 0.35) { seen.add(q); comp.push(q); }
            if (comp.length > best.size) best = { size: comp.length, x: +(comp.reduce((t, q) => t + q.x, 0) / comp.length).toFixed(2), z: +(comp.reduce((t, q) => t + q.z, 0) / comp.length).toFixed(2), y: +comp[0].y.toFixed(2), walkers: comp.filter((q) => q.act === 'walk').length }; }
        return best; };
    let largest = { size: 1 };
    for (let n = 0; n < steps; n++) {
        if (n % per === 0) { const pl = places[Math.min(places.length - 1, n / per)]; W.pose(pl.x, pl.z, s.ctl.heading, pl.y); }
        step(1);
        if (n % 10) continue;
        if (n % 200 === 0 && n >= steps - 2400) { const c = clusters(); if (c.size > largest.size) largest = { ...c, t: Math.round(n * 0.05) }; }
        const live = C.peds.filter((p) => !p.hidden && !p.driven), grid = new Map(), gk = (p) => Math.floor(p.x) + ',' + Math.floor(p.z);
        for (const p of live) { const k = gk(p); (grid.get(k) || grid.set(k, []).get(k)).push(p); }
        for (const p of live) { const t = rec(p), pl = { x: s.ctl.x, z: s.ctl.z };
            // (a) walking, going nowhere
            if (p.act === 'walk' && !(p.talkT > 0)) { if (Math.hypot(p.x - t.rx, p.z - t.rz) > 0.35) { t.rx = p.x; t.rz = p.z; t.still = 0; t.done.a = false; } else if ((t.still += 0.5) >= 2 && !t.done.a) { t.done.a = true; walking.add(p);
                const tg = p.line?.pts[p.i], k = clear(p.x, p.z, p.y), tb = tg ? W.collide(S.colliders, tg[0], tg[1], 0.4, p.y + 0.25, true) : null;
                ev.inPlace.push({ ...who(p), speed: +p.speed.toFixed(2), playerM: +Math.hypot(p.x - pl.x, p.z - pl.z).toFixed(1), wallM: +k.r.toFixed(1), wall: k.h ? W.describe(k.h.hit) : null, target: tg ? tg.map((q) => +q.toFixed(1)) : null, targetInWall: !!tb, others: live.filter((q) => q !== p && Math.hypot(q.x - p.x, q.z - p.z) < 0.6).length }); } }
            else { t.rx = p.x; t.rz = p.z; t.still = 0; }
            // (b) inside someone's personal space
            let near = null; for (let a = -1; a <= 1 && !near; a++) for (let b = -1; b <= 1 && !near; b++) for (const q of grid.get((Math.floor(p.x) + a) + ',' + (Math.floor(p.z) + b)) || []) if (q !== p && Math.abs(q.y - p.y) < 1 && Math.hypot(q.x - p.x, q.z - p.z) < 0.25) { near = q; break; }
            if (!near) { t.close = 0; t.done.b = false; } else if ((t.close += 0.5) >= 2 && !t.done.b) { t.done.b = true; close.add(p); if (p.id < near.id || t.close === 2) ev.close.push({ ...who(p), with: near.id, withAct: near.act, group: p.group?.act || null, m: +Math.hypot(near.x - p.x, near.z - p.z).toFixed(2) }); }
            // (c) in or against a wall
            const inWall = p.act !== 'sit' && !p.seated && !p.groundSit ? W.collide(S.colliders, p.x, p.z, 0.15, p.y + 0.25) : null;
            if (!inWall) { t.wall = 0; t.done.c = false; } else if ((t.wall += 0.5) >= 2 && !t.done.c) { t.done.c = true; wall.add(p); ev.wall.push({ ...who(p), pen: +Math.hypot(inWall.px, inWall.pz).toFixed(2), wall: W.describe(inWall.hit) }); }
        }
    }
    const end = clusters(), slots = S.ctx.extras.bikeRental?.slots, stand = slots?.length ? { x: +(slots.reduce((t, q) => t + q.x, 0) / slots.length).toFixed(2), z: +(slots.reduce((t, q) => t + q.z, 0) / slots.length).toFixed(2) } : null;
    if (stand) { const near = C.peds.filter((p) => !p.hidden && Math.hypot(p.x - stand.x, p.z - stand.z) < 4); stand.y = +g.heightAt(stand.x, stand.z).toFixed(2); stand.people = near.length; stand.walkers = near.filter((p) => p.act === 'walk').length;
        stand.routeM = +Math.min(1e3, ...(S.ctx.crowdCfg?.paths || []).flatMap((pts) => pts.slice(1).map((b, i) => { const a = pts[i], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((stand.x - a[0]) * dx + (stand.z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(stand.x - a[0] - dx * t, stand.z - a[1] - dz * t); }))).toFixed(1); }
    return { minutes, largestCluster: largest.size > end.size ? largest : end, clusterAtEnd: end, stand, people: C.peds.length, places: places.map((p) => ({ x: +p.x.toFixed(1), z: +p.z.toFixed(1), what: p.what })), counts: { walkInPlace: ev.inPlace.length, walkInPlacePeople: walking.size, close: ev.close.length, closePeople: close.size, wall: ev.wall.length, wallPeople: wall.size }, inPlace: ev.inPlace.slice(0, 80), close: ev.close.slice(0, 80), wall: ev.wall.slice(0, 80) };
}
/** in the page: a camera pose 3-5 m from (x, z) with a free view of it, drawn */
function lookAt({ x, z, y }) {
    const W = window.__walls, s = game.spot;
    for (const R of [3.5, 4.5, 2.5, 6]) for (let a = 0; a < 12; a++) { const px = x + Math.cos(a * Math.PI / 6) * R, pz = z + Math.sin(a * Math.PI / 6) * R, c = W.cellAt(px, pz); if (!c || Math.abs(c.y - y) > 0.6 || W.pushed(px, pz, c.y)) continue;
        let free = true; for (let t = 0.15; t < 0.9; t += 0.1) if (W.collide(s.spot.colliders, px + (x - px) * t, pz + (z - pz) * t, 0.1, c.y + 1.2)) { free = false; break; }
        if (!free) continue; W.pose(px, pz, Math.atan2(-(x - px), -(z - pz)), c.y); s.ctl.pitch = -0.12; s.ctl.place?.(); s.spot.crowd._writeMatrices?.(); game.drawFrame(); return true; }
    return false;
}

if (require.main === module) (async () => {
    const { chromium } = require('playwright');
    fs.mkdirSync(out, { recursive: true });
    await new Promise((r) => server.listen(0, '127.0.0.1', r));
    const base = `http://127.0.0.1:${server.address().port}/game/?q=low`;
    const browser = await chromium.launch({ headless: true, args: ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
    const result = { step: STEP, radius: RADIUS, hours: HOURS, visits: {}, findings: [] };
    const open = async (id, hour) => {
        const context = await browser.newContext({ viewport: { width: 1280, height: 720 } }), page = await context.newPage(), errors = [];
        page.setDefaultTimeout(600000); page.on('pageerror', (e) => errors.push(e.message));
        await context.route(/api\.open-meteo\.com/, (r) => r.fulfill({ json: { error: true } }));
        await page.addInitScript(() => { window.requestAnimationFrame = () => 0; });
        await page.addInitScript(recordColliderOrigins);
        await page.goto(base); await page.waitForFunction(() => window.game?.achievements);
        const okSpot = await page.evaluate(async ([id, hour]) => { game.setRoamHour(hour); game.setRoamSeason('summer'); game.setRoamWeather('clear'); const ok = await game.enterSpot(id); game.audio?.setMuted?.(true); return ok !== false && !!game.spot; }, [id, hour]);
        if (!okSpot) throw new Error(`could not open ${id}`);
        const info = await page.evaluate(install, ignoredMesh.source); await page.evaluate(() => step(40));
        return { context, page, errors, info };
    };
    try {
        let ids = arg('spots', '');
        if (!ids || ids === 'all') { const { page, context } = await open('arcul-de-triumf', 12);
            ids = await page.evaluate(async (all) => { const m = await import('/game/src/spots/index.js'); return (all ? m.SPOTS_ALL.map((q) => q.id) : (await import('/game/src/spot-availability.js')).MENU_ORDER).join(','); }, ids === 'all'); await context.close(); }
        for (const id of String(ids).split(',').filter(Boolean)) for (const hour of HOURS) {
            const name = `${id}@${hour}`, t0 = Date.now(); let v;
            try {
                const { context, page, errors, info } = await open(id, hour);
                const sw = await page.evaluate(sweep, { STEP, RADIUS });
                // re-test each group from beside it; what is still undrawn there is a finding
                const groups = [];
                for (const G of sw.groups) {
                    const r = G.kind === 'hidden-person' ? { invisible: 1, of: 1, eg: G.eg[0] } : await page.evaluate(retest, { group: G });
                    if (!r.invisible) continue;
                    groups.push({ id: G.id, kind: G.kind, steps: G.steps, x: G.x, z: G.z, cause: G.cause, eg: r.eg });
                }
                const hiddenNow = await page.evaluate(() => game.spot.spot.crowd?.peds.filter((p) => p.hidden).length || 0);
                v = { ...info, hiddenPeople: hiddenNow, seconds: 0, cells: sw.cells, areaM2: sw.areaM2, blockedSteps: sw.blockedSteps, drawnStops: sw.drawnStops, invisibleSteps: groups.reduce((t, G) => t + G.steps, 0), invisibleGroups: groups.length,
                    byKind: groups.reduce((m, G) => { m[G.kind] = (m[G.kind] || 0) + 1; return m; }, {}), edge: sw.edge, groups, played: [] };
                // ---- played with real keys: walk (and ride) into the worst groups, with a picture from the walker's eye
                const worst = [...groups].sort((a, b) => (b.kind === 'hidden-person') - (a.kind === 'hidden-person') || b.steps - a.steps).slice(0, SHOTS);
                for (const [k, G] of worst.entries()) {
                    const tag = `${name}-${String(k + 1).padStart(2, '0')}-${G.kind}-${String(G.id).replace(/[^\w.-]+/g, '_')}`;
                    const a = await page.evaluate(approach, { eg: G.eg, back: 3 });
                    await page.screenshot({ path: path.join(out, tag + '.png') });
                    await page.keyboard.down('w'); const walked = await page.evaluate(({ a }) => { const c = game.spot.ctl; step(70); return (c.x - a.x) * a.ux + (c.z - a.z) * a.uz; }, { a }); await page.keyboard.up('w'); await page.evaluate(() => step(2));
                    const rec = { group: G.id, kind: G.kind, cause: G.cause, from: [a.x, a.z].map((q) => +q.toFixed(2)), toStop: +a.toStop.toFixed(2), walkedM: +walked.toFixed(2), freeWalkM: +(70 * 0.05 * 1.7).toFixed(2), file: tag + '.png' };
                    if (RIDE && info.bike) {
                        await page.evaluate(approach, { eg: G.eg, back: 3 });
                        await page.evaluate(() => { const s = game.spot, it = s.spot.interactables.find((q) => q.kind === 'bike' && !q.noTour); const c = s.ctl, keep = [it.x, it.z]; it.x = c.x; it.z = c.z; window.__bikeIt = [it, keep]; step(1); });
                        await page.keyboard.press('e'); await page.evaluate(() => { step(3); const [it, keep] = window.__bikeIt; it.x = keep[0]; it.z = keep[1]; });
                        const riding = await page.evaluate(() => !!game.spot.riding);
                        if (riding) { await page.keyboard.down('w'); const rode = await page.evaluate(({ a }) => { const c = game.spot.ctl; step(70); game.drawFrame(); return { m: (c.x - a.x) * a.ux + (c.z - a.z) * a.uz, v: game.spot.spot.ctx.extras.bikeRental.debug()?.speed ?? 0 }; }, { a }); await page.keyboard.up('w');
                            await page.screenshot({ path: path.join(out, tag + '-bike.png') });
                            rec.rodeM = +rode.m.toFixed(2); rec.rideSpeed = +rode.v.toFixed(2); rec.bikeFile = tag + '-bike.png';
                            await page.evaluate(() => { game.spot.cancelActivities('leave'); step(3); }); }
                        else rec.rodeM = null;
                    }
                    fs.writeFileSync(path.join(out, tag + '.json'), JSON.stringify({ visit: id, hour, ...rec, eg: G.eg }, null, 2));
                    v.played.push(rec);
                }
                if (STREETS) v.streets = await streets(page, info, RIDE);
                if (CROWD) { v.crowd = await page.evaluate(crowdSweep, { minutes: CROWD, places: 5 });
                    if (v.crowd) { fs.mkdirSync(path.join(out, 'crowd'), { recursive: true });
                        for (const [tag, at] of [['cluster', v.crowd.clusterAtEnd.size > 1 ? v.crowd.clusterAtEnd : null], ['bike-stand', v.crowd.stand]]) if (at && await page.evaluate(lookAt, at)) { at.file = `crowd/${name}-${tag}.png`; await page.screenshot({ path: path.join(out, at.file) }); }
                        for (const kind of ['inPlace', 'close', 'wall']) for (const [k, e] of v.crowd[kind].slice(0, 2).entries()) {
                            // the person as they stand now (they may have moved on since the event)
                            const now = await page.evaluate((id) => { const p = game.spot.spot.crowd.peds[id]; return p && { x: p.x, z: p.z, y: p.y }; }, e.id);
                            if (now && await page.evaluate(lookAt, now)) { e.file = `crowd/${name}-${kind}-${k + 1}-person${e.id}.png`; await page.screenshot({ path: path.join(out, e.file) }); } } } }
                v.errors = errors; v.seconds = Math.round((Date.now() - t0) / 1000);
                await context.close();
            } catch (e) { v = { error: String(e?.stack || e) }; }
            result.visits[name] = v;
            if (v.error) result.findings.push({ visit: name, kind: 'error', error: v.error });
            for (const G of v.groups || []) result.findings.push({ visit: name, kind: G.kind, steps: G.steps, at: [G.x, G.z], cause: G.cause });
            for (const q of v.streets?.stalls || []) if (q.invisible) result.findings.push({ visit: name, kind: 'played-stall', ...q });
            for (const r of v.edge?.runs || []) result.findings.push({ visit: name, kind: 'unmarked-edge', steps: r.steps, at: [r.x, r.z], widthM: r.widthM });
            if (v.crowd?.largestCluster.size >= 3) result.findings.push({ visit: name, kind: 'crowd-pile', ...v.crowd.largestCluster });
            if (v.crowd) for (const [kind, key] of [['crowd-walks-in-place', 'walkInPlace'], ['crowd-inside-each-other', 'close'], ['crowd-in-wall', 'wall']]) if (v.crowd.counts[key]) result.findings.push({ visit: name, kind, events: v.crowd.counts[key], people: v.crowd.counts[key + 'People'], eg: v.crowd[{ walkInPlace: 'inPlace', close: 'close', wall: 'wall' }[key]][0] });
            console.log(`${name}: ${v.error ? 'ERROR ' + v.error.split('\n')[0] : `${v.areaM2} m2 walkable, ${v.blockedSteps} blocked steps, ${v.invisibleSteps} with nothing drawn in ${v.invisibleGroups} groups ${JSON.stringify(v.byKind)}, hidden people ${v.hiddenPeople}, open visit edge ${v.edge.openM} m, unmarked ${v.edge.unmarkedSteps} steps in ${v.edge.runs.length} runs${v.streets ? `, streets: ${JSON.stringify(v.streets.summary)}` : ''}${v.crowd ? `, crowd ${v.crowd.minutes} min: ${JSON.stringify(v.crowd.counts)}, largest cluster ${v.crowd.largestCluster.size}${v.crowd.stand ? `, at the bike stand ${v.crowd.stand.people} (${v.crowd.stand.walkers} walkers, route ${v.crowd.stand.routeM} m away)` : ''}` : ''}, ${v.seconds} s`}`);
            fs.writeFileSync(path.join(out, 'results.json'), JSON.stringify(result, null, 2));
        }
    } finally { fs.writeFileSync(path.join(out, 'results.json'), JSON.stringify(result, null, 2)); await browser.close(); server.close(); }
    for (const f of result.findings.slice(0, 60)) console.log('FINDING', JSON.stringify(f));
    console.log(result.findings.length ? `${result.findings.length} invisible stop(s), see ${out}/results.json` : 'invisible walls: none');
    if (result.findings.length) process.exitCode = 1;
})().catch((e) => { console.error(e); process.exit(1); });

/** played: along the visit's own street graph (the crowd's paths, centre and both sides) with real keys held; every stall
 *  is looked at (what holds the body, and whether anything is drawn there) */
async function streets(page, info, ride) {
    const plan = await page.evaluate(() => {
        const S = game.spot.spot, W = window.__walls, paths = S.ctx.crowdCfg?.paths || [], legs = [];
        for (const p of paths) for (const off of [0, 1.6, -1.6]) { const pts = [];
            for (let i = 0; i < p.length; i++) { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = p[i][0] + (b[1] - a[1]) / L * off, z = p[i][1] - (b[0] - a[0]) / L * off, c = W.cellAt(x, z); if (c && W.inside(x, z)) pts.push([x, z, c.y]); else if (pts.length > 1) { legs.push(pts.splice(0)); } else pts.length = 0; }
            if (pts.length > 1) legs.push(pts); }
        return legs.filter((l) => l.reduce((t, q, i) => t + (i ? Math.hypot(q[0] - l[i - 1][0], q[1] - l[i - 1][1]) : 0), 0) > 6);
    });
    const out = { summary: {}, stalls: [] };
    for (const mode of ride && info.bike ? ['walk', 'ride'] : ['walk']) {
        let metres = 0, stalls = 0, invisible = 0;
        for (const leg of plan) {
            await page.evaluate(({ leg, mode }) => { const W = window.__walls, s = game.spot, [x, z, y] = leg[0]; if (s.riding) { s.cancelActivities('leave'); step(2); } W.pose(x, z, Math.atan2(-(leg[1][0] - x), -(leg[1][1] - z)), y); step(1);
                if (mode === 'ride') { const it = s.spot.interactables.find((q) => q.kind === 'bike' && !q.noTour); window.__bikeIt = [it, [it.x, it.z]]; it.x = x; it.z = z; step(1); } }, { leg, mode });
            if (mode === 'ride') { await page.keyboard.press('e'); await page.evaluate(() => { step(3); const [it, keep] = window.__bikeIt; it.x = keep[0]; it.z = keep[1]; }); }
            await page.keyboard.down('w'); const held = new Set();
            let wi = 1, guard = 0;
            while (wi < leg.length && guard++ < 4000) {
                const r = await page.evaluate(({ leg, wi, mode }) => {
                    const W = window.__walls, s = game.spot, c = s.ctl, S = s.spot, win = W.win || (W.win = { n: 0, m: 0 }); let stall = null, moved = 0, held = false, steer = 0;
                    for (let k = 0; k < 6 && wi < leg.length; k++) {
                        while (wi < leg.length && Math.hypot(leg[wi][0] - c.x, leg[wi][1] - c.z) < (mode === 'ride' ? 1.6 : 0.6)) wi++;
                        if (wi >= leg.length) break;
                        const want = Math.atan2(-(leg[wi][0] - c.x), -(leg[wi][1] - c.z));
                        if (mode === 'walk') { c.heading = want; } else { let e = want - c.heading; e = Math.atan2(Math.sin(e), Math.cos(e)); steer = Math.abs(e) < 0.06 ? 0 : e < 0 ? 1 : -1; }
                        const bx = c.x, bz = c.z; step(1); const d = Math.hypot(c.x - bx, c.z - bz); moved += d;
                        // held up: under 0.25 m in 1.2 s with the key down (a start from rest covers more)
                        win.n++; win.m += d; if (win.n >= 24) { held = win.m < 0.25; win.n = 0; win.m = 0; if (held) break; }
                        if (mode === 'ride' && steer) break;
                    }
                    if (held) { // what is in the body's way one step ahead
                        const ux = -Math.sin(c.heading), uz = -Math.cos(c.heading), y = c.y, n = { x: c.x + ux * 0.45, z: c.z + uz * 0.45 }, r = mode === 'ride' ? 0.45 : 0.3;
                        const person = W.people().find((o) => W.inBody(o, n.x, n.z, y, r)), car = W.extra().find((o) => W.inBody(o, n.x, n.z, y, r)), hit = W.hits(n.x, n.z, y), gy = S.ground.groundAt(n.x, n.z, y);
                        const what = person ? (person.ped?.hidden ? 'hidden-person' : 'person') : car ? 'car' : hit.length ? 'collider' : !W.inside(n.x, n.z) ? 'edge' : !Number.isFinite(gy) || gy - y > 0.6 ? 'ledge' : 'none';
                        const drawn = W.drawnIn(W.aheadBox({ x: c.x, z: c.z }, n, y));
                        stall = { mode, what, x: +c.x.toFixed(2), z: +c.z.toFixed(2), heading: +c.heading.toFixed(2), drawn: drawn.slice(0, 4), invisible: what === 'hidden-person' || (!drawn.length && !['person', 'car', 'edge', 'none'].includes(what)), cause: hit[0] ? W.describe(hit[0]) : person ? { act: person.ped?.act, hidden: !!person.ped?.hidden } : null };
                        // past it: the next point of the leg that is free
                        let j = wi; while (j < leg.length && (Math.hypot(leg[j][0] - c.x, leg[j][1] - c.z) < 2.5 || W.pushed(leg[j][0], leg[j][1], leg[j][2]) || W.people().some((o) => W.inBody(o, leg[j][0], leg[j][1], leg[j][2], 0.5)))) j++;
                        if (mode === 'ride' && s.riding) { s.cancelActivities('leave'); step(2); }
                        if (j < leg.length) { W.pose(leg[j][0], leg[j][1], c.heading, leg[j][2]); step(1); } wi = j + 1; stall.resume = mode === 'ride' && j < leg.length;
                    }
                    return { wi, moved, stall, steer };
                }, { leg, wi, mode });
                wi = r.wi; metres += r.moved;
                if (mode === 'ride') { for (const [k, on] of [['a', r.steer < 0], ['d', r.steer > 0]]) { if (on && !held.has(k)) { await page.keyboard.down(k); held.add(k); } else if (!on && held.has(k)) { await page.keyboard.up(k); held.delete(k); } } }
                if (r.stall) { stalls++; if (r.stall.invisible) invisible++; out.stalls.push(r.stall);
                    if (mode === 'walk') { await page.keyboard.up('w'); await page.keyboard.down('w'); } // (the pose past a stall clears the held keys)
                    if (r.stall.resume) { await page.keyboard.up('w'); await page.evaluate(() => { const s = game.spot, it = window.__bikeIt[0], c = s.ctl; it.x = c.x; it.z = c.z; step(1); }); await page.keyboard.press('e'); await page.evaluate(() => { step(3); const [it, keep] = window.__bikeIt; it.x = keep[0]; it.z = keep[1]; }); await page.keyboard.down('w'); } }
            }
            await page.keyboard.up('w'); for (const k of held) await page.keyboard.up(k);
            await page.evaluate(() => { const s = game.spot; if (s.riding) s.cancelActivities('leave'); step(2); });
        }
        const by = out.stalls.filter((q) => q.mode === mode).reduce((m, q) => { m[q.what] = (m[q.what] || 0) + 1; return m; }, {});
        out.summary[mode] = { legs: plan.length, metres: Math.round(metres), stalls, invisible, by };
    }
    return out;
}
