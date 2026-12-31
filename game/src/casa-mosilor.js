// Calea Moșilor 51 in the Unirii drive. See research/casa-mosilor.md.
// The long church elevation, four bowed street chords and the end pier
// form a single run. All dimensions follow the existing district ring.
import { rgb, shadeRgb } from './geobuild.js';
import { TILE } from './world-shared.js';

const run=[
    [-209.2937,-392.2071],[-188.9987,-377.9044],[-186.2402,-378.4934],
    [-183.8077,-379.5491],[-181.4705,-381.1161],[-179.4911,-383.2943],
    [-176.9234,-387.3395],
];
const stone=rgb('#e4dece'), joint=rgb('#aaa79f'), white=rgb('#e1e5e5');
const rim=rgb('#a9b6b4'), shadow=rgb('#42565b'), blue=rgb('#9ce1dc');
const pale=rgb('#dfffee'), dark=rgb('#5b7d8d'), glass=TILE.glass+14*16;
const lengths=run.slice(1).map(([x,z],i)=>Math.hypot(x-run[i][0],z-run[i][1]));
const normals=lengths.map((L,i)=>[(run[i][1]-run[i+1][1])/L,(run[i+1][0]-run[i][0])/L]);

// Bisect each turn of the street wall so the projected fascia ends
// coincide at all three intermediate corners, including the soffit.
function miter(i){
    if(i===1)return normals[1];
    if(i===5)return normals[4];
    const [x,z]=normals[i-1],[a,b]=normals[i];
    const s=1+x*a+z*b;
    return [(x+a)/s,(z+b)/s];
}

// Every join uses both adjacent normals. Leave all six walls to the
// default renderer if a later source changes any vertex of this run.
function fitsRun(ring){
    const start=ring.findIndex(([x,z])=>Math.hypot(x-run[0][0],z-run[0][1])<.001);
    if(start<0) return false;
    return [1,-1].some(step=>run.every(([x,z],i)=>{
        const [a,b]=ring[(start+i*step+ring.length)%ring.length];
        return Math.hypot(x-a,z-b)<.001;
    }));
}

