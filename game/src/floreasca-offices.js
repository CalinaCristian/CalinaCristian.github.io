// Individual frontages along the Rosetti drive. The screen at 60
// begins above the existing shop mesh. See research/floreasca-drive.md.
import { rgb, shadeRgb } from './geobuild.js';
import { TILE, TILE_GRID } from './world-shared.js';

// Aghireș 1B. Looking west from the Shop & Go node, the glass return
// is on the left. Only those two surveyed faces use this layout.
export function emitAghires(solid, detail, face, wall, unit) {
    const {ax,az,bx,bz,nx,nz,L,h,y0,yShop} = face;
    const front = nx > .96 && Math.abs(14.58-L) < .2 && bz < az;
    const side = nz > .96 && Math.abs(23.18-L) < .2 && bx > ax;
    if ((!front && !side) || Math.abs(h-17.6)>.01 || !(yShop>3.5 && yShop<5) || y0>=.86) return false;
    const ux=(bx-ax)/L, uz=(bz-az)/L, yaw=Math.atan2(ux,uz);
    const box=(s,y,w,r,d,col,z=d*.47) => detail.box(ax+s*ux+z*nx,y,az+s*uz+z*nz,d,r,w,yaw,col);
    const panel=(a,b,lo,hi,col,tile=-1) =>
        solid.wall(ax+a*ux,az+a*uz,ax+b*ux,az+b*uz,lo,hi,nx,nz,col,0,.25,0,1,tile);
    const trim=rgb('#aaa99e'), shade=rgb('#303139'), sill=rgb('#615c55');
    const red=rgb('#972328'), glass=rgb('#849da8'), step=(h-yShop)/4;
    const a=front?5.5:1.7, b=front?a+4:L-4.25, cols=front?5:12;
    // Split the backing wall at the door so only the actual glazed
    // entrance carries the shop atlas and its corresponding interior.
    const base=(left,right)=>{
        panel(left,right,y0,.86,sill);
        panel(left,right,.86,yShop,wall);
    };
    if (front) {
        base(0,a);
        base(b,L);
        const sign = {x:ax+3.15*ux+.115*nx, z:az+3.15*uz+.115*nz, nx,nz,
            width:3.46, height:.59, centreY:yShop-.42};
        panel(a,b,y0,yShop,rgb('#e3dbcf'),unit(a,b,sign));
    } else base(0,L);
    const run=front ? L : 2.24, end=L-run;
    box(end+run/2,yShop-.99,run,.22,.073,red);
    box(end+run/2,yShop-.77,run,.70,.075,shade);
    const cap=h-(front ? .7 : 1.12), depth=front ? .09 : .62;
    panel(0,a,yShop,h,wall);
    panel(b,L,yShop,h,wall);
    panel(a,b,yShop,cap,glass);
    panel(a,b,cap,h,wall);
    // Project the glazed return clear of the wall. Metal at slab level,
    // smaller vertical sections between floors and an overhanging cap.
    if (side) {
        box((a+b)/2,yShop,b-a,cap-yShop,depth,glass);
        box((a+b)/2,cap,b-a+.22,.18,depth+.3,trim);
    }
    for(let i=0;i<=cols;i++) box(a+i*(b-a)/cols,yShop,.066,cap-yShop,.14,trim,depth-.025);
    for(let i=0;i<=12;i++) box((a+b)/2,yShop+(cap-yShop)*i/12,b-a,.065,.1,trim,depth+.035);
    for(let i=1;i<4;i++) {
        const y=yShop+(cap-yShop)*i/4;
        box((a+b)/2,y-.45,b-a,.55,.03,rgb('#778992'),depth-.021);
    }
    for(let i=0;i<4;i++) {
        const y=yShop+i*step;
        const s=front?2.02:L-2.1, w=front?1.2:3.41, low=y+(front?1.07:1.57), r=front?1.29:.56;
        box(s,low,w,r,.056,shade);
        box(s,low+.055,w-.12,r-.12,.038,glass,.065);
        box(s,low-.07,w+.09,.092,.19,trim);
        if (!front) continue;
        const mid=L-1.59;
        box(mid,y+.16,1.62,step-.34,.08,shade);
        box(mid,y+.24,1.42,step-.52,.05,rgb('#627786'),.095);
        box(mid,y+.24,.055,step-.52,.045,trim,.133);
        box(mid,y-.01,2.62,.20,.94,wall);
        box(mid,y+1.16,2.58,.061,.058,shade,.85);
        for(let j=-3;j<=3;j++) box(mid+j*.42,y+.17,.035,1,.038,trim,.85);
        for(const dir of [-1,1]) box(mid+dir*1.26,y+1.16,.05,.061,.86,shade);
    }
    return true;
}

