// Strada Doamna Despina, immediately behind Calea Plevnei 204.
// For the two camera directions and estimated dimensions see research/grozavesti-despina.md.
import { rgb, shadeRgb } from './geobuild.js';
import { roofMesh } from './building-roofs.js';
import { triangulate } from './triangulate.js';
import { roofFromFaces } from './dinamo-north.js';
import { wallTools } from './grozavesti-entrances.js';
import { TILE } from './world-shared.js';

const back = [[746.5708,-457.6527],[758.6118,-447.2285],[754.7174,-442.7388],[742.6683,-453.1741]];
const front = [[721.9481,-504.8949],[733.8223,-494.2485],[713.0385,-471.1552],[701.1644,-481.8128]];
const gutter = rgb('#843c30'), flashing = rgb('#524d4b');

function endWindows({panel,box,detail},L,y0,col) {
    // Edge 2 starts beside the road. The tree hides the opposite end.
    const frame=rgb('#463d34'), reveal=shadeRgb(col,.69);
    panel(0,L,y0,1.13,col);
    panel(0,L,2.99,4.4,col);
    let left=0;
    for (const c of [4.21,6.25]) {
        const a=c-.863, b=c+.863;
        panel(left,a,1.13,2.99,col);
        left=b;
        panel(a,b,1.13,2.99,rgb('#526866'),-.173,TILE.glass);
        for (const u of [a,b]) {
            box(u,1.125,.074,1.873,.217,reveal,-.078);
            box(u,1.142,.086,1.82,.062,frame,-.138);
        }
        box(c,1.136,.085,1.836,.109,frame,-.124);
        box(c,2.932,1.8,.074,.21,reveal,-.079);
        box(c,1.092,1.861,.096,.286,shadeRgb(col,.82),-.046);
    }
    panel(left,L,1.13,2.99,col);
    box(L/2,4.27,L,.129,.13,flashing);
    box(.126,y0,.106,4.31-y0,.12,gutter);
    for (const y of [.42,2.12,3.95]) box(.126,y,.149,.052,.15,flashing,.072,detail);
}

// The vents are on the rough lower wall seen opposite No. 4. A dark recess
// and a short, bevelled rim give the opening depth without a transparent decal.
function laneWall({panel,box,detail},L,y0,col,pt,nx,nz) {
    const base=shadeRgb(col,.67), stone=shadeRgb(col,.82), dark=rgb('#342e28');
    panel(0,L,y0,2.03,base,0,TILE.plain);
    panel(0,L,2.03,4.4,col,0,TILE.plain);
    box(L/2,2.005,L,.099,.131,stone);
    box(L/2,4.279,L,.121,.115,gutter);
    function vent(s,y,r) {
        const point=(j,w,d)=>pt(s+w*Math.cos(j*Math.PI/6),y+w*Math.sin(j*Math.PI/6),d);
        const centre=pt(s,y,.012), out=[nx,0,nz];
        for (let j=0;j<12;j++) {
            const a=point(j,r,.013), b=point(j+1,r,.013);
            detail.face3(centre,a,b,dark,out);
            detail.face4(a,b,point(j+1,r+.038,.057),point(j,r+.038,.057),stone,out);
        }
    }
    for (let j=0;j<7;j++) vent(8.0+1.56*j,1.63,.141);
    for (const u of [12.68,17.36]) vent(u,3.3,.068);
    box(17.36,2.632,.088,.093,.206,stone);
    box(.356,y0,.102,4.31-y0,.116,gutter);
}

