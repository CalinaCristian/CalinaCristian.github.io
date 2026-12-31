// International Place, SeaTac. Only fit the two mapped office slabs.
// See research/seatac-international-place.md for the photographic grid.
import { rgb, shadeRgb } from './geobuild.js';
import { TILE } from './world-shared.js';

const towers = {
    w294862715: { h:43.2, corners:[0,1,4,5], ring:[
        [-784.2643,877.476],[-784.5655,910.7712],[-754.4617,911.0379],
        [-748.048,911.0935],[-727.9411,911.2713],[-727.64,877.9873],
    ] },
    w294862744: { h:39.4, corners:[0,1,3,4], ring:[
        [-784.159,945.111],[-784.445,976.6725],[-763.0058,976.8614],
        [-728.8746,977.1726],[-728.5885,945.6],[-748.3566,945.4222],[-754.7628,945.3666],
    ] },
};

const white = rgb('#e6e3dc'), base = rgb('#d8d4ca'), stone = rgb('#b7b3a9');
const metal = rgb('#717981'), dark = rgb('#252c36'), gasket = rgb('#1b222c');
const gold = rgb('#b78b50'), bronze = rgb('#46372e'), glass = TILE.glass + 8;
const mirror = glass + 14*16, frame = rgb('#444e5b');

