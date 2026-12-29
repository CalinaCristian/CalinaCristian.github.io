// Calea Floreasca 110, south face on Strada Căpitan Gheorghe Bulugea.
// https://www.openstreetmap.org/way/245418765 and https://www.openstreetmap.org/node/8255157886
// The Floreasca pack associates BOTH the salon and Bun și Tot (node/4451311592) with this footprint.
// Google Street View, Aug 2023, looking NE from Bulugea, visual review only, no imagery used:
// https://www.google.com/maps/@?api=1&map_action=pano&pano=vGziB3Xq_47ddlYTVFj2fg&heading=33&pitch=5&fov=88
// Observed: peach plaster, arched left entrance, paired window groups, balcony, railings and AC.
// Joinery, relief, spacing, colours and plaque lettering are interpretations. The sign uses the
// mapped name because the lettering was unreadable. Roof, footprint and collision stay in the pack.
import { rgb, shadeRgb } from './geobuild.js';

export function bulugeaFront(b, length, nz) {
    // Fall back to ordinary extrusion if a remap splits/replaces this south-facing span.
    return b.sourceId === 'w245418765' && b.reviewedNoShopfront && b.levels === 2 &&
        b.ring.length === 4 && !b.assembly && !b.passages?.length && !b.holes.length &&
        !b.overlapCut && nz > .96 && length > 11 && length < 11.4;
}

