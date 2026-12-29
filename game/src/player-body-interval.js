import * as THREE from '../vendor/three.module.min.js';

const BLOCK = 16; // triangles per rejection box
const caches = new WeakMap();
const local = new THREE.Matrix4(), vertex = new THREE.Vector3();
const missing = () => ({ known: false, reason: 'missing-native-cockpit-rig' });
const unsupported = () => ({ known: false, reason: 'unsupported-or-empty-native-cockpit-body' });

function bounds() {
    return { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity, z0: Infinity, z1: -Infinity };
}
function expand(b, x, y, z) {
    b.x0 = Math.min(b.x0, x); b.x1 = Math.max(b.x1, x);
    b.y0 = Math.min(b.y0, y); b.y1 = Math.max(b.y1, y);
    b.z0 = Math.min(b.z0, z); b.z1 = Math.max(b.z1, z);
}
function sameMatrix(a, b) {
    for (let i = 0; i < 16; i++) if (a[i] !== b[i]) return false;
    return true;
}
function version(a) { return a?.isInterleavedBufferAttribute ? a.data.version : a?.version; }

// Preserve the two transforms (mesh to physical rig, then rig to world). Bake
// each indexed vertex once per mesh pose. A turning wheel only rebuilds its
// own sorted sequence, while all stationary parts keep their existing data.
function bakePart(position, index, matrix, old) {
    const pv = version(position), iv = version(index);
    const same = old && old.position === position && old.index === index && old.pv === pv && old.iv === iv
        && old.pc === position.count && old.ic === index?.count;
    if (same && sameMatrix(old.local, matrix.elements)) return old;
    const count = index ? index.count : position.count;
    const end = count - count % 3;
    let source = same && old.source;
    if (!source) {
        source = new Uint32Array(end);
        for (let i = 0; i < end; i++) source[i] = 3 * (index ? index.getX(i) : i);
    }
    const xyz = new Float64Array(position.count * 3);
    for (let i = 0; i < position.count; i++) vertex.fromBufferAttribute(position, i).applyMatrix4(matrix).toArray(xyz, i * 3);
    const heights = new Float64Array(end / 3), order = new Uint32Array(end / 3);
    for (let t = 0; t < order.length; t++) {
        const i = 3*t, a = xyz[source[i]+1], b = xyz[source[i+1]+1], c = xyz[source[i+2]+1];
        heights[t] = Math.max(a,b,c) - Math.min(a,b,c);
        order[t] = t;
    }
    order.sort((a,b) => heights[b] - heights[a]);
    const offsets = new Uint32Array(end), spans = new Float64Array(end / 3);
    for (let t = 0; t < order.length; t++) {
        const i = 3*t, j = 3*order[t];
        offsets[i] = source[j]; offsets[i+1] = source[j+1]; offsets[i+2] = source[j+2];
        spans[t] = heights[order[t]];
    }
    const blocks = [], box = bounds();
    for (let start = 0; start < end; start += 3 * BLOCK) {
        const b = bounds();
        const stop = Math.min(end, start + 3 * BLOCK);
        for (let i = start; i < stop; i++) {
            const j = offsets[i];
            expand(b, xyz[j], xyz[j + 1], xyz[j + 2]);
        }
        expand(box, b.x0, b.y0, b.z0); expand(box, b.x1, b.y1, b.z1);
        blocks.push(b);
    }
    return { position, index, pv, iv, pc: position.count, ic: index?.count, local: matrix.elements.slice(), xyz, offsets, blocks, box, source, spans };
}

