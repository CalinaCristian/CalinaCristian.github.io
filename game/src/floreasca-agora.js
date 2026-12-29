// Calea Floreasca 111–113, https://www.openstreetmap.org/way/34832556.
// The reviewed panoramas in research/bucharest-floreasca.md and the exterior photo
// https://gritcls.ro/proiecte/3amenajari/22/agora-floreasca show silver glazing,
// horizontal canopies, planted terraces and roof lettering. Spacing, planting and
// profiles are estimates. Keep the reviewed two-storey shell (including the
// unsplit western market wing) and both mouths of the mapped car passage.
import { rgb, shadeRgb } from './geobuild.js';

export function emitAgoraFront(mb, detail, b, { ax, az, bx, bz, nx, nz, L, y0, h, faces }, silver) {
    if (b.sourceId !== 'w34832556' || b.style !== 'glass' || b.levels !== 2 || b.overlapCut ||
        b.assembly || b.sourceColour || b.ring.length !== 6 || h < 8 || h > 10 || y0 > .2 ||
        !b.passages?.length || !faces.length || faces.some(f => f.y0 > 4 || f.y1 !== h)) return false;
    const east = nx > .96, west = nx < -.96, south = nz > .96;
    if (east || west ? L < 100 || L > 115 : Math.abs(nz) < .96 || L < 24 || L > 33) return false;
    const tx = (bx - ax) / L, tz = (bz - az) / L, angle = Math.atan2(nx, nz);
    const point = (s, d) => [ax + tx * s + nx * d, az + tz * s + nz * d];
    const panel = (mesh, a, z, lo, hi, depth, colour) =>
        mesh.wall(...point(a, depth), ...point(z, depth), lo, hi, nx, nz, colour);
    const trim = (mesh, s, w, lo, hi, back, front, colour) => {
        const [x, z] = point(s, (back + front) / 2);
        mesh.box(x, lo, z, w, hi - lo, front - back, angle, colour);
    };
    // Open channels meet glass at the back and a slab at each end. Only
    // the nose and two reveals are visible from the street.
    function channel(s, w, lo, hi, depth, colour, nose = colour) {
        panel(detail, s, s + w, lo, hi, depth, nose);
        for (const sign of [-1, 1]) {
            const edge = sign < 0 ? s : s + w;
            detail.wall(...point(edge, 0), ...point(edge, depth), lo, hi, sign * tx, sign * tz, colour);
        }
    }
    const frame = rgb('#343f45'), cap = rgb('#d9dedc'), dark = rgb('#242e34'), sill = rgb('#7c878c');
    // Tile 4 has four lites across, two storeys high. Repeat one whole row
    // through each run. Every physical mullion lands on its texture's gasket.
    function glass(a, z, bottom, top, count, colour, upper) {
        mb.wall(...point(a, 0), ...point(z, 0), bottom, top, nx, nz, colour, 0, count / 4, 0, .5, 4);
        for (let i = 0; i < count; i++) {
            const s = a + (z - a) * i / count, heavy = i % 4 === 0;
            const w = heavy ? .095 : .049;
            // Ground-floor units added by districtShopfronts sit 11.5 cm from
            // the wall. Keep framing behind their reveals, never over the signs.
            const d = upper ? (heavy ? .24 : .105) : .057;
            channel(s, w, bottom, top, d, heavy ? sill : frame, upper && heavy ? cap : frame);
        }
    }
    const fascia = 3.21, slab = 4.21, upper = 4.58, cornice = h - .34;
    for (const f of faces) {
        const a = L * f.t0, z = L * f.t1;
        if (f.y0 <= y0 + .001) {
            panel(mb, a, z, f.y0, .38, 0, frame);
            glass(a, z, .38, fascia, Math.max(1, Math.round((z - a) / 1.52)), rgb('#899fa8'), false);
            panel(detail, a, z, 2.62, 2.67, .063, dark);
        } else if (f.y0 < fascia) panel(mb, a, z, f.y0, fascia, 0, dark);
        panel(mb, a, z, Math.max(fascia, f.y0), slab, 0, west ? rgb('#454549') : frame);
    }
    const mid = L / 2, ledge = east ? .96 : .36;
    // Finish the underside with a bright folded metal edge with a shadow gap.
    trim(mb, mid, L, slab, upper, -.015, ledge - .07, frame);
    trim(mb, mid, L, slab + .07, upper, ledge - .07, ledge, cap);
    trim(mb, mid, L, cornice, h, -.02, .48, frame);
    trim(mb, mid, L, cornice + .08, h, .48, .55, cap);
    if (west) {
        // Banul Antonache: opaque metal cladding behind the low grocery frontage.
        panel(mb, 0, L, upper, cornice, 0, rgb('#606266'));
        for (let i = 1; i < 10; i++) {
            const y = upper + (cornice - upper) * i / 10;
            panel(mb, 0, L, y, y + .036, .03, frame);
        }
        for (let s = 0; s < L; s += 4.5) channel(s, .1, upper, cornice, .09, frame);
    } else if (south) {
        // Rosetti: the two halves of the facade meet over the traffic lane.
        const start = faces[0].y0 > y0, width = 9;
        const a = start ? 0 : L - width, z = a + width;
        panel(mb, 0, L, upper, cornice, 0, rgb('#aa8b94'));
        panel(mb, a, z, upper, cornice, .025, dark);
        for (let y = upper + .1; y < cornice - .1; y += .19)
            trim(detail, a + width / 2, width, y, y + .068, .025, .165, rgb('#505057'));
        for (let s = .1; s < L; s += 1.5) if (s < a || s > z)
            panel(mb, s, s + .025, upper, cornice, .018, rgb('#776069'));
    } else {
        const count = 4 * Math.round(L / 5.6);
        glass(0, L, upper, cornice, count, silver, true);
        // White vertical sun screens in groups, alternating open and screened bays.
        const pitch = L / count;
        for (let i = 0; i < count; i += 4) if (i % 16 === 4 || i % 16 === 8) {
            for (let n = 1; n < 12; n++) {
                const s = (i + n / 3) * pitch;
                if (n % 3) channel(s - .0325, .065, upper, cornice, .25, cap);
            }
        }
        panel(mb, 0, L, cornice - .17, cornice, .024, frame);
        if (east) {
            for (let i = 1; i < 10; i++) {
                if (i === 5 || i === 8) continue;
                plantedLedge(mb, detail, point, trim, L * i / 10, L * .072, upper, i, nx, nz);
            }
            const direction = tx * nz - tz * nx;
            // Keep the lower strokes visible over the projecting coping when
            // looking up from the opposite pavement.
            trim(mb, mid, 18.8, h, h + .15, .25, .49, dark);
            roofLetters(mb, (s, y, d) => {
                const [x, z] = point(mid + s * direction, d + .25);
                return [x, h + .15 + y, z];
            }, nx, nz);
        }
    }
    return true;
}

