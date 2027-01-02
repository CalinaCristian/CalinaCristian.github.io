// Three background shells. Their photographs and USGS roof bands are
// recorded in research/seattle-individual-heights.md. Use the actual ring
// for every wall, including the two deep cuts at Bellegrove.
import { rgb, shadeRgb } from './geobuild.js';
import { TILE, signedArea } from './world-shared.js';
import { emitAlley111 } from './bellevue-alley111.js';

const retail='w31538831', clinic='w379158181', office='w44613442';
const sites={
    [retail]:[5.7,2,[[-245.216,433.904],[-235.491,434.026],[-208.206,434.548],
        [-207.643,373.559],[-237.84,372.592],[-244.241,373.015],[-244.549,395.919]]],
    [clinic]:[11.1,3,[[602.974,-1040.84],[603.365,-1067.812],[630.868,-1067.712],
        [630.868,-1062.644],[634.26,-1062.644],[634.552,-1067.59],[661.38,-1067.601],
        [661.17,-1040.529],[633.584,-1040.529],[633.404,-1048.041],[629.772,-1047.941],[629.99,-1040.529]]],
    [office]:[8.9,2,[[1223.058,-416.245],[1223.148,-386.095],[1203.847,-386.039],
        [1203.855,-383.105],[1180.419,-383.028],[1180.374,-395.63],[1191.09,-395.663],
        [1191.075,-401.175],[1197.049,-401.198],[1197.034,-405.187],[1202.662,-405.209],
        [1202.647,-409.199],[1208.943,-409.21],[1208.928,-416.212]]]
};
const dark=rgb('#393736'), graphite=rgb('#484646'), blue=rgb('#294b87');
const glass=TILE.glass+14*16, panes=['#384554','#63737d','#566675','#415566'].map(c=>rgb(c));

export function emitBellevueLowRise(b,mb,detail,colour){
    if(b.sourceId==='w243990028')return emitAlley111(b,mb,detail,colour);
    const {sourceId:id,ring,h,roofProfile:p}=b, site=sites[id];
    if(!site || h!==site[0] || b.levels!==site[1] || p?.shape!=='flat' || p.eavesM!==h ||
        p.heightSource!=='LiDAR estimate' || b.minH || b.passages?.length || b.holes?.length ||
        b.assembly || b.sourceColour || b.overlapCut || b.flags&1 || ring.length!==site[2].length ||
        ring.some(([x,z],i)=>Math.hypot(x-site[2][i][0],z-site[2][i][1])>.002))return 0;
    const start=mb.ic, direction=signedArea(ring)>0?1:-1;
    const joint=shadeRgb(colour,.66);
    for(let i=0;i<ring.length;i++){
        const [x,z]=ring[i],[X,Z]=ring[(i+1)%ring.length];
        const L=Math.hypot(X-x,Z-z),u=(X-x)/L,v=(Z-z)/L,nx=v*direction,nz=-u*direction;
        const at=(s,d=0)=>[x+u*s+nx*d,z+v*s+nz*d];
        const stripe=(lo,hi,c)=>mb.wall(x,z,X,Z,lo,hi,nx,nz,c);
        function block(s,y,w,rise,d,c){
            const [a,k]=at(s,d/2-.01);
            detail.box(a,y,k,w,rise,d+.02,Math.atan2(nx,nz),c);
        }
        function ribbon(lo,hi,width,margin=0){
            if(margin){
                mb.wall(x,z,...at(margin),lo,hi,nx,nz,colour);
                mb.wall(...at(L-margin),X,Z,lo,hi,nx,nz,colour);
            }
            const n=Math.max(1,Math.round((L-2*margin)/width)),w=(L-2*margin)/n;
            for(let j=0;j<n;j++){
                const a=margin+w*j,t=(j%4)/4;
                mb.wall(...at(a),...at(a+w),lo,hi,nx,nz,panes[(j+i)%4],t+.012,t+.238,.062,.421,glass);
                if(j)detail.wall(...at(a-.022,.034),...at(a+.022,.034),lo,hi,nx,nz,dark);
            }
        }
        if(id===clinic){
            // The OSM bays recess at both ends. Keep the sides of the
            // stair cores solid, with a door and rain hood across each end.
            if(i===3 || i===9){
                ribbon(.18,2.53,1.1,.56);
                stripe(2.53,h,shadeRgb(colour,.81));
                block(L/2,2.67,L-.28,.209,.97,graphite);
            }else if(L<10)stripe(.18,h,colour);
            else {
                let y=.18;
                for(const bottom of [1.03,4.64,8.14]){
                    stripe(y,bottom,colour);
                    ribbon(bottom,bottom+1.68,1.48,2.18);
                    y=bottom+1.68;
                }
                stripe(y,h-.51,colour);
                stripe(h-.51,h,dark);
                block(L/2,h-.48,L,.43,.64,graphite);
                for(const side of [3.64,L-3.64])block(side,.18,.183,h-.73,.244,joint);
            }
        }else if(id===retail){
            stripe(.18,.495,dark);
            ribbon(.495,2.68,2.09,.42);
            stripe(2.68,2.97,dark);
            stripe(2.97,3.829,colour);
            ribbon(3.829,5.239,1.47);
            stripe(5.239,h,graphite);
            // The narrow mullions line up with the panes. Only the wide
            // corner posts need a return on these background buildings.
            block(0,2.85,.09,h-2.85,.119,dark);
            for(let j=1,n=Math.max(1,Math.round(L/1.47));j<n;j++){
                const s=j*L/n;
                detail.wall(...at(s-.036,.05),...at(s+.036,.05),2.97,3.829,nx,nz,dark);
            }
            block(L/2,2.702,L,.148,.42,dark);
        }else{
            // Two strips of dark glazing follow the stepped northwest
            // frontage. Recesses and blue supports stay on that side only.
            stripe(.18,1.142,colour);
            ribbon(1.142,3.442,1.76);
            stripe(3.442,5.656,colour);
            ribbon(5.656,7.349,1.76);
            stripe(7.349,h,colour);
            for(const y of [.645,4.19,4.945,8.037])detail.wall(...at(0,.035),...at(L,.035),y,y+.037,nx,nz,joint);
            if(i===5||i===7||i===9||i===11)block(.398,.18,.247,3.262,.266,blue);
        }
    }
    return (mb.ic-start)/3;
}
