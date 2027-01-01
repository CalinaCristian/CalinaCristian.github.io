// King County photos and transverse LiDAR sections in research/seatac-service-buildings.md.
import { rgb, shadeRgb } from './geobuild.js';
import { ringArea } from './building-parts.js';
import { roofMesh } from './building-roofs.js';
import { triangulate } from './triangulate.js';
import { emitB11 } from './seatac-b11.js';

const link = 'w1340862557';
const cascade = 'w1035290129';
const stacked = 'w647566885', yard = 'w1299559359';
const plans = {
    [stacked]:[[-755.794,-627.896],[-757.827,-638.009],[-765.204,-636.564],[-763.171,-626.451]],
    [yard]:[[-745.820,-637.342],[-737.539,-637.209],[-737.351,-648.689],[-745.632,-648.822]],
    [cascade]:[[-636.56,603.27],[-636.63,630.92],[-634.48,630.93],[-634.47,628.78],[-634.46,626.91],[-634.35,603.26]],
    [link]:[[-1431.96,988.32],[-1450.63,988.39],[-1467.62,994.99],[-1490.89,994.83],
        [-1490.91,998.44],[-1467.32,998.59],[-1449.47,991.99],[-1431.97,991.99],[-1431.96,990.14]],
    w1276579146:[[-653.76,1016.25],[-658.72,1016.30],[-658.59,1028.89],[-653.63,1028.84]],
    w647567754:[[-745.56,338.73],[-745.56,344.40],[-737.88,344.40],[-737.88,334.51],[-742.55,334.51],[-742.55,338.73]],
    w647567992:[[-737.13,329.28],[-737.13,318.17],[-745.18,318.17],[-745.18,329.28]],
};

export function fitSeatacService(key,records,tags,supplement) {
    if (key !== 'seattle-seatac') return;
    for (const b of records) {
        const id = b.sourceId, plan = plans[id], p = b.roofProfile;
        if (!plan || !p || b.skip || b.name || b.flags || b.minH || b.assembly || b.canopy ||
            b.passages?.length || b.holes.length || plan.length !== b.ring.length ||
            plan.some(([x,z],i)=>Math.hypot(x-b.ring[i][0],z-b.ring[i][1])>.025)) continue;
        if ([p.raw,p.originalOSM,tags?.[id],supplement?.[id]].some(t => t &&
            ((t.building && t.building!=='yes') || (t['building:levels'] && (id!==link || t['building:levels']!=='1')) ||
             Object.keys(t).some(k=>/^(height$|min_height$|roof:|building:(min_level|part)$|shop$)/.test(k))))) continue;
        if (id===stacked || id===yard) {
            if (p.heightSource!=='LiDAR estimate' || !b.reviewedHeight || b.levels!==1 ||
                b.style!=='house' || b.overlapCut || b.shop || b.sourceRoofColour || b.sourceColour ||
                b.reviewedColour || p.totalM!==b.h) continue;
            if (id===stacked) {
                if (p.shape!=='gabled' || b.h!==4.4 || p.riseM!==.7) continue;
                // Steeper gable from two full transverse sections. The flues
                // above this roof have their own colliders. See seatac-memorial.md.
                b.roofProfile={...p,riseM:1.3,eavesM:3.1};
            } else {
                if (p.shape!=='flat' || b.h!==4 || p.riseM!==0) continue;
                b.roofColour ||= '#b7b2ac';
            }
            b.style='plain';
            b.reviewedNoShopfront=true;
        } else if (id === link) {
            // The single tagged storey is 3.2 m in the district. Only the inferred
            // 1.77 m residential pyramid above it conflicts with the measured roof.
            if (p.heightSource!=='OSM building:levels estimate' || p.raw?.['building:levels']!=='1' ||
                p.shape!=='pyramidal' || p.riseSource!=='footprint estimate' || p.eavesM!==3.2) continue;
            b.h=p.eavesM;
            b.style='plain';
            b.roof='flat';
            b.roofProfile={...p,shape:'flat',totalM:b.h,riseM:0,riseSource:'flat',shapeSource:'LiDAR estimate'};
        } else if (id===cascade) {
            if (p.shape!=='skillion' || p.heightSource!=='LiDAR estimate' || !b.reviewedNoShopfront ||
                p.eavesM!==5.2 || p.totalM!==5.5) continue;
        } else if (p.shape!=='flat' || p.heightSource!=='LiDAR estimate' || !b.reviewedNoShopfront) continue;
        b.seatacService = b.ring;
    }
}

