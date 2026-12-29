import { rgb } from './geobuild.js';

// Voința / Năstase & Marica. Coordinates here are guards against a changed
// source plan. Always draw from the active district rings (pipera-sports.md).
const reviewed = {
    w1284446101: [3.8, [[-1141.006,206.072],[-1124.382,208.406],[-1129.728,246.546],[-1146.606,244.224]]],
    w1284446104: [4.6, [[-1000.803,290.355],[-989.532,291.988],[-997.491,346.721],[-1008.753,345.098]]],
    w1284446110: [.16, [[-985.442,196.737],[-971.725,198.815],[-975.331,222.509],[-989.048,220.430]]],
    w885503364: [10.8, [[-1116.122,259.038],[-1096.686,261.783],[-1101.793,297.778],[-1121.364,295.011]]],
    w885503358: [7.1, [[-1069.308,258.893],[-1065.940,235.800],[-1023.551,241.979],[-1026.926,265.061]]],
    w885503359: [7.1, [[-1083.907,382.805],[-1080.753,361.001],[-1037.808,367.180],[-1040.961,388.995]]],
};
const matches = (ring, expected) => ring?.length === expected.length && ring.every(([x,z],i) =>
    Math.hypot(x-expected[i][0], z-expected[i][1]) < .04);
function samePlan(b, shape) {
    const spec = reviewed[b.sourceId], p = b.roofProfile;
    return spec && b.h === spec[0] && b.reviewedHeight && b.heightSourceCode === 2 &&
        !b.levels && !(b.flags & 3) && !b.cv && !b.assembly && !b.sourceSurface &&
        !b.sourceColour && !b.sourceRoofColour && !b.overlapCut && !b.passages?.length &&
        !b.passageSolids && !b.holes?.length && p?.shape === shape && p.totalM === b.h &&
        !p.raw?.['roof:shape'] && !p.originalOSM?.['roof:shape'] && matches(b.ring, spec[1]);
}

const stone = rgb('#b9b4a9'), chalk = rgb('#e6e4da'), blue = rgb('#254f96');
const metal = rgb('#6b7778'), navy = rgb('#253e6a');
const span = ([x,z],[u,v]) => Math.hypot(x-u,z-v);
function frame(ring) {
    const [a,b,c,d] = ring;
    const angle = Math.atan2(a[1]-b[1],b[0]-a[0]), co = Math.cos(angle), si = Math.sin(angle);
    const width = span(a,b), length = span(a,d);
    // Interpolate both sides. Some of these quads taper by 20 cm.
    function at(u,v,y) {
        const i = u/width, j = v/length;
        const axis = k => (a[k]*(1-i)+b[k]*i)*(1-j) + (d[k]*(1-i)+c[k]*i)*j;
        return [axis(0),y,axis(1)];
    }
    const normal = (u,v) => [u*co+v*si,0,v*co-u*si];
    return {width,length,angle,at,normal};
}

function roofCollider(ring,sourceId,h,roofHeightAt) {
    const [x,z] = [0,1].map(i => ring.reduce((s,p)=>s+p[i],0)/4);
    return {x,z,r:Math.max(...ring.map(p=>span(p,[x,z]))),poly:ring,holes:[],h,
        y0:0,y1:h,minH:0,estimated:true,sourceId,roofHeightAt};
}