export function emitCasaMosilor(mb,detail,b,{ax,az,bx,bz,nx,nz,L,h,y0},colour){
    if(b.sourceId!=='w1078908511' || !b.reviewedHeight || b.levels!==8 || b.h!==27.8 ||
        h!==b.h || b.ring.length!==10 || b.roofProfile?.shape!=='flat' ||
        b.minH || b.sourceColour || b.holes?.length || b.passages?.length || b.assembly || b.overlapCut ||
        ![ax,az,bx,bz,nx,nz,L,y0].every(Number.isFinite) || y0<0 || y0>4.6 || !fitsRun(b.ring)) return false;

    const forward=(bx-ax)*nz-(bz-az)*nx>0;
    const [x,z,X,Z]=forward?[ax,az,bx,bz]:[bx,bz,ax,az];
    const k=run.findIndex(([a,c])=>Math.hypot(x-a,z-c)<.01);
    if(k<0 || k===lengths.length || Math.hypot(X-run[k+1][0],Z-run[k+1][1])>.01 ||
        Math.hypot(x+nz*L-X,z-nx*L-Z)>.001) return false;

    const curved=k>0 && k<5, left=curved?miter(k):[nx,nz], right=curved?miter(k+1):[nx,nz];
    const p=(u,y,d)=>{
        const t=u/L;
        return [x+nz*u+d*(left[0]+t*(right[0]-left[0])),y,z-nx*u+d*(left[1]+t*(right[1]-left[1]))];
    };
    function panel(a,c,lo,hi,d,col,panes=0){
        const [x0,,z0]=p(a,lo,d),[x1,,z1]=p(c,lo,d);
        mb.wall(x0,z0,x1,z1,lo,hi,nx,nz,col,0,panes/4,0,.5,panes?glass:-1);
    }
    function shelf(a,c,y,back,d,col,sign){
        detail.face4(p(a,y,back),p(c,y,back),p(c,y,d),p(a,y,d),col,[0,sign,0]);
    }
    function window(a,c,y,w,n,tint=blue){
        panel(a-.075,c+.075,y-.081,y+w+.081,.031,shadow);
        panel(a,c,y,y+w,.053,tint,n);
        panel(a-.087,c+.087,y-.109,y-.042,.082,rim);
    }
    const sea=shadeRgb(colour,.62);
    // Keep the caller's shop strip, tenant placement and night spill intact.
    // Other chords continue down to their original ground contact.
    panel(0,L,y0,h,0,stone);
    if(y0<.3){
        const a=k===1?.38:.035, c=L-(k===4?.43:.035);
        panel(a,c,y0+.102,3.71,.029,dark,2);
        panel(a,c,2.66,3.71,.064,rgb('#254365'));
        panel(a,c,2.615,2.68,.077,shadow);
    }
    const levels=[5.16,8.51,11.86,15.21,18.56,21.91,25.26];
    const light=1.78;
    for(const y of [4.61,7.26,7.78,8.21])panel(0,L,y,y+.025,.016,joint);

    if(curved){
        const a=k===1?.38:.076, c=L-(k===4?.48:.076);
        window(a,c,levels[0],light,2,dark);
        window(a,c,levels[1],1.54,2,dark);

        // Three glazed ribbons separated by solid blue-green spandrels.
        // The front projects over the recessed row of dark windows below.
        const start=10.21,end=21.84,depth=.683;
        panel(0,L,start,end,depth,sea);
        shelf(0,L,start,.008,depth,stone,-1);
        shelf(0,L,end,.008,depth,rim,1);
        for(const j of [2,3,4]){
            panel(0,L,levels[j],levels[j]+light,depth+.021,j===3?pale:blue,2);
        }
        for(const y of [start,...levels.slice(2,5).flatMap(y=>[y,y+light]),end]){
            panel(0,L,y-.055,y+.052,depth+.126,rim);
            shelf(0,L,y-.055,depth-.003,depth+.126,shadow,-1);
            shelf(0,L,y+.052,depth-.003,depth+.126,rim,1);
        }
        // Small vertical pressure plates join the eight panes. The tall
        // pale returns close the exposed ends of the bay.
        for(const t of [0,L/2]) panel(t,t+.031,start,end,depth+.052,shadeRgb(rim,.67));
        if(k===1 || k===4){
            const t=k===1?0:L, sign=k===1?-1:1;
            detail.face4(p(t,start,.004),p(t,start,depth),p(t,end,depth),p(t,end,.004),
                white,[nz*sign,0,-nx*sign]);
            panel(k===1?0:L-.26,k===1?.26:L,start,end,depth+.077,white);
        }
        // Recess the crown relative to the curved glass while retaining
        // the district's flat roof and its collision surface.
        panel(0,L,end,h,.015,white);
        window(.085,L-.085,22.26,1.54,2,blue);
        panel(0,L,24.08,24.68,.043,sea);
        window(.51,L-.51,25.16,1.73,1,blue);
        for(const y of [24.08,26.98,27.54])panel(0,L,y,y+.069,.089,rim);
    }else if(k===0){
        const wing=L*.306, arc=L-1.29;
        panel(wing,L,9.98,h,.014,white);
        window(.69,L-1.12,levels[0],light,12,dark);
        window(.65,wing-.48,levels[1],light,3);
        window(wing+.087,L-.41,levels[1],light,10,dark);
        for(let j=2;j<levels.length;j++){
            const y=levels[j];
            if(j<=4){
                for(let i=0;i<3;i++){
                    const a=.69+i*(wing-1.06)/3;
                    window(a,a+1.21,y,light,1,dark);
                }
            }else window(.72,wing-.52,y,light,4);
            if(j<6){
                panel(wing,arc,y-.13,y+light+.13,.036,colour);
                panel(wing,arc,y,y+light,.063,j===3?pale:blue,10);
                for(let i=1;i<10;i++){
                    const a=wing+(arc-wing)*i/10;
                    panel(a-.026,a+.026,y+light+.14,y+3.14,.041,joint);
                }
            }else{
                for(let i=0;i<5;i++){
                    const a=wing+.47+i*(arc-wing)/5;
                    window(a,a+1.68,y,light,2);
                }
            }
        }
        for(const y of [10.33,13.97,17.29,20.65]){
            panel(0,wing,y,y+.17,.125,joint);
            shelf(0,wing,y,.006,.125,shadow,-1);
        }
        panel(wing,arc,23.89,24.68,.043,sea);
        panel(arc,L,10.21,h,.075,white);
        for(const y of [10.25,20.66,23.93,24.68,27.48])panel(wing,L,y,y+.09,.106,rim);
    }else{
        // Single column of punched windows beyond the glass nose.
        for(const y of levels){
            window(L*.305,L*.655,y,light,1,dark);
            panel(0,L,y+light+.17,y+light+.25,.114,joint);
            shelf(0,L,y+light+.17,.004,.114,shadow,-1);
            panel(0,L,y-.08,y-.05,.024,joint);
            panel(0,L,y+.82,y+.85,.024,joint);
        }
        panel(L-.371,L,4.63,h,.036,white);
        panel(0,L,27.39,27.49,.089,rim);
    }
    return true;
}
