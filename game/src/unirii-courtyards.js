import { rgb, shadeRgb } from './geobuild.js';

// ARCEN 21465 and 3708. See research/bucharest-unirii.md for the two plans
// and the limits of the street photographs. Only the exposed sides below
// have dedicated modelling. Every other side keeps its district material.
function rearHouse(b) {
    return b.sourceId === 'w1173271586' && b.reviewedHeight && b.levels === 2 &&
        b.roofProfile?.shape === 'hipped' && b.roofProfile.eavesM === 5 && b.roofProfile.riseM === 2.2;
}

export function emitCourtyardWall(mb, detail, b, edge, wall) {
    const {ax,az,bx,bz,L,nx,nz,y0,h} = edge;
    if (!b.reviewedHeight || b.sourceColour || b.minH || y0 > .3) return false;
    if (b.sourceId === 'w245117553' && b.levels === 3 && h === 10.1 && b.roofProfile?.shape === 'flat')
        return streetBlock(mb,detail,edge,wall);
    const wing = b.sourceId === 'w1072534890' && b.levels === 1 && h === 4 && nz > .6 && b.roofProfile?.shape === 'flat';
    const house = rearHouse(b) && nz > .99 && L > 4 && L < 4.6;
    if (!wing && !house) return false;
    const ux=(bx-ax)/L, uz=(bz-az)/L, rot=Math.atan2(-uz,ux);
    const fill=(a,end,bot,top,c)=>mb.wall(ax+a*ux,az+a*uz,ax+end*ux,az+end*uz,bot,top,nx,nz,c);
    const trim=(u,y,w,ht,d,c)=>detail.box(ax+u*ux+nx*d/2,y,az+u*uz+nz*d/2,w,ht,d,rot,c);
    const glass=rgb('#3c4144'), ash=rgb('#a39988');
    // A short run of small, high windows in an otherwise plain curve.
    if (wing) {
        const count = L > 7.2 && L < 7.5 ? 2 : L > 7.5 && L < 7.9 ? 3 : 0;
        fill(0,L,y0,.44,ash);
        if (count) {
            const sill=1.82, head=2.60, span=count*.74;
            const middle = L/2+(ux>0?1:-1)*(count===2 ? -1.15 : 1.6);
            fill(0,L,.44,sill,wall);
            fill(0,L,head,h,wall);
            let start=0;
            for (let i=0; i<count; i++) {
                const mid=middle-span/2+.37+i*.74;
                fill(start,mid-.225,sill,head,wall);
                fill(mid-.225,mid+.225,sill,head,glass);
                start=mid+.225;
                trim(mid,sill-.04,.53,.045,.11,ash);
                for (const s of [-1,1]) trim(mid+s*.263,sill,.076,head-sill,.065,shadeRgb(wall,.81));
            }
            fill(start,L,sill,head,wall);
        } else fill(0,L,.44,h,wall);
        trim(L/2,h-.06,L,.06,.08,wall);
        return true;
    }
    // A vertex divides the house frontage beside the downpipe. The photo
    // shows the right-hand stack and the narrow light immediately to its left.
    const right=L<4.3, mid=L*(right ? .47 : .88), size=right ? .5 : .25;
    const u=ux>0?mid:L-mid;
    const wood=rgb('#5b3928'), lilac=rgb('#ad8b9c');
    fill(0,u-size,y0,h,wall);
    fill(u+size,L,y0,h,wall);
    let prev=y0;
    for (const sill of right?[.38,2.94]:[2.94]) {
        const head=sill+1.26;
        fill(u-size,u+size,prev,sill,wall);
        fill(u-size,u+size,sill,head,glass);
        trim(u,sill-.08,size*2+.13,.08,.105,lilac);
        trim(u,head-.35,size*2,.05,.05,wood);
        for (const s of right?[-1,0,1]:[-1,1]) trim(u+s*size,sill,.055,1.26,.053,wood);
        prev=head;
    }
    fill(u-size,u+size,prev,h,wall);
    if (right) {
        for (const f of [.14,.82]) trim((ux>0?f:1-f)*L,h-1.45,.8,1.38,.021,lilac);
        trim(ux>0 ? .04 : L-.04,y0,.067,h-y0,.11,rgb('#834d3e'));
    }
    trim(L/2,h-.11,L,.11,.23,wood);
    return true;
}

