// Former Monte Carlo, Garden Cișmigiu. See research/cismigiu-monte-carlo.md.
// The west block is the mapped one-storey building. A separate glazed
// dining room follows the curved rim of the concrete pier on the east.
import { GeoBatch, distPolyline, inPoly, mat, rng } from '../kit.js';
import { sourceRecord } from '../source-buildings.js';
import { spotWallColour } from '../wall-review.js';

const SHELL = 'w494248651', PIER = 'w753761841';
const shellRing = [[-136.1,-94.5],[-138.4,-90.6],[-142.8,-91.2],[-144.4,-86.5],[-149.8,-86.9],
    [-155,-95.1],[-160.2,-102.9],[-158.5,-107.7],[-152.8,-108.1],[-151.3,-111.2],
    [-145.9,-111.2],[-143.9,-108],[-140.2,-108.1],[-136.3,-102.3],[-138.3,-98]];
const pierRing = [[-167.9,-110.4],[-166.3,-112.9],[-164.2,-114.5],[-161.1,-115.6],[-157.8,-116.6],
    [-154.3,-117],[-150.5,-117],[-146.4,-116.7],[-143.4,-116.1],[-141.2,-119.8],[-137.4,-119.2],
    [-133.9,-118.1],[-130.7,-116.6],[-127.5,-114.9],[-124.5,-112.4],[-121.9,-108.5],[-120.4,-104.8],
    [-119.1,-100.9],[-118.7,-97.1],[-118.8,-93],[-119.6,-90.1],[-120.8,-88.2],[-126.8,-81.4],
    [-129.4,-84],[-137.5,-81.9],[-145.4,-82.2],[-154.1,-84.1],[-160.5,-84.7],[-166.3,-83.5],
    [-169.9,-89.1],[-166.7,-94.9],[-166.4,-100.3],[-168.8,-107.3]];
const frame = '#203c34', fascia = '#4c3b30', plaster = '#e2dccb';
const mix = ([x,z],[u,v],t) => [x+(u-x)*t,z+(v-z)*t];
const lift = ([x,z],y) => [x,y,z];
const same = (a,b) => JSON.stringify(a) === JSON.stringify(b);

// Called before making the generic bank. Don't substitute this scene if
// either plan, the shared shore, the entrance or the mapped use changes.
export function prepareMonteCarlo(ctx, lake, shoreY) {
    const d = ctx.data;
    if (!lake || d.id !== 'cismigiu' || ctx.skipBuildings.has(SHELL) || ctx.skipAreas.has(PIER)) return;
    const b = d.buildings.find(v => v.id === SHELL), p = d.areas.find(v => v.id === PIER);
    const path = d.ways.find(v => v.id === 'w39305748'), poi = d.pois.find(v => v.id === 'n13015029713');
    if (!b || b.k !== 'retail' || b.lv !== 1 || b.h != null || b.minH != null || b.minLv != null ||
        b.estimatedHeight != null || b.estimatedRoof || b.reviewedFloors != null || b.part || b.hasParts ||
        b.holes?.length || b.roof || b.roofTags || b.roofH != null || b.c || b.mat || b.rc || b.shop ||
        b.amenity || b.name || !same(b.poly,shellRing) || p?.man_made !== 'pier' || p.surface !== 'concrete' ||
        p.holes?.length || p.layer != null || p.access || !same(p.poly,pierRing) ||
        poi?.shop !== 'vacant' || poi.amenity || !same(path?.pts?.at(-1),b.poly[5])) return;
    // The two ends of the dry approach straddle the only edge that isn't
    // part of the lake ring. The edge beside the glass wraps past lake[0].
    const at = lake.findIndex(([x,z]) => x === p.poly[29][0] && z === p.poly[29][1]);
    const shore = [...p.poly.slice(29), ...p.poly.slice(0,29)];
    if (at < 0 || shore.some(([x,z],i) => {
        const q = lake[(at+i)%lake.length];
        return q[0] !== x || q[1] !== z;
    })) return;

    const rim = p.poly.slice(9,23);
    const contains = (x,z) => x >= -170 && x <= -118 && z >= -120 && z <= -81 && inPoly(x,z,p.poly);
    ctx.skipBuildings.add(b.id);
    ctx.skipAreas.add(p.id);
    ctx.exclude.push(p.poly);
    return {
        contains,
        // Only these 13 edges have a continuous glazed barrier. All other
        // banks retain their standard stone coping and metal guardrail.
        glazed: (x,z) => x > -143 && x < -117 && z > -121 && z < -80 && distPolyline(x,z,rim).d < .42,
        finish() {
            const batch = new GeoBatch();
            const record = sourceRecord(b,0,ctx.ground);
            entrance(ctx,batch,record,spotWallColour(b) || '#ad937a');
            const room = terrace(batch,rim,shoreY);
            const group = batch.build('cismigiu-monte-carlo', { matOverrides: {
                panes: mat('glass',{transparent:true,opacity:.31,depthWrite:false,roughness:.16,metalness:.28}),
            }});
            group.userData = { sourceId:b.id, pierId:p.id };
            ctx.add(group);
            ctx.poly(b.poly,{ source:b.id,sources:[b.id],holes:[],y0:record.bottom-30,y1:record.datum+record.height });
            ctx.poly(room,{ source:p.id,sources:[p.id],holes:[],y0:shoreY-2,y1:shoreY+3.75 });
            // The uncovered sections are still the walkable terrain. Keep
            // the approach paint above this slab in the park's path pass.
            ctx.painter.poly(p.poly,'#a0998b','slab');
        },
        clearInferredProps() {
            ctx.trees = ctx.trees.filter(t => !contains(t.x,t.z) ||
                d.trees.some(([x,z]) => x === t.x && z === t.z));
            ctx.lampPoints = ctx.lampPoints.filter(t => t.noPost || !contains(t.x,t.z) ||
                d.furniture.street_lamp.some(([x,z]) => x === t.x && z === t.z));
        },
    };
}

