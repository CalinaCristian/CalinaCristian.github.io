// Measured OSM edge widths and photographed street sides. Dimensions of
// shop openings and projecting bays are estimates. See route-profiles.md.
import { rgb, shadeRgb } from './geobuild.js';
import { TILE, TILE_GRID } from './world-shared.js';

const fronts = {
    //                                      outward direction, width, storey
    w230288962:  { dx:0, dz:-1, span:8.37, storey:2.58 },
    w1449310927: { dx:0, dz:1, span:8.57, storey:2.94 },
    w245414383:  { dx:1, dz:0, span:10.44, storey:3.28 },
    w245414406:  { dx:1, dz:0, span:10.09, storey:3.85 },
    w245407580:  { dx:1, dz:0, span:8.42, eaves:6.5 },
    w1068718932: { dx:.305, dz:.952, span:11.86, eaves:19.2 },
    w1068718933: { dx:-.053, dz:-.999, span:15.64, eaves:3.7 },
    w245414399:  { dx:1, dz:0, span:6.98, storey:3.34 },
    w1100942503: { dx:1, dz:0, span:9.54, storey:2.97 },
    w41336917:   { dx:-1, dz:0, span:10.81, storey:4.15 },
    w203630332:  { dx:0, dz:1, span:20.54, storey:3.38 },
    w1203914865: { dx:-1, dz:0, span:3.83, counter:true },
    w1449310958: { dx:1, dz:0, span:15.81, cafe:true },
};

// Select a *single* edge independent of vertex order. A side alley, party
// wall, subdivided outline or changed source height must not inherit a shop.
export function fitRouteFront(b, ccw, height) {
    const f = fronts[b.sourceId];
    if (!f || !b.reviewedHeight || b.minH > 0 || b.assembly || b.passages?.length ||
        b.overlapCut || b.sourceSurface || b.assemblySurface || b.holes?.length ||
        (b.reviewedNoShopfront && !f.counter && !f.eaves)) return -1;
    let k = -1;
    for (let i=0; i<b.ring.length; i++) {
        const [x,z] = b.ring[i], [u,v] = b.ring[(i+1)%b.ring.length];
        const L = Math.hypot(u-x,v-z);
        if (Math.abs(L-f.span) > .12 || (ccw?1:-1)*((v-z)*f.dx-(u-x)*f.dz) < .97*L) continue;
        if (k !== -1) return -1;
        k = i;
    }
    if (k === -1) return -1;
    if (f.eaves) return b.reviewedNoShopfront && Math.abs(height-f.eaves)<.02 ? k : -1;
    if (f.counter || f.cafe) {
        if (Math.abs(height-(f.counter?2.9:3.88)) > .02) return -1;
        b.signY = f.counter ? 2.46 : 3.21;
    } else {
        if (height < .18 + f.storey + 1.7) return -1;
        b.flags |= 1;
        b.gfh = f.storey;
        b.shopFaces = b.ring.map((_,i)=>i===k);
        if (f.storey < 3) b.signY = f.storey-.29;
    }
    return k;
}

// The photograph from Tudor Vianu shows the east return of 41 as well.
// It meets the right end of the surveyed street wall in either winding.
export function vianuReturn(b,front,k,ccw,nx,nz,L) {
    return b.sourceId==='w1068718932' && front>=0 && Math.abs(L-12.82)<.12 &&
        .952*nx-.306*nz>.998 && k===(front+(ccw ? -1 : 1)+b.ring.length)%b.ring.length;
}

