import { spotWallColour } from '../wall-review.js';

// The survey covers specific runs of 8 m child walls. Check the live surface
// plan too. A new overlapping part can clip an edge without moving its ends.
export function oldTownWallPart(ctx,id,size,edge,points) {
    if (ctx.data.id!=='buc-old-town' || ctx.skipBuildings.has(id)) return;
    const b=ctx.data.buildings.find(b=>b.id===id);
    if (!b?.part || b.k!=='part' || b.poly.length!==size || b.holes?.length ||
        b.h!=null || b.lv!=null || b.minH!=null || b.minLv!=null || b.estimatedHeight!=null ||
        b.estimatedLevels!=null || b.roof || b.roofTags || b.estimatedRoof || b.roofH!=null) return;
    const run=points.map((_,j)=>b.poly[(edge+j)%size]);
    if (run.some(([x,z],j)=>x!==points[j][0] || z!==points[j][1])) return;
    const volume=ctx.extras.buildings.geometryCache.volumes.find(v=>v.source===id);
    if (!volume || !Number.isFinite(volume.h-volume.datum) || Math.abs(volume.h-volume.datum-8)>.001) return;
    for (let j=0;j<run.length-1;j++) {
        const spans=volume.surface?.walls?.[edge+j];
        if (!spans?.length) return;
        let t=0;
        for (const [start,end,lo,hi] of spans) {
            if (Math.abs(start-t)>.00001 || end<=start || lo>volume.datum || hi<volume.h-.001) return;
            t=end;
        }
        if (Math.abs(1-t)>.00001) return;
    }
    const colour=spotWallColour(b);
    return colour && {run,volume,colour};
}
