// Observed elevations and roof divisions on the west side of
// Constantinescu. See research/constantinescu-return.md.
import { rgb, shadeRgb } from './geobuild.js';
import { TILE } from './world-shared.js';
import { roofFromFaces } from './dinamo-north.js';
import { matchesConstantinescu } from './constantinescu-plan.js';

const slate=rgb('#43444a'), white=rgb('#eeeae1'), steel=rgb('#939696'),
    brown=rgb('#673e2e'), ink=rgb('#282629'), pale=rgb('#dedbd3'),
    glass=[rgb('#344451'),rgb('#61737c'),rgb('#394e59')];
const v=([x,z],y)=>[x,y,z];
const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
const roof=(faces,run=2.5)=>roofFromFaces(faces,[],[],run);

function sash(f,x,y,w,h,frame,n=2,d=0) {
    f.panel(x,y,w+.15,h+.14,ink,d+.014);
    f.panel(x,y+.04,w,h+.045,frame,d+.035);
    for(let j=0;j<n;j++){
        const u=x+w*((j+.5)/n-.5), pw=w/n-.079;
        f.panel(u,y+.12,pw,h-.18,glass[(j+Math.floor(x+y))%3],d+.056);
        f.panel(u,y+h-.18,pw,.047,frame,d+.073);
    }
    f.box(x,y-.068,w+.19,.074,.17,pale,d);
}

function iron(f,x,y,w,h) {
    // Diagonal strips are cut off at the perimeter of each grille.
    for(const dir of [-1,1]) for(let i=-3;i<=3;i++){
        const start=x+i*.34, slope=dir*.38;
        const a=(x-w/2-start)/slope, b=(x+w/2-start)/slope;
        const lo=Math.max(0,Math.min(a,b)), hi=Math.min(h,Math.max(a,b));
        if(hi<=lo)continue;
        const l=start+lo*slope, r=start+hi*slope, d=dir>0?.106:.115;
        f.surface([[l-.013,y+lo,d],[l+.013,y+lo,d],[r+.013,y+hi,d],[r-.013,y+hi,d]],white);
    }
}

function ac(f,x,y) {
    f.box(x,y,.802,.514,.33,white);
    f.box(x-.064,y+.044,.524,.416,.021,slate,.33);
    for(let j=0;j<6;j++)f.box(x-.064,y+.068+j*.064,.523,.028,.024,steel,.351);
    for(const s of [-1,1])f.box(x+s*.28,y-.067,.062,.068,.355,steel);
}

// No. 6. Retain all three mapped levels and the source roof envelope.
// The sloping basement entry is represented at grade so the player
// cannot fall into an unmodelled basement.
function office(b,side,colour) {
    const r=b.ring, h=b.roofProfile.eavesM;
    let plaque;
    for(let i=0;i<r.length;i++){
        const a=r[(i+1)%r.length], z=r[i], f=side(a,z,h,0,TILE.plain+16*6);
        f.box(f.L/2,h-.19,f.L+.06,.15,.195,pale);
        if(i===1){
            const bay=f.L/3;
            for(const y of [3.31,6.16,9.04]) f.panel(f.L/2,y,f.L,.057,white,.012);
            for(let j=0;j<3;j++){
                const x=bay*(j+.5);
                for(const s of [-1,1])f.panel(x+s*.98,3.36,.051,5.68,white,.012);
                for(const y of [4.12,6.96]) sash(f,x,y,1.69,1.53,white);
                if(j){
                    sash(f,x,1.22,1.69,1.57,white);
                    iron(f,x,1.315,1.7,1.47);
                }
            }
            ac(f,bay*.5+.52,6.73);
            ac(f,bay-.12,2.23);
            f.panel(bay*.5,0,2.89,2.95,ink);
            f.panel(bay*.5,.02,2.72,2.15,steel,.058);
            for(let j=1;j<14;j++)f.panel(bay*.5,j*.15,2.71,.032,slate,.08);
            f.box(bay*.5,2.21,2.93,.37,.24,shadeRgb(colour,.81));
            for(const x of [.12,bay-.12])f.box(x,0,.24,3.4,.226,colour);
            const center=mix(a,z,.68);
            plaque={x:center[0],z:center[1],angle:Math.atan2(a[1]-z[1],z[0]-a[0]),y:3.06};
        } else if(i===2){
            for(const y of [4.12,6.96])for(const x of [1.14,3.62,8.14,11.43])sash(f,x,y,1.06,1.48,white);
            f.panel(2.04,.27,1.4,2.48,brown);
            for(let i=0;i<3;i++)f.box(2.04,.18*i,1.92,.18,.36-i*.104,rgb('#98563e'));
        }
    }
    const p=r.map(a=>v(a,h)), u=[814.2,b.h,-335.75], w=[822.84,b.h,-334.77];
    const m=roof([[p[0],p[1],w],[w,u,p[0]],[p[1],p[2],w],[p[2],p[3],u],
        [u,w,p[2]],[p[3],p[4],u],[p[4],p[0],u]],4.1);
    m.colours=m.faces.map(()=>rgb('#666369'));
    m.plaque=plaque;
    return m;
}

