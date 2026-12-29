// Alia Residence, 7 Averescu. See research/averescu.md for observed sides
// and limits. The existing solids, window lights, roofs and collisions stay.
import { GeoBatch, mat, polyArea } from '../kit.js';
import { sourceRecord } from '../source-buildings.js';
import { bucStyle } from '../buc.js';

const tower = 'w1560578722', west = 'w1560578724', east = 'w1560578723';
// The elevation runs are indexed into these three source rings. A split
// or reordered footprint needs its own review before attaching the trim.
const blocks = new Map([
    [tower,[6,-413.6,216.4]], [west,[5,-437.6,242.3]], [east,[7,-396.1,233.3]],
]);

function surveyed(b) {
    const plan = blocks.get(b.id);
    return plan && b.poly?.length === plan[0] && b.poly[0][0] === plan[1] && b.poly[0][1] === plan[2];
}

// The generic >55 m rule gives the residential tower an office curtain wall.
// Use the regular 3.2 m window bands on all three elevations.
export function averescuStyle(b) {
    return surveyed(b) ? 'interwar' : bucStyle(b);
}

export function aliaResidence(ctx) {
    const batch = new GeoBatch(), sides = [];
    for (const b of ctx.data.buildings) {
        if (!surveyed(b) || !b.lv || ctx.skipBuildings?.has(b.id)) continue;
        const {datum, profile} = sourceRecord(b, 0, ctx.ground);
        const step = profile.eavesM / b.lv;
        // In local coordinates the court lies southeast of the tower.
        // Follow the full ends of the mapped runs, including split edges
        // at the low lobby. Stop the tower balconies at its central link.
        function run(i, j, width, first, canopy = false) {
            const [x,z] = b.poly[i], [u,v] = b.poly[j];
            const length = Math.hypot(u-x, v-z), dx = (u-x)/length, dz = (v-z)/length;
            const yaw = Math.atan2(-dz, dx), sign = Math.sign(polyArea(b.poly));
            const span = length - .46;
            const part = (s, out, y, w, d, h, col, key = 'paint') =>
                batch.boxC((x+u)/2 + dx*s + dz*sign*out, datum+y, (z+v)/2 + dz*s - dx*sign*out,
                    w,h,d,col,key,yaw);
            for (let floor = first; floor <= b.lv; floor++) {
                const level = floor*step;
                part(0, width/2, level-.14, span, width+.12, .26, '#703e31');
                part(0, width+.09, level-.075, span+.03, .10, .15, '#e6e4dc');
                if (floor === b.lv) break;
                part(0, width-.05, level+.52, span, .032, 1.04, '#93afb8', 'glass');
                part(0, width-.05, level+1.065, span, .065, .055, '#94928d');
                // Metal returns at the two ends of each bank of glass.
                for (const end of [-1,1]) {
                    part(end*(span/2-.045), width-.05, level+.53, .09, .085, 1.06, '#757473');
                    part(end*(span/2-.045), (width-.05)/2, level+.51, .035, width-.12, 1.02, '#93afb8', 'glass');
                }
            }
            if (canopy) {
                part(0,1.14,step-.19,span*.58,2.42,.28,'#654637');
                part(0,2.39,step-.16,span*.58,.12,.23,'#dcdad4');
            }
            sides.push({id:b.id, i, j, first, levels:b.lv, datum, step});
        }
        if (b.id === tower) {
            run(2,3,1.55,1);
            run(4,5,1.55,1);
            run(5,0,1.35,1);
        } else if (b.id === west) {
            run(3,0,1.38,2);
            run(2,3,1.2,1);
        } else {
            run(2,5,1.32,2);
            run(5,6,1.16,2,true);
        }
    }
    if (!sides.length) return;
    const group = batch.build('alia-residence', {
        castShadow:false, matOverrides:{ glass:mat('glass', {transparent:true, opacity:.45, depthWrite:false}) },
    });
    group.userData.noFloor = true;
    group.userData.elevations = sides;
    ctx.add(group);
}
