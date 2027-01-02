// Arcul de Triumf. Local +Z is north, +X is west. See research/arcul-vault.md.
import * as THREE from '../../vendor/three.module.min.js';
import { ARC_SOURCE_PARTS } from '../landmark-arcul-source.js';
import { M } from './kit.js';

const STONE = '#e7dbc5', LIGHT = '#f1e7d4', BED = '#d3c4aa', CUT = '#af9f85', SHADE = '#827660';
const SPRING = 10.94, R = 4.68;
const NAMES = ['Cerna', 'Jiu-Olt', 'Dragoslave', 'Neajlov', 'Oituz', 'Mărăști',
    'Mărășești', 'Răzoare', 'Vrancea', 'Muncelu', 'Cosna', 'Budapesta'];

// A plaque faces +Z in its local frame. Keep the kit lettering in the same
// opaque stone batch, even where the back of the plaque follows the soffit.
function plaqueText(b, title, height, z, colour, width) {
    const n = new THREE.Vector3(0, 0, 1).transformDirection(b.frame).toArray();
    const point = p => new THREE.Vector3(...p).applyMatrix4(b.frame).toArray();
    const glyphs = { quad(a, c, d, e) { b.quad(point(a), point(c), point(d), point(e), colour, 'm', n); } };
    b.text.call(glyphs, title, 0, -height / 2, z, 0, Math.min(height, width * 7 / (title.length * 6)), colour, { d: 0 });
}

// Bevels and stone courses built directly in a vertical face. No coplanar
// overlay between adjacent blocks. The seam colour is the underlying stone.
function blocks(b, x, y, z, w, h, rows) {
    const p = (u, v) => [x + u, y + v, z];
    const tones = [STONE, '#dfd3bd', '#e3d6c1', '#eaddc7', '#ddcfb6', '#e3d9c5'];
    const pitch = h / rows;
    for (let i = 0; i < rows; i++) {
        const a = i * pitch + .012, c = (i + 1) * pitch - .012;
        for (let j = 0; j < 4; j++) {
            const l = Math.max(0, (j - (i % 2) * .5) / 3) * w + .01;
            const r = Math.min(1, (j + 1 - (i % 2) * .5) / 3) * w - .01;
            if (r > l) b.quad(p(l, a), p(r, a), p(r, c), p(l, c), tones[(5 * i + j * 2) % tones.length], 'm', [0, 0, z]);
        }
    }
}

