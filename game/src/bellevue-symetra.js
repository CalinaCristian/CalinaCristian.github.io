// 777 108th Ave NE. The district pack has eight building:part ways entirely
// inside the outline. Draw their common exterior once, on the office record
// that already owns the street frontage. See research/bellevue-symetra.md.
import { rgb, shadeRgb } from './geobuild.js';
import { exposedWall, ringArea } from './building-parts.js';
import { roofMesh } from './building-roofs.js';
import { WALL_TONES } from './building-wall-tones.js';
import { triangulate } from './triangulate.js';

const id = 'w210294281';
// way, packed style estimate, first vertex, signed area, vertex count, LiDAR roof
const parts = [
    ['w418863771',28.8,-164.25,-289.00,1160.49,19,95.3],
    ['w418863772',3.2,-130.33,-284.18,-65.58,5,82.2],
    ['w418863773',3.2,-127.21,-281.00,-81.41,5,86.2],
    ['w418863774',6.4,-161.47,-274.25,-94.13,5,90.8],
    ['w418863775',6.4,-123.59,-273.38,-90.73,5,90.8],
    ['w418863776',6.4,-128.52,-249.68,148.78,7,16.4],
    ['w418863777',6.4,-131.58,-246.36,-282.92,12,9.05],
    ['w418863778',6.4,-131.58,-246.36,-195.54,9,12.7],
];

function matches(b, packed, x, z, area, n) {
    const p = b.roofProfile;
    return !b.assembly && !b.assemblyParts && !b.sourceSurface && b.derivedFrom === undefined &&
        !b.minH && !b.holes.length && !b.passages?.length && !b.canopy && !b.passageSolids &&
        b.h === packed && b.roof === 'flat' && p?.shape === 'flat' && p.totalM === packed &&
        p.eavesM === packed && !p.riseM && b.ring.length === n &&
        Math.abs(ringArea(b.ring)-area) < .01 && Math.hypot(b.ring[0][0]-x,b.ring[0][1]-z) < .01;
}

function plant(x0,z0,x1,z1) {
    // Axes along the diagonal tower. The scan resolves the main equipment
    // room and one higher cluster near its edge.
    const point = (x,z) => [(x-z)*Math.SQRT1_2,(x+z)*Math.SQRT1_2];
    return [point(x0,z0),point(x0,z1),point(x1,z1),point(x1,z0)];
}

export function symetraPlates(b, buildings) {
    if (b.sourceId !== id || b.skip || b.levels !== 25 || b.flags & 1 ||
        b.roofProfile?.heightSource !== 'research height' || !matches(b,99,-147.55,-306.10,-2447,25)) return null;
    const plates = [];
    for (const [way,packed,x,z,area,n,h] of parts) {
        const members = buildings.filter(p=>p.sourceId === way);
        if (members.length !== 1) return null;
        const p = members[0];
        // Only the former "fully covered by this outline" case qualifies.
        // Retain any newly mapped dimensions, separately drawn parts or shops.
        if (!p.skip || p.overlapCutBy?.length !== 1 || p.overlapCutBy[0] !== b.i ||
            p.flags || p.levels || p.heightSourceCode !== 2 || p.reviewedHeight ||
            p.roofProfile?.heightSource !== 'style estimate' ||
            !matches(p,packed,x,z,area,n)) return null;
        plates.push({ring:p.ring,way,h});
    }
    const a = b.ring, t = plates[0].ring;
    // The south face of the low terrace omits two almost collinear outline
    // vertices. Use both to keep the outer boundary exact.
    const east = plates[6].ring;
    plates[6].ring = [...east.slice(0,3),a[15],a[16],...east.slice(3)];
    // Two residual areas have no part way. Divide the SW wing along the
    // measured step, with the same split vertex on both adjoining faces.
    const split = t[15].map((v,k)=>(v+t[14][k])/2);
    plates[0].ring = [...t.slice(0,15),split,...t.slice(15)];
    plates.push(
        {ring:a.slice(0,4),h:5.4},
        {ring:[a[7],a[8],a[9],split,t[15]],h:86.2},
        {ring:[a[9],a[10],a[11],split],h:82.2},
    );
    const covered = plates.reduce((sum,p)=>sum+Math.abs(ringArea(p.ring)),0);
    if (Math.abs(covered+ringArea(a)) > .001) return null;
    const room = plant(-298,-100,-280,-87), vent = plant(-291.6,-99.8,-288.6,-98.6);
    plates[0].holes = [room];
    plates.push({ring:room,holes:[vent],minH:95.3,h:97},{ring:vent,minH:97,h:b.h});
    return plates;
}

const floorTops = [5.4,9.05,12.7,16.4,
    ...Array.from({length:17},(_,i)=>16.4+(82.2-16.4)*(i+1)/18),82.2,86.2,90.8,95.3];
const trim = rgb('#9aaab2'), sill = rgb('#708997'), equipment = rgb('#717775');
function curtain(mb,a,b,nx,nz,{t0,t1,y0,y1},spandrel) {
    const dx = b[0]-a[0], dz = b[1]-a[1];
    const panes = Math.max(1,Math.round(Math.hypot(dx,dz)*(t1-t0)/1.52));
    const strip = (lo,hi,col,tile=-1) => mb.wall(a[0]+dx*t0,a[1]+dz*t0,a[0]+dx*t1,a[1]+dz*t1,
        lo,hi,nx,nz,col,0,panes/4,0,.5,tile);
    if (y0 >= 95.3) {
        strip(y0,y1,equipment);
        return;
    }
    const glass = shadeRgb(spandrel,1.6);
    let base = y0;
    for (const top of floorTops) {
        if (top <= base || top > y1) continue;
        const terrace = top === y1 || top <= 16.4;
        strip(base,top-1.04,glass,14*16+4);
        const joint = top-(terrace ? .25 : .095);
        strip(top-1.04,joint,spandrel);
        strip(joint,top,terrace ? trim : sill);
        base = top;
    }
}

export function emitSymetra(b,buildings,mb,wallCol,lettering) {
    const plates = symetraPlates(b,buildings);
    if (!plates) return null;
    const roofs = [];
    for (const plate of plates) {
        const {ring,h,holes=[],minH=0,way} = plate;
        const tone = WALL_TONES[way];
        const colour = b.sourceColour || !tone ? wallCol : rgb(tone);
        const sign = Math.sign(ringArea(ring));
        const neighbours = plates.filter(p=>p !== plate);
        for (let i=0;i<ring.length;i++) {
            const a = ring[i], z = ring[(i+1)%ring.length];
            const dx = z[0]-a[0], dz = z[1]-a[1], s = sign/Math.hypot(dx,dz);
            const nx = dz*s, nz = -dx*s;
            for (const face of exposedWall(a,z,minH,h,nx,nz,neighbours))
                curtain(mb,a,z,nx,nz,face,colour);
        }
        roofs.push(roofMesh(ring,holes,{...b.roofProfile,totalM:h,eavesM:h},triangulate));
    }
    // The high name faces the 108th Ave terraces on the upper diagonal
    // face. The lower street tenant retains its own sign.
    const [a,z] = plates[0].ring.slice(6,8);
    lettering?.((a[0]+z[0])/2,(a[1]+z[1])/2,Math.atan2(z[1]-a[1],a[0]-z[0]));
    return {faces:roofs.flatMap(p=>p.faces),walls:[],
        heightAt(x,z,radius=0) {
            let high = null;
            for (const roof of roofs) {
                const y = roof.heightAt(x,z,radius);
                if (y != null && (high == null || y > high)) high = y;
            }
            return high;
        }};
}
