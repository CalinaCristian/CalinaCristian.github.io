// Watershed, 900 N 34th. See research/fremont-watershed.md.
import { GeoBatch } from '../kit.js';
import { polyCollider } from '../osm.js';
import { sourceRecord } from '../source-buildings.js';
import { watershedFront } from './fremont-watershed-front.js';

const partId = 'w694937497', hostId = 'w694937499', outlineId = 'w117861643';
const zone = [[41.7,124.2],[40.1,130.8],[38.7,136.7],[38,139.8],[23,136.3],[26.7,120.7]];
const deck = [[32.2,151.6],[10.9,146.6],[12.6,139.4],[19.3,111],[47.1,117.5],[43.8,131.7],
    [40.1,130.8],[38.7,136.7],[42.4,137.5],[39.3,150.8],[32.8,149.3]];

// Reserve just the equipment part before the source plan is built. This
// leaves the seven-storey glass volume with a continuous supporting roof.
export function reserveWatershedRoof(ctx) {
    if (ctx.data.id !== 'fremont-troll') return;
    const get = id => ctx.data.buildings.find(b => b.id === id);
    const part = get(partId), host = get(hostId), outline = get(outlineId);
    if (!part?.part || part.k !== 'part' || part.lv !== 8 || part.minLv !== 7 ||
        part.h !== 29.6 || part.minH !== 25.9 || part.roof || part.roofTags || part.c || part.rc ||
        part.mat || part.holes?.length || JSON.stringify(part.poly) !== JSON.stringify(zone) ||
        !host?.part || host.h !== part.minH || host.minH || host.lv !== 7 || host.holes?.length ||
        host.roof || host.roofTags || JSON.stringify(host.poly) !== JSON.stringify(deck) ||
        !outline?.hasParts || outline.name !== 'Watershed' || outline.addr !== '900 North 34th Street' ||
        [partId,hostId,outlineId].some(id => ctx.skipBuildings.has(id))) return;
    ctx.skipBuildings.add(partId);
    return () => {
        const support = ctx.extras.buildings.sourceMembers.find(m => m.source === hostId);
        const base = support?.top ?? sourceRecord(outline, 0, ctx.ground).datum + part.minH;
        drawEquipment(ctx, part, base);
        watershedFront(ctx,host,support);
    };
}

function drawEquipment(ctx, part, base) {
    const batch = new GeoBatch(), top = part.h - part.minH;
    const [x0,z0] = part.poly[5], yaw = -Math.atan2(3.5,15);
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const at = (u,v) => [x0 + c*u + s*v, z0 - s*u + c*v];
    const block = (poly,lo,hi) => ctx.colliders.push({
        ...polyCollider(poly, base+lo, base+hi), source: part.id, sources: [part.id]
    });
    const bounds = (u,v,w,d,lo,hi) => block([at(u-w/2,v-d/2),at(u+w/2,v-d/2),
        at(u+w/2,v+d/2),at(u-w/2,v+d/2)],lo,hi);
    const box = (u,v,w,d,lo,hi,col,solid=false) => {
        const [x,z] = at(u,v);
        batch.box(x,base+lo,z,w,hi-lo,d,col,'paint',yaw);
        if (solid) bounds(u,v,w,d,lo,hi);
    };
    const pale = '#cdd1d0', seam = '#778187', duct = '#99a5ac', grille = '#484f53';
    // The low pad uses the actual six-point survey ring, including the
    // two vertices along the host's eastern return.
    batch.prism(part.poly,base,base+.10,'#babbb8','paint',{ bottom:false });
    block(part.poly,0,.10);

    // 2021 and 2025 orthophotos show 4, 4, 4 and 5 fan faces from west
    // to east, with differently spaced gaps and a short northern cover.
    const fans=[
        [9.76,10.74,12.98,14.20], [9.91,11.23,12.92,14.22],
        [9.79,11.32,13.48,14.48], [10.52,11.52,12.52,13.52,14.52],
    ];
    for (const [n,u] of [.92,2.46,4,5.54].entries()) {
        box(u,12.16,1.19,5.93,.1,.47,seam);
        box(u,12.16,1.36,6.10,.47,3.05,pale);
        bounds(u,12.16,1.42,6.15,.10,3.13);
        box(u,12.16,1.18,6.15,.78,2.72,grille);
        for (const side of [-1,1]) {
            box(u+side*.678,12.16,.05,5.91,.82,2.71,grille);
            for (const v of [10.76,12.16,13.56]) box(u+side*.71,v,.055,.085,.73,2.88,pale);
        }
        if (n===3) box(u,9.52,.80,.82,3.05,3.12,seam);
        else box(u,(fans[n][1]+fans[n][2])/2,1.24,fans[n][2]-fans[n][1]-1,3.05,3.08,grille);
        for (const v of fans[n]) {
            const ring = r => Array.from({length:8}, (_,i) => at(
                u+r*Math.cos(i*Math.PI/4), v+r*Math.sin(i*Math.PI/4)));
            batch.flat(ring(.48),base+3.09,grille,'paint');
            batch.flat(ring(.15),base+3.13,pale,'paint');
        }
    }

    // Long raised duct with two returns and the lower stepped outlet.
    // The rails and folded seams keep the metal readable against the roof.
    box(10.78,4.97,8.44,1.62,1.38,2.94,duct,true);
    box(7.34,7.56,1.56,3.56,1.38,2.94,duct,true);
    box(14.23,7.03,1.54,2.50,1.38,2.94,duct,true);
    for (const u of [6.91,8.59,10.27,11.95,13.63]) {
        box(u,4.97,.065,1.69,1.35,2.97,seam);
        box(u,4.97,.16,1.22,.1,1.38,seam);
    }
    box(14.23,7.68,1.47,1.04,.10,1.38,seam,true);
    box(8.25,11.48,3.51,4.40,.10,3.26,duct,true);
    box(8.25,11.48,3.59,4.49,3.26,3.38,pale);
    box(8.25,13.71,3.12,.10,1.03,2.95,seam);
    for (const u of [7.23,8.25,9.27]) box(u,13.78,.06,.08,.88,3.20,pale);
    box(11.33,11.57,2.66,1.56,.94,2.17,duct,true);
    box(12.02,12.90,1.28,1.10,.1,2.17,duct,true);
    box(13.39,2.09,3.08,2.68,.10,1.69,duct,true);
    box(13.39,2.09,1.62,1.74,1.69,top,pale,true);
    box(13.39,2.97,1.32,.065,2.23,3.41,grille);
    const group = batch.build('watershed-equipment');
    group.userData.source = part.id;
    ctx.add(group);
}
