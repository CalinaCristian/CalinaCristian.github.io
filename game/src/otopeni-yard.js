// Screens along DN1. See research/otopeni-yard.md for the photographed
// elements, estimated positions and the separate roof-colour check.
import { rgb, shadeRgb } from './geobuild.js';
import { roofMesh } from './building-roofs.js';
import { triangulate } from './triangulate.js';
import { polysCross } from './world-shared.js';
import { pointInPolygon } from './util.js';

const home='w545777374', shed='w1506649801', garden='w1097438890';
const hotelYard='w545777384';
function matched(b){
    if(!b.reviewedHeight || b.skip || b.assembly || b.minH || b.holes?.length || b.overlapCut ||
        b.passages?.length || b.ring.length!==4 || b.shop || b.canopy || !b.roofProfile)return false;
    const [x,z]=b.ring[0], [u,v]=b.ring[2];
    if(b.sourceId===hotelYard)return b.h===8.5 && b.roofProfile.shape==='hipped' &&
        Math.hypot(x+558.893,z-801.1284,u+536.4878,v-814.5087)<.025;
    if(b.sourceId===garden)return b.h===3.85 && b.roofProfile.shape==='gabled' &&
        Math.hypot(x+558.195,z-855.705,u+547.686,v-862.54)<.025;
    return b.sourceId===home ? b.h===4.6 && b.roofProfile.shape==='hipped' &&
        Math.hypot(x+591.434,z-996.321,u+577.721,v-1003.767)<.025 :
        b.sourceId===shed && b.h===3.1 && b.roofProfile.shape==='flat' &&
        Math.hypot(x+643.605,z-265.494,u+628.361,v-271.251)<.025;
}

