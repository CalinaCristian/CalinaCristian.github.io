// 31st Avenue S. The 2023 replacement at 18117 postdates the LiDAR survey.
// Roof sections, address checks and photos in research/wall-survey-seattle-bow-lake.md.
import { rgb, shadeRgb } from './geobuild.js';
import { roofMesh } from './building-roofs.js';
import { triangulate } from './triangulate.js';
import { polysCross } from './world-shared.js';
import { pointInPolygon } from './util.js';
import { bowSideLanding, bowSouthWall, bowSpindle } from './seatac-bow-porch.js';
import { bow18109, bow18109Roof, bow18113, bow18113Side, bow18113Steps } from './seatac-bow-fronts.js';

const plans = {
    w647216805: { old:3.4, shape:'gabled', street:0, plan:[
        [-557.83,1060.80],[-560.68,1055.72],[-574.88,1063.60],[-572.11,1068.68]] },
    w647215120: { old:3, top:4.3, rise:.85, street:1, plan:[
        [-567.75,1078.98],[-557.59,1073.87],[-560.52,1068.09],[-573.24,1074.54],[-571.59,1077.65],[-569.03,1076.42]] },
    w647215676: { old:3.5, street:7, plan:[
        [-573.97,1096.97],[-570.83,1095.21],[-569.22,1098.04],[-565.16,1095.75],[-563.53,1098.64],
        [-558.44,1095.77],[-560.03,1092.95],[-557.76,1091.67],[-562.54,1083.23],[-577.10,1091.44]] },
    w647217422: { old:4, top:4.2, rise:1.15, street:1, plan:[
        [-570.99,1057.20],[-556.68,1051.09],[-561.73,1039.42],[-575.95,1045.64]] },
};

export function applyBowLake(key, rows, tags, supplement) {
    if (key !== 'seattle-seatac') return;
    for (const b of rows) {
        const id = b.sourceId, model = plans[id], p = b.roofProfile;
        if (!model || b.skip || b.flags || b.minH || b.holes.length || b.passages?.length || b.canopy ||
            b.assembly || b.style !== 'house' || b.levels !== 1 || b.heightSourceCode !== 2 ||
            p?.shape !== (model.shape || 'flat') || b.h !== model.old || p.totalM !== b.h || p.heightSource !== 'LiDAR estimate' ||
            b.ring.length !== model.plan.length ||
            b.ring.some(([x,z],i)=>Math.hypot(x-model.plan[i][0],z-model.plan[i][1]) > .05)) continue;
        if ([tags?.[id],supplement?.[id],p.raw,p.originalOSM].some(t => t &&
            ((t.building && !['yes','house'].includes(t.building)) ||
             Object.keys(t).some(k=>/^(height$|min_height$|roof:|building:(levels|min_level|part)$)/.test(k))))) continue;
        b.bowLake = b.ring;
        if (!model.rise) continue;
        const source = id === 'w647215120' ? 'street-level review estimate' : 'LiDAR estimate';
        b.h = model.top;
        b.roof = 'gabled';
        b.roofProfile = { ...p, shape:'gabled', totalM:b.h, riseM:model.rise,
            eavesM:+(b.h-model.rise).toFixed(2), shapeSource:source, heightSource:source, riseSource:source };
    }
}

