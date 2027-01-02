// The street views and two rear roof returns are recorded in research/fetitelor.md.
import { rgb, shadeRgb } from './geobuild.js';
import { roofMesh } from './building-roofs.js';
import { triangulate } from './triangulate.js';
import { roofFromFaces } from './dinamo-north.js';
import { TILE } from './world-shared.js';
import { fetitelorOutline } from './fetitelor-plan.js';

const white=rgb('#e5e1d9'), pale=rgb('#c7bba8'), frame=rgb('#554139'),
    zinc=rgb('#636160'), dark=rgb('#242327'), wood=rgb('#69432f'),
    glass=[rgb('#475360'),rgb('#343f48'),rgb('#59636d')];

function opening(f,x,y,w,h,n,trim=white) {
    f.panel(x,y,w+.16,h+.12,frame,.022);
    f.panel(x,y+.026,w+.061,h+.049,trim,.042);
    for(let i=0;i<n;i++){
        const u=x+w*((i+.5)/n-.5);
        f.panel(u,y+.088,w/n-.074,h-.08,glass[i%3],.064);
    }
    f.box(x,y-.033,w+.208,.071,.146,trim);
}

// No. 9. The upper terrace is sheltered by a timber canopy, with a
// second, shorter rail above the parapet of the terrace below it.
function terraces(f,i,c) {
    const x=f.L/2;
    f.box(x,7.904,f.L+.06,.09,.088,zinc);
    for(const y of [8.08,8.37]) f.box(x,y,f.L,.036,.035,zinc,-.06);
    const n=Math.ceil(f.L/1.62);
    for(let j=0;j<=n;j++)f.box(.02+(f.L-.04)*j/n,7.97,.033,.43,.035,zinc,-.06);
    if (i===3) {
        for(const y of [2.82,5.36]) {
            opening(f,x,y,6.42,1.91,6,frame);
            const d=y>5?1.42:1.32;
            f.box(x,y-.24,f.L,.254,d,shadeRgb(c,.89));
            f.box(x,y,f.L,.96,.154,c,d-.154);
            f.box(x,y+.96,f.L,.045,.19,pale,d-.17);
            f.box(x,y+1.16,f.L,.04,.05,zinc,d-.1);
            for(const s of [-1,1]) {
                const a=x+s*(x-.082);
                f.box(a,y,.163,.96,d-.155,c);
                f.box(a,y+1.16,.05,.04,d-.1,zinc);
            }
            for(let j=0;j<=6;j++) f.box(.085+(f.L-.17)*j/6,y+.987,.038,.18,.041,zinc,d-.095);
        }
        for(const s of [.109,2.32,4.99,f.L-.109]){
            f.box(s,6.33,.102,1.2,.103,wood,1.302);
            f.box(s,7.445,.139,.141,1.625,wood);
            f.triangle([[s,7.16,1.412],[s-.28,7.473,1.412],[s+.28,7.473,1.412]],wood);
        }
        f.box(x,7.499,f.L+.38,.09,1.74,wood);
        f.box(x,7.59,f.L+.53,.095,1.81,frame);
        f.box(.22,.24,.095,5.1,.1,zinc);
        f.panel(1.34,0,1.22,2.26,frame);
        opening(f,4.79,.81,2.81,1.37,3);
    } else if(i===2) {
        opening(f,f.L-3.67,3.15,6.86,1.43,9);
        opening(f,f.L-5.68,5.81,3.97,1.37,5);
        for(const u of [2.8,5.27])opening(f,u,5.78,.89,1.39,1);
        for(const [u,y] of [[7.39,2.67],[3.8,5.31],[6.66,5.29]]){
            f.box(u,y,.722,.438,.261,white);
            f.box(u+.098,y+.05,.38,.327,.041,zinc,.26);
        }
    } else if(i===4) {
        f.panel(2.06,6.03,1.75,1.44,frame);
        for(let j=0;j<12;j++)f.box(2.06,6.07+.117*j,1.79,.067,.109,wood);
    }
}

