// The two roofs behind the Plevnei kiosk. See research/grozavesti-afluentului.md.
import { matchesAfluentului } from './building-review-grozavesti.js';
import { rgb, shadeRgb } from './geobuild.js';
import { roofFromFaces } from './dinamo-north.js';
import { wallTools } from './grozavesti-entrances.js';
import { signedArea } from './world-shared.js';

const lift=([x,z],h)=>[x,h,z];
const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const normal=([x,z],[u,v],sign)=>[(v-z)*sign,0,(x-u)*sign];
function wall(mb,a,b,base,top,end,col,sign) {
    mb.face4(lift(a,base),lift(b,base),lift(b,end),lift(a,top),col,normal(a,b,sign));
}

// The two deep shadows are behind the same pale frame. Close each recess at
// the back and keep the solid OSM collision boundary. No access is evidenced.
function doubleBay(mb,detail,[ax,az],[bx,bz],base,top,col,sign) {
    const L=Math.hypot(bx-ax,bz-az), ux=(bx-ax)/L, uz=(bz-az)/L, nx=uz*sign, nz=-ux*sign;
    const {panel,box}=wallTools(mb,detail,{ax,az,bx,bz,L,nx,nz});
    const point=(s,y,d=0)=>[ax+s*ux+nx*d,y,az+s*uz+nz*d];
    const shadow=rgb('#28212a'), reveal=shadeRgb(col,.58), lintel=top-.26, depth=.32;
    panel(0,L,lintel,top,col);
    panel(0,.28,base,lintel,col);
    panel(L/2-.135,L/2+.135,base,lintel,col);
    panel(L-.28,L,base,lintel,col);
    for (const [u,v] of [[.28,L/2-.135],[L/2+.135,L-.28]]) {
        panel(u,v,base,lintel,shadow,-depth);
        for (const j of [u,v]) {
            const s=j===u ? 1 : -1;
            mb.face4(point(j,base),point(j,base,-depth),point(j,lintel,-depth),point(j,lintel),reveal,[s*ux,0,s*uz]);
        }
        for (const y of [base,lintel]) mb.face4(point(u,y),point(v,y),point(v,y,-depth),point(u,y,-depth),
            y===base ? rgb('#908780') : reveal,[0,y===base ? 1 : -1,0]);
        box((u+v)/2,lintel-.09,v-u,.09,.065,shadeRgb(shadow,.64),.034-depth,detail);
    }
}

export function afluentuluiGarage(b,mb,detail,col,y0,tone) {
    const p=b.roofProfile;
    if (b.sourceId!=='w1453379409' || !b.reviewedHeight || !matchesAfluentului(b) || b.sourceRoofColour ||
        b.h!==3.74 || b.levels!==1 || p?.shape!=='gabled' || p.eavesM!==2.79 || p.totalM!==b.h || p.riseM!==.95) return null;
    const [a,bend,c,d,e,f]=b.ring, sign=Math.sign(signedArea(b.ring));
    const h=p.eavesM, rear=h-.29, q=mix(e,f,distance(c,d)/distance(e,f));
    const ridge=lift(mix(c,d,.5),b.h), far=lift(mix(q,e,.5),b.h);
    const front=tone && !b.sourceColour ? rgb(tone) : col;
    doubleBay(mb,detail,c,d,y0,h,front,sign);
    for (const [i,j,l,r] of [[a,bend,rear,h],[bend,c,h,h],[d,e,h,h],[e,q,h,h],[q,f,h,rear],[f,a,rear,rear]])
        wall(mb,i,j,y0,l,r,col,sign);
    const A=lift(a,rear), B=lift(bend,h), C=lift(c,h), D=lift(d,h), E=lift(e,h), F=lift(f,rear), Q=lift(q,h);
    mb.face3(C,D,ridge,front,normal(c,d,sign));
    mb.face3(E,Q,far,col,normal(e,q,sign));
    // Carry the elbow vertex onto the main roof and meet the shallow return
    // exactly on B–Q. The collision height interpolates these same triangles.
    return roofFromFaces([[C,ridge,B],[B,ridge,Q],[ridge,far,Q],[ridge,D,E],[ridge,E,far],
        [A,B,Q],[A,Q,F]],[],[],distance(c,d)/2);
}

// The adjoining outline has a narrow lower roof strip on its southwest side.
// Replace only the affected walls. Other faces retain their normal treatment.
export function afluentuluiStrip(b,mb,col,y0) {
    const p=b.roofProfile;
    if (b.sourceId!=='w1453379408' || !matchesAfluentului(b) || !b.reviewedNoShopfront || b.sourceRoofColour ||
        b.roofColour!=='#ccd7e0' || b.h!==6.4 || p?.totalM!==b.h || p.shape!=='flat' || p.eavesM!==b.h) return null;
    const [a,corner,c,d,e,f]=b.ring, sign=Math.sign(signedArea(b.ring));
    const x=mix(corner,a,distance(c,d)/distance(corner,a)), h=b.h, low=h-.43;
    wall(mb,a,x,y0,h,h,col,sign);
    wall(mb,x,corner,y0,low,low,col,sign);
    wall(mb,corner,c,y0,low,low,col,sign);
    wall(mb,c,d,y0,low,low,col,sign);
    wall(mb,x,d,low,h,h,shadeRgb(col,.76),sign);
    const [A,X,D,E,F]=[a,x,d,e,f].map(v=>lift(v,h)), [B,C,U,V]=[corner,c,x,d].map(v=>lift(v,low));
    const roof=roofFromFaces([[A,X,D],[A,D,E],[A,E,F],[B,C,U],[U,C,V]],[],[],0);
    const main=rgb(b.roofColour), strip=rgb('#c0cbd4');
    roof.colours=[main,main,main,strip,strip];
    return roof;
}
