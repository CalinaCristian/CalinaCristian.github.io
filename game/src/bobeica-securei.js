// Elevations, estimated party lines and pitches in research/bobeica-securei.md.
// These coordinates only guard against remapping. All geometry uses b.ring.
import { rgb, shadeRgb } from './geobuild.js';
import { distPointSeg } from './util.js';
import { TILE } from './world-shared.js';

export const laneHouses = {
    w245117687: { draw:row, h:4, levels:1, shape:'gabled',
        outline:[[652.84,-466.52],[671.40,-471.14],[688.37,-477.90],[691.95,-472.34],[673.92,-464.40],[654.17,-461.22]] },
    w245117736: { draw:mansard, h:13, levels:3, shape:'mansard',
        outline:[[688.37,-477.90],[699.77,-482.66],[698.31,-485.84],[700.56,-488.08],[702.55,-485.97],[705.07,-486.24],
            [707.85,-481.60],[691.95,-472.34]] },
    w245117590: { draw:securei, h:9, levels:2, shape:'gabled',
        outline:[[732.04,-548.33],[719.50,-541.75],[721.59,-532.62],[736.07,-540.41]] },
};

const lerp = (a,b,t)=>a.map((v,i)=>v+t*(b[i]-v));
const up = ([x,z],y)=>[x,y,z];
const wood = rgb('#593829'), glass = rgb('#babcb9'), iron = rgb('#433c38');
const plaster = TILE.plain + 6*16; // Rendered exterior, same finish as facade-materials.js.
const paneUV = [[.025,.06],[.225,.06],[.225,.44],[.025,.44]];

// Shared source roof envelope, with the local ridges expressed as pairs of
// corresponding stations on the front and rear. Test the exact drawn faces,
// including the breaks around the three dormers, for roof walk heights.
function roofSurface(faces) {
    return { faces, walls:[], heightAt(x,z,radius=0) {
        let near = null;
        for (const [a,b,c] of faces) {
            const det=(b[2]-c[2])*(a[0]-c[0])+(c[0]-b[0])*(a[2]-c[2]);
            const u=((b[2]-c[2])*(x-c[0])+(c[0]-b[0])*(z-c[2]))/det;
            const v=((c[2]-a[2])*(x-c[0])+(a[0]-c[0])*(z-c[2]))/det;
            if (u>=-1e-8 && v>=-1e-8 && u+v<=1+1e-8) return u*a[1]+v*b[1]+(1-u-v)*c[1];
            if (radius>0) for (const [p,q] of [[a,b],[b,c],[c,a]]) {
                const {d,t}=distPointSeg(x,z,p[0],p[2],q[0],q[2]);
                if (d<=radius) near=Math.max(near??-Infinity,p[1]+(q[1]-p[1])*t);
            }
        }
        return near;
    } };
}

export function emitLaneHouse(b,mb,detail,wall) {
    const site = laneHouses[b.sourceId], {ring,roofProfile:p}=b;
    if (!site || !b.reviewedHeight || !b.reviewedNoShopfront || b.minH || b.flags&1 || b.assembly ||
        b.passages?.length || b.passageSolids || b.holes?.length || b.overlapCut || b.sourceColour || b.sourceRoofColour ||
        b.h!==site.h || b.levels!==site.levels || p?.totalM!==b.h || p.shape!==site.shape ||
        p.raw?.['roof:shape'] || p.originalOSM?.['roof:shape'] || ring.length!==site.outline.length ||
        ring.some(([x,z],i)=>Math.hypot(x-site.outline[i][0],z-site.outline[i][1])>.08)) return null;
    const faces=[];
    const roof=(a,b,c,d)=>{ faces.push([a,b,c]); if (d) faces.push([a,c,d]); };
    site.draw(ring,wall,mb,detail,roof);
    return roofSurface(faces);
}

