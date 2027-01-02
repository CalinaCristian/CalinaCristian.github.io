// Strada Chile 10. See research/shared18.md for both north elevation views.
// All dimensions except the packed edge and eaves are visual approximations.
import { rgb, shadeRgb } from './geobuild.js';

const timber=rgb('#4b3029'), dark=rgb('#2e2322'), iron=rgb('#292628');
const highGlass=rgb('#64737e'), frost=rgb('#bab39f'), sill=rgb('#9a8374');
const fanlight=rgb('#675952');
const base=rgb('#494343'), down=[0,-1,0], up=[0,1,0];
const brick=['#b85d2f','#c16a33','#b05a29','#c67039','#bc622c'].map(rgb);
const faded=['#c69473','#cf9d7a','#c08e70','#d2a384','#c99a77'].map(rgb);

export function chileFront(mb,b,k,wallCol,y0,h) {
    if (b.sourceId!=='w472154313' || k!==5 || b.ring?.length!==6 ||
        b.passages?.length || b.holes?.length || b.overlapCut || b.minH>0 ||
        y0!==.18 || !(Math.abs(h-7.05)<.001)) return false;
    // Both extracts use the same six corners, translated to their district origins.
    const [ax,az]=b.ring[k], [bx,bz]=b.ring[0];
    if (Math.abs(bx-ax+11.41)>.01 || Math.abs(bz-az-.2778)>.001) return false;
    const L=Math.hypot(bx-ax,bz-az), ux=(bx-ax)/L, uz=(bz-az)/L;
    const normal=[-uz,0,ux], right=[ux,0,uz], left=[-ux,0,-uz];
    const yaw=Math.atan2(-uz,ux);
    const point=(u,y,d=0)=>[ax+u*ux-d*uz,y,az+u*uz+d*ux];
    function box(u,y,w,height,d,depth,c) {
        const [x,,z]=point(u,y,d);
        mb.box(x,y,z,w,height,depth,yaw,c);
    }
    function panel(a,z,y,t,c,d=0) {
        if (z-a<.0005 || t-y<.0005) return;
        const p=point(a,y,d),q=point(z,y,d);
        mb.wall(p[0],p[2],q[0],q[2],y,t,normal[0],normal[2],c);
    }

    // Running bond in pairs. Split the actual wall into disjoint render, fired
    // clay and mortar rectangles, including at every window and door reveal.
    const mortar=shadeRgb(wallCol,.91);
    function field(a,z,y,t) {
        let from=y;
        for (let row=0;row<10;row++) {
            const bottom=.64+row*.67;
            if (bottom<y || bottom>=t) continue;
            panel(a,z,from,bottom,wallCol);
            const palette=row<5 ? brick : faded;
            for (let j=0;j<2;j++) {
                const lo=bottom+.118*j, hi=lo+.105;
                const pitch=.31, shift=.155*j;
                for (let i=Math.floor((a+shift)/pitch);i*pitch-shift<z;i++) {
                    const x=i*pitch-shift;
                    panel(Math.max(a,x),Math.min(z,x+.297),lo,hi,palette[(i*3+j+row*2)%5]);
                    panel(Math.max(a,x+.297),Math.min(z,x+pitch),lo,hi,mortar);
                }
                panel(a,z,hi,lo+.118,mortar);
            }
            from=bottom+.236;
        }
        panel(a,z,from,t,wallCol);
    }

    // Observer's left is east. The western upper lights form one wide group.
    const east=[1.96,3.83], west=[8.87,10.45], door=[5.96,7.47];
    const highEast=[1.95,3.83], highWest=[5.66,10.51];
    const [a,z]=door, centre=(a+z)/2;
    for (const [lo,hi] of [[0,a],[z,L]]) {
        panel(lo,hi,y0,.49,base);
        field(lo,hi,.49,1.6);
    }
    for (const [lo,hi] of [[0,east[0]],[east[1],a],[z,west[0]],[west[1],L]]) field(lo,hi,1.6,3.24);
    field(0,L,3.24,4.53);
    field(0,highEast[0],4.53,6.42);
    field(highEast[1],highWest[0],4.53,6.42);
    field(highWest[1],L,4.53,6.42);
    field(0,L,6.42,h);

    const reveal=shadeRgb(wallCol,.72);
    function jambs(lo,hi,y,t,depth) {
        for (const x of [lo,hi]) mb.face4(point(x,y),point(x,t),point(x,t,-depth),
            point(x,y,-depth),reveal,x===lo?right:left);
    }
    // Vary the light on the glazing with height, behind the actual mullions.
    // Both faces use the same lighting model as the surrounding building.
    function glassPane(lo,hi,y,t,d,col,sky,gain=1) {
        let last;
        for (const [v,light] of (sky ? [[0,.63],[.42,.84],[1,1.43]] : [[0,.68],[.6,1.08],[1,.82]])) {
            const pair=[lo,hi].map((u,i)=>{
                const [x,h,z]=point(u,y+(t-y)*v,d);
                return mb.v(x,h,z,...normal,i,v,shadeRgb(col,light*gain*(i?1:.94)));
            });
            if (last) {
                mb.tri(last[0],last[1],pair[1]);
                mb.tri(last[0],pair[1],pair[0]);
            }
            last=pair;
        }
    }
    function window([lo,hi],y,t,panes,glass) {
        const depth=.135, span=(hi-lo)/panes;
        jambs(lo,hi,y,t,depth);
        mb.face4(point(lo,t),point(hi,t),point(hi,t,-depth),point(lo,t,-depth),reveal,down);
        for (let i=0;i<panes;i++)
            glassPane(lo+i*span,lo+(i+1)*span,y,t,-depth,glass,glass===highGlass,i%2?.95:1.04);
        for (let i=0;i<=panes;i++) {
            const outer=i===0 || i===panes;
            const x=lo+span*i+(i===0?.04:i===panes?-.04:0);
            box(x,y+.054,outer?.08:.071,t-y-.145,-.108,.065,timber);
        }
        box((lo+hi)/2,t-.091,hi-lo,.091,-.108,.065,dark);
        box((lo+hi)/2,y+.027,hi-lo+.09,.054,-.032,.256,sill);
    }
    window(east,1.6,3.24,2,frost);
    window(west,1.6,3.24,2,frost);
    window(highEast,4.53,6.42,2,highGlass);
    window(highWest,4.53,6.42,5,highGlass);

    // Shallow segmental arch, closed double doors and iron fanlight.
    const spring=3.015, head=u=>spring+.17*(1-((u-centre)/((z-a)/2))**2);
    jambs(a,z,y0,spring,.225);
    panel(a,z,y0,2.56,dark,-.225);
    panel(a,z,2.56,spring,fanlight,-.225);
    for (let j=0;j<12;j++) {
        const l=a+(z-a)*j/12, r=a+(z-a)*(j+1)/12;
        const p=point(l,head(l)), q=point(r,head(r));
        const back=point(l,head(l),-.225), next=point(r,head(r),-.225);
        mb.face4(p,q,point(r,3.24),point(l,3.24),wallCol,normal);
        mb.face4(p,q,next,back,reveal,down);
        mb.face3(back,next,point(centre,spring,-.225),fanlight,normal);
    }
    box(centre,y0+.018,z-a,.036,-.117,.262,sill);
    for (const x of [(centre+a)/2,(centre+z)/2]) {
        glassPane(x-.298,x+.298,.75,2.51,-.199,rgb('#514a48'),false);
        box(x,.35,.59,.33,-.18,.046,timber);
        for (const offset of [-.21,0,.21]) box(x+offset,.75,.022,1.76,-.151,.032,iron);
        box(x+Math.sign(centre-x)*.265,1.18,.047,.21,-.125,.064,rgb('#bf9664'));
    }
    box(centre,2.53,z-a,.063,-.134,.047,iron);
    for (let i=0;i<6;i++) {
        const x=a+(z-a)*i/6, end=a+(z-a)*(i+1)/6;
        if (i) box(x,2.593,.024,head(x)-2.593,-.15,.028,iron);
        for (const [lo,hi] of [[x,(x+end)/2],[(x+end)/2,end]]) {
            const y=lo===x?head(lo)-.04:2.58, t=hi===end?head(hi)-.04:2.58;
            mb.face4(point(lo-.01,y,-.18),point(lo+.01,y,-.18),
                point(hi+.01,t,-.18),point(hi-.01,t,-.18),iron,normal);
        }
    }
    // West and east wall lamps, each clear of the door reveal.
    for (const x of [5.60,7.83]) {
        box(x,2.24,.057,.09,.088,.19,iron);
        box(x,2.19,.16,.26,.194,.154,rgb('#ecd5a3'));
        box(x,2.145,.19,.045,.194,.183,iron);
        box(x,2.45,.22,.05,.194,.207,iron);
        for (const s of [-1,1]) box(x+s*.078,2.19,.018,.26,.276,.018,iron);
        box(x,2.5,.077,.07,.194,.076,iron);
    }

    // Timber diamond lattice stands just proud of the two frosted windows.
    for (const [lo,hi] of [east,west]) {
        const x=(lo+hi)/2, width=hi-lo+.22;
        box(x,y0,width,.41,.084,.18,dark);
        box(x,1.55,width,.068,.12,.107,timber);
        for (const s of [-1,1]) {
            box(x+s*(width/2-.024),.59,.048,.96,.12,.085,timber);
            for (let j=-4;j<width/.24;j++) {
                const m=Math.max(.034,j*.24), n=Math.min(width-.034,(j+4)*.24);
                if (n-m<.04) continue;
                const slat=(u,v)=>point(x-width/2+u,.59+(s===1?u-j*.24:.96-u+j*.24)+v,.12+s*.016);
                mb.face4(slat(m,-.022),slat(n,-.022),slat(n,.022),slat(m,.022),timber,normal);
            }
        }
    }

    const canopy=rgb('#ae542e'), lip=rgb('#923d1c');
    const p=point(1.73,3.98),q=point(4.06,3.98),r=point(4.06,3.44,.82),s=point(1.73,3.44,.82);
    mb.face4(p,q,r,s,canopy,up);
    mb.face4(s,r,q,p,lip,down);
    box(2.895,3.30,2.33,.14,.82,.034,lip);
    for (const x of [1.8,3.99]) box(x,3.423,.034,.034,.402,.802,iron);
    for (const x of [5.23,L-.119]) box(x,y0,.085,h-y0,.047,.105,rgb('#6b5b56'));
    box(L/2,h-.133,L,.133,.104,.24,timber);
    return true;
}