function vault(b) {
    // The OSM boxes describe the collision envelope. Between the two returns
    // the intrados is curved. Its lowest central moulding reaches 15.20 m.
    b.archWall(11.16, 15, 8.08, [{ x: 0, w: R * 2, h: SPRING + R - 5 }], STONE, M(0, 5, 0));
    const at = (r, a, z) => [r * Math.cos(a), SPRING + r * Math.sin(a), z];
    for (let i = 0; i < 32; i++) {
        const a = i * Math.PI / 32, c = (i + 1) * Math.PI / 32, m = (a + c) / 2;
        const inward = [-Math.cos(m), -Math.sin(m), 0];
        for (const s of [-1, 1]) {
            const band = (lo, hi, z, colour) => b.quad(at(lo, a, s*z), at(hi, a, s*z),
                at(hi, c, s*z), at(lo, c, s*z), colour, 'm', [0, 0, s]);
            const lip = (r, z0, z1, dir, colour) => b.quad(at(r, a, s*z0), at(r, a, s*z1),
                at(r, c, s*z1), at(r, c, s*z0), colour, 'm', inward.map(k => dir * k));
            band(4.27, 4.55, 4.14, LIGHT);
            lip(4.27, 3.72, 4.14, 1, BED);
            // Back of the lip must face the passage. From inside, an
            // outward-facing cap leaves a crescent of sky behind the rim.
            b.quad(at(4.27, a, 3.72*s), at(R, a, 3.72*s), at(R, c, 3.72*s),
                at(4.27, c, 3.72*s), BED, 'm', [0, 0, -s]);
            band(4.55, 4.68, 4.14, CUT);
            band(4.68, 5.49, 4.14, [STONE, LIGHT, STONE, '#e3d6c0'][i % 4]);
            lip(5.49, 4.04, 4.14, -1, CUT);
            band(5.49, 5.59, 4.12, SHADE);
            const seam = a + .004;
            b.quad(at(4.68, a, 4.154*s), at(5.49, a, 4.154*s), at(5.49, seam, 4.154*s),
                at(4.68, seam, 4.154*s), CUT, 'm', [0, 0, s]);
            // Stepped longitudinal rails on either side of the cartouches.
            for (const [r, z0, z1, colour] of [[4.55, 1.62, 1.92, BED], [4.47, 1.92, 2.12, LIGHT], [4.58, 2.12, 2.62, STONE]]) {
                lip(r, z0, z1, 1, colour);
                for (const [z, sign] of [[z0, -1], [z1, 1]]) b.quad(at(r, a, z*s), at(r, c, z*s),
                    at(R, c, z*s), at(R, a, z*s), CUT, 'm', [0, 0, sign*s]);
            }
        }
    }
    // One crossing emblem after each name. The local axes are across the
    // opening (+/- Z), up toward the crown, and inward toward the visitor.
    for (let i = 0; i <= NAMES.length * 2; i++) {
        const a = i * Math.PI / (2 * NAMES.length), sign = i < NAMES.length ? 1 : -1;
        const axis = new THREE.Vector3(0, 0, sign);
        const normal = new THREE.Vector3(-Math.cos(a), -Math.sin(a), 0);
        b.push(new THREE.Matrix4().makeBasis(axis, normal.clone().cross(axis), normal).setPosition(...at(4.6, a, 0)));
        if (i % 2) {
            b.box(0, -.39, 0, 3.3, .78, .30, CUT);
            b.box(0, -.335, .14, 3.2, .67, .13, STONE);
            b.box(0, -.26, .21, 2.86, .52, .08, BED);
            plaqueText(b, NAMES[(i - 1) / 2], .31, .27, '#756449', 2.65);
        } else {
            for (const s of [-1, 1]) b.box(0, -.062, .11 + .03*s, 2.52, .124, .11, i % 4 ? LIGHT : BED, { rz: s * .124 });
            b.cyl(0, -.06, .20, .127, .14, .12, LIGHT, 8, { rx: Math.PI / 2 });
        }
        b.pop();
    }
}

// Low relief in the local XY face. The raised centre and faceted perimeter
// pick up light from opposite directions as the player circles a pier.
function lozenge(b, x, y, z, w, h, rz, colour) {
    b.push(M(x, y, z, 0, w, h, .08, 0, rz));
    b.geo(new THREE.OctahedronGeometry(.5), colour);
    b.pop();
}

function escutcheon(b) {
    // Framed royal arms above the inner entrances.
    b.box(0, 6.1, 0, 3.18, 3.85, .22, BED);
    b.box(0, 6.26, .13, 2.87, 3.52, .12, CUT);
    b.box(0, 6.48, .2, 2.57, 3.1, .14, STONE);
    b.box(0, 6.93, .32, 1.4, 1.84, .23, BED);
    lozenge(b, 0, 6.97, .45, 1.4, .94, 0, BED);
    for (const s of [-1, 1]) {
        for (let j = 0; j < 3; j++) {
            lozenge(b, .86*s, 7.25 + .42*j, .41, .5, 1, .39*s, LIGHT);
            lozenge(b, .31*s, 7.45 + .38*j, .51, .48, .6, -.25*s, LIGHT);
        }
        b.box(s*.92, 8.5, .32, .38, .34, .2, LIGHT, { rz: -.33*s });
    }
    crown(b, 0, 8.82, .43);
    b.box(0, 9.67, .22, 3.08, .16, .42, LIGHT);
}

function crown(b, x, y, z) {
    b.box(x, y, z, 1, .15, .24, CUT);
    for (const j of [-1, 0, 1]) lozenge(b, x + j * .3, y + .3, z + .126, .43, .65, -.24*j, LIGHT);
    b.box(x, y + .55, z + .11, .08, .26, .1, LIGHT);
    b.box(x, y + .66, z + .12, .23, .08, .11, STONE);
}

