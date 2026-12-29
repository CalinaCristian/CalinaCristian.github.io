// The skin of the player's hand (first-person-hands.js): ONE closed, smooth surface for the palm, the four fingers, the
// thumb and the wrist, with the bones it follows. The surface is the zero level of a blend of rounded cones (the
// metacarpals, the heel and edge of the palm, the ball of the thumb, three phalanges per finger), meshed once at load
// on a 3 mm grid (surface nets: one vertex per crossed cell, shared by its neighbours, so the normals are smooth across
// knuckles and the webs between the fingers). Every vertex carries up to four bone weights, a skin tone (lighter
// palm, darker creases and webs, redder knuckles, pale nails) and its rest normal. Right hand; the left is the mirror.
//
// Hand space (m): x across the palm (thumb side −x), y out of the back of the hand, z toward the wrist. The palm's
// skin is y ≈ 0, the knuckle joints lie on z ≈ 0, the fingers run toward −z, the wrist crease is at z = WRIST_Z.
// No THREE here: plain arrays, so the template can be built and tested under Node.

export const WRIST_Z = 0.096;                   // the wrist crease
export const SKIN_END = 0.168;                  // the skin ends here, inside the sleeve
/** fingers index → little: knuckle joint (x, z), phalanx lengths, radii at knuckle / middle joint / end joint / tip, the
 *  angle the finger lies at in the rest (spread) hand and the one it has in a closed hand (rad about y, + = little side) */
export const FINGERS = [
    { x: -0.0295, z: 0.003, len: [0.042, 0.025, 0.0215], r: [0.0099, 0.0092, 0.0085, 0.0076], open: -0.25, shut: 0.035 },
    { x: -0.0100, z: 0.000, len: [0.046, 0.029, 0.0225], r: [0.0101, 0.0094, 0.0087, 0.0078], open: -0.075, shut: 0.0 },
    { x: 0.0090, z: 0.004, len: [0.042, 0.027, 0.0215], r: [0.0096, 0.0089, 0.0082, 0.0073], open: 0.10, shut: -0.03 },
    { x: 0.0262, z: 0.013, len: [0.034, 0.020, 0.0195], r: [0.0086, 0.0080, 0.0073, 0.0065], open: 0.30, shut: -0.07 },
];
export const FINGER_Y = 0.0093, FINGER_FLAT = 0.9; // the fingers' centre line above the palm skin; thickness / width
/** thumb: the joint at the base of the palm's thumb side, the bones' rest directions and lengths, radii base → tip */
export const THUMB = { at: [-0.023, 0.0105, 0.08], dir: [[-0.62, -0.12, -0.74], [-0.56, -0.04, -0.82], [-0.56, -0.04, -0.82]], len: [0.044, 0.032, 0.027], r: [0.0148, 0.0118, 0.0102, 0.0088] };
for (const d of THUMB.dir) { const l = Math.hypot(d[0], d[1], d[2]); d[0] /= l; d[1] /= l; d[2] /= l; }
export const BONES = 17;                        // 0 palm, 1 + 3·finger + phalanx, 13 … 15 thumb (metacarpal, two phalanges), 16 forearm
export const TONE = { skin: [0.765, 0.553, 0.408], palm: [0.80, 0.585, 0.455], crease: [0.56, 0.36, 0.26], knuckle: [0.74, 0.47, 0.36], nail: [0.86, 0.69, 0.62] };