// The soil boxes bear on the slab, clear of the lower shop signs. Darker
// recessed foliage stays visible in the distance behind the finer shoots.
function plantedLedge(mb, detail, point, trim, centre, length, y, index, nx, nz) {
    const pot = rgb('#685b4b'), leaf = rgb('#608142');
    trim(mb, centre, length, y, y + .36, .3, .87, pot);
    trim(mb, centre, length + .04, y + .36, y + .42, .28, .91, rgb('#958474'));
    trim(mb, centre, length - .12, y + .42, y + .78, .37, .77, rgb('#365533'));
    const xyz = (s, h, d) => {
        const [x, z] = point(s, d);
        return [x, y + h, z];
    };
    // An uneven crown with a darker lower face and a few trailing sprays.
    const out = [nx, 0, nz], up = [0, 1, 0];
    let prev;
    for (let n = 0; n <= 32; n++) {
        const s = centre + (n / 32 - .5) * (length - .12);
        const v = Math.sin(n * 23 + index * 11), w = Math.sin(n * 5 + index * 7);
        const base = xyz(s, .42, .78), edge = xyz(s, .87 + v * .084, .86 + w * .06);
        const crown = xyz(s, 1.04 + w * .13, .55), back = xyz(s, .77, .37);
        if (prev) {
            detail.face4(prev.base, base, edge, prev.edge, shadeRgb(leaf, .74 + w * .18), out);
            detail.face4(prev.edge, edge, crown, prev.crown, shadeRgb(leaf, 1.1 + v * .23), up);
            detail.face4(prev.crown, crown, back, prev.back, leaf, up);
            if (n % 3 === 1) detail.face3(prev.edge, edge, xyz(s - .15, .28 + v * .13, .95), shadeRgb(leaf, .86 + v * .19), out);
        }
        prev = { base, edge, crown, back };
    }
}

