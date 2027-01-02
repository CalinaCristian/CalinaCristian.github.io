// The separate rear building between Popa Soare and Intrarea Pristolului.
// The 2020 colour belongs to just the east return of its raised centre.
// See research/popa-soare-return.md for the two obliques and the plan.
import { rgb, shadeRgb } from './geobuild.js';
import { TILE, TILE_GRID } from './world-shared.js';
import { triangulate } from './triangulate.js';
import { roofFromFaces } from './dinamo-north.js';

const outline=[[473.57,-493.47],[472.9,-505.87],[475.6,-511.26],[479.38,-514.36],
    [494.38,-514.23],[496.8,-504.25],[498.83,-504.52],[499.78,-500.88],
    [500.99,-498.46],[489.78,-496.29],[489.51,-494.55],[482.89,-492.66],[481.55,-496.03]];

const metal=rgb('#757879'), rim=rgb('#6a6561'), red=rgb('#934c3e'), lead=rgb('#b3b1a8');
const mix=([x,z],[u,v],t)=>[x+t*(u-x),z+t*(v-z)];

export function emitPopaReturn(b,mb,detail,wall,tone,tile,tags) {
    const r=b.ring,p=b.roofProfile;
    if(!tone || b.sourceId!=='w256329810' || b.h!==12.8 || p?.shape!=='flat' || p.totalM!==b.h ||
        p.heightSource!=='style estimate' || b.levels || b.minH || b.skip || b.flags&1 ||
        b.holes?.length || b.assembly || b.passageSolids || b.passages?.length || b.overlapCut ||
        b.sourceColour || b.reviewedColour || b.sourceRoofColour || b.sourceSurface || b.assemblySurface ||
        [p.raw,p.originalOSM,tags].some(t=>t && Object.keys(t).some(k=>k.startsWith('roof:') ||
            ['building:levels','building:colour','height','min_height'].includes(k))) ||
        r?.length!==outline.length || r.some(([x,z],i)=>Math.hypot(x-outline[i][0],z-outline[i][1])>.047))return null;
    // Split the north edge and join it to the two measured changes of
    // direction in the south outline. Every exterior point stays in place.
    const a=mix(r[3],r[4],.143), e=mix(r[3],r[4],.631), j=mix(e,r[9],.528);
    const west=9.29, east=9.58, cap=10.24, high=b.h;
    const pieces=[
        [[a,e,j,r[9],r[10],r[11],r[12]],high,red],
        [[j,...r.slice(5,10)],cap,lead],
        [[e,r[4],r[5],j],east,rgb('#a29b8b')],
        [[...r.slice(0,4),a,r[12]],west,metal],
    ];
    const faces=[], colours=[];
    for(const [poly,h,col] of pieces){
        const {pts,tris}=triangulate(poly,[]);
        if(!tris.length)return null;
        for(const t of tris){
            faces.push(t.map(i=>[pts[i][0],h,pts[i][1]]));
            colours.push(col);
        }
    }

    function panel([x,z],[u,v],y,h,col,tileId=-1,rows=1) {
        const L=Math.hypot(u-x,v-z);
        const [cols,storeys]=TILE_GRID[tileId%16] || [1,1];
        mb.wall(x,z,u,v,y,h,(v-z)/L,(x-u)/L,col,0,L/(3.28*cols),0,rows/storeys,tileId);
    }
    // Existing procedural finish on the unsurveyed lower walls. No transfer
    // of the oblique sample to the other sides or to the neighbouring units.
    const exterior=[r[0],r[1],r[2],r[3],a,e,...r.slice(4)];
    const tops=[west,west,west,west,high,east,east,cap,cap,cap,cap,high,high,high,west];
    for(let i=0;i<exterior.length;i++){
        const p=exterior[i],q=exterior[(i+1)%exterior.length],h=tops[i];
        panel(p,q,.1,.83,shadeRgb(wall,.64));
        panel(p,q,.83,h-.219,wall,tile,h===high?4:3);
        panel(p,q,h-.219,h,rim);
    }
    panel(r[12],a,west,high,wall,TILE.plain+16*6);
    panel(e,j,east,high,rgb(tone),TILE.plain+16*6);
    panel(j,r[9],cap,high,rgb(tone),TILE.plain+16*6);
    panel(j,r[5],east,cap,rim);
    const yaw=Math.atan2(e[0]-r[9][0],e[1]-r[9][1]);
    for(const [s,h] of [[.18,11.38],[.71,10.92]]){
        const [x,z]=mix(e,r[9],s);
        detail.box(x+.04,h,z,.096,.73,.823,yaw,rim);
        detail.box(x+.094,h+.081,z,.042,.538,.653,yaw,rgb('#353433'));
    }
    return {...roofFromFaces(faces,[],[],0),colours};
}
