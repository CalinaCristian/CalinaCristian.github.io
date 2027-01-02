// North-west of the stadium. See research/dinamo-north.md for the
// press views, the OSM sight lines and where openings are estimated.
import { rgb, shadeRgb } from './geobuild.js';
import { roofMesh } from './building-roofs.js';
import { triangulate } from './triangulate.js';
import { distPointSeg } from './util.js';
import { TILE } from './world-shared.js';

const yellowRender = rgb('#e6d39c');

// Interpolate the same faces we draw. At an outer edge match the
// radius fallback used for other hand-built roofs.
export function roofFromFaces(faces,walls,wallNormals,runM) {
    return {faces,walls,wallNormals,runM,heightAt(x,z,radius=0) {
        let edge=null;
        for(const [a,b,c] of faces) {
            const dx=b[0]-a[0],dz=b[2]-a[2],ex=c[0]-a[0],ez=c[2]-a[2];
            const det=dx*ez-dz*ex;
            if(Math.abs(det)<1e-8)continue;
            const u=((x-a[0])*ez-(z-a[2])*ex)/det, v=((z-a[2])*dx-(x-a[0])*dz)/det;
            if(u>=-1e-8 && v>=-1e-8 && u+v<=1+1e-8)return a[1]+u*(b[1]-a[1])+v*(c[1]-a[1]);
            if(radius>0)for(const [p,q] of [[a,b],[b,c],[c,a]]) {
                const {d,t}=distPointSeg(x,z,p[0],p[2],q[0],q[2]);
                if(d<=radius)edge=Math.max(edge??-Infinity,p[1]+t*(q[1]-p[1]));
            }
        }
        return edge;
    }};
}

function matches(b) {
    const {sourceId:id, ring:r, roofProfile:p}=b;
    if (!b.reviewedHeight || b.levels!==2 || b.assembly || b.overlapCut || b.minH ||
        b.passages?.length || b.holes?.length || !p) return false;
    if (id==='w1189303195') return r.length===4 && p.shape==='flat' && Math.abs(p.totalM-8.3)<.01;
    if (id==='w245414396') return r.length===4 && p.shape==='hipped' && Math.abs(p.totalM-8.31)<.01 &&
        r[2][0]-r[3][0]>10.8 && r[2][0]-r[3][0]<11.1 && Math.abs(r[2][1]-r[3][1])<.4;
    if (id!=='w1100942781' || r.length!==8 || p.shape!=='gabled' || Math.abs(p.totalM-8.15)>.01) return false;
    // The narrow steps at the north and south ends identify the wing.
    return r[1][1]-r[0][1]>13 && r[4][0]>r[0][0]+10 &&
        [13.48,6.67,1.13,3.86,10.87,4.17,1.46,6.36].every((d,i)=>
            Math.abs(Math.hypot(r[i][0]-r[(i+1)%8][0],r[i][1]-r[(i+1)%8][1])-d)<.06);
}

// The yellow house has a gable at the south balcony and another facing
// the pitch. Use the actual reentrant corners as the ends of the valleys.
function crossed(b) {
    const {eavesM:h,totalM:top}=b.roofProfile;
    const r=b.ring.map(([x,z])=>[x,h,z]);
    const ridge=(a,c)=>[(a[0]+c[0])/2,top,(a[2]+c[2])/2];
    const north=ridge(r[7],r[0]), south=ridge(r[1],r[2]), east=ridge(r[4],r[5]);
    const joint=ridge(north,south);
    const faces=[], walls=[], normals=[];
    function slope(a,c,d,e) { faces.push([a,c,d],[a,d,e]); }
    slope(r[0],r[1],south,joint);
    faces.push([r[0],joint,north]);
    slope(r[2],r[3],joint,south);
    slope(r[3],r[4],east,joint);
    slope(r[5],r[6],joint,east);
    slope(r[6],r[7],north,joint);
    for (const [i,point] of [[1,south],[4,east],[7,north]]) {
        const a=r[i], c=r[(i+1)%8], mid=[point[0],h,point[2]];
        // Two halves share a vertical seam under the ridge.
        walls.push([a,mid,point,a],[mid,c,c,point]);
        const normal=[a[2]-c[2],0,c[0]-a[0]];
        normals.push(normal,normal);
    }
    const roof=roofFromFaces(faces,walls,normals,3.3);
    if (!b.sourceColour) roof.wallColours=Array(4).fill(yellowRender);
    return roof;
}

