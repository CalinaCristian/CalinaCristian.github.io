// Autogara IDM. Mapped canopy w1178109597 over asphalt platform w839372104.
// See research/grozavesti-bogdan.md for survey dates and visibility limits.
import { rgb } from './geobuild.js';
import { Y } from './world-shared.js';
import { triangulate } from './triangulate.js';

const roof=[[585.8243,-920.573],[590.7361,-922.4067],[600.0829,-896.1351],[595.9738,-893.4568]];
// The notch excludes the adjoining enclosed ticket office w1178109596.
const platform=[[584.1871,-919.9618],roof[0],roof[1],[592.6278,-923.118],
    [590.5772,-928.5857],[591.4356,-928.9079],[602.507,-897.7465],roof[2],roof[3],
    [593.1603,-891.6231],[580.0701,-924.8405],[582.0729,-925.5851]];

export function applyIdmCanopy(key,buildings,tags) {
    if (key!=='bucharest-grozavesti') return;
    const b=buildings.find(r=>r.sourceId==='w1178109597'), p=b?.roofProfile;
    if (!b || b.skip || b.canopy || b.assembly || b.overlapCut || b.sourceSurface || b.passages?.length ||
        b.holes?.length || b.heightSourceCode!==0 || b.style!=='plain' || b.h!==3 || b.minH!==0 || b.levels!==0 ||
        p?.shape!=='flat' || p.heightSource!=='OSM height' || p.raw?.height!=='3' || p.eavesM!==3 ||
        p.totalM!==3 || p.riseM!==0 || b.ring.length!==4 ||
        !roof.every(([x,z],i)=>Math.abs(b.ring[i][0]-x)<.0001 && Math.abs(b.ring[i][1]-z)<.0001)) return;
    for (const src of [tags?.[b.sourceId],p.originalOSM,p.raw]) {
        if (!src) continue;
        if (src.building!=null && src.building!=='roof' || src.height!=null && Number(src.height)!==3 ||
            ['min_height','building:min_level','building:levels','building:part','roof:height','roof:levels','roof:shape'].some(k=>src[k]!=null)) return;
    }
    // Central spine leaves both bus boarding edges clear. These positions
    // still pass through the usual support / building / road conflict checks.
    const [[ax,az],[bx,bz],[cx,cz],[dx,dz]]=b.ring;
    const posts=Array.from({length:7},(_,i)=>{
        const t=.05+i*.15;
        return [((ax+bx)*(1-t)+(cx+dx)*t)/2,((az+bz)*(1-t)+(cz+dz)*t)/2];
    });
    b.minH=2.62;
    b.roofColour ||= '#e3e4e0';
    b.reviewedNoShopfront=true;
    b.canopy={idm:true,topM:b.h,topSource:'height',clearanceM:b.minH,clearanceSource:'estimate',
        estimateSupports:true,supportSource:'estimate',supportWidthM:.17,posts};
}

export function emitIdmPlatform(b,mb,c,signs,addSignQuad) {
    const {pts,tris}=triangulate(platform);
    // Painted apron at the platform only. Leave the adjacent road ribbons
    // and their existing kerbs above this insert.
    mb.flatPoly(pts,tris,Y.side+.023,rgb('#924839'),.1,-1);
    const rim=rgb('#9d9b97');
    for (const i of [1,3]) {
        const [x,z]=b.ring[i], [u,v]=b.ring[(i+1)%4];
        mb.box((x+u)/2,b.h-.037,(z+v)/2,.084,.094,Math.hypot(u-x,v-z),Math.atan2(u-x,v-z),rim);
    }
    // OSM lit=yes. Estimated flush strips on the underside, aligned with
    // the boarding edges. Leave the 2.62 m clearance plane intact.
    for (let i=1;i<b.canopy.posts.length;i++) {
        const [x,z]=b.canopy.posts[i-1], [u,v]=b.canopy.posts[i];
        const theta=Math.atan2(u-x,v-z);
        for (const offset of [-1.24,1.24]) {
            const pt=(s,w)=>[(u+x)/2+(offset+w)*Math.cos(theta)+s*Math.sin(theta),
                b.minH-.007,(v+z)/2-(offset+w)*Math.sin(theta)+s*Math.cos(theta)];
            mb.face4(pt(-.65,-.08),pt(.65,-.08),pt(.65,.08),pt(-.65,.08),rgb('#fff8df'),[0,-1,0]);
        }
    }
    // Southern edge. The western edge is on the viewer's left.
    const [[x,z],[u,v]]=b.ring.slice(2), length=Math.hypot(u-x,v-z);
    const nx=(v-z)/length, nz=(x-u)/length, angle=Math.atan2(nx,nz);
    for (const [text,t,w,col] of [['AUTOGARA',.50,1.93,'#7a283c'],['IDM',.20,.944,'#414348']]) {
        const label=signs.get(text,'#dbdbd4',col,null,false,true);
        if (label) addSignQuad(c,x+(u-x)*t,z+(v-z)*t,angle,1,w,.314,(b.h+b.minH)/2,label,.039);
    }
    for (let i=0;i<4;i++)
        mb.box(x+.755*(u-x)+nx*.031,b.minH+.196+i*.032,z+.755*(v-z)+nz*.031,.36-i*.031,.015,.043,angle,rim);
}