function rearBuilding({panel,box,L},i,y0,col,h) {
    const trim=shadeRgb(col,.86), metal=rgb('#493b36');
    if (i!==2) {
        panel(0,L,y0,h,col,0,TILE.plain);
        if (i===0) box(L/2,h-.11,L,.139,.16,metal);
        return;
    }

    // Split the wall around the three recesses, including the staggered
    // sills and the high opening partly tucked beneath the dark eave.
    function opening(start,bottom,top,s,y,w,height,tint) {
        const a=s-w/2, b=s+w/2;
        panel(start,a,bottom,top,col,0,TILE.plain);
        panel(a,b,bottom,y,col,0,TILE.plain);
        panel(a,b,y+height,top,col,0,TILE.plain);
        panel(a,b,y,y+height,tint,-.154,TILE.glass);
        for (const u of [a,b]) {
            box(u,y-.065,.087,height+.105,.226,trim,-.029);
            box(u,y,.113,height,.051,metal,-.145);
        }
        box(s,y-.092,w+.154,.104,.332,trim,-.013);
        box(s,y+height-.032,w+.106,.075,.288,trim,-.016);
        return b;
    }
    const next=opening(0,y0,5.62,2.1,3.64,1.18,1.39,rgb('#82776c'));
    const end=opening(next,y0,5.62,4.48,3.42,1.22,1.4,rgb('#908276'));
    panel(end,L,y0,5.62,col,0,TILE.plain);
    const high=opening(0,5.62,h,1.98,6.29,1.38,.539,rgb('#6d635a'));
    panel(high,L,5.62,h,col,0,TILE.plain);
    // The right-hand eave steps back above the small high opening.
    box((L+2.38)/2,h-.143,L-2.38,.143,.47,metal);
    box(1.19,h-.096,2.38,.096,.103,metal);
    box(.13,y0,.105,h-y0-.054,.144,metal);
}

// Flat roof coloured in the mesh. No extra layers, coplanar sheets or seam steps.
function despinaRoof([a,b,c,d],h) {
    const faces=[], colours=[];
    function at(t,u) {
        const xz=i=>(1-u)*(d[i]+t*(a[i]-d[i]))+u*(c[i]+t*(b[i]-c[i]));
        return [xz(0),h,xz(1)];
    }
    function strip(start,end,s0,s1,colour) {
        const p=at(start,s0), q=at(end,s0), r=at(end,s1), s=at(start,s1);
        faces.push([p,q,r],[p,r,s]);
        const tint=rgb(colour);
        colours.push(tint,tint);
    }
    strip(0,.173,0,1,'#525055');
    strip(.173,.229,0,1,'#7a7c7e');
    strip(.229,.309,0,1,'#514b4d');
    strip(.309,.765,0,1,'#626064');
    strip(.765,1,0,.497,'#a49b87');
    strip(.765,1,.497,.539,'#553f3d');
    strip(.765,1,.539,1,'#a25248');
    return {...roofFromFaces(faces,[],[],0),colours};
}

export function emitDespina(b,mb,detail,col,y0) {
    const p=b.roofProfile, rear=b.sourceId==='w539570304';
    const footprint=rear?back:front;
    if ((!rear && b.sourceId!=='w539570308') || !b.reviewedHeight || !p || b.h!==(rear?8.15:4.4) ||
        b.levels!==(rear?2:1) || p.totalM!==b.h || Math.abs(p.eavesM-(rear?7.05:4.4))>.001 ||
        p.shape!==(rear?'gabled':'flat') || p.heightSource!=='oblique image review estimate' ||
        b.sourceColour || b.sourceRoofColour || b.skip || b.minH || b.assembly || b.assemblySurface || b.sourceSurface ||
        b.overlapCut || b.holes?.length || b.passages?.length || b.flags&1 || y0!==.18 ||
        [p.raw,p.originalOSM].some(tags=>tags && Object.keys(tags).some(k=>k.startsWith('roof:') ||
            k==='height' || k==='min_height' || k==='building:levels')) ||
        b.ring.length!==4 || b.ring.some(([x,z],i)=>Math.hypot(x-footprint[i][0],z-footprint[i][1])>.01)) return null;

    b.ring.forEach(([ax,az],i)=>{
        const [bx,bz]=b.ring[(i+1)%4], L=Math.hypot(bx-ax,bz-az);
        const nx=(bz-az)/L, nz=(ax-bx)/L;
        const wall=wallTools(mb,detail,{ax,az,bx,bz,L,nx,nz});
        const pt=(s,y,t)=>[ax+s*(bx-ax)/L+nx*t,y,az+s*(bz-az)/L+nz*t];
        if (rear) rearBuilding({...wall,L},i,y0,col,p.eavesM);
        else if (i===2) endWindows(wall,L,y0,col);
        else if (i===1) laneWall(wall,L,y0,col,pt,nx,nz);
        else {
            wall.panel(0,L,y0,b.h,col,0,TILE.plain);
            wall.box(L/2,4.279,L,.121,.115,flashing);
        }
    });
    return rear ? roofMesh(b.ring,[],p,triangulate) : despinaRoof(b.ring,b.h);
}
