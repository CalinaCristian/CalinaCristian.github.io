// Washington Square, Bellevue. The OSM parts specify floor counts alone.
// NE 9th Place is the common vertical reference. See research/bellevue-washington-square.md.
import { rgb, shadeRgb } from './geobuild.js';
import { roofMesh } from './building-roofs.js';
import { ringArea } from './building-parts.js';
import { triangulate } from './triangulate.js';

const sites = [
    { id:'w100354134', tower:'w604028622', levels:25, inferred:90, deck:14.7, roof:71.9, cap:76,
        signature:'h1:0d87dff3412023', plant:[-204,-477,-184,-467], recesses:[1,12,19,27] },
    { id:'w100354135', tower:'w604028614', levels:24, inferred:86.4, deck:11.2, roof:68.3, cap:72.4,
        signature:'h1:0c7c533cdbbe3e', plant:[-282,-477,-262,-465], recesses:[5,9,20,30] },
];

function fits(b,low,high,levels) {
    const p = b.roofProfile;
    const visible = s=>s?.walls.length===b.ring.length && s.walls.every(w=>w.length===1 &&
        w[0].t0 < 1e-7 && w[0].t1 > 1-1e-7 && w[0].y0===low && w[0].y1===high);
    return !b.skip && !b.overlapCut && !b.minH && !b.canopy && !b.holes.length && !b.passages?.length &&
        !(b.flags&1) && !b.reviewedHeight && b.levels===levels && b.h===high && b.roof==='flat' &&
        p?.shape==='flat' && p.eavesM===high && p.totalM===high && !p.riseM &&
        p.heightSource===(levels ? 'OSM building:levels estimate' : 'style estimate') &&
        ![p.raw,p.originalOSM].some(tags=>Object.keys(tags || {}).some(k=>k!=='building:levels')) &&
        visible(b.sourceSurface) && visible(b.assemblySurface);
}

function fit(b,low,top,high,rows,site) {
    // The prepared rings and visible intervals were already validated by
    // the assembly and source passes. Copy the wall records before moving
    // either height so the district pack can also be reused on return.
    const profile = s=>({...s,walls:s.walls.map(([w])=>[{...w,y0:low,y1:top}])});
    b.sourceSurface = profile(b.sourceSurface);
    b.assemblySurface = profile(b.assemblySurface);
    b.h = high;
    b.reviewedHeight = true;
    b.roofProfile = {...b.roofProfile,totalM:high,eavesM:top,riseM:high-top,heightSource:'LiDAR estimate'};
    b.squareFacade = {low,top,rows,site};
}

export function fitWashingtonSquare(buildings,data) {
    for (const site of sites) {
        const base = buildings.find(b=>b?.sourceId===site.id);
        if (base?.assembly?.length!==2 || base.assembly[0]!==base ||
            data.buildingAssemblies?.[base.i]?.geometry?.signature!==site.signature) continue;
        const tower = base.assembly[1];
        if (tower.sourceId!==site.tower || tower.assembly!==base.assembly ||
            !fits(base,.18,57.6,0) || !fits(tower,57.6,site.inferred,site.levels)) continue;
        const floors = Math.round(site.deck/3.6);
        fit(base,.18,site.deck,site.deck,floors);
        fit(tower,site.deck,site.roof,site.cap,site.levels-floors,site);
    }
}

const frame = rgb('#d0d1c9'), stone = rgb('#d4b38d'), glass = rgb('#74919f');
const louvres = rgb('#798588'), sill = rgb('#5d6e75');
function edges(ring,emit) {
    const sign = Math.sign(ringArea(ring));
    for (let j=0;j<ring.length;j++) {
        const [x,z] = ring[j], [u,v] = ring[(j+1)%ring.length];
        const len = Math.hypot(u-x,v-z), dx = (u-x)/len, dz = (v-z)/len;
        emit(len,(mb,a,b,lo,hi,col,rows=0,panes=1)=>mb.wall(x+dx*a,z+dz*a,x+dx*b,z+dz*b,
            lo,hi,dz*sign,-dx*sign,col,0,panes/4,0,rows/2,rows ? 14*16+4 : -1));
    }
}