// These treatments are fitted to the photographed source walls. Elsewhere
// ordinary shop geometry, including the tenant furniture, is retained.
export function emitRouteFront(mb,detail,id,face,wall,opening) {
    const {ax,az,bx,bz,nx,nz,L,y0,h} = face;
    const ux=(bx-ax)/L, uz=(bz-az)/L, yaw=Math.atan2(ux,uz);
    const point=(s,d,y)=>[ax+s*ux+d*nx,y,az+s*uz+d*nz];
    const box=(s,y,w,H,d,col,o=d*.45)=>detail.box(ax+s*ux+nx*o,y,az+s*uz+nz*o,d,H,w,yaw,col);
    const pane=(a,b,lo,hi,col,tile=-1,count=1)=>
        mb.wall(ax+a*ux,az+a*uz,ax+b*ux,az+b*uz,lo,hi,nx,nz,col,0,count/(TILE_GRID[tile]?.[0]||1),0,1/(TILE_GRID[tile]?.[1]||1),tile);
    const metal=rgb('#494946'), sill=shadeRgb(wall,.73);
    if (id==='w1068718932' || id==='w1068718933') {
        const block=(x,...args)=>box(uz*nx-ux*nz>0 ? L-x : x,...args);
        const iron=rgb('#39322f'), cream=rgb('#e3d8c5'), glass=rgb('#51585b');
        if (id==='w1068718933') {
            // Low windowless frontage except for three high vents. The
            // metal gate on the adjoining lot is outside this outline.
            const salmon=rgb('#c59f86');
            pane(0,L,y0,.87,salmon);
            pane(0,L,.87,h,wall);
            for (let i=1;i<5;i++) block(L/2,y0+(.87-y0)*i/5,L,.014,.024,shadeRgb(salmon,.74));
            block(L/2,.835,L,.047,.072,shadeRgb(salmon,1.16));
            block(L/2,h-.093,L,.079,.163,metal);
            for (const x of [6.46,12.22,14.38]) {
                block(x,2.08,.412,.478,.078,cream);
                block(x,2.119,.316,.39,.054,glass,.095);
                block(x,2.061,.49,.044,.168,sill);
            }
            for (const x of [.1,L-.1]) block(x,y0,.085,h-y0,.079,metal,.065);
            return true;
        }
        const side=nx>.9, render=rgb('#d0b185'), ground=2.94, cap=h-2.57, pitch=(cap-ground)/4;
        pane(0,L,y0,ground,shadeRgb(render,.66));
        pane(0,L,ground,h,render);
        const panePair=(x,y,w,height,d)=>{
            block(x,y,w,height,.074,iron,d);
            for(const sign of [-1,1]) block(x+sign*w/4,y+.085,w/2-.084,height-.16,.048,glass,d+.048);
        };
        const bars=(x,y,w,d)=>{
            for (let j=0;j<5;j++) block(x,y+.21*j,w,j===4 ? .047 : .029,.035,metal,d);
            for (const s of [-1,1]) block(x+s*(w-.09)/2,y,.042,.872,.05,metal,d);
        };
        if (side) {
            block(.51,ground,1.01,h-ground,.154,render);
            block(1.92,ground,1.23,h-ground,.096,shadeRgb(wall,.62));
            block(3.33,ground,1.48,h-ground,.193,render);
            for (let i=0;i<4;i++) {
                const y=ground+i*pitch;
                panePair(1.92,y+.52,.89,1.82,.074);
                panePair(5.45,y+.19,2.31,2.44,.06);
                block(5.45,y,2.79,.173,1.044,cream);
                block(5.45,y+.163,2.79,.72,.127,cream,.888);
                for(const s of [-1,1]) block(5.45+s*1.34,y+.15,.11,.75,.89,cream);
                bars(5.45,y+.9,2.75,.881);
            }
            // Open screen over the set-back terrace.
            for(let j=0;j<12;j++) block(4.23+j*.411,cap+.139,.052,1.87,.233,metal);
            for(let j=0;j<3;j++) block(6.5,cap+.32+j*.791,4.66,.056,.252,metal);
        } else {
            // Projected brown frame, full-height left loggias and
            // flush right French windows on the four main upper levels.
            block(1.86,y0,2.66,ground-y0,.108,shadeRgb(wall,.54));
            panePair(2.12,y0+.028,1.54,2.29,.091);
            panePair(6.43,y0+.59,3.58,1.68,.066);
            block(2.08,2.52,3.28,.106,.654,cream);
            block(2.01,ground,2.56,cap-ground,.076,shadeRgb(wall,.36));
            for(const [x,w] of [[.37,.75],[5.01,3.45],[9.53,.96]])
                block(x,ground,w,cap-ground,.577,wall);
            for (let i=0;i<4;i++) {
                const y=ground+i*pitch;
                panePair(2.01,y+.19,2.02,2.35,.082);
                block(2.01,y,2.57,.171,.679,cream);
                block(2.01,y+.16,2.56,.469,.141,cream,.539);
                bars(2.01,y+.615,2.53,.543);
                panePair(7.89,y+.28,2.37,2.46,.179);
                block(7.89,y,2.38,.259,.577,wall);
                block(7.89,y+2.73,2.38,pitch-2.73,.577,wall);
                bars(7.89,y+.32,2.33,.526);
            }
            block(5.01,cap,10.018,.31,.602,wall);
            block(5.01,cap+.291,10.018,.05,.655,metal);
            block(L-.39,ground,.776,h-ground,.14,shadeRgb(render,.87));
            block(L/2,h-.092,L,.078,.168,metal);
        }
        return true;
    }
    if (id==='w245407580' || id==='w245414399' || id==='w1100942503') {
        // The three Calea Floreasca elevations face east. Model dimensions
        // run from the viewer's left, independent of the ring winding.
        const s=x=>uz*nx-ux*nz>0 ? L-x : x;
        const trim=rgb('#eee9dc'), glass=rgb('#3d4950');
        const block=(x,...args)=>box(s(x),...args);
        const normal=[nx,0,nz];
        // Keep the shop UV phase in step with the interior at the first
        // jamb of each opening. The solid piers need their own wall faces.
        const ground=(piers,top,tint)=>{
            let prior=0;
            for (const [left,right] of piers) {
                const a=s(left), b=s(right), lo=Math.min(a,b), hi=Math.max(a,b);
                const tile=opening(lo,hi,top);
                const pier=s(prior);
                pane(Math.min(pier,a),Math.max(pier,a),face.base,y0,tint);
                mb.wall(ax+lo*ux,az+lo*uz,ax+hi*ux,az+hi*uz,face.base,top,nx,nz,trim,0,(hi-lo)/16,0,1,tile);
                pane(lo,hi,top,y0,tint);
                prior=right;
            }
            pane(Math.min(s(prior),s(L)),Math.max(s(prior),s(L)),face.base,y0,tint);
        };
        const arch=(x,base,spring,r,frame)=>{
            // Stone reveal and glass follow the same semicircular head.
            // Keep the glazing behind the muntins and the projecting trim.
            const arc=(i,R,d)=>point(s(x+R*Math.cos(i*Math.PI/16)),d,spring+R*Math.sin(i*Math.PI/16));
            const foot=point(s(x),.05,spring);
            for (let i=0;i<16;i++) {
                detail.face3(foot,arc(i,r,.05),arc(i+1,r,.05),glass,normal);
                detail.face4(arc(i,r,.115),arc(i,r+.095,.115),arc(i+1,r+.095,.115),arc(i+1,r,.115),frame,normal);
                detail.face4(arc(i,r,.05),arc(i,r,.115),arc(i+1,r,.115),arc(i+1,r,.05),frame,null);
                detail.face4(arc(i,r+.095,0),arc(i,r+.095,.115),arc(i+1,r+.095,.115),arc(i+1,r+.095,0),frame,null);
            }
            block(x,base,2*r,spring-base,.05,glass,.025);
            for(const sign of [-1,1]) block(x+sign*(r+.0475),base,.095,spring-base,.115,frame,.0575);
            block(x,base-.085,2*r+.36,.085,.21,trim);
            block(x,base,.052,spring-base+r,.045,frame,.078);
            block(x,spring-.038,2*r,.063,.05,frame,.094);
        };
        pane(0,L,y0,h,wall);
        if (id==='w245407580') {
            const blue=rgb('#8594a0'), slate=rgb('#34465c');
            block(L/2,y0,L,1.79-y0,.055,blue);
            block(L/2,1.75,L,.1,.15,trim);
            block(L/2,h-.24,L+.24,.16,.38,trim);
            block(L/2,h-.1,L+.62,.1,.78,slate);
            for(const x of [L*.13,L*.51,L*.88]) {
                block(x,1.85,.22,h-2.2,.11,trim);
                block(x,h-.38,.42,.14,.19,trim);
            }
            for(const x of [L*.31,L*.7]) {
                arch(x,3.38,4.98,.795,trim);
                for(const dir of [-1,1]) block(x+dir*.41,3.38,.033,2.27,.041,trim,.078);
                for(const y of [3.95,4.5]) block(x,y,1.56,.031,.029,trim,.071);
                block(x,2.19,1.54,.79,.074,blue);
                block(x,.55,1.04,1.38,.116,trim,.1);
                block(x,.64,.84,1.2,.055,glass,.167);
                for(let i=-2;i<=2;i++) block(x+i*.16,.64,.029,1.2,.045,metal,.216);
            }
        } else if (id==='w245414399') {
            // Two display windows below a continuous row of four openings.
            block(L/2,h-.18,L+.09,.175,.23,trim);
            block(L/2,h-.94,L*.76,.11,.19,sill);
            for(let j=0;j<4;j++){
                const x=(.23+.162*j)*L;
                block(x,y0+.75,.91,1.89,.095,trim);
                block(x,y0+.835,.74,1.71,.053,glass,.104);
                block(x,y0+.67,.99,.085,.22,trim);
                block(x,y0+2.36,.74,.04,.048,metal,.15);
            }
            for(const x of [.52,L-.52]) block(x,y0,.072,h-y0-.18,.09,rgb('#a26445'),.089);
            for(const x of [.287*L,.713*L]) block(x,y0-.05,L*.36,.13,.32,trim);
            ground([[.7,3.05],[L-3.05,L-.7]],y0-.14,rgb('#c29b75'));
        } else {
            // No. 85. The right-hand bay is higher than the tiled skirt
            // over the lower left half. A dormer breaks its slope.
            const split=L*.57, tile=rgb('#975337'), frame=rgb('#624537');
            const p=(x,y,d)=>point(s(x),d,y);
            const top=h-.6, bottom=y0+.42;
            detail.face4(p(0,bottom,.71),p(split,bottom,.71),p(split,top,0),p(0,top,0),tile,[nx,.4,nz]);
            for(const x of [0,split]) detail.face3(p(x,bottom,0),p(x,bottom,.71),p(x,top,0),tile,x===0?[0,0,1]:[0,0,-1]);
            block(split/2,bottom-.12,split,.12,.78,frame,.34);
            block(split*.53,bottom+.32,1.97,1.06,.63,frame,.356);
            block(split*.53,bottom+.4,1.82,.89,.05,glass,.68);
            block(split*.53,bottom+.4,.075,.89,.055,trim,.711);
            block(split*.53,bottom+1.38,2.14,.12,.85,tile,.382);
            const mid=(split+L)/2;
            for(const j of [-1,0,1]) arch(mid+j*.91,y0+.65,y0+(j?1.37:1.81),j ? .295 : .37,frame);
            block(mid,h-.13,L-split,.13,.43,tile);
            ground([[.79,4.68]],y0-.41,wall);
            block(split/2,y0-.41,split*.76,.64,.11,rgb('#223f85'));
            arch(mid,1.04,2.17,.72,trim);
            block(mid,1.065,1.35,1.05,.033,rgb('#466785'),.048);
            block(mid,face.base,L-split,.32,.075,metal);
        }
        return true;
    }
    if (id==='w1203914865') {
        // STB ticket booth. Keep the solid back and provide a small
        // transaction window, rather than fitting a walk-in retail room.
        const mid=L/2;
        pane(0,L,y0,h,wall);
        box(mid,.28,L-.06,.67,.045,sill);
        box(mid,1,2.62,1.08,.05,metal);
        for(const s of [mid-.635,mid+.635]) box(s,1.05,1.19,.98,.035,rgb('#496071'),.061);
        box(mid,1.02,.46,.23,.12,metal,.09);
        box(mid,.935,2.89,.076,.38,rgb('#777c7e'));
        box(mid,2.055,2.85,.11,.26,sill);
        box(mid,h-.13,L+.14,.13,.24,metal);
        return true;
    }
    if (id==='w1449310958') {
        // One central opening on Vasile Alecsandri, with tall window
        // pairs to either side. Do not replace the house with a mall.
        const lo=L/2-2, hi=lo+4, top=3.56;
        pane(0,lo,y0,h,wall,TILE.eclectic,2);
        pane(hi,L,y0,h,wall,TILE.eclectic,2);
        pane(lo,hi,y0,top,rgb('#e0cfb9'),opening(lo,hi,top,'cafe'));
        pane(lo,hi,top,h,wall);
        for(const s of [lo,hi]) box(s,y0,.22,top-y0,.16,sill);
        box(L/2,top-.04,4.56,.14,.24,sill);
        box(L/2,h-.15,L,.12,.17,wall);
        return true;
    }
    if (id==='w41336917') {
        const gold=rgb('#f3c52a'), strip=.59;
        pane(0,L,y0,y0+strip,gold);
        pane(0,L,y0+strip,h,rgb('#899da6'),TILE.glass,10);
        for (let i=0;i<=10;i++) box(.04+i*(L-.08)/10,y0+strip,.083,h-y0-strip,.095,wall);
        box(L/2,y0-.065,L+.11,strip+.07,.18,gold);
        box(L/2,h-.1,L,.1,.12,wall);
        return true;
    }
    if (id!=='w245414406') return false;
    // Looking west, the bow projects over the left part of the shop.
    // Both end points meet the straight elevation, with an enclosed
    // soffit and cap. Normal direction follows the curve of each pane.
    const start=L*.365, levels=3, step=(h-y0)/levels, glass=rgb('#596571');
    pane(0,start,y0,h,wall);
    for(let j=0;j<levels;j++) {
        const lo=y0+j*step+.84;
        box(start*.49,lo,start*.66,1.71,.06,metal);
        box(start*.49,lo+.065,start*.62,1.58,.038,glass,.068);
        box(start*.49,lo,.064,1.71,.056,metal,.1);
        box(start*.49,lo-.06,start*.71,.09,.18,sill);
    }
    const depth=t=>1.02*4*t*(1-t);
    for(let i=0;i<10;i++) {
        const t=i/10, u=(i+1)/10, a=start+t*(L-start), b=start+u*(L-start);
        const d=depth(t), e=depth(u), slope=(e-d)/(b-a), scale=1/Math.hypot(1,slope);
        const left=point(a,d,0), right=point(b,e,0);
        const strip=(from,to,c)=>mb.wall(left[0],left[2],right[0],right[2],from,to,
            (nx-ux*slope)*scale,(nz-uz*slope)*scale,c);
        for(let j=0;j<levels;j++) {
            const base=y0+j*step, lo=base+.84, hi=lo+1.71;
            strip(base,lo-.09,wall);
            strip(lo-.09,lo,sill);
            strip(lo,hi,i===0||i===9 ? wall : i%3===1 ? shadeRgb(glass,.76) : glass);
            strip(hi,base+step,wall);
            if(i>0) box(a,lo,.065,hi-lo,.085,metal,d);
        }
        for(const [y,up,col] of [[y0,-1,sill],[h,1,wall]]) {
            const p=point(a,0,y), q=point(b,0,y), r=point(b,e,y), s=point(a,d,y);
            if(e>0) mb.face3(p,q,r,col,[0,up,0]);
            if(d>0) mb.face3(p,r,s,col,[0,up,0]);
        }
    }
    return true;
}
