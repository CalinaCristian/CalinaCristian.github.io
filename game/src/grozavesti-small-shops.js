// Calea Plevnei and the two kiosks flanking the Faberrom driveway.
// Photographic references and limits in research/grozavesti-small-shops.md.
import { rgb } from './geobuild.js';
import { TILE } from './world-shared.js';
import { GRILL } from './shop-furniture.js';

// Exact order of source corners in decimetres, total height, OSM levels,
// roof shape and eave height. These are local treatments of the OSM shell.
export const SMALL_SHOPS = {
    w1558619730:['unit','4717,-6937 4765,-6980 4779,-6964 4825,-7006 4863,-6964 4769,-6880',4.2,1,'flat',4.2],
    w1453379410:['unit','5434,-6177 5537,-6249 5564,-6212 5464,-6144',3.2,1,'flat',3.2],
    w1158163404:['unit','-5608,7779 -5561,7778 -5513,7778 -5512,7856 -5607,7857',4.2,1,'flat',4.2],
    w1158163403:['unit','-5609,7693 -5514,7692 -5513,7778 -5561,7778 -5608,7779',4.2,1,'flat',4.2],
    w360811529:['unit','4882,-6978 4769,-6880 4825,-6861 4902,-6858 4967,-6875 4941,-6950 4901,-6936 4903,-6953',6.4,2,'hipped',5.58],
    w360811534:['unit','4742,-7124 4629,-7020 4689,-6955 4801,-7059',4.73403,1,'hipped',3.2]
};
const dark=rgb('#342e2e'), white=rgb('#ede9dc'), red=rgb('#973d42'), slate=rgb('#465365');

function wash({panel,box,panes,mb},{k,L,h,ax,az,bx,bz,nx,nz}) {
    if (k===0) {
        panes(.23,4.18,1.04,2.54,3,1,slate,.025);
        box(2.20,1.0,4.07,.07,.13,white);
        box(L/2,h-.26,L,.14,.18,slate);
        panel(4.30,L-.28,1.16,2.43,slate,.02);
    } else if (k===3) {
        const at=(u,y)=>[ax+(bx-ax)*u/L+nx*.024,y,az+(bz-az)*u/L+nz*.024];
        // Oblique blue strokes stop short of the upright blue sign.
        for (const u of [.18,1.86])
            mb.face4(at(u,2.92),at(u+.42,2.92),at(u+1.79,.51),at(u+1.36,.51),slate,[nx,0,nz]);
        box(L-.31,.26,.52,2.8,.12,rgb('#278cba'));
        box(L/2,h-.105,L,.105,.16,white);
    }
}

function house({panel,box,detail},{k,L,h}) {
    if (k!==1 && k!==2) return;
    box(L/2,h-.32,L,.32,.14,red);
    box(L/2,.18,L,.47,.08,rgb('#927b6c'));
    function sash(u,w,y,top,lights) {
        panel(u-w/2,u+w/2,y,top,white,.064);
        for (let j=0;j<lights;j++) {
            const a=u-w/2+j*w/lights;
            panel(a+.07,a+w/lights-.07,y+.14,top-.07,rgb('#849397'),.09,TILE.glass);
        }
        panel(u-w/2,u+w/2,top-.49,top-.425,white,.11);
        box(u,y,w+.08,.075,.175,white);
    }
    if (k===1) {
        sash(1.12,.84,.87,2.47,1);
        sash(1.12,.84,3.49,5.15,1);
        sash(3.74,1.68,.27,2.47,2);
        sash(3.74,.98,3.49,5.15,1);
    } else {
        sash(1.30,.95,.27,2.47,1);
        sash(1.30,.95,3.49,5.15,1);
        sash(4.76,3.30,.27,2.47,3);
        for (const u of [3.57,4.76,5.95]) sash(u,.88,u===4.76 ? 3.02 : 3.49,5.15,1);
        box(4.76,2.85,3.47,.14,.74,white);
        box(4.76,3.72,3.42,.052,.05,dark,.67);
        for (let i=0;i<=16;i++) box(3.07+i*.211,2.99,.028,.74,.028,dark,.67,detail);
        for (const u of [3.07,6.45]) box(u,3.72,.046,.052,.65,dark,.35);
    }
}

