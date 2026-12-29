// Pure layout pass shared by the page and the existing city-build workers.
// Keep the input order within each material. It determines room lighting seeds.
const RUN_TURN = Math.cos(15 * Math.PI / 180), Q = 50; // run break at a bend over 15° (a window never folds over a real facet); 2 cm keys

// Direction matters. Two neighbours may share a boundary, but their outward
// faces point in opposite directions. Avoid guessing on coincident outlines.
export const edgeKey = (x,z,u,v) => Math.round(x*100)+','+Math.round(z*100)+','+Math.round(u*100)+','+Math.round(v*100);

// Keep the same pitch in the mapped windows and physical balcony trim.
export function facadeStoreys(height, floor, mapped) {
    return Number.isInteger(mapped) && mapped > 0 && height/mapped >= 2.25 && height/mapped <= 5.8
        ? mapped : Math.max(1, Math.round(height/floor));
}

export function layoutCounts() {
    return { quads: 0, buildings: 0, runs: 0, plainFaces: 0, skipped: 0, storeysChanged: 0 };
}

export function layoutSharedWalls({ positions, uv, index, style }) {
    const stats = layoutCounts();
    const seeds = normalise({ array: positions, itemSize: 3, count: positions.length / 3 },
        { array: uv, itemSize: 2 }, [index], style, stats, null);
    return { uv, seeds, stats };
}

// Two signed 26-bit coordinates fit exactly in one number. Keep the
// original string keys outside that range, including projected world data.
const GRID_STRIDE = 2 ** 26;
function gridKey(x, z) {
    const a = Math.round(x * Q), b = Math.round(z * Q);
    return Math.abs(a) < GRID_STRIDE / 2 && Math.abs(b) < GRID_STRIDE / 2
        ? a * GRID_STRIDE + b : a + '|' + b;
}