// Closed membrane halls. The two seasonal covers sit directly on mapped
// court groups. Keep their tennis surfaces and nets beneath the skin.
function airHall(cell,ring,h,sourceId,colliders) {
    const {width:w,length:l,at,normal} = frame(ring);
    const skirt = 3.1, white = rgb('#f3f3ef'), seam = rgb('#d4d9de');
    const {solid,detail} = cell;
    const end = (v,x1,x2,y1,y2,col,mesh=solid) =>
        mesh.face4(at(x1,v,y1),at(x2,v,y1),at(x2,v,y2),at(x1,v,y2),col,normal(0,v<l/2?-1:1));
    for (const u of [0,w]) {
        solid.face4(at(u,0,0),at(u,l,0),at(u,l,skirt),at(u,0,skirt),navy,normal(u?1:-1,0));
    }
    for (const v of [0,l]) {
        end(v,0,w,0,skirt,navy);
        const f = v===0?-.035:l+.035;
        end(f,w*.5-.96,w*.5+.96,0,2.28,chalk,detail);
        for (const u of [w*.5-.85,w*.5+.04])
            end(v===0?-.055:l+.055,u,u+.81,.04,2.15,metal,detail);
    }
    const curve = t => [w/2*(1-Math.cos(t)),skirt+(h-skirt)*Math.sin(t)];
    const points = Array.from({length:25},(_,i)=>curve(Math.PI*i/24));
    function archSegment(u,y,U,Y,v,V,offset,col,mesh) {
        mesh.face4(at(u,v,y+offset),at(U,v,Y+offset),at(U,V,Y+offset),at(u,V,y+offset),col,[0,1,0]);
    }
    for (let i=1;i<points.length;i++) {
        const [u,y] = points[i-1], [U,Y] = points[i];
        archSegment(u,y,U,Y,0,l,0,white,solid);
        for (let j=1,n=Math.round(l/5.5);j<n;j++)
            archSegment(u,y,U,Y,l*j/n-.045,l*j/n+.045,.025,seam,detail);
        for (const v of [0,l])
            solid.face3(at(u,v,y),at(U,v,Y),at(w*.5,v,skirt),white,normal(0,v?1:-1));
    }
    // A homography isn't needed for the almost parallel walls. Intersect a
    // cross section with both long sides at the queried distance down the hall.
    const [a,b,c,d] = ring, [nx,,nz] = normal(1,0);
    const along = (x,z) => -(x-a[0])*nz+(z-a[1])*nx;
    const uAt = ([x,z]) => (x-a[0])*nx+(z-a[1])*nz;
    const clamp = v => Math.max(0,Math.min(1,v));
    colliders.push(roofCollider(ring,sourceId,h,(x,z,r=0)=>{
        const f=clamp(along(x,z)/along(...d));
        const left=uAt(d)*f, right=uAt(b)*(1-f)+uAt(c)*f;
        const pos=uAt([x,z])-(left+right)/2;
        const u=w/2+Math.sign(pos)*Math.max(0,Math.abs(pos)-r)*w/(right-left);
        for (let j=1;j<points.length;j++) if (u<=points[j][0]) {
            const [x0,y0]=points[j-1], [x1,y1]=points[j];
            return y0+clamp((u-x0)/(x1-x0))*(y1-y0);
        }
        return skirt;
    }));
}

