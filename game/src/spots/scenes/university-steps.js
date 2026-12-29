// Toma Caragiu garage access. See research/university-steps.md.
import { GeoBatch } from '../kit.js';
import { spotWallColour } from '../wall-review.js';

const outline = [[134.7,-368.2],[138.1,-356.1],[140.2,-356.7],[142.3,-357.3],[138.9,-369.4]];
const steps = [[138.6,-358],[136.1,-366.7]];
const approach = [[137.9,-353.4],[140.9,-354.2],outline[2]];
const same = (a,b) => a?.length === b.length && b.every(([x,z],i) => a[i]?.[0] === x && a[i]?.[1] === z);
const height = 1.10; // visual estimate, not a surveyed elevation

export function prepareUniversitySteps(ctx) {
    if (ctx.data.id !== 'buc-old-town') return;
    const b = ctx.data.buildings.find(v => v.id === 'w952798546');
    if (!b || ctx.skipBuildings.has(b.id) || b.k !== 'yes' || b.part || b.hasParts || b.holes?.length ||
        b.h != null || b.lv != null || b.minH != null || b.minLv != null || b.estimatedHeight != null ||
        b.estimatedLevels != null || b.roof || b.roofTags || b.roofH != null || b.estimatedRoof || !same(b.poly,outline)) return;
    const stair = ctx.data.ways.find(w => w.id === 'w952798547');
    const entry = ctx.data.ways.find(w => w.id === 'w952798548');
    if (stair?.k !== 'steps' || !same(stair.pts,steps) ||
        entry?.k !== 'footway' || !same(entry.pts,approach)) return;
    ctx.skipBuildings.add(b.id);
    ctx.exclude.push(b.poly);

    return () => {
        const batch = new GeoBatch(), ground = ctx.ground;
        const grade = (x,z) => ground.walkTop?.(x,z) ?? ground.heightAt(x,z);
        const levels = b.poly.map(([x,z]) => grade(x,z));
        const datum = Math.max(...levels), bottom = Math.min(...levels) - .24;
        const [nw,sw,,se] = b.poly;
        const width = Math.hypot(se[0]-sw[0],se[1]-sw[1]);
        const depth = Math.hypot(nw[0]-sw[0],nw[1]-sw[1]);
        // u spans the opening. v runs into the enclosure, towards the square.
        const pt = (u,v) => sw.map((n,i) => n+(se[i]-n)*u/width+(nw[i]-n)*v/depth);
        const rect = (a,c,d,e) => [pt(a,c),pt(d,c),pt(d,e),pt(a,e)];
        // The stone apron reaches across both footpaths. The grass from
        // the backdrop otherwise shows through the landing and railings.
        const path=ctx.data.ways.find(w=>w.id==='w952798545');
        if(path?.k==='footway' && same(path.pts.slice(-2),[approach[0],[133.3,-370.3]]))
            ctx.painter.poly(rect(-3.85,-4.2,width+1.85,depth+2.1),'#9e9b93','slab');
        const wall = spotWallColour(b) || '#777a80', thickness = .24;
        const top = datum + height, far = depth - thickness;
        // Keep the south end open, including the short connecting footway.
        for (const p of [rect(0,0,thickness,far),rect(width-thickness,0,width,far),rect(0,far,width,depth)]) {
            batch.prism(p,bottom,top-.045,wall,'paint');
            batch.prism(p,top-.045,top,'#999da2','paint');
            ctx.poly(p,{ source:b.id, y0:bottom, y1:top });
        }

        // No underground level here. Use shallow nosings and a receding
        // gradient on top of the existing walk surface, never a terrain cut.
        const along = ([x,z]) => ((x-sw[0])*(nw[0]-sw[0])+(z-sw[1])*(nw[1]-sw[1]))/depth;
        const [start,end] = stair.pts.map(along);
        const count = Math.round((end-start)/.30);
        const stone = ['#74777a','#5f6366','#494e53','#363b40','#282d32','#20252a'];
        const strip = (a,c,colour) => {
            const p = rect(thickness,a,width-thickness,c).map(([x,z]) => [x,grade(x,z)+.026,z]);
            batch.quad(...p,colour,'paint');
        };
        for (let i=0; i<count; i++) {
            const a = start+(end-start)*i/count, c = start+(end-start)*(i+1)/count;
            const shade = Math.floor(i*stone.length/count);
            strip(a,a+.042,i===0?'#c2bfb6':stone[Math.max(0,shade-1)]);
            strip(a+.042,c,stone[shade]);
        }
        strip(end,far,stone.at(-1));
        // Tuck the returned rails against the inside faces, clear of both paths.
        for (const u of [thickness+.09,width-thickness-.09]) {
            const rail = (v,h) => { const [x,z]=pt(u,v); return [x,grade(x,z)+h,z]; };
            const a=rail(.38,.88), c=rail(start,.88);
            batch.rod(rail(.38,.04),a,.027,'#b4b7b9','paint');
            batch.rod(a,c,.027,'#b4b7b9','paint');
            batch.rod(c,rail(start+1.7,.035),.027,'#b4b7b9','paint');
        }
        const group = batch.build('university-steps');
        group.userData = { source:b.id, datum, height };
        ctx.add(group);
    };
}