// Calea Floreasca 45, Property INDEX views 3, 5 and 6. These two short
// street ends have dark closed fronts below continuous sheet-metal eaves.
export function emitFloreasca45(solid,detail,id,{ax,az,bx,bz,nx,nz,L,h,y0},wall,label) {
    const blue = id==='w245414387';
    if ((!blue && id!=='w245414402') || nx<.97 || Math.abs(h-3.6)>.01 ||
        Math.abs(L-(blue?5.94:10.27))>.25) return false;
    const ux=(bx-ax)/L, uz=(bz-az)/L, yaw=Math.atan2(ux,uz);
    const iron=rgb('#2d2826'), glass=rgb('#343d43'), lintel=rgb('#a29581'), white=rgb('#e6decc');
    const trim=rgb(blue?'#1c2c44':'#704329'), base=rgb(blue?'#1c6096':'#be7645');
    const box=(s,y,w,r,d,col,z=d*.47)=>detail.box(ax+s*ux+z*nx,y,az+s*uz+z*nz,d,r,w,yaw,col);
    const u=s=>uz<0?s:L-s;
    // Every panel runs in ring order, even when the viewer reads the front backwards.
    const panel=(s,t,lo,hi,col)=>{
        const l=Math.min(u(s),u(t)), r=Math.max(u(s),u(t));
        solid.wall(ax+l*ux,az+l*uz,ax+r*ux,az+r*uz,lo,hi,nx,nz,col);
    };
    const top=blue?2.56:2.46, skirt=blue?.47:.58;
    const positions=blue?[.16,.414,.69,.886]:[.15,.346,.557,.761];
    let start=0;
    function pier(end) {
        panel(start,end,y0,skirt,base);
        panel(start,end,skirt,top,wall);
    }
    for (const [i,pos] of positions.entries()) {
        const door = i===2 || (blue && i===0);
        const mid=L*pos, w=blue?[1.1,1.03,.87,.74][i]:1.12;
        const lo=door?y0:blue?.92:.68, l=mid-w/2, r=mid+w/2;
        pier(l);
        if (!door) {
            panel(l,r,y0,skirt,base);
            panel(l,r,skirt,lo,wall);
            box(u(mid),lo-.084,w+.2,.084,.25,lintel);
        }
        panel(l,r,lo,top,door?trim:glass);
        for (const edge of [l,r]) box(u(edge),lo,.077,top-lo,.155,iron);
        box(u(mid),top-.04,w+.08,.087,.153,iron);
        box(u(mid),top-.32,w-.08,.04,.075,trim);
        if (door) {
            const rows=blue?1:3, cols=blue?2:3, unit=(w-.12)/cols;
            for (let j=0;j<cols;j++) for (let k=0;k<rows;k++)
                box(u(mid+(j-(cols-1)/2)*unit),.46+k*1.69/rows,unit-.045,1.69/rows-.069,.038,glass);
            box(u(mid-.085),1.04,.035,.25,.058,white,.088);
            box(u(mid),y0-.01,w+.06,.034,.34,lintel);
        } else if (!blue) {
            for(let j=0;j<9;j++) box(u(mid),lo+.124+j*.157,w-.08,.031,.043,iron);
        }
        start=r;
    }
    pier(L);
    panel(0,L,top,h,wall);
    box(L/2,h-.17,L,.1,.45,iron);
    for(const s of [.065,L-.065]) box(s,y0,.082,h-y0-.13,.094,iron,.115);
    if(blue) {
        for(const s of [.30,.56]) box(u(L*s),skirt,.19,h-.25-skirt,.119,white);
        for(let i=0;i<12;i++) box((i+.5)*L/12,h-.33,.069,.16,.35,lintel);
        box(u(L*.414),2.66,.61,.416,.33,white);
        for(let j=-3;j<=3;j++) box(u(L*.43),2.86+j*.046,2*Math.sqrt(.027-j*j*.002116),.032,.025,iron,.326);
        for(const [t,r,w,name] of [[.16,2.981,1.33,'Piese auto'],[.16,2.745,1.29,'& accesorii'],[.786,2.862,2.08,'AUTOMECANICA']])
            label(name,ax+u(t*L)*ux+.058*nx,az+u(t*L)*uz+.058*nz,w,r);
    } else {
        box(u(.463*L),2.58,.52,.37,.066,rgb('#172628'));
        label('Calea',ax+u(.463*L)*ux+.08*nx,az+u(.463*L)*uz+.08*nz,.33,2.84);
        label('Floreasca',ax+u(.463*L)*ux+.08*nx,az+u(.463*L)*uz+.08*nz,.48,2.686);
    }
    return true;
}

