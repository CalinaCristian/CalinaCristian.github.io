// The six original Pacific Science Center halls. The Laser Dome is an
// interior projection screen. See research/seattle-pacsci-halls.md.
import * as THREE from '../../../vendor/three.module.min.js';
import { GeoBatch, M, mat } from '../kit.js';
import { spotWallColour } from '../wall-review.js';

const SITE = 'w394955903', LASER = 'w394955898';
const ONE = 'w394955883', TWO = 'w394955887', SOUTH = 'w394955882';
const FOUR = 'w394955890', FIVE = 'w394955899';
const HALLS = new Set([SITE, LASER, ONE, TWO, SOUTH, FOUR, FIVE]);
const CAST = 'pacsci-precast', MODULE = 5 * .3048;

export function buildPacSciBackdrop(ctx, options) {
    // The native union assigns most of the lower wall to the museum outline
    // and upper strips to its parts. Suppress the building=yes shop fallback
    // on the outline alone, in a temporary input view. Keep the entire plan.
    const d = ctx.data;
    ctx.data = { ...d, buildings: d.buildings.map(b => b.id === SITE && b.k === 'yes' && b.tourism === 'museum'
        ? { ...b, k: 'building' } : b) };
    try {
        ctx.osmBackdrop({ ...options, style: b => HALLS.has(b.id) ? CAST : options.style?.(b) });
    } finally {
        ctx.data = d;
    }
    // Replace only the material on this isolated batch. All roof triangles,
    // clipped walls, colours, grade offsets and collision stay with the source.
    const { group, sourceMembers } = ctx.extras.buildings;
    const shell = group.getObjectByName('osm-buildings:f-' + CAST);
    if (!shell) return;
    shell.material = mat('concrete', { side: THREE.DoubleSide });
    shell.name = 'pacsci-concrete';
    const parts = new Map();
    for (const m of sourceMembers) if (HALLS.has(m.source) && m.source !== SITE) {
        const b = d.buildings.find(b => b.id === m.source);
        parts.set(m.source, { ...m, colour: spotWallColour(b), base: m.top - b.h });
    }
    const outline = sourceMembers.find(m => m.source === SITE);
    if (!outline || parts.size !== HALLS.size - 1) return;
    const batch = new GeoBatch(), arch = precast(true), flute = precast(false);
    // The records wind clockwise in plan. Local +z points out of the hall.
    function face(id, i, j) {
        const p = parts.get(id), a = p.footprint[j], b = p.footprint[i];
        const width = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const u = (b[0] - a[0]) / width, v = (b[1] - a[1]) / width, yaw = Math.atan2(-v, u);
        const x = (s, d) => a[0] + s * u - d * v, z = (s, d) => a[1] + s * v + d * u;
        const top = Math.max(p.top, outline.top);
        function panels(shape, start = 0, end = width, base = p.base) {
            const n = Math.round((end - start) / MODULE), w = (end - start) / n;
            for (let k = 0; k < n; k++) {
                const s = start + (k + .5) * w;
                batch.add(shape, 'concrete', M(x(s, 0), base, z(s, 0), 0, yaw, 0, w, top - base, 1), p.colour);
            }
        }
        function box(s, y, offset, w, h, depth, colour = '#dedfd9', key = 'concrete') {
            batch.box(x(s, offset), y, z(s, offset), w, h, depth, colour, key, yaw);
        }
        function glass(start, end, lo, hi, columns, depth = .03) {
            const cx = (start + end) / 2, w = end - start;
            box(cx, lo, depth / 2, w, hi - lo, depth, '#476570', 'darkglass');
            for (let k = 0; k <= columns; k++) box(start + k * w / columns, lo, depth + .025, .07, hi - lo, .07);
            for (let y = lo + 2.45; y < hi - .15; y += 3) box(cx, y, depth + .055, w, .07, .06);
        }
        function doors(s) {
            const y = ctx.ground.heightAt(x(s, 0), z(s, 0));
            glass(s - 1.12, s + 1.12, y - .2, y + 2.5, 2, .19);
        }
        function clerestory(start, end, sill, east) {
            const count = Math.round((end - start) / MODULE), w = (end - start) / count;
            const pane = (s, y, half, h, cap) => {
                const pt = (u, v) => [x(s + u * w, .04), sill + v * (top - sill), z(s + u * w, .04)];
                batch.quad(pt(-half, y), pt(half, y), pt(cap, h), pt(-cap, h), '#476570', 'darkglass');
            };
            for (let i = 1; i < count; i++) {
                const s = start + i * w;
                pane(s, .8, .06, .974, .45);
                // Two taller pointed lights above the east end of the balcony.
                if (east && i >= count - 2) {
                    pane(s, .01, .44, .43, .43);
                    pane(s, .43, .43, .56, .31);
                    pane(s, .56, .31, .662, .012);
                }
            }
        }
        function balcony(y, depth) {
            box(width / 2, y - .21, depth / 2, width, .21, depth);
            box(width / 2, y + .96, depth - .05, width, .07, .09);
            const count = Math.round(width / MODULE);
            for (let k = 0; k <= count; k++) box(k * width / count, y, depth - .05, .06, .96, .06);
        }
        return { width, top, bottom: p.minHeight, base: p.base, panels, glass, doors, balcony, clerestory };
    }

    const laser = face(LASER, 0, 1);
    laser.panels(arch, 0, laser.width, laser.bottom);
    face(LASER, 1, 2).panels(flute);
    face(LASER, 3, 6).panels(arch);
    face(LASER, 6, 7).panels(flute);

    // Building 3. Glazed courtyard screen, Denny Way balcony and projecting
    // central glazed bay. The steel canopy below has its own source outline.
    const south = face(SOUTH, 1, 2);
    // Keep the bend in the source wall, even though it is only 5 cm.
    for (const north of [face(SOUTH, 3, 4), face(SOUTH, 4, 0)]) {
        north.glass(0, north.width, north.bottom, north.top - .22, Math.round(north.width / MODULE));
        north.panels(arch, 0, north.width, north.bottom);
    }
    const third = south.width / 3, rail = south.top - 6.3;
    south.glass(third, 2 * third, south.bottom, south.top - .04, 9, .22);
    for (const start of [0, third * 2]) {
        south.panels(arch, start, start + third, rail);
        south.clerestory(start, start + third, rail, start > 0);
        south.glass(start + third * .2, start + third * .8, south.bottom, rail - .27, 5);
    }
    south.balcony(rail, 1.35);
    face(SOUTH, 0, 1).panels(flute);
    face(SOUTH, 2, 3).panels(flute);

    // Long east and west galleries. The narrow service ends use scallops.
    const east = face(TWO, 1, 2), west = face(FOUR, 4, 5);
    east.panels(arch, 0, parts.get(SOUTH).footprint[0][1] - parts.get(TWO).footprint[2][1], east.bottom);
    east.doors(east.width / 2);
    face(TWO, 0, 1).panels(flute);
    west.panels(arch, 0, west.width, west.bottom);
    west.doors(1.6);
    west.doors(west.width - 1.6);
    face(FOUR, 1, 2).panels(arch);
    face(FOUR, 0, 1).panels(flute);
    face(FOUR, 2, 3).panels(flute);

    // Taller galleries at the north entry with lower-level arcades.
    for (const [id, start, end] of [[ONE, 4, 0], [FIVE, 2, 7]]) {
        const side = face(id, start, end), y = side.base + 3.25;
        side.glass(0, side.width, side.bottom, y, 12);
        side.panels(arch, 0, side.width, y);
        side.balcony(y, .82);
        side.doors(side.width / 2);
        face(id, 0, 2).panels(flute);
    }
    face(ONE, 3, 4).panels(flute);
    face(FIVE, 7, 9).panels(flute);
    face(FIVE, 9, 0).panels(arch);
    arch.dispose();
    flute.dispose();
    ctx.add(batch.build('pacsci-panels'));
}