// The replacement at no. 99 has a projecting upper storey on the street
// and a recessed balcony stack in the jog on its east side. Keep the
// outer walls on their mapped edges, cutting reveals into the volume.
function streetBlock(mb, detail, edge, wall) {
    const {ax,az,bx,bz,L,nx,nz,y0,h}=edge;
    const front=nz>.99 && L>8.1 && L<8.4;
    const east=nx>.99 && L>4.5 && L<8.5;
    const loggia=east && L<4.8;
    const base=rgb('#ccbb9d'), shade=shadeRgb(wall,.68), glass=rgb('#647580');
    const metal=rgb('#ced0ca'), dark=rgb('#3c4349');
    if (!front && !east) {
        if (nx>-.99 && L>1) return false;
        mb.wall(ax,az,bx,bz,y0,h,nx,nz,wall);
        return true;
    }
    const forward=front ? ax<bx : az>bz;
    const x=forward?ax:bx, z=forward?az:bz;
    const pt=(u,y,v=0)=>[x+u*nz+v*nx,y,z-u*nx+v*nz];
    const strip=(a,b,low,high,col,v=0)=>mb.face4(pt(a,low,v),pt(b,low,v),pt(b,high,v),pt(a,high,v),col,[nx,0,nz]);
    const trim=(u,y,w,ht,col,d=.053,v=0)=>detail.box(...pt(u,y,v+d/2),w,ht,d,Math.atan2(nx,nz),col);
    const seam=(a,b,y,v)=>detail.face4(pt(a,y,v),pt(b,y,v),pt(b,y+.034,v),pt(a,y+.034,v),shade,[nx,0,nz]);
    // The ground bars are fixed over the glazing. Only their front and
    // two sides are exposed. Leave the hidden end caps out of the detail batch.
    const bar=u=>{
        const a=u-.014,b=u+.014,v=.083-setback;
        detail.face4(pt(a,.67,v),pt(b,.67,v),pt(b,2.72,v),pt(a,2.72,v),metal,[nx,0,nz]);
        for (const s of [-1,1]) {
            const c=u+s*.014;
            detail.face4(pt(c,.67,v),pt(c,.67,v-.043),pt(c,2.72,v-.043),pt(c,2.72,v),metal,[s*nz,0,-s*nx]);
        }
    };
    const reveal=(a,b,low,high,d)=>{
        for(const u of [a,b]) {
            const s=u===a ? 1 : -1;
            mb.face4(pt(u,low),pt(u,high),pt(u,high,-d),pt(u,low,-d),shade,[s*nz,0,-s*nx]);
        }
        for(const y of [low,high])
            mb.face4(pt(a,y),pt(b,y),pt(b,y,-d),pt(a,y,-d),shade,[0,y===low?1:-1,0]);
    };

    const ground=3.19, setback=loggia ? .1 : .43;
    // The ground-floor recess continues around the southeast corner.
    // Both walls must share the same inset point or two fins appear there.
    const firstEast=east && L>8;
    const inset=(u,y)=>u===L&&front || u===0&&firstEast ?
        [Math.max(ax,bx)-setback,y,Math.max(az,bz)-setback] : pt(u,y,-setback);
    const a=firstEast?setback:0, end=front?L-setback:L;
    mb.face4(inset(0,y0),inset(L,y0),inset(L,ground),inset(0,ground),base,[nx,0,nz]);
    for (const y of [y0,ground]) mb.face4(pt(0,y),pt(L,y),inset(L,y),inset(0,y),shade,[0,y===y0?1:-1,0]);
    if(!firstEast) mb.face4(pt(0,y0),pt(0,ground),inset(0,ground),inset(0,y0),base,[nz,0,-nx]);
    if(!front) mb.face4(pt(L,y0),pt(L,ground),inset(L,ground),inset(L,y0),base,[-nz,0,nx]);
    for(let i=1;i<8;i++) seam(a,end,i*.38,.028-setback);
    const lower=front ? [[.21,1],[.59,1.45]] : loggia ? [[.57,1.1]] : [[.30,.9],[.73,.9]];
    for(const [f,w] of lower) {
        const a=f*L-w/2;
        strip(a,a+w,.7,2.71,dark,-setback+.04);
        for(let n=0;n<=6;n++) bar(a+n*w/6);
        trim(f*L,2.32,w,.038,metal,.03,.08-setback);
    }
    strip(0,L,ground,ground+.2,wall);
    // Rows are flush with the rendered wall except at the actual openings.
    const bays=front ? [[.235,1.59,true],[.56,.93],[.805,.93]] :
        loggia ? [[.5,L-.32,true]] : (L>8 ? [[.24,.9],[.46,.9],[.79,.86]] : [[.29,.9],[.69,.9]]);
    for (const y of [ground+.2,ground+3.4]) {
        let start=0;
        for (const [f,w,balcony] of bays) {
            const u=L*f, a=u-w/2, b=u+w/2;
            const sill=y+(balcony?1.08:.4), head=y+2.76, depth=balcony ? .49 : .11;
            strip(start,a,y,y+3.2,wall);
            strip(a,b,y,sill,balcony?base:wall);
            strip(a,b,head,y+3.2,wall);
            reveal(a,b,sill,head,depth);
            strip(a,b,sill,head,balcony?dark:glass,-depth);
            if (balcony) {
                for(let i=1;i<4;i++) seam(a,b,y+i*.27,.027);
                trim(u,sill+.21,w,.04,metal);
                for(let i=1;i<5;i++) trim(a+i*w/5,sill,.025,.21,metal,.035);
            } else {
                trim(u,sill+.84,w,.041,metal);
                trim(u,head-.32,w,.046,metal,.038,-depth);
                for(let i=0;i<=6;i++) trim(a+i*w/6,sill,.023,.84,metal,.036);
            }
            start=b;
        }
        strip(start,L,y,y+3.2,wall);
    }
    strip(0,L,ground+6.6,h,wall);
    return true;
}

// The two shed dormers face the yard. Their caps use the weather-aware roof batch.
export function emitCourtyardDormers(b, mb, roof, colour) {
    if (!rearHouse(b) || b.minH || b.ring.length !== 5 || b.holes?.length) return 0;
    const front=[...b.ring].sort((a,c)=>c[1]-a[1]).slice(0,3).sort((a,c)=>a[0]-c[0]);
    const [[x,z],,[xe,ze]]=front;
    if (xe-x<8.6 || xe-x>8.8 || front.some(p=>Math.abs(p[1]-z)>.1)) return 0;
    const wood=rgb('#59382f'), glass=rgb('#3a4146'), cover=shadeRgb(colour,1.23);
    for (const f of [.22,.58]) {
        const cx=x+(xe-x)*f, cz=z+(ze-z)*f-1.12, y=b.roofProfile.eavesM;
        mb.box(cx,y,cz-.61,.88,1.13,1.22,0,wood);
        mb.box(cx,y+.62,cz+.012,.69,.43,.026,0,glass);
        mb.box(cx,y+.62,cz+.035,.039,.43,.035,0,wood);
        roof.box(cx,y+1.13,cz-.54,1.17,.084,1.46,0,cover);
    }
    return 2;
}