const CELL = 0.0032;
const gauss = (v, s) => Math.exp(-(v / s) * (v / s));
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
/** distance to a rounded cone a (radius ra) → b (radius rb), optionally squeezed about a by (sx, sy) */
function cone(px, py, pz, c) {
    px = c.ax + (px - c.ax) / c.sx; py = c.ay + (py - c.ay) / c.sy;
    const bx = c.bx - c.ax, by = c.by - c.ay, bz = c.bz - c.az, l2 = bx * bx + by * by + bz * bz, rr = c.ra - c.rb, a2 = l2 - rr * rr, il2 = 1 / l2;
    const qx = px - c.ax, qy = py - c.ay, qz = pz - c.az, y = qx * bx + qy * by + qz * bz, z = y - l2;
    const ex = qx * l2 - bx * y, ey = qy * l2 - by * y, ez = qz * l2 - bz * y, x2 = ex * ex + ey * ey + ez * ez, y2 = y * y * l2, z2 = z * z * l2, k = Math.sign(rr) * rr * rr * x2;
    let d;
    if (Math.sign(z) * a2 * z2 > k) d = Math.sqrt(x2 + z2) * il2 - c.rb;
    else if (Math.sign(y) * a2 * y2 < k) d = Math.sqrt(x2 + y2) * il2 - c.ra;
    else d = (Math.sqrt(x2 * a2 * il2) + y * rr) * il2 - c.ra;
    return d * Math.min(c.sx, c.sy, 1);
}
const C = (a, ra, b, rb, sx = 1, sy = 1) => ({ ax: a[0], ay: a[1], az: a[2], ra, bx: b[0], by: b[1], bz: b[2], rb, sx, sy });

/** the rest skeleton: joints of every finger and of the thumb, and the cones of each part */
function restShape() {
    const fingers = FINGERS.map((f) => {
        const d = [Math.sin(f.open), 0, -Math.cos(f.open)], j = [[f.x, FINGER_Y, f.z]];
        for (let k = 0; k < 3; k++) j.push([j[k][0] + d[0] * f.len[k], FINGER_Y, j[k][2] + d[2] * f.len[k]]);
        return { dir: d, joints: j, cones: [0, 1, 2].map((k) => C(j[k], f.r[k], j[k + 1], f.r[k + 1], 1, FINGER_FLAT)) };
    });
    const tj = [THUMB.at.slice()];
    for (let k = 0; k < 3; k++) tj.push([0, 1, 2].map((i) => tj[k][i] + THUMB.dir[k][i] * THUMB.len[k]));
    const thumb = { joints: tj, cones: [0, 1, 2].map((k) => C(tj[k], THUMB.r[k], tj[k + 1], THUMB.r[k + 1])) };
    // palm: a metacarpal to every knuckle, the two edges, the heel; then the wrist (wider than it is thick)
    const palm = [];
    FINGERS.forEach((f, i) => palm.push(C([-0.018 + i * 0.012, 0.0132, 0.084], 0.0132, [f.x, f.r[0] + 0.0016, f.z + 0.002], f.r[0] + 0.0016)));
    palm.push(C([-0.021, 0.0125, 0.08], 0.0125, [-0.0365, 0.0105, 0.014], 0.0102));
    palm.push(C([0.021, 0.0128, 0.082], 0.0128, [0.032, 0.0105, 0.027], 0.0105));
    palm.push(C([0.0, 0.012, 0.07], 0.012, [0.0, 0.0125, 0.03], 0.0118, 1.6, 1));
    FINGERS.forEach((f, i) => palm.push(C([f.x, 0.0165, f.z + 0.004], 0.0088, [f.x, 0.0168, f.z + 0.0005], 0.0088))); // the knuckles' heads
    const wrist = C([0, 0.0165, 0.088], 0.0178, [0, 0.0175, SKIN_END + 0.02], 0.0185, 1.5, 1);
    return { fingers, thumb, palm, wrist };
}

