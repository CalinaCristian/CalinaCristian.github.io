// Palatul Nifon, church-facing elevation. See research/nifon.md.
import { GeoBatch } from '../kit.js';
import { streetWall } from '../street-wall.js';
import { spotWallColour } from '../wall-review.js';
import { sourceRecord } from '../source-buildings.js';
import { MeshStandardMaterial } from '../../../vendor/three.module.min.js';

const cream='#f5ebd4', shade='#b4a284', stone='#beae94', wood='#51392c';
const same=(p,q)=>p?.[0]===q[0] && p?.[1]===q[1];

export function nifonPlan(data) {
    if (data.id!=='buc-old-town') return;
    const [main,drum,dome]=['r14862831_0','r14862831_1','w1159208931'].map(
        id=>data.buildings.find(b=>b.id===id));
    if (main?.lv!==3 || drum?.lv!==3 || !drum.hasParts || !dome?.part || dome.roof!=='dome' ||
        dome.lv!=null || main.roof || drum.roof || dome.rc || drum.holes?.length || dome.holes?.length ||
        [main,drum,dome].some(b=>b.h!=null || b.minH!=null || b.minLv!=null || b.roofH!=null ||
            b.roofTags || b.estimatedHeight!=null || b.estimatedRoof || b.c || b.mat) ||
        main.poly.length!==32 || main.holes?.length!==2 || drum.poly.length!==17 || dome.poly.length!==17) return;
    const p=main.poly;
    if (!same(p[0],[-55.4,-328.7]) || !same(p[1],[-51.4,-341.4]) ||
        !same(p[13],[-67.3,-348.1]) || !same(p[14],[-71.9,-334.5]) ||
        !same(p[15],[-68.9,-333.5]) || !same(p[23],[-62.2,-336.7]) || !same(p[31],[-58.1,-329.6]) ||
        !drum.poly.every((v,i)=>same(v,p[15+i]) && same(dome.poly[i],v))) return;
    const paint=spotWallColour(drum);
    if (!paint || paint!==spotWallColour(dome)) return;
    // 10.4 m eaves from the identical three-storey ring. The native roof
    // profile for this semi-circle rises 0.93 m above the drum.
    return {main,drum,dome,paint,cap:{...dome,estimatedHeight:11.33}};
}

// Retain both OSM outers, both courts and the independent roof part. Only
// the input to the native volume planner needs a local estimate.
export function withNifon(ctx,build) {
    const data=ctx.data, site=nifonPlan(data);
    if (!site || [site.main,site.drum,site.dome].some(b=>ctx.skipBuildings.has(b.id))) return build();
    const {main,drum,dome,cap,paint}=site;
    ctx.data={...data,buildings:data.buildings.map(b=>b===dome?cap:b)};
    try { build(); } finally { ctx.data=data; }
    const batch=new GeoBatch(), y=sourceRecord(drum,0,ctx.ground).datum;
    rotunda(batch,drum.poly,y,paint);
    metalCap(batch,drum.poly,y);
    const base=sourceRecord(main,0,ctx.ground).datum;
    const drive=data.ways?.find(w=>w.id==='w23489696' && w.surface==='asphalt');
    if(same(drive?.pts[7],[-56.4,-347.1])){
        // Hardstanding visible in the aerial, ending at the church drive.
        // Do not fill either of the enclosed inner rings with this surface.
        ctx.painter.poly([...main.poly.slice(13),main.poly[0],main.poly[1],drive.pts[7]],'#948d82','slab');
    }
    for (const [from,to] of [[1,0],[14,13],[15,14],[0,31]]) {
        const wall=streetWall(batch,main.poly[from],main.poly[to],base,true);
        wing(batch,wall,paint);
    }
    ctx.add(batch.build('nifon-court',{matOverrides:{paint:new MeshStandardMaterial({
        vertexColors:true,roughness:.92})}}));
}

// The generic roof over this non-rectangular part has ridges along
// the triangulation. Fold a continuous metal cover over its full rim.
function metalCap(B,ring,y) {
    const [x,z]=[-63.3,-333.95], metal='#808984';
    const course=(r,h)=>ring.map(([a,b])=>[x+r*(a-x),y+h,z+r*(b-z)]);
    let last=course(1.022,10.36);
    for(const [r,h] of [[1.022,10.58],[1,10.84],[.94,11.09],[.84,11.26],[.7,11.36],
        [.5,11.405],[.28,11.42]]) {
        const row=course(r,h);
        for(let i=0;i<ring.length;i++) {
            const j=(i+1)%ring.length;
            B.quad(last[j],last[i],row[i],row[j],metal,'paint');
        }
        last=row;
    }
    B.flat(last.map(([a,,b])=>[a,b]),y+11.42,metal,'paint');
}