// Refuse an entire run when the checked strip would cross a road or
// neighbouring building. The gate stays shut as in the winter image.
export function emitDn1Screen(b,mb,detail,{bGrid,propColl,polyOnRibbon,obbPoly,treeClear}){
    if(!matched(b))return false;
    const gate=b.sourceId===home, gardenGate=b.sourceId===garden, hotel=b.sourceId===hotelYard;
    const [length,angle,x,z,h]=hotel ? [22.7,Math.PI/2-.02782,-547.94,817.32,1.98] :
        gardenGate ? [13.45,Math.PI/2-.0355,-546.38,873.52,2.26] :
        gate ? [15.25,-.015,-601.98,1002.55,2.42] : [31.2,-.034,-610.45,263.3,2.49];
    const box={x,z,angle,hw:hotel ? .76 : .193,hd:length/2+.17,r:length/2+(hotel ? .21 : .18),h,
        estimated:true,sourceId:b.sourceId,kind:'fence',prop:true};
    box.poly=obbPoly(box);
    if(polyOnRibbon(box.poly))return false;
    let blocked=false;
    bGrid.each(x-box.r,z-box.r,x+box.r,z+box.r,other=>{
        if(!other.skip && (polysCross(box.poly,other.ring) || pointInPolygon(x,z,other.ring) ||
            other.ring.some(p=>pointInPolygon(...p,box.poly))))blocked=true;
    });
    if(blocked)return false;
    const c=Math.cos(angle),s=Math.sin(angle);
    const point=(t,d)=>[x+c*d+s*(t-length/2),z-s*d+c*(t-length/2)];
    const bar=(a,r,lo,hi,thick,col,d=0,mesh=detail)=>{
        const [px,pz]=point((a+r)/2,d);
        mesh.box(px,lo,pz,thick,hi-lo,r-a,angle,col);
    };
    for(let i=0;i<=length+1;i+=2){
        const [tx,tz]=point(i,0);
        treeClear?.push({x:tx,z:tz,r:1.4,inferredOnly:true});
    }
    propColl.push(box);
    if(hotel){
        // Calea Bucureștilor 204. The green uprights, pale ribbed panels
        // and taller foliage behind them are visible in both operator views.
        const green=rgb('#225141'), light=rgb('#d1d3c6'), edge=shadeRgb(light,.84);
        for(let i=0;i<=9;i++){
            const t=length*i/9;
            bar(t-.054,t+.054,.01,h,.124,green,-.64,mb);
            if(!i)continue;
            const l=t-length/9+.053,r=t-.053;
            bar(l,r,.01,.18,.122,edge,-.64,mb);
            bar(l,r,.18,1.888,.043,light,-.64,mb);
            bar(l,r,1.888,1.926,.067,green,-.64);
            for(let j=1;j<8;j++){
                const y=.18+j*.212;
                bar(l,r,y,y+.014,.061,edge,-.64);
            }
        }
        // Overlap irregular crowns in the existing detail mesh. The
        // photograph provides the screen height relative to the balcony,
        // but the individual plants and leaves are illustrative.
        for(let j=0;j<17;j++){
            const mid=.98+j*(length-1.96)/16, top=3.34+.38*Math.sin(j*2.44)+.24*Math.cos(j*1.18);
            const foliage=rgb(['#506734','#3b5b36','#536d41','#364e2d'][j%4]);
            const pt=(a,y,w)=>{
                const [px,pz]=point(mid+Math.cos(a)*w*.96,.09+Math.sin(a)*w*.642);
                return [px,y,pz];
            };
            for(let i=0;i<7;i++){
                const a=(i+j*.33)*2*Math.PI/7,b=a+2*Math.PI/7;
                const left=pt(a,top*.67,1),right=pt(b,top*.67,1);
                const A=pt(a,top-.44,.75),B=pt(b,top-.44,.75);
                const out=[s*Math.cos(a+.45)+c*Math.sin(a+.45),0,c*Math.cos(a+.45)-s*Math.sin(a+.45)];
                detail.face3(pt(0,.02,0),left,right,shadeRgb(foliage,.76),out);
                detail.face4(left,A,B,right,foliage,out);
                detail.face3(A,pt(0,top,0),B,shadeRgb(foliage,1.06),[0,1,0]);
            }
        }
        return true;
    }
    if(gardenGate){
        // Mărăști, 1A. Cream render, red cap, square grilles over a
        // pale backing and two independent gate openings.
        const cream=rgb('#ddc680'),iron=rgb('#433733'),cover=rgb('#ada998'),cap=rgb('#7d3b31');
        const posts=[0,2.58,5.16,7.74,9.26,length];
        for(const [i,t]of posts.entries()){
            bar(t-.145,t+.145,.013,2.19,.29,cream,0,mb);
            bar(t-.165,t+.165,2.19,2.26,.33,cap,0,mb);
            if(!i)continue;
            const l=posts[i-1]+.144,r=t-.144,y=i<4?.71:.052;
            if(i<4){
                bar(l,r,.008,y,.20,cream,0,mb);
                bar(l,r,y-.022,y+.033,.221,cap);
            }
            bar(l,r,y,2.021,.069,cover,0,mb);
            const n=Math.round((r-l)/.245);
            for(let j=1;j<n;j++){
                const v=l+(r-l)*j/n;
                bar(v-.013,v+.013,y,2.111,.103,iron);
            }
            for(let a=2.016;a>y;a-=.34)bar(l,r,a-.017,a+.017,.124,iron);
        }
        for(const t of [8.69,11.36])bar(t-.158,t+.158,.91,1.204,.057,iron,-.083);
        return true;
    }
    if(!gate){
        // Horizontal precast panels under a continuous cap. Alternating
        // joint strips are in the solid batch so the screen reads at speed.
        const cement=rgb('#aba095'), shadow=shadeRgb(cement,.73);
        for(let j=0;j<6;j++){
            const y=j*.4;
            bar(0,length,y,y+.388,.124,cement,0,mb);
            bar(0,length,y+.388,y+.4,.112,shadow,0,mb);
        }
        bar(0,length,2.4,2.456,.152,shadow,0,mb);
        for(let i=0;i<=12;i++){
            const t=i*length/12;
            bar(t-.072,t+.072,.01,2.49,.188,shadow,0,mb);
        }
        return true;
    }
    const peach=rgb('#caa184'), cap=rgb('#a57864'), iron=rgb('#493e3a'), panel=rgb('#797568');
    const posts=[0,2.52,5.04,6.24,8.58,12.99,length];
    for(let i=0;i<posts.length;i++){
        const t=posts[i];
        bar(t-.142,t+.142,.02,2.34,.284,peach,0,mb);
        bar(t-.166,t+.166,2.34,2.407,.333,cap,0,mb);
        if(i===0)continue;
        const l=posts[i-1]+.139,r=t-.139,drive=i===5,door=i===3;
        const foot=drive || door ? .077 : .87;
        if(foot>.1){
            bar(l,r,.03,foot,.214,peach,0,mb);
            bar(l,r,foot-.03,foot+.018,.241,cap);
        }
        const count=drive?16:door?4:9;
        const top=v=>drive ? 1.97+.431*4*v*(1-v) : 2.015;
        if(!drive){
            bar(l,r,foot,top(0),.066,panel,0,mb);
            bar(l,r,top(0)-.01,top(0)+.019,.11,iron);
        }
        const p=(t,y,d)=>{const [x,z]=point(t,d);return [x,y,z];};
        for(let j=0;j<count;j++){
            const a=j/count,d=(j+1)/count;
            const u=l+(r-l)*a,v=l+(r-l)*d;
            bar(u-.017,u+.017,foot,top(a),.099,iron);
            if(!drive)continue;
            const y=top(a),h=top(d);
            for(const side of [-1,1]){
                const depth=side*.033,out=[side*c,0,-side*s];
                mb.face4(p(u,foot,depth),p(u,y-.02,depth),p(v,h-.02,depth),p(v,foot,depth),panel,out);
                detail.face4(p(u,y-.02,depth),p(u,y+.021,depth),p(v,h+.021,depth),p(v,h-.02,depth),iron,out);
            }
            detail.face4(p(u,y+.021,-.033),p(u,y+.021,.033),p(v,h+.021,.033),p(v,h+.021,-.033),iron,[0,1,0]);
        }
        if(drive){
            const m=(l+r)/2;
            bar(m-.041,m+.041,foot,2.417,.116,iron);
            bar(l,r,.84,.884,.092,iron);
            bar(m-.218,m-.024,.989,1.054,.072,iron,-.084);
            bar(l+.55,l+.867,1.31,1.665,.115,iron,-.07);
        }
    }
    return true;
}

// One continuous low roof, with two finishes in the September 2025 image.
// The seam belongs to the roof alone. It creates no additional storey or wall.
export function dn1YardRoof(b){
    if(b.sourceId!==shed || b.sourceRoofColour || !matched(b))return null;
    const roof=roofMesh(b.ring,[],b.roofProfile,triangulate);
    const [a,e,f,d]=b.ring.map(([x,z])=>[x,b.h,z]);
    const half=(p,q)=>p.map((v,i)=>(v+q[i])/2);
    const n=half(a,e),s=half(d,f);
    const grey=rgb('#849c90'), rust=rgb('#604c39');
    return {...roof,faces:[[a,n,s],[a,s,d],[n,e,f],[n,f,s]],colours:[grey,grey,rust,rust]};
}