function bevel(b,side,colour) {
    const r=b.ring,h=b.roofProfile.eavesM;
    for(let i=0;i<r.length;i++){
        const f=side(r[(i+1)%r.length],r[i],h,0,TILE.plain+16*6);
        f.box(f.L/2,h-.24,f.L,.109,.109,shadeRgb(colour,1.11));
        f.box(f.L/2,h-.107,f.L+.02,.1,.163,slate);
        if(i===4 || i===3){
            for(let j=0;j<3;j++)sash(f,f.L*.5,.96+j*2.77,i===4?.92:1.48,1.41,white,i===4?1:2);
            if(i===3)f.box(.138,0,.087,h-.24,.116,steel);
        }
    }
    const p=r.map(a=>v(a,h)), u=[807.78,b.h,-324.37], w=[820.23,b.h,-324.94];
    return roof([[p[0],p[1],u],[p[1],p[2],u],[p[2],p[3],w],[p[2],w,u],
        [p[3],p[4],w],[p[4],p[5],w],[p[5],p[6],w],[p[6],u,w],[u,p[6],p[0]]]);
}

function numberEight(f,x,y) {
    const shadow=rgb('#777a80');
    for(const [r,cy] of [[.443,y+1.44],[.57,y+.52]]){
        for(const [offset,d,c] of [[.04,.092,shadow],[0,.118,white]]){
            const vertex=(j,t)=>[x+offset+Math.cos(j*Math.PI/9)*t,cy-offset+Math.sin(j*Math.PI/9)*t,d];
            for(let j=0;j<18;j++)f.surface([vertex(j,r),vertex(j+1,r),vertex(j+1,r-.135),vertex(j,r-.135)],c);
        }
    }
}

