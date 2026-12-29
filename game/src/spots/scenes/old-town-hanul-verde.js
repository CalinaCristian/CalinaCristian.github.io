// Lower Șelari, looking south from Franceză. See research/hanul-verde.md.
import { GeoBatch, inPoly, polyBox } from '../kit.js';
import { footprintCoverage } from '../../building-parts.js';

const traces = {
    w658253592: [[76,164.1],[70.8,162.5],[70.1,164.7],[69,168.3],[74.2,169.9]],
    w658253593: [[67.7,172.5],[67.1,174.6],[70.7,175.8],[71,175],[68.3,174.1],[68.7,172.8]],
    w658253594: [[66.2,177.5],[65.5,179.7],[69.1,180.8],[69.4,180],[66.7,179.2],[67.1,177.8]],
    w658253595: [[64.6,182.5],[64,184.7],[70,185.4],[70.1,184.7],[65.2,184.2],[65.6,182.8]],
};
const pub = 'n1416623901';

export function prepareHanulVerde(ctx) {
    const d = ctx.data;
    if (d.id !== 'buc-old-town') return;
    const way = d.ways.find(w => w.id === 'w23489632' && w.k === 'pedestrian');
    const inn = d.pois.find(p => p.id === 'n6163869655');
    const venue = d.pois.find(p => p.id === pub && p.amenity === 'pub' && p.outdoor_seating === 'yes');
    const host = d.buildings.find(b => b.id === 'r19817073');
    if (!way || !inn || !inPoly(inn.x, inn.z, traces.w658253593) || !venue || !host ||
        !inPoly(venue.x, venue.z, host.poly)) return;
    const i = way.pts.findIndex(([x,z]) => x === 68.4 && z === 155);
    if (i < 0 || way.pts[i+1]?.[0] !== 56.7 || way.pts[i+1][1] !== 193.4) return;
    const rows = d.buildings.filter(b => Object.hasOwn(traces, b.id));
    if (new Set(rows.map(b => b.id)).size !== 4 || rows.some(b =>
        b.k !== 'yes' || b.part || b.hasParts || b.holes?.length || b.addr || b.shop || b.amenity ||
        b.h || b.lv || b.minH || b.minLv || b.c || b.roof || b.roofTags || b.estimatedHeight ||
        JSON.stringify(b.poly) !== JSON.stringify(traces[b.id]))) return;

    // Measure south along Șelari and east toward the pub in metres.
    const [x,z] = way.pts[i], [x1,z1] = way.pts[i+1], length = Math.hypot(x1-x,z1-z);
    const dx = (x1-x)/length, dz = (z1-z)/length;
    const point = (u,v) => [x+dx*u+dz*v, z+dz*u-dx*v];
    const court = [point(5,4.3),point(32,4.3),point(32,14.4),point(5,14.4)], box = polyBox(court);
    // Leave a new mapping of the site entirely to the source renderer.
    for (const b of d.buildings) {
        if (rows.includes(b) || !b.poly?.length) continue;
        const p = polyBox(b.poly);
        if (p.x1 < box.x0 || p.x0 > box.x1 || p.z1 < box.z0 || p.z0 > box.z1) continue;
        const { area, uncovered } = footprintCoverage(court, [b.poly]);
        if (area - uncovered > .001) return;
    }
    // Keep all records in the signed source plan. Suppress only the inferred
    // above-ground volumes, including their otherwise solid collision bodies.
    for (const b of rows) (ctx.retiredSourceIds ??= new Set()).add(b.id);
    ctx.extras.mapBuildings = (ctx.extras.mapBuildings || d.buildings).filter(b => !ctx.retiredSourceIds.has(b.id));
    return terraces => {
        // Continue the setts from Franceză to the riverside walk and all
        // the way to the pub wall. The seating area only fills part of it.
        ctx.painter.poly([point(1,4),point(40,4),point(40,17.4),point(35,16.4),
            point(11,17.95),point(5,18.2),point(1,21.5)], '#858179', 'cobble');
        for (const b of rows) ctx.painter.poly(b.poly, '#858179', 'cobble');
        if (!terraces.some(t => t.source === pub)) pubTerrace(ctx, point, Math.atan2(dx,dz));
    };
}