export function normalise(posAttr, uvAttr, indexArrays, S, stats, levels) {
    const P = posAttr.array, U = uvAttr.array, n = posAttr.count, seed = new Float32Array(n * 2);
    if (posAttr.itemSize !== 3 || uvAttr.itemSize !== 2 || posAttr.isInterleavedBufferAttribute || uvAttr.isInterleavedBufferAttribute) return seed;
    const F4 = 4 * (S.floor || 3), bay = S.bay || 3;
    const x = (i) => P[i * 3], y = (i) => P[i * 3 + 1], z = (i) => P[i * 3 + 2], u = (i) => U[i * 2], v = (i) => U[i * 2 + 1];
    const near = (a, b, e = 2e-3) => Math.abs(a - b) <= e;
    const quads = [];
    let plain;
    for (const I of indexArrays) {
        for (let i = 0; i < I.length;) {
            let q = null, rect = false;
            if (i + 6 <= I.length) {
                let k = Infinity; for (let j = 0; j < 6; j++) k = Math.min(k, I[i + j]);
                let mask = 0, ok = true; for (let j = 0; j < 6; j++) { const d = I[i + j] - k; if (d > 3) { ok = false; break; } mask |= 1 << d; }
                if (ok && mask === 15 && k + 3 < n) {
                    const a = k, b = k + 1, c = k + 2, d = k + 3, L = Math.hypot(x(b) - x(a), z(b) - z(a)), h = y(d) - y(a), dv = v(d) - v(a);
                    rect = near(y(a), y(b)) && near(y(c), y(d)) && near(x(a), x(d)) && near(z(a), z(d)) && near(x(b), x(c)) && near(z(b), z(c)) && h > 0.01 && L > 0.01
                        && near(v(a), v(b), 1e-5) && near(v(c), v(d), 1e-5) && near(u(a), u(d), 1e-5) && near(u(b), u(c), 1e-5) && Math.abs(dv) > 1e-6;
                    // a wall quad mapped at the style's storey height (another mapping: left exactly as it is)
                    if (rect && Math.abs(h / dv / F4 - 1) < 0.02) q = { k, ax: x(a), az: z(a), bx: x(b), bz: z(b), y0: y(a), y1: y(d), base: y(a) - v(a) * (h / dv), L, e: null };
                }
            }
            if (q) { quads.push(q); i += 6; }
            else if (rect) { stats.skipped++; i += 6; }
            else {
                if (i + 3 <= I.length) {
                    plain ||= new Uint8Array(n);
                    for (let j = 0; j < 3; j++) plain[I[i + j]] = 1;
                }
                i += 3;
            }
        }
    }
    // Wall mapping takes precedence at vertices shared with a gable.
    if (plain) for (const q of quads) for (let j = 0; j < 4; j++) plain[q.k + j] = 0;
    // ---- buildings: quads with one base and one eaves line, connected through their corners (union–find)
    const parent = new Uint32Array(quads.length);
    const find = (i) => { while (parent[i] !== i) i = parent[i] = parent[parent[i]]; return i; };
    const corners = new Map();
    const join = (corner, key, i) => {
        const j = corner.get(key);
        if (j === undefined) corner.set(key, i);
        else { const a = find(i), b = find(j); if (a !== b) parent[a] = b; }
    };
    // Base and eaves both: two touching buildings on one datum keep their own storeys.
    for (let i = 0; i < quads.length; i++) {
        parent[i] = i;
        const q = quads[i], heights = gridKey(q.base, q.y1);
        let corner = corners.get(heights);
        if (!corner) corners.set(heights, corner = new Map());
        join(corner, gridKey(q.ax, q.az), i);
        join(corner, gridKey(q.bx, q.bz), i);
    }
    // Keep first-seen order for lighting seeds, even when a later wall
    // connects two groups that were separate when first encountered.
    const clusters = [], byRoot = new Array(quads.length);
    for (let i = 0; i < quads.length; i++) {
        const r = find(i);
        if (!byRoot[r]) clusters.push(byRoot[r] = []);
        byRoot[r].push(quads[i]);
    }
    let runId = 0;
    for (const qs of clusters) {
        stats.buildings++;
        // whole storeys: the top storey ends at the eaves
        const base = qs[0].base; let top = -Infinity, cx = 0, cz = 0; for (const q of qs) { top = Math.max(top, q.y1); cx += q.ax; cz += q.az; }
        const H = top - base, st = F4 / 4;
        let ns = Math.max(1, Math.round(H / st));
        // Count a separate shop only if its indexed edge actually meets
        // this upper wall. Do not borrow levels for a clipped partial band.
        if (levels?.size) {
            const full = qs.some(q => q.y0 < base-.01);
            let n, shop = false;
            for (const q of qs) {
                const rec = levels.get(edgeKey(q.ax,q.az,q.bx,q.bz));
                if (rec === undefined) continue;
                if (!rec || (n && rec.count !== n)) { n = 0; break; }
                n = rec.count;
                if (near(rec.shopTop,base) && near(q.y0,base)) shop = true;
            }
            const count = full !== shop ? facadeStoreys(H,st,n-Number(shop)) : ns;
            if (count !== ns) {
                ns = count;
                stats.levelCorrections = (stats.levelCorrections || 0) + 1;
            }
        }
        const F4n = H > 0.5 ? 4 * H / ns : F4;
        if (Math.abs(F4n - F4) > 1e-3) stats.storeysChanged++;
        const bSeed = Math.floor(Math.abs(cx / qs.length * 0.731 + cz / qs.length * 1.379 + base * 3.17) % 911) + 1; // whole numbers (see the shader)
        // façade edges: collinear, touching bands of one footprint edge
        const edges = [];
        for (const q of qs) {
            const L = q.L, dx = (q.bx - q.ax) / L, dz = (q.bz - q.az) / L;
            let e;
            for (const f of edges) {
                if (f.dx * dx + f.dz * dz > 0.9995 && Math.abs((q.ax - f.ox) * f.dz - (q.az - f.oz) * f.dx) < 0.03) { e = f; break; }
            }
            const pa = e ? (q.ax - e.ox) * e.dx + (q.az - e.oz) * e.dz : 0, pb = pa + L;
            if (e && (pa > e.s1 + 0.03 || pb < e.s0 - 0.03)) e = null;
            if (!e) { e = { ox: q.ax, oz: q.az, dx, dz, s0: 0, s1: L, prev: null, next: null, sameStart: null, run: null, off: 0 }; edges.push(e); }
            else { e.s0 = Math.min(e.s0, pa); e.s1 = Math.max(e.s1, pb); }
            q.e = e;
        }
        // chains of edges (end of one = start of the next), split into runs at corners
        const starts = new Map();
        // Link shared start points in source order so equal turns keep the first match.
        for (let i = edges.length - 1; i >= 0; i--) {
            const e = edges[i], key = gridKey(e.ox + e.dx * e.s0, e.oz + e.dz * e.s0);
            e.sameStart = starts.get(key);
            starts.set(key, e);
        }
        for (const e of edges) {
            const key = gridKey(e.ox + e.dx * e.s1, e.oz + e.dz * e.s1);
            let best = -2;
            for (let f = starts.get(key); f; f = f.sameStart) {
                const d = f.dx * e.dx + f.dz * e.dz;
                if (f !== e && d > best) { best = d; e.next = f; }
            }
            if (e.next && !e.next.prev) e.next.prev = e;
        }
        const runs = [];
        const walk = (e0) => {
            let run = null, prev = null;
            for (let e = e0; e && !e.run; prev = e, e = e.next) {
                if (!run || !prev || prev.dx * e.dx + prev.dz * e.dz < RUN_TURN) { run = { L: 0, id: ++runId }; runs.push(run); }
                e.run = run; e.off = run.L; run.L += e.s1 - e.s0;
            }
        };
        for (const e of edges) if (!e.prev) walk(e);
        for (const e of edges) if (!e.run) { // closed rings: start the walk after a corner when there is one
            let s = e;
            for (let f = e, i = 0; f && i < edges.length; f = f.next, i++) {
                const p = f.prev;
                if (p && p.dx * f.dx + p.dz * f.dz < RUN_TURN && !f.run) { s = f; break; }
                if (f.next === e) break;
            }
            walk(s);
        }
        for (const r of runs) r.k = Math.max(1, Math.round(r.L / bay)) / Math.max(r.L, 1e-3) / 4; // tile units per metre
        stats.runs += runs.length;
        for (const q of qs) {
            const e = q.e, r = e.run, pa = (q.ax - e.ox) * e.dx + (q.az - e.oz) * e.dz, pb = (q.bx - e.ox) * e.dx + (q.bz - e.oz) * e.dz;
            const ua = (e.off + pa - e.s0) * r.k, ub = (e.off + pb - e.s0) * r.k, va = (q.y0 - base) / F4n, vb = (q.y1 - base) / F4n;
            const k = q.k; U[k * 2] = ua; U[k * 2 + 1] = va; U[k * 2 + 2] = ub; U[k * 2 + 3] = va; U[k * 2 + 4] = ub; U[k * 2 + 5] = vb; U[k * 2 + 6] = ua; U[k * 2 + 7] = vb;
            for (let j = 0; j < 4; j++) { seed[(k + j) * 2] = bSeed; seed[(k + j) * 2 + 1] = (r.id % 997) + 1; }
        }
        stats.quads += qs.length;
    }
    // gables and other roof walls: plain wall left of a window, in the second storey row of the tile
    const [pu, pv] = plainUV(S);
    if (plain) for (let i = 0; i < n; i++) if (plain[i]) { U[i * 2] = pu; U[i * 2 + 1] = pv; stats.plainFaces++; }
    return seed;
}

/** a plain-wall point of the style's tile: left of the first window, in the second storey row */
export function plainUV(S) { const w = S.win || [0.2, 0.2, 0.8, 0.8]; return [w[0] * 0.5 / 4, 1.5 / 4]; }
