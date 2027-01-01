// East face of Concourse B. The 2025 county view exposes two returning
// flights around the open apron notch. The 2021 height sections are in
// research/seatac-concourse-b.md. All dimensions of the treads are estimates.
import { rgb } from './geobuild.js';

const outline=[
    [-1394.530,884.689],[-1390.014,884.677],[-1389.999,890.423],
    [-1392.069,890.379],[-1392.122,895.013],[-1389.984,895.013],
    [-1389.969,900.592],[-1394.500,900.603],[-1394.508,895.835],
    [-1395.547,895.835],[-1395.501,889.712],[-1394.523,889.712],
];

export function emitConcourseBStairs(b, cell, collision, tags){
    const p=b.roofProfile;
    if(b.sourceId!=='w1166103696' || b.h!==6.8 || b.style!=='plain' || !b.reviewedHeight ||
        b.skip || b.flags || b.name || b.minH || b.levels || b.assembly || b.canopy || b.shop ||
        b.sourceColour || b.sourceRoofColour || b.reviewedColour ||
        b.holes?.length || b.passages?.length || b.overlapCut || p?.shape!=='flat' ||
        p.heightSource!=='LiDAR estimate' || p.totalM!==b.h || p.eavesM!==b.h ||
        b.ring.length!==outline.length ||
        outline.some(([x,z],i)=>Math.hypot(x-b.ring[i][0],z-b.ring[i][1])>.015)) return false;
    for(const data of [tags,p.raw,p.originalOSM]){
        if(data && Object.entries(data).some(([key,v])=>key!=='building'||v!=='yes'))return false;
    }

    const {solid,detail}=cell;
    const steel=rgb('#aaaead'), dark=rgb('#697276'), rail=rgb('#ced0c9'), edge=rgb('#d4d4cb');
    const mid=2.18, deck=4.24, top=b.h;
    const west=-1394.44, turn=-1392.24, east=-1390.09;
    // A single inclined height band per flight. The lower limit follows
    // the stringer so nothing fills the walkable space under the landing.
    function volume(l,r,a,d,y0,y1,fromY,thick,n){
        const x=(l+r)/2,z=(a+d)/2,w=r-l,h=Math.abs(a-d);
        const box={x,z,r:Math.hypot(w,h)/2,hw:w/2,hd:h/2,angle:0,h:y1,minH:y0,y0,y1,
            holes:[],estimated:true,sourceId:b.sourceId,roofHeightAt:()=>y1};
        if(thick){
            const t=(z,offset)=>Math.max(0,Math.min(1,(z-a)/(d-a)+offset/h));
            box.roofHeightAt=(x,z,r=0)=>{
                const u=t(z,r);
                return fromY+(y1-fromY)*(n?Math.min(n,1+Math.floor(u*n))/n:u);
            };
            box.minHeightAt=(x,z,r=0)=>Math.max(0,fromY+(y1-fromY)*t(z,-r)-thick);
        }
        const north=Math.min(a,d),south=Math.max(a,d);
        box.poly=[[l,north],[r,north],[r,south],[l,south]];
        collision.push(box);
    }
    function flat(l,r,a,d,y,h,col,collide=false,mesh=solid){
        mesh.box((l+r)/2,y,(a+d)/2,r-l,h,Math.abs(d-a),0,col);
        if(collide)volume(l,r,a,d,y,y+h);
    }
    function post(x,z,y,h,w,col,collide=false,mesh=solid){
        flat(x-w/2,x+w/2,z-w/2,z+w/2,y,h,col,collide,mesh);
    }
    // Rectangular stringer or rail, level across x and pitched along z.
    function beam(x,w,a,d,y0,y1,h,col,mesh=solid){
        const l=x-w/2,r=x+w/2;
        const side=(x,n)=>mesh.face4([x,y0,a],[x,y0+h,a],[x,y1+h,d],[x,y1,d],col,[n,0,0]);
        side(l,-1);side(r,1);
        for(const y of [0,h])mesh.face4([l,y0+y,a],[r,y0+y,a],[r,y1+y,d],[l,y1+y,d],col,[0,y?1:-1,0]);
    }
    function flight(l,r,a,d,from,to,n){
        const dy=(to-from)/n,dz=(d-a)/n;
        for(let i=0;i<n;i++){
            const y=from+i*dy,z=a+i*dz;
            flat(l,r,z,z+dz,y,dy,steel);
            flat(l+.045,r-.045,z,z+dz*.15,y+dy,.008,edge,false,detail);
        }
        volume(l,r,a,d,Math.max(0,from-.22),to,from,.22,n);
        for(const x of [l+.025,r-.025]){
            beam(x,.075,a,d,Math.max(0,from-.22),to-.22,.225,dark);
            for(const rise of [.5,1.02])beam(x,.045,a,d,from+rise,to+rise,.046,rail);
            for(let i=0;i<=4;i++)post(x,a+(d-a)*i/4,from+(to-from)*i/4,1.03,.047,rail,false,detail);
            volume(x-.038,x+.038,a,d,Math.max(0,from-.22),to+1.07,from+1.07,1.29);
        }
    }

    // Top landing and the short bridge back to the terminal. Both are
    // suspended above the apron. The mapped ring has a narrow west return.
    const a=889.8,d=895.74;
    flat(west,turn,a,d,deck-.2,.2,dark,true);
    flat(-1395.48,west,a,d,deck-.2,.2,dark,true);
    // Door surround just inside the two vertices shared with the terminal.
    const entry=(a+d)/2;
    flat(-1395.48,-1395.39,entry-1.34,entry+1.34,deck,2.4,steel,true);
    for(const sign of [1,-1]){
        const z=entry+sign*.639;
        flat(-1395.39,-1395.35,z-.606,z+.606,deck+.06,2.25,dark);
        flat(-1395.35,-1395.31,z-.487,z+.487,deck+1.19,.99,rgb('#384958'));
        flat(-1395.35,-1395.285,z-.48,z+.48,deck+.96,.052,rail,false,detail);
    }
    for(const x of [west+.075,turn-.075]){
        for(const z of [a+.07,d-.07])post(x,z,0,top-.12,.136,steel,true);
        flat(x-.073,x+.073,a,d,top-.12,.12,steel,true);
    }
    for(const z of [a+.07,(a+d)/2,d-.07])flat(-1395.49,turn,z-.046,z+.046,top-.2,.08,steel);
    for(const y of [deck+.51,deck+1.02])flat(turn-.091,turn-.044,a,d,y,.044,rail);
    for(let j=1;j<5;j++)post(turn-.068,a+(d-a)*j/5,deck,1.027,.047,rail,false,detail);
    volume(turn-.092,turn-.043,a,d,deck,deck+1.06);

    for(const sign of [1,-1]){
        const end=sign===1?884.79:900.49;
        const start=end+sign*1.81, inner=sign===1?a:d, outer=sign===1?890.29:895.135;
        flat(west,east,end,start,mid-.171,.171,dark,true);
        for(const x of [west+.075,east-.075]){
            post(x,end+sign*.08,0,5.41,.13,steel,true);
            post(x,start-sign*.08,0,5.41,.13,steel,true);
            for(const y of [mid+.51,mid+1.02])flat(x-.026,x+.026,end,start,y,.045,rail);
            volume(x-.026,x+.026,end,start,mid,mid+1.065);
            flat(x-.056,x+.056,end,start,5.41,.09,steel,true);
        }
        for(const y of [mid+.51,mid+1.02])flat(west,east,end,end+sign*.049,y,.045,rail);
        for(let j=1;j<=3;j++)post(west+j*(east-west)/4,end+sign*.036,mid,1.028,.044,rail,false,detail);
        volume(west,east,end,end+sign*.049,mid,mid+1.064);
        for(const z of [end,start-sign*.086])flat(west,east,z,z+.083*sign,5.322,.088,steel);
        flight(turn+.22,east,outer,start,0,mid,13);
        flight(west,turn,start,inner,mid,deck,12);
        // The edges in the overhead view line up with the returns from
        // the older canopy. Leave the bays between the rails open.
        for(const x of [west+.074,turn-.075])beam(x,.102,start,inner,5.41,top-.09,.09,steel);
        for(const x of [turn+.282,east-.075]){
            post(x,outer-.066*sign,0,3.24,.117,steel,true);
            beam(x,.087,outer,start,3.18,5.41,.086,steel);
        }
    }
    return true;
}
