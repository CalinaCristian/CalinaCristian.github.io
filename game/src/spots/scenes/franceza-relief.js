// ARCEN 11127, views 37120 and 37122. Seven blind fields face Calea
// Victoriei. The return at the canopy is part of the same rendered wall.
import { GeoBatch } from '../kit.js';
import { streetWall } from '../street-wall.js';
import { oldTownWallPart } from './old-town-wall-part.js';
import { stucco } from './doamnei.js';

export function addFrancezaRelief(ctx) {
    const id='r2184614', parent=ctx.data.buildings.find(b=>b.id===id);
    if (!parent?.hasParts || parent.k!=='yes' || parent.poly.length!==22 || parent.holes?.length!==1 ||
        parent.h!=null || parent.lv!=null || parent.roof || parent.estimatedHeight!=null ||
        ctx.skipBuildings.has(id)) return;
    const a=oldTownWallPart(ctx,'w657430463',5,4,[[-201.5,32.6],[-203.7,41.3]]);
    const b=oldTownWallPart(ctx,'w657430464',10,9,[[-203.7,41.3],[-204.1,42.6]]);
    if (!a || !b || Math.abs(a.volume.datum-b.volume.datum)>.2) return;
    const primary=ctx.extras.buildings.geometryCache.volumes.find(v=>v.source===id);
    if (!primary || Math.abs(primary.h-primary.datum-7.2)>.001) return;
    for (const [child,i] of [[a,21],[b,20]]) {
        const [lo,hi]=child.run, [x,z]=parent.poly[i], [u,v]=parent.poly[(i+1)%22];
        if (hi[0]!==x || hi[1]!==z || lo[0]!==u || lo[1]!==v) return;
        if (primary.surface.walls[i].some(s=>s[3]>child.volume.minH+.001)) return;
    }

    const B=new GeoBatch(), base=a.volume.datum;
    for (const {run,volume,colour} of [a,b]) {
        const f=streetWall(B,run[0],run[1],base,true), w=f.span, x=w/2;
        // Align the repaired band and plinth across the 12 cm datum change.
        f.box(x,-.9,w,volume.h-base+.9,.035,.045,colour);
        f.panel(x,-.9,w,1.99,.051,(_,y)=>y<base?'#867b6f':'#a9a199');
        f.panel(x,1.09,w,.91,.051,'#a59c91');
        f.panel(x,2,w,.84,.051,'#d0cbc4');
    }

    const f=streetWall(B,a.run[0],a.run[1],base,true);
    for (let i=0;i<7;i++) {
        const x=1.61+i*1.135;
        for (const [y,h] of [[1.09,1.75],[2.91,.34],[3.33,3.29]]) {
            f.panel(x-.011,y-.024,1.002,h+.024,.064,'#897e70');
            f.box(x,y,.98,h,.093,.058,y<2?'#b0a9a0':a.colour);
        }
        // The lighter patch extends across the lower relief as well.
        f.panel(x,2,.98,.84,.102,'#ccc7bd');
    }
    f.box(3.33,1.84,6.66,.036,.136,.111,'#82776c');
    f.box(6.64,1.36,.04,.48,.136,.111,'#82776c');
    // Project the same metre-scale limewash across all the panels and the
    // two angled parts without stretching the grain on the narrow mouldings.
    const paint=B.parts.get('paint');
    for (let i=0;i<paint.n;i++){
        paint.uv[2*i]=paint.pos[3*i+2];
        paint.uv[2*i+1]=paint.pos[3*i+1];
    }
    ctx.add(B.build('franceza-relief',{castShadow:false,matOverrides:{paint:stucco(ctx)}}));
}