// The affine coordinate extrema occur at opposite corners. Keep the same
// evaluation order as a transformed vertex, with no clearance tolerance.
function low(b, m, k) {
    return m[k] * (m[k] < 0 ? b.x1 : b.x0) + m[k+4] * (m[k+4] < 0 ? b.y1 : b.y0)
        + m[k+8] * (m[k+8] < 0 ? b.z1 : b.z0) + m[k+12];
}
function high(b, m, k) {
    return m[k] * (m[k] < 0 ? b.x0 : b.x1) + m[k+4] * (m[k+4] < 0 ? b.y0 : b.y1)
        + m[k+8] * (m[k+8] < 0 ? b.z0 : b.z1) + m[k+12];
}
function irrelevant(b, m, q) {
    return (low(b,m,1) >= q.min && high(b,m,1) <= q.max)
        || high(b,m,0) < q.x0 || low(b,m,0) > q.x1 || high(b,m,2) < q.z0 || low(b,m,2) > q.z1;
}

function clipEdge(a, b, q, axis, other, limit, lo, hi) {
    const d = b[axis] - a[axis];
    if (!d) return;
    const t = (limit - a[axis]) / d;
    if (t < 0 || t > 1) return;
    const v = a[other] + (b[other] - a[other]) * t;
    if (v < lo || v > hi) return;
    const y = a[1] + (b[1] - a[1]) * t;
    q.min = Math.min(q.min, y); q.max = Math.max(q.max, y);
}

// The square contains the native collision disc. The intersection polygon's
// vertices are emitted vertices, edge crossings and enclosed square corners.
function clipTriangle(P, q) {
    const { x0, x1, z0, z1 } = q, a = P[0], b = P[1], c = P[2];
    if (Math.max(a[0],b[0],c[0]) < x0 || Math.min(a[0],b[0],c[0]) > x1 ||
        Math.max(a[2],b[2],c[2]) < z0 || Math.min(a[2],b[2],c[2]) > z1) return;
    for (let i = 0; i < 3; i++) {
        const p = P[i], next = P[(i+1)%3];
        if (p[0] >= x0 && p[0] <= x1 && p[2] >= z0 && p[2] <= z1) {
            q.min = Math.min(q.min,p[1]); q.max = Math.max(q.max,p[1]);
        }
        clipEdge(p, next, q, 0, 2, x0, z0, z1);
        clipEdge(p, next, q, 0, 2, x1, z0, z1);
        clipEdge(p, next, q, 2, 0, z0, x0, x1);
        clipEdge(p, next, q, 2, 0, z1, x0, x1);
    }
    const den = (b[2]-c[2])*(a[0]-c[0])+(c[0]-b[0])*(a[2]-c[2]);
    if (!den) return;
    for (let i = 0; i < 4; i++) {
        const px = i & 2 ? x1 : x0, pz = i & 1 ? z1 : z0;
        const u = ((b[2]-c[2])*(px-c[0])+(c[0]-b[0])*(pz-c[2]))/den;
        const v = ((c[2]-a[2])*(px-c[0])+(a[0]-c[0])*(pz-c[2]))/den;
        if (u >= 0 && v >= 0 && u + v <= 1) {
            const y = u*a[1]+v*b[1]+(1-u-v)*c[1];
            q.min = Math.min(q.min,y); q.max = Math.max(q.max,y);
        }
    }
}

