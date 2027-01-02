// Str. Sgt. Constantin Șomoiog, across from the works at Rahmaninov.
// See game/research/floreasca-somoiog.md. Preserve the mapped ground area
// for prop clearance. The old building is absent from the 2023–25 views.
import { rgb } from './geobuild.js';

const outline=[[110.7816,-442.372],[100.1039,-415.7337],[109.6376,-411.9219],[120.3153,-438.5713]];
const id='w545176880';

export function applySomoiogSite(key,buildings,data) {
    if (key!=='bucharest-floreasca') return;
    const i=data.buildingIds?.indexOf(id), b=buildings[i], roof=b?.roofProfile;
    if (b?.sourceId!==id || b.i!==i || b.skip || b.h!==11.6 || b.levels || b.minH || b.name || b.flags!==16 ||
        b.style!=='bloc' || b.type || b.reviewedHeight || b.heightSourceCode!==2 || b.holes.length ||
        b.sourceColour || b.sourceRoofColour || b.canopy || b.assembly || b.passages?.length ||
        data.buildingAssemblies?.[i] || data.buildingPassages?.[i]?.length || data.buildingRoofSurfaces?.[i] ||
        roof?.shape!=='flat' || roof.totalM!==b.h || roof.heightSource!=='style estimate' ||
        [roof.originalOSM,roof.raw,data.buildingSourceTags?.[id],data.buildingOwnTags?.[id]].some(tags=>
            Object.entries(tags || {}).some(([k,v])=>k!=='building' || v!=='yes')) ||
        b.ring.length!==4 || b.ring.some(([x,z],k)=>Math.hypot(x-outline[k][0],z-outline[k][1])>.01)) return;
    b.replacedBy='somoiog-site';
    b.h=2.1;
    b.roofProfile=null;
}

export function emitSomoiogSite(b,mb,collision) {
    const ring=b.ring, steel=rgb('#858887'), concrete=rgb('#a59e91');
    const wraps=[rgb('#554a46'),rgb('#493f3c'),rgb('#514c49')];
    const amber=rgb('#c58e50'), red=rgb('#9a3f3a');
    const start=mb.ic;
    mb.flatQuad(...ring[0],...ring[1],...ring[2],...ring[3],.17,concrete);
    for (let i=0;i<4;i++) {
        const [x,z]=ring[i], [x1,z1]=ring[(i+1)%4];
        const len=Math.hypot(x1-x,z1-z), ux=(x1-x)/len, uz=(z1-z)/len;
        const n=Math.round(len/3.45), span=len/n, rot=Math.atan2(-uz,ux);
        const pt=(u,y,w)=>[x+ux*u-uz*w,y,z+uz*u+ux*w];
        const normal=[-uz,0,ux];
        mb.box((x+x1)/2,2.01,(z+z1)/2,len,.04,.06,rot,steel);
        for (let k=0;k<n;k++) {
            const u=k*span;
            const [px,,pz]=pt(u,0,0);
            mb.box(px,0,pz,.064,b.h,.064,rot,steel);
            if (i!==2) mb.box(px,.035,pz,.44,.25,.24,rot,concrete);
            const mid=u+span*.5;
            const seam=pt(mid,.21,.022), top=pt(mid,1.98,.02);
            mb.face4(pt(u,.14,0),seam,top,pt(u,2.01,0),wraps[k%3],normal);
            mb.face4(seam,pt(u+span,.14,0),pt(u+span,2.01,0),top,wraps[(k+1)%3],normal);
            mb.face4(pt(u,.14,-.02),pt(u+span,.14,-.02),pt(u+span,2.01,-.02),pt(u,2.01,-.02),
                wraps[1],[uz,0,-ux]);
            if (i===2) continue;
            // Folded amber and red marks seen through the mesh on the street side.
            const mark=(dx,y)=>pt(mid+dx,y,.045);
            mb.face4(mark(-.52,1.32),mark(-.06,1.63),mark(.46,1.36),mark(-.02,1.03),amber,normal);
            mb.face4(mark(-.52,1.32),mark(-.02,1.03),mark(-.02,.49),mark(-.52,.8),rgb('#8f6740'),normal);
            mb.face4(mark(.46,1.36),mark(.46,.82),mark(-.02,.49),mark(-.02,1.03),red,normal);
        }
    }
    // Keep foundation details inside the barrier. Positions are estimates.
    const [a,c,,e]=ring, rot=Math.atan2(a[1]-e[1],e[0]-a[0]);
    const dark=rgb('#645d56');
    for (const t of [.12,.36,.61,.86]) for (const s of [.16,.83]) {
        const x=a[0]+(c[0]-a[0])*t+(e[0]-a[0])*s, z=a[1]+(c[1]-a[1])*t+(e[1]-a[1])*s;
        mb.box(x,.17,z,1.32,.32,1.56,rot,rgb('#c2bab0'));
        mb.box(x,.49,z,.48,.75,.6,rot,dark);
    }
    const hw=(b.x1-b.x0)/2,hd=(b.z1-b.z0)/2;
    collision.push({x:(b.x0+b.x1)/2,z:(b.z0+b.z1)/2,hw,hd,r:Math.hypot(hw,hd),poly:ring,
        angle:0,minH:0,h:b.h,y1:b.h,estimated:true});
    return (mb.ic-start)/3;
}
