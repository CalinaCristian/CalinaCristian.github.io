// Brio uses one OSM relation for two different roof plates. These points
// identify the packed outer ways only. See research/bellevue-brio.md.
import { rgb, shadeRgb } from './geobuild.js';
import { roofMesh } from './building-roofs.js';
import { triangulate } from './triangulate.js';

const id = 'r10335341';
const components = [
    { way:'w747439164', packed:57.6, top:73, ring:[
        [256.72,-607.33],[253.88,-596.37],[256.41,-596.28],[253.28,-571.62],
        [256.50,-572.54],[256.33,-557.59],[285.69,-557.76],[285.77,-559.21],
        [286.63,-575.75],[286.72,-588.26],[287.31,-610.60],[275.89,-610.93],
        [275.72,-608.77],[264.37,-608.93],[264.42,-610.60],[254.87,-610.15],
    ] },
    { way:'w747439165', packed:28.8, top:23.6, ring:[
        [233.11,-610.18],[245.91,-609.58],[251.42,-595.01],[242.69,-567.77],[232.51,-558.93],
    ] },
];

function protectedSource(tags) {
    return tags && ((tags.building && tags.building !== 'apartments') ||
        Object.keys(tags).some(k=>/^(height$|min_height$|building:(height|levels|min_level|part)$|roof:)/.test(k)));
}

export function applyBrioHeights(key, buildings, tags, supplement) {
    if (key !== 'seattle-bellevue' || protectedSource(tags?.[id]) || protectedSource(supplement?.[id])) return;
    const blocks = buildings.filter(b=>b.sourceId===id);
    if (blocks.length !== components.length) return;
    // Match by geometry, never by the order of the relation members. If
    // either plate changes or acquires mapped dimensions, leave both alone.
    const fits = [];
    for (const {way,packed,top,ring} of components) {
        const b = blocks.find(block=>block.ring?.length===ring.length);
        if (!b || b.skip || b.canopy || b.assembly || b.holes?.length || b.minH || b.levels ||
            b.reviewedHeight || b.heightSourceCode !== 2 || b.h !== packed || b.roof !== 'flat' ||
            b.ring.some(([x,z],i)=>Math.hypot(x-ring[i][0],z-ring[i][1]) > .08)) return;
        const p = b.roofProfile;
        if (p?.shape !== 'flat' || p.heightSource !== 'style estimate' || p.totalM !== packed ||
            p.eavesM !== packed || p.riseM !== 0 || protectedSource(p.raw) || protectedSource(p.originalOSM) ||
            protectedSource(tags?.[way]) || protectedSource(supplement?.[way])) return;
        fits.push({b,top});
    }
    for (const {b,top} of fits) {
        b.h = top;
        b.reviewedHeight = true;
        b.roofProfile = { ...b.roofProfile, totalM:top, eavesM:top, heightSource:'LiDAR estimate' };
        b.brioRing = b.ring;
        b.roofColour ||= '#b6b8b6';
    }
}

// The glass atlas draws four panes across and two high. Keep whole panes
// in every bay and use the existing reflective finish for the glazing.
const glassTile = 14*16+4;
const pane = rgb('#a2c0ce'), dark = rgb('#597688'), joint = rgb('#405562');
const screen = ['#117fae','#24779f','#7ea9b5','#54636a','#3b505c','#a6c6ca','#339fc5'].map(col=>rgb(col));

function edge(walls,[ax,az],[bx,bz]) {
    const L = Math.hypot(bx-ax,bz-az), dx = (bx-ax)/L, dz = (bz-az)/L;
    // The emitter traverses the walls clockwise, including the columns.
    const nx = -dz, nz = dx;
    function strip(a,b,lo,hi,col,rows=0,panes=1) {
        walls.wall(ax+dx*a,az+dz*a,ax+dx*b,az+dz*b,lo,hi,nx,nz,col,
            0,panes/4,0,rows/2,rows ? glassTile : -1);
    }
    function panel(lo,hi,col,rows=0) {
        strip(0,L,lo,hi,col,rows,Math.max(1,Math.round(L/1.55)));
    }
    return { L, strip, panel };
}

// Alternate pale metal uprights, narrow dark returns and continuous panes.
// Only the opaque strips need extra vertices, independent of storey count.
function curtain({L,strip},lo,hi,rows,metal,phase) {
    const count = Math.max(1,Math.round(L/5.6)), pitch = L/count;
    const split = lo+(hi-lo)*Math.floor(rows*.56)/rows;
    for (let i=0;i<count;i++) {
        const j = phase+i, a = i*pitch, b = a+pitch;
        const start = a+pitch*(j%3===0 ? .27 : .15), end = b-.06*pitch;
        const panes = Math.max(1,Math.round((end-start)/1.45));
        if (rows>4 && j%3!==1) {
            strip(a,start,lo,split,j%2 ? metal : joint);
            strip(a,start,split,hi,j%2 ? joint : metal);
        } else strip(a,start,lo,hi,metal);
        strip(start,end,lo,hi,j%4===0 ? dark : pane,rows,panes);
        strip(end,b,lo,hi,metal);
    }
}