// The two street elevations beside the open plot at 40. The curtain of
// balcony rails is separate from the wall, so windows remain visible behind
// it at walking height. All solids share the existing district batches.
export function emitFloreascaBalconies(solid,detail,id,{ax,az,bx,bz,nx,nz,L,h,y0},plaster) {
    if (id==='w39348369' || id==='w162494211') {
        // South ends of Bach 11 and 14, viewed from Ceaikovski. Both run
        // east to west. The first has a narrow stack of three windows.
        const yellow=id==='w39348369';
        if (nz<.95 || ax<=bx || Math.abs(L-(yellow?12.17:12.08))>.18 ||
            Math.abs(h-(yellow?9.6:10.2))>.02 || y0>=.7) return false;
        const ux=(bx-ax)/L, uz=(bz-az)/L, yaw=Math.atan2(ux,uz);
        const box=(s,y,w,r,d,col,z=d*.47)=>detail.box(ax+s*ux+z*nx,y,az+s*uz+z*nz,d,r,w,yaw,col);
        solid.wall(ax,az,bx,bz,y0,.72,nx,nz,shadeRgb(plaster,.57));
        solid.wall(ax,az,bx,bz,.72,h,nx,nz,plaster);
        box(L/2,h-.13,L+.035,.126,yellow ? .24 : .085,rgb(yellow?'#765846':'#828482'));
        if (yellow) {
            const centre=L*.41, trim=rgb('#e2d9c7'), pane=rgb('#494849');
            for(let i=0;i<3;i++){
                const y=1.18+i*3.2;
                box(centre,y,1.63,1.47,.087,trim);
                for (const side of [-1,1]) box(centre+side*.386,y+.069,.715,1.33,.036,pane,.102);
                box(centre,y-.086,1.81,.093,.24,trim);
            }
        }
        return true;
    }
    const low = id === 'w1100942782', front = nx < -.95;
    if ((!low && id !== 'w245345978') || (!front && (low || nz > -.95))) return false;
    if (front ? L < 6 || L > 9 : L < 23 || L > 33) return false;
    if (low ? h-y0 < 3 || h-y0 > 4 : h-y0 < 9 || h-y0 > 11) return false;
    const ux=(bx-ax)/L, uz=(bz-az)/L, yaw=Math.atan2(ux,uz);
    // From north to south on the west wall, from west to east on the north return.
    const u=d=>(front ? uz : ux) > 0 ? d : L-d;
    const panel=(a,b,bottom,top,col)=>{
        const x=u(a), y=u(b), l=Math.min(x,y), r=Math.max(x,y);
        solid.wall(ax+l*ux,az+l*uz,ax+r*ux,az+r*uz,bottom,top,nx,nz,col);
    };
    const box=(at,width,bottom,rise,depth,col,out=depth*.45)=>
        detail.box(ax+u(at)*ux+out*nx,bottom,az+u(at)*uz+out*nz,depth,rise,width,yaw,col);
    const metal=rgb('#34343a'), pane=rgb('#37424a'), fascia=rgb('#525157'), rim=rgb('#22252a');
    if (low) {
        panel(0,L,y0,h,plaster);
        for (const at of [L*.37,L*.69]) {
            box(at,1.28,y0+1.06,1.55,.08,metal);
            box(at,1.17,y0+1.12,1.43,.055,rgb('#a9a49b'),.091);
            box(at,1.36,y0+1,.09,.19,plaster);
        }
        box(.35,.09,y0,h-y0,.12,metal);
        box(L/2,L,h-.1,.13,.25,rim);
        return true;
    }
    const base=y0+3.22, step=(h-base)/2;
    panel(0,L,y0,base,front ? rim : plaster);
    if (front) {
        box(L/2,L*.88,y0+.09,2.6,.1,pane);
        for (let i=0;i<5;i++) box(L*(.06+.22*i),.09,y0+.09,2.6,.17,rim);
    }
    function rail(a,b,y,depth) {
        const w=b-a, mid=(a+b)/2;
        box(mid,w,y-.29,.32,depth,fascia,depth/2-.012);
        for (const edge of [a+.03,mid,b-.03]) box(edge,.055,y+.03,1.01,.05,metal,depth-.06);
        box(mid,w,y+1.04,.045,.065,metal,depth-.06);
        for(let i=0;i<7;i++) box(mid,w-.08,y+.07+i*.136,.089,.038,metal,depth-.023);
    }
    for (let level=0; level<2; level++) {
        const y=base+level*step;
        panel(0,L,y,y+step,plaster);
        if (front) {
            const edge=level ? L*.27 : .16;
            box((edge+L)/2,L-edge,y,step-.32,.06,shadeRgb(plaster,.68));
            box(L*.49,1.93,y+.07,2.36,.11,rim);
            box(L*.49,1.77,y+.14,2.2,.045,pane,.122);
            box(L*.49,.055,y+.14,2.2,.05,metal,.164);
            box(L*.76,.54,y+1.1,1.24,.09,rim);
            box(L*.76,.42,y+1.16,1.12,.05,pane,.112);
            rail(L*.31,L*.89,y,1.04);
            box(L-.32,.64,y,step,1.08,plaster);
            box(L*.59,L*.66,y+step-.48,.48,1.03,plaster);
            box(L*.28,.71,y,step-.48,1.01,plaster);
            box(L*.155,L*.31,y-.29,.32,1.04,fascia,.508);
            box(L*.155,L*.302,y+.03,1,.035,rgb('#91a1a3'),.999);
            box(L*.155,L*.31,y+1.03,.042,.05,metal,1);
        } else {
            for (const centre of [L*.36,L*.77]) {
                box(centre,3.46,y+.07,2.36,.12,rim);
                box(centre,3.3,y+.14,2.19,.046,pane,.133);
                for (const dx of [-.55,.55]) box(centre+dx,.055,y+.14,2.19,.05,metal,.172);
                rail(centre-2.16,centre+2.16,y,.98);
            }
            for (const centre of [L*.155,L*.58]) {
                box(centre,1.64,y+1,1.35,.1,metal);
                box(centre,1.52,y+1.06,1.23,.045,rgb('#67717a'),.121);
                box(centre-.09,.048,y+1.06,1.23,.04,metal,.155);
            }
        }
    }
    box(L/2,L-.04,h-.06,.07,.18,metal);
    return true;
}

