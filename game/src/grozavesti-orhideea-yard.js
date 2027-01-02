// The red pair by Brico Dépôt and two service roofs in the Grozăvești pack.
// See research/grozavesti-orhideea-yard.md for photos and model limitations.
import { rgb, shadeRgb } from './geobuild.js';

const shapes={
    w1331454040:[[137.6578,-718.5462],[127.0711,-714.9122],[124.8775,-721.28],[135.4641,-724.914]],
    w1331454039:[[162.4234,-725.7253],[151.8368,-722.0913],[149.6432,-728.4591],[160.2298,-732.0932]],
    w247015174:[[149.2299,-724.7251],[138.6433,-721.0911],[136.4497,-727.459],[147.0363,-731.093]],
    w191048842:[[-420.5158,198.015],[-393.5804,205.383],[-390.2661,193.2919],[-417.2015,185.9238]],
    w314810189:[[154.4119,-118.3445],[185.0034,-116.3885],[184.3756,-106.6756],[153.7841,-108.6315]]
};

function matches(b) {
    const outline=shapes[b.sourceId], p=b.roofProfile;
    if (!outline || !p || b.minH || b.flags&1 || b.skip || b.assembly || b.holes?.length ||
        b.overlapCut || b.passages?.length || b.sourceSurface || b.sourceColour || b.sourceRoofColour ||
        !b.reviewedNoShopfront || p.totalM!==b.h || b.ring.length!==4 ||
        outline.some(([x,z],k)=>Math.hypot(b.ring[k][0]-x,b.ring[k][1]-z)>.001) ||
        [p.raw,p.originalOSM].some(tags=>tags && Object.keys(tags).some(k=>k.startsWith('roof:') ||
            k==='min_height' || k==='building:min_level'))) return false;
    if (b.sourceId==='w314810189')
        return b.h===3.2 && b.levels===1 && p.shape==='gabled' && p.riseM===.45 &&
            p.heightSource==='OSM building:levels estimate' && p.originalOSM?.['building:levels']==='1';
    if (b.sourceId==='w191048842')
        return b.h===4.55 && b.levels===1 && b.reviewedHeight && p.shape==='flat' &&
            p.heightSource==='oblique image review estimate';
    return b.h===3 && !b.levels && p.shape==='flat' && p.heightSource==='OSM height' &&
        p.originalOSM?.height==='3' && !p.originalOSM?.['building:levels'];
}

export function emitOrhideeaShell(b,mb,colour) {
    if ((b.sourceId!=='w1331454040' && b.sourceId!=='w1331454039') || !b.roofColour || !matches(b)) return null;
    const [a,c,,d]=b.ring, x=(c[0]+d[0])/2, z=(c[1]+d[1])/2;
    const width=Math.hypot(a[0]-c[0],a[1]-c[1]), depth=Math.hypot(a[0]-d[0],a[1]-d[1]);
    const yaw=Math.atan2(c[1]-a[1],a[0]-c[0]), radius=depth/2-.084;
    // Packed service boxes are too narrow for a full-scale circular cap.
    // Keep the whole original collision rectangle, marked by a low pad.
    mb.box(x,.01,z,width-.02,.196,depth-.02,yaw,rgb('#8d8981'));
    const cap=rgb(b.roofColour), trim=shadeRgb(cap,.63), n=32;
    function loop(y,r,col) {
        const start=mb.vc;
        for (let i=0;i<n;i++) {
            const angle=i*2*Math.PI/n,u=Math.cos(angle),v=Math.sin(angle);
            mb.v(x+r*u,y,z+r*v,u,0,v,0,0,col);
        }
        return start;
    }
    function join(lo,hi) {
        for (let i=0;i<n;i++) {
            const j=(i+1)%n;
            mb.tri(lo+i,hi+i,lo+j);
            mb.tri(lo+j,hi+i,hi+j);
        }
    }
    join(loop(.2,radius,colour),loop(2.805,radius,colour));
    const base=loop(.29,radius+.045,trim);
    join(loop(.203,radius+.045,trim),base);
    join(base,loop(.31,radius-.006,trim));
    const lip=radius+.046;
    const rim=loop(2.77,lip,trim);
    join(loop(2.753,radius-.006,trim),rim);
    join(rim,loop(2.856,lip,trim));
    // A shallow circular lid and a dark radial strip, visible in all six views.
    const centre=mb.v(x,2.958,z,0,1,0,0,0,cap);
    for (let i=0;i<n;i++) {
        const angle=i*2*Math.PI/n,u=Math.cos(angle),v=Math.sin(angle);
        mb.v(x+lip*u,2.856,z+lip*v,.03*u,.99955,.03*v,0,0,cap);
    }
    for (let i=0;i<n;i++) mb.tri(centre,centre+1+(i+1)%n,centre+1+i);
    const u=Math.sin(yaw), v=Math.cos(yaw);
    const at=(s,r)=>[x-s*u+r*v,b.h-s*.102/lip,z-s*v-r*u];
    const strip=[at(0,-.224),at(0,.224),at(radius,.224),at(radius,-.224)];
    mb.face4(...strip,trim,[0,1,0]);
    for(let i=0;i<4;i++){
        const [x1,h1,z1]=strip[i], [x2,h2,z2]=strip[(i+1)%4];
        mb.face4([x1,h1-.06,z1],[x2,h2-.06,z2],strip[(i+1)%4],strip[i],trim,[z1-z2,0,x2-x1]);
    }
    // No change to the district's one collision object per OSM way.
    return {faces:[],walls:[],heightAt:()=>b.h};
}

