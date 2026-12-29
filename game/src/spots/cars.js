// ============================================================================
//  Light street traffic for spot scenes: cars looping along lane polylines
//  (yielding to the walker and to the car ahead), plus parked cars. Uses the
//  game's vehicle models (vehicles.js, read-only import). Pike Place has none.
// ============================================================================
import * as THREE from '../../vendor/three.module.min.js';
import { makeVehicle, CAR_COLORS, pickFleetKind, fleetColor } from '../vehicles.js';
import { distPolyline, rng, GeoBatch } from './kit.js';
import { groundPose, poseQuaternion, easePose, wheelPoints } from '../car-pose.js';

const CLEAR = 0.01, _q = [0, 0, 0, 1]; // (tyres a centimetre above the surface: no z-fight with their contact shadow)
function tyreContacts(u) {
    return u.wheelPts ??= { ...wheelPoints(u.length, u.width), patch: 0.5 };
}
/** stands a vehicle on the ground under its four wheels: height, pitch and roll of the street (car-pose.js) */
function standOn(ground, v, x, z, yaw, state = null, dt = 0) {
    const wp = tyreContacts(v.userData);
    let p = groundPose((qx, qz) => ground.heightAt(qx, qz), x, z, yaw, wp);
    if (state) p = easePose(state, p, dt);
    v.position.set(x, p.y + CLEAR, z); poseQuaternion(yaw, p.a, p.b, _q); v.quaternion.set(_q[0], _q[1], _q[2], _q[3]);
    return p;
}

// Keep the road's distance coordinate for signals and following gaps. The car
// follows a triangular moving average of the centreline over ±6 m (one snap
// interval). At an isolated 90° turn this rounds off one metre on either axis.
const TURN = 6;
function lanePath(pts) {
    let L = 0;
    const segments = [];
    function add([x, z], [u, v]) {
        const len = Math.hypot(u - x, v - z);
        if (!len) return;
        const tx = (u - x) / len, tz = (v - z) / len, prev = segments.at(-1);
        segments.push({ s: L, x, z, tx, tz, dx: prev ? tx - prev.tx : 0, dz: prev ? tz - prev.tz : 0 });
        L += len;
    }
    for (let i = 1; i < pts.length; i++) add(pts[i - 1], pts[i]);
    // Both lanes at the arch loop. The offset lane has a sub-metre seam.
    const loop = L > 2 * TURN && Math.hypot(pts[0][0] - pts.at(-1)[0], pts[0][1] - pts.at(-1)[1]) < 1;
    if (!loop) return { L, loop, segments };
    add(pts.at(-1), pts[0]);
    const first = segments[0], last = segments.at(-1);
    first.dx = first.tx - last.tx; first.dz = first.tz - last.tz;
    const before = segments.filter(p => p.s > L - TURN).map(p => ({ ...p, s: p.s - L }));
    const after = segments.filter(p => p.s < TURN).map(p => ({ ...p, s: p.s + L }));
    return { L, loop, segments: [...before, ...segments, ...after] };
}

function followLane(c, advance = 0) {
    const { segments } = c.path, { s } = c;
    let i = 0, hi = segments.length;
    while (hi - i > 1) {
        const mid = (i + hi) >> 1;
        if (segments[mid].s <= s) i = mid; else hi = mid;
    }
    const p = segments[i];
    let x = p.x + p.tx * (s - p.s), z = p.z + p.tz * (s - p.s);
    let tx = p.tx, tz = p.tz, ax = 0, az = 0;
    // Each corner contributes a cubic correction times its change in tangent.
    // Its derivatives give continuous heading and curvature even at a full stop.
    while (i && segments[i - 1].s > s - TURN) i--;
    for (; i < segments.length && segments[i].s < s + TURN; i++) {
        const k = segments[i], d = s - k.s, w = 1 - Math.abs(d) / TURN;
        if (w <= 0) continue;
        const bend = TURN * w * w * w / 6, slope = (d < 0 ? 0.5 : -0.5) * w * w;
        x += bend * k.dx; z += bend * k.dz;
        tx += slope * k.dx; tz += slope * k.dz;
        ax += w * k.dx / TURN; az += w * k.dz / TURN;
    }
    const u = c.v.userData, norm2 = tx * tx + tz * tz;
    const curvature = (tz * ax - tx * az) / Math.max(1e-6, norm2 * Math.sqrt(norm2));
    u.wheelSteer = Math.max(-0.60, Math.min(0.60, Math.atan(tyreContacts(u).wheelbase * curvature)));
    // Roll by the actual change of position, excluding an open route's hidden reset.
    if (advance) u.wheelTravel += !c.path.loop && s < advance ? advance : Math.hypot(x - c.x, z - c.z);
    c.x = x; c.z = z; c.yaw = Math.atan2(-tx, -tz); // vehicles face −z
}