function frontScreen(walls,a,b,metal,deck) {
    const {L,panel,strip} = edge(walls,a,b);
    const low = 7.3, high = 12.55;
    const dx = (b[0]-a[0])/L, dz = (b[1]-a[1])/L;
    const point = (s,y,d) => [a[0]+dx*s-dz*d,y,a[1]+dz*s+dx*d];
    const normal = [-dz,0,dx];
    panel(0,.38,joint);
    panel(.38,4.1,dark,1);
    panel(4.1,4.85,metal);
    strip(0,L,4.85,low,pane,1,23);
    panel(low,high,metal);
    strip(0,L,high,deck-.6,pane,1,23);
    panel(deck-.6,deck,metal);
    // The blue and grey roundels are grouped at district viewing distance.
    // Six-sided discs give each a folded face without loading a decal.
    for (let i=0;i<27;i++) for (let k=0;k<5;k++) {
        const x = (i+.4+.2*(k%2))*L/27, y = low+(k+.5)*(high-low)/5;
        const u = point(x-.16,y+.39,.09), v = point(x+.16,y-.39,.09);
        const tint = (i+11*k)%29===0 ? rgb('#d9ac48') : screen[(i*3+k+(i%3)*k)%screen.length];
        for (const side of [-1,1]) {
            const q = point(x+.26*side,y+.32*side,0), r = point(x+.41*side,y-.09*side,0);
            walls.face4(u,...(side>0 ? [q,r] : [r,q]),v,side>0 ? tint : shadeRgb(tint,.72),normal);
        }
    }
}

function columns(walls,lo,hi,metal) {
    const posts = [];
    for (const [cx,cz] of [[258,-574.5],[264,-576],[270,-578.1],[281,-577.4]]) {
        const ring = Array.from({length:8},(_,i)=>[cx+.58*Math.cos(i*Math.PI/4),cz-.58*Math.sin(i*Math.PI/4)]);
        for (let i=0;i<8;i++) edge(walls,ring[i],ring[(i+1)%8]).panel(lo,hi,metal);
        posts.push(ring);
    }
    return posts;
}

// The south podium occupies the whole source outline at street level. Its
// exposed terrace, recessed core and cantilever have separate height bands.
export function emitBrio(b,walls,metal) {
    const {ring,h,roofProfile:p} = b;
    if (b.brioRing !== ring || b.sourceId !== id || b.assembly || b.passages?.length || b.holes.length ||
        b.passageSolids || b.minH || b.flags & 1 || p?.shape !== 'flat' || p.totalM !== h ||
        !components.some(c=>c.top===h && c.ring.length===ring.length)) return null;
    const west = ring.length===5, deck = 15, cantilever = 27.2;
    // The west outer way runs in the opposite direction to the tower.
    // Reverse the wall walk only. The source and collision ring stay intact.
    const perimeter = west ? [...ring].reverse() : ring;
    for (let k=0;k<perimeter.length;k++) {
        const a = perimeter[k], z = perimeter[(k+1)%perimeter.length];
        if (!west && k===5) {
            frontScreen(walls,a,z,metal,deck);
            continue;
        }
        const wall = edge(walls,a,z);
        wall.panel(0,4.15,dark,1);
        wall.panel(4.15,4.5,metal);
        if (west) {
            curtain(wall,4.5,h-.36,6,metal,k);
            wall.panel(h-.36,h,metal);
        } else {
            curtain(wall,4.5,deck-.38,3,metal,k);
            wall.panel(deck-.38,deck,metal);
        }
    }
    if (west) return roofMesh(ring,[],p,triangulate);
    const fold = [[275,-577.2],[283,-573.8]];
    const recess = [[258,-584],[274,-584],[283,-578]];
    const upper = [...ring.slice(0,4),...fold,...ring.slice(8)];
    const core = [...ring.slice(0,4),...recess,...ring.slice(8)];
    const back = [...recess].reverse();
    const terrace = [...ring.slice(3,9),...back];
    const soffit = [ring[3],...fold,ring[8],...back];
    for (let i=0;i<upper.length;i++) {
        const wall = edge(walls,upper[i],upper[(i+1)%upper.length]);
        curtain(wall,cantilever,h-1.1,14,metal,i);
        wall.panel(h-1.1,h,metal);
    }
    for (let i=0;i<core.length;i++) curtain(edge(walls,core[i],core[(i+1)%core.length]),deck,cantilever,4,metal,i);
    const {pts,tris} = triangulate(soffit);
    for (const t of tris) walls.face3(...t.map(i=>[pts[i][0],cantilever,pts[i][1]]),metal,[0,-1,0]);
    const posts = columns(walls,deck,cantilever,metal);
    const crown = roofMesh(upper,[],p,triangulate);
    const apron = roofMesh(terrace,[],{...p,totalM:deck,eavesM:deck},triangulate);
    const bands = [
        {y0:0,y1:deck,polys:[ring]},
        {y0:deck,y1:cantilever,polys:[core,...posts]},
        {y0:cantilever,y1:h,polys:[upper]},
    ];
    return {faces:[...crown.faces,...apron.faces],walls:[],bands,
        heightAt:(x,z,r)=>crown.heightAt(x,z,r) ?? apron.heightAt(x,z,r)};
}