function wing(batch,{span,box,panel,point,base},paint) {
    function pointOnWing(u,h) {
        const [x,z]=point(u,.24);
        return [x,base+h,z];
    }
    const mid=span/2;
    box(mid,-.4,span,10.77,.115,.14,paint);
    for(let i=0;i<10;i++)panel(mid,i*.31-.08,span,.29,.135,stone);
    for(const [h,t,d,c] of [[2.97,.15,.22,shade],[3.12,.21,.29,cream],
        [9.6,.1,.18,shade],[9.7,.2,.23,cream],[10.12,.26,.37,cream]])box(mid,h,span,t,d,d-.07,c);
    const count=span>10?6:1, step=span/count;
    for(let j=0;j<count;j++) {
        const x=step*(j+.5);
        for(const [y,h] of [[.35,2.18],[3.47,2.96],[7.22,2.02]]) {
            box(x,y-.07,1.22,h+.14,.17,.07,y<1?shade:cream);
            panel(x,y,1.06,h,.183,wood);
            for(const a of [-.228,.228])panel(x+a,y+.09,.39,h-.18,.192,'#575653');
            panel(x,y+.7*h,1.04,.068,.202,wood);
            box(x,y-.09,1.36,.1,.245,.12,cream);
        }
        if(count>1 && (j===0 || j===count-1)){
            box(x,6.48,1.82,.095,.28,.2,cream);
            for(const sign of [-1,1]) {
                const a=pointOnWing(x,6.9), b=pointOnWing(x+.91*sign,6.55);
                batch.rod(a,b,.067,cream,'paint',6);
            }
        }
        if(j>0 && j%2===1) {
            const u=j*step;
            box(u,3.33,.34,6.3,.22,.14,cream);
            box(u,9.39,.52,.21,.29,.16,cream);
        }
    }
}

function rotunda(B,ring,y,paint) {
    // Interpolate along the surveyed arc. Offset neighbouring courses with
    // a shared mitre at each joint to keep the wall closed at glancing angles.
    const normals=ring.slice(1).map(([x,z],i)=>{
        const dx=x-ring[i][0], dz=z-ring[i][1], l=Math.hypot(dx,dz);
        return [dz/l,-dx/l];
    });
    const outward=ring.map((_,i)=>{
        const [a,b]=normals[Math.max(i-1,0)],[c,d]=normals[Math.min(i,15)];
        const scale=1/(1+a*c+b*d);
        return [(a+c)*scale,(b+d)*scale];
    });
    function point(t,h,d) {
        const i=Math.min(15,Math.floor(t)), k=t-i;
        const mix=j=>(1-k)*(ring[i][j]+d*outward[i][j])+k*(ring[i+1][j]+d*outward[i+1][j]);
        return [mix(0),y+h,mix(1)];
    }
    function course(l,r,lo,hi,d,col,back) {
        for(let a=l,b;a<r;a=b) {
            b=Math.min(r,Math.floor(a)+1);
            const A=point(a,lo,d),D=point(a,hi,d),C=point(b,hi,d),F=point(b,lo,d);
            B.quad(F,A,D,C,col,'paint');
            if(back==null)continue;
            B.quad(C,D,point(a,hi,back),point(b,hi,back),col,'paint');
            B.quad(A,F,point(b,lo,back),point(a,lo,back),shade,'paint');
        }
        if(back!=null){
            B.quad(point(l,lo,d),point(l,lo,back),point(l,hi,back),point(l,hi,d),col,'paint');
            B.quad(point(r,lo,back),point(r,lo,d),point(r,hi,d),point(r,hi,back),col,'paint');
        }
    }
    const strip=(lo,hi,d,c,back)=>course(0,16,lo,hi,d,c,back);
    strip(-.45,10.39,.11,paint,0);
    strip(-.36,3.1,.14,shade);
    for(let j=0;j<11;j++)strip(-.32+j*.31,-.03+j*.31,.19,stone,.12);
    strip(3.1,3.32,.265,cream,.1);
    strip(9.46,9.6,.24,cream,.1);
    strip(9.62,9.71,.19,cream,.1);
    strip(10.03,10.19,.34,cream,.1);
    strip(10.19,10.36,.42,cream,.1);
    strip(10.36,10.4,.45,'#56544b',0);
    for(const m of [2,6,10,14]){
        course(m-.78,m+.78,.05,2.32,.218,shade);
        course(m-.59,m+.59,.05,2.16,.24,wood);
        course(m-1.2,m+1.2,3.38,6.4,.16,cream,.09);
        for(const x of [m-.745,m,m+.745]){
            course(x-.3,x+.3,3.46,6.32,.179,wood);
            course(x-.23,x+.23,3.54,6.22,.19,'#606565');
            course(x-.23,x+.23,5.47,5.54,.201,wood);
        }
        course(m-1.17,m+1.17,6.53,6.65,.24,cream,.1);
        course(m-1.1,m+1.1,6.65,7.03,.14,shade);
        for(let j=-6;j<=6;j++){
            const t=m+j*.16;
            course(t-.046,t+.046,6.65,7.03,.218,cream);
        }
        course(m-1.17,m+1.17,7.03,7.15,.24,cream,.1);
        // A shallow segmental arch above each group of three panes.
        const arc=t=>8.94+.26*(1-t*t);
        for(let i=-6;i<6;i++){
            const u=i/6,v=(i+1)/6;
            for(const [d,c,lower,upper] of [[.14,wood,()=>7.15,arc],
                [.15,'#2f3438',()=>7.22,t=>arc(t)-.08],[.21,cream,arc,t=>arc(t)+.11]]){
                B.quad(point(m+v,lower(v),d),point(m+u,lower(u),d),
                    point(m+u,upper(u),d),point(m+v,upper(v),d),c,'paint');
            }
        }
        course(m-1.22,m+1.22,2.43,2.54,.34,cream,.18);
        for(const sign of [-1,1]){
            B.rod(point(m,2.97,.31),point(m+1.2*sign,2.51,.31),.078,cream,'paint',6);
            const x=m+sign*1.09;
            course(x-.09,x+.09,7.15,9.05,.19,cream,.1);
            const u=m+sign*1.52;
            course(u-.14,u+.14,3.44,9.41,.25,cream,.1);
            course(u-.2,u+.2,9.28,9.46,.32,cream,.1);
            course(u-.2,u+.2,3.33,3.57,.32,cream,.1);
            course(u-.14,u+.14,2.79,3.3,.28,stone,.1);
        }
    }
}
