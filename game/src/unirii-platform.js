// Westbound Bulevardul I.C. Brătianu stop (OSM n1668620614).
// The four shelter walls, four caps and their colliders already come from OSM.
// Only furnish the bays and withhold the extra inferred shelter at the POI.
import { rgb } from './geobuild.js';

const bays = [
    ['w1177070494','w1177070498',-316.993,320.371,1],
    ['w1177070496','w1177070499',-312.128,320.605,-1],
    ['w1177070495','w1177070500',-305.800,320.749,1],
    ['w1177070497','w1177070501',-301.428,320.971,-1],
];

// The 30 cm canopy lips are trim. Keep these four out of the wall survey
// and leave their independently mapped roof:colour intact.
const caps = new Set(bays.map(b=>b[1]));
export function uniriiCanopyFascia(b) {
    return b.minH===2.7 && b.h===3 && caps.has(b.sourceId) ? '#d5d8d6' : null;
}

export function uniriiPlatform(x,z,buildings) {
    if (Math.hypot(x+312.3,z-323.4)>.55) return null;
    const parts = new Map();
    for (const b of buildings) {
        if (!b.skip && b.sourceId?.startsWith('w1177070')) parts.set(b.sourceId,b);
    }
    const matches = [];
    for (const [wall,roof,x0,z0,dir] of bays) {
        const a=parts.get(wall), b=parts.get(roof);
        if (a?.h!==2.7 || a.minH || b?.h!==3 || b.minH!==2.7 || a.ring.length!==7) continue;
        // Inner edge of the L, from west to east. The side panel alternates ends.
        const [origin,end]=a.ring.slice(3,5), dx=end[0]-origin[0], dz=end[1]-origin[1];
        const L=Math.hypot(dx,dz);
        if (Math.hypot(origin[0]-x0,origin[1]-z0)>.08 || Math.abs(L-3.8)>.08 || dx<3.7 ||
            Math.abs(dz)>.2 || !b.ring.some(p=>Math.hypot(p[0]-x0,p[1]-z0)<.65)) continue;
        matches.push({wall,roof,origin,dir,L,ux:dx/L,uz:dz/L});
    }
    return matches.length ? matches : null;
}

export function mappedPlatformDecision(matches,poiIndex) {
    return {
        emitInferred:false, status:'mapped-shelter', poiIndex, sourceId:'n1668620614',
        parts:matches.flatMap(b=>[b.wall,b.roof]), reason:'Existing OSM shelter parts at this platform',
    };
}

const steel=rgb('#bac1c1'), glass=rgb('#506169'), dark=rgb('#242d32'), paper=rgb('#c9ceca');

export function furnishUniriiPlatform(matches,cellOf,propColl) {
    for (const {wall,origin:[x,z],dir,L,ux,uz} of matches) {
        const yaw=Math.atan2(-uz,ux), mb=cellOf(x,z).solid;
        const point=(s,t)=>[x+s*ux-t*uz,z+s*uz+t*ux];
        function box(s,t,y,w,d,h,col) {
            const [px,pz]=point(s,t);
            mb.box(px,y,pz,w,h,d,yaw,col);
        }
        // The transparent back is represented by tinted panels within the
        // opaque mapped wall. Keep the full opening towards the carriageway.
        for (let i=0;i<3;i++) {
            box((i+.5)*L/3,.031,.42,L/3-.055,.044,2.2,glass);
            box(i*L/3,.058,.2,.045,.08,2.49,dark);
        }
        box(L,.061,.2,.057,.082,2.49,dark);
        const panel=dir>0 ? 0 : L;
        box(panel+dir*.035,1.1,.5,.06,1.49,1.93,paper);
        box(panel+dir*.075,1.1,2.15,.036,1.49,.19,glass);
        box(panel+dir*.075,1.1,.51,.036,1.49,.085,steel);
        box(panel+dir*.015,2.05,.18,.095,.075,2.52,steel);
        const seat=L/2+.17*dir;
        box(seat,.43,.61,2.34,.43,.08,steel);
        for (const s of [seat-.99,seat+.99]) box(s,.43,.18,.09,.36,.43,dark);
        const [px,pz]=point(seat,.43);
        propColl.push({x:px,z:pz,r:1.2,hw:1.17,hd:.215,angle:yaw,h:.69,poly:null,prop:true,kind:'busstop',sourceId:wall});
    }
}
