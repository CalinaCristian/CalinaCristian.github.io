// The west edge of the Radisson garden. Photos and estimated dimensions in
// research/cismigiu-radisson.md. The last edge is shared with the tall hotel.
import { DoubleSide } from '../../../vendor/three.module.min.js';
import { GeoBatch, mat } from '../kit.js';
import { sourceRecord } from '../source-buildings.js';

const ID = 'w1227791189';
const outline = [[140.7,-455],[142.6,-455.2],[144.6,-455],[146.5,-454.1],
    [148.3,-452.9],[149.9,-451.2],[151,-449.5],[151.9,-447.8],[152.3,-445.6],
    [152.1,-443.7],[151.5,-441.8],[150.6,-439.8],[148.9,-438.2],[146.9,-437]];
const EAVES = 3.2, TOP = 5.65, FRAME = '#4c5756';

export function prepareRadissonCourt(ctx) {
    if (ctx.data.id !== 'cismigiu' || ctx.skipBuildings.has(ID)) return;
    const b = ctx.data.buildings.find(o => o.id === ID);
    if (!b || b.k !== 'hotel' || b.h != null || b.lv != null || b.minH != null || b.minLv != null ||
        b.estimatedHeight != null || b.estimatedRoof || b.reviewedFloors != null || b.part || b.hasParts ||
        b.holes?.length || b.roof || b.roofTags || b.roofH != null || b.c || b.mat || b.shop || b.amenity ||
        JSON.stringify(b.poly) !== JSON.stringify(outline)) return;
    // The hotel fills the straight side. If they no longer meet, defer to
    // the ordinary source renderer rather than leaving the lantern open.
    const hotel = ctx.data.buildings.find(o => o.id === 'w162494269');
    const last = b.poly[b.poly.length - 1], first = b.poly[0];
    if (!hotel || ctx.skipBuildings.has(hotel.id) || !hotel.poly.some(([x,z], i, ring) => {
        const [nx,nz] = ring[(i + 1) % ring.length];
        return x === last[0] && z === last[1] && nx === first[0] && nz === first[1];
    })) return;

    ctx.skipBuildings.add(ID);
    ctx.exclude.push(b.poly);
    // The backdrop settles the ground and renders the entire hotel wall,
    // including the area above this one-storey attachment.
    return () => {
        const {datum, bottom} = sourceRecord(b, 0, ctx.ground);
        const batch = new GeoBatch();
        gardenGlazing(batch, b.poly, datum, bottom);
        const pool = ctx.data.areas?.find(a => a.id === 'w161118148');
        const garden = pool?.leisure === 'swimming_pool' && !pool.holes?.length &&
            pool.poly?.length === 29 && pool.poly[0][0] === 204.4 && pool.poly[0][1] === -468 &&
            ctx.data.buildings.some(o => o.id === 'w1227791188' && o.poly[0][0] === 170.9 && o.poly[0][1] === -443.8);
        if (garden) summerGarden(ctx, batch, pool.poly);
        const group = batch.build('radisson-garden-glass', {
            matOverrides: garden ? { fabric: mat('fabric', { side: DoubleSide }) } : {},
        });
        group.userData.sourceId = ID;
        if (garden) group.userData.poolId = pool.id;
        ctx.add(group);
        ctx.poly(b.poly, {source:ID, sources:[ID], holes:[], y0:bottom - 30, y1:datum + TOP});
    };
}

function gardenGlazing(batch, ring, datum, bottom) {
    const last = ring.length - 1;
    const cx = (ring[0][0] + ring[last][0]) / 2, cz = (ring[0][1] + ring[last][1]) / 2;
    const lift = (i, y) => [ring[i][0], y, ring[i][1]];
    // Interpolate from the attachment chord to the actual survey vertices.
    // The hub has a small flat cap so no pane collapses to a zero-area quad.
    const cap = .065;
    const roof = (i, t) => [cx + (ring[i][0] - cx) * t,
        datum + EAVES + (TOP - EAVES) * (1 - t) / (1 - cap), cz + (ring[i][1] - cz) * t];
    const rails = [cap, .30, .53, .76, 1];
    const panes = ['#889d9e','#9eafae','#a9b9b8','#788e8f'];
    const eave = datum + EAVES;

    for (let i = 0; i <= last; i++) {
        if (i > 0 && i < last) {
            batch.cyl(...lift(i, datum + .12), .052, EAVES - .12, FRAME, 'metal', 6);
            batch.rod(roof(i, cap), roof(i, 1), .052, FRAME, 'metal', 5);
        }
        if (i === last) break;
        const panel = (low, high, colour, material) =>
            batch.quad(lift(i, low), lift(i, high), lift(i+1, high), lift(i+1, low), colour, material);
        panel(bottom, datum + .18, '#716d65');
        panel(datum + .18, datum + 2.43, '#455659', 'glass');
        panel(datum + 2.43, datum + 2.50, FRAME, 'metal');
        panel(datum + 2.50, eave - .15, '#687d7e', 'glass');
        panel(eave - .15, eave, FRAME, 'metal');

        // Adjacent strips share boundaries. No coincident overlays on glass.
        const strip = (a, b, colour, material) =>
            batch.quad(roof(i, b), roof(i, a), roof(i+1, a), roof(i+1, b), colour, material);
        for (let j = 0; j < panes.length; j++) {
            const a = rails[j], b = rails[j+1];
            strip(a, b - .009, panes[j], 'glass');
            strip(b - .009, b, FRAME, 'metal');
        }
    }
    batch.flat(ring.map(([x,z]) => [cx + (x-cx)*cap, cz + (z-cz)*cap]), datum + TOP, FRAME, 'metal');
}