// The southern street elevations on Tudor Vianu have distinct setbacks.
// The garage at 31 sits on the short recessed segment of the OSM outline.
export function emitVianuFront(solid,detail,id,{ax,az,bx,bz,nx,nz,L,h,y0},plaster) {
    const bay=id==='w1068718926';
    if (!bay && id!=='w1068718915') return false;
    if (bay ? h-y0<13 || h-y0>14 : h-y0<10 || h-y0>11) return false;
    const south=nz>.91, side=nx<-.91;
    const garage=!bay && south && L>6 && L<7;
    if (!garage && !(south && (bay ? L>12 && L<13 : L>11 && L<12)) &&
        !(side && !bay && L>9 && L<10)) return false;
    const ux=(bx-ax)/L, uz=(bz-az)/L, yaw=Math.atan2(ux,uz);
    const box=(at,width,bottom,rise,depth,col,out=depth*.46)=>{
        const u=(south ? ux : uz)>0 ? at : L-at;
        detail.box(ax+ux*u+nx*out,bottom,az+uz*u+nz*out,depth,rise,width,yaw,col);
    };
    const frame=rgb('#35363a'), glass=rgb('#66727c'), rail=rgb('#8d999c');
    const backing=rgb('#545254'), base=y0+(bay?2.05:2.66);
    solid.wall(ax,az,bx,bz,y0,base,nx,nz,backing);
    solid.wall(ax,az,bx,bz,base,h,nx,nz,plaster);
    function window(at,width,y,rise,depth,pane=glass) {
        box(at,width,y,rise,depth,frame);
        const out=.96*depth;
        box(at,width-.16,y+.08,rise-.16,.042,pane,out+.015);
        box(at-.09,.056,y+.08,rise-.16,.058,frame,out+.058);
    }
    if (bay) {
        // Three levels above the entrance. The vertical strip on the right
        // returns around the corner beneath the solid projecting wall.
        const steel=rgb('#969491'), light=rgb('#9babab');
        box(L*.16,L*.29,y0,4.29,.08,rgb('#252527'));
        window(L*.65,L*.65,base,2.18,.11,light);
        box(L*.51,L*.51,base,.79,.22,plaster);
        for (const u of [.05,.295]) box(L*u,.32,y0,4.29,.37,steel,.49);
        box(L*.49,L*.94,y0+4.29,.27,.84,backing);
        box(L*.6,L*.449,y0+4.56,h-y0-4.56,.96,plaster);
        for (let i=0;i<2;i++) {
            const y=y0+4.56+3.29*i;
            window(L*.216,L*.318,y,2.88,.82,light);
            box(L*.216,L*.318,y+.96,.073,.065,frame,.84);
            box(L*.216,L*.318,y+2.88,.41,.82,steel);
        }
        window(L*.247,L*.216,y0+11.14,h-y0-11.14,.18);
        for (let i=0;i<4;i++) box(L*.216,L*.318,y0+11.2+.23*i,.044,.044,steel,.767);
        window(L*.913,L*.132,y0+4.63,1.91,.06);
        for (let i=0;i<3;i++) box(L*.913,L*.143,y0+4.7+.31*i,.048,.048,frame,.31);
        box(L*.46,L*.94,h-.1,.21,1.78,frame);
    } else {
        if (garage) {
            box(L*.47,L*.7,y0,2.22,.13,frame);
            for(let i=1;i<9;i++) box(L*.47,L*.7,y0+.24*i,.032,.045,backing,.141);
        }
        const at=L*(south && !garage ? .328 : .52), width=L*(south && !garage ? .433 : .71);
        if (south && !garage) box(L*.859,1.9,base,h-base-.27,.095,backing);
        for(let i=0;i<2;i++) {
            const y=base+.36+i*3.56;
            window(at,width,y,2.81,.153);
            box(at,width+.32,y-.21,.23,.93,frame);
            box(at,width+.17,y+.02,.88,.038,rail,.802);
            box(at,width+.22,y+.9,.045,.07,frame,.802);
            if (south && !garage) window(L*.859,1.76,y+.45,1.82,.159);
        }
        box(at-width/2-.36,.53,base,h-base,.89,plaster);
        box(at,width+.25,h-.85,.85,.87,plaster);
    }
    return true;
}

