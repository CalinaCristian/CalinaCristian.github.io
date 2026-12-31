// Tineretului, on the sports centre side of the roundabout.
// See research/arcul-olympic-gate.md for the two court-side photographs.
import { GeoBatch, polyArea } from '../kit.js';
import { polyCollider } from '../osm.js';
import { replacedBuildingParts } from '../hero-parts.js';
import { sourceRecord } from '../source-buildings.js';
import { spotWallColour } from '../wall-review.js';

// OSM way, vertex count, first vertex, twice area (dm²), top, base, roof.
// The three 10 cm paths in the openings are paving, so the walker can cross them.
const survey=[
    [1480168398,16,-123.9,-145.7,19301],
    [1480168399,5,-119.3,-148.8,1395,8],
    [1480168400,5,-114.9,-153.2,1320,8],
    [1480168402,4,-112.7,-155.4,420,4],
    [1480168403,8,-123.1,-146.5,1544,4],
    [1480168404,8,-111.2,-156.9,1522,4],
    [1480168405,6,-120.7,-150.3,9988,8.5,7,'hipped'],
    [1480168406,4,-118.8,-148.8,572,12,undefined,'pyramidal'],
    [1480168407,4,-114.5,-153.2,567,12,undefined,'pyramidal'],
    [1480168408,9,-123.9,-145.7,6478,5.5,4,'hipped'],
    [1480168409,8,-115.7,-154,6471,5.5,4,'hipped'],
    [1480168410,12,-123.1,-146.5,2693,.1],
    [1480168411,14,-120.7,-150.3,6321,.1],
    [1480168412,12,-114.2,-155.5,2760,.1],
    [1480204940,4,-114.5,-153.2,1736,7,6.5]
];
const ids=survey.map(([n])=>'w'+n);
const cream='#eee7d9', lip='#f3eee4', shade='#aca193', gutter='#484849', clay='#553d39';
const p=(u,d)=>[-115.42+(u+d)*Math.SQRT1_2,-150.91+(d-u)*Math.SQRT1_2];