export function emitInternationalPlace(b, mb, detail, colour, shops) {
    const site = towers[b.sourceId];
    if (!site || b.h !== site.h || b.roofProfile?.shape !== 'flat' ||
        !(Math.abs(b.roofProfile.eavesM-site.h) < .001) ||
        b.levels !== 12 || b.minH || b.holes?.length || b.passages?.length || b.assembly || b.overlapCut ||
        b.ring.length !== site.ring.length || !site.ring.every(([x,z],i) =>
            Math.hypot(b.ring[i][0]-x,b.ring[i][1]-z) < .015)) return 0;

    const start = mb.ic, south = b.sourceId === 'w294862744';
    // The intermediate points where the covered crossing meets the wall
    // are collinear. Run one glass grid right through each of those joints.
    const corners = site.corners.map(i => b.ring[i]);
    const foot = .18, head = 3.19, sill = 4.99, cap = b.h - (south ? 3.95 : 4.25);
    for (const [side,[x,z]] of corners.entries()) {
        const [X,Z] = corners[(side+1)%4], L = Math.hypot(X-x,Z-z);
        const tx = (X-x)/L, tz = (Z-z)/L, nx = -tz, nz = tx;
        const west = side === 0, long = side % 2 === 1;
        const at = (u,d=0) => [x+tx*u+nx*d,z+tz*u+nz*d];
        const point = (u,y,d) => [x+tx*u+nx*d,y,z+tz*u+nz*d];
        function face(lo,hi,y,end,d,col,mesh=mb){
            mesh.wall(...at(lo,d),...at(hi,d),y,end,nx,nz,col);
        }
        function ledge(lo,hi,y,back,front,col,up){
            mb.face4(point(lo,y,back),point(hi,y,back),point(hi,y,front),point(lo,y,front),col,[0,up,0]);
        }
        function box(u,y,width,height,back,front,col){
            const [cx,cz] = at(u,(front+back)/2);
            detail.box(cx,y,cz,width,height,front-back,Math.atan2(nx,nz),col);
        }

        // A broad ivory mechanical screen with a shadow break and a thin
        // flashed lip. The existing roof surface still closes the top.
        face(0,L,cap,cap+.13,0,dark);
        face(0,L,cap+.13,b.h-.08,0,white);
        face(0,L,b.h-.08,b.h,0,stone);
        ledge(0,L,cap,0,.1,gasket,-1);
        face(0,L,cap,cap+.07,.1,metal);
        ledge(0,L,cap+.07,0,.1,stone,1);
        face(0,L,sill-.18,sill,0,gasket);
        face(0,L,head,sill-.18,0,base);

        // Nineteen visible lites vertically. Two halves of a floor share
        // one night window. Crop the thick atlas spandrels to leave just
        // the narrow metal transoms visible in the campus photographs.
        const panes = long ? 37 : 21, step = (cap-sill)/19;
        const finish = colour.map((c,k) => Math.min(255,Math.round(c*[1.13,1.37,1.91][k])));
        for (let row=0; row<19; row++) {
            const y = sill+row*step, cycle = Math.ceil(row/2)/4;
            const lo = cycle+(row%2 || !row ? .024 : .125);
            const hi = cycle+(row%2 ? .125 : .226);
            mb.wall(x,z,X,Z,y,y+step,nx,nz,finish,0,panes/4,lo,hi,mirror);
        }
        for (let i=1; i<panes; i++) {
            const u = L*i/panes;
            face(u-.052,u+.052,sill,cap,.038,frame);
            detail.wall(...at(u-.052),...at(u-.052,.038),sill,cap,-tx,-tz,dark);
            detail.wall(...at(u+.052),...at(u+.052,.038),sill,cap,tx,tz,dark);
        }
        for (let j=1; j<19; j++) {
            const y = sill+j*step;
            face(0,L,y-.042,y+.042,.023,frame);
            ledge(0,L,y+.042,0,.023,metal,1);
        }

        // The west end is mostly solid above street level. The fourth
        // opening from the west on the south side carries the dining canopy.
        const openings = long ? 9 : 5;
        const pier = long ? 1.48 : 1.26, pitch = (L-pier)/openings;
        face(0,pier,foot,head,0,base);
        for (let j=0; j<openings; j++) {
            const a = j*pitch+pier, end = (j+1)*pitch, mid = (a+end)/2;
            const restaurant = south && side === 1 && j === 3;
            const lobby = (south ? side===3 : side===1) && j===4;
            const entrance = restaurant || lobby;
            const shop = south && west && j===4;
            const depth = entrance ? -.88 : -.49;
            face(end,end+pier,foot,head,0,base);
            face(a-.02,a+.02,head,sill-.18,.016,stone,detail);
            if (west && j>0 && j<4) {
                face(a,end,foot,head,0,base);
                if (j===2) {
                    face(mid-1.4,mid+1.4,1.18,2.68,.021,dark,detail);
                    for(let k=0;k<10;k++) face(mid-1.38,mid+1.38,1.2+k*.15,1.27+k*.15,.048,metal,detail);
                }
                continue;
            }
            // Real recessed reveals and ceiling. Keep the mapped footprint
            // and ground collision. Shadows close beneath the glass.
            mb.wall(...at(a),...at(a,depth),foot,head,tx,tz,stone);
            mb.wall(...at(end,depth),...at(end),foot,head,-tx,-tz,stone);
            ledge(a,end,head,depth,0,stone,-1);
            ledge(a,end,foot,depth,0,stone,1);
            for(const offset of [-1.28,1.28]) ledge(mid+offset-.09,mid+offset+.09,head-.013,-.34,-.19,metal,-1);
            const low = entrance ? foot : .46;
            if (!entrance) face(a,end,foot,low,depth,stone);
            if (shop) {
                // Keep this mapped restaurant connected to the existing
                // POI, fittings and shutter registry on the west street face.
                const tile = TILE.shop, count = shops.bays.length;
                shops.wall(b,0,nx,nz,low,head-low,-a,tile,a,end,7);
                for(let k=count;k<shops.bays.length;k++) {
                    shops.bays[k].x += depth*nx;
                    shops.bays[k].z += depth*nz;
                }
                mb.wall(...at(a,depth),...at(end,depth),low,head,nx,nz,rgb('#70767a'),0,(end-a)/16,0,1,tile);
            } else {
                mb.wall(...at(a,depth),...at(end,depth),low,head,nx,nz,shadeRgb(colour,.75),0,.75,0,.25,glass);
            }
            if (entrance) {
                for(const off of [-1.2,0,1.2]) box(mid+off,foot,.093,head-foot,depth,depth+.08,metal);
                for(const off of [-.13,.13]) box(mid+off,1,.045,.57,depth+.047,depth+.15,stone);
                box(mid,2.53,end-a,.1,depth,depth+.09,dark);
            }
            if (restaurant) {
                // Curved entry hood beneath the second coin on the long elevation.
                for(let i=0;i<10;i++){
                    const arc = (n,d) => point(mid-1.59*Math.cos(n*Math.PI/10),2.68+.58*Math.sin(n*Math.PI/10),d);
                    detail.face4(arc(i,-.56),arc(i+1,-.56),arc(i+1,2.55),arc(i,2.55),bronze,[0,1,0]);
                    detail.face4(arc(i,-.56),arc(i,2.55),arc(i+1,2.55),arc(i+1,-.56),gasket,[0,-1,0]);
                    detail.face3(point(mid,2.68,2.55),arc(i,2.55),arc(i+1,2.55),bronze,[nx,0,nz]);
                }
            }
        }

        if (south && (west || side===1)) {
            const u = west ? L-2.68 : 3.5*pitch+pier/2;
            const centre = 4.01;
            const rim = (k,r,d) => point(u+r*Math.cos(k*Math.PI/12),centre+r*Math.sin(k*Math.PI/12),d);
            for(let k=0;k<24;k++){
                detail.face4(rim(k,.735,.01),rim(k+1,.735,.01),rim(k+1,.735,.173),rim(k,.735,.173),bronze);
                detail.face4(rim(k,.735,.173),rim(k+1,.735,.173),rim(k+1,.66,.173),rim(k,.66,.173),dark,[nx,0,nz]);
                detail.face3(point(u,centre,.173),rim(k,.66,.173),rim(k+1,.66,.173),gold,[nx,0,nz]);
            }
            // Raised numerals, with the existing POI providing the name.
            box(u-.24,centre-.38,.1,.76,.174,.223,bronze);
            box(u-.30,centre+.28,.14,.10,.174,.223,bronze);
            box(u+.32,centre-.38,.1,.76,.174,.223,bronze);
            for(const dy of [-.33,0,.33]) box(u+.135,centre+dy-.05,.28,.1,.174,.223,bronze);
        }
    }
    return (mb.ic-start)/3;
}
