// Street observations, source images and estimated dimensions in research/grozavesti-entrances.md.
import { rgb, shadeRgb } from './geobuild.js';
import { TILE } from './world-shared.js';
import { emitPlevnei, PLEVNEI_PROFILES } from './grozavesti-plevnei.js';

// The two entrance arcs are separate OSM parts on top of the shopping centre.
// Reject changed outlines or roof heights instead of decorating a different edge.
const profiles = {
    // vertices, first vertex, second vertex, height, base, assembly
    w1185174945: [14,240.11,-324.21,236.60,-324.03,10,8,true],
    w1185174946: [15,240.31,-304.87,251.07,-302.61,12,8,true],
    w23557062: [67,343.38,-467.82,331.05,-475.04,8,0,true],
    w285876522: [4,569.19,-544.09,586.01,-526.77,8,0,false],
    w188107495: [6,108.43,139.77,125.78,144.09,3.2,0,false],
    ...PLEVNEI_PROFILES
};
export function grozavestiEntrance(b) {
    const p = profiles[b.sourceId];
    if (!p || b.sourceColour || b.overlapCut || b.passages?.length || b.holes?.length ||
        b.ring.length !== p[0] || b.h !== p[5] || b.minH !== p[6] || !!b.assembly !== p[7] ||
        b.roofProfile?.shape !== (p[8] || 'flat') || (p[8] && !b.reviewedHeight)) return false;
    const [[x,z],[u,v]] = b.ring;
    return Math.hypot(x-p[1],z-p[2]) < .02 && Math.hypot(u-p[3],v-p[4]) < .02;
}

const steel = rgb('#312e2d'), pale = rgb('#e4d9bf'), bronze = rgb('#d2b48d');
export function wallTools(mb,detail,{ax,az,bx,bz,nx,nz,L}) {
    const ux=(bx-ax)/L, uz=(bz-az)/L, yaw=Math.atan2(ux,uz);
    function panel(u,v,y,h,col,d=0,tile=-1) {
        mb.wall(ax+u*ux+d*nx,az+u*uz+d*nz,ax+v*ux+d*nx,az+v*uz+d*nz,y,h,nx,nz,
            col,.025,tile===TILE.glass ? .225 : (v-u)/12,.06,tile===TILE.glass ? .44 : (h-y)/9,tile);
    }
    function box(x,y,w,h,depth,col,d=depth*.49,mesh=mb) {
        mesh.box(ax+x*ux+d*nx,y,az+x*uz+d*nz,depth,h,w,yaw,col);
    }
    function panes(u,v,y,h,n,rows,col,d=0) {
        panel(u,v,y,h,col,d,TILE.glass);
        const pitch=(v-u)/n;
        for (let i=0;i<=n;i++) box(Math.max(u+.038,Math.min(v-.038,u+pitch*i)),y,.075,h-y,.09,steel,d+.044);
        for (let j=1;j<rows;j++) box((u+v)/2,y+(h-y)*j/rows-.035,v-u,.07,.074,steel,d+.036);
        box((u+v)/2,y,v-u,.08,.13,steel,d+.064,detail);
    }
    return {panel,box,panes,mb,detail};
}

function canopy(b,mb,edge,faces,col,{box,panel,panes}) {
    const {k,L,ax,az,bx,bz,nx,nz}=edge;
    const west=b.sourceId==='w1185174945', first=west ? 0 : 1, last=west ? 7 : 12;
    for (const {t0,t1,y0,y1} of faces) {
        // Back edges can be shared with the lower part. Keep only the exposed spans.
        if (k<first || k>last || t0>0 || t1<.999999 || y0!==b.minH || y1!==b.h) {
            panel(t0*L,t1*L,y0,y1,shadeRgb(col,.78));
            continue;
        }
        const base=y1-1.86;
        if (!west && (k===8 || k===last)) panel(0,L,y0,base,pale,0,TILE.plain);
        else if (!west) panes(0,L,y0,base,Math.max(1,Math.round(L/1.8)),1,bronze);
        else panel(0,L,y0,base,steel);
        // The two west edges run opposite their ground-storey counterparts.
        if (west ? k===3 || k===7 : k===6 || k===9)
            box(L*(west ? .42 : .58),y0,.22,base-y0,.24,steel,.39);

        // Shared radial offsets keep adjacent sloping fascia panels watertight at
        // the bends. The OSM roof remains the source of the two interior surfaces.
        function point(x,z,y,depth) {
            const r=depth/Math.hypot(x-239,z+309);
            return [x+(x-239)*r,y,z+(z+309)*r];
        }
        const a=[ax,base,az], b0=[bx,base,bz], c=[bx,y1,bz], d=[ax,y1,az];
        const A=point(ax,az,base,1.28), B=point(bx,bz,base,1.28);
        const C=point(bx,bz,y1,2.04), D=point(ax,az,y1,2.04);
        mb.face4(A,B,C,D,col,[nx,0,nz]);
        mb.face4(a,b0,B,A,shadeRgb(col,.43),[0,-1,0]);
        mb.face4(D,C,c,d,shadeRgb(col,.86),[0,1,0]);
        if (k===first) mb.face4(a,A,D,d,col,[ax-bx,0,az-bz]);
        if (k===last) mb.face4(b0,B,C,c,col,[bx-ax,0,bz-az]);
    }
}

