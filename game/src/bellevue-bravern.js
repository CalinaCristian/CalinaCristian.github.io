// The Bravern residential towers. See research/bellevue-bravern.md for
// the common datum and the surveyed setbacks above the OSM wall rings.
import { rgb, shadeRgb } from './geobuild.js';
import { WALL_TONES } from './building-wall-tones.js';
import { roofMesh } from './building-roofs.js';
import { clipPassageWall } from './building-passages.js';
import { ringArea } from './building-parts.js';
import { triangulate } from './triangulate.js';

const top = [98.9,105.7,109.9,114.4,116.9];
const south = {
    id:'w1474780176', area:1186.7424,
    stacks:[[24,25,1.1,0],[38,42,0,-1.1]],
    plates:[
        [[119,-159],[148,-159],[148,-153],[155,-153],[155,-134],[119,-134]],
        [[123,-158],[147,-158],[147,-152],[151,-152],[151,-135],[123,-135]],
        [[130,-157],[136,-157],[136,-151],[147,-151],[147,-136],[130,-136]],
        [[131,-156],[133,-156],[133,-137],[131,-137]],
    ],
};
const north = {
    id:'w1474780185', area:1219.1665,
    stacks:[[4,9,-1.1,0],[19,22,1.1,0]],
    plates:[
        [[155,-216],[163,-216],[163,-222],[181,-222],[181,-196],[173,-196],[173,-187],[155,-187]],
        [[156,-214],[164,-214],[164,-215],[180,-215],[180,-197],[172,-197],[172,-189],[156,-189]],
        [[157,-205],[179,-205],[179,-198],[157,-198]],
        [[158,-201],[178,-201],[178,-199],[158,-199]],
    ],
};
const frame = rgb('#d6d3cb'), spandrel = rgb('#a4abb0'), shadow = rgb('#34404b');
const metal = rgb('#58636e'), glass = rgb('#597795'), stone = rgb('#d1bfaa');

function fits(b,site) {
    const p = b.roofProfile;
    return !b.skip && !b.overlapCut && !b.minH && !b.holes.length && !b.canopy && !b.sourceSurface &&
        !(b.flags&1) && !b.sourceColour && !b.reviewedHeight && b.levels===28 && b.h===100.8 &&
        Math.abs(Math.abs(ringArea(b.ring))-site.area)<.001 &&
        b.roof==='flat' && p?.shape==='flat' && p.totalM===b.h && p.eavesM===b.h && !p.riseM &&
        p.heightSource==='OSM building:levels estimate' && [p.raw,p.originalOSM].every(tags=>
            Object.keys(tags || {}).every(k=>k==='building:levels'||k==='roof:shape')) &&
        b.assemblySurface?.walls.length===b.ring.length && b.assemblySurface.walls.every(w=>w.length===1 &&
            w[0].t0<1e-7 && w[0].t1>1-1e-7 && w[0].y1===b.h && w[0].y0<=17) &&
        (!b.passages?.length || b.passageSolids?.at(-1)?.y1===b.h && b.passages.every(p=>p.ceilingM<7));
}

export function fitBravern(buildings,data) {
    const base = buildings.find(b=>b?.sourceId==='w57883221');
    if (!base?.skip || data.buildingAssemblies?.[base.i]?.geometry?.signature!=='h1:09660d7a91b5cd') return;
    const pair = [south,north].map(site=>buildings.find(b=>b?.sourceId===site.id));
    if (!pair[0]?.assembly || pair[0].assembly!==pair[1]?.assembly || !fits(pair[0],south) || !fits(pair[1],north)) return;
    for (const part of cornerParts)
        fitCorner(buildings.find(b=>b?.sourceId===part.id),pair[0].assembly,part);
    for (const [i,b] of pair.entries()) {
        b.bravern = i===0 ? south : north;
        b.h = top.at(-1);
        b.reviewedHeight = true;
        b.roofProfile = {...b.roofProfile,eavesM:top[0],totalM:b.h,riseM:b.h-top[0],heightSource:'LiDAR estimate'};
        const surface = b.assemblySurface;
        b.assemblySurface = {...surface,walls:surface.walls.map(([w])=>[{...w,y1:top[0]}])};
        // Keep the roof collision above the portal and all its existing cutouts.
        if (b.passageSolids?.length) b.passageSolids = b.passageSolids.map((band,j,all)=>
            j===all.length-1 ? {...band,y1:b.h} : band);
    }
}

function frontage(mb,a,b,sign) {
    const dx = b[0]-a[0], dz = b[1]-a[1], len = Math.hypot(dx,dz);
    const point = u=>[a[0]+u*dx,a[1]+u*dz];
    const strip = (start,end,lo,hi,col,rows=0,panes=1)=>mb.wall(...point(start),...point(end),
        lo,hi,sign*dz/len,-sign*dx/len,col,0,panes/4,0,rows/2,rows ? 14*16+4 : -1);
    return {len,strip};
}