// The source rings run from left to right as seen from 31st. Negative
// distances from a façade move back into the building.
const white = rgb('#deded8'), grey = rgb('#98958c'), dark = rgb('#282b2c'), wood = rgb('#8f5944');
const glass = rgb('#384550'), reflection = rgb('#4b5b65');
function edge(solid, detail, [ax,az], [bx,bz]) {
    const length = Math.hypot(bx-ax,bz-az);
    const dx=(bx-ax)/length, dz=(bz-az)/length, yaw=Math.atan2(dx,dz);
    const pt = (u,d=0) => [ax+dx*u-dz*d,az+dz*u+dx*d];
    const panel = (a,b,y,top,col,d=0) => solid.wall(...pt(a,d),...pt(b,d),y,top,-dz,dx,col);
    function box(u,y,w,h,d,col,offset=0,mesh=detail) {
        const [x,z]=pt(u,offset);
        mesh.box(x,y,z,d,h,w,yaw,col);
    }
    function window(u,w,y,h,d=0) {
        panel(u-w/2,u,y,y+h,glass,d+.031);
        panel(u,u+w/2,y,y+h,reflection,d+.031);
        for (const x of [u-w/2,u,u+w/2]) box(x,y,.052,h,.105,white,d+.05);
        for (const sill of [y,y+h]) box(u,sill-.033,w+.09,.066,.119,white,d+.055);
    }
    return { length,pt,panel,box,window };
}

function entry(front, col, solid, detail, top) {
    const {panel,box,pt,window}=front, w=3.31, depth=1.87, deck=.84;
    // Open return, inset door, porch window and a real underside under the gable.
    panel(0,w,deck,top,shadeRgb(col,.67),-depth);
    edge(solid,detail,pt(w,-depth),pt(w)).panel(0,depth,deck,top,col);
    box(w/2,top-.06,w,.06,depth,shadeRgb(col,.56),-depth/2,solid);
    const run = 1.14;
    for (const [left,right,from] of [[0,1.92,0],[1.92,3.13,run],[3.13,w,0]]) {
        box((left+right)/2,.06,right-left,deck-.06,depth-from,grey,-(depth+from)/2,solid);
        box((left+right)/2,deck,right-left,.05,depth-from,wood,-(depth+from)/2,solid);
    }
    for (let i=0;i<6;i++) {
        const y=.06+(i+1)*.134, offset=-(i+.5)*run/6;
        box(2.525,.05,1.21,y-.05,run/6,white,offset,solid);
        box(2.525,y,1.21,.025,run/6+.01,wood,offset,solid);
    }
    window(.98,1.32,1.46,1.37,-depth);
    box(2.52,deck+.05,.9,2.04,.07,white,-depth+.04,solid);
    box(2.83,1.81,.08,.11,.09,dark,-depth+.11);
    box(1.87,2.54,.14,.28,.16,dark,-depth+.12);
    box(1.87,2.58,.12,.17,.06,white,-depth+.21);
    box(.1,deck,.15,top-deck,.16,white,-.08,solid);
    for (const u of [1.88,3.17]) {
        box(u,.06,.1,u===1.88 ? 1.67 : .89,.1,white,-.07);
        box(u,deck,.1,.91,.1,white,-run);
        for(let i=0;i<6;i++){
            const offset=(i+.5)*run/6;
            bowSpindle(detail,pt,u,-offset,.06+.134*(i+1),.85+.81*(offset-.07)/(run-.07),true);
        }
        for (const side of [-.05,.05]) {
            const [x,z]=pt(u+side,-.07), [a,b]=pt(u+side,-run), [ox,oz]=pt(u,-.07);
            detail.face4([x,.84,z],[a,1.65,b],[a,1.73,b],[x,.92,z],white,[x-ox,0,z-oz]);
        }
        const v=(t,d,y)=>{const [x,z]=pt(u+t,d);return [x,y,z];};
        detail.face4(v(-.05,-.07,.92),v(.05,-.07,.92),v(.05,-run,1.73),v(-.05,-run,1.73),white,[0,1,0]);
    }
    for (let j=1;j<12;j++) bowSpindle(detail,pt,.12+j*.147,-.06,deck+.13,deck+.83);
    for (const y of [deck+.075,deck+.82]) box(1,y,1.84,.067,.1,white,-.065);
    const mid=front.length/2;
    const vertex=(u,y)=>{ const [x,z]=pt(u,.07);return [x,y,z]; };
    const [x,z]=pt(0,1), [ax,az]=pt(0);
    for (const u of [-.12,front.length+.12])
        detail.face4(vertex(u,top-.12),vertex(mid,top+.73),vertex(mid,top+.86),vertex(u,top+.01),white,[x-ax,0,z-az]);
}

