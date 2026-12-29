import { distPolyline } from '../kit.js';

// The two chain ways use the very same OSM points as the bollard furniture.
// The pale stone jackets fit over the stock dark cylinders. Leave full spans
// open wherever the chains intersect the mapped walks on the monument apron.
export function arcChains(ctx, batch) {
    const { ways, furniture } = ctx.data;
    const paths = ways.filter(w => ['w1186890185', 'w1479986588', 'w1479986589', 'w1479986590'].includes(w.id));
    const boundaries = ways.filter(w => ['w1458985313', 'w1458985314'].includes(w.id) && w.k === 'chain');
    const report = { ways: boundaries.map(w => w.id), bollards: 0, spans: 0, openings: [] };
    const seen = new Set();
    for (const w of boundaries) {
        const posts = w.pts.map(([x, z]) => {
            if (!furniture.bollard.some(([u, v]) => x === u && z === v)) return null;
            const y = ctx.streetGround.heightAt(x, z);
            const point = { x, y, z }, key = x + ',' + z;
            if (seen.has(key)) return point;
            seen.add(key);
            // Stock furniture can be clipped at the road edge. Retain a
            // single collision post at the exact source position either way.
            const post = ctx.colliders.find(c => c.prop && c.hw === c.r && c.x === x && c.z === z);
            if (post) post.r = post.hw = .16;
            else ctx.circle(x, z, .16, .97);
            batch.cyl(x, y, z, .18, .12, '#b9b1a3', 'stone', 8);
            batch.cyl(x, y + .12, z, .155, .69, '#d7d3c9', 'stone', 8, .83);
            batch.cyl(x, y + .81, z, .153, .15, '#e4ded0', 'stone', 8, .82);
            report.bollards++;
            return point;
        });
        for (let i = 1; i < posts.length; i++) {
            const a = posts[i - 1], b = posts[i];
            if (!a || !b) continue;
            const dx = b.x - a.x, dz = b.z - a.z, length = Math.hypot(dx, dz);
            if (length < .4) continue;
            const at = t => [a.x + dx * t, a.z + dz * t];
            const steps = Math.ceil(length / .15);
            const crossing = paths.find(path => {
                for (let k = 0; k <= steps; k++) {
                    if (distPolyline(...at(k / steps), path.pts).d < .55) return true;
                }
                return false;
            });
            if (crossing) {
                report.openings.push({ way: w.id, span: i, walk: crossing.id });
                continue;
            }
            // Dark inlay with pale diamonds, visible from the terrace. This
            // paints only the existing paving along the surveyed boundary.
            ctx.painter.line([at(0), at(1)], .95, '#655e57', 'slab');
            const [x, z] = at(.5), ux = dx / length, uz = dz / length;
            ctx.painter.poly([[x + .39 * ux, z + .39 * uz], [x - .34 * uz, z + .34 * ux],
                [x - .39 * ux, z - .39 * uz], [x + .34 * uz, z - .34 * ux]], '#e7dcc9', 'slab');
            const sag = Math.min(.36, .16 * length);
            const point = t => [a.x + dx * t, a.y + (b.y - a.y) * t + .79 - 4 * sag * t * (1 - t), a.z + dz * t];
            for (let j = 0; j < 5; j++) batch.rod(point(j / 5), point((j + 1) / 5), .022, '#393834', 'metal', 4);
            ctx.collider({ wall: true, ax: a.x, az: a.z, bx: b.x, bz: b.z, nx: -uz, nz: ux,
                y0a: a.y, y0b: b.y, y1a: a.y + .8, y1b: b.y + .8, x, z, r: length / 2 + .1 });
            report.spans++;
        }
    }
    return report;
}
