// Schitu Măgureanu 13 seen through the garden gate. See research/schitu-court.md.
import { TorusGeometry } from '../../../vendor/three.module.min.js';
import { GeoBatch, M } from '../kit.js';
import { sourceRecord } from '../source-buildings.js';
import { spotWallColour } from '../wall-review.js';

const block = 'w170814771', court = 'w699948450';
const rings = {
    [block]: [[-214.4,165.1],[-219.1,175.5],[-210,179.5],[-208.5,176.5],[-205.3,177.6],[-192.6,172.4],[-199.5,157.4]],
    [court]: [[-197.6,155.6],[-185,149.2],[-180.1,159],[-184.5,161.2],[-183.9,162.5],[-188.1,164.7],[-188.8,163.3],[-192.7,165.3]],
};

export function prepareSchituCourt(ctx) {
    const d = ctx.data;
    if (d.id !== 'cismigiu') return;
    const rows = d.buildings.filter(b => Object.hasOwn(rings,b.id));
    if (new Set(rows.map(b => b.id)).size !== 2 || rows.length !== 2 || rows.some(b =>
        JSON.stringify(b.poly) !== JSON.stringify(rings[b.id]) || ctx.skipBuildings.has(b.id) ||
        b.k !== 'yes' || b.part || b.hasParts || b.holes?.length || b.h != null || b.lv != null ||
        b.minH != null || b.minLv != null || b.roof || b.roofTags || b.c || b.mat || b.amenity || b.shop)) return;
    const site = rows.find(b => b.id === block), former = rows.find(b => b.id === court);
    const colour = spotWallColour(site);
    if (!colour || site.estimatedHeight !== 19.1 || former.estimatedHeight != null) return;

    // The signed source still contains the old house. Its land is now
    // the open paved approach, visible between the two flanking buildings.
    (ctx.retiredSourceIds ??= new Set()).add(court);
    ctx.extras.mapBuildings = (ctx.extras.mapBuildings || d.buildings).filter(b => !ctx.retiredSourceIds.has(b.id));
    ctx.skipBuildings.add(block);
    ctx.exclude.push(site.poly,former.poly);
    return () => {
        const b = new GeoBatch(), r = sourceRecord(site,0,ctx.ground);
        const [a,end] = site.poly.slice(5), w = Math.hypot(end[0]-a[0],end[1]-a[1]);
        const dx = (end[0]-a[0])/w, dz = (end[1]-a[1])/w, yaw = Math.atan2(-dz,dx);
        const at = (u,v) => [a[0]+dx*u-dz*v,a[1]+dz*u+dx*v];
        const box = (u,v,y,width,height,depth,col,key='concrete',roll=0) => {
            const [x,z] = at(u,v);
            b.box(x,r.datum+y,z,width,height,depth,col,key,yaw,0,roll);
        };
        const charcoal = '#343637', cream = '#e7e2da', trim = '#888887', bronze = '#bd7653';
        const glass = (u,v,y,width,height) => {
            box(u,v,y,width,height,.10,'#242429');
            box(u,v+.063,y+.07,width-.14,height-.14,.045,'#607486','glass');
        };
        b.prism(site.poly,r.bottom,r.datum+1.02,'#242527','concrete',{noTop:true});
        b.prism(site.poly,r.datum+1.02,r.datum+18.76,colour);
        b.prism(site.poly,r.datum+18.76,r.datum+r.height,'#aaa69d');
        box(w/2,.28,18.74,w+.54,.32,1.12,cream);
        box(w/2,.32,19.06,w+.58,.04,1.16,trim);

        // The piers stand proud of the plaster and carry the narrow joints.
        for (const [u,width] of [[.51,1.02],[4.66,.68],[9.10,.69],[12.88,.94],[16.04,.86]]) {
            box(u,.105,1.02,width,14.6,.21,charcoal);
            for (let j=1;j<20;j++) box(u,.218,1.02+.735*j,width,.024,.022,trim);
        }
        for (const u of [2.67,10.94,14.47]) {
            const levels = u===14.47 ? 5 : 6;
            for (let i=0;i<levels;i++) {
                const y=1.07+i*3.02;
                const lower = !i;
                for (const s of [-1,1]) {
                    const x=u+s*.73;
                    glass(x,.071,y+.24,1.29,1.98);
                    if (lower) continue;
                    // Openwork guards in front of the lower glass.
                    box(x,.205,y+.24,1.31,.055,.062,bronze);
                    box(x,.205,y+.81,1.31,.055,.062,bronze);
                    for (let j=-3;j<=3;j++)
                        box(x+j*.18,.205,y+.26,.057,.58,.053,bronze,'concrete',j%2 ? .19 : -.19);
                }
                if (i>=levels-1) continue;
                box(u,.068,y+2.28,2.94,.67,.118,'#b6b0a7');
                box(u,.134,y+2.36,2.77,.52,.045,cream);
                box(u,.165,y+2.42,.92,.39,.04,colour);
            }
        }
        // Five inset loggias, plus the corner recess at the top right.
        for (const u of [5.12,8.65]) box(u,.4,1.02,.24,17.72,.8,colour);
        for (let i=1;i<=5;i++) {
            const y = 1.07+3.02*i;
            for (const u of i===5 ? [6.89,14.47] : [6.89]) {
                const width = u===6.89 ? 3.27 : 2.84;
                glass(u,.062,y+.12,width-.18,2.34);
                for (const s of [-1,1]) box(u+s*.47,.16,y+.11,.05,2.35,.045,charcoal);
                box(u,.43,y-.5,width,.62,.86,'#555962');
                box(u,.862,y-.505,width,.046,.053,trim);
                box(u,.805,y+.12,width-.04,.92,.055,'#596972','glass');
                box(u,.805,y+1.04,width,.052,.07,charcoal);
            }
        }
        // Black stone base, covered steps and a dark glazed entrance.
        box(6.88,.095,1,3.25,2.52,.17,'#292831');
        for (const u of [6.22,7.54]) glass(u,.24,1.04,1.31,2.25);
        for (let j=0;j<6;j++) box(6.88,.29+j*.26,0,3.12,1.03-j*.17,.26,'#827f79');
        box(9.78,.94,3.31,9.55,.24,1.91,cream);
        for (const u of [5.1,8.68,12.67,14.46]) box(u,1.79,-.16,.16,3.47,.16,cream);
        // The glossy screen is in front of the centre pair of windows.
        box(10.675,1.78,-.12,3.83,3.43,.09,'#191c24','glass');
        for (const y of [.02,1.13,2.16]) box(10.675,1.83,y,3.83,.082,.078,cream);
        const entrance = [at(5,0),at(12.75,0),at(12.75,1.89),at(5,1.89)];
        ctx.poly(entrance,{y0:r.bottom-1,y1:r.datum+3.55,kind:'entrance'});
        ctx.poly([at(14.38,1.71),at(14.54,1.71),at(14.54,1.87),at(14.38,1.87)],
            {y0:r.bottom-1,y1:r.datum+3.31,kind:'entrance'});
        ctx.poly(site.poly,{y0:r.bottom-30,y1:r.datum+r.height,source:block,sources:[block],holes:[]});
        ctx.painter.poly([at(-.48,0),at(-1.03,19.6),at(17.7,20),at(18,2.3),end],'#8a8680','slab');
        ctx.painter.poly(former.poly,'#8a8680','slab');
        // Parallel dark bands in the block paving run towards the gate.
        for (const u of [6.06,6.50,12.68,13.12])
            ctx.painter.line([at(u,1.85),at(u,19.54)],.2,'#575654','slab',{cap:'butt'});
        // Keep the centre open for the pedestrian camera. The two leaves
        // have their own thin collision strips inside the parcel.
        const motifs = new Map([.119,.19,.42].map(radius=>[radius,new TorusGeometry(radius,.017,4,radius>.2?16:10)]));
        for (const [l,h] of [[-.82,6.05],[10.35,17.75]]) {
            const v=19.53, y=ctx.ground.heightAt(...at((l+h)/2,v))-r.datum;
            const n=Math.ceil((h-l)/.18);
            for(let i=0;i<=n;i++) box(l+(h-l)*i/n,v,y-.06,.035,2.13,.04,'#242226');
            for(const top of [.1,1.64,1.92]) box((l+h)/2,v+.025,y+top,h-l,.055,.067,'#191b1d');
            for(const u of [l,h]) box(u,v,y-.18,.16,2.43,.17,'#282729');
            // Circular scrolls in the frieze and larger paired ornaments below.
            const scroll = (u,top,radius) => {
                const [x,z]=at(u,v+.038);
                b.add(motifs.get(radius),'concrete',M(x,r.datum+y+top,z,0,yaw),'#242226');
            };
            const count = Math.floor((h-l)/.32);
            for (let i=0;i<count;i++) scroll(l+(i+.5)*(h-l)/count,1.78,.119);
            const mid = (l+h)/2;
            for (const x of [mid-1.42,mid+1.42]) {
                scroll(x,.86,.42);
                for(const s of [-1,1]) scroll(x+s*.19,.86,.19);
            }
            ctx.poly([at(l,v-.08),at(h,v-.08),at(h,v+.08),at(l,v+.08)],
                {y0:r.bottom-2,y1:r.datum+y+2.25,kind:'fence'});
        }
        for (const shape of motifs.values()) shape.dispose();
        const group=b.build('schitu-13');
        group.userData.sourceId=block;
        ctx.add(group);
    };
}