function medal(b, x, south) {
    const y = 14.95;
    b.box(x, y - 1.45, 4.74, 2.46, 2.84, .28, CUT);
    b.box(x, y - 1.35, 4.89, 2.34, 2.65, .16, STONE);
    for (const dy of [-1.39, 1.16]) b.box(x, y + dy, 5.02, 2.54, .18, .33, LIGHT);
    for (const [r, z, col] of [[1.09, 5, BED], [1.02, 5.09, LIGHT], [.91, 5.16, south ? '#887355' : CUT]])
        b.cyl(x, y - .08, z, r, r, .16, col, 28, { rx: Math.PI / 2 });
    if (south) {
        // Profiles in the bronze roundels. Outline inferred from elevation.
        const shape = new THREE.Shape();
        const sign = x > 0 ? 1 : -1;
        const points = [[-.56,-.54],[-.21,-.33],[-.27,-.12],[-.45,.10],[-.42,.44],[-.26,.62],
            [.07,.66],[.32,.5],[.34,.25],[.47,.02],[.35,-.02],[.32,-.24],[.11,-.26],[.18,-.4],[.46,-.56],[0,-.72]];
        points.forEach(([u,v], i) => shape[i ? 'lineTo' : 'moveTo'](u * sign, v));
        shape.closePath();
        b.geo(new THREE.ExtrudeGeometry(shape, { depth: .08, bevelEnabled: false }), '#b39b74', M(x, y, 5.235));
    } else {
        for (let i = 0; i < 12; i++) {
            const a = i * Math.PI / 6;
            lozenge(b, x + .66 * Math.sin(a), y + .66 * Math.cos(a), 5.26, .23, .49, -a + .64, LIGHT);
        }
        lozenge(b, x, y, 5.29, .64, 1.21, 0, LIGHT);
        for (const s of [-1, 1]) lozenge(b, x + .34*s, y + .12, 5.28, .35, .72, -.47*s, STONE);
    }
    b.box(x, y + 1.38, 4.89, 1.14, 1, .28, BED);
    crown(b, x, y + 1.49, 5.06);
}

function wing(b, x, dir) {
    b.box(x, 20.36, 4.47, 3.56, 2.06, .22, CUT);
    b.box(x, 20.46, 4.59, 3.32, 1.87, .09, BED);
    const pivot = x - .78*dir;
    for (let j = 0; j < 5; j++) {
        const tilt = .48 - .22*j;
        lozenge(b, x + .32*dir, 21.34 + tilt*.91, 4.7 + j*.021, 2.55, .34, dir*tilt, j % 2 ? LIGHT : STONE);
    }
    b.cyl(pivot, 21.69, 4.78, .21, .23, .18, LIGHT, 10, {rx: Math.PI / 2});
    lozenge(b, pivot, 21.13, 4.86, .57, 1.17, -.61*dir, LIGHT);
    lozenge(b, pivot + dir*.68, 20.92, 4.91, 1.98, .37, -.32*dir, STONE);
}

