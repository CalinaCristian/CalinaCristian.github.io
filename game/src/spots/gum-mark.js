// The mark a visitor leaves on the Gum Wall: a heart or one initial in eight pieces of gum. Visitors arrange their
// pieces into small works of art and declarations of love (Wikipedia, "Gum Wall"). Pure geometry, no scene access:
// a shape is strokes in a unit box (u to the right, v up); eight guide points are spread over them.

export const MARK_PIECES = 8;
/** the guide on the brick, metres (width, height), and how near a guide point a piece must land to count */
export const MARK_SIZE = [0.36, 0.5], MARK_TOLERANCE = 0.06;

const O = [[.5, 1], [.85, .85], [1, .5], [.85, .15], [.5, 0], [.15, .15], [0, .5], [.15, .85], [.5, 1]];
const P = [[0, 0], [0, 1], [.7, 1], [1, .78], [.7, .5], [0, .5]];
const STROKES = {
    heart: [[[.5, .05], [.22, .38], [.06, .68], [.26, .95], [.5, .74], [.74, .95], [.94, .68], [.78, .38], [.5, .05]]],
    A: [[[0, 0], [.5, 1], [1, 0]], [[.25, .45], [.75, .45]]],
    B: [[[0, 0], [0, 1], [.7, 1], [.9, .78], [.7, .52], [0, .52]], [[.7, .52], [1, .28], [.75, 0], [0, 0]]],
    C: [[[1, .8], [.6, 1], [.2, .85], [0, .5], [.2, .15], [.6, 0], [1, .2]]],
    D: [[[0, 0], [0, 1], [.55, 1], [1, .6], [1, .4], [.55, 0], [0, 0]]],
    E: [[[1, 1], [0, 1], [0, 0], [1, 0]], [[0, .5], [.7, .5]]],
    F: [[[1, 1], [0, 1], [0, 0]], [[0, .5], [.7, .5]]],
    G: [[[1, .8], [.6, 1], [.2, .85], [0, .5], [.2, .15], [.6, 0], [1, .2], [1, .5], [.6, .5]]],
    H: [[[0, 0], [0, 1]], [[1, 0], [1, 1]], [[0, .5], [1, .5]]],
    I: [[[.2, 1], [.8, 1]], [[.5, 1], [.5, 0]], [[.2, 0], [.8, 0]]],
    J: [[[.3, 1], [1, 1]], [[.8, 1], [.8, .25], [.55, 0], [.25, 0], [0, .25]]],
    K: [[[0, 0], [0, 1]], [[1, 1], [0, .45], [1, 0]]],
    L: [[[0, 1], [0, 0], [1, 0]]],
    M: [[[0, 0], [0, 1], [.5, .4], [1, 1], [1, 0]]],
    N: [[[0, 0], [0, 1], [1, 0], [1, 1]]],
    O: [O],
    P: [P],
    Q: [O, [[.6, .3], [1, 0]]],
    R: [P, [[.4, .5], [1, 0]]],
    S: [[[1, .82], [.6, 1], [.15, .85], [.2, .6], [.8, .4], [.85, .15], [.4, 0], [0, .18]]],
    T: [[[0, 1], [1, 1]], [[.5, 1], [.5, 0]]],
    U: [[[0, 1], [0, .3], [.25, 0], [.75, 0], [1, .3], [1, 1]]],
    V: [[[0, 1], [.5, 0], [1, 1]]],
    W: [[[0, 1], [.25, 0], [.5, .6], [.75, 0], [1, 1]]],
    X: [[[0, 0], [1, 1]], [[0, 1], [1, 0]]],
    Y: [[[0, 1], [.5, .5], [1, 1]], [[.5, .5], [.5, 0]]],
    Z: [[[0, 1], [1, 1], [0, 0], [1, 0]]],
};
export const MARK_SHAPES = Object.keys(STROKES);
export const MARK_LETTERS = MARK_SHAPES.filter((k) => k.length === 1);

/** eight guide points [u, v] in the unit box for a shape ('heart' or a capital letter), well apart, ends and corners first */
export function markPoints(shape) {
    const strokes = STROKES[shape]; if (!strokes) throw Error('Unknown gum mark: ' + shape);
    const dense = [];
    for (const st of strokes) for (let i = 1; i < st.length; i++) {
        const [ax, ay] = st[i - 1], [bx, by] = st[i], n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / .02));
        for (let k = i === 1 ? 0 : 1; k <= n; k++) dense.push([ax + (bx - ax) * k / n, ay + (by - ay) * k / n]);
    }
    // farthest-point sampling from the first stroke's start: deterministic, keeps ends and corners, never doubles a crossing
    const out = [dense[0]];
    while (out.length < MARK_PIECES) {
        let best = null, bd = -1;
        for (const p of dense) { let d = Infinity; for (const q of out) d = Math.min(d, Math.hypot(p[0] - q[0], p[1] - q[1])); if (d > bd + 1e-9) { bd = d; best = p; } }
        out.push(best);
    }
    return out.map(([u, v]) => [+u.toFixed(4), +v.toFixed(4)]);
}

/** the guide in metres about its centre: [right, up] offsets */
export function markOffsets(shape) { return markPoints(shape).map(([u, v]) => [(u - .5) * MARK_SIZE[0], (v - .5) * MARK_SIZE[1]]); }

/** which open guide point a piece at (right, up) lands on: its index, or −1 for a stray piece */
export function markHit(offsets, filled, right, up, tolerance = MARK_TOLERANCE) {
    let best = -1, bd = tolerance;
    for (let i = 0; i < offsets.length; i++) { if (filled[i]) continue; const d = Math.hypot(offsets[i][0] - right, offsets[i][1] - up); if (d <= bd) { bd = d; best = i; } }
    return best;
}
