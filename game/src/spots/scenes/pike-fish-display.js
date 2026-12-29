// Pike Place Fish Market, OSM n2397497121. Visual references only, no copied images or prices.
// Market ice bins and vendor display with whole salmon and handwritten cards
// https://www.pikeplacemarket.org/early-bird-perks-at-pike-place-market/
// https://www.pikeplacefish.com/
// https://pikeplacefish.goldbelly.com/wild-pacific-king-salmon-whole
// https://komonews.com/seattle-refined/gallery/whats-next-for-the-pike-place-fish-market?photo=1
// Marine-phase colours, spot patterns and relative size
// https://www.fisheries.noaa.gov/species/chinook-salmon
// https://www.fisheries.noaa.gov/species/sockeye-salmon
// The day's selection, layout, type, angle of the ice and work lights are estimates.
import * as THREE from '../../../vendor/three.module.min.js';
import { canvas, canvasTexture, M, rng } from '../kit.js';

const SIZE = 1024, WIDTH = 3.2, DEPTH = 1.04, RISE = 0.215, HEIGHT = 0.975;
const KINDS = ['KING', 'SOCKEYE'];
const rect = (x, y, w, h) => [x, SIZE-y-h, x+w, SIZE-y-h, x+w, SIZE-y, x, SIZE-y].map(v => v / SIZE);

// Local +z is the customer side. Reuse the placement for the contact shading
// and actual bodies. The eye on the +x flank faces out of the bed.
export function fishRow(kind) {
    const r = rng(166 + kind);
    return Array.from({ length: 11 }, (_, i) => ({
        u: (i - 5) * 0.262 + r.range(-0.009, 0.009),
        v: 0.04 + (i % 2 ? 0.041 : -0.025) + r.range(-0.018, 0.018),
        angle: 0.28 + 0.095 * Math.sin(i * 0.94 + kind) + r.range(-0.035, 0.035),
        roll: 1.49 + r.range(-0.085, 0.085),
        scale: kind ? r.range(0.76, 0.89) : r.range(0.94, 1.065),
    }));
}

function skin(g, kind) {
    const r = rng(83 + kind);
    g.save(); g.translate(0, 256 * kind);
    const grad = g.createLinearGradient(0, 0, 0, 256);
    for (const [p, col] of [[0, '#15282e'], [0.16, kind ? '#23435a' : '#224a4a'], [0.29, '#4b7580'],
        [0.41, '#91a9b5'], [0.52, '#e6eced'], [0.62, '#b9cad1'], [0.75, '#e2d6d0'], [0.91, '#fff9ec'], [1, '#c7c6bf']]) grad.addColorStop(p, col);
    g.fillStyle = grad; g.fillRect(0, 0, SIZE, 256);
    // Scales stagger and catch different amounts of light across each row.
    for (let j = 0; j < 31; j++) for (let i = 0; i < 101; i++) {
        const x = 172 + i * 8.4 + (j % 2) * 4.2, y = j * 7 + r.range(-0.7, 0.7);
        g.fillStyle = r() < 0.52 ? 'rgba(255,255,245,.16)' : 'rgba(15,44,55,.15)';
        g.beginPath(); g.ellipse(x, y, 3.9, 3.8, 0, -1.25, 1.25); g.fill();
    }
    g.strokeStyle = '#4b657488'; g.lineWidth = 2; g.beginPath(); g.moveTo(168, 121); g.quadraticCurveTo(520, 108, 1016, 130); g.stroke();
    g.fillStyle = '#101e27c0';
    for (let i = 0; i < (kind ? 130 : 85); i++) {
        const size = kind ? r.range(0.7, 1.5) : r.range(1.6, 4.8);
        g.beginPath(); g.ellipse(r.range(158, 1008), r.range(16, 85), size, size * 1.3, r(), 0, Math.PI * 2); g.fill();
    }
    // A darker operculum, fine rose edge and a lower jaw, both sides.
    g.beginPath(); g.moveTo(0, 0); g.lineTo(137, 0); g.bezierCurveTo(220, 62, 226, 174, 122, 235); g.lineTo(0, 256); g.closePath();
    g.fillStyle = '#19303865'; g.fill();
    for (const [offset, col, width] of [[0, '#172d36', 8], [7, '#b67f71', 4], [-7, '#d5dbce', 4]]) {
        g.strokeStyle = col; g.lineWidth = width;
        g.beginPath(); g.moveTo(147 + offset, 21); g.bezierCurveTo(214 + offset, 74, 211 + offset, 176, 131 + offset, 223); g.stroke();
    }
    g.lineWidth = 9; g.strokeStyle = '#152029'; g.beginPath(); g.moveTo(8, 135); g.quadraticCurveTo(67, 179, 139, 171); g.stroke();
    g.lineWidth = 3; g.strokeStyle = '#fff6e3'; g.beginPath(); g.moveTo(11, 146); g.quadraticCurveTo(70, 191, 127, 181); g.stroke();
    g.restore();
}