// Local u runs clockwise on the screen plan. Positive v is outwards.
function side(batch, a, b) {
    const length = Math.hypot(b[0]-a[0],b[1]-a[1]), X = (b[0]-a[0])/length, Z = (b[1]-a[1])/length;
    const yaw = Math.atan2(-Z,X);
    const at = (u,y,v=0) => [a[0]+X*u+Z*v,y,a[1]+Z*u-X*v];
    const box = (u,y,v,w,h,d,col,key) => batch.box(...at(u,y,v),w,h,d,col,key,yaw);
    const panel = (u,v,y,h,col,key,s=0) =>
        batch.quad(at(u,y,s),at(u,y+h,s),at(v,y+h,s),at(v,y,s),col,key);
    return {length,box,panel};
}

function entrance(ctx,batch,record,stone) {
    const {ring,datum:y,bottom,height} = record, top = y+height, r = rng(651);
    const joints = [stone,stone,'#b99e85','#99836c','#c4ad96'];
    for (let i = 0; i < ring.length; i++) {
        const {length:L,box,panel} = side(batch,ring[i],ring[(i+1)%ring.length]);
        // The path ends at vertex 5, in the centre of the double doorway.
        const lo = i === 5 ? 1.35 : 0, hi = i === 4 ? L-1.35 : L;
        const sill = i === 4 || i === 5 || i === 6 ? y+2.29 : y+.57;
        panel(0,L,bottom,y+.08-bottom,'#72695b');
        if (lo || hi < L) {
            const start = lo ? 0 : hi, end = lo || L;
            panel(start,end,y+.08,sill-y-.08,'#293536','glass');
            for (const u of lo ? [end] : [start,end]) box(u,y+.08,0,.09,sill-y,.13,frame);
            box(lo ? .16 : L-.16,y+.89,.085,.046,.39,.042,'#c6a16f','metal');
        }
        const rows = Math.round((sill-y-.08)/.17);
        const dh = (sill-y-.08)/rows;
        for (let j = 0; j < rows; j++) {
            for (let u = lo, end; u < hi; u = end) {
                end = u+r.range(.6,1.42);
                if (end > hi-.24) end = hi;
                panel(u,end,y+.08+j*dh,dh,r.pick(joints));
            }
        }
        panel(0,L,sill,top-.45-sill,'#304344','glass');
        box(L/2,sill-.04,0,L,.08,.1,frame);
        const n = Math.ceil(L/1.34);
        for (let j = 0; j < n; j++) box(j*L/n,sill,0,.082,top-.45-sill,.1,frame);
    }
    const cap = ring.map(q => mix([-148,-99],q,1.033));
    batch.prism(cap,top-.45,top-.09,plaster,'concrete',{ bottom:true,noTop:true });
    batch.prism(cap,top-.09,top,'#504c43');
    batch.box(-155.6,y+2.78,-94.7,4,.21,1.8,plaster,'concrete',-1.0);
    // Potted shrubs flank the entrance in the west approach photograph.
    // The pairs stay along the wall clear of the mapped path centre.
    for (const [i,t] of [[4,.52],[4,.65],[5,.36],[5,.49]]) {
        const [px,pz] = mix(ring[i],ring[i+1],t), x = px-.45, z = pz+.29;
        const foot = ctx.ground.heightAt(x,z)-.06;
        planter(batch,x,foot,z,1.25);
        ctx.circle(x,z,.3,.72);
    }
}

