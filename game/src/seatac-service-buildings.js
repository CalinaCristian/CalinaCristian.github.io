// King County photos and transverse LiDAR sections in research/seatac-service-buildings.md.
import { rgb, shadeRgb } from './geobuild.js';
import { ringArea } from './building-parts.js';
import { roofMesh } from './building-roofs.js';
import { triangulate } from './triangulate.js';
import { emitB11 } from './seatac-b11.js';
import { cascadeLink, windsorGable } from './seatac-cascade.js';

const link = 'w1340862557';
const cascade = 'w1035290129';
const windsor = 'w647568722';
const stacked = 'w647566885', yard = 'w1299559359';
const plans = {
    [windsor]:[[-574.3734,389.1843],[-580.9979,389.1843],[-580.9979,398.186],[-574.3734,398.186]],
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
                p.eavesM!==5.2 || p.totalM!==5.5 || b.h!==5.5 || b.overlapCut || b.shop) continue;
        } else if (id===windsor) {
            if (p.shape!=='gabled' || p.heightSource!=='LiDAR estimate' || !b.reviewedHeight ||
                p.eavesM!==2.6 || p.totalM!==3.2 || p.riseM!==.6 || b.h!==3.2 || b.levels!==1 ||
                b.style!=='plain' || b.overlapCut || b.shop || Math.abs(p.axis[0])<.999) continue;
            b.reviewedNoShopfront=true;
        } else if (p.shape!=='flat' || p.heightSource!=='LiDAR estimate' || !b.reviewedNoShopfront) continue;
        b.seatacService = b.ring;
    }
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
    if (b.sourceId===cascade) return cascadeLink(b,mb);
    if (b.sourceId===windsor) return windsorGable(b,mb);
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
