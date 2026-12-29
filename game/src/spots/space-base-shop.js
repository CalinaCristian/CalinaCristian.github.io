// Approximation of the 2022 SpaceBase gallery. See research/tourist-seattle-review.md.
// Keep all furniture within the inaccessible ring, in the pavilion's existing batches.
import { NEEDLE as L, TAU, pol, Tris, sector, lathe } from './space-needle-frame.js';

const cream = '#f3e9d5', chrome = '#929896', ink = '#293338', brass = '#b8905b';
const glass = ['#008c96', '#de8730', '#a13f39', '#6e98bc', '#4b639a', '#84aa68', '#f3c450'];
const cloth = ['#233548', '#cb7457', '#47a8a8', '#e2c692', '#547383', '#913f46'];

// Two steel-framed display rounds with different stock. Dark rims give the
// shelves a thin edge without adding layers of transparent geometry.
function roundDisplay(b, x, z, vases) {
    const disc = (y, r, h, c, k = 'pInt') => b.cyl(x, y, z, r, h, c, k, 20);
    disc(.04, .59, .18, chrome, 'metal');
    disc(.22, .64, .46, cream);
    for (let i = 0; i < 4; ++i) {
        const a = TAU * i / 4;
        b.cyl(x + .623 * Math.cos(a), .68, z + .623 * Math.sin(a), .014, 1.64, ink, 'metal', 5);
    }
    for (let i = 0; i <= 4; ++i) {
        const y = .68 + .41 * i;
        disc(y, .645, .026, ink);
        if (i === 4) break;
        disc(y + .026, .627, .012, '#c4d9d8');
        const base = y + .038;
        for (let j = 0; j < 6; ++j) {
            const a = (j + .5) * TAU / 6, px = x + .403 * Math.cos(a), pz = z + .403 * Math.sin(a);
            if (vases) {
                const seed = i * 9 + j * 3, c = glass[seed % glass.length];
                const h = .19 + .038 * ((i + j) % 5), r = .083 + .014 * (j % 3);
                const neck = r * (.3 + .09 * (j % 4));
                const vase = lathe(new Tris(), [[.62*r,0],[r,.3*h],[.87*r,.59*h],[neck,.72*h],[neck,h],[0,h]], 8);
                for (let n = 0; n < vase.p.length; n += 3) {
                    vase.p[n] += px;
                    vase.p[n+1] += base;
                    vase.p[n+2] += pz;
                }
                vase.into(b, 'pInt', c);
            } else {
                const c = cloth[(i + j * 2) % cloth.length];
                for (let k = 0; k < 3 + ((j + i) % 3); ++k) {
                    b.box(px, base + k * .047, pz, .25 - .004 * k, .047, .29, k === 2 ? cream : c, 'pInt', Math.PI / 2 - a + .021 * k);
                }
            }
        }
    }
}

function modelTower(b, x, z) {
    const y = .96;
    b.cyl(x, .04, z, .57, y - .04, '#295668', 'pInt', 16);
    b.cyl(x, y, z, .59, .055, cream, 'pInt', 16);
    b.cyl(x, y + .055, z, .058, 2.19, chrome, 'metal', 8);
    for (const a of L.legAz) {
        const p = (r, h) => [x + r * Math.cos(a), y + h, z + r * Math.sin(a)];
        const waist = p(.09, 1.72);
        b.rod(p(.30, .055), waist, .038, cream, 'pInt', 6, .02);
        b.rod(waist, p(.23, 2.23), .02, cream, 'pInt', 6, .04);
    }
    for (const [h,r,d,c,k] of [[.47,.23,.08,ink,1],[.9,.21,.034,cream,1],[2.18,.13,.12,cream,2.3],
        [2.30,.30,.105,ink,.95],[2.405,.32,.025,cream,1],[2.43,.32,.1,'#d77841',.24],[2.53,.023,.27,ink,.3]]) {
        b.cyl(x, y+h, z, r, d, c, 'pInt', 16, k);
    }
}