// Local metres from the left corner as seen from outside. Glazing is part
// of the wall batch. Thin surrounds and fittings share the district detail.
function elevation(a,b,mb,detail) {
    const L=Math.hypot(b[0]-a[0],b[1]-a[1]);
    const u=(b[0]-a[0])/L, v=(b[1]-a[1])/L, n=[-v,0,u], yaw=Math.atan2(-v,u);
    const at=(s,y,d=0)=>[a[0]+u*s-v*d,y,a[1]+v*s+u*d];
    const panel=(l,r,y,h,c,d=0,tile=plaster)=>mb.face4(at(l,y,d),at(r,y,d),at(r,h,d),at(l,h,d),c,n,tile);
    const box=(s,y,w,h,d,c,offset=0)=>detail.box(...at(s,y,offset+d/2),w,h,d,yaw,c);
    const window=(s,y,w,h,count,colour=wood,d=0)=>{
        const l=s-w/2,r=s+w/2, depth=d+.046;
        mb.face4(at(l,y,depth),at(r,y,depth),at(r,y+h,depth),at(l,y+h,depth),glass,n,TILE.glass,paneUV);
        for(let j=0;j<=count;j++) box(l+w*j/count,y,.065,h,.082,colour,d);
        box(s,y+h,w+.09,.075,.09,colour,d);
        box(s,y-.093,w+.19,.093,.16,colour,d);
    };
    const back=(height,col,levels)=>{
        const cells=Math.max(1,Math.round(L/3.65));
        mb.wall(...a,...b,0,height,n[0],n[2],col,0,cells/3,0,levels,TILE.house);
    };
    const door=(s,w,top)=>{
        const brass=rgb('#ae8a63'), trim=shadeRgb(wood,1.55);
        panel(s-w/2,s+w/2,.13,top,wood,.035,-1);
        box(s,.13,w+.22,.08,.19,rgb('#93887b'));
        for(const sign of [-1,1]) box(s+sign*w/2,.2,.09,top-.2,.105,trim);
        box(s,top-.09,w+.08,.09,.105,trim);
        box(s-w*.34,.94,.072,.22,.055,brass,.036);
        box(s-w*.34+.072,1.06,.155,.035,.055,brass,.091);
        box(s,.33,w-.24,.11,.018,trim,.036);
    };
    return {L,n,at,box,panel,window,back,door};
}

function row(r,wall,mb,detail,roof) {
    const e=3.15, rose=rgb('#c19583'), gold=rgb('#d39a44');
    const ridge=i=>up(lerp(r[i],r[5-i],.5),4);
    for(let i=0;i<2;i++) {
        const col=i ? wall : rose;
        const {L,at,n,panel,box,window,door}=elevation(r[i+1],r[i],mb,detail);
        panel(0,L,0,.51,shadeRgb(col,.68));
        panel(0,L,.51,e,col);
        box(L/2,e-.12,L,.12,.23,shadeRgb(col,.67));
        if (i) {
            // No. 3, yellow scalloped fascia and shallow porch between the windows.
            for (let j=0;j<24;j++) {
                const a=L*j/24, b=L*(j+1)/24;
                detail.face3(at(a,3.03,.115),at(b,3.03,.115),at((a+b)/2,2.76,.115),gold,n);
            }
            for(const f of [.12,.32,.69,.88]) window(L*f,.81,1.38,1.42,2,gold);
            door(L*.51,1.52,2.31);
            box(L*.51,2.31,2.67,.11,.6,gold);
            detail.face3(at(L*.51-1.36,2.42,.52),at(L*.51+1.36,2.42,.52),at(L*.51,2.82,.52),rgb('#874a34'),n);
            for(const s of [-1,1]) {
                const f=L*.51+s*1.36;
                detail.face4(at(f,2.42,.52),at(f,2.42),at(L*.51,2.82),at(L*.51,2.82,.52),wood,[0,1,0]);
            }
        } else {
            for(const f of [.16,.41,.82]) window(L*f,.91,1.65,1.32,2);
            door(L*.61,1.12,2.3);
            box(L*.61,2.3,2.14,.11,.49,shadeRgb(rose,.76));
        }
        elevation(r[5-i],r[4-i],mb,detail).back(e,col,1);
        roof(up(r[i],e),up(r[i+1],e),ridge(i+1),ridge(i));
        roof(ridge(i),ridge(i+1),up(r[4-i],e),up(r[5-i],e));
    }
    for(const [a,b,col] of [[0,5,rose],[3,2,wall]]) {
        const side=elevation(r[a],r[b],mb,detail);
        side.panel(0,side.L,0,e,col);
        mb.face3(up(r[a],e),up(r[b],e),ridge(Math.min(a,b)),col,side.n);
    }
}

