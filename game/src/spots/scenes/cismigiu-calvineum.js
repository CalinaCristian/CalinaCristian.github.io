// Luterană 15B, rear chapel. Orientation, survey and limits in research/cismigiu-streets.md.
import { GeoBatch } from '../kit.js';
import { sourceRecord } from '../source-buildings.js';
import { spotWallColour } from '../wall-review.js';

const ID = 'w465801006';
const ring = [[.1,-519.3],[17,-523.8],[21.3,-507.8],[4.4,-503.3]];

export function prepareCalvineum(ctx) {
    if (ctx.data.id !== 'cismigiu' || ctx.skipBuildings.has(ID)) return;
    const lot = ctx.data.buildings.find(b => b.id === ID);
    if (!lot || !lot.backdrop || lot.k !== 'yes' || lot.h != null || lot.lv != null ||
        lot.minH != null || lot.minLv != null || lot.part || lot.hasParts || lot.holes?.length ||
        lot.roof || lot.roofH != null || lot.roofTags || lot.mat || lot.c || lot.shop || lot.amenity ||
        lot.estimatedHeight !== 6 || lot.reviewedFloors !== 2 || lot.estimatedRoof !== 'hipped' ||
        JSON.stringify(lot.poly) !== JSON.stringify(ring)) return;
    const colour = spotWallColour(lot);
    if (!colour) return;
    ctx.skipBuildings.add(ID);
    ctx.exclude.push(lot.poly);
    return () => {
        const { datum, bottom } = sourceRecord(lot, 0, ctx.ground);
        const batch = new GeoBatch();
        // The fold runs from the SW to the NE corner. Keep both triangular
        // planes inside the survey envelope, including the sheet-metal edging.
        const top = datum + lot.estimatedHeight;
        const heights = [datum + 3.95, top, datum + 3.35, top];
        const edge = (i, y) => [lot.poly[i][0], y, lot.poly[i][1]];
        const corners = heights.map((y,i) => edge(i,y));
        for (let i=0; i<4; i++) {
            const j=(i+1)%4;
            const band = (a,b,c,d,tone,key) => batch.quad(edge(i,a),edge(i,b),edge(j,c),edge(j,d),tone,key);
            band(bottom,datum+.52,datum+.52,bottom,'#998b79');
            band(datum+.52,heights[i]-.15,heights[j]-.15,datum+.52,colour);
            band(heights[i]-.15,heights[i],heights[j],heights[j]-.15,'#426e69','metal');
        }
        sheet(batch,corners[0],corners[3],corners[1]);
        sheet(batch,corners[2],corners[1],corners[3]);
        court(batch,lot.poly[2],lot.poly[1],datum,heights[2]-datum,top-datum);
        const model=batch.build('cismigiu-calvineum');
        model.userData.sourceId=ID;
        ctx.add(model);
        ctx.poly(lot.poly,{ source:ID, sources:[ID], holes:[], y0:bottom-30, y1:top });
    };
}

// Metered seams are strips in the roof surface, not a second coplanar mesh.
function sheet(batch, low, end, far) {
    const lerp = (a,t) => a.map((v,i) => v + (end[i]-v)*t);
    const strip = (a,b,colour) => batch.quad(lerp(low,a),lerp(low,b),lerp(far,b),lerp(far,a),colour,'metal');
    for (let i=0; i<26; i++) {
        strip(i/26,(i+.94)/26,['#74a596','#79a99d','#6fa298'][i%3]);
        strip((i+.94)/26,(i+1)/26,'#446c65');
    }
}

function court(batch,[x,z],[nx,nz],datum,low,high) {
    // Looking west from the shared entrance, the low south corner is on the left.
    const w=Math.hypot(nx-x,nz-z), ux=(nx-x)/w, uz=(nz-z)/w;
    const p=(s,y,d) => [x+s*ux-d*uz,datum+y,z+s*uz+d*ux];
    function trim(a,b,y,h,d,colour) {
        const [u,v,r]=p((a+b)/2,y,d/2-.008);
        batch.box(u,v,r,b-a,h,d,colour,'concrete',Math.atan2(-uz,ux));
    }
    // The two ranks of glass brick share the same eight columns. Recess
    // the tinted centres into a light rim, leaving the mortar bed visible.
    function blocks(y,rows) {
        const step=.22;
        trim(5.03,5.13+8*step,y-.05,rows*step+.1,.045,'#cfcdc1');
        for (let row=0; row<rows; row++) for (let col=0; col<8; col++) {
            const a=5.08+col*step, b=y+row*step;
            const square=(i,d) => [p(a+i,b+i,d),p(a+step-i,b+i,d),
                p(a+step-i,b+step-i,d),p(a+i,b+step-i,d)];
            const outer=square(.009,.071), inset=square(.036,.053);
            batch.quad(...inset,['#657879','#798d8b','#718283'][(col+row*row)%3],'glass');
            for (let k=0; k<4; k++) {
                const j=(k+1)%4;
                batch.quad(outer[k],outer[j],inset[j],inset[k],k<2?'#bfc8bd':'#536667','glass');
            }
        }
    }
    blocks(.59,10);
    blocks(3.19,3);
    trim(4.12,8.28,2.89,.14,.19,'#f3e4c9');
    trim(4.12,8.28,3.03,.055,.21,'#b79872');
    const eave = s => low+(high-low)*s/w;
    batch.quad(p(0,eave(0)-.92,.025),p(5,eave(5)-.55,.025),
        p(5,eave(5)-.15,.025),p(0,eave(0)-.15,.025),'#eee9de');
    batch.cyl(...p(.19,0,.13),.103,eave(.19)-.1,'#8b756d','metal',9);
    for (const h of [.16,.45,1.98]) batch.cyl(...p(.19,h,.13),.112,.04,'#63534b','metal',9);
}
