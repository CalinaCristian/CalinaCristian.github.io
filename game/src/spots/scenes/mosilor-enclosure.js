import { GeoBatch } from '../kit.js';
import { sourceRecord } from '../source-buildings.js';
import { streetWall } from '../street-wall.js';

// ARCEN 3489. See research/mosilor-enclosure.md. The camera sees an
// opaque fence and empty advertising frames. No shop or wall tint is known.
const plan=[[504.1,-123.8],[511.7,-125.5],[516.4,-127.1],[514.3,-140.9],[513.7,-145.4],
    [511.7,-145.4],[511.7,-155],[510,-155.1],[505.9,-155.6],[505.8,-148.5],[505.9,-140.4],[505.7,-135]];

export function prepareMosilorEnclosure(ctx) {
    const b=ctx.data.buildings.find(v=>v.id==='w1078908519');
    if(ctx.data.id!=='buc-old-town'||!b||ctx.skipBuildings.has(b.id)||b.k!=='yes'||!b.backdrop||
        b.part||b.hasParts||b.holes?.length||b.roof||b.roofTags||b.amenity||b.shop||b.mat||b.c||
        [b.h,b.lv,b.minH,b.minLv,b.roofH,b.estimatedHeight,b.estimatedLevels,b.estimatedRoof].some(v=>v!=null)||
        b.poly.length!==plan.length||b.poly.some(([x,z],i)=>x!==plan[i][0]||z!==plan[i][1]))return;
    ctx.skipBuildings.add(b.id);
    ctx.exclude.push(b.poly);
    return ()=>{
        const batch=new GeoBatch(),steel='#555353',rim='#a8a79f';
        const {datum:y,bottom}=sourceRecord(b,0,ctx.ground);
        const side=ctx.data.ways.find(w=>w.id==='w241113068');
        if(side?.pts.at(-1)?.[0]===506.8 && side.pts.at(-1)[1]===-111.7)
            ctx.painter.poly([...b.poly.slice(0,3),[518.25,-117.1],[506.2,-115.2]],'#918e89','slab');
        const base=bottom-y;
        batch.prism(b.poly,bottom,y+4,(x,h,z,nx,ny)=>ny>.9?'#706f6a':'#999487','paint');
        for(let i=0;i<2;i++){
            const f=streetWall(batch,b.poly[i],b.poly[i+1],y,true),w=f.span;
            f.panel(w/2,base,w,4-base,.028,i?'#84817b':'#644043');
            for(let j=.09;j<w;j+=.183)f.panel(j,base,.026,4-base,.04,i?'#646562':'#4c3537');
            f.box(w/2,base,w,.49-base,.113,.127,'#888378');
            f.box(w/2,3.92,w,.095,.119,.124,steel);
            // The unoccupied panel to the east extends above the fence.
            if(i){
                for(const x of [.63,w-.63])f.box(x,base,.14,5.4-base,.25,.196,steel);
                f.box(w/2,2.65,w,3,.38,.15,rim);
                f.panel(w/2,2.76,w-.24,2.78,.399,'#95a1a5');
                for(const h of [2.67,5.55])f.box(w/2,h,w,.09,.425,.09,'#c7c4b9');
            }
        }
        ctx.poly(b.poly,{source:b.id,y0:bottom,y1:y+4});
        ctx.add(batch.build('mosilor-enclosure'));
    };
}
