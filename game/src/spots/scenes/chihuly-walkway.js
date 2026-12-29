// The east face of the Galleries borders Art Plaza. The native fallback
// requires a successful opening before the walkway can replace its wall.
import * as THREE from '../../../vendor/three.module.min.js';
import { GeoBatch, rng } from '../kit.js';
import { declareInterior } from '../precip-shelter.js';
import { sourceRecord } from '../source-buildings.js';

export function galleryOpening(data) {
    const source = 'w329416198', gallery = data.buildings.find(b => b.id === source);
    const plaza = data.ways.find(w => w.id === 'w329416215').pts;
    // Find the long shared segment even if the ring order changes.
    const onPlaza = p => plaza.some(q => q[0] === p[0] && q[1] === p[1]);
    for (const [i, a] of gallery.poly.entries()) {
        const b = gallery.poly[(i + 1) % gallery.poly.length];
        if (Math.abs(a[1] - b[1]) < 40 || !onPlaza(a) || !onPlaza(b)) continue;
        return { source, a: a[1] < b[1] ? a : b, b: a[1] < b[1] ? b : a, foundation: true, relative: true, y1: 4.3 };
    }
    return null;
}

export function buildWalkway(ctx, opening, glassForms, gallery = null) {
    if (!opening || (!gallery && !opening.replacedTriangles)) return;
    const { a, b } = opening;
    const source = gallery || ctx.extras.buildings.sourceMembers.find(m => m.source === opening.source);
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const dx = (b[0] - a[0]) / length, dz = (b[1] - a[1]) / length;
    const wall = ctx.data.buildings.find(m => m.id === opening.source);
    const yaw = Math.atan2(dx, dz), y = gallery?.floor ?? sourceRecord(wall, 0, ctx.ground).datum;
    const at = (s, out) => [a[0] + dx * s + dz * out, a[1] + dz * s - dx * out];
    const batch = new GeoBatch(), r = rng(329416198);
    const box = (s, out, bottom, width, depth, height, colour, key = 'metal') => {
        const [x, z] = at(s, out);
        batch.box(x, y + bottom, z, depth, height, width, colour, key, yaw);
    };
    const mid = length / 2;
    // Backing and a continuous screen, including the foundation on sloping ground.
    if (!gallery) box(mid, .02, source.minHeight - y, length, .09, source.top - source.minHeight - .04, '#575b5b');
    // McNICHOLS average module 48 by 144 inches. Module count on this face,
    // growth, canopy depth and individual brackets are estimates.
    const panels = Math.round(length / 1.2192), pitch = length / panels;
    const greens = ['#354b29', '#566432', '#394b2e', '#627639', '#4c672f', '#283d28'];
    for (let i = 0; i < panels; i++) {
        const s = (i + .5) * pitch;
        const screenHeight = (gallery ? gallery.topAt(a[1] + dz * s) : source.top) - y - 4.35;
        const bottom = source.minHeight - y;
        box(s, .085, bottom, pitch - .014, .04, 1.97 - bottom, '#c2bdb5', 'concrete');
        box(s, .085, 1.992, pitch - .014, .04, 2.31, '#c6c2bb', 'concrete');
        box(s, .115, 4.3, pitch - .04, .08, screenHeight, '#2b3f2d');
        box(i * pitch, .16, 4.3, .045, .11, screenHeight, '#606362');
        for (let j = 0; j < 8; j++) {
            const [x, z] = at(s + .42 * (r() - .5), .24 + r() * .13);
            batch.sphere(x, y + 4.3 + (j + .5) * screenHeight / 8, z, .15 + r() * .11, .25 + r() * .24, .58 + r() * .22,
                greens[Math.floor(r() * greens.length)], 'plant', 5, 3);
        }
    }
    // Leave the plaza's north and south entrances open.
    const width = length - 7, reach = 3.95, spacing = width / 7;
    box(mid, reach / 2, 4.48, width, reach, .15, '#85888a');
    box(mid, reach, 4.42, width, .11, .24, '#30393d');
    for (let i = 1; i < 16; i++) box(mid, i * reach / 16, 4.41, width, .078, .07, '#96999b');
    for (let i = 0; i <= 14; i++) {
        const s = 3.5 + i * spacing / 2;
        box(s, reach / 2, 4.32, .095, reach, .16, '#43494a');
        if (i % 2 === 0) {
            const [x, z] = at(s, reach);
            const bottom = ctx.ground.heightAt(x, z) - y - .08;
            box(s, reach, bottom, .14, .14, 4.44 - bottom, '#656b6f');
            ctx.circle(x, z, .1, 4.44 - bottom);
        }
    }
    declareInterior(ctx, {
        poly: [at(3.5, 0), at(3.5, reach), at(length - 3.5, reach), at(length - 3.5, 0)],
        y0: source.minHeight, y1: y + 4.48, name: 'chihuly-walkway',
    });
    // Seven installations on one instance buffer. Each has a vertical core
    // and tiers of tinted glass which curve away from it.
    const colours = ['#cc2210', '#1254bc', '#1d986b', '#ffe100', '#b02578', '#a3ce17', '#cc611c'];
    const pieces = 24, { im } = glassForms(pieces * colours.length, colours, { seed: 44 });
    const matrix = new THREE.Matrix4(), q = new THREE.Quaternion(), rotation = new THREE.Quaternion(), size = new THREE.Vector3();
    const v = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), tint = new THREE.Color();
    for (const [i, colour] of colours.entries()) {
        const [x, z] = at(3.5 + (i + .5) * spacing, reach * .53);
        batch.cyl(x, y + 3.04, z, .035, 1.44, '#353434', 'metal', 6);
        for (let j = 0; j < pieces; j++) {
            const k = i * pieces + j, t = j / pieces, angle = j * 2.4;
            const radius = .08 + .42 * Math.sin(t * 2.5);
            const u = Math.cos(angle), w = Math.sin(angle);
            v.set(u, t * 2 - .75, w).normalize();
            q.setFromUnitVectors(up, v).multiply(rotation.setFromAxisAngle(up, angle + i));
            v.set(x + u * radius, y + 2.97 + t * .93, z + w * radius);
            im.setMatrixAt(k, matrix.compose(v, q, size.set(.82 + .22 * Math.sin(i), .6 + r() * .44, .84)));
            im.setColorAt(k, tint.set(colour).multiplyScalar(.6 + r() * .6));
        }
    }
    im.name = 'chihuly-walkway-glass';
    ctx.add(batch.build('chihuly-walkway'));
    ctx.add(im);
}