// The Hilton plan locates this link on the east side of Cascade courtyard.
// Model the two runs of returns as parapets. Positions of uprights and the
// gaps above the sills are estimates. No public entrance or walking route
// through the hotel is mapped, so retain the original collision volume.
function cascadeLink(b,mb,col) {
    const {ring,roofProfile:p} = b;
    const trim = shadeRgb(col,1.1), edge = shadeRgb(col,.65);
    const reveal = shadeRgb(col,.43), shadow = shadeRgb(col,.23);
    const sign = Math.sign(ringArea(ring));
    const depth=.16, inner=ring.map(([x,z],i)=>[x+(i<2 ? depth : -depth),z]);
    const {pts,tris}=triangulate(inner);
    for (const tri of tris) {
        for (const [height,ny] of [[.06,1],[2.75,-1],[2.96,1],[5.03,-1]]) {
            const face=tri.map(i=>[pts[i][0],height,pts[i][1]]);
            mb.face3(...face,ny>0 ? edge : shadow,[0,ny,0]);
        }
    }
    for (const [i,[x,z]] of ring.entries()) {
        const [u,v] = ring[(i+1)%ring.length];
        const dx=u-x, dz=v-z, len=Math.hypot(dx,dz), nx=sign*dz/len, nz=-sign*dx/len;
        const at=(t,y,inset=false)=>{
            const [s,z0]=inset ? inner[i] : ring[i];
            const [e,z1]=inset ? inner[(i+1)%ring.length] : ring[(i+1)%ring.length];
            return [s+(e-s)*t,y,z0+(z1-z0)*t];
        };
        const panel=(a,b,y,top,c)=>mb.wall(x+dx*a,z+dz*a,x+dx*b,z+dz*b,y,top,nx,nz,c);
        const inside=(a,b,y,top)=> {
            const [s,,t]=at(a,y,true), [p,,q]=at(b,y,true);
            mb.wall(s,t,p,q,y,top,-nx,-nz,reveal);
        };
        if (len<3) {
            panel(0,1,0,p.eavesM,col);
            inside(0,1,0,p.eavesM);
            continue;
        }
        panel(0,1,0,.16,edge);
        panel(0,1,.16,.88,col);
        panel(0,1,.88,.96,trim);
        panel(0,1,2.75,2.96,edge);
        panel(0,1,2.96,3.74,col);
        panel(0,1,3.74,3.81,trim);
        panel(0,1,5.03,p.eavesM,edge);
        inside(0,1,0,.96);
        inside(0,1,2.75,3.81);
        inside(0,1,5.03,p.eavesM);
        const n=Math.round(len/3), half=.08/len;
        for (let j=0;j<n;j++) {
            const a=j/n, b=(j+1)/n, l=a+half, r=b-half;
            for (const [y,top] of [[.96,2.75],[3.81,5.03]]) {
                panel(a,l,y,top,col);
                panel(r,b,y,top,col);
                inside(a,l,y,top);
                inside(r,b,y,top);
                mb.face4(at(l,y),at(r,y),at(r,y,true),at(l,y,true),trim,[0,1,0]);
                mb.face4(at(l,top),at(r,top),at(r,top,true),at(l,top,true),reveal,[0,-1,0]);
                for (const [t,s] of [[l,1],[r,-1]])
                    mb.face4(at(t,y),at(t,top),at(t,top,true),at(t,y,true),reveal,[s*dx/len,0,s*dz/len]);
            }
        }
    }
    // Three square raised features repeat in both the aerial and the returns.
    // Place them relative to the west edge of the mapped roof.
    for (const z of [610,616.93,625.08]) {
        const x=ring[0][0]+.83;
        mb.box(x,p.eavesM,z,1.04,.85,1.04,0,edge);
        mb.box(x,p.eavesM+.85,z,1.13,.07,1.13,0,trim);
    }
    return roofMesh(ring,b.holes,p,triangulate);
}