// The three bands on the low UPB annex run across its full width. Retain
// the single mapped outline and one continuous top for collision checks.
export function campusAnnexRoof(b) {
    if (b.sourceId!=='w191048842' || !matches(b)) return null;
    const [a,c,d,e]=b.ring, faces=[], colours=[];
    const at=(p,q,f)=>[p[0]+(q[0]-p[0])*f,b.h,p[1]+(q[1]-p[1])*f];
    const bands=[[0,.315,'#aa3c32'],[.315,.502,'#ebe7de'],[.502,1,'#cb745e']];
    for(const [s,t,hex] of bands) {
        const p=at(a,c,s), q=at(a,c,t), r=at(e,d,t), v=at(e,d,s);
        faces.push([p,q,r],[p,r,v]);
        colours.push(rgb(hex),rgb(hex));
    }
    return {faces,colours,walls:[],heightAt:()=>b.h};
}

// The narrow ridge strip on the flat service room and two groups of panels
// on the industrial roof. Pose in the mapped frame, without resampling walls.
export function emitGrozavestiServiceRoof(b,mb) {
    if ((b.sourceId!=='w247015174' && b.sourceId!=='w314810189') || !matches(b)) return false;
    const [a,c,,d]=b.ring,p=b.roofProfile;
    function point(s,t,dy){
        const x=a[0]+s*(c[0]-a[0])+t*(d[0]-a[0]), z=a[1]+s*(c[1]-a[1])+t*(d[1]-a[1]);
        const q=x*p.axis[0]+z*p.axis[1];
        return [x,b.h-p.riseM*Math.abs(2*q-p.low-p.high)/(p.high-p.low)+dy,z];
    }
    function patch(s,t,w,l,dy,col) {
        mb.face4(point(s,t,dy),point(s+w,t,dy),point(s+w,t+l,dy),point(s,t+l,dy),col,[0,1,0]);
    }
    if (b.sourceId==='w247015174') {
        patch(.493,.275,.089,.43,.024,rgb('#48423e'));
        patch(.505,.305,.065,.37,.05,rgb('#cec5a8'));
    } else {
        for (const [s,count] of [[.224,4],[.42,6]]) {
            patch(s,.65,.042*count,.199,.026,rgb('#92938a'));
            for (let i=0;i<count;i++) patch(s+.004+.042*i,.665,.034,.17,.051,rgb('#454d50'));
        }
    }
    return true;
}