function pubTerrace(ctx, point, yaw) {
    const b = new GeoBatch(), base = (u,v) => ctx.ground.walkTop(...point(u,v));
    const box = (u,v,y,w,h,d,col,key='metal',tilt=0) => {
        const [x,z] = point(u,v);
        b.box(x,y,z,w,h,d,col,key,yaw,0,tilt);
    };
    // Open-sided, pale metal frame with a shallow dark fabric ridge.
    const eave = base(21,9.6)+2.58, rise = .54, half = 4.15, pitch = Math.atan2(rise,half);
    for (const s of [-1,1]) {
        const v = 9.6+s*half;
        for (const u of [12,18.5,25,31.5]) {
            const y = base(u,v);
            box(u,v,y-.03,.11,eave-y+.03,.11,'#dfddd4');
            ctx.circle(...point(u,v),.08,eave-y,{ y });
            box(u,9.6+s*half/2,eave+rise/2-.045,Math.hypot(half,rise),.09,.102,'#c6c2b7','metal',-s*pitch);
        }
        box(21.75,v,eave-.08,.14,.14,19.65,'#dedcd3');
        box(21.75,9.6+s*half/2,eave+rise/2+.046,Math.hypot(half,rise),.04,19.9,'#26262a','fabric',-s*pitch);
        box(21.75,v+s*.09,eave-.115,.045,.18,19.9,'#353338','fabric');
    }
    // Northern seating under a pale parasol, clear of the Franceză crossing.
    const [px,pz] = point(8.2,8.4), foot = base(8.2,8.4);
    b.cyl(px,foot,pz,.035,2.56,'#cbc4b1','metal',8);
    b.cyl(px,foot+2.16,pz,2.12,.46,'#e8e1cf','fabric',8,.06);
    b.cyl(px,foot+2.06,pz,2.12,.1,'#ddd4be','fabric',8);
    for (const [u,v] of [[8.2,8.4], ...[13.6,16.8,20.3,23.5,26.8,30].flatMap(u => [[u,7.35],[u,11.85]])]) {
        const y = base(u,v), wood = u < 10 ? '#e1ddce' : '#674230';
        const frame = u < 10 ? '#dcd7c6' : '#2d2523';
        const [x,z] = point(u,v);
        b.cyl(x,y,z,.22,.035,'#282421','metal',8);
        b.cyl(x,y,z,.055,.72,'#322c28','metal',8);
        box(u,v,y+.72,.73,.055,.74,wood,'wood');
        for (const s of [-1,1]) {
            for (const a of [-.18,.18]) {
                box(u+s*.51,v+a,y-.015,.035,.46,.035,frame);
                box(u+s*.86,v+a,y-.015,.035,.878,.035,frame);
            }
            box(u+s*.68,v,y+.44,.44,.045,.42,wood,'wood');
            for (const h of [.6,.765]) box(u+s*.84,v,y+h,.42,.09,.035,wood,'wood');
        }
        ctx.box(x,z,.365,.905,yaw,{prop:true,y,h:.86});
    }
    for (const u of [7.3,8.1,11.3,12.45,17.85,19.15,24.4,25.6,30.8,31.9]) {
        const v = u < 10 ? 6.1 : 5.5, [x,z] = point(u,v), y = base(u,v);
        b.cyl(x,y,z,.215,.42,'#984b33','wood',9,1.28);
        b.cyl(x,y+.365,z,.291,.072,'#ae593b','wood',9);
        b.sphere(x,y+.78,z,.355,.47,.33,'#264934','plant',7,5);
        b.sphere(x,y+1.08,z,.25,.39+.08*Math.cos(u),.26,'#355b3a','plant',7,4);
        ctx.circle(x,z,.30,1.36,{ y });
    }
    ctx.add(b.build('selari-big-ben-terrace'));
}