export function prepareOlympicGate(ctx) {
    if(ctx.data.id!=='arcul-de-triumf')return;
    const rows=ids.map(id=>ctx.data.buildings.find(b=>b.id===id));
    for (const [i,[,n,x,z,area,h,base,roof]] of survey.entries()) {
        const b=rows[i];
        if(!b || ctx.skipBuildings.has(b.id) || ctx.retiredSourceIds?.has(b.id) ||
           b.k!==(i?'part':'yes') || !!b.hasParts!==!i || !!b.part!==!!i ||
           b.h!==h || b.minH!==base || b.roof!==roof || b.roofH!==(roof?1.5:undefined) ||
           b.holes?.length || b.lv!=null || b.minLv!=null || b.c || b.mat || b.rc || b.roofTags ||
           b.estimatedHeight!=null || b.estimatedLevels!=null || b.estimatedRoof ||
           b.poly?.length!==n || b.poly[0][0]!==x || b.poly[0][1]!==z ||
           Math.round(Math.abs(polyArea(b.poly))*200)!==area)return;
    }
    if(replacedBuildingParts(ctx.data.buildings,new Set(ids)).size!==ids.length)return;
    ids.forEach(id=>ctx.skipBuildings.add(id));
    const apron=[p(-10,-9),p(10,-9),p(10,4.5),p(-10,4.5)];
    ctx.exclude.push(rows[0].poly);
    return ()=>{
        const {datum,bottom}=sourceRecord(rows[0],0,ctx.ground), batch=new GeoBatch();
        const box=(u,d,y,w,h,depth,col)=>{
            const [x,z]=p(u,d);
            batch.box(x,datum+y,z,w,h,depth,col,'concrete',Math.PI/4);
        };
        const pt=(u,d,y)=>{const [x,z]=p(u,d);return [x,datum+y,z];};
        const rod=(a,b,r,col)=>batch.rod(pt(...a),pt(...b),r,col,'concrete',6);
        ctx.painter.poly(apron,'#a49789','slab');
        for (const b of rows.slice(1)) {
            if(b.h===.1) {
                ctx.painter.poly(b.poly,'#93897f','slab');
                continue;
            }
            const lo=b.minH==null ? bottom-30 : datum+b.minH;
            ctx.colliders.push({...polyCollider(b.poly,lo,datum+b.h),source:b.id,sources:[b.id],holes:[]});
            if(b.roof==='hipped')continue;
            // A turret continues the shaft inside its pier. Start the visible
            // masonry inside the pier cap, keeping the full source collider.
            const start=b.roof ? datum+7.96 : b.minH!=null ? lo : bottom;
            batch.prism(b.poly,start,datum+b.h-(b.roofH||0),spotWallColour(b)||cream,'concrete',{bottom:b.minH!=null});
        }
        // The photo shows shallow hips with dark rolled edges and an exposed
        // plaster soffit. Shape the cornice and the roof within each OSM rise.
        function hip(u,d,y,w,l,top,cap=false) {
            const x=w/2,z=l/2,r=cap ? .02 : (w-l)/2;
            box(u,d,y-.095,w-.23,.12,l-.23,shade);
            box(u,d,y+.025,w-.12,.19,l-.12,cream);
            box(u,d,y+.215,w,.095,l,lip);
            const edge=cap ? top-.47 : y+.39;
            if(cap)box(u,d,y+.31,w-.46,edge-y-.31,l-.46,cream);
            box(u,d,edge-.093,w+.05,.094,l+.05,gutter);
            const a=pt(u-x,d-z,edge),b=pt(u+x,d-z,edge),c=pt(u+x,d+z,edge),e=pt(u-x,d+z,edge);
            const left=pt(u-r,d,top),right=pt(u+r,d,top);
            const tile=cap?'#4a4b4c':clay;
            batch.quad(a,left,right,b,tile,'roofs');
            batch.quad(c,right,left,e,tile,'roofs');
            // Split the end hips along the central ridge line. Neither
            // triangle has two coincident corners.
            batch.quad(right,c,pt(u+x,d,edge),b,tile,'roofs');
            batch.quad(left,a,pt(u-x,d,edge),e,tile,'roofs');
            if(!cap)rod([u-r,d,top],[u+r,d,top],.048,clay);
        }
        hip(0,-.28,7,8.4,6.04,8.5);
        for (const s of [-1,1]) {
            hip(s*5.87,-.23,4,7.76,4.28,5.5);
            hip(s*3.07,-.02,10.5,2.39,2.66,12,true);
            for (const f of [-1,1]) {
                // Turret vents, cap and stone sills. The two narrow lights
                // are above the gate beam, never repeated down the jambs.
                const u=s*3.07;
                box(u,f*.963-.02,9.27,.54,1,.105,'#474341');
                box(u,f*.97-.02,9.19,.67,.085,.21,lip);
                box(u+f*.81,-.02,9.27,.13,1,.59,'#474341');
                box(u+f*.82,-.02,9.19,.24,.085,.72,lip);
                const d=-.22+f*2.15;
                box(s*6.84,d-f*.53,3.56,5.55,.39,1.28,cream);
                // Blind panels flank each pedestrian opening. The stepped
                // returns remain on the opaque side of the jamb.
                for(const a of [4.68,7.91]) {
                    box(s*a,d-f*.58,-.14,1.27,3.71,1.36,cream);
                    box(s*a,d+f*.124,.41,.91,2.49,.055,'#cfc7bb');
                    box(s*a,d+f*.165,2.87,.96,.07,.14,shade);
                    box(s*a,d+f*.13,.04,1.34,.26,.18,'#beb6a7');
                    const jamb=s*(a<6?5.03:7.55);
                    box(jamb,d+f*.175,.07,.43,3.32,.24,lip);
                    box(jamb,d+f*.2,3.39,.53,.13,.31,cream);
                    box(jamb,d+f*.21,3.52,.65,.12,.39,lip);
                }
                box(s*6.29,d+f*.14,3.64,3.45,.15,.42,lip);
                // Short corbels on both faces beneath the centre beam.
                for(const pos of [.62,1.81,3.12])
                    box(s*pos,-.28+f*2.08,6.71,.16,.26,1.88,shade);
            }
            // The southwest inner return lacks a separate OSM part.
            // Close the reveal between its two sets of pilasters.
            if(s<0)box(-4.61,-.22,-.14,1.07,4.05,2.01,cream);
            box(s*8.94,-.22,-.14,1.54,4.06,4.15,cream);
            const x=s*9.33;
            rod([x,-2.5,3.97],[x,-2.5,.24],.061,gutter);
            rod([x,-2.5,.24],[x,-2.66,.11],.061,gutter);
        }
        const group=batch.build('olympic-gate');
        group.userData.source=ids[0];
        group.userData.parts=ids.slice(1);
        ctx.add(group);
        return apron;
    };
}