function laneDistance(pts, point) {
    const q = distPolyline(point.x, point.z, pts);
    let s = Math.hypot(q.cx - pts[q.i][0], q.cz - pts[q.i][1]);
    for (let k = 1; k <= q.i; k++) s += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]);
    return s;
}

const KINDS = ['sedan', 'sedan', 'hatch', 'suv', 'suv', 'pickup', 'van', 'sedan'];
/**
 * @param {SceneContext} ctx
 * A lane may carry stop lines: `stops: [{ x, z, closed(session) }]` (a signal: cars wait with their nose at the point
 * of the lane nearest x, z while closed() is true; a car too close to brake drives through).
 * `mappedLanes` is for routes already built from roadLanes on specific OSM
 * ways, including their turn transitions. Re-snapping can swap carriageways.
 * @param {{ lanes?: [{pts:[[x,z]], n?:number, speed?:number, kinds?:string[], stops?:[{x:number,z:number,closed:Function}]}], mappedLanes?:boolean, parked?: [{x,z,yaw,kind?,color?}], seed?:number }} o
 */
export function addTraffic(ctx, o = {}) {
    const r = rng(o.seed || 11), cars = [], posed = []; // posed: every car as it stands, for car-slope-check.cjs
    // Bucharest scenes: the city's own fleet mix / colours (Dacia & co.), whatever city the game drove last
    const buc = ctx.data.city === 'bucharest', vo = buc ? { city: 'bucharest' } : {};
    const kindOf = (k) => k || (buc ? pickFleetKind('bucharest', r) : r.pick(KINDS));
    const colOf = (c, k) => c || (buc ? fleetColor(k, 'bucharest', r) : r.pick(CAR_COLORS));
    if (o.merge && o.parked?.length) { // static parked cars merged into 2 draw calls (bodies + parts)
        const bodies = new GeoBatch(), parts = []; let partsMat = null;
        for (const p of o.parked) {
            const k = kindOf(p.kind), v = makeVehicle(k, colOf(p.color, k), vo), y = standOn(ctx.ground, v, p.x, p.z, p.yaw).y;
            v.updateMatrixWorld(true); posed.push({ kind: 'parked', matrix: v.matrixWorld.clone(), ...v.userData.wheelPts, clear: CLEAR });
            const [body, pt] = v.children;
            if (body?.geometry) bodies.add(body.geometry, 'carpaint', body.matrixWorld, body.material.color, { roughness: 0.32, metalness: 0.3 });
            if (pt?.geometry) { parts.push(pt.geometry.clone().applyMatrix4(pt.matrixWorld)); partsMat = pt.material; }
            const L = v.userData.length || 4.5, W = v.userData.width || 1.8;
            ctx.box(p.x, p.z, W / 2, L / 2, p.yaw, { prop: true, h: 1.5, y });
        }
        ctx.add(bodies.build('parked-bodies'));
        if (parts.length) { const g = mergeAll(parts); const m = new THREE.Mesh(g, partsMat); m.name = 'parked-parts'; m.castShadow = true; m.userData.shared = false; ctx.add(m); for (const q of parts) q.dispose(); }
    }
    for (const p of o.merge ? [] : o.parked || []) {
        const k = kindOf(p.kind), v = makeVehicle(k, colOf(p.color, k), vo);
        const y = standOn(ctx.ground, v, p.x, p.z, p.yaw).y; ctx.add(v); posed.push({ kind: 'parked', object: v, ...v.userData.wheelPts, clear: CLEAR });
        const L = v.userData.length || 4.5, W = v.userData.width || 1.8;
        ctx.box(p.x, p.z, W / 2, L / 2, p.yaw, { prop: true, h: 1.5, y });
    }
    if (o.lanes && ctx.roads && !o.mappedLanes) ctx.roads.snapLanes(o.lanes);
    for (const lane of o.lanes || []) {
        const path = lanePath(lane.pts), { L } = path, n = lane.n ?? Math.max(1, Math.round(L / 60));
        if (!L) continue;
        for (const st of lane.stops || []) {
            st.s = laneDistance(lane.pts, st);
            if (st.cross) {
                st.toCrossing = laneDistance(lane.pts, st.cross) - st.s;
                if (path.loop && st.toCrossing < 0) st.toCrossing += L;
            }
        }
        for (let i = 0; i < n; i++) {
            const k = lane.kinds ? r.pick(lane.kinds) : kindOf(null), v = makeVehicle(k, colOf(null, k), { ...vo, instanced: true }); ctx.add(v);
            v.userData.wheelTravel = 0;
            cars.push({ v, lane, path, L, s: ((i / n) * L + r() * 10) % L, speed: 0, vmax: (lane.speed || 9) * (0.85 + r() * 0.3), len: v.userData.length || 4.5, wid: v.userData.width || 1.8, x: 0, z: 0, yaw: 0, pose: {} });
        }
    }
    ctx.extras.trafficLanes = o.lanes || [];
    ctx.extras.carPoses = () => [...posed, ...cars.map((c) => ({ kind: 'moving', object: c.v, ...c.v.userData.wheelPts, clear: CLEAR }))];
    if (!cars.length) return { cars };
    // note 29: spot traffic never overlaps — spawn spacing on every lane (and across lanes that share road space),
    // then per frame a car yields to any car in its path on another lane (merges, roundabouts, crossings)
    const place = (c) => {
        followLane(c);
        // Correct physical pose before floor probes/crowd placement and the
        // first render, rather than waiting for the first animation update.
        c.pose = {}; standOn(ctx.ground, c.v, c.x, c.z, c.yaw, c.pose);
        c.v.userData.noFloor = true;
    };
    const hits = (a, b) => { const dx = b.x - a.x, dz = b.z - a.z, fx = -Math.sin(a.yaw), fz = -Math.cos(a.yaw), along = dx * fx + dz * fz, lat = Math.abs(dx * fz - dz * fx); return Math.abs(along) < (a.len + b.len) / 2 + 1.5 && lat < (a.wid + b.wid) / 2 + 0.6; };
    for (let i = 0; i < cars.length; i++) { const c = cars[i]; place(c);
        for (let k = 0; k < 40 && cars.slice(0, i).some((d) => hits(c, d) || hits(d, c)); k++) { c.s = (c.s + c.len + 2) % c.L; place(c); }
        if (cars.slice(0, i).some((d) => hits(c, d) || hits(d, c))) { c.dead = true; c.v.visible = false; } }
    for (let i = cars.length - 1; i >= 0; i--) if (cars[i].dead) { ctx.scene.remove(cars[i].v); cars.splice(i, 1); }
    cars.forEach((c, i) => { c.id = i; });
    /** distance to a car on another lane that sits in c's path (ahead, within its width); mutual blocks: the higher id yields */
    const inPath = (c, d, look) => { const dx = d.x - c.x, dz = d.z - c.z, fx = -Math.sin(c.yaw), fz = -Math.cos(c.yaw), along = dx * fx + dz * fz, lat = Math.abs(dx * fz - dz * fx); return along > 0 && along < look && lat < (c.wid + d.wid) / 2 + 0.5 ? along - (c.len + d.len) / 2 : null; };
    ctx.onUpdate((dt, session, pl) => {
        for (const c of cars) {
            // gap to the car ahead on the same lane, and to the walker on the carriageway
            let gap = 1e9;
            for (const d of cars) if (d !== c && d.lane === c.lane) { let ds = d.s - c.s; if (ds < 0) ds += c.L; if (ds < gap) gap = ds - (d.len + c.len) / 2; }
            for (const d of cars) { if (d === c || d.lane === c.lane) continue; const g = inPath(c, d, 16 + c.speed * 1.5); if (g === null) continue; if (inPath(d, c, 16 + d.speed * 1.5) !== null && c.id < d.id) continue; gap = Math.min(gap, g); }
            if (pl) { const ax = pl.x - c.x, az = pl.z - c.z, along = ax * Math.sin(c.yaw + Math.PI) + az * Math.cos(c.yaw + Math.PI), lat = Math.abs(ax * Math.cos(c.yaw) - az * Math.sin(c.yaw)); if (along > 0 && along < 14 && lat < 1.8) gap = Math.min(gap, along - c.len / 2 - 1.5); }
            for (const st of c.lane.stops || []) { // a signal: stop with the nose on the line, unless it is too late to brake
                if (!st.closed(session)) { if (c.stopAt === st) c.stopAt = null; continue; }
                let ds = st.s - c.s - c.len / 2;
                // A queue can straddle the stop bar when the phase changes.
                // Hold the nose short of the pedestrian strip if there is
                // still braking room. Vehicles already crossing must clear it.
                if (st.cross) {
                    const past = ds < 0 ? -ds : c.path.loop ? c.L - ds : 0;
                    if (past > 1 && st.toCrossing - past >= 2.5 + c.speed * c.speed / 14) {
                        c.stopAt = st;
                        gap = 0;
                        continue;
                    }
                }
                if (ds < -1 && c.path.loop) ds += c.L;
                if (ds < -1 || ds > 70) continue;
                if (c.stopAt !== st && c.speed * c.speed / 14 > ds + 1.5) continue;
                c.stopAt = st; gap = Math.min(gap, ds + 3); }
            const want = gap < 3 ? 0 : Math.min(c.vmax, (gap - 3) * 0.9);
            c.speed += Math.max(-7 * dt, Math.min(2.5 * dt, want - c.speed));
            const advance = c.speed * dt;
            c.s += advance;
            if (c.s >= c.L) { c.s -= c.L; if (!c.path.loop) c.pose = {}; }
            followLane(c, advance);
            standOn(session.spot.ground, c.v, c.x, c.z, c.yaw, c.pose, dt); // leans with the street, eased over height-field steps
            // fade in/out at the lane ends (cars appear/disappear out of sight)
            c.v.visible = c.path.loop || (c.s > 2 && c.s < c.L - 2);
            c.v.userData.setLights?.(session.nightK > 0.3);
        }
    });
    ctx.extras.obstacles = () => cars.filter((c) => c.v.visible).map((c) => ({ x: c.x, z: c.z, fx: -Math.sin(c.yaw), fz: -Math.cos(c.yaw), length: c.len, width: c.wid, speed: c.speed }));
    return { cars };
}

/** concatenate geometries with identical attribute sets (indexed or not) */
function mergeAll(list) {
    const names = Object.keys(list[0].attributes), out = new THREE.BufferGeometry(), idx = []; let base = 0;
    const arrs = Object.fromEntries(names.map((n) => [n, []]));
    for (const g of list) {
        for (const n of names) { const a = g.attributes[n]; if (!a) continue; for (let i = 0; i < a.array.length; i++) arrs[n].push(a.array[i]); }
        const cnt = g.attributes.position.count;
        if (g.index) for (const i of g.index.array) idx.push(base + i); else for (let i = 0; i < cnt; i++) idx.push(base + i);
        base += cnt;
    }
    for (const n of names) out.setAttribute(n, new THREE.Float32BufferAttribute(arrs[n], list[0].attributes[n].itemSize));
    out.setIndex(base > 65535 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1));
    out.computeBoundingSphere();
    return out;
}