export function emitFloreascaOffice(solid, detail, id, face, glass) {
    const { ax, az, bx, bz, nx, nz, y0, h, L } = face;
    const tower = id === 'w245345975';
    if ((!tower && id !== 'w183889434') || L < 3 || h-y0 < 15) return false;
    const ux = (bx-ax)/L, uz = (bz-az)/L, yaw = Math.atan2(ux,uz);
    const wall = (a,b,lo,hi,c,tile=-1,cols=1,rows=1) => {
        const grid = TILE_GRID[tile];
        solid.wall(ax+a*ux,az+a*uz,ax+b*ux,az+b*uz,lo,hi,nx,nz,c,
            0,grid ? cols/grid[0] : 1,0,grid ? rows/grid[1] : 1,tile);
    };
    const trim = (s,w,lo,height,depth,c,offset=depth*.45) =>
        detail.box(ax+s*ux+nx*offset,lo,az+s*uz+nz*offset,depth,height,w,yaw,c);
    const cream = rgb('#ded8ca'), iron = rgb('#413b3c'), metal = rgb('#a4a5a2');
    if (tower && nx < -.9) {
        // Eight glazed floors under a pale top floor with a low rooftop rail.
        const step = (h-y0)/9, cap = h-step;
        wall(0,L,y0,cap,glass,TILE.glass,11,8);
        wall(0,L,cap,h,cream,TILE.bloc,6,1);
        for (let i=0; i<=11; i++) trim(.04+(L-.08)*i/11,.065,y0,cap-y0,.08,iron);
        for (let i=1; i<=16; i++) trim(L/2,L-.04,y0+i*step/2-.055,.055,.115,iron);
        trim(L/2,L,cap,.14,.29,metal);
        if (y0 > 3) {
            // The three light awnings sit under the shop sign on the south half.
            const start = az>bz ? L*.07 : L*.45, span = L*.16;
            const corner = (s,d) => [ax+s*ux+nx*d,y0-1.02-d*.25,az+s*uz+nz*d];
            for (let i=0; i<3; i++) {
                const a = start+span*i, b = a+span-.045;
                const points = [corner(a,.06),corner(b,.06),corner(b,1.77),corner(a,1.77)];
                detail.face4(...points,cream,[0,1,0]);
                const below = points.map(([x,y,z]) => [x,y-.052,z]);
                detail.face4(...below,shadeRgb(cream,.8),[0,-1,0]);
                detail.face4(points[0],points[3],below[3],below[0],iron,[-ux,0,-uz]);
                detail.face4(points[1],points[2],below[2],below[1],iron,[ux,0,uz]);
                trim((a+b)/2,b-a,y0-1.56,.105,.06,iron,1.77);
            }
        }
        trim(L/2,L-.6,h+.82,.06,.06,iron,-.31);
        for (let i=0; i<=8; i++) trim(.32+i*(L-.64)/8,.065,h,.85,.065,iron,-.31);
        // Rooftop equipment sits inboard of the roof edge, on the same detail batch.
        for (const s of [L*.14,L*.82]) {
            trim(s,1.7,h,1.35,1.2,metal,-2.1);
            for (const d of [-.53,.35]) {
                trim(s+d,.085,h+1.35,d<0 ? 3 : 2.2,.085,iron,-2.1);
                trim(s+d,.23,h+2.05,1.25,.19,metal,-2.22);
            }
        }
    } else if (tower) {
        if (nz < -.9) {
            // The north wall is mostly blank above the lower roofs.
            wall(0,L*.53,y0,h,cream);
            wall(L*.53,L*.84,y0,h,cream,TILE.bloc,2,10);
            wall(L*.84,L,y0,h,cream);
        } else {
            wall(0,L,y0,h,cream,TILE.bloc,Math.round(L/4.5),10);
            trim(L/2,L-.06,(y0+h)/2-.12,.2,.24,metal);
        }
    } else if (nx>.9 || nz>.9) {
        // Blue wraparound glazing with a vertical stack of red spandrels
        // at the north end of the street front and rear of the return.
        const cols = Math.max(4,Math.round(L/2.35)), step = (h-y0)/6;
        const red = rgb('#a04d48'), dark = shadeRgb(glass,.68);
        const end = nx>.9 ? az<bz : ax<bx;
        const split = end ? 0 : L*.75;
        wall(0,L,y0,y0+step,dark,TILE.glass,cols,1);
        for (let i=1; i<=4; i++) {
            const lo = y0+i*step;
            const a = end ? L*.25 : 0, b = end ? L : L*.75;
            wall(a,b,lo,lo+step,glass,TILE.glass,cols-2,1);
            wall(split,split+L*.25,lo,lo+step*.49,red);
            wall(split,split+L*.25,lo+step*.49,lo+step,dark,TILE.glass,2,1);
            trim(L/2,L-.06,lo-.08,.1,.25,metal);
            trim(L/2,L-.06,lo+step*.49,.07,.19,metal);
        }
        wall(0,L,h-step,h,glass,TILE.glass,cols,1);
        trim(L/2,L-.04,h-step,.17,.32,metal);
        trim(L/2,L-.04,h-.15,.15,.24,metal);
        for (let j=1; j<cols; j++) trim(j*L/cols,.075,y0,step,.12,iron);
    } else {
        wall(0,L,y0,h,cream);
    }
    return true;
}

