// 10655 NE 4th Street. Continuous pale bands across eight office rows
// above the glazed base. See research/keybank.md for the shared north wall.
import { rgb, shadeRgb } from './geobuild.js';
import { TILE } from './world-shared.js';

// Bellevue pack coordinates. Only use these for identifying the returns.
// The original wall endpoints remain the glass line.
const ring = [
    [-231.0335,114.3659],[-232.947,116.2441],[-232.6319,145.3162],
    [-230.208,147.4611],[-201.7368,147.1054],[-199.6732,144.9606],
    [-199.9433,115.8218],[-201.8344,113.9325],[-214.7717,114.1215],
];
const normal = ring.map(([x,z],i) => {
    const [u,v] = ring[(i+1)%ring.length], length = Math.hypot(u-x,v-z);
    return [(z-v)/length,(u-x)/length];
});
const glass = ['#4a5963','#394950','#43545f','#485962'].map(c=>rgb(c));
const sill = rgb('#323c41'), coping = rgb('#757877');

export function emitKeyBank(mb,detail,{ax,az,bx,bz,L,nx,nz,y0,h},wallCol,lettering,site) {
    if (h!==32.4 || y0<0 || y0>.2 || Math.abs(Math.hypot(bx-ax,bz-az)-L)>.001) return false;
    const i = ring.findIndex(([x,z])=>Math.hypot(x-ax,z-az)<.01);
    const next = (i+1)%ring.length;
    if (i<0 || Math.hypot(bx-ring[next][0],bz-ring[next][1])>.01 ||
        nx*normal[i][0]+nz*normal[i][1]<.99999) return false;

    // Four north segments back onto w360094863. Keep that party wall
    // solid and start the last exposed row at the neighbouring roof.
    const shared = i===0 || i>=6;
    const pitch = (h-4.2)/8;
    const panes = Math.max(2,Math.round(L/1.56));
    const shade = shadeRgb(wallCol,.57), lip = shadeRgb(wallCol,1.09);
    const yaw = Math.atan2(nx,nz);
    const at = (u,d) => [ax+(bx-ax)*u/L+nx*d,az+(bz-az)*u/L+nz*d];
    function box(u,y,width,height,front,depth,col,mesh=detail){
        const [x,z] = at(u,front-depth/2);
        mesh.box(x,y,z,width,height,depth,yaw,col);
    }
    function plane(lo,hi,colour,tile=-1,row=0) {
        mb.wall(ax,az,bx,bz,lo,hi,nx,nz,colour,0,panes/4,row/2,(row+1)/2,tile);
    }
    // Intersect adjacent offset lines to close each bevel. Below the
    // neighbour's roof the two free ends stop at the mapped corner.
    function offset(x,z,j,depth,stop) {
        if (stop) return [x+nx*depth,z+nz*depth];
        const [u,v] = normal[j], k = depth/(1+nx*u+nz*v);
        return [x+(nx+u)*k,z+(nz+v)*k];
    }
    function band(lo,hi,depth,full) {
        const a = offset(ax,az,(i+ring.length-1)%ring.length,depth,!full&&i===1);
        const b = offset(bx,bz,next,depth,!full&&i===5);
        const at = ([x,z],y) => [x,y,z];
        const front = (low,high,c) => mb.wall(...a,...b,low,high,nx,nz,c);
        front(lo,lo+.075,shade);
        front(lo+.075,hi-.092,wallCol);
        front(hi-.092,hi-.062,shade);
        front(hi-.062,hi,lip);
        mb.face4([ax,lo,az],[bx,lo,bz],at(b,lo),at(a,lo),shade,[0,-1,0]);
        mb.flatQuad(ax,az,bx,bz,...b,...a,hi,coping);
        if (!full && i===1) mb.wall(ax,az,...a,lo,hi,-nz,nx,shade);
        if (!full && i===5) mb.wall(...b,bx,bz,lo,hi,nz,-nx,shade);
        // Fine joints across the pale faces share the existing detail mesh.
        const joints = Math.round(L/3.15);
        for (let j=1; j<joints; j++) {
            const x = ax+(bx-ax)*j/joints+nx*(depth+.012);
            const z = az+(bz-az)*j/joints+nz*(depth+.012);
            detail.wall(x-nz*.012,z+nx*.012,x+nz*.012,z-nx*.012,lo+.075,hi-.092,nx,nz,shade);
        }
    }
    if (shared) plane(y0,28.8,wallCol);
    else {
        plane(y0,.46,sill);
        plane(.46,3.06,glass[1],TILE.glass);
        plane(3.06,3.135,sill);
        plane(3.135,3.39,glass[2],TILE.glass);
        // The long elevations have three broad groups of glazing,
        // separated by continuous piers. The clipped corners remain open.
        if (L>20) {
            const span=(L-.66)/3;
            for(let j=0;j<=3;j++){
                const u=.33+span*j;
                box(u,y0,.629,h-y0-.21,.372,.37,lip,mb);
                box(u,3.25,.661,.27,.409,.372,wallCol);
            }
            for(let row=0;row<8;row++){
                const bottom=4.2+pitch*row;
                const height=pitch-(row===7?1.63:1.32);
                for(let j=1;j<18;j++) if(j%6) {
                    const u=.33+j*span/6;
                    const [x,z]=at(u,.035);
                    detail.wall(x-nz*.038,z+nx*.038,x+nz*.038,z-nx*.038,bottom,bottom+height,nx,nz,sill);
                }
            }
        }
        if (i===3) {
            // NE 4th Street. The Fana entrance view shows two strips of
            // lettering above the middle bay and an apron with four steps.
            const mid=L/2, metal=rgb('#acb4b7'), stone=rgb('#666962');
            // Paved forecourt in the entrance photograph. Keep the apron
            // within the width of the front and clear of any mapped road.
            const court=[at(0,0),at(L,0),at(L,5.8),at(mid+4,5.8),at(mid+4,10.5),
                at(mid-4,10.5),at(mid-4,5.8),at(0,5.8)];
            if(site && !site.polyOnRibbon(court)){
                const paving=rgb('#a39f96');
                site.ground.flatQuad(...court[0],...court[1],...court[2],...court[7],.132,paving,.25);
                site.ground.flatQuad(...court[6],...court[3],...court[4],...court[5],.132,paving,.25);
            }
            box(mid,.82,5.52,2.55,.06,.052,rgb('#24363a'));
            for(const t of [-2.7,-1.44,-.69,.69,1.44,2.7])
                box(mid+t,.82,.084,2.55,.155,.113,metal);
            for(const t of [-.62,.62]) box(mid+t,1.57,.049,.51,.21,.08,lip);
            box(mid,3.299,5.52,.099,.17,.11,metal);
            for(const side of [-1,1]) {
                box(mid+side*9.23,.31,8.36,.76,.183,.18,shade);
                box(mid+side*9.23,1.07,8.4,.073,.214,.212,lip);
            }
            for(let step=0;step<4;step++){
                const d=1.42-step*.33;
                box(mid,y0+step*.16,5.79,.16,d,d-.002,stone);
                box(mid,y0+step*.16+.124,5.81,.035,d+.018,.043,metal);
            }
            for (const [label,y,w,depth] of [['10655',3.798,1.62,.264],['KeyBank Building',7.05,5.85,.217]]) {
                const [x,z] = at(mid,depth);
                lettering?.(label,x,z,w,y);
            }
        }
        band(3.39,4.2,.23,false);
    }
    for (let row=shared?7:0; row<8; row++) {
        const bottom = 4.2+pitch*row, top = bottom+pitch;
        if (shared) plane(28.8,bottom,sill);
        const head = top-(row===7?1.63:1.32);
        plane(bottom,head,glass[(row+1)%4],TILE.glass,row+1);
        band(head,top,.18,row===7);
    }
    return true;
}
