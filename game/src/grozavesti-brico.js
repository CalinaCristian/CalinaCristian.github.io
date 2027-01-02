// Two elevations visible in the operator's drone gallery. See grozavesti-brico.md.
import { rgb, shadeRgb } from './geobuild.js';
import { wallTools } from './grozavesti-entrances.js';
import { clipPassageWall } from './building-passages.js';
import { TILE } from './world-shared.js';

const link = [[150.7956,-760.0651],[152.0673,-760.5207],[162.0658,-764.1547],[169.6481,-766.8997],
    [174.1386,-753.5305],[170.1726,-751.7746],[155.7313,-746.5292]];
const ghercu = [[-106.0728,-458.375],[-102.9572,-439.616],[-91.6871,-441.483],[-94.7947,-460.2421]];
const steel=rgb('#535156'), cream=rgb('#e7dbcd'), shade=rgb('#28232a'), grey=rgb('#a4a2a0');

function local({ax,az,bx,bz,nx,nz,L}) {
    return (s,y,d=0)=>[ax+(bx-ax)*s/L+nx*d,y,az+(bz-az)*s/L+nz*d];
}

// Each side's normal differs slightly at the OSM node. Mitre the arch
// and the face of the board to the same line to avoid a daylight seam.
function mitredPoint(k,e) {
    const at=local(e), [x,z]=link[5], joint=k===4?e.L:0;
    const unit=([a,b],[c,d])=>{
        const w=Math.hypot(a-c,b-d);
        return [(d-b)/w,(a-c)/w];
    };
    const [u,v]=unit(link[4],link[5]),[a,b]=unit(link[5],link[6]);
    const f=1+u*a+v*b;
    return (s,y,d)=>Math.abs(s-joint)<1e-5?[x+(u+a)*d/f,y,z+(v+b)*d/f]:at(s,y,d);
}

// The OSM road ends on the kink joining sides 4 and 5. Keep the existing
// horizontal soffit. Each half of the shallow arched surround runs from
// the exact clipped jamb to that node, wholly above the clearance plane.
function rose(t,k,e,col,faces) {
    const {panel,box,mb,detail}=t, {L,y0,h,nx,nz}=e;
    const opening=faces[k===4?1:0], left=opening.t0*L, right=opening.t1*L;
    const pt=mitredPoint(k,e), out=[nx,0,nz], bed=shadeRgb(col,.71);
    for (const f of faces) {
        panel(f.t0*L,f.t1*L,f.y0,h,col,0,TILE.plain);
        if (f===opening) continue;
        const w=(f.t1-f.t0)*L;
        box(f.t0*L+w/2,y0,w,.44,.11,bed);
        box(k===4?left-.106:right+.106,y0,.21,opening.y0+.25-y0,.135,cream);
    }
    const arch=i=>{
        const a=Math.PI*i/16;
        const x=left+(right-left)*(k===4?1-Math.cos(a):Math.cos(a));
        return [x,opening.y0+.07+.86*Math.sin(a)];
    };
    for (let i=0;i<8;i++) {
        const [x,y]=arch(i),[u,v]=arch(i+1);
        mb.face4(pt(x,opening.y0,.031),pt(u,opening.y0,.031),pt(u,v,.031),pt(x,y,.031),shade,out);
        mb.face4(pt(x,y,.135),pt(u,v,.135),pt(u,v+.205,.135),pt(x,y+.205,.135),cream,out);
        mb.face4(pt(x,y,.025),pt(u,v,.025),pt(u,v,.135),pt(x,y,.135),steel,[0,-1,0]);
        mb.face4(pt(x,y+.205,.025),pt(u,v+.205,.025),pt(u,v+.205,.135),pt(x,y+.205,.135),grey,[0,1,0]);
    }
    box(L/2,h-.18,L,.178,.19,steel);
    // Signboard spans the slight change in direction. No reliable lettering.
    const a=k===4 ? .47 : 0, b=k===4 ? L : 4.76;
    box((a+b)/2,6.65,b-a,4.02,.16,steel);
    const u=k===4?a+.09:a, v=k===4?b:b-.09;
    mb.face4(pt(u,6.76,.19),pt(v,6.76,.19),pt(v,10.56,.19),pt(u,10.56,.19),rgb('#ddd9d6'),out);
    if (k===4) return;
    for (const x of [5.48,7.26,9.04,10.82]) {
        panel(x-.43,x+.43,9.91,10.73,shade,.036);
        box(x,9.832,.983,.08,.156,bed);
        for(let i=0;i<4;i++) box(x,10.02+i*.169,.86,.05,.072,steel,.073,detail);
    }
    for (const y of [1.36,6.44]) {
        panel(6.51,8.01,y,y+1.85,steel,.046);
        panel(6.62,7.9,y+.106,y+1.74,grey,.072,TILE.glass);
        box(7.26,y+.763,1.48,.095,.12,steel);
        box(7.26,y-.112,1.7,.124,.213,bed);
    }
}

// Project the two pairs of pale roof lights onto the original gable planes.
function roofLights(mb,b) {
    const {eavesM,axis:[u,v],riseM,low,high}=b.roofProfile;
    const [x,z]=b.ring[0];
    const point=(s,d,lift)=>{
        const a=x+s*v-u*d,c=z-s*u-v*d,q=a*u+c*v;
        return [a,eavesM+lift+2*riseM*Math.min(q-low,high-q)/(high-low),c];
    };
    for (const s of [8.39,10.64]) for (const d of [3.55,7.95]) {
        const patch=(r,y,col)=>mb.face4(point(s-r,d-r,y),point(s+r,d-r,y),
            point(s+r,d+r,y),point(s-r,d+r,y),col,[0,1,0]);
        patch(.445,.041,steel);
        patch(.354,.084,rgb('#ddd6c6'));
    }
}