function planter(batch,x,y,z,s) {
    batch.cyl(x,y,z,.19*s,.44*s,'#955638','concrete',8,1.31);
    batch.cyl(x,y+.39*s,z,.265*s,.065*s,'#ad6546','concrete',8);
    batch.sphere(x,y+.72*s,z,.28*s,.38*s,.27*s,'#4c6434','concrete',7,4);
    batch.sphere(x+.08*s,y+1.15*s,z,.23*s,.38*s,.21*s,'#627944','concrete',7,4);
}

function terrace(batch,rim,y) {
    const origin = [-141,-97.1], arc = scale => rim.map(q => mix(origin,q,scale));
    const outline = (a,b) => [...arc(a),...arc(b).reverse()];
    const floor = y+.45, ceiling = y+3.37;
    // Concrete skirt to the lake bed, cantilevered edge and glazed room.
    batch.prism(outline(.984,.657),y-1.7,y-.08,'#6e745d','concrete',{noTop:true});
    batch.prism(outline(1,.65),y-.08,floor,'#dbd6bd','concrete',{bottom:true});
    const walls = outline(.979,.679);
    for (let i = 0; i < walls.length; i++) {
        const {length:L,box,panel} = side(batch,walls[i],walls[(i+1)%walls.length]);
        const n = Math.ceil(L/1.52);
        panel(0,L,floor,ceiling-floor,'#66837a','panes');
        for (let j = 0; j < n; j++)
            box(j*L/n,floor,0,j ? .064 : .115,ceiling-floor,.108,frame);
        for (const h of [floor,ceiling-.12]) box(L/2,h,0,L,.12,.105,frame);
        if (i >= rim.length-1) continue;
        // Unoccupied tables behind the lake glazing. Seats share the
        // table axis so they turn with the actual segments of the pier.
        const count = L > 6 ? 2 : 1;
        for (let t = 0; t < count; t++) {
            const u = (t+.5)*L/count, v = i % 3 ? -1.45 : -1.82, dark = '#513627';
            box(u,floor,v,.34,.04,.34,dark);
            box(u,floor+.04,v,.125,.69,.125,dark);
            box(u,floor+.73,v,1.02,.065,.85,'#815e45');
            for (const s of [-1,1]) {
                box(u+s*.69,floor+.42,v,.42,.055,.44,'#774932');
                for (const offset of [-.17,.17]) {
                    box(u+s*.52,floor,v+offset,.046,.42,.046,dark);
                    box(u+s*.87,floor,v+offset,.046,.97,.046,dark);
                }
                for (const h of [.7,.87]) box(u+s*.87,floor+h,v,.048,.094,.38,dark);
            }
            box(u,ceiling-.026,v,.28,.028,.28,'#aea997');
        }
    }
    for (const i of [1,4,9,12]) {
        const [x,z] = mix(origin,rim[i],.93);
        planter(batch,x,floor,z,.9);
    }
    const roof = outline(1.034,.63);
    batch.prism(roof,ceiling,ceiling+.13,plaster,'concrete',{ bottom:true,noTop:true });
    batch.prism(roof,ceiling+.13,ceiling+.33,fascia,'concrete',{noTop:true});
    batch.prism(roof,ceiling+.33,y+3.75,'#596054');
    // Short scuppers on the outer fascia, light mechanical housings above.
    for (const i of [1,4,7,10,12]) {
        const a = mix(origin,rim[i],1.034), b = mix(origin,rim[i],1.058);
        batch.rod(lift(a,ceiling+.24),lift(b,ceiling+.10),.077,frame,'metal',6);
    }
    for (const i of [3,8]) {
        const [x,z] = mix(origin,rim[i],.75);
        batch.box(x,y+3.75,z,1.08,.57,.54,'#d6d2c5');
        batch.box(x,y+3.84,z+.28,.79,.38,.04,'#5e655b');
    }
    return walls;
}
