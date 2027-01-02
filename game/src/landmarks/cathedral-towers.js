// Catedrala Națională. See game/research/cathedral-towers.md for the OSM
// transform, conflicts with surveyed elevations and the two sides of the nave.
import { ellipse, M } from './kit.js';

// In P.cathedral coordinates, projected from the six 72 m roof:shape=dome
// parts. The 7 m roofs end at 72 m. Ornamental crosses rise separately.
export const cathedralTurrets = [
    //    OSM part      x       z      radius   observed wall
    ['w1283287481', -42.94, -22.13, 5.76, '#ded6ca'],
    ['w1283287482', -41.97,  21.45, 5.76, '#e0d7ca'],
    ['w1283287485',  -3.79,  23.82, 4.02, '#eae5db'],
    ['w1283287486',  32.82,  24.03, 4.02, '#ebe5da'],
    ['w1283287487',  30.21, -22.52, 4.02, '#b2a79f'],
    ['w1283287488',  -1.29, -22.21, 4.02, '#b9b0aa']
];

const glass = '#373f48', stone = '#f4f0e7', trim = '#ded6c5', shadow = '#c8bba6', gilding = '#b88d3a';

// A flat relief disc facing along a local wall normal.
function roundel(b, x, y, z, nx, nz, r, col, segments = 10) {
    const centre = [x, y, z], normal = [nx, 0, nz];
    let p = [x + r * nz, y, z - r * nx];
    for (let i = 1; i <= segments; i++) {
        const a = 2 * i * Math.PI / segments;
        const q = [x + r * nz * Math.cos(a), y + r * Math.sin(a), z - r * nx * Math.cos(a)];
        b.tri(centre, p, q, col, 'm', normal);
        p = q;
    }
}

// Stone surrounds, projecting sills and paired lights on the source facets.
function bay(b, a, c, count, wall, kind) {
    const len = Math.hypot(c[0] - a[0], c[1] - a[1]);
    const dx = (c[0] - a[0]) / len, dz = (c[1] - a[1]) / len;
    const normal = [-dz, 0, dx];
    const point = (u, y, d) => [a[0] + u * dx - d * dz, y, a[1] + u * dz + d * dx];
    const strip = (l, r, y0, y1, d, col, mat = 'm') =>
        b.quad(point(l, y0, d), point(r, y0, d), point(r, y1, d), point(l, y1, d), col, mat, normal);
    if (wall) strip(0, len, 9.6, 47.4, .055, wall);
    if (!count) return;
    const wide = kind === 'tower', porch = kind === 'porch';
    const r = Math.min(wide ? 1.05 : .86, len / count * .28);
    for (let j = 0; j < count; ++j) {
        const u = (j + .5) * len / count;
        // Tall recessed pairs separated by roundels, with a pale outer frame.
        if (kind !== 'east') strip(u - r - .28, u + r + .28, 16.3, 29.9, .11, '#e7dfd2');
        const light = (foot, spring) => {
            for (const [radius, d, ink] of [[r + .29, .135, trim], [r, .20, glass]]) {
                strip(u - radius, u + radius, foot, spring, d, ink);
                const apex = point(u, spring, d);
                let left = point(u - radius, spring, d);
                for (let i = 1; i <= 6; ++i) {
                    const t = i * Math.PI / 6;
                    const right = point(u - radius * Math.cos(t), spring + radius * Math.sin(t), d);
                    b.tri(apex, left, right, ink, 'm', normal);
                    left = right;
                }
            }
            const l = u - r - .3, right = u + r + .3;
            strip(l, right, foot - .24, foot, .42, shadow);
            b.quad(point(l, foot, 0), point(right, foot, 0), point(right, foot, .42), point(l, foot, .42), trim, 'm', [0, 1, 0]);
            strip(u - .048, u + .048, foot, spring + .88 * r, .224, '#837966');
        };
        if (!porch) light(2.8, 7.55);
        light(16.6, 20.4);
        light(25.9, 29.8);
        light(37.2, 41.1);
        // Relief discs between the paired openings on the side elevations.
        if (kind !== 'east') {
            const [x, , z] = point(u, 0, .17);
            roundel(b, x, 23.6, z, -dz, dx, r * .86, shadow);
        }
    }
}