function longFace(b, s) {
    // Mortar beds and lower stone courses on the main piers. Raw quads
    // take world axes, including the sign of the exposed face.
    for (const x of [-9.3, 9.3]) blocks(b, x - 1.97, 5, 4.64*s, 3.94, 13.82, 19);
    blocks(b, -5.48, 16.64, 4.07*s, 10.96, 1.14, 2);
    b.push(M(0, 0, 0, s < 0 ? Math.PI : 0));
    for (const sign of [-1, 1]) {
        const x = sign*9.3;
        b.box(x, 5, 4.44, 5.97, 14.65, .36, CUT);
        for (const dx of [-2.55, 2.55]) {
            b.box(x + dx, 5, 4.63, 1.04, 14.65, .36, STONE);
            b.box(x + dx*.839, 5, 4.8, .15, 14.28, .16, LIGHT);
        }
        b.box(x, 18.99, 4.59, 4.48, .66, .36, LIGHT);
        b.box(x, 6.15, 4.69, 2.3, .97, .15, BED);
        for (const d of [-.63, 0, .63]) lozenge(b, x + d, 6.63, 4.79, .58, .67, .3, LIGHT);
        const base = 9.01*sign;
        b.box(base, 1.42, 4.32, 6.67, .55, .58, BED);
        b.box(base, 2.11, 4.38, 6.69, .31, .52, CUT);
        b.box(base, 2.42, 4.42, 6.61, .33, .65, LIGHT);
        b.box(base, 2.75, 4.47, 6.56, 1.75, .6, STONE);
        b.box(base, 2.96, 4.8, 5.91, 1.35, .09, CUT);
        b.box(base, 3.05, 4.87, 5.72, 1.17, .08, BED);
        for (const dx of [-2.58, 2.58]) {
            b.cyl(base+dx, 1.81, 4.68, .41, .42, .2, CUT, 16, { rx: Math.PI / 2 });
            b.cyl(base+dx, 1.93, 4.82, .29, .28, .17, LIGHT, 12, { rx: Math.PI / 2 });
        }
        b.box(x, 4.5, 4.44, 6.1, .61, .62, LIGHT);
        b.box(x, 5.11, 4.82, 6, .32, .18, BED);
        b.box(sign*5.94, 5, 4.42, .92, 14.42, .25, BED);
        b.box(sign*5.43, 5, 4.22, .15, 5.98, .35, LIGHT);
        b.box(sign*4.9, 1.3, 3.06, .56, 3.7, 2.32, STONE);
        b.box(sign*4.96, 1.3, 4.24, 1.34, 3.7, .22, BED);
        b.box(sign*4.64, 5, 3.93, .73, SPRING-5, .42, STONE);
        b.box(sign*4.42, 5, 4, .3, SPRING-5, .32, LIGHT);
        // Small inset reliefs occupy the triangular spandrels.
        const u = sign*4.41;
        b.box(u, 15.38, 4.062, 1.87, 1.93, .064, CUT);
        b.cyl(u, 16.27, 4.114, .73, .69, .1, BED, 16, { rx: Math.PI / 2 });
        for (let j = 0; j < 8; j++) {
            const a = j*Math.PI/4;
            lozenge(b, u+.36*Math.sin(a), 16.32+.36*Math.cos(a), 4.17, .25, .58, -a+.35, LIGHT);
        }
        b.box(sign*5.41, 11, 4.065, .2, 6.87, .13, CUT);
        medal(b, x, s < 0);
        wing(b, sign*9.58, sign*s);
        for (let i = 0; i < 6; i++) b.box(1.77*sign + i*1.81*sign, 22.99, 4.7, .61, .56, .71, STONE);
    }
    b.box(0, 17.32, 4.074, 10.88, .17, .112, CUT);
    b.box(0, 17.49, 4.21, 11.36, .55, .36, BED);
    b.box(0, 18.04, 4.32, 11.36, .52, .56, LIGHT);
    b.box(0, 18.56, 4.32, 11.36, 1.09, .51, BED);
    b.box(0, 19.65, 4.52, 24.52, .59, .77, LIGHT);
    b.box(0, 20.24, 4.37, 24.38, 2.36, .27, STONE);
    b.box(0, 20.39, 4.51, 14.58, 2, .13, BED);
    b.box(0, 22.99, 4.7, .61, .56, .71, STONE);
    b.pop();
}

