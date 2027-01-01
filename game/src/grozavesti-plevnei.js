// Calea Plevnei by the Basarab ramp. Evidence and limitations in research/grozavesti-plevnei.md.
import { rgb, shadeRgb } from './geobuild.js';
import { TILE } from './world-shared.js';

export const PLEVNEI_PROFILES={
    // vertices, first two points, total height, base, assembly, non-flat roof
    w458458364:[4,571.67,-626.13,549.59,-610.98,6.35,0,false,'hipped'],
    w458458376:[8,555.97,-643.21,552.47,-640.65,3.2,0,false],
    w1558619728:[6,508.59,-654.28,527.62,-665.48,2.9,0,false],
    w458458363:[9,550.07,-669.55,540.18,-664.24,2.9,0,false],
    w458458366:[9,530.36,-635.61,543.94,-647.03,14.5,0,false]
};

const light=rgb('#ede8d8'), dark=rgb('#3a3734'), glazing=rgb('#abc1c9');
function cornerHouse({L,k,h,y0,ax,az,bx,bz,nx,nz},col,{panel,panes,box,mb,detail}) {
    panel(0,L,y0,h,col,0,TILE.plain);
    panel(0,L,y0,.57,shadeRgb(col,.52),.02);
    box(L/2,h-.33,L,.16,.135,shadeRgb(col,1.13));
    box(L/2,h-.17,L,.11,.23,light);
    box(L/2,h-.06,L,.06,.27,dark);
    if (k!==1) return;
    const mid=L/2;
    // Shaped street parapet in front of the hip, with a vertical opening.
    const point=(u,y,d)=>[ax+(bx-ax)*u/L+d*nx,y,az+(bz-az)*u/L+d*nz];
    for(let i=0;i<12;i++) {
        const a=i*Math.PI/12, b=(i+1)*Math.PI/12;
        const u=mid-1.69*Math.cos(a), v=mid-1.69*Math.cos(b);
        const p=h+.22+.92*Math.sin(a), q=h+.22+.92*Math.sin(b);
        mb.face4(point(u,h-.14,.18),point(v,h-.14,.18),point(v,q,.18),point(u,p,.18),light,[nx,0,nz]);
        mb.face4(point(u,h-.14,-.08),point(v,h-.14,-.08),point(v,q,-.08),point(u,p,-.08),col,[-nx,0,-nz]);
        mb.face4(point(u,p,.18),point(v,q,.18),point(v,q,-.08),point(u,p,-.08),dark,[0,1,0]);
    }
    for (const s of [-1,1]) box(mid+s*1.69,h-.28,.21,.58,.38,light,.06);
    box(mid,h-.15,.32,1.02,.08,dark,.215);
    box(mid,h+.93,.52,.19,.1,shadeRgb(light,.7),.18);
    // The two clearly visible openings are left of the parapet centre.
    box(1.48,y0,1.13,2.23,.115,light);
    panel(1.06,1.9,y0,2.28,rgb('#a69884'),.13);
    for (const y of [.36,1.45]) box(1.48,y,.66,.68,.06,light,.159,detail);
    box(3.64,1.05,1.25,1.95,.08,light);
    panes(3.17,4.11,1.19,2.87,1,1,rgb('#777971'),.1);
    box(3.64,1,1.41,.12,.24,light);
    box(.23,y0,.11,h-y0,.12,dark,.22,detail);
}

function washHall({L,k,h,y0},col,{box,panel,panes,detail},letter) {
    if (k!==4) {
        panel(0,L,y0,h,shadeRgb(light,.67),0,TILE.plain);
        return;
    }
    panel(0,L,y0,h,col);
    panes(.18,3.73,.35,2.51,5,2,glazing,.045);
    // The garage door is closed to respect the solid building collision.
    box(5.86,y0,3.28,2.42,.11,rgb('#19374b'));
    for (let i=0;i<13;i++) box(5.86,.26+i*.173,3.17,.026,.046,rgb('#457087'),.127,detail);
    for(const u of [.11,3.89,L-.12]) box(u,y0,.24,h-y0,.14,col);
    box(L/2,2.55,L,.65,.19,col);
    for(let j=0;j<4;j++) {
        const tint=j%2 ? rgb('#447ba8') : light;
        for(let i=j%2;i<12;i+=2) {
            const x=.37+i*.62+.12*Math.cos(j+i);
            panel(x-.23,x+.23,2.62+j*.125,2.72+j*.125,tint,.202);
        }
    }
    box(L/2,3.13,L,.07,.23,rgb('#eeeae5'));
    for(const u of [4.61,7.11]) box(u,2.43,.085,1.42,.12,dark,.21);
    box(5.86,2.47,3.73,1.62,.15,light,.33);
    letter?.('SPALATORIE',5.86,3.64,3.53,.67,.422,'#ede8d8','#262628');
    letter?.('AUTO',5.86,2.92,1.65,.61,.422,'#ede8d8','#262628');
}

function shops(id,{L,k,y0,h},col,{box,panel,panes,detail}) {
    const pink=id==='w1558619728';
    panel(0,L,y0,h,col,0,TILE.plain);
    if (k!==(pink ? 5 : 2)) return;
    box(L/2,h-.095,L,.095,.25,dark);
    if (pink) {
        box(L*.52,y0,L*.65,1.7,.09,dark);
        panes(L*.22,L*.81,y0,1.8,3,1,rgb('#808785'),.102);
        box(L*.5,1.98,L*.68,.64,.12,rgb('#965644'));
        // No legible shop name in either photograph.
        box(L*.49,2.19,L*.4,.05,.08,rgb('#d79969'),.15,detail);
    } else {
        for (const u of [L*.24,L*.78]) panes(u-.78,u+.78,.83,1.97,3,1,glazing,.042);
        panes(L*.5-.96,L*.5+.96,y0,2.13,2,1,rgb('#767676'),.063);
        box(L/2,2.25,L-.18,.11,.96,rgb('#d6792f'));
        box(L/2,2.1,L-.18,.18,.09,rgb('#df862c'),.92);
        box(L/2,h-.35,L,.14,.16,light);
    }
}

function bank({L,k,h,y0},col,{box,panel,panes,detail},letter) {
    // Retain the working ground-floor shop and tenant sign under the office.
    panel(0,L,y0,h,k===6 ? col : shadeRgb(col,1.25),0,TILE.plain);
    if (k!==6) return;
    const gap=(h-y0)/4;
    for (let i=0;i<4;i++) {
        const y=y0+i*gap;
        panel(0,L,y,y+.04,dark,.025);
        panes(.18,L-.18,y+.12,y+gap-.4,4,1,glazing,.056);
        box(L/2,y+gap-.42,L-.25,.36,.2,light);
    }
    for (let j=1;j<25;j++) box(L*j/25,y0,.057,h-y0-.88,.18,dark,.222,detail);
    for (const x of [.14,L-.14]) box(x,y0,.28,h-y0,.37,light);
    box(L/2,h-1.06,L-.35,1.06,.16,light,.386);
    letter?.('CREDITCOOP',L/2,h-.55,L-.98,.79,.484,'#ede8d8','#223351');
}

export function emitPlevnei(id,edge,col,tools,letter) {
    if (id==='w458458364') cornerHouse(edge,col,tools);
    else if (id==='w458458376') washHall(edge,col,tools,letter);
    else if (id==='w458458366') bank(edge,col,tools,letter);
    else shops(id,edge,col,tools);
    return true;
}
