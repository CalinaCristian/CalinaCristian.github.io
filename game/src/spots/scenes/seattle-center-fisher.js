// Fisher Pavilion. Thomas Street meets the roof. The lawn meets the doors
// one storey below. See research/seattle-fisher-pavilion.md for the plans.
import { GeoBatch } from '../kit.js';
import { declareInterior } from '../precip-shelter.js';

const HALL = 'w394955902', PLAZA = 'w1220369177', TERRACE = 'w1220369181';
const FLOOR = -1.68, SOFFIT = 3.54, SLAB = 3.88, LOWER = 3.94, UPPER = 4.24;
const PIERS = '#797978', EDGE = '#999b95', RAIL = '#989e9d';

export function prepareFisherPavilion(ctx) {
    const byId = id => ctx.data.buildings.find(b => b.id === id);
    const hall = byId(HALL), plaza = byId(PLAZA), terrace = byId(TERRACE);
    if (!hall?.hasParts || !plaza?.part || !terrace?.part) return;
    for (const b of [hall, plaza, terrace]) ctx.skipBuildings.add(b.id);
    ctx.exclude.push(hall.poly);

    // Cut a landing along the glass and bring the rear paving up to the
    // roof. Blend both into the park before the road and terrain meshes.
    const g = ctx.ground;
    g.flatten([[-242, -90], [-198, -90], [-198, -81], [-242, -81]], FLOOR, 8);
    g.flatten([[-248, -58], [-193, -58], [-193, -54], [-248, -54]], UPPER - .1, 7);

    const b = new GeoBatch();
    // Keep the overhang on the entire source outline. Only the closed hall
    // steps back on the lawn side, between the two solid service returns.
    const wall = hall.poly.map(([x, z]) => [x, z < -86 && x > -237 && x < -198 ? -84.25 : z]);
    b.prism(wall, FLOOR - .4, SOFFIT, PIERS);
    ctx.poly(wall, { source: HALL, y0: FLOOR - .4, y1: SOFFIT });
    for (const [part, bottom, top, colour] of [
        [hall, SOFFIT, SLAB, EDGE],
        [terrace, SLAB, LOWER, '#a3a39e'],
        [plaza, SLAB, UPPER, '#bdbbb2'],
    ]) {
        b.prism(part.poly, bottom, top, colour, 'concrete', { bottom: part === hall });
        g.addPoly(part.poly, top, bottom, { source: part.id });
    }
    declareInterior(ctx, { name: 'fisher-porch', box: { x0: -236.2, x1: -199.3, z0: -86.8, z1: -84.25 }, y0: FLOOR, y1: SOFFIT });
    lawnFront(ctx, b);
    rooftop(ctx, b);
    const group = b.build('fisher-pavilion');
    group.userData.sourceIds = [HALL, PLAZA, TERRACE];
    ctx.add(group);
    // Paint after the park polygon, or grass covers the sheltered porch.
    return { paintLanding() {
        ctx.painter.poly([[-236.2,-86.8],[-199.3,-86.8],[-199.3,-84.25],[-236.2,-84.25]], EDGE, 'slab');
    } };
}

function lawnFront(ctx, b) {
    // Five sectional doors behind the column line. The west and east jambs
    // coincide with the mapped outer bays of the exhibition hall.
    const bays = [-236.2, -229.5, -222.3, -214.8, -207.5, -199.3];
    const h = SOFFIT - FLOOR;
    for (const [i, x] of bays.entries()) {
        b.box(x, FLOOR - .08, -86.4, .42, h + .08, .54, PIERS);
        b.box(x, FLOOR, -84.36, .24, h, .13, '#697477', 'metal');
        ctx.box(x, -86.4, .21, .27, 0, { source: HALL, y0: FLOOR, y1: SOFFIT, post: true });
        if (!i) continue;
        const a = bays[i - 1], cx = (a + x) / 2, w = x - a;
        b.box(cx, FLOOR, -84.28, w - .22, h, .1, '#26373d', 'darkglass');
        for (let j = 1; j < 4; j++) b.box(a + j * w / 4, FLOOR, -84.36, .055, h, .13, '#697477', 'metal');
        for (let j = 0; j < 7; j++) b.box(cx, FLOOR + j * h / 7, -84.43, w - .23, .065, .05, '#929a99', 'metal');
    }
}

function rooftop(ctx, b) {
    // Short intermediate treads between the five projecting overlooks.
    for (const [left, right] of [[-244.2, -235.1], [-229.6, -227.6], [-222.4, -220.2], [-215.4, -212.4], [-207.7, -205.7], [-201, -191.1]]) {
        const cx = (left + right) / 2, w = right - left, y = (UPPER + LOWER) / 2;
        b.box(cx, SLAB, -81.2, w, y - SLAB, 2.2, '#aaa9a1');
        ctx.ground.addBox(cx, -81.2, w / 2, 1.1, 0, SLAB, y);
    }
    // The guards are only solid on the deck, never across the lawn entrance.
    function guard(x, z, dx, dz, y) {
        const length = Math.hypot(dx, dz), angle = Math.atan2(-dz, dx);
        const n = Math.ceil(length / 2.1);
        for (let i = 0; i <= n; i++) b.box(x + dx * i / n, y, z + dz * i / n, .07, 1.06, .07, RAIL, 'metal');
        const cx = x + dx / 2, cz = z + dz / 2;
        for (const h of [.32, .66, 1.05]) b.box(cx, y + h, cz, length, h > 1 ? .07 : .035, .07, RAIL, 'metal', angle);
        ctx.box(cx, cz, length / 2, .04, angle, { source: HALL, y0: y, y1: y + 1.12 });
    }
    guard(-245.1, -86.55, 56.3, 0, LOWER);
    guard(-245.1, -86.55, 0, 4.25, LOWER);
    guard(-245.1, -82.3, -.2, 1.9, SLAB);
    guard(-245.3, -80.4, 0, 12.25, UPPER);
    guard(-250.05, -68.15, 4.75, 0, UPPER);
    guard(-250.05, -68.15, 0, 12.25, UPPER);
}