/** the hand's surface, bones and tones → { pos, nor, idx, bone (4 per vertex), weight (4 per vertex), col, joints } */
export function buildHandSkin() {
    const S = restShape();
    const dFinger = (i, x, y, z) => { const c = S.fingers[i].cones; return Math.min(cone(x, y, z, c[0]), cone(x, y, z, c[1]), cone(x, y, z, c[2])); };
    const dThumb = (x, y, z) => { const c = S.thumb.cones; return Math.min(cone(x, y, z, c[0]), cone(x, y, z, c[1]), cone(x, y, z, c[2])); };
    const dPalm = (x, y, z) => { let d = cone(x, y, z, S.palm[0]); for (let i = 1; i < S.palm.length; i++) d = smin(d, cone(x, y, z, S.palm[i]), i > 6 ? 0.006 : 0.011); return smin(d, cone(x, y, z, S.wrist), 0.014); };
    const field = (x, y, z) => {
        let d = smin(dPalm(x, y, z), dThumb(x, y, z), 0.011);
        for (let i = 0; i < 4; i++) d = smin(d, dFinger(i, x, y, z), 0.0045);
        return d;
    };
    // ---- the grid
    const x0 = -0.105, y0 = -0.03, z0 = -0.115, nx = Math.ceil(0.16 / CELL) + 1, ny = Math.ceil(0.075 / CELL) + 1, nz = Math.ceil((SKIN_END - z0) / CELL) + 1;
    const F = new Float32Array(nx * ny * nz), at = (i, j, k) => i + nx * (j + ny * k);
    for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) F[at(i, j, k)] = field(x0 + i * CELL, y0 + j * CELL, z0 + k * CELL);
    // ---- surface nets: a vertex in every cell the surface crosses
    const cellV = new Int32Array(nx * ny * nz).fill(-1), pos = [];
    const EDGES = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
        let sx = 0, sy = 0, sz = 0, n = 0;
        for (const [a, b] of EDGES) {
            const ai = i + (a & 1), aj = j + ((a >> 1) & 1), ak = k + (a >> 2), bi = i + (b & 1), bj = j + ((b >> 1) & 1), bk = k + (b >> 2);
            const fa = F[at(ai, aj, ak)], fb = F[at(bi, bj, bk)];
            if ((fa < 0) === (fb < 0)) continue;
            const t = fa / (fa - fb); sx += ai + (bi - ai) * t; sy += aj + (bj - aj) * t; sz += ak + (bk - ak) * t; n++;
        }
        if (!n) continue;
        cellV[at(i, j, k)] = pos.length / 3; pos.push(x0 + sx / n * CELL, y0 + sy / n * CELL, z0 + sz / n * CELL);
    }
    const grad = (x, y, z, out) => { const e = 0.0006; out[0] = field(x + e, y, z) - field(x - e, y, z); out[1] = field(x, y + e, z) - field(x, y - e, z); out[2] = field(x, y, z + e) - field(x, y, z - e);
        const l = Math.hypot(out[0], out[1], out[2]) || 1; out[0] /= l; out[1] /= l; out[2] /= l; return out; };
    const nv = pos.length / 3, nor = new Float32Array(nv * 3), g = [0, 0, 0];
    for (let v = 0; v < nv; v++) { // onto the surface itself (half a step: the net's own smoothing stays), then the normal
        const o = v * 3; grad(pos[o], pos[o + 1], pos[o + 2], g); const d = field(pos[o], pos[o + 1], pos[o + 2]) * 0.6;
        pos[o] -= g[0] * d; pos[o + 1] -= g[1] * d; pos[o + 2] -= g[2] * d;
        grad(pos[o], pos[o + 1], pos[o + 2], g); nor[o] = g[0]; nor[o + 1] = g[1]; nor[o + 2] = g[2];
    }
    // ---- a quad round every crossed grid edge
    const idx = [];
    const quad = (a, b, c, d, flip) => {
        if (a < 0 || b < 0 || c < 0 || d < 0) return;
        const dd = (p, q) => Math.hypot(pos[p * 3] - pos[q * 3], pos[p * 3 + 1] - pos[q * 3 + 1], pos[p * 3 + 2] - pos[q * 3 + 2]);
        const t = dd(a, c) <= dd(b, d) ? [a, b, c, a, c, d] : [a, b, d, b, c, d];
        if (flip) idx.push(t[0], t[2], t[1], t[3], t[5], t[4]); else idx.push(...t);
    };
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
        const f = F[at(i, j, k)] < 0;
        if (f !== (F[at(i + 1, j, k)] < 0)) quad(cellV[at(i, j - 1, k - 1)], cellV[at(i, j, k - 1)], cellV[at(i, j, k)], cellV[at(i, j - 1, k)], !f);
        if (f !== (F[at(i, j + 1, k)] < 0)) quad(cellV[at(i - 1, j, k - 1)], cellV[at(i, j, k - 1)], cellV[at(i, j, k)], cellV[at(i - 1, j, k)], f);
        if (f !== (F[at(i, j, k + 1)] < 0)) quad(cellV[at(i - 1, j - 1, k)], cellV[at(i, j - 1, k)], cellV[at(i, j, k)], cellV[at(i - 1, j, k)], !f);
    }
    // ---- bones: which part a vertex belongs to (by the parts' own surfaces), then where along its finger
    const bone = new Uint8Array(nv * 4), weight = new Float32Array(nv * 4), col = new Float32Array(nv * 3), w = new Float32Array(BONES);
    const ss = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
    const mix = (a, b, t, o, out) => { out[o] = a[0] + (b[0] - a[0]) * t; out[o + 1] = a[1] + (b[1] - a[1]) * t; out[o + 2] = a[2] + (b[2] - a[2]) * t; };
    const part = new Float32Array(6), TAU = 0.0032;
    for (let v = 0; v < nv; v++) {
        const o = v * 3, x = pos[o], y = pos[o + 1], z = pos[o + 2];
        part[0] = dPalm(x, y, z); for (let i = 0; i < 4; i++) part[1 + i] = dFinger(i, x, y, z); part[5] = dThumb(x, y, z);
        let lo = Infinity; for (let i = 0; i < 6; i++) lo = Math.min(lo, part[i]);
        let sum = 0; for (let i = 0; i < 6; i++) { const t = Math.max(0, 1 - (part[i] - lo) / TAU); part[i] = t * t; sum += part[i]; }
        w.fill(0);
        let tone = TONE.skin, nail = 0, crease = 0, red = 0;
        for (let i = 0; i < 4; i++) {
            const f = S.fingers[i], F0 = FINGERS[i], J = f.joints[0], s = (x - J[0]) * f.dir[0] + (z - J[2]) * f.dir[2];
            let p = part[1 + i] / sum * ss(-0.006, 0.004, s); if (p <= 0) continue;
            const t1 = ss(F0.len[0] - 0.007, F0.len[0] + 0.007, s), t2 = ss(F0.len[0] + F0.len[1] - 0.006, F0.len[0] + F0.len[1] + 0.006, s);
            w[1 + i * 3] += p * (1 - t1); w[2 + i * 3] += p * t1 * (1 - t2); w[3 + i * 3] += p * t1 * t2;
            part[0] += (part[1 + i] / sum - p) * sum; // (what the finger does not take stays with the palm)
            // tones: the nail on the back of the last phalanx, the knuckles' red, the creases under the joints
            const lat = (x - J[0]) * f.dir[2] - (z - J[2]) * f.dir[0], L = F0.len[0] + F0.len[1], u = (s - L) / F0.len[2];
            if (y > FINGER_Y + 0.004 && u > 0.36 && u < 1.12 && Math.abs(lat) < F0.r[3] * 0.72) nail = Math.max(nail, p * ss(0.36, 0.46, u) * ss(0.78, 0.6, Math.abs(lat) / F0.r[3]));
            const back = y > FINGER_Y ? 1 : 0, j1 = gauss(s - F0.len[0], 0.0045), j2 = gauss(s - L, 0.004), j0 = gauss(s - 0.002, 0.007);
            red = Math.max(red, p * back * Math.max(j1, j2 * 0.7)); if (back) red = Math.max(red, j0 * 0.8 * (part[1 + i] / sum));
            if (!back) crease = Math.max(crease, p * Math.max(j1, j2) * 0.5);
            const sideways = Math.abs(nor[o] * f.dir[2] - nor[o + 2] * f.dir[0]); crease = Math.max(crease, p * ss(0.55, 0.95, sideways) * ss(0.012, 0.022, s) * 0.55); // the fingers' facing sides: a line between closed fingers
        }
        { // thumb
            const T = S.thumb.joints, D = THUMB.dir, sm = (x - T[0][0]) * D[0][0] + (y - T[0][1]) * D[0][1] + (z - T[0][2]) * D[0][2];
            const sp = (x - T[1][0]) * D[1][0] + (y - T[1][1]) * D[1][1] + (z - T[1][2]) * D[1][2];
            const p = part[5] / sum * ss(-0.006, 0.04, sm);
            if (p > 0) {
                const t1 = ss(-0.008, 0.008, sp), t2 = ss(THUMB.len[1] - 0.006, THUMB.len[1] + 0.006, sp);
                w[13] += p * (1 - t1); w[14] += p * t1 * (1 - t2); w[15] += p * t1 * t2;
                const u = (sp - THUMB.len[1]) / THUMB.len[2];
                // the thumb's nail faces away from the palm's edge: its own "back" is the side turned from the index finger
                const bx = -0.45, by = 0.86, bz = 0.24, cx = x - (T[2][0] + D[2][0] * (sp - THUMB.len[1])), cy = y - (T[2][1] + D[2][1] * (sp - THUMB.len[1])), cz = z - (T[2][2] + D[2][2] * (sp - THUMB.len[1]));
                const up = (cx * bx + cy * by + cz * bz) / THUMB.r[3];
                if (up > 0.62 && u > 0.34 && u < 1.1) nail = Math.max(nail, p * ss(0.34, 0.46, u) * ss(0.62, 0.8, up));
                if (up > 0.2) red = Math.max(red, p * gauss(sp - THUMB.len[1], 0.005) * 0.8);
            }
            part[0] += (part[5] / sum - p) * sum;
        }
        w[0] = part[0] / sum;
        { const t = ss(WRIST_Z - 0.008, WRIST_Z + 0.02, z); for (let b = 0; b < 16; b++) w[b] *= 1 - t; w[16] = t; } // past the wrist crease the skin goes with the forearm
        // the four strongest bones
        let tot = 0;
        for (let k = 0; k < 4; k++) { let best = -1, bw = 1e-4; for (let b = 0; b < BONES; b++) if (w[b] > bw) { bw = w[b]; best = b; } if (best < 0) { bone[v * 4 + k] = 0; weight[v * 4 + k] = 0; continue; } bone[v * 4 + k] = best; weight[v * 4 + k] = bw; tot += bw; w[best] = 0; }
        for (let k = 0; k < 4; k++) weight[v * 4 + k] /= tot || 1;
        // ---- tone: palm side lighter; darker where the surface is hemmed in (webs, between the fingers); knuckles; nails
        const palmSide = ss(0.25, -0.35, nor[o + 1]);
        mix(TONE.skin, TONE.palm, palmSide, o, col); tone = [col[o], col[o + 1], col[o + 2]];
        const open = Math.max(0, Math.min(1, field(x + nor[o] * 0.007, y + nor[o + 1] * 0.007, z + nor[o + 2] * 0.007) / 0.007));
        crease = Math.max(crease, (1 - open) * 0.85);
        mix(tone, TONE.knuckle, Math.min(1, red) * 0.55, o, col); tone = [col[o], col[o + 1], col[o + 2]];
        mix(tone, TONE.crease, Math.min(1, crease) * 0.6, o, col); tone = [col[o], col[o + 1], col[o + 2]];
        mix(tone, TONE.nail, Math.min(1, nail), o, col);
    }
    return { pos: Float32Array.from(pos), nor, idx: Uint16Array.from(idx), bone, weight, col,
        fingers: S.fingers.map((f) => ({ dir: f.dir, joints: f.joints })), thumb: S.thumb.joints };
}
let SKIN = null, preparing = false;
// Both the driver and the walker use this same rest pose. A title-screen
// worker may hand it over early, but neither mode waits for a worker.
export async function primeHandSkin(pool) {
    if (SKIN || preparing || !pool || pool.size < 2 || !pool.idle()) return;
    preparing = true;
    try {
        const { skin } = await pool.job({ type: 'handSkin' });
        SKIN ??= skin; // a synchronous first use may have won the race
    } catch { /* unsupported worker import or failed pool: build on first use */ }
    finally { preparing = false; }
}
/** the one hand skin of the game */
export function handSkin() { return SKIN || (SKIN = buildHandSkin()); }
