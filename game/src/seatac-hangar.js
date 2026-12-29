// Delta's twin-bay maintenance hangar. The packed way has a single long
// apron edge on the west. Leave the adjoining cargo offices alone.
// Dimensions and sources in research/seattle-building-heights.md.
import { rgb } from './geobuild.js';

export function hangarFront(mesh, ax, az, bx, bz, nx, nz, base, top, wall) {
    const length = Math.hypot(bx-ax,bz-az);
    if (length < 130 || nx > -.95 || top-base < 25) return;
    const angle = Math.atan2(az-bz,bx-ax);
    const header = rgb('#69747C'), seam = rgb('#88959C'), panel = rgb('#C0C9CD');
    function box(s,y,width,h,depth,offset,colour) {
        mesh.box(ax+(bx-ax)*s/length+nx*offset,y,az+(bz-az)*s/length+nz*offset,
            width,h,depth,angle,colour);
    }
    const mid = length/2, span = Math.min(length-3,130), height = top-base-5.8;
    box(mid,base,span,height,.16,.04,seam);
    for (const side of [-1,1]) {
        const width = (span/2-.48)/8;
        for (let i=0;i<8;i++) {
            const s = mid+side*(.24+(i+.5)*width);
            box(s,base+.12,width-.13,height-.27,.15,.17,i%2 ? panel : wall);
            for (const y of [.36,.67]) box(s,base+y*height,width-.16,.115,.1,.26,header);
        }
        box(mid+side*span/2,base,.55,height,.54,.22,header);
    }
    box(mid,base+height,span+1,.56,.84,.35,header);
    box(mid,top-.45,length,.45,.45,.19,wall);
}