export function emitPiperaClub(b,cell,collision,obbPoly) {
    if (!samePlan(b,'flat') || b.minH || b.canopy) return false;
    if (b.sourceId === 'w885503364' && !b.type) {
        airHall(cell,b.ring,b.h,b.sourceId,collision);
        return true;
    }
    if (b.type !== 'grandstand') return false;
    const {solid,detail} = cell;
    if (b.sourceId === 'w1284446110') {
        // Level forecourt. Leave the side next to the parking aisle traversable.
        solid.flatFan(b.ring,b.h,stone);
        return true;
    }
    const {at,angle,length:l,width:w} = frame(b.ring);
    function box(u,v,y,width,depth,height,col,mesh=solid) {
        const [x,,z] = at(u,v,y);
        mesh.box(x,y,z,width,height,depth,angle,col);
    }
    function block(u,v,width,depth,h,minH=0) {
        const [x,,z] = at(u,v,0);
        const o = {x,z,hw:width/2,hd:depth/2,r:Math.hypot(width,depth)/2,angle,
            h,minH,y0:minH,y1:h,sourceId:b.sourceId,estimated:true,holes:[]};
        o.poly = obbPoly(o);
        collision.push(o);
    }
    const base = .155;
    if (b.sourceId === 'w1284446101') {
        solid.flatFan(b.ring,base,stone);
        const roof = rgb('#70635b'), green = rgb('#465740');
        // Low sheltered west return. Keep the apron clear next to the court.
        box(5.65,l/2,base,10.45,l-.7,3.35,green);
        box(5.65,l/2,3.505,10.94,l-.45,b.h-3.505,roof);
        block(5.65,l/2,10.94,l-.45,b.h);
        for (let j=0;j<8;j++) {
            box(10.94,(j+.5)*l/8,1.56,.08,4.35,1.46,chalk);
            box(10.99,(j+.5)*l/8,1.54,.1,.065,1.52,green,detail);
        }
        for (let row=0;row<3;row++) {
            const height = .78-.26*row;
            box(11.49+row*.86,l/2,base,.85,l-1,height,stone);
            box(11.49+row*.86,l/2,base+height,.85,l-1,.05,chalk);
            block(11.49+row*.86,l/2,.85,l-1,base+height+.05);
        }
        return true;
    }
    if (b.sourceId !== 'w1284446104') return false;
    solid.flatFan(b.ring,base,stone);
    const half = l/2, pan = rgb('#496eac');
    // Eight raked banks and two pitch-side dugouts. Split the steps at
    // midfield. The access tunnel remains clear from front to back.
    for (const side of [-1,1]) {
        for (let row=0;row<9;row++) {
            const u = 2.47+row*.96, y = base+.37*(row+1);
            const depth = half-1.93, v = half+side*(depth/2+1.63);
            box(u,v,base,.96,depth,y-base,chalk);
            block(u,v,.96,depth,y+.43);
            for (let bay=0;bay<4;bay++) {
                const mid = half+side*(4.85+bay*6.4);
                box(u,mid,y,.47,5.24,.14,pan);
                // Thin seat backs share one near-detail mesh with the stair treads.
                for (let k=0;k<10;k++) {
                    const z=mid+(k-4.5)*.525;
                    box(u+.18,z,y+.14,.095,.47,.29,blue,detail);
                }
                box(u-.24,mid+side*2.88,y,.46,.48,.17,stone,detail);
            }
        }
        for (const dv of [2,8,14,20,26.6])
            box(w-.49,half+side*dv,3.48,.065,.065,1.12,metal,detail);
        for (const y of [3.92,4.53])
            box(w-.49,half+side*14,y,.08,25.6,.07,metal);
        const v = half+side*8.2;
        box(1.55,v,base,.12,6.8,1.81,navy);
        box(.91,v,1.96,1.43,6.8,.12,blue);
        box(1.13,v,.55,.66,6.7,.23,pan);
        for (const e of [-1,1]) box(.91,v+3.36*e,base,1.43,.08,1.81,navy);
        block(.91,v,1.43,6.8,2.08);
    }
    box(9.3,half,2.56,2.66,3.26,.93,stone);
    block(9.3,half,2.66,3.26,3.49,2.56);
    return true;
}

// Keep the native triangulated gable, underside, collision and vetted
// support plan. The arrays face south on both roofs in release 56102.
export function dressPitchRoof(b,cell,heightAt) {
    if (!['w885503358','w885503359'].includes(b.sourceId) ||
        !samePlan(b,'gabled') || b.type !== 'roof' || b.minH !== 4.15) return;
    const {width:w,length:l,at} = frame(b.ring);
    const panel = rgb('#344854'), glass = rgb('#394f60');
    const point = (u,v) => {
        const [x,,z]=at(u,v,0);
        return [x,heightAt(x,z)+.045,z];
    };
    for (let row=0;row<6;row++) for (let col=0;col<23;col++) {
        if ((col===1 || col===21) && row===3) continue;
        const du = w*.444/6, dv=(l-1.4)/23, u=.45+row*du, v=.7+col*dv;
        const U=u+du-.075, V=v+dv-.075;
        cell.roof.face4(point(u,v),point(U,v),point(U,V),point(u,V),
            (row+col)%3?panel:glass,[0,1,0]);
    }
}

