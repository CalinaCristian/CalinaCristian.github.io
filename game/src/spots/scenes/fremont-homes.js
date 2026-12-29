// North 36th Street, south elevations. See research/seattle-visit-heights.md.
// The native solids own the roofs, side walls, rear and all four foundations.
import { GeoBatch, distPolyline, textPlane } from '../kit.js';
import { roadWidth } from '../osm.js';
import { north36Gables } from './fremont-gables.js';

const row = ['w1267615564', 'w1267615563', 'w1267615562', 'w1267615561'];
const rail = '#303336', trim = '#4b4640', cream = '#e5ddc8', grey = '#858680';
const cedar = ['#926b49', '#9c7353', '#987351', '#8a6444', '#966d4d'];

export function north36Fronts(ctx) {
    north36Gables(ctx);
    const batch = new GeoBatch();
    const walls = row.map(id => ctx.extras.buildings.sourceMembers.find(m => m.source === id));
    const faces = walls.map((wall, i) => {
        const b = ctx.data.buildings.find(o => o.id === row[i]);
        if (!wall || !b?.estimatedHeight || b.h || b.lv || b.shop || b.amenity) return null;
        const p = wall.footprint;
        // The long street edge runs west to east, with a small skew. Retain
        // the mapped setbacks between 920, 922–924 and the projecting 926.
        const edges = p.map((a, j) => [a, p[(j + 1) % p.length]])
            .filter(([a, b]) => Math.abs(a[1] - b[1]) < .2 && Math.abs(a[0] - b[0]) > 4)
            .sort(([a], [b]) => b[1] - a[1]);
        const [a, end] = edges[0]?.sort((u, v) => u[0] - v[0]) || [];
        if (!a || a[1] < -37 || a[1] > -33) return null;
        return { a, end, wall };
    });
    if (faces.some(f => !f)) return;
    const threshold = Math.min(...walls.map(m => m.top)) - 9.15;
    const street = ctx.data.ways.find(w => w.id === 'w980382192');
    for (const [i, { a, end, wall }] of faces.entries()) {
        const w = Math.hypot(end[0] - a[0], end[1] - a[1]);
        const ux = (end[0] - a[0]) / w, uz = (end[1] - a[1]) / w, angle = Math.atan2(-uz, ux);
        const at = (s, d) => [a[0] + s * ux - d * uz, a[1] + s * uz + d * ux];
        const box = (s, d, y, width, depth, h, col, key) => {
            const [x, z] = at(s, d);
            batch.box(x, y, z, width, h, depth, col, key, angle);
        };
        const block = (s, width, depth, low, high) => {
            const [x, z] = at(s, depth / 2);
            ctx.box(x, z, width / 2, depth / 2, angle, { y0: low, y1: high, source: wall.source, stoop: true });
        };
        const pane = (s, d, y, width, height, split = false) => {
            box(s, d + .035, y, width, .09, height, trim, 'metal');
            box(s, d + .087, y + .058, width - .116, .025, height - .116, y > threshold + 4 ? '#4c5962' : '#343f46', 'darkglass');
            box(s, d + .089, y - .04, width + .06, .14, .046, '#acaa9e');
            if (!split) return;
            const post = s - width * .16;
            box(post, d + .119, y, .07, .057, height, trim, 'metal');
            box(s - width * .33, d + .119, y + height * .34, width * .34, .057, .048, trim, 'metal');
        };
        const siding = (s, width, lo, hi, face) => {
            box(s, (face + .1) / 2, lo, width, face - .1, hi - lo, '#755537', 'wood');
            const n = Math.round((hi - lo) / .163), h = (hi - lo) / n;
            for (let j = 0; j < n; j++) {
                const y = lo + j * h, x = s - width / 2;
                const pt = (u, v) => { const [px, pz] = at(x + u, face + .012); return [px, y + v, pz]; };
                batch.quad(pt(0, 0), pt(width, 0), pt(width, h - .008), pt(0, h - .008), cedar[(j * 7 + i) % cedar.length], 'wood');
            }
        };
        const guard = (s, y, d, span) => {
            for (const t of [-.5, 0, .5]) box(s + span * t, d, y, .046, .045, .94, rail, 'metal');
            for (let j = 1; j <= 7; j++) box(s, d, y + .13 * j, span, .042, j === 7 ? .052 : .018, rail, 'metal');
        };
        const y = threshold, top = wall.top, bottom = wall.minHeight;
        box(w / 2, .054, bottom, w - .015, .128, top - bottom - .015, cream);
        box(w / 2, .124, bottom, w - .026, .041, y + 2.95 - bottom, grey);
        box(w / 2, .121, top - .12, w - .01, .14, .117, '#aea89c', 'metal');
        guard(w / 2, top, -.29, w - .36);
        const shrubs = (from, to, depth) => {
            const n = Math.max(2, Math.round((to - from) / .55));
            for (let j = 0; j < n; j++) {
                const u = from + (j + .5) * (to - from) / n;
                const [sx, sz] = at(u, depth + .12 * Math.sin(j * 2));
                const h = .19 + .1 * Math.cos(3 * u);
                batch.sphere(sx, ctx.ground.heightAt(sx, sz) + h * .6, sz, .29, h, .27,
                    ['#737f3c', '#49592e', '#587140'][(i + j) % 3], 'plant', 7, 4);
            }
        };
        // Two pale west bays, the central projecting cedar box and a pair
        // of tall stacked windows on the stepped-down eastern end.
        if (i === 3) {
            siding(w / 2, w - .08, bottom, y + 6.2, .275);
            pane(w * .52, .12, y + 6.43, w * .61, 2.04, true);
            for (const lo of [.35, 3.4]) pane(w * .52, .29, y + lo, w * .61, 2.32, true);
            if (y - bottom > 1.2) pane(w * .52, .29, y - 1.04, w * .61, .79, true);
            shrubs(.1, w - .1, .86);
            block(w / 2, w, .37, bottom, y + 6.2);
            continue;
        }
        const bay = i === 1 ? 2.22 : i === 2 ? 1.63 : 1.94;
        const left = (w - bay) / 2;
        const door = left + bay * .5;
        shrubs(.1, door - .96, .86);
        shrubs(door + .96, w - .1, .86);
        const bayDepth = i === 1 ? .58 : .31;
        siding(door, bay, y - .12, y + 2.89, .195);
        siding(door, bay, y + 2.94, y + (i === 1 ? 8.9 : 5.92), bayDepth);
        box(door, bayDepth * .5, y + 2.86, bay + .1, bayDepth + .22, .082, rail, 'metal');
        for (let floor = 0; floor < 3; floor++) {
            const h = y + floor * 3, width = left - .38;
            for (const s of [left / 2, w - left / 2]) {
                pane(s, floor ? .126 : .15, h + (floor ? .38 : .57), width, floor ? 2.17 : 1.69);
            }
            if (!floor) {
                pane(door, .2, y, 1.02, 2.27, true);
                box(door + .32, .34, y + .88, .035, .065, .35, '#d6c497', 'metal');
                box(door, .35, y + 2.5, .32, .17, .12, rail);
                const number = ctx.data.buildings.find(b => b.id === wall.source).addr?.match(/^\d+/)?.[0];
                if (number) {
                    const [x, z] = at(door, .278);
                    const plaque = textPlane(number, .39, .16, { bg: rail, fg: '#ece4ce', ppm: 384 });
                    plaque.position.set(x, y + 2.36, z); plaque.rotation.y = angle;
                    ctx.add(plaque);
                }
            } else if (floor === 1 || i === 1) {
                pane(door, bayDepth + .016, h + .39, bay * .65, 2.15, true);
            } else {
                pane(door, .13, h + .1, bay * .83, 2.35);
                box(door, .53, h - .08, bay + .16, 1.05, .14, rail, 'metal');
                guard(door, h + .06, 1, bay + .11);
            }
        }
        if (i === 1) box(door, .36, y + 8.88, bay + .22, .86, .11, '#bdb5a8', 'metal');
        const [fx, fz] = at(door, 2.45);
        const grade = ctx.ground.heightAt(fx, fz), n = Math.max(1, Math.ceil((y - grade) / .18));
        const run = n * .26, rise = (y - grade) / n, width = 1.48;
        if (street) {
            const start = at(door, 1 + run - .2);
            const { d, cx, cz } = distPolyline(...start, street.pts);
            const t = 1 - (roadWidth(street) / 2 + .65) / d;
            if (t > 0) ctx.painter.line([start, [start[0] + (cx - start[0]) * t, start[1] + (cz - start[1]) * t]], 1.4, '#a49c8f', 'slab');
        }
        box(door, .58, bottom, width, .85, y - bottom, '#716c60');
        for (let j = 0; j < n; j++) {
            const depth = 1.13 + j * .26, tread = y - j * rise;
            box(door, depth, grade - .38, width, .261, tread - grade + .38, '#948d7e');
            box(door, depth, tread, width + .04, .28, .046, rail, 'metal');
        }
        for (const s of [door - width * .48, door + width * .48]) {
            const [x1, z1] = at(s, 1), [x2, z2] = at(s, 1 + run);
            box(s, 1, y, .055, .055, .91, rail, 'metal');
            box(s, 1 + run, grade - .17, .055, .055, 1.08, rail, 'metal');
            for (const h of [.23, .44, .65, .89]) batch.rod([x1, y + h, z1], [x2, grade + h, z2], h > .8 ? .038 : .015, rail, 'metal', 5);
        }
        block(door, width, 1 + run, grade - .5, y + .91);
    }
    ctx.add(batch.build('north-36th'));
}
