// Șoseaua Orhideelor. Measurements and tolerance notes in research/grozavesti-high.md.
import { rgb, shadeRgb } from './geobuild.js';
import { signedArea, TILE } from './world-shared.js';
import { triangulate } from './triangulate.js';
import { pointInPolygon, distPointSeg } from './util.js';
import { WALL_TONES } from './building-wall-tones.js';
import { orhideeaWingWall } from './grozavesti-orhideea-towers.js';

// Split the retained outline only when *all* the surveyed parts are
// suppressed. New OSM profiles or unpaired parts go through normal assembly.
function lutherSections(b, records) {
    const r = b.ring;
    if (b.sourceId !== 'w1097527674' || b.type !== 'construction' || b.levels !== 13 ||
        b.roofProfile?.heightSource !== 'OSM building:levels estimate' || Math.abs(b.h-37.7) > .01 ||
        b.roofProfile.shape !== 'flat' || b.sourceColour || b.minH || b.overlapCut || b.passages?.length ||
        b.holes.length || r.length !== 12 || Math.hypot(r[0][0]-530.9361, r[0][1]+790.5708) > .01) return;
    const parts = [];
    for (const p of records) if (/^w133139596[0-6]$/.test(p.sourceId)) {
        const i = Number(p.sourceId.at(-1));
        if (parts[i] || !p.skip || p.sourceColour || p.minH || p.holes.length ||
            p.ring.length !== [4,6,5,5,6,4,5][i] || p.h !== [26,20,35,28,35,6.4,25][i]) return;
        parts[i] = p;
    }
    if (parts.filter(Boolean).length !== 7) return;
    const [low, end, west, rear, east, corner, link] = parts.map(p => p.ring);
    // Three imperfect contacts along the same OSM edge. Project the
    // roof joints onto the long wall, never move a source point.
    const foot = p => {
        const [ax,az] = r[1], dx = r[2][0]-ax, dz = r[2][1]-az;
        const t = ((p[0]-ax)*dx+(p[1]-az)*dz)/(dx*dx+dz*dz);
        return [ax+t*dx,az+t*dz];
    };
    const a = foot(low[0]), c = foot(west[0]), d = foot(west[1]);
    const near = (x,y) => Math.hypot(x[0]-y[0],x[1]-y[1]) <= .16;
    if (!near(a,low[0]) || !near(c,low[1]) || !near(c,west[0]) || !near(d,west[1])) return;
    const sections = [
        {p:0, ring:[a,c,low[2],low[3]]},
        {p:1, ring:end},
        {p:2, ring:[c,d,west[2],west[3],west[4]]},
        {p:3, ring:rear},
        {p:4, ring:east},
        {p:5, ring:corner},
        {p:6, ring:link},
        {ring:[r[1],a,low[3],east[4],link[0],link[4],r[9],r[10],r[11],corner[2]]},
        {ring:[d,r[2],end[5],end[4],r[5],r[6],rear[2],west[2]]},
    ];
    const area = signedArea(r);
    if (sections.some(s => signedArea(s.ring)*area <= 0) ||
        Math.abs(sections.reduce((n,s)=>n+signedArea(s.ring),0)-area) > .001) return;
    for (const s of sections) {
        const part = parts[s.p];
        // Untagged NW bay steps down one floor below the northern wing.
        s.h = s.p === 5 ? b.h-b.h/b.levels : part?.h ?? b.h;
        s.tone = WALL_TONES[part?.sourceId];
    }
    return sections;
}

function lutherBay(mb, a, b, bottom, h, colour) {
    const L = Math.hypot(b[0]-a[0],b[1]-a[1]), dx = (b[0]-a[0])/L, dz = (b[1]-a[1])/L;
    const nx = -dz, nz = dx; // all sections clockwise in x,z
    const slab = shadeRgb(colour,.78), side = shadeRgb(slab,.59);
    const point = (u,y,t) => [a[0]+u*dx+t*nx, y, a[1]+u*dz+t*nz];
    function plane(u,v,t,y,z,c) {
        mb.wall(a[0]+u*dx+t*nx,a[1]+u*dz+t*nz,a[0]+v*dx+t*nx,a[1]+v*dz+t*nz,
            y,z,nx,nz,c,0,(v-u)*.22,0,(z-y)*.22,TILE.plain+7*16);
    }
    if (L < 2 || h-bottom < 2) {
        plane(0,L,0,bottom,h,slab);
        return;
    }
    // Broad stacked loggias and narrow unfinished openings in the same
    // frame. Continuous jambs meet the slab noses at the original wall.
    const rows = Math.round(h / 2.9), pitch = h/rows, setback = -.43;
    const widths = L > 17 ? [1.35,1.6,4.4,1.4,1.6,4.5,1.4] :
        L > 12 ? [1.4,4.4,1.4,1.6,3.7] : L > 7 ? [1.35,4.1,1.4] : [2.4];
    const unit = L/(widths.reduce((s,w)=>s+w,0)+(widths.length+1)*.86);
    const reveal = (u,direction) => {
        mb.face4(point(u,bottom,0),point(u,h,0),point(u,h,setback),point(u,bottom,setback),
            side,[dx*direction,0,dz*direction]);
    };
    let last=0;
    for (const [i,w] of widths.entries()) {
        const u=last+.86*unit, v=u+w*unit;
        plane(last,u,0,bottom,h,i%3 ? colour : slab);
        reveal(u,1);
        plane(u,v,setback,bottom,h,w>3 ? rgb('#28272b') : rgb('#3b393d'));
        reveal(v,-1);
        last=v;
    }
    plane(last,L,0,bottom,h,slab);
    // Close the base of the reveal where a roof meets a taller neighbour.
    // The adjoining horizontal surface stops at the original edge.
    if (bottom>0)
        mb.face4(point(0,bottom,0),point(L,bottom,0),point(L,bottom,setback),point(0,bottom,setback),slab,[0,1,0]);
    for (let j=1;j<=rows;j++) {
        const y=j*pitch;
        if (y<=bottom+.33) continue;
        plane(0,L,.018,y-.32,y,slab);
        for (const dir of [-1,1]) {
            if (dir===1 && j===rows) continue; // roof closes the top
            const z=dir===1 ? y : y-.32;
            mb.face4(point(0,z,.018),point(L,z,.018),point(L,z,setback),point(0,z,setback),side,[0,dir,0]);
        }
        if (y-pitch>=bottom-.18)
            plane(.12,L-.12,-.07,y-pitch+1.02,y-pitch+1.09,rgb('#8b817b'));
    }
}

