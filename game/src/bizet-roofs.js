// Separate tiled roofs on Georges Bizet 4 and 5, see research/barbu-bizet.md.
// Positions are fractions of the long southern eave, west to east.
import { rgb, shadeRgb } from './geobuild.js';

const sites = {
    w39348384: { first:3, centre:[249.85,-273.73], length:35.33,
        flues:[.10,.28,.43,.58,.75,.91], lights:[.274,.755] },
    w39348400: { first:0, centre:[316.33,-285.36], length:34.97,
        flues:[.14,.33,.45,.66,.84], bays:[.235,.49,.735] }
};

export function emitBizetRoof(mesh,b,roof,tile) {
    const s=sites[b.sourceId], p=b.roofProfile;
    if (!s || b.ring.length!==4 || b.minH || b.holes?.length || b.overlapCut ||
        b.assembly || p?.shape!=='gabled' || Math.abs(p.eavesM-9.6)>.02 ||
        p.raw?.['roof:height'] || p.raw?.['roof:shape'] || !roof?.heightAt) return false;
    const a=b.ring[s.first], z=b.ring[(s.first+3)%4];
    const L=Math.hypot(z[0]-a[0],z[1]-a[1]), ux=(z[0]-a[0])/L, uz=(z[1]-a[1])/L;
    if (Math.abs(L-s.length)>.04 || ux<.96 || Math.abs(uz-.22)>.02 ||
        Math.hypot(...s.centre.map((v,i)=>b.ring.reduce((t,q)=>t+q[i]*.25,0)-v))>.08) return false;
    const at=(x,d)=>[a[0]+x*ux+d*uz,a[1]+x*uz-d*ux];
    const sample=(x,d)=>roof.heightAt(...at(x,d));
    const yFront=sample(L*.5,1.82),yBack=sample(L*.5,4.61);
    if (!(yFront>p.eavesM && yBack>yFront+.72 && yBack<b.h)) return false;
    const point=(x,d,h)=>{const [X,Z]=at(x,d);return [X,h,Z];};
    const rot=Math.atan2(-uz,ux), up=[0,1,0], south=[-uz,0,ux];
    const lead=rgb('#605c54'), glass=rgb('#46545c'), frame=rgb('#d6cabb');
    for (const f of s.flues) {
        const x=f*L,[X,Z]=at(x,5.18), top=sample(x,5.18)+.63;
        mesh.box(X,top-1,Z,.63,1,.46,rot,shadeRgb(tile,.72));
        mesh.box(X,top,Z,.77,.11,.61,rot,lead);
    }
    for (const f of s.lights || []) {
        const x=f*L;
        for (const [w,start,end,h,c] of [[.56,1.74,3.35,.062,lead],[.43,1.87,3.22,.084,glass]]) {
            const lo=sample(x,start)+h,hi=sample(x,end)+h;
            mesh.face4(point(x-w,start,lo),point(x+w,start,lo),
                point(x+w,end,hi),point(x-w,end,hi),c,up);
        }
    }
    for (const f of s.bays || []) {
        const x=f*L, d=1.82, e=4.61, y=yFront-.08, top=yFront+.57;
        const A=point(x-1.39,d,y), B=point(x+1.39,d,y);
        const C=point(x+1.39,d,top),D=point(x-1.39,d,top);
        const E=point(x-1.39,e,yBack),F=point(x+1.39,e,yBack);
        const peak=point(x,d,yBack);
        mesh.face4(A,B,C,D,frame,south);
        mesh.face3(D,C,peak,frame,south);
        mesh.face3(A,D,E,lead,[-ux,0,-uz]);
        mesh.face3(B,C,F,lead,[ux,0,uz]);
        mesh.face3(D,peak,E,shadeRgb(tile,.89),up);
        mesh.face3(C,peak,F,tile,up);
        mesh.face3(E,peak,F,shadeRgb(tile,.94),up);
        for(const sign of [-1,1]) {
            const [X,Z]=at(x+sign*.555,d-.036);
            mesh.box(X,yFront+.065,Z,1.01,.43,.089,rot,glass);
        }
    }
    return true;
}
