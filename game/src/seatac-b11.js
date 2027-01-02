// Covered apron passage west of B11. The source ring is checked by fitSeatacService.
// See research/seatac-b11.md for the aerial, open end and unverified upper panels.
import { rgb, shadeRgb } from './geobuild.js';
import { ringArea } from './building-parts.js';
import { triangulate } from './triangulate.js';
import { roofMesh } from './building-roofs.js';
import { WALL_TONES } from './building-wall-tones.js';

export function emitB11(b, mb) {
    const { ring, roofProfile:p } = b;
    const roof = roofMesh(ring,b.holes,p,triangulate);
    const top = p.eavesM, soffit = top-.16, sill = 1.52;
    const steel = rgb('#c4cace'), trim = shadeRgb(steel,.63);
    const panel = rgb(b.sourceColour || '#afb9bf');
    // Only edge 4, looking south from the western straight, has a measured exterior.
    const westScreen = rgb(b.sourceColour || WALL_TONES[b.sourceId] || panel);
    const side = Math.sign(ringArea(ring)), sides = [], posts = [];
    const up = [0,1,0], down = [0,-1,0];
    const tint = rgb(b.sourceRoofColour || '#ccd4de');
    roof.colours = roof.faces.map(()=>tint);
    for (const tri of roof.faces) mb.face3(...tri.map(([x,,z])=>[x,soffit,z]),steel,down);

    // The original roof has three legs and a split terminal edge. Inset
    // the two screens along each leg, joining the corners on the bisector.
    const edges = ring.map(([x,z],i)=>{
        const [a,d] = ring[(i+1)%ring.length];
        const length = Math.hypot(a-x,d-z), ux = (a-x)/length, uz = (d-z)/length;
        const nx = side*uz, nz = -side*ux;
        mb.wall(x,z,a,d,soffit,top,nx,nz,steel);
        return {ux,uz,nx,nz,length};
    });
    const inset = (i,d) => {
        const [x,z] = ring[i], a = edges[(i+ring.length-1)%ring.length], b = edges[i];
        const scale = d/(1+a.nx*b.nx+a.nz*b.nz);
        // Keep the ends perpendicular to the passage, open at the west.
        if (i===0 || i===4) return [x-d*b.nx,z-d*b.nz];
        if (i===3 || i===7) return [x-d*a.nx,z-d*a.nz];
        return [x-scale*(a.nx+b.nx),z-scale*(a.nz+b.nz)];
    };
    for (const i of [0,1,2,4,5,6]) {
        const {nx,nz,ux,uz,length} = edges[i];
        const start = inset(i,.30), end = inset(i+1,.30);
        const a = inset(i,.41), d = inset(i+1,.41);
        sides.push([start,end,d,a]);
        mb.wall(...start,...end,0,sill,nx,nz,i===4 ? westScreen : panel);
        mb.wall(...a,...d,0,sill,-nx,-nz,shadeRgb(panel,.8));
        const at = ([x,z])=>[x,sill,z];
        mb.face4(at(start),at(end),at(d),at(a),trim,up);
        if (i===2) mb.wall(...end,...d,0,sill,ux,uz,steel);
        if (i===4) mb.wall(...start,...a,0,sill,-ux,-uz,steel);
        const bays = Math.round(length/3), angle = -Math.atan2(uz,ux);
        for (let j=0; j<=bays; j++) {
            if (j===0 && i!==0 && i!==4) continue;
            const edge = j===0 ? .21 : j===bays && (i===2 || i===6) ? -.21 : 0;
            const x = start[0]+(end[0]-start[0])*j/bays+edge*ux-.055*nx;
            const z = start[1]+(end[1]-start[1])*j/bays+edge*uz-.055*nz;
            mb.box(x,0,z,.145,soffit,.22,angle,steel);
            mb.box(x,.005,z,.26,.073,.51,angle,trim);
            const pt = (u,v)=>[x+u*ux+v*nx,z+u*uz+v*nz];
            posts.push([pt(-.0725,-.11),pt(.0725,-.11),pt(.0725,.11),pt(-.0725,.11)]);
        }
    }
    roof.bands = [
        {y0:0,y1:sill,polys:sides},
        {y0:0,y1:soffit,polys:posts},
        {y0:soffit,y1:top,polys:[ring]},
    ];
    return roof;
}