// Both round roof openings remain visible in 2019 and 2025. The 2021
// cloud resolves the rim elevations. Keep their dark interiors recessed.
function roofStacks(b,mb,propColl) {
    const [u,v]=b.roofProfile.axis, metal=rgb('#979c99'), lip=rgb('#c8c7bd'), dark=rgb('#363a39');
    for(const [across,along,r,top] of [[-1.03,-2.12,.58,6.3],[1.92,-2.99,.50,6.1]]) {
        const x=b.c[0]+u*across-v*along, z=b.c[1]+v*across+u*along;
        const point=(i,r,h)=>[x+r*Math.cos(i*Math.PI/8),h,z+r*Math.sin(i*Math.PI/8)];
        const low=b.roofProfile.eavesM;
        for(let i=0;i<16;i++){
            const a=(i+.5)*Math.PI/8, nx=Math.cos(a), nz=Math.sin(a);
            const side=(radius,h0,h1,c,n=1)=>mb.face4(point(i,radius,h0),point(i+1,radius,h0),
                point(i+1,radius,h1),point(i,radius,h1),c,[n*nx,0,n*nz]);
            side(r,low,top-.11,metal);
            side(r,top-.11,top,lip);
            side(r*.56,top-.41,top,dark,-1);
            mb.face4(point(i,r,top),point(i+1,r,top),point(i+1,r*.56,top),point(i,r*.56,top),lip,[0,1,0]);
            mb.face3([x,top-.41,z],point(i,r*.56,top-.41),point(i+1,r*.56,top-.41),dark,[0,1,0]);
        }
        propColl.push({x,z,r,hw:r,hd:r,minH:low,y0:low,h:top,y1:top,angle:0,
            sourceId:b.sourceId,kind:'roof-stack',prop:true,estimated:true});
    }
}

export function emitSeatacService(b,mb,col,propColl) {
    if (b.sourceId===link && b.seatacService===b.ring) return emitB11(b,mb);
    if (b.sourceId===cascade) return cascadeLink(b,mb,col);
    const {ring,sourceId:id} = b;
    const h=b.roofProfile.eavesM;
    if (id===stacked) roofStacks(b,mb,propColl);
    const sign = Math.sign(ringArea(ring)), containers = id==='w1276579146';
    const edge = shadeRgb(col,.7), joint = shadeRgb(col,.5), trim = shadeRgb(col,1.2);
    for (const [i,[x,z]] of ring.entries()) {
        const [u,v] = ring[(i+1)%ring.length];
        const dx=u-x, dz=v-z, length=Math.hypot(dx,dz), nx=sign*dz/length, nz=-sign*dx/length;
        const band = (t0,t1,y,top,c) => mb.wall(x+t0*dx,z+t0*dz,x+t1*dx,z+t1*dz,y,top,nx,nz,c);
        const width = containers ? (i%2 ? .31 : length/2) : 3.4;
        const n=Math.max(1,Math.round(length/width));
        band(0,1,0,.18,edge);
        band(0,1,h-.19,h-.13,joint);
        band(0,1,h-.13,h,trim);
        for (let j=0;j<n;j++) {
            const t=j/n, end=(j+1)/n, mid=t+(containers && i%2 ? .058 : .033)/length;
            band(t,mid,.18,h-.19,containers && i%2 ? edge : joint);
            band(mid,end,.18,h-.19,col);
        }
    }
    const roof = roofMesh(ring,b.holes,b.roofProfile,triangulate);
    if (containers) {
        // Match the separate ribbed tops without extending the mapped collision
        // footprint to the slight stagger of the two boxes in the 2023 view.
        const mid = ([x,z],[u,v]) => [(x+u)/2,(z+v)/2];
        const [a,d,e,f]=ring, north=mid(a,d), south=mid(e,f);
        const faces=[],colours=[];
        for (const [end,otherEnd,c] of [[a,f,'#d3cdb8'],[d,e,'#d8d2bf']]) {
            const tint=rgb(b.sourceRoofColour || c);
            const row = (p,q,t) => [p[0]+(q[0]-p[0])*t,h,p[1]+(q[1]-p[1])*t];
            for (let j=0; j<40; j++) {
                for (const [from,to,colour] of [[0,.2,shadeRgb(tint,.7)],[.2,1,tint]]) {
                    const m=(j+from)/40, n=(j+to)/40;
                    const l=row(end,otherEnd,m), r=row(north,south,m), s=row(north,south,n), u=row(end,otherEnd,n);
                    faces.push([l,r,s],[l,s,u]);
                    colours.push(colour,colour);
                }
            }
        }
        const dx = south[0]-north[0], dz = south[1]-north[1];
        mb.box((north[0]+south[0])/2,h,(north[1]+south[1])/2,.055,.025,
            Math.hypot(dx,dz),Math.atan2(dx,dz),joint);
        return {...roof,faces,colours};
    }
    if (id==='w647567992') {
        // Small roof vent near the south end of the north structure.
        mb.box(-741.3,h,325.5,1.08,.16,1.3,0,edge);
        mb.box(-741.3,h+.16,325.5,.87,.10,1.08,0,joint);
    }
    return roof;
}