// Projecting blue bay of no. 13. A light patterned course runs below the
// broad dark eaves. The small circular attic vent sits on the lower slope.
function blue(f,i,colour) {
    const x=f.L/2;
    if(i!==0){
        f.box(x,3.92,f.L+.12,.102,.23,frame);
        f.box(x,4.022,f.L+.19,.079,.33,dark);
        return;
    }
    // The two differently sized bays share a single mapped segment.
    const split=f.L*.528;
    for(const [a,b,d,top] of [[0,split,.285,4.39],[split,f.L,.016,3.94]]) {
        const mid=(a+b)/2,len=b-a,w=a?1.67:2.27,y=a?1.05:1.33;
        f.box(mid,.004,len-.009,top-.009,d,colour);
        f.box(mid,0,len-.018,.24,d+.017,shadeRgb(colour,.78));
        f.panel(mid,y,w+.24,1.96,white,d+.026);
        f.panel(mid,y+.092,w,1.764,frame,d+.049);
        for(let k=0;k<2;k++)f.panel(mid+(k-.5)*w/2,y+.154,w/2-.09,1.62,glass[k],d+.068);
        f.box(mid,y-.053,w+.412,.105,.146,white,d);
        f.box(mid,y+1.942,w+.348,.084,.122,white,d);
        f.panel(mid,top-.567,len,.197,pale,d+.044);
        const n=Math.round(len/.31);
        for(let j=0;j<n;j++){
            const u=a+len*(j+.5)/n, v=top-.47, t=d+.062;
            f.surface([[u-.122,v,t],[u,v-.074,t],[u+.122,v,t],[u,v+.074,t]],white);
        }
        f.box(mid,top-.211,len,.128,d+.158,pale);
        f.box(mid,top-.086,len+.08,.106,d+.28,frame);
        f.box(mid,top,len+.14,.079,d+.36,dark);
        f.box(mid,top+.079,len+.174,.046,d+.391,zinc);
        if(!a) {
            f.box(mid,4.112,len-.12,.261,1.65,frame,-1.65);
            f.box(mid,4.37,len+.16,.118,2.15,zinc,-2.15);
        } else {
            const center=a+1.43;
            f.box(center,4.045,.558,.232,.857,frame,-.793);
            for(const [r,c,t] of [[.287,frame,.111],[.214,rgb('#985d46'),.131],[.164,dark,.15]]){
                for(let j=0;j<14;j++){
                    const at=k=>[center+r*Math.cos(k*Math.PI/7),4.302+r*Math.sin(k*Math.PI/7),t];
                    f.triangle([[center,4.302,t],at(j),at(j+1)],c);
                }
            }
        }
    }
}

function roofs(b,p) {
    const id=b.sourceId, r=b.ring;
    const e=r.map(([x,z])=>[x,p.eavesM,z]);
    if (id==='w1480407697') {
        // The red roof turns east above the short leg of the L. Its
        // pale patches lie on the roof and give no reliable wall colour.
        const a=[784.13,4,-333.54], z=[785.37,4,-341.27], k=[791.63,3.8,-340.16];
        const faces=[[e[0],e[1],a],[a,z,e[0]],[e[1],e[2],a],[e[2],e[3],a],[e[3],z,a],
            [e[3],e[4],k],[k,z,e[3]],[e[4],e[5],k],[e[5],z,k],[e[5],e[0],z]];
        const roof=roofFromFaces(faces,[],[],2.72);
        roof.colours=faces.map((_,i)=>rgb(i===2?'#948983':i>=5?'#945040':'#ac5b4f'));
        return roof;
    }
    if(id==='w230400918'){
        const a=[789.23,4.9,-322.53], k=[792.62,5,-322.89];
        const m=roofFromFaces([[e[5],e[0],a],[e[0],e[1],a],[e[1],e[2],k],[k,a,e[1]],
            [e[2],e[3],k],[e[3],e[4],k],[e[4],e[5],a],[a,k,e[4]]],[],[],3.17);
        m.colours=m.faces.map(()=>rgb('#75453e'));
        return m;
    }
    // East gable behind no. 17.
    if(id==='w1480407699'){
        const axis=[0,1];
        const q=r.map(([x,z])=>x*axis[0]+z*axis[1]);
        const roof=roofMesh(r,[],{...p,axis,low:Math.min(...q),high:Math.max(...q)},triangulate);
        roof.colours=roof.faces.map(()=>rgb(b.roofColour));
        return roof;
    }
    return roofMesh(r,[],p,triangulate);
}

