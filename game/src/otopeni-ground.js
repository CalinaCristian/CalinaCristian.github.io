// Two old building=yes outlines in the Otopeni pack. See
// research/otopeni-marasesti.md for the before/after imagery and limits.
import { rgb } from './geobuild.js';
import { Y, shadeHex } from './world-shared.js';

const sites = {
    w303678263: {
        kind:'otopeni-airport-lawn', h:11.6, levels:0, code:2,
        ring:[[-469.8352,-513.8966],[-470.4697,-488.2029],[-457.6056,-487.8917],[-456.9631,-513.5854]],
    },
    w312547055: {
        kind:'otopeni-hotel-parking', h:14.4, levels:4, code:3,
        ring:[[-524.5515,543.9467],[-496.1425,544.9802],[-496.8405,563.9616],[-525.2495,562.928]],
    },
};

function unchanged(b, d, site) {
    const p=b.roofProfile, i=b.i;
    // Even the 4 tiers on the second record are a fallback. A new OSM
    // level count, including a matching count, supersedes this comparison.
    return d.buildingIds[i]===b.sourceId && !b.skip && !b.flags && !b.name && !b.minH &&
        !b.canopy && !b.reviewedHeight && !b.holes.length && !b.assembly && !b.colour && !b.roofColour &&
        !d.buildingAssemblies?.[i] && !d.buildingPassages?.[i]?.length && !d.buildingRoofSurfaces?.[i] &&
        b.style==='bloc' && b.h===site.h && b.levels===site.levels && b.heightSourceCode===site.code &&
        p?.shape==='flat' && p.heightSource==='style estimate' && p.totalM===b.h &&
        [d.buildingSourceTags?.[b.sourceId],d.buildingOwnTags?.[b.sourceId],p.raw,p.originalOSM].every(tags=>
            Object.entries(tags || {}).every(([k,v])=>k==='building' && v==='yes')) &&
        b.ring.length===site.ring.length && b.ring.every(([x,z],j)=>
            Math.hypot(x-site.ring[j][0],z-site.ring[j][1])<.01);
}

function fillLawn(g,cellOf,grass) {
    // Close only the two missing runs in the aerial grass mask. The rest
    // of this field already renders correctly, including the path to the south.
    if (!grass || g?.x0!==-1378.96 || g.z0!==-1345.77 || g.cx!==3.404 || g.cz!==3.398) return;
    let row=0, col=0, painted=false, matched=0;
    for (const n of g.rle) {
        if (n<0) {
            if (++row>251) break;
            col=0;
            painted=false;
            continue;
        }
        if (row>=244 && !painted && col===267 && n===(row===244?2:4)) matched++;
        col+=n;
        painted=!painted;
    }
    if (matched!==8) return;
    const x=g.x0+267*g.cx;
    for (const [start,end,width] of [[244,245,2],[245,252,4]]) {
        const z=g.z0+start*g.cz, x1=x+width*g.cx, z1=g.z0+end*g.cz;
        cellOf((x+x1)/2,(z+z1)/2).grass.flatQuad(x,z,x1,z,x1,z1,x,z1,Y.grass+.004,rgb(shadeHex(grass,.94)),.1);
    }
}

function hotelBays([a,b,c,d],cellOf) {
    // The east side of the lot opens onto the hotel drive. Restrict the
    // visible striping to the two rows inside the old bounds.
    const cell=cellOf((a[0]+c[0])/2,(a[1]+c[1])/2);
    const y=Y.parking+.006;
    cell.pave.flatQuad(...a,...b,...c,...d,y,rgb('#656a6c'),.1);
    const point=(u,v)=>[a[0]+(b[0]-a[0])*u+(d[0]-a[0])*v,a[1]+(b[1]-a[1])*u+(d[1]-a[1])*v];
    const stripe=(l,r,t,s)=>cell.marks.flatQuad(...point(l,t),...point(r,t),...point(r,s),...point(l,s),
        y+.011,rgb('#deded1'));
    for (const [left,top,count] of [[.25,.15,7],[.07,.68,9]]) {
        const base=top<.5?top:top+.254;
        stripe(left,.884,base,base+.006);
        for (let i=0;i<=count;i++) {
            const x=left+.09*i;
            stripe(x,x+.004,top<.5?top+.006:top,top<.5?top+.26:base);
        }
    }
}

export function applyOtopeniGround(key,buildings,data,cellOf,grass) {
    if (key!=='bucharest-otopeni') return;
    for (const b of buildings) {
        const site=sites[b.sourceId];
        if (!site || !unchanged(b,data,site)) continue;
        // Keep source rows and polygons for the audit. The extrusion and
        // collision passes both respect skip.
        b.skip=true;
        b.replacedBy=site.kind;
        if (!cellOf) continue;
        if (b.sourceId==='w303678263') fillLawn(data.green,cellOf,grass);
        else hotelBays(b.ring,cellOf);
    }
}
