import * as THREE from '../../../vendor/three.module.min.js';
import { canvas, canvasTexture, rng } from '../kit.js';

// Municipal engineering survey and photographs after restoration in
// game/research/tourist-north-review.md. Use the straight OSM crossing and
// sample the actual deck elevations, including any difference between banks.
export const podulMare = {
    matches: (way, outline) => way.id === 'w80943960' && outline?.id === 'w1447243273',
    deck: '#c6bab0', fascia: '#d9d3c5', soffit: '#98938b', material: 'stone',
    clearWidth: 4.09,
    pave(b, a, z, width, p) {
        // One continuous texture across the sampled deck, repeated every
        // 2.56 m along its length. The underside keeps its plain material.
        const u = a.s / 2.56, v = z.s / 2.56, h = width / 2.56;
        b.quad(p(a, 1, 0), p(z, 1, 0), p(z, -1, 0), p(a, -1, 0), '#ffffff', 'mare-setts',
            [u, h, v, h, v, 0, u, 0]);
    },
    paving() {
        const size = 256, c = canvas(size, size), g = c.getContext('2d'), r = rng(80943960);
        g.fillStyle = '#928a7c';
        g.fillRect(0, 0, size, size);
        // Bow the courses slightly, as in the photos of the restored deck.
        for (let j = 0; j < 24; j++) {
            const unit = size / 24, y = j * unit, arc = k => 7 * Math.cos(k * Math.PI / 12);
            g.setTransform(1, 0, (arc(j + 1) - arc(j)) / unit, 1, arc(j) + (j % 2) * unit / 2, y);
            for (let i = 0; i < 24; i++) {
                const x = i * unit + .45, w = unit - .7 - r() * .35;
                g.fillStyle = r.pick(['#cbc4b9', '#c0bbb5', '#d6cbbd', '#cdc6c0', '#bcb5ac']);
                g.fillRect(x, .4, w, unit - .8);
                if (i < 2 || i > 21) g.fillRect(x + (i < 2 ? size : -size), .4, w, unit - .8);
            }
        }
        return new THREE.MeshStandardMaterial({ map: canvasTexture(c, { repeat: true }), roughness: .93 });
    },
    railing(b, ctx, rail, samples, side) {
        const last = rail.length - 1, length = samples[last].s;
        const dx = rail[last][0] - rail[0][0], dz = rail[last][1] - rail[0][1];
        const yaw = Math.atan2(-dz, dx), { nx, nz } = samples[0];
        const stone = '#dfd9ca', cap = '#eee8da', shadow = '#beb7aa', iron = '#282c30';
        // The public side of the piers follows the collision line. All
        // ornament projects outwards, into the remainder of the footprint.
        function at(s, depth = .285) {
            const t = s / length, k = t * last, i = Math.min(last - 1, Math.floor(k));
            return [rail[0][0] + dx * t + nx * side * depth,
                samples[i].y + (samples[i + 1].y - samples[i].y) * (k - i),
                rail[0][1] + dz * t + nz * side * depth];
        }
        function run(a, z, h, height, depth, colour, key = 'stone') {
            const p = at(a), q = at(z), rise = q[1] - p[1];
            b.boxC((p[0] + q[0]) / 2, (p[1] + q[1]) / 2 + h, (p[2] + q[2]) / 2,
                Math.hypot(z - a, rise) + .008, height, depth, colour, key, yaw, 0, Math.atan2(rise, z - a));
        }
        // Centre the surveyed 11.8 m span on the mapped deck. The ramps
        // extend to the mapped banks. Bay counts and mouldings are estimates.
        const piers = [.32, length / 2 - 5.9, length / 2, length / 2 + 5.9, length - .32];
        for (let j = 0; j < piers.length; j++) {
            const s = piers[j], [x, y, z] = at(s), lamp = j === 1 || j === 3;
            const top = lamp ? 2.08 : 1.15, w = lamp ? .78 : .54;
            b.box(x, y - .07, z, w + .09, .26, .564, shadow, 'stone', yaw);
            b.box(x, y + .19, z, w, top - .38, .48, stone, 'stone', yaw);
            const [fx, , fz] = at(s, .032);
            b.box(fx, y + .31, fz, w - .21, top - .67, .032, shadow, 'stone', yaw);
            b.box(x, y + top - .19, z, w + .06, .11, .51, cap, 'stone', yaw);
            b.box(x, y + top - .08, z, w + .1, .1, .568, stone, 'stone', yaw);
            if (lamp) {
                const base = y + top;
                b.cyl(x, base, z, .24, .085, cap, 'stone', 8, .8);
                b.cyl(x, base + .08, z, .115, .13, iron, 'metal', 8, 1.4);
                b.sphere(x, base + .39, z, .178, .23, .178, '#fff0ca', 'glow', 10, 7);
                for (let k = 0; k < 4; k++) {
                    const a = yaw + Math.PI * k / 2, ux = Math.sin(a), uz = Math.cos(a);
                    const p = [x + ux * .19, base + .39, z + uz * .19];
                    for (const h of [.17, .61]) b.rod(p, [x + ux * .11, base + h, z + uz * .11], .021, iron, 'metal', 5);
                }
                b.cyl(x, base + .58, z, .16, .11, iron, 'metal', 8, .14);
                ctx.lampPoints.push({ x, z, y, h: top + .39, noPost: true });
            }
            if (j === 0) continue;
            const start = piers[j - 1], count = Math.round((s - start) / 1.07);
            const pitch = (s - start) / count;
            for (let i = 0; i < count; i++) {
                const a = start + i * pitch, end = a + pitch;
                run(a, end, .15, .33, .5, stone);
                run(a, end, .88, .19, .415, stone);
                run(a, end, 1.01, .08, .46, cap);
                if (i) {
                    const [px, py, pz] = at(a);
                    b.box(px, py + .28, pz, .235, .55, .38, stone, 'stone', yaw);
                }
                for (const h of [.43, .67]) run(a, end, h, .031, .038, iron, 'metal');
                for (const f of [.29, .5, .71]) {
                    const [px, py, pz] = at(a + f * pitch);
                    b.box(px, py + .3, pz, .031, .5, .035, iron, 'metal', yaw);
                }
            }
        }
    },
};
