// North-facing elevations of 915–919 N 36th St, from the King County
// photographs in research/seattle-visit-heights.md. Keep the native gables,
// footprints, wall heights, foundations and collision shells in place.
import { Color } from '../../../vendor/three.module.min.js';
import { GeoBatch, distPolyline } from '../kit.js';
import { roadWidth } from '../osm.js';
import { sourceBuildingProfile } from '../source-buildings.js';
import { spotWallColour } from '../wall-review.js';

// The two measured corners run left to right as seen from the street.
// Step heights and opening sizes are proportions inferred from the photos.
const fronts = [
    { id: 'w234934683', no: 915, edge: 0, ends: [47.3, -13.4, 40.7, -14.9], h: 6, step: .62 },
    { id: 'w234934652', no: 917, edge: 2, ends: [55.1, -10.8, 47.6, -12.4], h: 8, step: 1.1 },
    { id: 'w234934553', no: 919, edge: 10, ends: [64.3, -8.7, 57.1, -10.5], h: 7.75, step: 1.21 },
];

export function north36Gables(ctx) {
    if (ctx.data.id !== 'fremont-troll') return;
    const batch = new GeoBatch(), street = ctx.data.ways.find(w => w.id === 'w980382192');
    for (const { id, no, edge, ends, h, step } of fronts) {
        const b = ctx.data.buildings.find(o => o.id === id);
        const wall = ctx.extras.buildings.sourceMembers.find(m => m.source === id);
        if (!wall || b?.k !== 'house' || b.addr !== no + ' North 36th Street'
            || b.estimatedHeight !== h || b.estimatedRoof !== 'gabled' || b.h || b.lv
            || b.minH != null || b.minLv != null || b.shop || b.amenity || b.part
            || b.hasParts || b.holes?.length || b.roof || b.roofH != null || b.roofTags) continue;
        const [x, z, x1, z1] = ends;
        const a = b.poly[edge], end = b.poly[(edge + b.poly.length - 1) % b.poly.length];
        if (a?.[0] !== x || a[1] !== z || end[0] !== x1 || end[1] !== z1) continue;
        const w = Math.hypot(x1 - x, z1 - z), u = (x1 - x) / w, v = (z1 - z) / w;
        const { profile: p } = sourceBuildingProfile(b, { house: true });
        const run = u * p.axis[0] + v * p.axis[1];
        const ridge = ((p.high + p.low) / 2 - x * p.axis[0] - z * p.axis[1]) / run;
        if (Math.abs(run) < .98 || ridge < 2 || ridge > w - 2 || !(p.riseM > 0)) continue;
        const pitch = p.riseM * Math.abs(2 * run / (p.high - p.low));
        const top = s => wall.top - pitch * Math.abs(s - ridge);
        const y = wall.top - h + step, base = wall.minHeight, angle = Math.atan2(-v, u);
        const cottage = no === 915, green = no === 917;
        const paint = spotWallColour(b), trim = cottage ? '#ddd6b9' : green ? '#e3e5d9' : '#e9decb';
        const roof = cottage ? '#576454' : '#46433d';
        const at = (s, d) => [x + s * u - d * v, z + s * v + d * u];
        const pt = (s, d, h) => { const [px, pz] = at(s, d); return [px, h, pz]; };
        const box = (s, d, lo, width, depth, height, col, key = 'wood') => {
            const [px, pz] = at(s, d);
            batch.box(px, lo, pz, width, height, depth, col, key, angle);
        };
        const slope = (a, l, b, r, d, depth, thickness, col) => {
            const [px, pz] = at((a + b) / 2, d);
            batch.boxC(px, (l + r) / 2, pz, Math.hypot(b - a, r - l) + .035, thickness, depth,
                col, 'wood', angle, 0, Math.atan2(r - l, b - a));
        };
        const block = (s, width, depth, hi, detail) => {
            const [px, pz] = at(s, depth / 2);
            ctx.box(px, pz, width / 2, depth / 2, angle, { y0: base, y1: hi, source: id, detail });
        };

        // Lap courses follow the same ridge as the underlying source roof.
        // One backing plane per pitch hides the generic window texture.
        for (const [l, r] of [[0, ridge], [ridge, w]]) {
            batch.quad(pt(l, .048, base), pt(r, .048, base), pt(r, .048, top(r) - .025),
                pt(l, .048, top(l) - .025), cottage ? '#90816c' : green ? '#516953' : '#3f2b24', 'wood');
            slope(l, top(l) - .118, r, top(r) - .118, .16, .34, .21, trim);
            const a = l === 0 ? -.08 : l, b = r === w ? r + .08 : r;
            slope(a, top(a) + .03, b, top(b) + .03, .16, .4, .09, roof);
        }
        const lap = cottage ? .21 : green ? .138 : .155;
        // Blend the shadow beneath each overhang into the board below.
        // Subpixel gaps between boards shimmer when seen across the road.
        const shade = new Color(paint).multiplyScalar(.7);
        const upperShade = new Color('#789889').multiplyScalar(.72);
        const left = t => Math.max(0, ridge - (wall.top - t) / pitch);
        const right = t => Math.min(w, ridge + (wall.top - t) / pitch);
        for (let lo = y - .13; lo < wall.top - .065; lo += lap) {
            const hi = Math.min(lo + lap + .015, wall.top - .035);
            const upper = green && lo > y + 3.65;
            batch.quad(pt(left(lo), .09, lo), pt(right(lo), .09, lo),
                pt(right(hi), .066, hi), pt(left(hi), .066, hi),
                (_, h) => h > (lo + hi) / 2 ? (upper ? upperShade : shade) : (upper ? '#789889' : paint), 'wood');
        }
        for (const s of [.063, w - .063]) box(s, .06, y - .12, .126, .146, top(s) - y, trim);
        box(w / 2, .059, base, w, .137, y - base - .13, '#807a6e', 'concrete');
        box(w / 2, .082, y - .166, w, .16, .105, trim);

        const window = (s, d, lo, width, height, bars = false) => {
            box(s, d, lo, width, .126, height, trim);
            const glass = green ? '#536776' : '#687782';
            box(s, d + .071, lo + .082, width - .16, .04, height - .164,
                (_, h) => h > lo + height / 2 ? glass : '#2e383d', 'darkglass');
            box(s, d + .095, lo + height * .48, width - .1, .05, .06, trim);
            if (bars) for (const j of [-1, 1]) {
                box(s + j * width * .15, d + .101, lo + .078, .03, .05, height - .156, trim);
            }
            box(s, d + .076, lo - .066, width + .1, .2, .079, trim);
        };
        const door = w * (cottage ? .785 : .73), porch = cottage ? 1.85 : green ? 2.68 : 2.37;
        const portal = cottage ? '#784429' : green ? '#53746d' : '#a68357';
        box(door, .122, y, 1.18, .119, 2.33, trim);
        box(door, .191, y, 1, .039, 2.22, portal);
        box(door, .22, y + 1.1, .736, .031, .924, '#495457', 'darkglass');
        const panel = new Color(portal).multiplyScalar(.74);
        for (const s of [-.203, .203]) box(door + s, .224, y + .136, .32, .04, .815, panel);
        box(door + .407, .258, y + .946, .088, .103, .068, '#cda062');
        if (!cottage) {
            window(door + .826, .127, y + .34, .486, 1.97);
            if (!green) window(door - .826, .127, y + .34, .486, 1.97);
        }
        for (const side of [-1, 1]) {
            const s = door + side * (porch * .5 - .143);
            box(s, 1.245, y, .137, .146, 2.537, trim);
            for (const dy of [0, 2.34]) box(s, 1.245, y + dy, .208, .202, .17, trim);
        }
        box(door, .726, y + 2.469, porch, 1.435, .235, trim);
        if (green) {
            box(door, .745, y + 2.702, porch + .215, 1.545, .094, roof);
            box(door, .76, y + 2.646, porch + .23, 1.54, .086, trim);
        } else {
            const l = door - porch / 2, r = door + porch / 2, peak = y + (cottage ? 3.38 : 3.8);
            batch.quad(pt(l, 1.407, y + 2.64), pt(r, 1.407, y + 2.64),
                pt(door + .034, 1.407, peak), pt(door - .034, 1.407, peak), trim, 'wood');
            for (const [a, b, yl, yr] of [[l, door, y + 2.67, peak], [door, r, peak, y + 2.67]]) {
                slope(a, yl, b, yr, .792, 1.531, .127, roof);
                slope(a, yl - .077, b, yr - .077, 1.531, .112, .11, trim);
            }
        }

        if (cottage) {
            // The low west cottage has a three-light projecting bay and a
            // small high louvre in place of an upstairs bedroom opening.
            const s = w * .355;
            box(s, .358, base, 2.06, .696, y + 2.516 - base, paint);
            for (const i of [-1, 0, 1]) window(s + i * .635, .758, y + .69, .637, 1.759);
            box(s, .456, y + 2.49, 2.22, .923, .139, trim);
            for (const sign of [-1, 1]) {
                slope(s, y + 3.071, s + sign * 1.235, y + 2.624, .481, 1.026, .121, roof);
            }
            batch.quad(pt(s - 1.18, .903, y + 2.6), pt(s + 1.18, .903, y + 2.6),
                pt(s + .028, .903, y + 3.065), pt(s - .028, .903, y + 3.065), roof, 'wood');
            box(ridge, .118, y + 4.066, .54, .126, .495, '#424446', 'darkglass');
            for (let i = 0; i < 5; i++) box(ridge, .193, y + 4.1 + i * .093, .53, .075, .036, '#817f73');
            block(s, 2.17, .894, y + 2.65, 'bay');
        } else if (green) {
            window(.353 * w, .134, y + .832, 1.788, 1.961, true);
            box(w / 2, .116, y + 3.551, w, .151, .113, trim);
            for (const side of [-1, 1]) window(ridge + side * .466, .139, y + 3.72, .909, 1.951);
        } else {
            for (const lo of [y + .757, y + 3.623]) {
                for (const side of [-1, 1]) window(.301 * w + side * .401, .139, lo, .788, 1.776);
            }
        }
        const grade = ctx.ground.heightAt(...at(door, 2.8));
        const n = Math.max(1, Math.ceil((y - grade) / .175)), runout = 1.49 + .265 * (n - 1);
        const stone = '#887f70';
        box(door, .749, base, porch, 1.498, y - base, stone, 'concrete');
        for (let i = 1; i < n; i++) {
            const tread = y - i * (y - grade) / n;
            const d = 1.49 + .265 * (i - .5);
            box(door, d, base, porch - .33, .265, tread - base, stone, 'concrete');
            box(door, d, tread - .065, porch - .287, .321, .068, '#ada899', 'concrete');
        }
        block(door, porch, runout, y + 2.62, 'porch');
        if (street) {
            const start = at(door, runout - .19);
            const { d, cx, cz } = distPolyline(...start, street.pts);
            const t = 1 - (roadWidth(street) / 2 + .7) / d;
            if (t > 0) ctx.painter.line([start, [start[0] + (cx - start[0]) * t,
                start[1] + (cz - start[1]) * t]], porch - .38, '#a49b89', 'slab');
        }
        for (let j = 0; j < 11; j++) {
            const s = w * (j + .5) / 11;
            if (Math.abs(s - door) < .5 * porch + .24) continue;
            const [sx, sz] = at(s, (no === 919 ? 3.35 : 1.92) + Math.sin(j * 5) * .24);
            const r = no === 919 ? .85 : (green ? .68 : .48) + .303 * Math.cos(j * 4);
            const floor = ctx.ground.heightAt(sx, sz);
            const leaf = new Color(['#697436', '#455938', '#657347'][(no + j) % 3]);
            const dark = leaf.clone().multiplyScalar(.53);
            const colour = (_, h) => h > floor + .8 * r ? leaf : dark;
            batch.sphere(sx, floor + .61 * r, sz, .618, r, .58, colour, 'plant', 7, 4);
            for (let i = 0; i < 4; i++) {
                const phase = i * 2.14 + j * 3.61;
                const height = r * (.81 + .48 * Math.sin(phase));
                batch.sphere(sx + .38 * Math.cos(phase), floor + height, sz + .4 * Math.sin(phase),
                    .339, r * .47, .31, colour, 'plant', 6, 3);
            }
        }
    }
    if (batch.tris) ctx.add(batch.build('north-36th-gables'));
}