function iceAndCard(g, kind) {
    const r = rng(931 + kind);
    g.save(); g.translate(kind * 512, 512);
    g.fillStyle = '#d2e4ec'; g.fillRect(0, 0, 512, 188);
    g.save(); g.beginPath(); g.rect(0, 0, 512, 188); g.clip();
    for (let i = 0; i < 2200; i++) {
        const x = r() * 512, y = r() * 188, s = r.range(2, 9);
        g.fillStyle = r.pick(['#fbffff', '#e6f4f5', '#ffffff', '#b1cedb', '#c3d9e6']);
        g.beginPath(); g.moveTo(x - s, y); g.lineTo(x, y - s * 0.68); g.lineTo(x + s * 0.6, y); g.lineTo(x + r() * s, y + s); g.fill();
    }
    g.translate(256, 94); g.scale(496 / WIDTH, 172 / DEPTH);
    for (const f of fishRow(kind)) {
        g.save(); g.translate(f.u, f.v); g.rotate(-f.angle); g.scale(0.165 * f.scale, 0.49 * f.scale);
        const shadow = g.createRadialGradient(0, -0.06, 0.1, 0, -0.06, 1);
        shadow.addColorStop(0, '#102b3aeb'); shadow.addColorStop(0.64, '#19384bb0'); shadow.addColorStop(1, '#44697400');
        g.fillStyle = shadow; g.fillRect(-1, -1.06, 2, 2); g.restore();
    }
    g.restore();
    g.translate(12, 205);
    g.fillStyle = '#fff8da'; g.fillRect(0, 0, 488, 224);
    g.strokeStyle = '#841b21'; g.lineWidth = 7; g.strokeRect(9, 9, 470, 206);
    g.textAlign = 'center'; g.fillStyle = '#ac2024'; g.font = 'italic 900 47px Arial';
    g.fillText('WILD  ' + KINDS[kind], 244, 72, 425);
    g.fillStyle = '#182127'; g.font = '900 96px Arial'; g.fillText('SALMON', 244, 174, 433);
    g.restore();
}

/** One mipmapped sheet for all fish, crushed ice, contact shading and both card faces. */
export function fishAtlas() {
    const c = canvas(SIZE, SIZE), g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, SIZE, SIZE);
    for (const kind of [0, 1]) { skin(g, kind); iceAndCard(g, kind); }
    return canvasTexture(c);
}

/** Add the whole static display to the wrapping-counter batch. */
export function fishDisplay(b, stalls, kit) {
    const chip = new THREE.OctahedronGeometry(1);
    chip.deleteAttribute('uv');
    stalls.forEach((st, k) => {
        const kind = k % 2, r = rng(102 + k);
        const frame = M(st.x, st.y + HEIGHT, st.z, RISE, st.yaw);
        const place = (...args) => M(...args).premultiply(frame);
        const at = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(frame).toArray();
        const U = WIDTH / 2, V = DEPTH / 2;
        b.quad(at(-U, 0, V), at(U, 0, V), at(U, 0, -V), at(-U, 0, -V), '#ffffff', 'fish', rect(kind * 512 + 8, 520, 496, 172));
        // Recessed tray and folded stainless-steel edges.
        b.boxC(st.x, st.y + 0.81, st.z, WIDTH + 0.05, 0.26, DEPTH, '#818f94', 'steel', st.yaw, RISE);
        for (const side of [-1, 1]) {
            const [x,y,z] = at(0, -0.045, side * V);
            b.boxC(x, y, z, WIDTH + 0.08, 0.13, 0.032, '#b3bfc2', 'steel', st.yaw, RISE);
            b.rod(at(-U, 0.02, side * V), at(U, 0.02, side * V), 0.014, '#e0e4db', 'steel', 6);
            const [a,h,c] = at(side * (U + 0.018), -0.04, 0);
            b.boxC(a, h, c, 0.035, 0.12, DEPTH + 0.024, '#b9c4c9', 'steel', st.yaw, RISE);
        }
        for (const f of fishRow(kind)) {
            b.add(kind ? kit.sockeye : kit.whole, 'fish', place(f.u, 0.044 * f.scale, f.v, 0, f.angle, f.roll, f.scale, f.scale, f.scale));
        }
        // Large fragments break the silhouette at both edges. Smaller facets
        // and the fish contact shadows are already baked into the ice.
        for (let i = 0; i < 180; i++) {
            const z = (i % 2 ? 1 : -1) * r.range(0.409, 0.505);
            b.add(chip, 'fish', place(r.range(-1.56, 1.56), 0.007, z, r(), r() * Math.PI, 0, r.range(0.012, 0.042), r.range(0.012, 0.035), r.range(0.017, 0.04)),
                r.pick(['#f4fcff', '#c4dce8', '#ffffff', '#daeaf0']));
        }
        const uv = rect(kind * 512 + 12, 717, 488, 224);
        // Keep cards at the rear, clear of heads and the catcher's sightline.
        for (const u of [-1.04, 1.04]) {
            const p = at(u, 0.0, -0.45);
            b.rod(p, at(u, 0.136, -0.45), 0.005, '#29292a', 'steel', 5);
            for (const side of [-1, 1]) {
                const z = -0.45 + side * 0.005, w = 0.207 * side;
                b.quad(at(u-w, 0.135, z), at(u+w, 0.135, z), at(u+w, 0.325, z), at(u-w, 0.325, z), '#ffffff', 'fish', uv);
            }
        }
        // Jack's pendant row already lights the tray. A second fixture
        // here would put its suspension cable through the shop name.
        if (st.pendants) return;
        // Warm work strip under the arcade roof, hanging off its frame.
        const bar = (u, y) => [st.x + Math.cos(st.yaw) * u, st.y + y, st.z - Math.sin(st.yaw) * u];
        for (const u of [-1.05, 1.05]) b.rod(bar(u, 2.64), bar(u, 3.49), 0.009, '#413e38', 'steel', 4);
        b.boxC(st.x, st.y + 2.65, st.z, 2.62, 0.08, 0.21, '#52605a', 'steel', st.yaw);
        b.boxC(st.x, st.y + 2.60, st.z, 2.56, 0.032, 0.18, '#ffefce', 'glow', st.yaw);
    });
    chip.dispose();
}