// Two roof runs meet at the re-entrant corner. Carry the masonry texture
// up to the straight lintel course, leaving a plaster cap immediately above.
function returns(b,side,colour) {
    const r=b.ring, y=[7.7,7.7,6.44,6.44,5.39,5.39,5.66,5.66,6.44,6.44];
    const faces=[];
    for(let i=0;i<r.length;i++){
        const j=(i+1)%r.length, low=Math.min(y[i],y[j]), hi=Math.max(y[i],y[j]);
        const f=side(r[i],r[j],low,0,TILE.plain+16*(i===1?8:6));
        if(hi>low)f.triangle([[0,low,0],[f.L,low,0],[hi===y[i]?0:f.L,hi,0]],shadeRgb(colour,1.12));
        else f.box(f.L/2,low-.098,f.L,.098,.11,frame);
        f.box(f.L/2,.014,f.L,.184,.043,shadeRgb(colour,.64));
    }
    const v=r.map(([x,z],i)=>[x,y[i],z]);
    for(const [a,b,c] of [[0,1,9],[1,2,3],[1,3,9],[3,8,9],[3,4,6],[4,5,6],[3,6,8],[6,7,8]])
        faces.push([v[a],v[b],v[c]]);
    const m=roofFromFaces(faces,[],[],6.37);
    m.colours=faces.map((_,i)=>rgb(i<4?'#614545':'#513c3e'));
    return m;
}

const elevations = {
    w1480407696:[8,3,'flat',0],
    w1480407697:[4,1,'hipped',1],
    w1480407698:[7.7,2,'skillion',1.26],
    w230400918:[5,1,'hipped',.9],
    w1480407699:[6.4,0,'gabled',1.13],
};

export function matchesFetitelor(b) {
    const id=b.sourceId, spec=elevations[id], p=b.roofProfile;
    if (!spec || !p || !fetitelorOutline(b) || b.sourceColour || b.sourceRoofColour ||
        p.raw?.['roof:shape'] || p.originalOSM?.['roof:shape'])return false;
    const [h,n,shape,rise]=spec;
    return b.h===h && b.levels===n && p.shape===shape && p.totalM===h && p.riseM===rise &&
        Math.abs(p.eavesM-(h-rise))<.001 && (id==='w1480407699' ? p.heightSource==='style estimate' : b.reviewedHeight);
}

export function emitFetitelor(b,side,colour) {
    if(!matchesFetitelor(b))return null;
    const id=b.sourceId,p=b.roofProfile,r=b.ring,h=p.eavesM;
    if(id==='w1480407698')return returns(b,side,colour);
    for(let i=0;i<r.length;i++){
        const f=side(r[i],r[(i+1)%r.length],h,0,TILE.plain+16*6),x=f.L/2;
        if(id==='w1480407696')terraces(f,i,colour);
        else if(id==='w230400918')blue(f,i,colour);
        else {
            f.box(x,.012,f.L,.229,.038,shadeRgb(colour,.66));
            if(id!=='w1480407699' || i%2===1)
                f.box(x,h-.109,f.L+.09,.107,.121,zinc);
            if(id==='w1480407697' && i===1)f.panel(x,.02,1.13,2.19,wood);
            if(id==='w1480407699' && i===3)opening(f,x,3.31,5.54,1.04,3,zinc);
        }
    }
    return roofs(b,p);
}