// Through each abutment there is a level walk at grade. The doors to the
// stairs are on the returns, never across the walk.
function endFace(b, s) {
    b.push(M(0, 0, 0, s*Math.PI/2));
    for (const d of [-1, 1]) {
        b.box(d*1.52, 1.3, 12.28, .7, 3.7, .37, STONE);
        b.box(d*1.52, 3.73, 12.5, .56, 1.17, .13, BED);
        lozenge(b, d*1.52, 4.3, 12.59, .43, .97, 0, LIGHT);
        b.box(d*3.96, 5, 12.24, .62, 14.6, .42, STONE);
        b.box(d*3.45, 5, 12.3, .21, 14.6, .23, LIGHT);
        b.box(d*2.09, 7.14, 12.34, .48, 11.15, .34, BED);
        // Stepped returns at the main arch.
        b.box(d*1.92, 1.3, 4.8, .39, 3.7, .43, STONE);
        b.box(d*1.92, 4.7, 4.72, .55, .65, .53, LIGHT);
        b.box(d*1.66, 1.3, 4.92, .18, 3.76, .38, LIGHT);
    }
    b.box(0, 5, 12.38, 3.72, 2, .4, STONE);
    b.box(0, 5, 12.59, 3.72, .27, .17, LIGHT);
    b.box(0, 7, 12.3, 3.7, 11.29, .22, CUT);
    b.box(0, 7.1, 12.43, 3.56, 8.32, .13, LIGHT);
    b.box(0, 15.41, 12.51, 3.82, .23, .18, BED);
    b.box(0, 15.64, 12.39, 3.68, 2.65, .14, STONE);
    for (const x of [-1, 0, 1]) {
        b.box(x, 16.18, 12.5, .6, 1.55, .11, SHADE);
        for (let j = 0; j < 4; j++) lozenge(b, x, 16.4 + .34*j, 12.57, .43, .41, 0, STONE);
    }
    // The long proclamations are represented at the scale of carved lines.
    for (let j = 0; j < 35; j++) {
        const line = j % 9 === 0 ? 1.88 : 3.14 - (j % 5)*.059;
        b.box(0, 7.62 + .208*j, 12.51, line, .044, .04, '#b9ae99');
    }
    b.box(0, 19.65, 12.22, 9.25, .59, .43, LIGHT);
    b.box(0, 20.35, 12.22, 7.69, 2.08, .26, BED);
    for (let i = -2; i <= 2; i++) b.box(i*1.8, 22.99, 12.45, .63, .56, .68, STONE);
    b.pop();
    b.push(M(0, 0, 0, -s*Math.PI/2));
    b.box(0, 5, -4.73, 4.21, .32, .66, LIGHT);
    b.box(0, 5.32, -4.73, 4.53, .25, .45, BED);
    b.push(M(0, 0, -R));
    escutcheon(b);
    b.pop();
    b.pop();
}

// Inlaid bands within the mapped central paving. Use the same mesh as
// the adjacent stone and leave the 10 cm steps to the side walks visible.
function paving(b) {
    const tile = (x, z, w, d, y, colour, diamond = false) => {
        const p = [[-w, -d], [w, -d], [w, d], [-w, d]].map(([u, v]) =>
            diamond ? [x + (u-v)/2, y, z + (u+v)/2] : [x+u, y, z+v]);
        b.quad(...p, colour, 'm', [0, 1, 0]);
    };
    tile(0, 0, 4.3, 4.56, .024, '#696461');
    for (const s of [-1, 1]) {
        tile(4.13*s, 0, .14, 4.56, .033, STONE);
        const z = 2.32*s;
        tile(0, z, 3.24, 1.34, .033, STONE);
        tile(0, z, 2.84, .94, .042, '#565557');
        for (const x of [-1.84, 0, 1.84]) tile(x, z, .85, .85, .051, LIGHT, true);
    }
}

export function archStone(b) {
    paving(b);
    for (const part of ARC_SOURCE_PARTS) {
        if (!part.minimum || part.minimum === 19 || (part.minimum === 5 && part.height === 19)) continue;
        b.prism(part.ring, part.minimum, part.height, part.minimum < 5 ? BED : STONE,
            { bottom: part.minimum === 5 || part.minimum >= 20 });
    }
    vault(b);
    for (const s of [-1, 1]) {
        longFace(b, s);
        endFace(b, s);
    }
    // Continuous neck, dentils, projecting cornice, and set-back stair cap.
    b.box(0, 22.6, 0, 24.76, .39, 9.44, LIGHT);
    b.box(0, 22.99, 0, 24.67, .59, 9.07, SHADE);
    b.box(0, 23.55, 0, 25.22, .23, 9.66, BED);
    b.box(0, 23.78, 0, 25.77, .22, 10.11, LIGHT);
    b.box(0, 24.5, 0, 23.62, 1.35, 8.46, STONE);
    b.box(0, 25.85, 0, 23.82, .19, 8.5, LIGHT);
    b.box(0, 26.91, 0, 16.84, .09, 4.74, LIGHT);
    for (const s of [-1, 1]) {
        b.box(0, 26.04, 3.14*s, 15.65, .43, 1.88, STONE);
        for (let i = -4; i <= 4; i++) b.box(1.22*i, 26.46, 2.31*s, .96, .28, .27, '#655e52');
        for (let i = -2; i <= 2; i++) {
            b.box(i*3.7, 25.57, 4.14*s, .68, 1.14, .69, LIGHT);
            b.box(i*3.7, 25.48, 4.25*s, .72, .22, .69, CUT);
        }
    }
}