function siding(solid,detail,ring,h,col,id) {
    const post = id === 'w647215120', yellow = id === 'w647215676';
    const double = id === 'w647217422', narrow = id === 'w647216805';
    for (const [k,a] of ring.entries()) {
        const f=edge(solid,detail,a,ring[(k+1)%ring.length]);
        const {length:L,box,panel,window}=f, street=k===plans[id].street;
        if (street && (double || narrow)) {
            const next = edge(solid,detail,ring[k+1],ring[k+2]);
            (double ? bow18109 : bow18113)(f,next,edge,solid,col,h);
            continue;
        }
        const end = post && k===0 ? L-1.87 : L;
        const start = post && street ? 3.31 : double && k===2 ? 1.53 : narrow && k===1 ? 1.2 : 0;
        const plinth = post ? .84 : .57;
        panel(start,end,.06,plinth,narrow ? white : grey);
        panel(start,end,plinth,h,col);
        if (post && street) entry(f,col,solid,detail,h);
        if (!post || !street) box((start+end)/2,h-.11,end-start,.11,.11,white);
        box(start+.04,plinth,.073,h-plinth,.08,white);
        if (post && street) {
            window(4.93,1.41,1.47,1.4);
            box(4.89,1.32,3.14,.054,.084,shadeRgb(col,.83));
        } else if (post && k===0) {
            bowSouthWall(f,col,end,detail);
        } else if (yellow && street) {
            // Broad sliding panes on the near end. The southern end is obscured.
            for (const u of [2,5,7.93]) window(u,2.36,1.22,1.42);
        } else if (narrow && k===3) {
            bow18113Side(f,h,col);
        } else if (L>4) {
            const count=Math.max(1,Math.floor((end-start)/4.3));
            for (let i=0;i<count;i++) window(start+(i+.5)*(end-start)/count,1.56,1.32,1.26);
        }
        if ((street || (yellow && k===8)) && (post || yellow)) {
            const seam=shadeRgb(col,.71);
            for (let u=start+.24;u<end-.1;u+=.24) box(u,plinth,.018,h-plinth-.12,.018,seam,.008);
        }
    }
}

// Divide the quadrilateral at the measured break in slope. Preserve its
// corners and both complete ends. The support positions are approximate.
function coveredParking(b,solid,detail,col) {
    const [a,d,e,f]=b.ring;
    const split=([x,z],[u,v])=>[x+(u-x)*.29,z+(v-z)*.29];
    const rear=split(a,f), front=split(d,e);
    const house=[rear,front,e,f], bay=[a,d,front,rear];
    const axis=b.roofProfile.axis;
    function section(ring,shape,eavesM,riseM) {
        const q=ring.map(([x,z])=>x*axis[0]+z*axis[1]);
        return roofMesh(ring,[],{shape,eavesM,riseM,totalM:eavesM+riseM,axis,
            low:Math.min(...q), high:Math.max(...q)},triangulate);
    }
    const roof=bow18109Roof(house,section,edge(solid,detail,front,e),solid);
    const cover=section(bay,'skillion',2.66,.39);
    siding(solid,detail,house,3.05,col,b.sourceId);
    // The adjacent wall closes the high edge. Omit its coincident cap.
    for (let k=0;k<4;k++) {
        if (k===2) continue;
        const first=bay[k],last=bay[(k+1)%4];
        const high=p=>[p[0],cover.heightAt(...p),p[1]];
        const low=p=>[p[0],2.47,p[1]];
        solid.face4(low(first),low(last),high(last),high(first),white,[first[1]-last[1],0,last[0]-first[0]]);
    }
    solid.face4(...bay.map(([x,z])=>[x,2.47,z]),shadeRgb(white,.65),[0,-1,0]);
    solid.face4(...bay.map(([x,z])=>[x,.105,z]),grey,[0,1,0]);
    const posts=[], side=edge(solid,detail,a,d);
    for (const u of [.3,side.length*.35,side.length*.67,side.length-.3]) {
        side.box(u,.04,.12,2.43,.12,white,-.15,solid);
        posts.push([side.pt(u-.06,-.09),side.pt(u+.06,-.09),side.pt(u+.06,-.21),side.pt(u-.06,-.21)]);
    }
    return { ...roof,faces:[...roof.faces,...cover.faces],
        bands:[{y0:0,y1:2.47,polys:[house,...posts]},{y0:2.47,y1:b.h,polys:[b.ring]}],
        heightAt(x,z,r=0) {
            const y=Math.max(roof.heightAt(x,z,r)??-Infinity,cover.heightAt(x,z,r)??-Infinity);
            return Number.isFinite(y) ? y : null;
        } };
}

