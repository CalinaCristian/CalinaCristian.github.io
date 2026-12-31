// The Grand Connection at 555 Tower. See research/555-pavilion.md.
import { rgb, shadeRgb } from './geobuild.js';
import { roofMesh } from './building-roofs.js';
import { triangulate } from './triangulate.js';
import { offset } from './landmarks/kit.js';
import { pointInPolygon } from './util.js';
import { undelta } from './world-shared.js';

const corners=[[-111.21,-110.65],[-139.69,-113.78],[-166.53,-108.80],
    [-152.74,-79.58],[-129.06,-75.79],[-115.74,-76.51]];
const steel=rgb('#17202a'), shadow=rgb('#232930'), bronze=rgb('#855a3f'), oak=rgb('#ab7444');
const green=rgb('#566044'), edge=rgb('#575e61');

// Paving between the two shelter roofs, the pavilion and the tower podium.
// See the developer's floor plan. Keep clear of the mapped service lane,
// preserve the planter in the central plaza, and stop at the next frontage.
export function pavilionPlaza(ground,data,polyOnRibbon){
    const index=data.areaSourceIds?.indexOf('w1556489736'), area=data.areas?.[index];
    if(!area || data.areaKinds[area[0]]!=='scrub' || !area[2]) return false;
    const planter=undelta(area[2],0);
    const boundary=[[-175.9,-125.4],[-107.1,-125.4],[-106.6,-68.1],[-164.8,-66.8],[-175.9,-81]];
    if (!planter?.length || !planter.every(([x,z])=>pointInPolygon(x,z,boundary)) ||
        polyOnRibbon(boundary)) return false;
    const {pts,tris}=triangulate(boundary,[planter]);
    if(!tris.length) return false;
    ground.flatPoly(pts,tris,.132,rgb('#aba59c'),.25);
    return true;
}

export function emitPavilion(b,mb,detail,bays,glass){
    const {ring,roofProfile:p}=b;
    if(b.sourceId!=='w1214423753' || b.h!==12 || b.levels!==2 || p?.shape!=='flat' ||
        p.heightSource!=='operator floor count estimate' || b.sourceColour || b.minH || b.holes?.length ||
        b.assembly || b.overlapCut || b.passages?.length || b.reviewedNoShopfront || ring.length!==corners.length ||
        ring.some(([x,z],i)=>Math.hypot(x-corners[i][0],z-corners[i][1])>.03)) return null;

    // The drive flattens the grade. Model the observed clearances on that
    // plane, and let the same slope control the drawable and walkable top.
    const low=ring[2][0], high=ring[0][0], rise=5.49;
    const soffit=x=>11.58-rise*(x-low)/(high-low);
    const roof=roofMesh(ring,[],{...p,shape:'skillion',axis:[1,0],low,high,
        eavesM:b.h-rise,riseM:rise},triangulate);
    roof.walls=[]; roof.wallNormals=[];
    if(!b.sourceRoofColour) roof.colours=roof.faces.map(()=>green);
    const eave=offset(ring,1.21);
    let sequence=0;
    for(let i=0;i<ring.length;i++){
        const j=(i+1)%ring.length, [ax,az]=ring[i], [bx,bz]=ring[j];
        const len=Math.hypot(bx-ax,bz-az), nx=(az-bz)/len, nz=(bx-ax)/len;
        const yaw=Math.atan2(nx,nz), normal=[nx,0,nz];
        const at=(u,y,d=0)=>[ax+u*nz+d*nx,y,az-u*nx+d*nz];
        const top=u=>soffit(ax+u*nz);
        const lip=(k,height)=>[eave[k][0],soffit(ring[k][0])+height,eave[k][1]];
        const a=at(0,top(0)), c=at(len,top(len));
        mb.face4(at(0,.18),at(len,.18),c,a,glass,normal);
        // The perimeter wraps the same mitred corners on all six edges.
        mb.face4(a,c,lip(j,0),lip(i,0),oak,[0,-1,0]);
        mb.face4(lip(i,0),lip(j,0),lip(j,.42),lip(i,.42),steel,normal);
        mb.face4(lip(i,.42),lip(j,.42),at(len,top(len)+.42),at(0,top(0)+.42),edge,[0,1,0]);

        const n=Math.round(len/3.72), pitch=len/n;
        // The lower volume shows through the glass on the western side.
        // The six-sided upper volume has alternating copper and black fins.
        for(let k=0;k<n;k++){
            const u=k*pitch, v=(k+1)*pitch;
            const [x,y,z]=at((u+v)/2,.26,.064);
            bays.push({x,y,z,yaw,width:pitch-.108,height:2.87,slot:9,framed:true,
                mappedLayout:[14,15,9,16][sequence++%4]});
            for(const t of [u,u+pitch/2]){
                const s=t+pitch/2, lower=Math.min(top(t),top(s))>8.4 ? 5.09:3.24;
                const tint=shadeRgb(glass,(k+i)%3===1 ? 1.18:.85);
                mb.face4(at(t,3.14,.028),at(s,3.14,.028),at(s,top(s)-.13,.028),at(t,top(t)-.13,.028),tint,normal);
                mb.box(...at(t,.18,.103),.081,top(t)-.18,.097,yaw,steel);
                // The copper fin ends follow a chevron across the dark frame.
                const slope=Math.abs(2*((t/14)%1)-1);
                const foot=lower+.36+slope*(top(t)-lower-.78);
                detail.box(...at(t,foot,.22),.063,top(t)-foot,.24,yaw,bronze);
                // Short bars split the lights below the sloping fascia.
                detail.face4(at(t,top(t)-.44,.046),at(s,top(s)-.44,.046),
                    at(s,top(s)-.38,.046),at(t,top(t)-.38,.046),shadow,normal);
            }
        }
        for(const y of [.18,3.13]) mb.box(...at(len/2,y,.099),len,.094,.143,yaw,steel);
        if(Math.max(top(0),top(len))>8.4){
            mb.box(...at(len/2,4.73,.08),len,.423,.092,yaw,shadow);
            mb.box(...at(len/2,5.152,.119),len,.048,.109,yaw,steel);
        }
    }
    return roof;
}
