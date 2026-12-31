// Key Center. Three nested OSM rings, with two shared sections. The middle
// plate was suppressed when it had the same inferred height as the outline.
// See research/bellevue-key-center.md.
import { rgb, shadeRgb } from './geobuild.js';
import { roofMesh } from './building-roofs.js';
import { ringArea } from './building-parts.js';
import { triangulate } from './triangulate.js';

const deck = 10.9, shoulder = 85.2, peak = 92.5;
const pane = rgb('#6d8fa4'), pier = rgb('#c7c8c5'), edge = rgb('#99a7b1');

function plate(b,n,area,height,levels=0) {
    const p = b.roofProfile;
    return !b.overlapCut && !b.sourceSurface && !b.canopy && !b.holes.length &&
        !b.passages?.length && !(b.flags&1) && !b.minH && !b.reviewedHeight && b.levels===levels &&
        b.h===height && b.ring.length===n && Math.abs(Math.abs(ringArea(b.ring))-area)<.01 &&
        b.roof==='flat' && p?.shape==='flat' && p.totalM===height && p.eavesM===height && !p.riseM &&
        p.heightSource===(levels ? 'OSM building:levels estimate' : 'style estimate') &&
        ![p.originalOSM,p.raw].some(tags=>Object.keys(tags || {}).some(k=>k!=='building:levels'));
}

export function fitKeyCenter(buildings,data) {
    const base = buildings.find(b=>b?.sourceId==='w33725918');
    if (base?.assembly?.length!==2 || base.assembly[0]!==base || base.skip ||
        data.buildingAssemblies?.[base.i]?.geometry?.signature!=='h1:148de4ef0c0f62') return;
    const top = base.assembly[1], mid = buildings.find(b=>b?.sourceId==='w418863770');
    if (!base.assemblySurface || !top.assemblySurface || top.assembly!==base.assembly ||
        top.sourceId!=='w418863769' || top.skip || !mid?.skip || mid.overlapCutBy?.length!==2 ||
        !mid.overlapCutBy.includes(base.i) || !mid.overlapCutBy.includes(top.i) ||
        !plate(base,19,2858.47,57.6) || !plate(top,11,1185.62,79.2,22) || !plate(mid,18,2007.71,57.6)) return;
    const a = base.ring, m = mid.ring, t = top.ring;
    const same = (p,q)=>p[0]===q[0] && p[1]===q[1];
    if (!m.slice(0,10).every((v,i)=>same(v,a[14-i])) || !t.slice(0,4).every((v,i)=>same(v,m[i+13]))) return;
    // The west arc meets the outline. At the south end the crown touches
    // the office plate. Walk the exposed decks along the two shared edges.
    const podium = [...a.slice(0,6),...m.slice(10),...a.slice(14)];
    const terrace = [...m.slice(0,14),...t.slice(3).reverse(),m[17]];
    base.keyCenter = {middle:m,podium,terrace};
    top.keyCenter = {crown:true};
    for (const [b,h,lo,hi] of [[base,shoulder,.18,deck],[top,peak,shoulder,peak]]) {
        b.h = h;
        b.roofProfile = {...b.roofProfile,totalM:h,eavesM:h,heightSource:'LiDAR estimate'};
        b.reviewedHeight = true;
        const surface = b.assemblySurface;
        b.assemblySurface = {...surface,walls:surface.walls.map(w=>w.map(f=>({...f,y0:lo,y1:hi})))};
    }
}

function envelope(mb,ring,low,high,floors,metal) {
    const sign = Math.sign(ringArea(ring));
    for (let k=0;k<ring.length;k++) {
        const [x,z] = ring[k], [u,v] = ring[(k+1)%ring.length];
        const len = Math.hypot(u-x,v-z), dx = (u-x)/len, dz = (v-z)/len;
        const wall = (a,b,lo,hi,col,rows=0)=>mb.wall(x+a*dx,z+a*dz,x+b*dx,z+b*dz,lo,hi,
            dz*sign,-dx*sign,col,0,Math.max(1,Math.round((b-a)/1.56))/4,0,rows/2,rows ? 14*16+4 : -1);
        if (low===shoulder) {
            wall(0,len,low,low+3.6,pane,1);
            wall(0,len,low+3.6,high-.35,metal);
            wall(0,len,high-.35,high,edge);
            continue;
        }
        // The curved side reads as continuous blue glass. On the straight
        // elevations the light piers and floor edges interrupt the glazing.
        const banded = low===deck && k>=10 && k<=15;
        const n = Math.max(1,Math.round(len/(banded ? 8.9 : 6.5))), w = len/n;
        const margin = Math.min(w*.1,banded ? .42 : .14);
        for (let i=0;i<n;i++) {
            const a = i*w, b = a+w;
            wall(a,a+margin,low,high,banded ? pier : metal);
            if (banded) {
                for (let j=0;j<floors;j++) {
                    const y = low+(high-low)*j/floors, top = low+(high-low)*(j+1)/floors;
                    wall(a+margin,b-margin,y,top-.94,pane,1);
                    wall(a+margin,b-margin,top-.94,top,pier);
                }
            } else {
                wall(a+margin,b-margin,low,high-.52,shadeRgb(pane,1.12),floors);
                wall(a+margin,b-margin,high-.52,high,edge);
            }
            wall(b-margin,b,low,high,banded ? pier : metal);
        }
    }
}

export function emitKeyCenter(b,mb,colour) {
    const {middle,podium,terrace,crown} = b.keyCenter;
    const flat = (ring,h)=>roofMesh(ring,[],{...b.roofProfile,totalM:h,eavesM:h},triangulate);
    if (crown) {
        envelope(mb,b.ring,shoulder,peak,1,b.sourceColour ? colour : edge);
        return flat(b.ring,peak);
    }
    envelope(mb,b.ring,.18,deck,2,colour);
    envelope(mb,middle,deck,shoulder,19,colour);
    const lower = flat(podium,deck), upper = flat(terrace,shoulder);
    return {faces:[...lower.faces,...upper.faces],walls:[],
        bands:[{y0:0,y1:deck,polys:[b.ring]},{y0:deck,y1:shoulder,polys:[middle]}],
        heightAt:(x,z,r)=>upper.heightAt(x,z,r) ?? lower.heightAt(x,z,r)};
}