function securei(r,wall,mb,detail,roof) {
    const coral=rgb('#bd674e'), steel=rgb('#51555a'), ash=rgb('#b6b0a4');
    const {L,n,at,panel,box,window,door}=elevation(r[0],r[1],mb,detail);
    const steps=[0,.43,.63,1], eaves=[8.84,8.39,7.04];
    const front=i=>lerp(r[0],r[1],steps[i]), back=i=>lerp(r[3],r[2],steps[i]);
    const ridge=(i,h)=>up(lerp(front(i),back(i),.5),h+.16);
    for(let i=0;i<3;i++) {
        const lo=L*steps[i], hi=L*steps[i+1], top=eaves[i], col=i ? wall : coral;
        panel(lo,hi,0,.56,shadeRgb(col,.7));
        panel(lo,hi,.56,top,col);
        box((lo+hi)/2,top-.12,hi-lo,.12,.115,steel);
        elevation(back(i+1),back(i),mb,detail).back(top,col,2);
        roof(up(front(i),top),up(front(i+1),top),ridge(i+1,top),ridge(i,top));
        roof(ridge(i,top),ridge(i+1,top),up(back(i+1),top),up(back(i),top));
        // Close both end gables and only the exposed height along each step.
        const j=i+1, next=eaves[j]??0;
        const side=elevation(front(j),back(j),mb,detail);
        side.panel(0,side.L,next,top,shadeRgb(col,.94));
        mb.face3(up(front(j),top),ridge(j,top),up(back(j),top),col,side.n);
    }
    const left=elevation(r[3],r[0],mb,detail);
    left.panel(0,left.L,0,eaves[0],coral);
    mb.face3(up(r[3],eaves[0]),ridge(0,eaves[0]),up(r[0],eaves[0]),coral,left.n);
    for (const y of [1.1,4.25]) window(L*.22,y,4.02,1.36,4);
    window(L*.805,1.1,3.6,1.38,3);
    window(L*.805,4.6,3.6,.84,3);
    door(L*.53,1.32,2.78);
    box(L*.53,2.78,2.04,.15,.78,steel);
    for(const [s,y] of [[.47,3.35],[.49,5.47],[.56,5.47]]) {
        box(L*s,y,.76,.54,.34,ash);
        box(L*s,y+.09,.4,.35,.036,steel,.34);
    }
    for(const f of [.14,.22,.30]) {
        const mid=at(L*f,7.62,.045);
        const point=(i,r)=>at(L*f+r*Math.cos(i*Math.PI/8),7.62+r*Math.sin(i*Math.PI/8),.045);
        for(let i=0;i<16;i++) {
            mb.face3(mid,point(i,.235),point(i+1,.235),rgb('#31383e'),n);
            detail.face4(point(i,.235),point(i,.29),point(i+1,.29),point(i+1,.235),steel,n);
        }
    }
}

