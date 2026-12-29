import { crossingRails, fitsRail, uniriiRails } from '../../unirii-glass.js';
import { GeoBatch } from '../kit.js';
import { sourceRecord } from '../source-buildings.js';
import { spotWallColour } from '../wall-review.js';

const overlooks = new Set(['w1176591239','w1176591241','w1176632023','w1176632024']);

export function prepareCrossings(ctx) {
    const rows=ctx.data.buildings.filter(b=>uniriiRails.has(b.id));
    if (rows.length!==8 || new Set(rows.map(b=>b.id)).size!==8 || rows.some(b=>
        !fitsRail(b.id,b.poly,b.h,b.mat) || !b.part || b.k!=='part' || b.minH || b.minLv || b.lv ||
        b.hasParts || b.roof || b.roofTags || b.roofH || b.holes?.length || ctx.skipBuildings.has(b.id))) return;
    for(const b of rows) ctx.skipBuildings.add(b.id);
    return () => {
        const rails=rows.map(b=>{
            const { datum, bottom }=sourceRecord(b,0,ctx.ground);
            ctx.poly(b.poly,{source:b.id,y0:bottom,y1:datum+b.h});
            return {ring:b.poly,datum,low:bottom,tint:spotWallColour(b) || '#acccca'};
        });
        ctx.add(crossingRails(rails));
        // Each crossing widens into two short lookouts. The U-shaped
        // stone parapets are mapped as walls in the outer scenery area.
        const batch=new GeoBatch();
        for(const wall of ctx.data.areas){
            if(!overlooks.has(wall.id) || wall.barrier!=='wall' || Number(wall.height)!==1.4) continue;
            const poly=wall.poly, heights=poly.map(([x,z])=>ctx.ground.heightAt(x,z));
            const y=Math.max(...heights), low=Math.min(...heights)-.25;
            batch.prism(poly,low,y+1.32,'#baab9a','paint');
            batch.prism(poly,y+1.32,y+1.4,'#e1d8c6','paint');
            ctx.poly(poly,{source:wall.id,y0:low,y1:y+1.4});
        }
        for(const path of ctx.data.ways){
            if(!['w768609382','w768609384'].includes(path.id) || path.k!=='footway' ||
                path.surface!=='paving_stones' || path.pts.length!==2) continue;
            const [a,b]=path.pts, dx=b[0]-a[0], dz=b[1]-a[1], L=Math.hypot(dx,dz);
            if(L<28 || L>30) continue;
            const p=(x,z)=>[a[0]+(dx*x-dz*z)/L,a[1]+(dz*x+dx*z)/L];
            // Corners lie inside the four parapets. The wider section
            // starts 12 m from each path's first node, off the midpoint.
            // Make one continuous slab so its top never fights a second face.
            const offset=path.id==='w768609382'?0:-.12;
            const side=s=>[p(0,offset+s*1.44),p(12.3,offset+s*1.44),
                p(12.3,offset+s*3.27),p(18.35,offset+s*3.27),
                p(18.35,offset+s*1.44),p(L,offset+s*1.44)];
            const deck=[...side(-1),...side(1).reverse()];
            const y=Math.max(...deck.map(([x,z])=>ctx.ground.heightAt(x,z)))+.075;
            batch.prism(deck,y-.49,y,'#cbbfb0','paint');
            for(let x=.76;x<L;x+=.76){
                const span=x>12.3&&x<18.35?3.16:1.38, z=offset-span, t=offset+span;
                batch.flat([p(x,z),p(x+.013,z),p(x+.013,t),p(x,t)],y+.012,'#9b9185','paint');
            }
        }
        ctx.add(batch.build('unirii-crossings',{castShadow:false}));
    };
}