// One reusable unit-width panel facing local +z. Raised ribs have two
// sloping faces. The scalloped infill spans four facets across one bay.
function precast(arched) {
    const vertices = [], indices = [];
    function quad(a, b, c, d) {
        const i = vertices.length / 3;
        vertices.push(...a, ...b, ...c, ...d);
        indices.push(i, i + 1, i + 2, i, i + 2, i + 3);
    }
    if (arched) {
        function rib(x, y, u, v) {
            const a = [x, y, .175], b = [u, v, .175];
            quad([x - .055, y, 0], a, b, [u - .055, v, 0]);
            quad(a, [x + .055, y, 0], [u + .055, v, 0], b);
        }
        rib(0, 0, 0, .42);
        for (const s of [-1, 1]) {
            rib(0, .42, s * .13, .56);
            rib(s * .13, .56, s * .48, .69);
            rib(s * .48, .69, s * .34, .84);
            rib(s * .34, .84, 0, .965);
        }
        rib(0, .965, 0, 1);
    } else {
        const depth = x => .02 + .52 * x * x;
        for (let x = -.5; x < .5; x += .25) {
            const u = x + .25;
            quad([x, 0, depth(x)], [u, 0, depth(u)], [u, 1, depth(u)], [x, 1, depth(x)]);
        }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    return g;
}