// A pair of bowed parapets, with the broad one to the east. Close the
// horizontal surfaces as well as the curved face so the underside reads.
function gallery(t,e,x,w,y,depth) {
    const {mb}=t,pt=local(e),out=[e.nx,0,e.nz];
    const d=i=>.094+depth*Math.sin(i*Math.PI/10);
    for(let i=0;i<10;i++) {
        const a=x+i*w/10, b=a+w/10;
        const face=(u,v,c)=>mb.face4(pt(a,u,d(i)),pt(b,u,d(i+1)),pt(b,v,d(i+1)),pt(a,v,d(i)),c,out);
        face(y,y+.73,cream);
        face(y+.73,y+.795,grey);
        const ia=d(i)-.092, ib=d(i+1)-.092;
        mb.face4(pt(a,y+.17,ia),pt(b,y+.17,ib),pt(b,y+.795,ib),pt(a,y+.795,ia),grey,[-e.nx,0,-e.nz]);
        mb.face4(pt(a,y+.795,ia),pt(b,y+.795,ib),pt(b,y+.795,d(i+1)),pt(a,y+.795,d(i)),cream,[0,1,0]);
        for(const h of [y,y+.17]) mb.face4(pt(a,h),pt(b,h),pt(b,h,d(i+1)),pt(a,h,d(i)),
            h===y?grey:steel,[0,h===y?-1:1,0]);
    }
}

function ghercuWall(t,k,e,col) {
    const {panel,box,detail,panes}=t,{L,h,y0}=e;
    const trim=shadeRgb(col,.68);
    panel(0,L,y0,h,col,0,TILE.plain);
    box(L/2,y0,L,.39,.068,trim);
    if (k===0) {
        // Four small openings nearly aligned in the oblique's displacement
        // direction. These lie one above another on the west flank.
        for (let i=0;i<4;i++) {
            const y=5.07+i*3.05, s=L*.526;
            panel(s-.438,s+.438,y,y+1.21,shade,.045);
            box(s,y-.094,1.035,.1,.18,trim,.091,detail);
        }
    } else if (k===1) {
        // The street image shows a screened lower opening under a light beam.
        panel(.76,L-.76,.68,3.92,shade,.053);
        box(L/2,3.82,L-.86,.41,.46,cream);
        for (const x of [.76,L-.76]) box(x,y0,.39,3.83-y0,.39,trim);
        for(let i=0;i<30;i++) box(1.11+i*(L-2.22)/29,.41,.061,2.22,.059,steel,.277,detail);
        box(L/2,2.66,L-1.54,.08,.113,steel,.28,detail);
        for(let i=0;i<3;i++) {
            const y=10.95+i*3.1;
            panes(.98,L-.98,y,y+2.72,6,1,grey,.048);
            gallery(t,e,.95,3.17,y,.91);
            gallery(t,e,4.19,L-5.14,y,1.36);
        }
    } else if (k===2) {
        // Dark east recess between two tall returns. Model the bands and
        // piers rather than moving the wall inward through the OSM shell.
        const a=L*.239,b=L*.774;
        panel(a,b,8.55,h,shade,.073);
        for(const s of [a,b]) box(s,8.5,.47,h-8.5,.68,grey);
        for(let i=0;i<4;i++) {
            const y=8.55+i*2.87;
            box((a+b)/2,y,b-a,.39,.61,grey);
            for (let j=1;j<=4;j++) box(a+j*(b-a)/5,y+.39,.081,2.48,.119,steel,.14,detail);
        }
    }
    if(k===0 || k===2) box(L/2,h-.15,L,.15,.174,rgb('#7b4b3d'));
}

export function emitBricoYard(b,k,mb,detail,e,col) {
    const ring=b.sourceId==='w1559923422'?link:b.sourceId==='w553088731'?ghercu:null,p=b.roofProfile;
    if(!ring || b.ring.length!==ring.length || b.sourceColour || b.sourceRoofColour || b.passages?.length>1 ||
        b.assembly || b.assemblySurface || b.overlapCut || b.sourceSurface || b.holes?.length || b.minH ||
        b.flags&1 || !b.reviewedNoShopfront || e.y0!==.18 || p?.shape!=='gabled' ||
        p.totalM!==b.h || e.h!==p.eavesM || ring.some(([x,z],i)=>Math.hypot(x-b.ring[i][0],z-b.ring[i][1])>.001)) return false;
    if(ring===link) {
        const passage=b.passages?.[0];
        if((k!==4 && k!==5) || p.heightSource!=='OSM height' || b.h!==14 || e.h!==11.4 || b.levels!==2 ||
            p.riseSource!=='roof:levels estimate' || passage?.sourceRoadId!=='w1559923420' ||
            passage.widthM!==6 || Math.abs(passage.ceilingM-3.34)>.001) return false;
        const faces=clipPassageWall(b.ring[k],b.ring[k+1],[{t0:0,t1:1,y0:e.y0,y1:e.h}],b.passages);
        if (faces.length!==2 || faces[k===4?1:0].y0!==passage.ceilingM ||
            Math.abs(faces[0].t1-(k===4 ? .305666 : .194801))>.001) return false;
        rose(wallTools(mb,detail,e),k,e,col,faces);
    } else {
        if(!b.reviewedHeight || b.h!==22 || e.h!==20.3 || b.levels!==7 || b.passages?.length ||
            p.heightSource!=='oblique image review estimate' || Math.abs(p.axis[0]+.986487)>.001 ||
            Math.abs(p.axis[1]-.16384)>.001) return false;
        if (k===0) roofLights(mb,b);
        ghercuWall(wallTools(mb,detail,e),k,e,col);
    }
    return true;
}