export function emitLuther(b, records, mb, colour) {
    const sections = lutherSections(b,records);
    if (!sections) return;
    const faces = [], bands = [], walls = [];
    const same = (a,b) => a[0]===b[0] && a[1]===b[1];
    for (const s of sections) {
        const {ring,h} = s;
        const {pts,tris} = triangulate(ring);
        for (const tri of tris) faces.push(tri.map(i=>[pts[i][0],h,pts[i][1]]));
        bands.push({y0:0,y1:h,polys:[ring]});
        const tone = s.tone ? rgb(s.tone) : colour;
        for (const [i,a] of ring.entries()) {
            const q = ring[(i+1)%ring.length];
            const other = sections.find(t => t !== s &&
                t.ring.some((v,k) => same(v,q) && same(t.ring[(k+1)%t.ring.length],a)));
            if (!other || other.h<h) lutherBay(mb,a,q,other?.h??0,h,tone);
        }
    }
    function heightAt(x,z,radius=0) {
        let top = null;
        for (const {ring,h} of sections) if (pointInPolygon(x,z,ring) ||
            ring.some((a,i)=>distPointSeg(x,z,...a,...ring[(i+1)%ring.length]).d <= radius+1e-6))
            top = Math.max(top,h);
        return top;
    }
    return {faces,walls,bands,heightAt};
}

// The two curved towers and their narrow link each own their exposed
// assembly faces. Leave concealed walls, passages and retail signs alone.
const towers = {
    w661134294:[12,50], w740780913:[16,64], w925541090:[11,46],
};
export function emitOrhideea(b, mb, edge, faces, colour) {
    const pair = towers[b.sourceId];
    if (!pair || b.levels !== pair[0] || b.h !== pair[1] || b.minH || !b.assembly ||
        b.passages?.length || b.overlapCut || b.sourceColour || !faces) return false;
    if (b.orhideeaWing) return orhideeaWingWall(b,mb,edge,faces,colour);
    const {ax,az,bx,bz,nx,nz,L,y0,k} = edge;
    const pitch=(b.h-y0)/b.levels, n=Math.max(1,Math.round(L/2.03));
    const fin = rgb('#202a31'), edgeLight = rgb('#717e83'), band = shadeRgb(colour,.65);
    const link = b.sourceId==='w925541090';
    // The atlas applies its own blue-grey coating. Compensate for
    // multiplying that into an already measured pane colour.
    const glass = shadeRgb(colour,link ? 1.4 : 2.1);
    const x=(t,d)=>ax+(bx-ax)*t+d*nx, z=(t,d)=>az+(bz-az)*t+d*nz;
    for (const {t0,t1,y0:base,y1:top} of faces) {
        mb.wall(x(t0,0),z(t0,0),x(t1,0),z(t1,0),base,top,nx,nz,glass,
            n*t0/4,n*t1/4,(base-y0)/(pitch*2),(top-y0)/(pitch*2),TILE.glass+13*16);
        for (let j=0;j<b.levels;j++) {
            const start = Math.max(base,y0+j*pitch), end = Math.min(top,y0+(j+1)*pitch);
            if (end-start<.1) continue;
            const seam = Math.max(start,end-.31);
            mb.wall(x(t0,.035),z(t0,.035),x(t1,.035),z(t1,.035),seam,end,nx,nz,band);
            if (link || j===0 || seam<=start) continue;
            for (let i=(k+j)%2;i<n;i+=2) {
                const a=Math.max(t0,(i+.02)/n), c=Math.min(t1,(i+.48)/n);
                if (c<=a) continue;
                mb.wall(x(a,.13),z(a,.13),x(c,.13),z(c,.13),start,seam,nx,nz,fin);
                mb.wall(x(c,0),z(c,0),x(c,.13),z(c,.13),start,seam,(bx-ax)/L,(bz-az)/L,edgeLight);
                mb.wall(x(a,0),z(a,0),x(a,.13),z(a,.13),start,seam,(ax-bx)/L,(az-bz)/L,band);
            }
        }
    }
    return true;
}
