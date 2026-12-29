// Linden alley, exact sixteen-sided footprint. See research/fremont-alley-roof.md.
import { centroid, GeoBatch } from '../kit.js';
import { COL, polyCollider } from '../osm.js';
import { sourceRecord } from '../source-buildings.js';

const id = 'w234930210';
const ring = [[-146,-133.4],[-145.3,-134.3],[-144.3,-134.8],[-143.1,-135],[-142,-134.6],
    [-141.1,-133.9],[-140.6,-132.9],[-140.5,-131.8],[-140.8,-130.7],[-141.5,-129.8],
    [-142.5,-129.2],[-143.7,-129.1],[-144.8,-129.4],[-145.7,-130.2],[-146.2,-131.2],[-146.3,-132.3]];

export function reserveAlleyRoof(ctx) {
    if (ctx.data.id!=='fremont-troll' || ctx.skipBuildings.has(id)) return;
    const b = ctx.data.buildings.find(row=>row.id===id);
    if (!b || b.k!=='yes' || b.part || b.hasParts || b.holes?.length || b.h || b.lv || b.minLv || b.minH ||
        b.estimatedHeight || b.estimatedRoof || b.roof || b.roofH || b.roofTags || b.c || b.rc || b.mat ||
        b.name || b.shop || b.amenity || JSON.stringify(b.poly)!==JSON.stringify(ring)) return;
    ctx.skipBuildings.add(id);
    return () => {
        const { bottom, datum } = sourceRecord(b,0,ctx.ground);
        const batch = new GeoBatch(), [cx,cz] = centroid(b.poly);
        const edge = datum+2.85, top = datum+4.20;
        // Keep this site's old procedural wall tone while the wall is hidden.
        batch.prism(b.poly,bottom,edge,'#55606a','paint',{noTop:true});
        const section = (scale,y) => b.poly.map(([x,z])=>[cx+(x-cx)*scale,y,cz+(z-cz)*scale]);
        const eave = section(1,edge), inner = section(.24,datum+4.02), crown = section(.205,top);
        for (let i=0;i<b.poly.length;i++) {
            const j=(i+1)%b.poly.length;
            batch.quad(eave[i],inner[i],inner[j],eave[j],'#cec8ba','paint');
            batch.quad(inner[i],crown[i],crown[j],inner[j],'#585250','paint');
        }
        batch.flat(crown.map(([x,,z])=>[x,z]),top,'#585250','paint');
        const group=batch.build('fremont-alley-roof');
        group.userData.source=id;
        ctx.add(group);
        ctx.colliders.push({...polyCollider(b.poly,bottom-30,top),holes:[],source:id,sources:[id]});
        ctx.painter.poly(b.poly,COL.building,'none');
    };
}
