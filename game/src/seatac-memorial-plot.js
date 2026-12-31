// Washington Memorial Park. County aerials and LiDAR show uninterrupted
// burial lawn here. See research/seatac-memorial-plot.md.
import { rgb } from './geobuild.js';
import { Y, shadeHex } from './world-shared.js';

const id = 'w647567641';
const corners = [[-937.817,-735.027],[-937.817,-739.5835],[-942.409,-739.5835],[-942.409,-735.027]];

export function applyMemorialPlot(key, buildings, data, cellOf, grass) {
    if (key !== 'seattle-seatac') return;
    const b = buildings.find(v=>v.sourceId===id), p = b?.roofProfile;
    if (!b || b.skip || b.flags || b.minH || b.levels || b.name || b.canopy || b.reviewedHeight ||
        b.holes.length || b.style!=='house' || b.h!==4 || p?.shape!=='gabled' || p.heightSource!=='style estimate' ||
        b.ring.length!==corners.length || b.ring.some(([x,z],i)=>Math.hypot(x-corners[i][0],z-corners[i][1])>.02)) return;
    if (data.buildingAssemblies?.[b.i] || data.buildingPassages?.[b.i]?.length ||
        [data.buildingSourceTags?.[id],p.raw,p.originalOSM].some(tags=>
            Object.entries(tags || {}).some(([k,v])=>k!=='building' || v!=='yes'))) return;

    // Preserve the packed source record and the lawn already drawn below it.
    // Suppressing the estimated house before extrusion also omits its collider.
    b.skip = true;
    b.replacedBy = 'washington-memorial-park-lawn';

    // Two aerial raster cells were masked by the old house. Use exactly the
    // adjoining grass layer and elevation. Leave a changed raster untouched.
    const g = data.green;
    if (!cellOf || !grass || g?.x0!==-2219.34 || g.z0!==-1473.98 || g.cx!==3.231 || g.cz!==3.225) return;
    let row = 0, col = 0, painted = false;
    for (const n of g.rle) {
        if (n<0) { row++; col=0; painted=false; continue; }
        if (row>228) break;
        if (row===228 && col===395 && !painted && n===2) {
            const x = g.x0+col*g.cx, z = g.z0+row*g.cz, x1 = x+n*g.cx, z1 = z+g.cz;
            cellOf((x+x1)/2,(z+z1)/2).grass.flatQuad(x,z,x1,z,x1,z1,x,z1,Y.grass+.004,rgb(shadeHex(grass,.94)),.1);
            break;
        }
        col+=n;
        painted=!painted;
    }
}