// The photo shows a planted strip between the deck and the play area.
// Pave only the paths and patios visible on its two sides. No new grass
// exclusions, walk surfaces or water physics in this distant backdrop.
const patio = [
    [223.6,-461.4],[223.3,-456.6],[220.9,-453.7],[216.3,-451.5],[214,-447.8],[209.6,-445.8],
    [203.2,-448.7],[198.2,-447.8],[179.7,-440.6],[175,-444.7],[168.8,-446.8],[165,-451],
    [159.3,-452],[151.5,-453.3],[139.7,-457.3],[139.9,-466.4],[154.9,-474.1],[165.2,-470],
    [169.1,-464.3],[175.5,-464.4],[179.7,-465],[184.7,-463.3],[189.2,-463.6],
    [195,-465.9],[203.6,-474.4],[213.2,-477.9],[217.9,-472.4],
];
// Paired supports of the rope pergola, running from one side of the
// opening to the other. The white sails are tied to these same posts.
const outer = [
    [163.9,-452.6],[160.7,-452.4],[157.3,-452.7],[154,-453.7],[151,-456.4],[148.7,-459],
    [147.4,-462.3],[147.3,-466],[148.7,-469.3],[151,-471.4],[154.4,-472.2],[157.8,-471.3],
    [160.9,-469.8],[163.7,-468.1],[166.2,-465.2],[167.8,-461.9],
];
const inner = [
    [162.3,-456.7],[160.3,-456.1],[158,-456.4],[155.4,-457.7],[153.4,-459.2],[151.7,-461.3],
    [150.9,-463.4],[150.8,-465.4],[151.4,-466.9],[152.6,-467.9],[154.4,-468.5],[156.6,-468.1],
    [159.2,-467.1],[161.3,-465.4],[163,-463.3],[164.2,-460.8],
];

function summerGarden(ctx, batch, pool) {
    const grade = ([x,z]) => ctx.ground.heightAt(x,z);
    ctx.painter.poly(patio, '#99928a', 'slab');
    ctx.painter.poly([...inner,[165.5,-461.4],[166,-459.2],[164.9,-456.8],[163.1,-455.2]], '#ce672f');
    // The water must stay level and inside the exact mapped perimeter.
    const deck = [...patio.slice(0, 7),[195.8,-451.1],[192.8,-458],[195,-465.9],...patio.slice(-3)];
    const y = Math.max(...deck.map(grade), ...pool.map(grade)) + .09;
    const rim = pool.map(([x,z]) => [213 + (x-213)*1.045, -462 + (z+462)*1.045]);
    batch.prism(deck, Math.min(...deck.map(grade)) - .4, y, '#918b84');
    batch.prism(rim, y, y+.14, '#dbd4c4');
    batch.flat(pool, y+.17, '#398d9e', 'water');

    // Four short runs perpendicular to the pool's long straight edge.
    const yaw = Math.atan2(3.3, 7.6);
    for (const [x,z,count] of [[206.6,-457.3,7],[204.8,-455.3,10],[202.4,-454.1,8],[199.2,-454.4,6]]) {
        for (let i = 0; i < count; i++) {
            const X = x - i * .92 * Math.sin(yaw), Z = z - i * .92 * Math.cos(yaw);
            batch.box(X, y, Z, 1.85, .28, .66, '#675545', 'concrete', yaw);
            batch.box(X, y+.28, Z, 1.74, .09, .6, '#e0d7c5', 'fabric', yaw);
        }
    }
    for (const [x,z] of [[208.8,-455.1],[203.7,-465.9],[200.4,-452.6],[197.6,-461.6]]) {
        batch.box(x,y,z,.1,2.35,.1,'#86715a');
        batch.box(x,y+2.35,z,2.8,.13,2.8,'#f6eee0','fabric',yaw);
    }

    const wood = '#a0744d', top = grade([158.4,-461.7]) + 3.25;
    const high = ([x,z]) => [x, top, z];
    const mix = (p,q,t=.5) => p.map((v,i) => v + t*(q[i]-v));
    for (let i = 0; i < inner.length; i++) {
        for (const ring of [inner,outer]) {
            const foot = grade(ring[i]) - .7;
            batch.box(ring[i][0], foot, ring[i][1], .15, top-foot+.12, .15, wood);
            if (i) batch.rod(high(ring[i-1]), high(ring[i]), .085, wood, 'concrete', 4);
        }
        batch.rod(high(outer[i]), high(inner[i]), .085, wood, 'concrete', 4);
        if (!i) continue;
        // Represent bundles of catenary cords with narrow, sagging strips.
        const edge = (j,t) => high(mix(outer[j],inner[j],t));
        for (let j = 0; j < 5; j++) {
            const t = j/5+.02;
            const a = edge(i-1,t), b = edge(i-1,t+.135), c = edge(i,t+.135), d = edge(i,t);
            const m = mix(a,d), n = mix(b,c);
            m[1] -= .26;
            n[1] -= .26;
            batch.quad(a,b,n,m,'#c89f69','fabric');
            batch.quad(m,n,c,d,'#c89f69','fabric');
        }
    }
    for (const ids of [[0,3,14],[14,3,12],[12,3,5],[12,5,9]]) {
        const p = ids.map(i => high(inner[i]));
        const center = mix(mix(p[0],p[1]),p[2],1/3);
        center[1] -= .23;
        const sides = p.map((v,i) => mix(mix(v,p[(i+1)%3]),center,.1));
        for (let i = 0; i < 3; i++)
            batch.quad(p[i],sides[i],center,sides[(i+2)%3],'#fff4dd','fabric');
    }
}