export function dinamoRoof(b,mb) {
    if (!matches(b)) return null;
    if (b.sourceId==='w1100942781') return crossed(b);
    if (b.sourceId!=='w245414396') return null;
    // Sit the dormer across the south hip. Both cheeks start on the
    // original roof plane. Query the small cap first for roof contact.
    const roof=roofMesh(b.ring,[],b.roofProfile,triangulate);
    const [x,z]=b.ring[2], [xx,zz]=b.ring[3], length=Math.hypot(xx-x,zz-z);
    const ux=(xx-x)/length, uz=(zz-z)/length, nx=uz, nz=-ux;
    const point=(s,d)=>[(x+xx)/2+s*ux-d*nx,(z+zz)/2+s*uz-d*nz];
    const corner=(s,d)=>{
        const [x,z]=point(s,d), y=roof.heightAt(x,z);
        return [x,y,z];
    };
    const base=[corner(-1.37,1.03),corner(1.37,1.03),corner(1.37,3.41),corner(-1.37,3.41)];
    if (!base.every(q=>Number.isFinite(q[1]))) return roof;
    const cap=base.map(([x,y,z],i)=>[x,i<2 ? base[0][1]+.81 : y+.064,z]);
    const edge=rgb('#433c33');
    for(const [i,j,n] of [[0,1,[nx,0,nz]],[1,2,[ux,0,uz]],[3,0,[-ux,0,-uz]],[2,3,[-nx,0,-nz]]])
        mb.face4(base[i],base[j],cap[j],cap[i],edge,n);
    for(let i=-1;i<=1;i++){
        const a=point(.82*i-.375,1.012), c=point(.82*i+.375,1.012);
        mb.wall(...a,...c,base[0][1]+.09,cap[0][1]-.12,nx,nz,rgb('#30383d'));
    }
    return roofFromFaces([[cap[0],cap[1],cap[2]],[cap[0],cap[2],cap[3]],...roof.faces],
        roof.walls,roof.wallNormals,roof.runM);
}

export function emitDinamoWall(mb,detail,b,f,wall) {
    if (!matches(b) || b.sourceColour || Math.abs(b.roofProfile.eavesM-f.h)>.01) return false;
    const {ax,az,bx,bz,nx,nz,L,y0,h}=f;
    const yellow=b.sourceId==='w1100942781', rear=b.sourceId==='w1189303195';
    const east=nx>.98, south=nz>.98;
    const length=yellow ? (east?10.87:6.67) : rear ? (east?10.82:8) : 10.93;
    if (!(south || (east && (yellow || rear))) || Math.abs(L-length)>.06) return false;
    const ux=(bx-ax)/L, uz=(bz-az)/L, yaw=Math.atan2(ux,uz);
    const box=(x,y,w,r,d,col,z=d*.49,m=detail)=>
        m.box(ax+x*ux+z*nx,y,az+x*uz+z*nz,d,r,w,yaw,col);
    const panel=(x,y,w,r,col,d=0,tile=-1)=>mb.wall(
        ax+(x-w/2)*ux+d*nx,az+(x-w/2)*uz+d*nz,
        ax+(x+w/2)*ux+d*nx,az+(x+w/2)*uz+d*nz,y,y+r,nx,nz,col,
        .025,tile===TILE.glass ? .225 : w/12,.06,tile===TILE.glass ? .44 : r/9,tile);
    const frame=rgb('#544639'), trim=rgb('#aea491'), dark=rgb('#353232');
    const glass=rgb('#535c60'), shadow=shadeRgb(wall,.61);
    function window(x,y,w,r) {
        panel(x,y,w,r,frame,.022);
        for(const side of [-1,1])panel(x+w*.235*side,y+.08,w*.434,r-.15,glass,.045,TILE.glass);
        box(x,y-.058,w+.15,.079,.19,trim);
    }
    const plaster=yellow ? yellowRender : wall;
    panel(L/2,y0,L,.59-y0,shadow);
    panel(L/2,.59,L,h-.59,plaster,0,TILE.plain+6*16);
    box(L/2,h-.15,L,.15,.16,dark);
    if (yellow && south) {
        // Iron balcony under the gable.
        window(L*.315,3.76,1.58,1.57);
        window(L*.671,3.12,1.27,2.21);
        box(L/2,2.85,4.72,.15,.8,trim,.39,mb);
        for(const r of [3.18,3.59,3.94])box(L/2,r,4.67,.047,.053,dark,.75,mb);
        for(let i=0;i<=8;i++)box(L/2-2.31+i*.5775,3,.04,.94,.04,dark,.75);
        for(const s of [-1,1])box(L/2+s*2.31,3.94,.05,.048,.76,dark,.38);
    } else if (yellow) {
        for(const s of [.16,.39,.59,.83]) {
            window(s*L,4.04,1.32,1.24);
            window(s*L,1.13,1.28,1.25);
        }
    } else if (rear) {
        // Traces of horizontal bands continue from the short south end
        // across the longer east face. The front parapet hides a flat roof.
        for(const y of [3.59,7.41])box(L/2,y,L,.27,.21,shadow,.098,mb);
        for(const s of [.17,.485,.817]) {
            window(s*L,1.25,1.36,1.88);
            window(s*L,4.43,1.5,2.12);
        }
        box(L/2,h-.27,L,.25,.235,trim);
        if(east){
            box(.29*L,3.64,5.4,.29,.63,trim,.305,mb);
            box(.29*L,3.94,5.4,.53,.13,shadeRgb(wall,.79),.55,mb);
            box(.29*L,4.68,5.4,.056,.09,dark,.55);
            for(let i=0;i<=7;i++)box(.29*L-2.665+i*.76,4.47,.04,.22,.05,dark,.55);
        }
    } else {
        for(const x of [L*.276,L*.73])window(x,4.42,1.62,1.21);
    }
    return true;
}