function windows(edge,start,end,lo,hi,frameCol,pane,rows,beams=false) {
    const width = (end-start)*edge.len;
    if (width<1) return edge.strip(start,end,lo,hi,frameCol);
    const bays = Math.max(1,Math.round(width/4.8)), pitch = (end-start)/bays;
    const trim = Math.min(.32/edge.len,pitch*.14);
    const panes = Math.max(1,Math.round(width/bays/1.6));
    for (let j=0;j<bays;j++) {
        const a = start+j*pitch, b = a+pitch;
        edge.strip(a,a+trim,lo,hi,frameCol);
        if (beams) {
            const floor = (hi-lo)/rows;
            for (let level=0;level<rows;level++) {
                const y = lo+level*floor;
                edge.strip(a+trim,b-trim,y,y+.25,frameCol);
                edge.strip(a+trim,b-trim,y+.25,y+floor,pane,1,panes);
            }
        } else edge.strip(a+trim,b-trim,lo,hi,pane,rows,panes);
        edge.strip(b-trim,b,lo,hi,frameCol);
    }
}

// Set the glass line back from the mapped outside edges of the balconies.
// Adjoining facets of the bow use the same offset to share slab vertices.
function balcony(mb,ring,sign,stack,k,pane) {
    const [start,end,x,z] = stack;
    const a = ring[k], b = ring[k+1], c = [b[0]+x,b[1]+z], d = [a[0]+x,a[1]+z];
    const edge = frontage(mb,a,b,sign), lo = 17, hi = top[0]-.48;
    const at = (v,y)=>[v[0],y,v[1]];
    const horizontal = (y,ny)=>mb.face4(at(a,y),at(b,y),at(c,y),at(d,y),ny>0 ? spandrel : shadow,[0,ny,0]);
    if (k===start) frontage(mb,a,d,sign).strip(0,1,lo,hi,frame);
    if (k===end-1) frontage(mb,c,b,sign).strip(0,1,lo,hi,frame);
    frontage(mb,d,c,sign).strip(0,1,lo,hi,shadeRgb(pane,.52),24,Math.max(1,Math.round(edge.len/1.55)));
    for (let i=0;i<24;i++) {
        const y = lo+(hi-lo)*i/24;
        if (i) horizontal(y,-1);
        horizontal(y+.17,1);
        edge.strip(0,1,y,y+.17,spandrel);
        edge.strip(0,1,y+.17,y+1.05,pane);
        edge.strip(0,1,y+1.05,y+1.12,frame);
    }
    horizontal(hi,-1);
}

const cornerParts = [
    {id:'w1474780177', area:47.2401, sides:[0,1]},
    {id:'w1474780193', area:11.2101, sides:[3,4]},
];

function fitCorner(b,assembly,part) {
    if (!b || b.skip || b.name || b.minH || b.sourceColour || b.reviewedHeight || b.h!==7.4 ||
        b.flags!==49 || b.levels!==2 || b.passages?.length || b.canopy || b.holes.length ||
        b.roofProfile?.shape!=='flat' || b.roofProfile.heightSource!=='OSM building:levels estimate' ||
        b.sourceSurface || b.assembly!==assembly || !b.assemblySurface ||
        Math.abs(Math.abs(ringArea(b.ring))-part.area)>.001) return;
    const sides = b.assemblySurface.walls;
    if (sides.length!==b.ring.length || !sides.every((w,i)=>part.sides.includes(i) ?
        w.length===1 && w[0].t0<1e-7 && w[0].t1>1-1e-7 && w[0].y0===.18 && w[0].y1===7.4 : !w.length)) return;
    b.bravern = part;
}