// Freestanding channel letters, in viewer coordinates. Keep them in the
// permanent building batch rather than consuming a tenant sign atlas slot.
function roofLetters(mb, at, nx, nz) {
    const oval = [[.5,0],[.26,.04],[.08,.2],[0,.5],[.08,.8],[.26,.96],[.5,1],[.74,.96],[.92,.8],[1,.5],[.92,.2],[.74,.04],[.5,0]];
    const arc = oval.slice(0, 9).reverse().concat([[.74,.04],[.92,.2]]);
    const glyphs = {
        A: [[[0,0],[.5,1],[1,0]], [[.2,.38],[.8,.38]]],
        G: [[...arc,[.92,.46],[.54,.46]]], O: [oval], C: [arc],
        R: [[[0,0],[0,1],[.65,1],[.88,.93],[.95,.76],[.88,.58],[.65,.51],[0,.51]], [[.51,.51],[1,0]]],
        F: [[[0,0],[0,1],[1,1]], [[0,.52],[.79,.52]]],
        L: [[[0,1],[0,0],[1,0]]],
        E: [[[1,1],[0,1],[0,0],[1,0]], [[0,.52],[.79,.52]]],
        S: [[[.95,.86],[.75,.98],[.35,1],[.08,.9],[.04,.72],[.17,.59],[.82,.42],[.96,.28],[.92,.1],[.65,0],[.26,.02],[.05,.15]]],
    };
    const front = rgb('#fff9e9'), caseCol = rgb('#303739');
    const label = 'AGORA FLOREASCA', sizes = [...label].map((_, i) => i < 5 ? 1.48 : 1.04);
    const widthOf = (ch, i) => ch === ' ' ? .65 : sizes[i] * .82 + .32;
    let x = -(sizes.reduce((sum, _, i) => sum + widthOf(label[i], i), 0) - .32) / 2;
    for (const [index, ch] of [...label].entries()) {
        if (ch === ' ') { x += .65; continue; }
        const height = sizes[index], width = height * .82;
        for (const path of glyphs[ch]) {
            const baseline = 'GOCSEL'.includes(ch) ? .075 : 0;
            const pts = path.map(([s, y]) => [x + s * width, baseline + y * (height - baseline)]);
            const closed = path === oval;
            const normals = pts.slice(1).map(([s, y], i) => {
                const a = s - pts[i][0], b = y - pts[i][1], len = Math.hypot(a, b);
                return [-b / len, a / len];
            });
            // Bisect adjoining edges so diagonal strokes share one clean corner.
            const profile = pts.map(([s, y], i) => {
                const a = normals[i - 1] || normals[closed ? normals.length - 1 : 0];
                const b = normals[i] || normals[closed ? 0 : normals.length - 1];
                const k = .075 / (1 + a[0] * b[0] + a[1] * b[1]);
                return (side, depth) => at(s + side * (a[0] + b[0]) * k, y + side * (a[1] + b[1]) * k, depth);
            });
            for (let i = 0; i < normals.length; i++) {
                const a = profile[i], b = profile[i + 1], [u, v] = normals[i];
                if (!closed && !i) mb.face4(a(-1,.06), a(1,.06), a(1,.22), a(-1,.22), caseCol, [-v*nz,u,v*nx]);
                if (!closed && i === normals.length - 1) mb.face4(b(-1,.06), b(1,.06), b(1,.22), b(-1,.22), caseCol, [v*nz,-u,-v*nx]);
                mb.face4(a(-1,.22), b(-1,.22), b(1,.22), a(1,.22), front, [nx,0,nz]);
                mb.face4(a(-1,.06), b(-1,.06), b(1,.06), a(1,.06), caseCol, [-nx,0,-nz]);
                for (const k of [-1,1]) mb.face4(a(k,.06), b(k,.06), b(k,.22), a(k,.22), caseCol, [k*u*nz,k*v,-k*u*nx]);
            }
        }
        x += width + .32;
    }
}