// 18113 and 18117 have separate covers along their south sides. Both
// sit outside the packed footprint. See seatac-service-buildings.md.
function sideCover(b,solid,detail,{bGrid,polyOnRibbon,collision,propColl}) {
    const older = b.sourceId==='w647216805';
    const wall=edge(solid,detail,...(older ? [b.ring[3],b.ring[0]] : [b.ring[0],b.ring[1]]));
    const {pt,box,length:span}=wall;
    const width=older?3.4:3.62, length=older?8.4:7.3;
    const start=older?span-9.45:2.18, end=start+length, mid=start+length/2;
    const top=older?2.55:2.75, clearance=+(top-.16).toFixed(2);
    const poly=[pt(start),pt(end),pt(end,width),pt(start,width)];
    if (polyOnRibbon(poly)) return;
    const [x,z]=pt(mid,width/2),r=Math.hypot(length,width)/2;
    let blocked=false;
    bGrid.each(x-r,z-r,x+r,z+r,o=>{
        if (o!==b && !o.skip && (polysCross(poly,o.ring) ||
            o.ring.some(p=>pointInPolygon(...p,poly)) || poly.some(p=>pointInPolygon(...p,o.ring)))) blocked=true;
    });
    if (blocked) return;
    const angle=Math.atan2(poly[1][0]-poly[0][0],poly[1][1]-poly[0][1]);
    box(mid,clearance,length,.16,width,white,width/2,solid);
    box(mid,.03,length,.075,width,grey,width/2,solid);
    if (older) bow18113Steps(wall,solid,end,propColl,b.sourceId);
    else bowSideLanding(wall,solid,detail,propColl,b.sourceId,start,end,clearance,width);
    for (const u of [start+.16,mid,end-.16]) {
        const d=width-.1,[cx,cz]=pt(u,d);
        box(u,clearance-.07,.115,.07,width-.1,white,width/2);
        box(u,.105,.1,clearance-.175,.1,white,d,solid);
        const foot=[pt(u-.05,d-.05),pt(u+.05,d-.05),pt(u+.05,d+.05),pt(u-.05,d+.05)];
        propColl.push({x:cx,z:cz,r:.071,hw:.05,hd:.05,angle,poly:foot,h:clearance,prop:true,
            kind:'canopy-support',sourceId:b.sourceId,estimated:true});
    }
    const roof=roofMesh(poly,[],{shape:'flat',totalM:top,eavesM:top,riseM:0,
        axis:[1,0],low:x-r,high:x+r},triangulate);
    collision.push({x,z,r,hw:width/2,hd:length/2,angle,poly,holes:[],minH:clearance,h:top,
        y0:clearance,y1:top,roofHeightAt:roof.heightAt,canopy:true,estimated:true});
}

export function emitBowLake(b,solid,detail,col,ctx) {
    if (b.sourceId==='w647217422') return coveredParking(b,solid,detail,col);
    if (b.sourceId==='w647215120' || b.sourceId==='w647216805') sideCover(b,solid,detail,ctx);
    siding(solid,detail,b.ring,b.roofProfile.eavesM,col,b.sourceId);
    return roofMesh(b.ring,[],b.roofProfile,triangulate);
}