// Merge by descending rig-space height span, preserving traversal order for
// ties. Clipping coplanar faces in another order can move a witnessed extremum
// by one ULP. Consume a run until another mesh has priority, skipping whole
// boxes only when they cannot change either witnessed extremum.
function sampleAll(parts, m, q, P, cursors) {
    for (let k = 0; k < parts.length; k++) cursors[k] = irrelevant(parts[k].box,m,q) ? parts[k].spans.length : 0;
    for (;;) {
        let next = -1, second = -1, first = -1, includeEqual = false;
        for (let k = 0; k < parts.length; k++) {
            const t = cursors[k], spans = parts[k].spans;
            if (t >= spans.length) continue;
            const h = spans[t];
            // If the runner-up comes later in traversal, this mesh wins equal spans.
            if (h > first) { second = first; first = h; next = k; includeEqual = false; }
            else if (h > second) { second = h; includeEqual = true; }
        }
        if (next === -1) return;
        const { xyz, offsets, blocks, spans, box } = parts[next];
        let t = cursors[next];
        if (irrelevant(box,m,q)) { cursors[next] = spans.length; continue; }
        do {
            if (t % BLOCK === 0 && irrelevant(blocks[t / BLOCK], m, q)) {
                t = Math.min(t + BLOCK, spans.length);
                continue;
            }
            const i = 3*t++;
            for (let j = 0; j < 3; j++) {
                const offset = offsets[i+j];
                P[j][1] = m[1]*xyz[offset]+m[5]*xyz[offset+1]+m[9]*xyz[offset+2]+m[13];
            }
            if (Math.min(P[0][1],P[1][1],P[2][1]) >= q.min && Math.max(P[0][1],P[1][1],P[2][1]) <= q.max) continue;
            for (let j = 0; j < 3; j++) {
                const offset = offsets[i+j];
                P[j][0] = m[0]*xyz[offset]+m[4]*xyz[offset+1]+m[8]*xyz[offset+2]+m[12];
                P[j][2] = m[2]*xyz[offset]+m[6]*xyz[offset+1]+m[10]*xyz[offset+2]+m[14];
            }
            clipTriangle(P, q);
        } while (t < spans.length && (spans[t] > second || (includeEqual && spans[t] === second)));
        cursors[next] = t;
    }
}

function sampler(parts, m) {
    // Normally eight distinct probes, each shared by multiple deck colliders.
    const cursors = new Uint32Array(parts.length), queries = [], P = [[0,0,0], [0,0,0], [0,0,0]];
    return (x, z, radius) => {
        for (let i = queries.length - 1; i >= 0; i--) {
            const q = queries[i];
            if (q.x === x && q.z === z && q.radius === radius) return q.value;
        }
        const q = { x, z, radius, x0:x-radius, x1:x+radius, z0:z-radius, z1:z+radius, min:Infinity, max:-Infinity };
        sampleAll(parts, m, q, P, cursors);
        q.value = Number.isFinite(q.min) && Number.isFinite(q.max)
            ? { known:true, min:q.min, max:q.max, basis:'Actual emitted cockpit triangles under physical rig; probe-square superset of native disc' }
            : { known:false, reason:'no-emitted-body-over-probe' };
        queries.push(q);
        return q.value;
    };
}

export function playerBodySampler(player) {
    const root = player.rig, body = player.cockpit;
    if (!root || !body || !Number.isFinite(player.y)) return missing;
    const cache = caches.get(player) || { meshes:new WeakMap() };
    const parts = [];
    let invalid = false;
    body.traverse(o => {
        if (!o.isMesh) return;
        const p = o.geometry?.attributes?.position, index = o.geometry?.index;
        if (o.isSkinnedMesh || o.morphTargetInfluences?.some(v => v !== 0) || !p || p.itemSize !== 3 || p.normalized) {
            invalid = true;
            return;
        }
        local.identity();
        for (let n = o; n && n !== root; n = n.parent) { n.updateMatrix(); local.premultiply(n.matrix); }
        const part = bakePart(p, index, local, cache.meshes.get(o));
        cache.meshes.set(o, part);
        if (part.offsets.length) parts.push(part);
    });
    if (invalid || !parts.length) return unsupported;
    const rotation = new THREE.Quaternion().setFromEuler(new THREE.Euler(player.pitch ?? root.rotation.x, player.heading, root.rotation.z, 'YXZ'));
    const m = new THREE.Matrix4().compose(new THREE.Vector3(player.x,player.y,player.z), rotation, root.scale).elements;
    const sameParts = cache.parts?.length === parts.length && parts.every((p,i) => p === cache.parts[i]);
    if (sameParts && sameMatrix(cache.matrix, m)) return cache.sampler;
    cache.parts = parts;
    cache.matrix = m;
    cache.sampler = sampler(parts, m);
    caches.set(player, cache);
    return cache.sampler;
}
