// Historic Electrecord entrance. ARCEN 13011, views 42288, 42289, 42291.
// In the local frame, x increases to the viewer's right. Positive d is
// towards the courtyard. The OSM projection itself remains the collider.
import { rgb, shadeRgb } from './geobuild.js';
import { TILE } from './world-shared.js';

const stone=rgb('#b4a08a'), ash=rgb('#807976'), cream=rgb('#d4c7b4');
const zinc=rgb('#64616a'), green=rgb('#a8ae9c'), oak=rgb('#b1997f');
const shadow=rgb('#3d3a40'), glass=rgb('#504e4e'), sky=rgb('#6f7a81');
const iron=rgb('#79797c'), deep=rgb('#26262a');

export function emitElectrecord(solid,detail,{ax,az,bx,bz,L,nx,nz,y0,h},colour) {
    if (Math.abs(h-9.4)>.045 || y0>.2 || nz<.8 || nx<.42 || nx>.61) return false;
    const centre=Math.abs(L-14.895)<.055;
    if (!centre && Math.abs(L-10.58)>.08 && Math.abs(L-3.62)>.06) return false;
    const x0=(ax+bx)/2, z0=(az+bz)/2, yaw=Math.atan2(nz,-nx), out=[nx,0,nz];
    const pt=(u,y,d)=>[x0+u*nz+d*nx,y,z0-u*nx+d*nz];
    function block(u,y,w,rise,d,c,depth=d+.01) {
        const [x,,z]=pt(u,0,d-depth/2);
        detail.box(x,y,z,depth,rise,w,yaw,c);
    }
    function panel(u,y,w,rise,d,c) {
        const [x,,z]=pt(u-w/2,y,d), [a,,b]=pt(u+w/2,y,d);
        detail.wall(x,z,a,b,y,y+rise,nx,nz,c);
    }
    function wall(y,top,c) {
        solid.wall(ax,az,bx,bz,y,top,nx,nz,c,0,L/3,0,(top-y)/3,6*16+TILE.plain);
    }
    function arch(u,y,r,t,d,frame,fill) {
        const p=(i,s,z)=>pt(u+s*Math.cos(i*Math.PI/12),y+s*Math.sin(i*Math.PI/12),z);
        for(let i=0;i<12;i++) {
            detail.face4(p(i,r,d),p(i,r+t,d),p(i+1,r+t,d),p(i+1,r,d),frame,out);
            if (fill) detail.face3(pt(u,y,d),p(i,r,d),p(i+1,r,d),fill,out);
        }
    }
    function window(u,y,w,rise,d,arched=false,bars=1) {
        block(u,y-.085,w+.16,rise+.155,d,shadow);
        panel(u,y,w,rise,d+.01,oak);
        panel(u,y+.08,w-.14,rise-.16,d+.025,y>=6?sky:glass);
        for(let i=1;i<=bars;i++) panel(u-w/2+w*i/(bars+1),y,.044,rise,d+.042,cream);
        if(arched) {
            arch(u,y+rise,w/2,.14,d+.058,shadeRgb(colour,1.08),shadow);
            arch(u,y+rise,w/2-.07,.07,d+.07,oak,glass);
            panel(u,y+rise-.05,w,.067,d+.082,cream);
        } else if (w>.8) panel(u,y+rise*.73,w,.052,d+.049,cream);
        block(u,y-.1,w+.23,.095,d+.115,cream);
    }

    block(0,y0,L,.29,.092,ash);
    if (!centre) {
        // Infilled arcs over pairs of windows on the beige wings.
        wall(y0,h,stone);
        const bays=Math.round(L/3.5);
        for (let i=0;i<bays;i++) {
            const u=(i+.5)*L/bays-L/2;
            arch(u,4.63,1.19,.26,.07,cream);
            for(const side of [-1,1]) block(u+side*1.32,.5,.26,4.14,.048,shadeRgb(stone,1.08));
            window(u,.92,1.87,1.71,.102,false,2);
            window(u,6.96,1.76,1.84,.102,false,2);
        }
        block(0,6.26,L,.16,.15,cream);
        block(0,h-.18,L,.18,.28,ash);
        return true;
    }

    wall(y0,6.39,colour);
    wall(6.39,h,stone);
    const pale=shadeRgb(colour,1.19), base=shadeRgb(colour,.78);
    // Recessed lattice gates, steps, lintel and the two bracketed jambs.
    block(0,.22,3.64,.11,.61,ash);
    block(0,.33,3.43,.11,.42,cream);
    block(0,.44,3.1,.1,.31,ash);
    panel(0,.54,3,2.16,.054,deep);
    for(let i=-10;i<=10;i++) panel(i*.134,.56,i===0?.09:.034,2.11,.082,iron);
    for(let i=0;i<=15;i++) panel(0,.56+i*.14,2.76,.033,.094,iron);
    block(0,2.71,2.24,.48,.14,shadow);
    panel(0,2.745,2.12,.412,.15,cream);
    // Five-row block lettering on the photographed nameplate.
    const glyph={E:[7,4,6,4,7],L:[4,4,4,4,7],C:[7,4,4,4,7],T:[7,2,2,2,2],
        R:[6,5,6,5,5],O:[7,5,5,5,7],D:[6,5,5,5,6]};
    for (const [i,g] of Array.from('ELECTRECORD').entries()) {
        for (const [row,bits] of glyph[g].entries()) for(let j=0;j<3;j++)
            if (bits & (4>>j)) panel((4*i+j-21)*.045,3.055-row*.056,.046,.057,.171,deep);
    }
    block(0,3.29,L,.16,.29,pale);
    block(0,3.45,L,.068,.22,base);
    block(0,6.21,L+.08,.19,.41,zinc);
    for(let i=-6;i<=6;i++) block(i*1.15,6.01,.12,.21,.244,base);
    // Condenser and the projecting staff above the door.
    block(2.64,3.56,.74,.48,.34,cream);
    for(let i=0;i<7;i++) panel(2.55,3.605+i*.057,.43,.035,.356,ash);
    detail.face4(pt(-.06,4.08,.25),pt(-.06,6.19,1.6),pt(.012,6.19,1.6),pt(.012,4.08,.25),zinc,out);
    const fabric = [rgb('#304479'),rgb('#efbe45'),rgb('#bb3934')];
    const fold = (s,v)=>pt(-.024-s*.87-.16*v,6.1-v*1.26-s*.53,1.55-v*.068-.17*s+.109*Math.sin(s*11));
    for(let i=0;i<9;i++) {
        const corners=[fold(i/9,0),fold((i+1)/9,0),fold((i+1)/9,1),fold(i/9,1)];
        detail.face4(...corners,fabric[Math.floor(i/3)],out);
        detail.face4(...corners,fabric[Math.floor(i/3)],[-nx,0,-nz]);
    }
    for (const side of [-1,1]) {
        block(side*1.59,.38,.21,2.93,.216,base);
        block(side*1.58,2.89,.34,.4,.33,base);
        for(const x of [2.61,5.98]) {
            block(side*x,1.26,.9,1.74,.048,base);
            window(side*x,1.45,.49,1.25,.083,false,0);
            for(let i=-1;i<=1;i++) panel(side*x+i*.117,1.47,.022,1.2,.154,deep);
        }
        for (const x of [.815,2.445,5.22,6.72]) window(side*x,4.08,1.06,1.03,.143,true);
        for (const x of [1.63,3.27,5.98]) {
            block(side*x,3.5,.17,1.64,.25,pale);
            block(side*x,5.09,.27,.115,.29,pale);
        }
        block(side*4.88,6.41,.46,2.96,.145,base);
        block(side*4.88,h-.19,.72,.19,.3,cream);
        window(side*3.95,6.94,1.13,1.79,.122,false,2);
        window(side*6.18,6.96,1.45,1.78,.116,false,2);
        block(side*(L/2+3.17)/2,9.19,L/2-3.17,.21,.32,ash);
    }
    // Attic pediment stays below the reviewed ridge. Two central lights,
    // flanked by blind arches, continue above the four small windows.
    block(0,6.43,6.35,2.96,.121,green);
    detail.face3(pt(-3.18,9.32,.14),pt(3.18,9.32,.14),pt(0,11,.14),green,out);
    detail.face3(pt(-3.18,9.32,-.25),pt(3.18,9.32,-.25),pt(0,11,-.25),green,[-nx,0,-nz]);
    for (const x of [-1.86,-.62,.62,1.86]) {
        window(x,6.93,.94,1.18,.176);
        if(Math.abs(x)<1) window(x,8.62,.93,.93,.18,true);
        else arch(x,8.65,.46,.115,.185,pale,shadeRgb(green,.73));
    }
    block(0,8.37,6.32,.095,.29,cream);
    for(const side of [-1,1]) {
        const x=3.29*side;
        detail.face4(pt(0,10.8,.275),pt(x,9.08,.275),pt(x,9.27,.275),pt(0,11,.275),ash,out);
        detail.face4(pt(0,11,.275),pt(x,9.27,.275),pt(x,9.27,-.25),pt(0,11,-.25),zinc,[0,1,0]);
    }
    return true;
}