// The roller door belongs to the small garage across its own plot.
// Its graphite surround does not extend across the parts shop next door.
export function emitGarageFront(solid,detail,{ ax,az,bx,bz,nx,nz,L,h,y0 },surround) {
    if (nx < .9 || L < 6 || h-y0 < 3.5) return false;
    const ux = (bx-ax)/L, uz = (bz-az)/L, yaw = Math.atan2(ux,uz);
    const a=L*.18, b=L*.84, top=h-.95;
    const steel = rgb('#c7c8c5'), dark = rgb('#32373a');
    const panel = (l,r,lo,hi,c) => solid.wall(ax+l*ux,az+l*uz,ax+r*ux,az+r*uz,lo,hi,nx,nz,c);
    panel(0,a,y0,top,surround);
    panel(a,b,y0,top,steel);
    panel(b,L,y0,top,surround);
    panel(0,L,top,h,surround);
    const ledge = (s,width,y,height,depth,c) => detail.box(ax+ux*s+nx*depth*.44,y,az+uz*s+nz*depth*.44,
        depth,height,width,yaw,c);
    for (let i=1;i<10;i++) ledge((a+b)/2,b-a,y0+(top-y0)*i/10,.023,.045,shadeRgb(steel,.56));
    for (const side of [a,b]) ledge(side,.15,y0,top-y0,.14,dark);
    ledge((a+b)/2,b-a+.17,top-.03,.14,.16,dark);
    ledge(L/2,L,h-.17,.17,.51,steel);
    return true;
}
