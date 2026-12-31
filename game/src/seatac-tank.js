// The horizontal vessel in the airport service yard. See research/seatac-roof-sections.md.
import { rgb, shadeRgb } from './geobuild.js';
import { props } from './world-shared.js';

export function emitSeatacTank(b, mb, detail, shell) {
    const { ring, h, roofProfile } = b;
    if (b.sourceId !== 'w1036137850' || !b.reviewedHeight || h !== 2.7 || b.minH ||
        roofProfile?.heightSource !== 'LiDAR estimate' || roofProfile.shape !== 'flat' ||
        b.assembly || b.overlapCut || b.passages?.length || b.holes.length || ring.length !== 4) return null;

    // Use the long side in the easterly direction regardless of ring order.
    const [w0, w1, e0, e1] = ring.slice().sort(([a], [b]) => a - b);
    const dx = (e0[0] + e1[0] - w0[0] - w1[0]) / 2;
    const dz = (e0[1] + e1[1] - w0[1] - w1[1]) / 2;
    const length = Math.hypot(dx, dz), width = Math.hypot(w1[0] - w0[0], w1[1] - w0[1]);
    if (Math.abs(length - 4.66) > .06 || Math.abs(width - 2.46) > .06) return null;
    const ux = dx / length, uz = dz / length;
    const [cx, cz] = b.c, yaw = Math.atan2(-uz, ux);
    for (const [x, z] of ring) {
        const u = (x - cx) * ux + (z - cz) * uz, v = (z - cz) * ux - (x - cx) * uz;
        if (Math.abs(Math.abs(u) - length / 2) > .005 || Math.abs(Math.abs(v) - width / 2) > .005) return null;
    }
    const steel = rgb('#70797b'), dark = rgb('#414c50'), trim = shadeRgb(shell, .72);
    const radius = width / 2 - .065, crown = h - .19, axis = crown - radius;
    const slab = .09;
    mb.box(cx, 0, cz, length - .02, slab, width - .02, yaw, rgb('#989792'));
    for (const u of [-1.38, 1.38]) {
        const x = cx + u * ux, z = cz + u * uz;
        mb.box(x, slab, z, .44, .065, 1.76, yaw, dark);
        mb.box(x, slab + .065, z, .32, .36, 1.49, yaw, steel);
    }

    // Join adjacent rings with smooth radial normals. The bevel rolls into a
    // flat end disc and the two narrow circumferential bands sit over the shell.
    const n = 24, end = length / 2 - .06;
    function section(target, u, r, axial, colour) {
        const radial = Math.sqrt(1 - axial * axial);
        const start = target.vc;
        for (let i = 0; i < n; i++) {
            const a = 2 * Math.PI * i / n, y = Math.cos(a), z = Math.sin(a);
            target.v(cx + ux * u - uz * r * z, axis + r * y, cz + uz * u + ux * r * z,
                ux * axial - uz * radial * z, radial * y, uz * axial + ux * radial * z, 0, 0, colour);
        }
        return start;
    }
    function bridge(target, left, right) {
        for (let i = 0; i < n; i++) {
            const j = (i + 1) % n;
            target.tri(left + i, left + j, right + i);
            target.tri(left + j, right + j, right + i);
        }
    }
    const ends = [];
    for (const side of [-1, 1]) {
        const rim = section(mb, side * end, radius - .19, side, shell);
        const shoulder = section(mb, side * (end - .055), radius - .055, side * Math.SQRT1_2, shell);
        const body = section(mb, side * (end - .19), radius, 0, shell);
        ends.push(body);
        for (let i = 1; i < n - 1; i++)
            mb.tri(rim, rim + i + (side < 0 ? 1 : 0), rim + i + (side > 0 ? 1 : 0));
        bridge(mb, side < 0 ? rim : body, shoulder);
        bridge(mb, shoulder, side < 0 ? body : rim);
        const u = side * 1.38;
        bridge(detail, section(detail, u - .024, radius + .009, 0, trim),
            section(detail, u + .024, radius + .009, 0, trim));
    }
    bridge(mb, ...ends);

    // The aerial resolves a line of small fittings and one wider round cover.
    for (const [u, r] of [[-1.72, .10], [-.48, .115], [-.08, .115], [.5, .28], [1.18, .08], [1.68, .08]]) {
        const x = cx + u * ux, z = cz + u * uz;
        const top = r > .2 ? h - .04 : h, base = crown - .045, neck = top - .05 - base;
        detail.geo(props().cylY, x, base + neck / 2, z, yaw, r, neck, r, steel);
        detail.geo(props().cylY, x, top - .025, z, yaw, r + .025, .05, r + .025, r > .2 ? shell : dark);
    }
    // The shell is already in the cell mesh. Retain the surveyed flat collision envelope.
    return { faces: [], walls: [], heightAt: () => h };
}