// Buff stone frames around the two rows of glazing facing NE 6th and 110th.
// The shallow reveals stay within the narrowest end of the mapped bay.
function corner(mb,b) {
    const sign = Math.sign(ringArea(b.ring)), facade = rgb(WALL_TONES[b.sourceId] || stone);
    const joint = shadeRgb(facade,.72);
    for (const k of b.bravern.sides) {
        const a = b.ring[k], p = b.ring[k+1];
        const {strip,len} = frontage(mb,a,p,sign);
        const dx = (p[0]-a[0])/len, dz = (p[1]-a[1])/len;
        const count = Math.max(1,Math.round(len/5.5)), pitch = len/count;
        const at = (u,y,d)=>[a[0]+dx*u-sign*dz*d,y,a[1]+dz*u+sign*dx*d];
        const inset = (u,v,lo,hi,depth,panes)=>{
            for (const y of [lo,hi]) mb.face4(at(u,y,0),at(v,y,0),at(v,y,depth),at(u,y,depth),
                y===lo ? spandrel : metal,[0,y===lo ? 1 : -1,0]);
            for (const t of [u,v]) {
                const side = t===u ? 1 : -1;
                mb.face4(at(t,lo,0),at(t,lo,depth),at(t,hi,depth),at(t,hi,0),joint,[side*dx,0,side*dz]);
            }
            const rear = (x,y)=>{const [px,,pz]=at(x,y,depth);return [px,pz];};
            const panel = frontage(mb,rear(u,lo),rear(v,lo),sign);
            for (let j=0;j<panes;j++) {
                const left = j/panes, right = (j+1)/panes, margin = .046/(v-u);
                panel.strip(left,left+margin,lo,hi,metal);
                panel.strip(left+margin,right-margin,lo,hi,lo<4 ? shadow : glass,1,1);
                panel.strip(right-margin,right,lo,hi,metal);
            }
            const rail = hi-.52;
            mb.face4(at(u,rail,depth-.025),at(v,rail,depth-.025),at(v,rail+.075,depth-.025),
                at(u,rail+.075,depth-.025),metal,[dz*sign,0,-dx*sign]);
        };
        strip(0,1,.18,.74,metal);
        strip(0,1,3.86,4.03,joint);
        strip(0,1,4.03,4.5,facade);
        strip(0,1,6.89,7.29,facade);
        strip(0,1,7.29,7.4,joint);
        for (let j=0;j<count;j++) {
            const x = j*pitch, last = x+pitch, t = Math.min(.49,pitch*.17);
            for (const [lo,hi] of [[.74,3.86],[4.5,6.89]]) {
                if (pitch<2) { strip(x/len,last/len,lo,hi,facade); continue; }
                strip(x/len,(x+t)/len,lo,hi,facade);
                strip((last-t)/len,last/len,lo,hi,facade);
                if (lo<4 || pitch<4) inset(x+t,last-t,lo,hi,.16,pitch<4 ? 2 : 4);
                else {
                    const c = x+pitch/2;
                    inset(x+t,c-.15,lo,hi,.12,2);
                    strip((c-.15)/len,(c+.15)/len,lo,hi,facade);
                    inset(c+.15,last-t,lo,hi,.12,2);
                }
            }
        }
    }
    return roofMesh(b.ring,[],b.roofProfile,triangulate);
}

export function emitBravern(b,mb) {
    if (b.bravern.sides) return corner(mb,b);
    const {stacks,plates} = b.bravern, sign = Math.sign(ringArea(b.ring));
    // The north survey describes the piers. The south survey is the glazing.
    const tone = WALL_TONES[b.sourceId];
    const pane = b.bravern===south && tone ? rgb(tone) : glass;
    const pier = b.bravern===north && tone ? rgb(tone) : frame;
    for (let k=0;k<b.ring.length;k++) {
        const a = b.ring[k], p = b.ring[(k+1)%b.ring.length], edge = frontage(mb,a,p,sign);
        for (const f of clipPassageWall(a,p,b.assemblySurface.walls[k],b.passages || [])) {
            if (f.y0<7.2) {
                windows(edge,f.t0,f.t1,f.y0,7.4,stone,pane,2);
            }
            if (f.y0===7.2) edge.strip(f.t0,f.t1,7.2,7.4,stone);
            if (f.y0<17) {
                const lo = Math.max(f.y0,7.4);
                edge.strip(f.t0,f.t1,lo,lo+.32,stone);
                windows(edge,f.t0,f.t1,lo+.32,17,frame,pane,lo>10 ? 1 : 3);
            }
        }
        const stack = stacks.find(([start,end])=>k>=start && k<end);
        if (stack) balcony(mb,b.ring,sign,stack,k,pane);
        else {
            const adjacent = stacks.some(([start,end])=>k===start-1 || k===end);
            windows(edge,0,1,17,top[0]-.48,pier,pane,24,adjacent);
        }
        edge.strip(0,1,top[0]-.48,top[0],frame);
    }
    const decks = [b.ring,...plates].map((ring,i)=>{
        if (i) {
            const dir = Math.sign(ringArea(ring)), lo = top[i-1], hi = top[i];
            for (let j=0;j<ring.length;j++) {
                const edge = frontage(mb,ring[j],ring[(j+1)%ring.length],dir);
                if (i<3) windows(edge,0,1,lo,hi-.43,frame,pane,i===1 ? 2 : 1);
                else edge.strip(0,1,lo,hi-.43,i===3 ? metal : spandrel);
                edge.strip(0,1,hi-.43,hi,frame);
            }
        }
        return roofMesh(ring,plates[i] ? [plates[i]] : [],
            {...b.roofProfile,eavesM:top[i],totalM:top[i],riseM:0},triangulate);
    });
    return {faces:decks.flatMap(d=>d.faces),walls:[],heightAt(x,z,r) {
        for (let i=decks.length-1;i>=0;i--) {
            const y = decks[i].heightAt(x,z,r);
            if (y!=null) return y;
        }
        return null;
    }};
}
