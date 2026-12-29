// Piața Constituției and approaches. Way order, one-way directions and lane
// counts checked against the OSM ways below. The two right turns follow
// turn:lanes on w666682371 and w666740247. The square runs counterclockwise.
// Counts, speeds and the interpolation within junctions are scene estimates.
import { alongPolyline, offsetPolyline, polylineLength } from '../kit.js';
import { roadLanes } from '../roads.js';

const north = [1138494723,666682369,666682370];
const south = [1138494722,666686367];
const routes = [
    // way chain, lane (0 = through, -1 = left, 1 = right), cars, m/s
    [[666682371,302796109,...north], 0,3,11],
    [[12473230,...south,666686368,666686369,666686370], 0,3,10],
    [[666682371,23491122,4276104], 1,4,10],
    [[153967344,906676182,666740247,...north], 1,4,10],
    [[23490608], 0,3,12],
    [[23490613,305923043], 0,3,12],
    [[23491122,906676182,666740247,666740246,...south,858544663], -1,2,7,true],
];

// Join offset lane centres across the intersection or taper. Leave all
// intermediate source vertices intact outside the transition. Limit the
// trims to less than half of each leg for the two short median crossings.
function join(a,b) {
    const A = a.pts.at(-1), B = b.pts[0];
    let corner = [(A[0]+B[0])/2,(A[1]+B[1])/2];
    if (Math.hypot(A[0]-B[0],A[1]-B[1]) < .4) {
        a.pts[a.pts.length-1] = b.pts[0] = corner;
        return;
    }
    const trim = (pts,d) => {
        const {x,z} = alongPolyline(pts,d);
        let s = 0;
        while (pts.length>1) {
            const h = Math.hypot(pts[1][0]-pts[0][0],pts[1][1]-pts[0][1]);
            if (s+h>d) break;
            s += h; pts.shift();
        }
        pts[0] = [x,z];
        return pts[0];
    };
    const p = trim(a.pts.reverse(),a.trim), q = trim(b.pts,b.trim);
    a.pts.reverse();
    // The control point for a sharp turn is the intersection of the
    // lane tangents. On a straight taper just blend the two offsets.
    const dx=A[0]-p[0], dz=A[1]-p[1], ex=q[0]-B[0], ez=q[1]-B[1];
    const det=dx*ez-dz*ex;
    if (Math.abs(det)>.4*Math.hypot(dx,dz)*Math.hypot(ex,ez)) {
        const t=((q[0]-p[0])*ez-(q[1]-p[1])*ex)/det;
        corner = [p[0]+t*dx,p[1]+t*dz];
    }
    a.link = [];
    for (let i=1; i<8; i++) {
        const t=i/8, u=1-t;
        a.link.push(corner.map((v,k)=>u*u*p[k]+2*t*u*v+t*t*q[k]));
    }
}

export function palaceTrafficLanes(data) {
    const byId = new Map(data.ways.map(w=>[w.id,w])), lanes = [];
    for (const [ids,side,n,speed,loop] of routes) {
        const parts = [];
        let last;
        for (const id of ids) {
            const w = byId.get('w'+id);
            if (w?.oneway !== 'yes') break;
            // Westbound Unirii joins the square at an intermediate node of
            // w906676182. Never bridge a gap between disconnected ways.
            const first = last ? w.pts.findIndex(([x,z])=>x===last[0] && z===last[1]) : 0;
            if (first<0 || first>=w.pts.length-1) break;
            const choices = roadLanes(w);
            const lane = side<0 ? choices[0] : side>0 ? choices.at(-1) : choices[Math.floor(choices.length/2)];
            const pts = offsetPolyline(w.pts.slice(first),lane.off);
            parts.push({pts,trim:Math.min(10,polylineLength(pts)*.44),link:[]});
            last = w.pts.at(-1);
        }
        if (parts.length!==ids.length) continue;
        if (loop) {
            const [x,z]=byId.get('w'+ids[0]).pts[0];
            if (last[0]!==x || last[1]!==z) continue;
        }
        for (let i=1; i<parts.length; i++) join(parts[i-1],parts[i]);
        if (loop) join(parts.at(-1),parts[0]);
        const pts = [];
        for (const p of parts.flatMap(p=>[...p.pts,...p.link])) {
            const prev=pts.at(-1);
            if (!prev || Math.hypot(p[0]-prev[0],p[1]-prev[1])>.2) pts.push(p);
        }
        if (loop && pts.at(-1)!==pts[0]) pts.push(pts[0]);
        lanes.push({pts,n,speed});
    }
    return lanes;
}