// Recess the rendered wall WITHIN the OSM perimeter. The two narrow returns, balcony,
// arch and garden rail occupy that recess, leaving the carriageway and footway untouched.
export function emitBulugeaFront(mb, detail, { ax, az, bx, bz, nx, nz, L, y0, h }, plaster) {
    const ux = nz, uz = -nx, ang = Math.atan2(nx, nz);
    if ((bx - ax) * ux + (bz - az) * uz < 0) { ax = bx; az = bz; }
    const xy = (u, inset) => [ax + ux * u - nx * inset, az + uz * u - nz * inset];
    const point = (u, y, inset) => { const [x, z] = xy(u, inset); return [x, y, z]; };
    const rect = (mesh, u, w, lo, hi, d, colour) =>
        mesh.wall(...xy(u - w / 2, d), ...xy(u + w / 2, d), lo, hi, nx, nz, colour);
    const box = (mesh, u, w, lo, hi, d, depth, colour) => {
        const [x, z] = xy(u, d + depth / 2);
        mesh.box(x, lo, z, w, hi - lo, depth, ang, colour);
    };
    const iron = rgb('#302d29'), wood = rgb('#52372c'), trim = rgb('#f5ead4'), ochre = rgb('#b99873');
    const dark = shadeRgb(plaster, .63), eave = rgb('#553e33'), mid = L / 2, storey = y0 + (h - y0) * .51;
    const left = .15, right = L - left, back = .92;
    rect(mb, mid, right - left, y0, h, back, plaster);
    for (const [u, s] of [[left, 1], [right, -1]]) {
        rect(mb, u - s * left / 2, left, y0, h, 0, plaster);
        mb.wall(...xy(u, 0), ...xy(u, back), y0, h, s * ux, s * uz, dark);
    }
    box(mb, mid, right - left, h - .25, h, .02, .92, eave);
    rect(mb, mid, right - left, h - .44, h - .25, .90, dark);
    rect(mb, mid, right - left, storey - .64, storey, .90, dark);

    // Round moulding with a shaded inner reveal over a timber door.
    const door = 1.49, spring = y0 + 2.72, radius = .84, normal = [nx, 0, nz];
    rect(mb, door, 2 * radius, y0, spring, .84, wood);
    for (let i = 0; i < 14; i++) {
        const a = Math.PI * i / 14, b = Math.PI * (i + 1) / 14;
        const arc = (t, r, d) => point(door + Math.cos(t) * r, spring + Math.sin(t) * r, d);
        mb.face3(point(door, spring, .84), arc(a, radius, .84), arc(b, radius, .84), iron, normal);
        mb.face4(arc(a, radius, .71), arc(a, radius + .22, .71), arc(b, radius + .22, .71), arc(b, radius, .71), trim, normal);
        detail.face4(arc(a, radius, .71), arc(a, radius, .84), arc(b, radius, .84), arc(b, radius, .71), ochre, [-ux * Math.cos(a), -Math.sin(a), -uz * Math.cos(a)]);
        detail.face4(arc(a, radius + .16, .685), arc(a, radius + .20, .685), arc(b, radius + .20, .685), arc(b, radius + .16, .685), ochre, normal);
    }
    for (const side of [-1, 1]) {
        const u = door + side * (radius + .11);
        box(mb, u, .22, y0, spring, .71, .21, trim);
        box(detail, u, .34, spring - .14, spring, .65, .26, trim);
        box(detail, u, .29, y0, y0 + .42, .68, .24, ochre);
        rect(detail, door + side * .4, .57, y0 + .78, spring - .2, .815, iron);
        rect(detail, door + side * .4, .58, y0 + .15, y0 + .62, .815, rgb('#6f4934'));
    }
    box(detail, door, 1.66, spring - .08, spring, .78, .08, wood);
    box(detail, door + .06, .04, y0 + 1.05, y0 + 1.36, .742, .1, ochre);
    box(detail, door, 1.78, y0, y0 + .12, .21, .72, ochre);

    // Keep the game's daylight reflection and night lighting by sampling the interior
    // of a residential window, then place the dark wooden muntins in front.
    const window = (u, w, lo, hi, bay, floor) => {
        const x = (bay + .5) / 4, y = (floor + .5) / 2;
        rect(mb, u, w + .18, lo - .09, hi + .09, .875, wood);
        mb.wall(...xy(u - w / 2, .85), ...xy(u + w / 2, .85), lo, hi, nx, nz, rgb('#918982'), x - .066, x + .066, y - .091, y + .091, 11);
        for (const m of [-.25, 0, .25]) rect(detail, u + m * w, .057, lo, hi, .812, wood);
        rect(detail, u, w, hi - .65, hi - .58, .812, wood);
        box(detail, u, w + .35, lo - .19, lo - .08, .65, .27, trim);
    };
    for (const [i, u] of [5.57, 9.04].entries()) window(u, 2.94, y0 + 1.42, storey - .88, i, 0);
    for (const [i, u] of [1.8, 5.57, 9.04].entries()) window(u, 2.23, storey + .72, h - .99, i, 1);
    for (const u of [3.84, 7.3, 10.77]) {
        box(mb, u, .18, y0 + 1.16, storey - .3, .51, .41, trim);
        for (const y of [y0 + 1.1, storey - .58]) box(detail, u, .34, y, y + .19, .44, .48, trim);
    }
    // Shallow curved fascia, divided into lobes below the continuous iron handrail.
    const span = right - left;
    box(mb, mid, span, storey - .31, storey, .26, .66, plaster);
    for (let i = 0; i < 18; i++) {
        const pt = (j, dy) => point(left + j * span / 18, storey + dy, .24 - .21 * Math.sin(Math.PI * (j % 6) / 6));
        mb.face4(pt(i, -.35), pt(i + 1, -.35), pt(i + 1, 0), pt(i, 0), plaster, normal);
        mb.face4(pt(i, 0), pt(i + 1, 0), point(left + (i + 1) * span / 18, storey, .26), point(left + i * span / 18, storey, .26), trim, [0, 1, 0]);
        detail.face4(pt(i, -.35), pt(i + 1, -.35), point(left + (i + 1) * span / 18, storey - .31, .26), point(left + i * span / 18, storey - .31, .26), dark, [0, -1, 0]);
    }
    const rail = (a, b, base, top, d) => {
        const n = Math.round((b - a) / .19);
        for (let j = 0; j <= n; j++) rect(detail, a + j * (b - a) / n, j % 6 === 0 ? .052 : .029, base, top, d, iron);
        for (const y of [base + .08, top - .15, top]) rect(detail, (a + b) / 2, b - a + .06, y, y + .04, d - .006, iron);
    };
    rail(.22, L - .22, storey, storey + 1.03, .25);
    // The low front wall stops clear of the entrance. No detached fence on the sidewalk.
    box(mb, (3.76 + right) / 2, right - 3.76, y0, y0 + .49, .045, .23, ochre);
    box(detail, (3.76 + right) / 2, right - 3.76, y0 + .49, y0 + .56, .025, .26, trim);
    rail(3.8, right - .04, y0 + .56, y0 + 1.32, .14);
    for (const u of [3.7, 7.3]) {
        box(detail, u, .85, storey + 1.24, storey + 1.83, .47, .46, trim);
        for (let i = 0; i < 6; i++) rect(detail, u + .07, .53, storey + 1.32 + i * .07, storey + 1.36 + i * .07, .455, rgb('#7b7973'));
    }
    // Only the salon plaque is placed here. The corner restaurant keeps its own POI sign.
    const [x, z] = xy(3.17, .765);
    box(mb, 3.17, 1.02, y0 + 1.54, y0 + 2.04, .78, .14, rgb('#997449'));
    return { x, z, nx, nz, width: .94, height: .42, centreY: y0 + 1.79 };
}