// Lower island shelves are close to the perimeter outside the steel leg pairs.
function stockShelf(b, a, index) {
    const ca = Math.cos(a), sa = Math.sin(a);
    const box = (u, h, r, width, height, depth, colour) =>
        b.box(r*ca - u*sa, h, r*sa + u*ca, depth, height, width, colour, 'pInt', -a);
    const r = 15.55, top = index % 2 ? 3 : 4;
    box(0, .03, r, 2.32, .18, .81, ink);
    for (const u of [-1.12, 1.12]) box(u, .21, r, .06, top * .38, .7, '#cead76');
    for (let i = 0; i <= top; ++i) {
        const y = .21 + i * .38;
        box(0, y, r, 2.21, .038, .69, '#dfbc8d');
        if (i === top) break;
        for (let j = 0; j < 6; ++j) {
            const u = .355 * (j - 2.5);
            const c = cloth[(index + i + Math.floor(j / 2)) % cloth.length];
            box(u, y+.038, r, .30, .22 + .03*(j%2), .51, c);
        }
    }
}

export function spaceBaseShop(b) {
    const t = new Tris(), h = L.pavH;
    for (const [r, y, d, c, key] of [[12.7,h-.33,.31,cream,'pInt'],[12.74,h-.2,.12,'#ffcd83','glow'],
        [11.1,h-.35,.018,'#ffe3a0','glow'],[10.09,.03,.12,ink,'pInt']]) {
        sector(t, r-.21, r, 0, TAU, y, y+d, 48).into(b, key, c);
    }
    sector(t, 10.1, 17.6, 1.26, 1.88, .031, .041, 20).into(b, 'pInt', '#3d465d');
    b.cyl(-5.4, .032, 14.25, 1.90, .011, '#337982', 'pInt', 24);
    for (const a of L.elAz) {
        for (const [i, offset] of [-.29, .02, .32].entries()) {
            if (a + offset > 2 && a + offset < 2.40) continue; // the model's island
            stockShelf(b, a + offset, i + Math.round(a * 3));
        }
    }
    // The white supports and the dark metal plinths sit behind the two rounds.
    for (const x of [-1.95, 1.95]) {
        b.cyl(x, .9, 15.12, .38, h-.9, '#d5d0c4', 'pInt', 16);
        for (const y of [2.14,3.52]) b.cyl(x, y, 15.12, .39, .032, chrome, 'metal', 16);
        roundDisplay(b, x, 16.51, x > 0);
    }
    modelTower(b, -5.4, 14.26);
    // Curved wall displays behind the two supports. Recesses face the doorway.
    for (const i of [-5, -4, -1, 0, 1, 4, 5]) {
        const a = Math.PI / 2 + i * .155;
        b.box(...pol(10.12, a, .048), .26, 2.86, 1.5, cream, 'pInt', -a);
        b.box(...pol(10.26, a, .55), .02, 1.80, 1.34, '#a9865e', 'pInt', -a);
        for (let j = 0; j < 4; ++j) {
            const y = .55 + j * .45;
            b.box(...pol(10.41, a, y), .39, .035, 1.36, cream, 'pInt', -a);
            b.box(...pol(10.57, a, y + .397), .035, .029, 1.29, '#ffde97', 'glow', -a);
            for (let k = -2; k <= 2; ++k) {
                const c = glass[(i + 5 + 2*j + k + 2) % glass.length];
                b.box(...pol(10.42, a + k * .025, y + .035), .16, .21 + .04*(j%2), .17, c, 'pInt', -a);
            }
        }
    }
    // The projecting header is fixed to the central cabinet.
    b.box(0, 2.39, 10.36, 1.48, .36, .25, ink, 'pInt');
    b.cyl(0, .042, 11.5, .76, .86, cream, 'pInt', 20);
    b.cyl(0, .902, 11.5, .8, .055, brass, 'pInt', 20);
    b.box(0, .957, 11.48, .24, .1, .16, ink, 'pInt');
    b.box(0, 1.04, 11.48, .52, .31, .07, ink, 'pInt');
}
