// Street elevations shared by Floreasca and Romană. See research/axinte-uricariul.md.
import { rgb, shadeRgb } from './geobuild.js';
import { TILE } from './world-shared.js';

const trim=rgb('#e0d6c2'), shade=rgb('#343336'), sill=rgb('#807873'), wood=rgb('#693832');
const light=rgb('#83949a'), dark=rgb('#47525b'), zinc=rgb('#605956');

export function emitAxinte(solid,detail,id,{ax,az,bx,bz,nx,nz,L,y0,h},colour) {
    const n=id==='w1441697998'?13:id==='w1441697996'?21:id==='w373440315'?23:0;
    if (!n || nz<.99 || Math.abs(L-({13:8,21:5.7,23:9.05})[n])>.14 ||
        Math.abs(h-({13:9.54,21:6.65,23:6.52})[n])>.08 || y0>.2) return false;
    // Look north from the pavement, x increases towards number 23.
    const [ox,oz]=ax<bx?[ax,az]:[bx,bz];
    const yaw=Math.atan2(nz,-nx);
    const pt=(u,y,d)=>[ox+u*nz+nx*d,y,oz-u*nx+nz*d];
    const box=(u,y,w,rise,depth,c,d=.45*depth)=>{
        const [x,,z]=pt(u,0,d);
        detail.box(x,y,z,depth,rise,w,yaw,c);
    };
    const panel=(u,y,w,rise,d,c)=>{
        const [x,,z]=pt(u-w/2,0,d), [a,,b]=pt(u+w/2,0,d);
        detail.wall(x,z,a,b,y,y+rise,nx,nz,c);
    };
    const wall=(a,b,c,m)=>solid.wall(ax,az,bx,bz,a,b,nx,nz,c,0,L/3.3,0,(b-a)/3.2,TILE.plain+16*m);
    function window(u,y,w,rise,cols,rows,frame,glass) {
        box(u,y,w,rise,.105,frame);
        panel(u,y+.074,w-.15,rise-.148,.117,glass);
        for(let i=1;i<cols;i++) panel(u-w/2+i*w/cols,y+.04,.052,rise-.08,.132,frame);
        for(let i=1;i<rows;i++) panel(u,y+i*rise/rows-.015,w-.09,.048,.139,frame);
        box(u,y-.086,w+.17,.09,.24,sill);
    }
    if(n===13) {
        const grey=rgb('#887e70'), beam=rgb('#aea595');
        wall(y0,3.35,grey,7);
        wall(3.35,h,colour,8);
        for(const u of [.17,L/2,L-.17]) box(u,3.35,.335,h-3.35,.063,beam);
        for(const y of [3.35,6.33]) {
            box(L/2,y,L,.31,.089,beam);
            for(const u of [L*.25,L*.75]) window(u,y+.94,2.14,1.77,4,3,shade,dark);
        }
        window(L*.26,1.05,2.02,1.46,3,2,shade,rgb('#343634'));
        window(L*.75,2.11,2.03,.47,3,1,shade,dark);
    } else {
        wall(y0,h,colour,6);
        box(L/2,y0,L,.46,.09,shadeRgb(colour,.72));
        box(L/2,3.52,L,.106,.135,sill);
        box(L/2,3.626,L,.088,.169,trim);
        if(n===21) {
            for(const u of [L*.235,L*.758]) {
                window(u,.87,1.12,1.34,2,1,wood,light);
                window(u,2.36,1.12,.48,2,1,wood,dark);
                window(u,4.29,1.04,1.35,3,1,wood,light);
                box(u,5.69,1.31,.091,.119,trim);
                box(u,2.93,1.34,.097,.115,trim);
            }
            // Infilled central opening and worn plaster at the jambs.
            panel(L/2,.64,1.52,2.33,.038,rgb('#b6ada2'));
            for(const [x,y] of [[2.08,1.9],[2.19,2.58],[3.58,2.11],[3.6,2.32],[2.47,3.95]]) {
                panel(x,y,.26,.067,.048,rgb('#a4735a'));
                panel(x-.08,y+.08,.29,.061,.048,rgb('#93644a'));
            }
            box(L/2,4.72,.275,.31,.076,shadeRgb(colour,.83));
            box(L/2,4.76,.22,.215,.087,trim,.09);
            box(.34,y0,.076,h-y0,.082,zinc,.18);
        } else {
            for(const u of [L*.29,L*.49,L*.69]) {
                box(u,4.11,1.54,1.7,.078,trim);
                window(u,4.21,1.33,1.52,2,1,shade,dark);
            }
            // The lower bay has three pointed lights. Their timber reveals
            // sit forward of the roughcast and behind the continuous brow.
            const mid=L*.49, bay=rgb('#e0dcd3');
            box(mid,1.03,3.84,2.37,.45,bay);
            box(mid,.9,4.02,.15,.58,sill);
            box(mid,3.4,4.01,.11,.55,wood);
            for (const u of [mid-1.16,mid,mid+1.16]) {
                panel(u,1.09,.95,1.03,.451,shade);
                for(const side of [-1,1]) {
                    const arch=t=>pt(u+side*.475*(1-t*t),2.12+.66*t,.451);
                    for(let i=0;i<5;i++) detail.face3(pt(u,2.12,.451),arch(i/5),arch((i+1)/5),shade,[nx,0,nz]);
                    panel(u+side*.212,1.15,.337,.86,.467,dark);
                }
            }
            for(const y of [1.92,2.71]) {
                box(mid-2.55,y,1.02,.63,.37,trim);
                panel(mid-2.66,y+.1,.46,.43,.375,zinc);
            }
            box(L-.84,y0,.092,h-y0,.105,wood,.14);
        }
    }
    box(L/2,h-.125,L+.15,.135,.46,zinc);
    for(let i=.24;i<L;i+=.63) box(i,h-.235,.078,.13,.33,shade);
    return true;
}
