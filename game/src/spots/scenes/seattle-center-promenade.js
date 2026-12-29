// The Chihuly garden side carries the glazed cantilever over the promenade.
// See research/seattle-center-promenade.md for the views and estimates.
import * as THREE from '../../../vendor/three.module.min.js';
import { GeoBatch, distPolyline, lerp } from '../kit.js';
import { sourceRecord } from '../source-buildings.js';

const ID = 'w394260008';

// Both edges of this particular canopy progress west to east.
function edgeZ(edge, x) {
    const i = edge.findIndex(p => p[0] >= x);
    const [x0, z0] = edge[i - 1], [x1, z1] = edge[i];
    return lerp(z0, z1, (x - x0) / (x1 - x0));
}

export function promenadeCanopy(ctx, posts) {
    const roof = ctx.data.buildings.find(b => b.id === ID), ring = roof?.poly;
    if (ctx.skipBuildings.has(ID) || roof?.k !== 'roof' || roof.mat !== 'glass' || roof.layer !== 1 ||
        roof.part || roof.holes?.length || roof.h !== 4.3 || ring?.length !== 21) return null;
    const north = [ring[0], ...ring.slice(9).reverse()], south = ring.slice(1, 9);
    const west = north[0][0], east = north.at(-1)[0];
    if (west !== -102.9 || east !== -40.8 || south[0][0] !== west || south.at(-1)[0] !== east ||
        [north, south].some(edge => edge.some(([x], i) => i && x <= edge[i - 1][0]))) return null;

    const { datum, height } = sourceRecord(roof, 0, ctx.ground), y = datum + height;
    const b = new GeoBatch(), steel = '#475358';
    const glass = new THREE.MeshStandardMaterial({ color: '#c1dfe3', transparent: true,
        opacity: .78, roughness: .44, metalness: .03, side: THREE.DoubleSide, depthWrite: false });
    glass.forceSinglePass = true;
    b.flat(ring, y, '#ffffff', 'canopyGlass');
    // A continuous beam follows the change of direction above the entrance.
    const beam = north.map(([x, z]) => [x, z + .08]).concat(north.map(([x, z]) => [x, z + .28]).reverse());
    b.prism(beam, y - .30, y - .09, steel, 'metal');

    // The two pedestrian area boundaries trace the beam itself. Check the
    // actual walking lines, particularly the crossing to the garden entrance.
    const walks = ctx.data.ways.filter(w => w.id.startsWith('w') && w.area !== 'yes' &&
        (w.k === 'footway' || w.k === 'pedestrian' || w.k === 'path'));
    const bays = 12, panels = 3 * bays, pitch = (east - west) / panels;
    for (let i = 0; i < panels; i++) {
        const x = west + (i + .5) * pitch, front = edgeZ(south, x), back = edgeZ(north, x);
        b.box(x, y - .09, (front + back) / 2 - .04, .069, .09, front - back - .15, steel, 'metal');
        b.box(x, y - .058, front - .075, .115, .058, .113, '#adb7ba', 'metal');
        if (i % 3 !== 1) continue;
        const z = back + .18, foot = ctx.ground.heightAt(x, z), h = y - .30 - foot;
        if (h < 2.35 || walks.some(w => distPolyline(x, z, w.pts).d < 2) ||
            posts.some(p => Math.hypot(x - p.x, z - p.z) < 1.2)) continue;
        posts.push({ x, z });
        b.box(x, foot - .05, z, .155, h + .05, .155, '#647176', 'metal');
        ctx.circle(x, z, .11, h, { source: ID, post: true });
    }
    const group = b.build('glass-canopy-' + ID, { castShadow: false, matOverrides: { canopyGlass: glass } });
    group.userData.sourceId = ID;
    ctx.skipBuildings.add(ID);
    ctx.add(group);
    return [...ring, ring[0]];
}