function roundSign({detail,box},{ax,az,bx,bz,nx,nz,L},letter) {
    const ux=(bx-ax)/L, uz=(bz-az)/L, y=3.16;
    box(3.1,y,.075,.08,.48,dark);
    // Both faces of the small projecting shingle look along the driveway.
    const p=(u,t)=>[ax+ux*u+nx*(.85+.5*Math.cos(t)),y+.50*Math.sin(t),az+uz*u+nz*(.85+.5*Math.cos(t))];
    const a=3.06, b=3.14;
    for (const sd of [-1,1])
        letter?.('La Românesc',3.1+sd*.065,y,.86,.245,.85,'#ede9dc','#8c3c2a',sd);
    for (let i=0;i<18;i++) {
        const t=i*Math.PI/9, v=(i+1)*Math.PI/9;
        for (const u of [a,b]) {
            const sign=u===a ? -1 : 1;
            detail.face3([ax+u*ux+.85*nx,y,az+u*uz+.85*nz],p(u,t),p(u,v),white,[sign*ux,0,sign*uz]);
        }
        detail.face4(p(a,t),p(a,v),p(b,v),p(b,t),red,[nx*Math.cos(t),Math.sin(t),nz*Math.cos(t)]);
    }
}

export function emitSmallShop(b,tools,edge,col,shops,displayId,tile,letter) {
    const {mb,panel,box}=tools, {k,L,y0,h,nx,nz,ax,az,bx,bz}=edge;
    const id=b.sourceId, coffee=id==='w1158163403', grill=id==='w1158163404', paint=id==='w360811534';
    const retail=coffee ? k<2 : grill ? k===2 : paint ? k===1 : id==='w1558619730' && k===5;
    if (!retail) {
        panel(0,L,y0,h,col);
        if (id==='w1453379410') wash(tools,edge);
        if (id==='w360811529') house(tools,edge);
        return;
    }
    // Keep UV shutters, room extents and signage on the same public face.
    const top=paint ? 2.6 : grill ? 2.69 : coffee ? 3.25 : 2.72;
    const phase=k*4, trade=coffee ? 1 : grill ? 7 : displayId || 10;
    const first=shops.bays.length;
    shops.wall(b,k,nx,nz,y0,top-y0,phase,tile,0,L,trade);
    // The gate hatch serves grill food. Behind hardware windows prefer
    // shelving to the generic lobby. A nearer tenant sign can still override.
    for (let j=first;j<shops.bays.length;j++) {
        const bay=shops.bays[j];
        if (grill) bay.mappedLayout=j===first ? GRILL : 13;
        if (!grill && !coffee && bay.slot===9) bay.mappedLayout=j===first ? 16 : 9;
    }
    mb.wall(ax,az,bx,bz,y0,top,nx,nz,col,phase/16,(phase+L)/16,0,1,tile);
    panel(0,L,top,h,col);
    box(L/2,top,L,.074,.11,dark);
    if (coffee) {
        box(L/2,h-.18,L,.18,.34,white);
        box(L/2,h-.48,L,.12,.094,rgb('#305739'));
        if (k===0) {
            for (const u of [L/2-1.53,L/2+1.53]) box(u,h,.085,.36,.10,dark,-.04);
            box(L/2,h+.34,4.68,1.07,.14,white,0);
            letter?.('FABERROM',L/2,h+.875,4.40,.93,.095,'#ede9dc','#233568');
        }
    } else if (grill) {
        box(L/2,h-.15,L,.15,.29,white);
        box(L/2,.86,L,.105,.24,dark);
        roundSign(tools,edge,letter);
    } else if (paint) {
        box(L/2,h-.09,L,.09,.14,red);
        box(L/2,top+.05,3.22,.45,.11,slate);
        letter?.('OSKAR',L/2,top+.275,3.16,.42,.13,'#263750','#ded9cc');
        box(L/2,2.05,L,.079,.096,dark);
    } else {
        // The stair and security grilles are on opposite sides of this
        // short diagonal wall. The higher-u end is left in the street photo.
        box(L-.91,.18,1.76,.115,.26,white);
        box(L-.91,.295,1.76,.115,.135,white);
        panel(.07,3.95,y0,1.12,col,.064);
        for (let j=0;j<5;j++) box(2.01,1.20+j*.275,3.74,.038,.04,dark,.103);
        for (const u of [.16,2.01,3.86]) box(u,1.11,.043,1.61,.046,dark,.106);
        box(2.01,1.08,3.82,.065,.139,white);
        letter?.('CONSUMABILE',.97,3.55,1.68,.37,.13,'#d5d3ca','#292d37');
    }
}