const courts = [
    [['w885503366','w885503367'], [[-1139.6,303.9],[-1103.9,309.3],[-1109.4,345.8],[-1145.1,340.4]]],
    [['w885503368','w885503369','w885503370'], [[-1164.4,349.1],[-1111.8,357.1],[-1117.1,392.3],[-1169.8,384.2]]],
];
export function coverPiperaCourts({areas,cellOf,sportsColl,buildingAt,lmGrounds,onRibbon}) {
    for (const [ids,expected] of courts) {
        const group = ids.map(id=>areas.find(a=>a.sourceId===id));
        if (group.some(a=>a?.kind!=='clay' || a.outer.length!==4 || a.holes?.length)) continue;
        const [a,b,c] = group.map(g=>g.outer);
        const ring = c ? [a[0],c[1],c[2],a[3]] : [a[1],a[2],b[3],b[0]];
        const joined = c ? [[a[1],b[0]],[a[2],b[3]],[b[1],c[0]],[b[2],c[3]]] :
            [[a[0],b[1]],[a[3],b[2]]];
        if (!matches(ring,expected) || joined.some(([p,q])=>span(p,q)>.04)) continue;
        const {at,width:w,length:l} = frame(ring);
        let clear = true;
        for (let i=0;i<=10 && clear;i++) for(let j=0;j<=8;j++) {
            const [x,,z] = at(w*i/10,l*j/8,0);
            if (buildingAt(x,z) || onRibbon(x,z,.1)) { clear=false; break; }
        }
        if (!clear) continue;
        const [x,,z]=at(w/2,l/2,0);
        // The ridge runs across the courts. Start the arch at the NE corner.
        airHall(cellOf(x,z),[ring[1],ring[2],ring[3],ring[0]],13.5,ids[0],sportsColl);
        lmGrounds.push({p:ring,x0:Math.min(...ring.map(p=>p[0])),x1:Math.max(...ring.map(p=>p[0])),
            z0:Math.min(...ring.map(p=>p[1])),z1:Math.max(...ring.map(p=>p[1]))});
    }
}

export function tennisNet(mesh,x,z,X,Z,base,net,tape) {
    const point = t => [x+(X-x)*t,z+(Z-z)*t];
    const top = t => base+.914+.156*(2*t-1)**2;
    const strip = (start,stop,lo,hi,col) => {
        const [a,b]=point(start), [c,d]=point(stop);
        const q=[[a,lo,b],[c,lo,d],[c,hi,d],[a,hi,b]];
        mesh.face4(...q,col);
        mesh.face4(...q.reverse(),col);
    };
    // A light binding and widely spaced dark cords let the clay show through.
    for (let k=0;k<8;k++) {
        const [a,b]=point(k/8),[c,d]=point((k+1)/8);
        const y=top(k/8),Y=top((k+1)/8);
        const q = [[a,y,b],[c,Y,d],[c,Y-.05,d],[a,y-.05,b]];
        mesh.face4(...q,tape);
        mesh.face4(...q.reverse(),tape);
    }
    for (let j=1;j<7;j++) strip(0,1,base+j*.14,base+j*.14+.014,net);
    for (let j=1;j<48;j++) {
        const t=j/48, d=j===24?.002:.0006;
        strip(t-d,t+d,base+.05,top(t)-.05,j===24?tape:net);
    }
}

// These four tiny aerial detections are on the bare track in both the
// touchline photograph and the overhead view. A real tree node wins.
export function pitchCrown(x,z,leaf) {
    return !!(leaf & 32) && ((x===-1009.3 && z===334.4) || (x===-1007.7 && z===323.3) ||
        (x===-1008.6 && z===316.5) || (x===-1005.9 && z===305.4));
}

export function pitchPosts(b) {
    if (!b.canopy?.estimateSupports || !samePlan(b,'gabled') || b.type!=='roof' || b.minH!==4.15) return;
    const {width:w,length:l,at} = frame(b.ring);
    const posts = [];
    for (const u of [.47,w-.47]) for (let j=0;j<=8;j++) {
        const [x,,z] = at(u,.52+j*(l-1.04)/8,0);
        posts.push([x,z]);
    }
    return posts;
}