// The north and south re-entrants are visible in MIHAIL's September and
// October photographs. The five openings are shallow arcades, not entrances
// in the collision polygon. The upper bays remain clear above their roofs.
function sidePorch(b, x, z, side) {
    const D = i => z + side * i;
    b.box(x, 0, D(2.9), 19.8, 1.4, 6, '#cfc6b4');
    b.col(x, D(2.9), 9.9, 3, 0, { y1: 1.4 });
    for (let i = 0; i < 6; i++) b.col(x - 9 + i * 3.6, D(4.4), .4, .4, 0, { y1: 7.7 });
    b.colonnade(x - 9, D(4.4), x + 9, D(4.4), 1.4, 6.3, 6, .33, stone, { capital: trim, seg: 8 });
    b.archWall(19.6, 3.7, 1, [-2, -1, 0, 1, 2].map(i => ({ x: i * 3.6, w: 2.9, h: 1.8 })), trim, M(x, 7.7, D(4.4)));
    b.box(x, 11.4, D(2.4), 19.9, .5, 5.6, trim);
    b.hip(x, 11.9, D(2.4), 19.9, 5.6, 1.7, gilding);
    for (let i = -2; i <= 2; ++i) b.box(x + i * 3.6, 1.4, D(.18), 2.3, 6, .28, '#524c46');
    // Blind roundel set into the shallow arched screen above the lights.
    b.push(M(x, 47.3, D(.52), Math.PI / 2));
    b.cylX(0, 0, 0, 5.1, 1.4, trim, 24);
    b.pop();
    for (const [r, d, ink] of [[4.57, 1.29, stone], [2.32, 1.36, shadow], [1.88, 1.43, trim]])
        roundel(b, x, 47.3, D(d), 0, side, r, ink, 24);
}

export function cathedralWings(b, outer, drum, dome, cross) {
    // Edge numbers index the original 61 points of OSM w232332568, clockwise
    // in the local x,z plane. Skip only the short corners for the glazing.
    for (const i of [4, 10, 23, 42, 51, 57]) bay(b, outer[i], outer[i + 1], 1, null, 'tower');
    b.pilasters(outer, 9.6, 47.4, 11, .88, .34, trim, { edges: [4, 10, 23, 42, 51, 57], ends: true });
    for (const [i, side] of [[7, 1], [54, -1]]) {
        const a = outer[i], c = outer[i + 1];
        bay(b, a, c, 6, null, 'porch');
        sidePorch(b, (a[0] + c[0]) / 2, (a[1] + c[1]) / 2, side);
    }
    // The actual wall segments, rather than a second, near-coplanar cylinder.
    // Retain even the short facets in the solid ring (e.g. 17–18).
    for (const [begin, end, wall, kind] of [
        [11, 23, '#ebe6db', 'south'], [43, 51, '#bdb9b6', 'north'], [26, 40, '#d5ceb2', 'east']
    ]) {
        for (let i = begin; i < end; ++i) {
            const a = outer[i], c = outer[i + 1];
            const len = Math.hypot(a[0] - c[0], a[1] - c[1]);
            bay(b, a, c, len > 2.1 ? 1 : 0, wall, kind);
        }
    }
    // w1283287483/84 have no mapped height. The obliques show shallow
    // domes over these apses, below the 72 m turrets on either side.
    for (const [x, z] of [[14.16, 27.62], [13.78, -24.81]]) {
        const collar = ellipse(x, z, 8.0, 8.0, 16);
        b.prism(collar, 47.8, 50, trim, { bottom: true });
        cross(x, dome(x, 50, z, 7.75, 8, 16, 0), z, 2.5);
    }
    // Eastern sanctuary w1283287489, broad shallow roof to 60 m. Its apex
    // sits near the centre of the curved wall, west of the clipped centroid.
    b.prism(ellipse(41.6, -.72, 18.5, 18.5, 24), 47.8, 49, trim, { bottom: true });
    dome(41.6, 49, -.72, 18.1, 11, 24, 0);

    for (const [, x, z, radius, wall] of cathedralTurrets) {
        const shoulder = ellipse(x, z, radius + .4, radius + .4, 8, Math.PI / 8);
        b.prism(shoulder, 47.8, 54, wall, { bottom: true });
        b.cornice(shoulder, 53.2, .55, .24, trim);
        drum(x, z, 54, 65, radius, 8, .69, null, wall);
        cross(x, dome(x, 65, z, radius, 7, 12, 0), z, 2.8);
    }
}
