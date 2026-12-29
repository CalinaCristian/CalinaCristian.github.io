// NE 8th Street at 116th Avenue NE. See research/bellevue-pergola.md.
import { rgb } from './geobuild.js';
import { pointInPolygon } from './util.js';
import { polysCross } from './world-shared.js';

// An identity and orientation check only. All geometry uses the live OSM points.
const plan = [[666.27,-340.85],[667.89,-342.80],[670.11,-345.46],[669,-346.38],[667.62,-346.71],
    [665.93,-346.77],[664.72,-346.07],[664.09,-345.02],[663.89,-343.29],[664.90,-341.94]];

export function reviewedPergola(b, tags) {
    if (b.sourceId !== 'w838537614' || b.skip || b.canopy || b.assembly || b.minH || b.levels || b.reviewedHeight ||
        b.holes.length || b.heightSourceCode !== 2 || b.roofProfile?.heightSource !== 'style estimate' ||
        b.roofProfile.shape !== 'pyramidal' || b.ring.length !== plan.length ||
        b.ring.some(([x,z],i) => Math.hypot(x-plan[i][0], z-plan[i][1]) > .06)) return;
    const expected = { building:'yes', amenity:'shelter', shelter_type:'gazebo', bench:'yes' };
    for (const source of [tags?.[b.sourceId], b.roofProfile.originalOSM, b.roofProfile.raw]) {
        if (!source) continue;
        if (Object.entries(expected).some(([k,v]) => source[k] != null && source[k] !== v) ||
            Object.keys(source).some(k => /^(height|min_height|building:(levels|min_level|part)|roof:.*)$/.test(k))) return;
    }
    return { top:2.7, underside:2.42, canopy:{ pergola:true } };
}

export function emitBellevuePergola(b, mb, base, { collision, propColl, obbPoly, polyOnRibbon, bGrid }) {
    const { ring, sourceId, minH, h } = b;
    const [x0,z0] = ring[0], [x1,z1] = ring[2];
    const span = Math.hypot(x1-x0,z1-z0), ux = (x1-x0)/span, uz = (z1-z0)/span;
    // The first two OSM edges form the open entrance. Positive v faces the bowed back.
    const at = (u,v) => [x0+ux*u+uz*v, z0+uz*u-ux*v], angle = Math.atan2(-uz,ux);
    const timber = rgb('#584533'), rail = rgb('#6e5842'), seat = rgb('#87694c');
    const rim = ring.map(([x,z]) => [x*.86+b.c[0]*.14,z*.86+b.c[1]*.14]);
    const beamTop = h-.12;
    for (const [i,[x,z]] of rim.entries()) {
        const [u,v] = rim[(i+1)%rim.length];
        mb.box((x+u)/2,minH,(z+v)/2,Math.hypot(u-x,v-z)+.04,beamTop-minH,.12,Math.atan2(z-v,u-x),timber);
    }
    // Intersect each rafter with the mapped rear edges. The gaps stay open to the sky.
    const back = ring.slice(2).map(([x,z]) => [ux*(x-x0)+uz*(z-z0),uz*(x-x0)-ux*(z-z0)]);
    function extent(u) {
        for (let i=1; i<back.length; i++) {
            const [s,v] = back[i-1], [t,w] = back[i];
            if (u<=s && u>t) return v+(w-v)*(s-u)/(s-t);
        }
        return 0;
    }
    for (let j=0; j<17; j++) {
        const u = .55+(span-1.1)*j/16, depth = Math.min(extent(u-.0375),extent(u+.0375));
        if (depth <= .18) continue;
        const [x,z] = at(u,depth/2);
        mb.box(x,beamTop,z,.075,h-beamTop,depth-.18,angle,rail);
    }
    function place([x,z], width, depth, top, kind) {
        const r = Math.hypot(width,depth)/2, prop = {x,z,r,hw:width/2,hd:depth/2,angle,h:top,kind,sourceId,prop:true,estimated:true};
        const fp = obbPoly(prop);
        if (!fp.every(([u,v]) => pointInPolygon(u,v,ring)) || polyOnRibbon(fp)) return false;
        let blocked = false;
        bGrid.each(x-r,z-r,x+r,z+r, o => {
            if (o !== b && !o.skip && (fp.some(([u,v]) => pointInPolygon(u,v,o.ring)) ||
                o.ring.some(([u,v]) => pointInPolygon(u,v,fp)) || polysCross(fp,o.ring))) blocked = true;
        });
        if (blocked) return false;
        propColl.push({ ...prop, poly:fp });
        return true;
    }
    b.canopySupports = 0;
    for (const i of [0,2,4,5,7,8]) {
        const [x,z] = rim[i];
        if (!place(rim[i],.14,.14,minH,'canopy-support')) continue;
        mb.box(x,base,z,.14,minH-base,.14,angle,timber);
        b.canopySupports++;
    }
    const mid = span/2;
    if (place(at(mid,3.28),1.94,.48,base+.46,'bench')) {
        for (const u of [mid-.76,mid+.76]) {
            const [x,z] = at(u,3.28);
            mb.box(x,base,z,.115,.405,.39,angle,timber);
        }
        for (const v of [3.10,3.22,3.34,3.46]) {
            const [x,z] = at(mid,v);
            mb.box(x,base+.405,z,1.94,.055,.105,angle,seat);
        }
    }
    // Same vertical envelope as other mapped open roofs, with no solid below the beams.
    collision.push({ x:b.c[0], z:b.c[1], r:Math.max(...ring.map(([x,z]) => Math.hypot(x-b.c[0],z-b.c[1]))),
        poly:ring, holes:b.holes, sourceId, minH, h, angle:0, hw:(b.x1-b.x0)/2, hd:(b.z1-b.z0)/2, canopy:true });
}