// Span each existing re-entrant bay between its two outside corners. The
// slab sits inside the reveal, so the edge follows the OSM wall returns.
function balconies(mb,ring,{low,top,rows,site}) {
    const direction = Math.sign(ringArea(ring));
    const at = ([x,z],y)=>[x,y,z];
    for (const k of site.recesses) {
        const [a,b,c,d] = [k-1,k,k+1,k+2].map(j=>ring[j%ring.length]);
        const dx = d[0]-a[0], dz = d[1]-a[1], s = direction/Math.hypot(dx,dz);
        const panel = (y,h,col)=>mb.wall(...a,...d,y,y+h,dz*s,-dx*s,col);
        for (let i=1;i<rows;i++) {
            const y = low+(top-.45-low)*i/rows;
            mb.face4(at(a,y-.2),at(b,y-.2),at(c,y-.2),at(d,y-.2),sill,[0,-1,0]);
            mb.face4(at(a,y),at(b,y),at(c,y),at(d,y),frame,[0,1,0]);
            panel(y-.2,.2,frame);
            panel(y,.82,glass);
            panel(y+.82,.07,frame);
        }
    }
}

export function emitWashingtonSquare(b,mb,colour) {
    const {low,top,rows,site} = b.squareFacade, plant = site?.plant;
    const pier = plant ? frame : colour, pane = plant ? shadeRgb(colour,.73) : glass;
    edges(b.ring,(len,strip)=>{
        if (len<1.1) {
            strip(mb,0,len,low,top,pier);
            return;
        }
        const count = Math.max(1,Math.round(len/(plant ? 5.4 : 4.5))), pitch = len/count;
        const margin = Math.min(plant ? .12 : .35,pitch*.14);
        const head = top-(plant ? .45 : .38), start = plant ? low : .58;
        if (!plant) strip(mb,0,len,low,start,stone);
        for (let i=0;i<count;i++) {
            const a = i*pitch, z = a+pitch;
            strip(mb,a,a+margin,start,head,pier);
            const panes = Math.max(1,Math.round((pitch-2*margin)/1.36));
            if (plant) {
                strip(mb,a+margin,z-margin,start,head,pane,rows,panes);
            } else {
                const split = 4.45;
                strip(mb,a+margin,z-margin,start,split,pane,1,panes);
                strip(mb,a+margin,z-margin,split,split+.62,colour);
                strip(mb,a+margin,z-margin,split+.62,head,pane,rows-1,panes);
            }
            strip(mb,z-margin,z,start,head,pier);
        }
        strip(mb,0,len,head,top,plant ? frame : stone);
    });
    const p = b.roofProfile;
    if (!plant) {
        const deck = roofMesh(b.ring,[],p,triangulate);
        // Existing union cells omit the tower and handle the shared edge of
        // the west tower without a hole touching the deck boundary.
        const faces = b.sourceSurface.roof.flatMap(r=>{
            const {pts,tris} = triangulate(r);
            return tris.map(t=>t.map(k=>[pts[k][0],top,pts[k][1]]));
        });
        return {...deck,faces};
    }
    balconies(mb,b.ring,b.squareFacade);
    const [x,z,u,v] = plant, cap = [[x,z],[x,v],[u,v],[u,z]];
    edges(cap,(len,strip)=>{
        strip(mb,0,len,top,b.h-.31,louvres);
        strip(mb,0,len,b.h-.31,b.h,sill);
    });
    const roof = roofMesh(b.ring,[cap],{...p,totalM:top,riseM:0},triangulate);
    const room = roofMesh(cap,[],{...p,eavesM:b.h,riseM:0},triangulate);
    return {faces:[...roof.faces,...room.faces],walls:[],
        heightAt:(x,z,r)=>room.heightAt(x,z,r) ?? roof.heightAt(x,z,r)};
}
