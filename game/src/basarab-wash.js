import { rgb, shadeRgb } from './geobuild.js';
import { WALL_TONES } from './building-wall-tones.js';

// Basarab, behind the station. The long NW side of this OSM rectangle
// faces the wash yard. See research/route-profiles.md. All components use
// the existing static mesh. Only the solids bound the driveable space.
export function emitBasarabWash(b, mb, collision, obbPoly, treeClear) {
    if (b.sourceId!=='w803126217' || !b.reviewedHeight || b.h!==4.2 || b.minH ||
        b.roofProfile?.shape!=='flat' || b.ring.length!==4 || b.holes?.length ||
        b.passages?.length || b.assembly || b.overlapCut || b.sourceSurface) return false;
    const [a,p,q,r]=b.ring;
    const dx=r[0]-a[0], dz=r[1]-a[1], width=Math.hypot(dx,dz);
    const ux=dx/width, uz=dz/width, yaw=Math.atan2(-uz,ux);
    const length=(p[1]-a[1])*ux-(p[0]-a[0])*uz;
    if (!(ux>.67 && uz<-.7 && Math.abs(width-9.39)<.1 && Math.abs(length-7.3)<.1 &&
        Math.hypot(p[0]-a[0]+length*uz,p[1]-a[1]-length*ux)<.08 &&
        Math.hypot(q[0]-p[0]-dx,q[1]-p[1]-dz)<.08)) return false;
    const center=(u,v)=>[a[0]+ux*(u+width/2)-uz*v,a[1]+uz*(u+width/2)+ux*v];
    const green=rgb(b.sourceColour || WALL_TONES[b.sourceId]), dark=rgb('#2b3233');
    const zinc=rgb('#b8b9b0'), metal=rgb('#616768'), floor=rgb('#787874');
    function block(u,v,y,w,d,h,col,solid=false) {
        const [x,z]=center(u,v);
        mb.box(x,y,z,w,h,d,yaw,col);
        if (!solid) return;
        const box={x,z,angle:yaw,r:Math.hypot(w,d)/2,hw:w/2,hd:d/2,
            minH:y,y0:y,y1:y+h,h:y+h,sourceId:b.sourceId,holes:[]};
        if (y>0) box.roofHeightAt=()=>y+h;
        box.poly=obbPoly(box);
        collision.push(box);
    }
    // Keep below the public pavement. A dark threshold and trench drains
    // separate the floor from the lighter concrete of the approach.
    const [x,z]=center(0,-3.95);
    treeClear?.push({x,z,r:5.6,inferredOnly:true});
    // Leave the trunk of mapped tree 19666 in its own cutout. The
    // continuous clear strip between the trunk and the centre post
    // is wide enough for a vehicle to enter the right-hand bay.
    const trunk=-2.88, well=1.12;
    function slab(u0,u1,v0,v1,col) {
        mb.flatFan([center(u0,v0),center(u1,v0),center(u1,v1),center(u0,v1)],.128,col);
    }
    for(const [u0,u1] of [[-width/2,trunk-well/2],[trunk+well/2,0],[0,width/2]]) {
        slab(u0,u1,-7.9,-3.74,floor);
        slab(u0,u1,-3.74,0,shadeRgb(floor,.9));
    }
    slab(trunk-well/2,trunk+well/2,-7.9,-4.30,floor);
    slab(trunk-well/2,trunk+well/2,-3.18,0,shadeRgb(floor,.9));
    block(trunk,-3.74,.061,well,well,.047,rgb('#514940'));
    for (const side of [-1,1]) {
        block(trunk+side*.552,-3.74,.108,.036,well,.035,metal);
        block(trunk,-3.74+side*.552,.108,well-.052,.036,.035,metal);
    }
    block(0,length/2,.054,width,length,.074,rgb('#4a4d4b'));
    block(0,length-.09,0,width,.18,4,dark,true);
    block(0,length/2,4,width,length,.2,green,true);
    block(0,.065,3.1,width,.13,.9,dark,true);
    block(0,-.24,3.12,width+.22,.74,.22,zinc,true);
    block(0,-.045,2.98,width,.18,.14,green,true);
    for(let i=-2;i<=2;i++) block(i*width/6,-.02,3.34,.05,.065,.66,metal);
    block(0,.06,0,.18,.23,3.1,metal,true);
    for(const side of [-1,1]) {
        const edge=side*(width/2-.095), bay=side*width/4;
        block(edge,length/2,0,.19,length,4,shadeRgb(green,.72),true);
        block(edge,-.045,.13,.24,.14,2.85,green);
        block(bay,.54,.127,3.47,.19,.014,dark);
        for(let i=-11;i<=11;i++) block(bay+i*.148,.54,.141,.035,.184,.01,metal);
        block(bay,length-.22,.3,width/2-.36,.092,.84,shadeRgb(metal,.59));
        block(bay,length-.23,2.02,1.56,.08,.08,rgb('#f4faf3'));
        block(bay,length-.25,1.94,1.67,.11,.066,metal);
        block(bay,3.94,.126,3.82,5.86,.008,shadeRgb(floor,.47));
        for (const s of [-1,1]) block(bay+s*.87,3.84,.134,.33,5.65,.006,shadeRgb(floor,.34));
        block(edge-side*.126,2.06,.82,.16,.54,.86,metal);
        block(edge-side*.212,2.06,1.29,.025,.45,.22,dark);
        block(edge-side*.128,2.01,1.68,.048,.05,2.3,zinc);
        block(edge-side*.128,2.01,3.83,.12,.14,.12,metal);
        for(const v of [1.08,3.63,5.94]) {
            block(bay,v,3.87,width/2-.22,.14,.13,metal);
            block(bay,v,3.8,1.65,.102,.07,rgb('#f6f6ea'));
        }
        // Gathered PVC curtain. Individual folds project at the hem and
        // narrow at the tie, without closing the entrance with a flat face.
        const point=(u,y,d)=>{const [x,z]=center(u,d);return [x,y,z];};
        for(let i=0;i<6;i++) {
            const at=(t,y,w)=>point(side*(width/2-.16-t*w/6),y,-.072-(t%2)*.069);
            const col=shadeRgb(green,i%2?.93:1.41);
            for (const [y0,y1,w0,w1] of [[.16,1.14,.44,.18],[1.14,2.98,.18,.64]]) {
                const a=at(i,y0,w0),b=at(i+1,y0,w0),c=at(i+1,y1,w1),d=at(i,y1,w1);
                mb.face4(a,b,c,d,col,[uz,0,-ux]);
                mb.face4(d,c,b,a,dark,[-uz,0,ux]);
            }
        }
        block(side*(width/2-.24),-.11,1.12,.21,.104,.055,metal);
    }
    return true;
}
