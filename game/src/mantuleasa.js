// The OSM outline includes the salon at Mântuleasa 2 and the raised
// villa at Călărașilor 55. See research/calarasi-corners.md.
import { rgb, shadeRgb } from './geobuild.js';
import { TILE } from './world-shared.js';

const stone = rgb('#968775'), reveal = rgb('#705e4f'), timber = rgb('#573931');
const glass = rgb('#3d4144'), ochre = rgb('#cfaa79');

export function emitMantuleasa(solid,trim,{ax,az,bx,bz,L,nx,nz,y0,h},wall,unit) {
    const west = nx<-.99 && Math.abs(L-29.45)<.15;
    const south = nz>.98 && Math.abs(L-11.81)<.15;
    const corner = nx<-.87 && nz>.25 && Math.abs(L-2.87)<.1;
    if ((!west && !south && !corner) || Math.abs(h-6.05)>.015 || y0>.2) return false;
    const ux = (bx-ax)/L, uz = (bz-az)/L, yaw = Math.atan2(ux,uz);
    const at = (s,y,d)=>[ax+s*ux+d*nx,y,az+s*uz+d*nz];
    const base = shadeRgb(wall,.64), bright = shadeRgb(wall,1.16);
    function panel(a,b,lo,hi,col,tile=TILE.plain) {
        const u = tile===TILE.plain ? 3.2 : 4;
        solid.wall(ax+a*ux,az+a*uz,ax+b*ux,az+b*uz,lo,hi,nx,nz,col,0,(b-a)/u,0,1,tile);
    }
    function box(s,y,w,height,d,col,back=-.008) {
        const [x,,z] = at(s,y,back+d/2);
        trim.box(x,y,z,d,height,w,yaw,col);
    }
    function window(s,y,width,height) {
        box(s,y-.08,width+.18,height+.16,.09,reveal);
        box(s,y,width,height,.064,timber,.08);
        box(s,y+.085,width-.16,height-.17,.03,glass,.14);
        box(s,y,.056,height,.052,timber,.165);
        box(s,y+height*.73,width,.066,.052,timber,.165);
    }
    const span = west ? L-6.5 : L;
    panel(0,span,y0,1.33,base);
    panel(0,span,1.33,h,wall);
    for (const [y,r,d,c] of [[.38,.08,.062,stone],[.91,.085,.068,stone],[1.24,.17,.19,bright],
        [1.87,.095,.13,bright],[h-.53,.14,.17,bright],[h-.21,.21,.31,bright]]) box(span/2,y,span,r,d,c);
    const n = west ? 7 : corner ? 0 : 3;
    for (let i=0;i<n;i++) {
        const s = span*(i+.5)/n;
        window(s,2.09,1.13,2.53);
        for (const side of [-1,1]) box(s+side*.715,1.98,.19,2.87,.19,bright);
        box(s,1.9,1.81,.16,.27,bright);
        box(s,4.79,1.91,.165,.27,bright);
        const pediment = i%3===0;
        if (pediment) {
            const a = at(s-1.04,4.96,.195), b = at(s+1.04,4.96,.195), t = at(s,5.38,.195);
            trim.face3(a,b,t,bright,[nx,0,nz]);
            trim.face3(at(s-.71,5.01,.20),at(s+.71,5.01,.20),at(s,5.29,.20),stone,[nx,0,nz]);
        }
        if (west) box(s,.48,.93,.39,.09,glass);
    }
    if (west) {
        const centre = span+2.65, lo = centre-1.22, hi = centre+1.22, top = 3.05;
        const [x,centreY,z] = at(centre,3.48,.13);
        panel(span,lo,y0,top,ochre);
        panel(hi,L,y0,top,ochre);
        const tile = unit(lo,hi,top,{x,z,nx,nz,width:3.64,height:.69,centreY});
        panel(lo,hi,y0,top,rgb('#e3d9cb'),tile);
        panel(span,L,top,h,ochre);
        box(centre,3.09,3.8,.78,.12,timber);
        for (let i=0;i<4;i++) window(span+1.06+i*1.39,4.56,1.08,.94);
        box(span+3.25,4.35,5.92,.15,.21,bright);
        box(span+3.25,h-.18,6.5,.18,.29,timber);
    }
    return true;
}