// The small shoulder at r[1] fixes the division between the low wing
// and the taller return. Both roofs and collision planes use that seam.
function eight(b,side,colour) {
    const r=b.ring, k=mix(r[3],r[4],.814), h=b.roofProfile.eavesM, low=3.22;
    const back=[r[1],r[2],r[3],k], front=[r[0],r[1],k,r[4],r[5],r[6]];
    for(const [ring,top] of [[front,low],[back,h]])for(let i=0;i<ring.length;i++){
        if(ring===front && i===1)continue;
        const step=ring===back && i===3;
        const f=side(ring[i],ring[(i+1)%ring.length],top,step?low:0,TILE.plain+16*6);
        if(step){
            numberEight(f,f.L*.64,6.16);
            for(let j=0;j<3;j++)sash(f,.49+j*.49,5.46,.263,.818,steel,1);
            f.box(f.L*.64,8.206,f.L*.577,.044,.124,slate);
        } else if(ring===front && (i===4||i===3)){
            f.box(f.L*.5,top-.26,f.L+.085,.187,.184,white);
            f.box(f.L*.5,top-.09,f.L+.081,.092,.202,slate);
            if(i===4){
                f.box(.26,.01,.12,3.16,.119,slate);
                f.box(.786,2.67,.24,.082,.156,steel);
                f.box(.786,2.685,.18,.049,.035,white,.156);
                f.box(.26,2.39,.163,.046,.145,steel);
                f.box(.26,.69,.163,.046,.145,steel);
                f.box(f.L-.21,.008,.091,3.11,.112,slate);
            } else {
                for(const x of [2.09,5.98])sash(f,x,1.22,1.417,1.51,white);
            }
        }
    }
    const a=back.map(q=>v(q,h)),p=front.map(q=>v(q,low));
    const c=[806.68,-313.78],cap=back.map(q=>v(mix(q,c,.267),10));
    const faces=[[cap[0],cap[1],cap[2]],[cap[2],cap[3],cap[0]]];
    for(let i=0;i<4;i++){
        const j=(i+1)%4;
        faces.push([a[i],a[j],cap[i]],[a[j],cap[j],cap[i]]);
    }
    const left=[814.51,4,-314.08],right=[821.41,4,-313.84];
    faces.push([p[0],p[1],left],[p[1],p[2],left],[p[2],p[3],left],
        [p[3],p[4],right],[p[3],right,left],[p[4],p[5],right],[p[5],p[0],left],[p[5],left,right]);
    const m=roof(faces);
    m.colours=m.faces.map((_,i)=>i<10?rgb('#494b54'):rgb('#535962'));
    return m;
}

function ten(b,side,colour) {
    const r=b.ring,h=b.roofProfile.eavesM, light=shadeRgb(colour,1.13);
    for(let i=0;i<r.length;i++){
        const f=side(r[i],r[(i+1)%r.length],h,0,TILE.plain+16*6);
        f.box(f.L/2,h-.17,f.L,.109,.141,light);
        f.box(f.L/2,h-.06,f.L+.04,.082,.218,slate);
        f.panel(f.L/2,0,f.L,.447,shadeRgb(colour,.71),.014);
        if(i===4){
            const x=f.L*.373;
            for(const t of [.061,.184,.527,.651,.798,.876,.951])sash(f,t*f.L,.946,.873,2.004,brown);
            for(const t of [.241,.463,.722])f.box(t*f.L,.05,.183,h-.29,.075,light);
            f.box(x,.04,2.28,3.468,.098,light);
            f.panel(x,.19,1.132,2.47,ink,.119);
            f.panel(x+.032,.254,.837,2.247,rgb('#372b29'),.152);
            f.box(x-.356,1.1,.044,.39,.084,steel,.156);
            f.box(x,3.26,2.791,.157,.163,light);
            f.triangle([[x-1.37,3.41,.197],[x+1.37,3.41,.197],[x,4.36,.197]],slate);
            f.triangle([[x-1.26,3.41,.224],[x+1.26,3.41,.224],[x,4.275,.224]],light);
            f.triangle([[x-.973,3.48,.243],[x+.973,3.48,.243],[x,4.11,.243]],colour);
            ac(f,x-.815,2.71);
            f.box(f.L-.128,.04,.098,h-.11,.117,slate);
        } else if(i===5){
            for(const x of [1.02,2.27])ac(f,x,2.46);
        }
    }
    const p=r.map(a=>v(a,h)), w=[813.64,5,-303.36], n=[820.52,5,-301.95], s=[820.42,5,-291.38];
    const m=roof([[p[0],p[1],w],[p[1],p[2],w],[w,p[2],n],[p[2],p[3],s],[p[2],s,n],
        [p[3],p[4],s],[p[4],p[5],n],[p[4],n,s],[p[5],p[6],n],[p[6],p[7],w],[w,n,p[6]],[p[7],p[0],w]]);
    m.colours=m.faces.map(()=>rgb('#5a4740'));
    return m;
}