// Keep the exact edge intervals that passed the game's existing road,
// water, civic space and building checks. The split between the rust
// and black gates is estimated from ARCEN 19801 and 19804.
export function fetitelorFence(b,pts,kind,base,cellOf,lift,collisions,rng) {
    const west=b?.sourceId==='w1480407696';
    if ((!west && b?.sourceId!=='w230400918') || !matchesFetitelor(b))return false;
    const origin=west?[763.478,-330.587]:[773.914,-318.46], main=west?16:14;
    const dx=.6523,dz=.757964;
    if(pts.length!==main/2+1 || pts.some(([x,z],i)=>
        Math.hypot(x-origin[0]-2*i*dx,z-origin[1]-2*i*dz)>.04))return false;
    const [ax,az]=pts[0], [bx,bz]=pts[pts.length-1], yaw=Math.atan2(bx-ax,bz-az);
    const cx=(ax+bx)/2,cz=(az+bz)/2,c=cellOf(cx,cz),vs=c.solid.vc,vd=c.detail.vc;
    const bar=(s,y,w,h,depth,tone,out=0,mesh=c.detail)=>{
        mesh.box(ax+dx*s-dz*out,base+y,az+dz*s+dx*out,depth,h,w,yaw,tone);
    };
    const slab=(x,y,w,h,d,tone)=>bar(x,y,w,h,d,tone,0,c.solid);
    const rust=rgb('#753f2c'), charcoal=rgb('#302c2b'), charcoal2=rgb('#201f21');
    function doors(a,l,leaf,tone,trim) {
        slab(a+l/2,.026,l-.042,1.939,.087,tone);
        for(let j=0;j<=leaf;j++)bar(a+.027+(l-.054)*j/leaf,0,.05,2.044,.118,trim,.016);
        for(const y of [.13,.606,1.799,1.929])bar(a+l/2,y,l,.042,.044,trim,.053);
        for(let j=0;j<leaf;j++){
            const mid=a+(j+.5)*l/leaf,span=l/leaf-.216;
            for(const s of [-1,1])bar(mid+s*span/2,.696,.047,1.03,.031,trim,.063);
            for(const y of [.696,1.689])bar(mid,y,span,.037,.031,trim,.063);
        }
        bar(a+l*.5+.154,.876,.093,.279,.035,zinc,.073);
    }
    if(west){
        // The former synthetic hedge consumed three random values per
        // crown. Leave all the other streets' foliage deterministic.
        if(kind==='hedge')for(let i=1;i<pts.length;i++)
            for(let j=0;j<3*Math.round(Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1])/.9);j++)rng();
        const tin=rgb('#a4a3a0'), seam=rgb('#787879');
        slab(6,0,12,1.916,.085,tin);
        for(let i=0;i<63;i++)bar(.095+i*.19,.01,.024,1.898,.024,seam,.047);
        for(let j=0;j<=4;j++)slab(.075+j*2.963,0,.135,2.08,.201,pale);
        for(let i=0;i<3;i++)bar(9+.36+i*.69,1.143,.103,.309,.022,white,.066);
        doors(12,4,3,rust,frame);
        slab(14,2.005,3.998,.469,.11,white);
        for(const s of [12.049,14,15.951])bar(s,1.986,.05,.514,.104,frame,.058);
        bar(14,2.466,4,.067,.146,frame);
        bar(13.97,1.635,.232,.139,.026,dark,.083);
        for(const s of [13.925,14.015])bar(s,1.656,.018,.096,.019,white,.104);
    } else {
        doors(0,4.43,4,charcoal,charcoal2);
        slab(2.215,1.995,4.43,.237,.123,charcoal2);
        const len=main-4.43;
        slab(4.43+len/2,0,len,.512,.291,white);
        slab(4.43+len/2,.512,len,.064,.337,pale);
        for(const y of [.653,1.59,1.777])slab(main-len/2,y,len,.036,.051,charcoal2);
        for(let i=0;i<52;i++)bar(4.51+i*(len-.16)/51,.57,.021,1.319,.026,charcoal2);
        for(let i=0;i<=4;i++)slab(4.43+.062+(len-.124)*i/4,.57,.108,1.47,.119,charcoal);
    }
    lift(c,vs,vd,cx,cz,.6);
    collisions.push({x:cx,z:cz,hw:.17,hd:main/2,angle:yaw,r:Math.hypot(.17,main/2),poly:null,
        h:west?2.533:2.232,prop:true,kind:'fence'});
    return true;
}
