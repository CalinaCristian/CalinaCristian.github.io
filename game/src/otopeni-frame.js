import { rgb, shadeRgb } from './geobuild.js';

// The two elevations visible across DN1 have small red and off-white checks.
// Split the solid wall itself, keeping the existing cell and collision polygon.
// Dimensions are estimates from the doors in the April 2025 photo.
export function emitOtopeniChecks(solid, b, edge, red) {
    if (b.sourceId !== 'w703958634' || b.sourceColour || !b.reviewedHeight || b.h !== 3.6 ||
        b.minH || b.ring.length !== 6 || b.roofProfile?.shape !== 'flat' || b.holes?.length ||
        b.assembly || b.overlapCut || b.passages?.length) return false;
    const { ax, az, bx, bz, L, nx, nz, y0, h } = edge;
    const white = rgb('#eceae1'), south = nz > .99 && L > 16 && L < 17;
    if (!south && !(nx < -.99 && L > 10 && L < 11)) {
        // No opening layout is known for the back or the short return.
        solid.wall(ax, az, bx, bz, y0, h, nx, nz, white);
        return true;
    }
    // Both grids start at the southwest corner. Opposite first colours let
    // the checks turn the corner without a doubled strip.
    const reverse = south ? ax > bx : az < bz;
    const rows = 10, dy = (h - y0) / rows, cols = Math.round(L / dy);
    const x = reverse ? bx : ax, z = reverse ? bz : az;
    const dx = ((reverse ? ax : bx) - x) / cols, dz = ((reverse ? az : bz) - z) / cols;
    const panel = (i, j, width, height, colour) => solid.wall(x + i*dx, z + i*dz,
        x + (i+width)*dx, z + (i+width)*dz, y0 + j*dy, y0 + (j+height)*dy, nx, nz, colour);
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        if (south && j < 6 && (i === 2 || i === 10)) {
            if (!j) panel(i, j, 3, 6, rgb(i === 2 ? '#67736e' : '#978452'));
            i += 2;
        } else if (south && j === 1 && i === cols - 15) {
            panel(i, j, 6, 1, rgb('#394245'));
            i += 5;
        } else panel(i, j, 1, 1, (i+j+(south ? 0 : 1)) % 2 ? white : red);
    }
    return true;
}

// The raised slab fills the footprint. Above it the camera can see through
// the open bays. Use one slab or post per collision volume so the top beams
// never act like a solid roof. Image references in research/otopeni-scale.md.
export function emitOtopeniFrame(b, solid, collision, obbPoly, detail=solid) {
    if (b.sourceId !== 'w413830324' || !b.reviewedHeight || b.h !== 9 || b.minH || b.ring.length !== 4 ||
        b.roofProfile?.shape !== 'flat' || b.holes?.length || b.assembly || b.overlapCut || b.passages?.length) return false;
    const [a,end,corner] = b.ring;
    const dx=end[0]-a[0], dz=end[1]-a[1], length=Math.hypot(dx,dz);
    const width=Math.hypot(corner[0]-end[0],corner[1]-end[1]);
    if (length<33 || length>34 || width<10 || width>10.5 || dx<32) return false;
    const angle=Math.atan2(-dz,dx), ux=dx/length, uz=dz/length;
    const grey=rgb(b.sourceColour || '#a19a91'), dark=shadeRgb(grey,.76);
    function part(u,v,y0,y1,w,d,colour,trim=false) {
        const x=b.c[0]+u*ux-v*uz, z=b.c[1]+u*uz+v*ux;
        if(trim){
            detail.box(x,y0,z,w,y1-y0,d,angle,colour);
            return;
        }
        solid.box(x,y0,z,w,y1-y0,d,angle,colour);
        const box={x,z,r:Math.hypot(w,d)/2,hw:w/2,hd:d/2,angle,minH:y0,y0,y1,h:y1,
            holes:[],sourceId:b.sourceId};
        box.poly=obbPoly(box);
        collision.push(box);
    }
    part(0,0,0,1,length,width,dark);
    // Deep transverse beams under the thinner slab edge. Treat the beams
    // as raised collision shapes without filling the open space below.
    for (const top of [4.15,7.3]) {
        part(0,0,top-.19,top,length,width,grey);
        for(let i=0;i<7;i++)
            part((length-2.8)*(i/6-.5),0,top-.58,top-.19,.464,width-2.26,dark);
        part(-length/2+.017,0,top-.19,top-.159,.043,width-.029,shadeRgb(grey,.43),true);
    }
    const iron=rgb('#584745'), edge=rgb('#7a7167'), joint=shadeRgb(grey,.51);
    for (const side of [-1,1]) {
        const v=side*(width/2-1.35);
        part(0,v,8.6,9,length,.43,grey);
        for (let i=0;i<7;i++) {
            const u=(length-2.8)*(i/6-.5);
            part(u,v,1,8.6,.46,.46,dark);
            if(i===0)for(let j=1;j<=12;j++){
                const y=1+j*.554;
                if((y>3.5&&y<4.15)||(y>6.66&&y<7.3))continue;
                part(u,v,y,y+.024,.478,.478,joint,true);
            }
        }
        // Railed platforms at the street ends of the upper slab. Keep
        // the centre open, matching the two views beside the peach house.
        const u=-length/2;
        part(u+.63,v,7.3,7.425,1.26,2.63,iron);
        part(u+.073,v,8.13,8.18,.066,2.61,edge);
        for(const t of [-1.258,-.425,.425,1.258])
            part(u+.073,v+t,7.425,8.15,.049,.049,iron,true);
        for(const sign of [-1,1]){
            part(u+.663,v+1.258*sign,8.13,8.181,1.237,.057,edge,true);
            part(u+1.219,v+1.258*sign,7.425,8.15,.048,.048,iron,true);
        }
    }
    return true;
}
