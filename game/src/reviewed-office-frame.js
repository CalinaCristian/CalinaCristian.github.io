import { rgb } from './geobuild.js';

// Opaque divisions of glazed offices in the central photo review. Widths
// and projection are estimates. Keep the shop datum and all corners clear.
const frames = {
    bridge: { pier: .105, pitch: 1, depth: .14, band: .31, colour: '#384148' },
    stone:  { pier: .41, pitch: 1, depth: .23, band: .52, colour: '#D8D3C8' },
    day:    { pier: .47, pitch: 2, depth: .19, band: .18, colour: '#BEBBB2' },
};

export function officeFrame(mesh, kind, ax, az, bx, bz, nx, nz, base, top, floors, bays) {
    const length = Math.hypot(bx-ax,bz-az), f = frames[kind];
    if (!f || length < 3 || floors < 2 || bays < 1) return;
    const height = (top-base)/floors, bottom = base+height;
    const angle = Math.atan2(az-bz,bx-ax), colour = rgb(f.colour);
    for (let i=f.pitch; i<bays; i+=f.pitch) {
        const t = i/bays, offset = f.depth*.5-.02;
        mesh.box(ax+(bx-ax)*t+nx*offset,bottom,az+(bz-az)*t+nz*offset,
            f.pier,top-bottom,f.depth,angle,colour);
    }
    // The shallow horizontal rails sit behind the projecting piers.
    for (let i=1; i<=floors; i++) {
        mesh.box((ax+bx)*.5+nx*.03,base+i*height-f.band,(az+bz)*.5+nz*.03,
            length-.04,f.band,.09,angle,colour);
    }
}