function mansard(r,wall,mb,detail,roof) {
    const orange=rgb('#b56945'), slate=rgb('#465261'), light=rgb('#efe0c1');
    const {L,n,at,panel,box,window,door}=elevation(r[1],r[0],mb,detail);
    const cut=lerp(r[7],r[6],.64), e=9.45;
    // Continuous upper floor over the two recessed balconies. Leave the
    // centre window on the outer plane, as seen across Bobeică.
    panel(0,L,6.27,e,wall);
    for(const f of [.19,.51,.82]) window(L*f,7.29,2.95,1.24,3);
    const centre=L*.51;
    panel(centre-1.91,centre+1.91,0,6.27,wall);
    window(centre,4.18,2.65,1.19,3);
    door(centre,1.30,2.58);
    for(const [lo,hi] of [[0,centre-1.91],[centre+1.91,L]]) {
        const mid=(lo+hi)/2, d=-.68;
        panel(lo,hi,0,6.27,shadeRgb(wall,.72),d);
        window(mid,3.26,2.47,2.29,3,wood,d);
        if(!lo) window(mid,1.12,2.38,1.23,3,wood,d);
        else {
            panel(lo+.17,hi-.17,.16,2.64,iron,d+.05,-1);
            for(let j=1;j<6;j++) box(mid,.16+j*.41,hi-lo-.34,.033,.028,shadeRgb(iron,.52),d+.05);
        }
        box(mid,.12,hi-lo,.08,.74,rgb('#948979'),d);
        for(const u of [lo,hi]) mb.face4(at(u,0),at(u,6.27),at(u,6.27,d),at(u,0,d),wall,
            u===lo ? [n[2],0,-n[0]] : [-n[2],0,n[0]]);
        mb.face4(at(lo,6.27),at(hi,6.27),at(hi,6.27,d),at(lo,6.27,d),shadeRgb(wall,.8),[0,-1,0]);
        box(mid,2.93,hi-lo,.32,.79,orange,d);
        for(const y of [3.36,4.17]) box(mid,y,hi-lo,.052,.07,iron,.02);
        for(let j=0;j<=18;j++) {
            const s=lo+.06+(hi-lo-.12)*j/18;
            detail.face4(at(s-.016,3.25,.06),at(s+.016,3.25,.06),at(s+.016,4.2,.06),at(s-.016,4.2,.06),iron,n);
        }
    }
    box(L/2,e-.1,L,.1,.175,slate);
    // Each dormer replaces a section of the steep slope. Its cap is in
    // the roof batch, so it receives snow and walk-height queries.
    const station=(f,d,y)=>up(lerp(lerp(r[1],cut,d),lerp(r[0],r[7],d),f),y);
    const foot=f=>station(f,0,e), sill=f=>station(f,.045,10.22), brow=f=>station(f,.18,12.43);
    const peak=f=>station(f,.49,13), rear=f=>station(f,1,e);
    const cuts=[0,.13,.25,.45,.57,.76,.88,1];
    for(let i=1;i<cuts.length;i++) {
        const a=cuts[i-1], b=cuts[i];
        roof(foot(a),foot(b),sill(b),sill(a));
        if(i%2) roof(sill(a),sill(b),brow(b),brow(a));
        else {
            const cap=f=>station(f,.045,12.23);
            roof(cap(a),cap(b),brow(b),brow(a));
            mb.face3(sill(a),cap(a),brow(a),slate,[-n[2],0,n[0]]);
            mb.face3(sill(b),cap(b),brow(b),slate,[n[2],0,-n[0]]);
            const xy=([x,,z])=>[x,z];
            const pane=elevation(xy(sill(a)),xy(sill(b)),mb,detail);
            pane.panel(0,pane.L,10.22,12.23,slate,0,-1);
            pane.window(pane.L/2,10.41,pane.L-.29,1.63,2);
        }
        roof(brow(a),brow(b),peak(b),peak(a));
        roof(peak(a),peak(b),rear(b),rear(a));
    }
    elevation(r[7],cut,mb,detail).back(e,wall,3);
    const end=elevation(r[0],r[7],mb,detail);
    end.panel(0,end.L,0,e,light);
    const gable=[foot(1),sill(1),brow(1),peak(1),rear(1)];
    for(let i=1;i<4;i++) mb.face3(gable[0],gable[i],gable[i+1],light,end.n);

    // Keep the irregular mapped stair projection intact. Its outer face
    // carries the four small lights, independent of the main storeys.
    const stair=[...r.slice(1,7),cut];
    for(let i=0;i<stair.length;i++) {
        const side=elevation(stair[(i+1)%stair.length],stair[i],mb,detail);
        side.panel(0,side.L,i===stair.length-1 ? e : 0,13,orange);
        if(i===1) for(const y of [1.95,5.06,8.17,11.28]) side.window(side.L/2,y,1.31,.68,2);
    }
    roof(up(stair[0],13),up(stair[1],13),up(stair[2],13),up(stair[3],13));
    roof(up(stair[0],13),up(stair[3],13),up(stair[4],13),up(stair[5],13));
    roof(up(stair[0],13),up(stair[5],13),up(stair[6],13));
}