function entranceBase({k,L,y0,h},{box,panes,panel}) {
    if (k===27 || k===23) {
        panel(0,L,y0,h,pale,0,TILE.plain);
        for (let y=1.2;y<h;y+=1.2) panel(0,L,y,y+.023,shadeRgb(pale,.72),.013);
        return;
    }
    panes(0,L,y0,h,Math.max(1,Math.round(L/1.8)),y0>1 ? 2 : 4,bronze);
    if (k===20 || k===26 || k===31) box(.59,y0,1.14,h-y0,.25,pale);
    if (k===21 || k===24 || k===28 || k===32) box(L*.58,y0,.22,h-y0,.24,steel,.39);
}

function civicHall({k,L,y0,h},col,{box,panel,panes}) {
    panel(0,L,y0,h,k===0 ? shadeRgb(col,.59) : rgb('#c5c4bc'),0,TILE.plain);
    panel(0,L,y0,.82,rgb('#77736d'),.025);
    box(L/2,h-.12,L,.12,k===0 ? .66 : .12,steel);
    if (k!==0) return;
    // Bronze portal around the two rows of mirrored panes on the Plevnei frontage.
    const u=.68, v=L-u;
    panes(u,v,1.78,6.54,12,2,rgb('#b7cdd2'),.051);
    box(L/2,1.61,v-u,.17,.21,steel);
    for (const x of [u/2,L-u/2]) box(x,y0,u,6.54-y0,.65,col);
    box(L/2,6.54,L,h-6.66,.65,col);
    box(L/2,6.76,2.66,.92,.09,steel,.68);
    box(L/2,6.84,2.5,.76,.06,rgb('#c9ccc6'),.745);
}

function workshop({k,L,y0,h},col,{box,panel,panes}) {
    panel(0,L,y0,h,col,0,TILE.plain);
    panel(0,L,y0,.76,shadeRgb(col,.62),.018);
    box(L/2,h-.08,L,.08,.1,rgb('#575856'));
    if (k!==2 && k!==3) return;
    const sash=rgb('#abae98');
    if (k===3) {
        for (const x of [L/4,L*.75]) {
            panes(x-1.72,x+1.72,.84,2.38,4,2,sash,.035);
            box(x,.77,3.56,.07,.16,shadeRgb(col,.83));
        }
        for (const x of [.16,L/2,L-.16]) box(x,.76,.15,h-.84,.15,shadeRgb(col,.9));
    } else {
        for (let i=0;i<4;i++) {
            const x=L-1.7-i*2.65;
            panes(x-.68,x+.68,.9,1.89,2,1,sash,.035);
        }
    }
}

export function emitGrozavestiEntrance(b,mb,detail,edge,faces,col,letter) {
    const {k,y0,h}=edge;
    if (h!==b.roofProfile.eavesM || y0>=h) return false;
    if (PLEVNEI_PROFILES[b.sourceId]) {
        // Several of these buildings abut a neighbour. Leave clipped common
        // walls to the normal builder but accept 1 - epsilon for the yard span.
        if (faces && (faces.length!==1 || faces[0].t0!==0 || faces[0].t1<1-1e-8 ||
            faces[0].y0!==.18 || faces[0].y1!==h)) return false;
        return emitPlevnei(b.sourceId,edge,col,wallTools(mb,detail,edge),letter);
    }
    if (b.sourceId==='w23557062') {
        // Only the entrance. On street-facing bays y0 starts above the 3D tenant.
        if (k<20 || k>32 || faces?.length!==1 || faces[0].t0!==0 || faces[0].t1!==1 ||
            faces[0].y0>y0 || faces[0].y1!==h) return false;
        entranceBase(edge,wallTools(mb,detail,edge));
    } else if (b.sourceId==='w1185174945' || b.sourceId==='w1185174946') {
        if (!faces) return false;
        canopy(b,mb,edge,faces,col,wallTools(mb,detail,edge));
    } else {
        if (faces) return false;
        if (b.sourceId==='w285876522') civicHall(edge,col,wallTools(mb,detail,edge));
        else if (b.sourceId==='w188107495') workshop(edge,col,wallTools(mb,detail,edge));
        else return false;
    }
    return true;
}