// The photographed gate spans the alley between 8 and 10. Keep it
// inside the adjoining corners, leaving the original sidewalk clear.
export function constantinescuGate(b,buildings,mb,collision,onRibbon,treeClear) {
    if (b.sourceId!=='w245117604' || !matchesConstantinescu(b) || b.h!==10 || !onRibbon)return;
    const next=buildings.find(q=>q.sourceId==='w1393368220');
    if(!next || !matchesConstantinescu(next) || next.h!==5)return;
    const [x,z]=b.ring[5], [a,c]=next.ring[5], L=Math.hypot(a-x,c-z);
    const dx=(a-x)/L,dz=(c-z)/L,yaw=Math.atan2(-dz,dx);
    const point=(s,d)=>[x+s*dx-d*dz,z+s*dz+d*dx];
    const poly=[point(0,.48),point(L,.48),point(L,.32),point(0,.32)];
    for(let i=0;i<=12;i++)if(onRibbon(...point(i*L/12,.4),.145))return;
    const box=(s,y,w,h,d,tone,offset=0)=>{
        const [px,pz]=point(s,.4+offset);
        mb.box(px,y,pz,w,h,d,yaw,tone);
    };
    const black=rgb('#242329'), bronze=rgb('#4c4745');
    for (const [l,r] of [[0,2.16],[2.16,4.32],[4.32,5.41],[5.41,L]]) {
        const m=(l+r)*.5, w=r-l, n=Math.round(w/.195);
        box(m,.19,w-.04,1.315,.048,bronze,.036);
        for(const y of [.23,1.482,2.061])box(m,y,w,.058,.074,black,-.026);
        for(let i=1;i<n;i++)box(l+i*w/n,.164,.028,2.07,.038,black,-.055);
        box(l+.032,.02,.066,2.24,.138,black);
    }
    box(L-.036,.02,.072,2.24,.144,black);
    box(4.45,1.251,.261,.362,.096,steel,-.12);
    box(4.45,1.504,.194,.04,.017,ink,-.171);
    const [cx,cz]=point(L/2,.4), hw=Math.abs(dx)*L/2+.08,hd=Math.abs(dz)*L/2+.08;
    // Keep the driveway free of inferred kerb parking and planting.
    // Mapped trees are independent of this clearance.
    treeClear?.push({ x:cx, z:cz, r:L/2, inferredOnly:true });
    collision.push({x:cx,z:cz,poly,hw,hd,r:Math.hypot(hw,hd),angle:0,minH:0,h:2.26,estimated:true});
}

export function emitConstantinescu(b,side,colour) {
    if(!matchesConstantinescu(b))return null;
    const p=b.roofProfile;
    if(!p || Math.abs(p.totalM-b.h)>.0001)return null;
    if(b.sourceId==='w230196591'){
        if(p.originalOSM?.['roof:shape']!=='quadruple_saltbox'||p.shape!=='hipped'||
            b.levels!==3 || Math.abs(p.eavesM-9.6)>.001 || Math.abs(b.h-11.4251)>.001)return null;
        return office(b,side,colour);
    }
    if(!b.reviewedHeight || p.originalOSM?.['roof:shape'] || p.raw?.['roof:shape'])return null;
    if(b.sourceId==='w245117604' && b.h===10 && b.levels===3 && p.eavesM===8.25 && p.shape==='mansard')return eight(b,side,colour);
    if(b.sourceId==='w1393368220' && b.h===5 && b.levels===1 && p.eavesM===3.94 && p.shape==='hipped')return ten(b,side,colour);
    if(b.sourceId==='w245117758' && b.h===10.5 && b.levels===3 && p.eavesM===8.95 && p.shape==='hipped')return bevel(b,side,colour);
    return null;
}
