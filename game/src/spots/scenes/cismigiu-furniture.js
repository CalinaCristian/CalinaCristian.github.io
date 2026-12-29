// Cișmigiu's paths have no mapped widths. Use the same width and kerb for
// the painted surface, the grass borders and the clearance of every seat.
import { alongPolyline, distPolyline, inPoly, polylineLength } from '../kit.js';
import { onGround } from '../osm.js';

export function parkPathLook(w) {
    const s = w.surface || '', width = parseFloat(w.width);
    const [fallback, c, m] = /sett|cobble/.test(s) ? [2.4, '#8a847a', 'cobble']
        : /paving|concrete/.test(s) ? [2.6, '#aaa497', 'slab']
        : /dirt|unpaved|gravel|ground/.test(s) ? [1.6, '#9c8a6c', 'dirt']
        : [3, '#696966', 'asphalt'];
    return { W: width > .5 ? width : fallback, c, m, border: m === 'dirt' ? 0 : .18 };
}

// Coordinates are the park extract's rounded OSM nodes. The extract drops
// seat counts, backrests and directions. Recover those tags only on a match.
// Checked against https://api.openstreetmap.org/api/0.6/map.json?bbox=26.0875,44.4342,26.0937,44.4395
// Rows at the junction follow w753761843 even where a different path is closer.
// Furniture exception: the three seats n11193041121–123 lie 0.37–0.80 m
// from Aleea Magnoliei's centre. Use their positions along the path and
// estimate the lateral setback. Junction rows can also move along their
// original walk. No mapped path or source furniture coordinate is edited.
const rows = [
    ['w80943966', 11193041121, [[-40.7,-31.7],[-40.7,-28.5],[-40.6,-24.9]]],
    ['w80943966', 11193041117, [[-38.9,-10.1],[-38.7,-5.4],[-38.8,-8.7],[-39.2,-11.9]]],
    ['w80943966', 11193041108, [[-36.2,3.7],[-37.5,.5],[-35.6,5.3],[-36.8,2.3]]],
    ['w267943917', 11193041094, [[-30.6,18.8],[-30.3,20],[-30.1,21.4],[-30.7,18],[-29.7,22.7],[-29.6,24.3]], 1],
    ['w753761843', 11193041100, [[-34.7,9.6],[-35.8,8.8],[-36.9,8.1]]],
    ['w753761843', 11193041103, [[-39.5,3.2],[-40.2,2.5],[-41,1.4]]],
    ['w753761843', 11193041106, [[-38.8,6.8],[-39.6,6.4]]],
    ['w753761843', 11193041112, [[-44.6,-.9],[-45.3,-1.5],[-46,-2.1],[-46.9,-2.6]]],
];
const directions = new Map([['-66.3,33.7',65],['-65,33.2',245]]); // n13563610134, n13563610206
const backless = new Set(['-264.7,-217.4','-276.3,-212.4','-272.4,-216.3']); // n2723650894/98, n2723650901

// Local x follows the bench, local z faces the walk. The same extents feed
// the placement checks and the player collider.
function box(x, z, hw, hd, angle) {
    return { x, z, hw, hd, angle, c: Math.cos(angle), s: Math.sin(angle), r: Math.hypot(hw, hd) };
}
function overlaps(a, b, gap = .04) {
    const x = b.x-a.x, z = b.z-a.z;
    if (Math.abs(x) > a.r+b.r+gap || Math.abs(z) > a.r+b.r+gap) return false;
    const c = Math.abs(a.c*b.c + a.s*b.s), s = Math.abs(a.s*b.c - a.c*b.s);
    return Math.abs(x*a.c-z*a.s) < a.hw + b.hw*c + b.hd*s + gap &&
        Math.abs(x*a.s+z*a.c) < a.hd + b.hd*c + b.hw*s + gap &&
        Math.abs(x*b.c-z*b.s) < b.hw + a.hw*c + a.hd*s + gap &&
        Math.abs(x*b.s+z*b.c) < b.hd + a.hd*c + a.hw*s + gap;
}
function pathHalf(w) {
    const { W, border } = parkPathLook(w);
    return w.k === 'steps' ? 1.2 : W/2 + border;
}
function nearBox(b,x,z,r) {
    const u = x-b.x, v = z-b.z;
    if (Math.abs(u)>b.r+r || Math.abs(v)>b.r+r) return false;
    const dx = Math.max(0,Math.abs(u*b.c-v*b.s)-b.hw), dz = Math.max(0,Math.abs(u*b.s+v*b.c)-b.hd);
    return dx*dx+dz*dz < r*r;
}
function lanes(ways) {
    const out = [];
    for (const w of ways) {
        const r = pathHalf(w);
        for (let i=1; i<w.pts.length; i++) {
            const [x,z] = w.pts[i-1], [u,v] = w.pts[i], length = Math.hypot(u-x,v-z);
            if (length > .01) out.push({...box((x+u)/2,(z+v)/2,length/2,r,Math.atan2(z-v,u-x)),
                ax:x, az:z, bx:u, bz:v, reachX:Math.abs(x-u)/2+r+.04, reachZ:Math.abs(z-v)/2+r+.04});
        }
    }
    return out;
}

export function parkFurniture(data, park) {
    const footways = data.ways.filter(w => ['footway','path','pedestrian','steps'].includes(w.k) &&
        onGround(w) && w.area !== 'yes' && !w.crossing && w.footway !== 'crossing' &&
        w.pts.length > 1 && w.pts.some(([x,z]) => inPoly(x,z,park)));
    const ways = footways.filter(w => w.k !== 'steps'), strips = lanes(footways);
    const inside = ([x,z]) => inPoly(x,z,park);
    const source = data.furniture.bench.filter(inside);
    const pending = new Map(source.map(p => [p.join(),p]));
    // Both OSM metal litter bins (n11193041116/124) already stand beyond
    // the kerb. The backdrop retains their original geometry and colliders.
    const bins = data.furniture.waste_basket.filter(inside).map(([x,z])=>box(x,z,.3,.3,0));
    const seats = [], occupied = [...bins], approaches = [];
    // The path shader joins each strip with round caps.
    const blocked = b => strips.some(l => Math.abs(l.x-b.x)<=l.reachX+b.r && Math.abs(l.z-b.z)<=l.reachZ+b.r &&
        (overlaps(l,b) || nearBox(b,l.ax,l.az,l.hd+.04) || nearBox(b,l.bx,l.bz,l.hd+.04))) ||
        occupied.some(p => overlaps(p,b));
    function add(b, way) {
        seats.push(b);
        occupied.push(b);
        // Where a bench faces a walk across a verge, leave a gap through
        // its decorative hoops. At junctions follow the row's own path.
        let reach = Infinity;
        for (const w of way ? [way] : ways) {
            const q = distPolyline(b.x,b.z,w.pts);
            if ((q.cx-b.x)*b.s + (q.cz-b.z)*b.c < .9*q.d) continue;
            reach = Math.min(reach,q.d-pathHalf(w));
        }
        if (reach > b.hd && reach < 5)
            approaches.push(box(b.x+b.s*reach/2,b.z+b.c*reach/2,b.hw,reach/2,b.angle));
    }
    const approach = (x,z,r) => approaches.some(p=>nearBox(p,x,z,r));

    function placeRow(w, points, single) {
        const length = polylineLength(w.pts);
        const projected = points.map(({p,id}) => {
            const [x,z] = p, q = distPolyline(x,z,w.pts), a = w.pts[q.i];
            const station = polylineLength(w.pts.slice(0,q.i+1)) + Math.hypot(q.cx-a[0],q.cz-a[1]);
            return { x,z,p,id,station };
        });
        // A few clusters are too closely spaced for the generic 1.8 m
        // bench. Keep every node and fit shorter slats to the actual pitch.
        for (const a of projected) {
            const pitch = Math.min(...projected.filter(b => a!==b).map(b => Math.abs(a.station-b.station)));
            a.hw = single ? .34 : Math.max(.32,Math.min(.9,(pitch-.12)/2));
        }
        // Preserve each row's order and spacing. At crossings consider
        // both verges and shift the row along its own way by the least
        // distance that clears every intersecting path and adjacent seat.
        let best, cost = Infinity;
        for (let j=0; j<=35; j++) {
            if (j*.2 > Math.sqrt(cost/points.length)+2) break;
            for (const shift of j ? [j*.2,-j*.2] : [0]) for (const side of [-1,1]) for (const pad of [0,.2,.45]) {
                const group = [];
                let sum = 0;
                for (const a of projected) {
                    const t = a.station + shift;
                    if (t < 0 || t > length) break;
                    const q = alongPolyline(w.pts,t);
                    const lateral = (a.z-q.z)*q.tx - (a.x-q.x)*q.tz;
                    const off = side*(Math.max(pathHalf(w)+.39,side*lateral)+pad);
                    const b = box(q.x-q.tz*off,q.z+q.tx*off,a.hw,.31,Math.atan2(q.tz*side,-q.tx*side));
                    sum += (b.x-a.x)**2 + (b.z-a.z)**2;
                    if (sum >= cost || blocked(b) || group.some(other=>overlaps(other,b)) || !inside([b.x,b.z])) break;
                    group.push({ ...b, source:a.p, node:a.id, way:w.id, back:!backless.has(a.p.join()) });
                }
                if (group.length === points.length) { best = group; cost = sum; }
            }
        }
        if (best) for (const b of best) { add(b,w); pending.delete(b.source.join()); }
    }
    for (const [way, first, coords, single] of rows) {
        const w = ways.find(w=>w.id===way);
        const points = coords.map((p,i)=>({p:pending.get(p.join()),id:first+i})).filter(a=>a.p);
        if (w && points.length) placeRow(w,points,single);
    }
    for (const [key,p] of pending) {
        const [x,z] = p;
        let closest, way;
        for (const w of ways) {
            const q = distPolyline(x,z,w.pts);
            if (!closest || q.d<closest.d) { closest=q; way=w; }
        }
        const angle = directions.has(key) ? (180-directions.get(key))*Math.PI/180 : Math.atan2(closest.cx-x,closest.cz-z);
        const b = box(x,z,.9,.31,angle);
        if (!blocked(b)) { add({...b,source:p,back:!backless.has(key)}, way); pending.delete(key); }
        else placeRow(way,[{p}],false);
    }
    function extra(x,z,angle,kind) {
        const b = box(x,z,.9,.31,angle);
        if (!inside([x,z]) || blocked(b)) return;
        add({...b,kind,back:true});
    }
    return {
        seats, bins, ways, extra,
        // Keep unrelated furniture and all source arrays intact.
        backdrop: {...data, furniture:{...data.furniture,bench:data.furniture.bench.filter(p=>!inside(p))}},
        near(x,z,r) { return occupied.some(p=>nearBox(p,x,z,r)); },
        blockedPost(x,z) { return blocked(box(x,z,.16,.16,0)) || approach(x,z,.16); },
        blockedHoop(x,z) { return this.near(x,z,.56) || approach(x,z,.56); },
        blockedTree(t, spectators) {
            // A conifer's bottom tier crosses head height. Include its
            // 2.6 m radius, up to 6% vertex jitter and instance scale.
            const r = t.kind==='con' ? 2.76*(t.s || 1) : .65;
            return this.near(t.x,t.z,r) || approach(t.x,t.z,.3) ||
                Math.hypot(t.x-spectators.x,t.z-spectators.z) < spectators.r+.25+r;
        },
        summary: { mapped:seats.length, unresolved:[...pending.values()], bins:bins.length },
    };
}

// Painted wooden slats and dark iron frames, as in the garden photograph
// https://commons.wikimedia.org/wiki/File:2017_Cismigiu,_banci_(2).jpg
export function drawParkSeats(ctx, batch, seats) {
    for (const {x,z,c,s,angle,hw,hd,back} of seats) {
        const y = ctx.streetGround.heightAt(x,z), wood = '#32694d', iron = '#232e2a';
        const place = (u,v,h,w,d,t,colour,key) => batch.box(x+c*u+s*v,y+h,z-s*u+c*v,w,t,d,colour,key,angle);
        for (const v of [-.14,0,.14]) place(0,v,.425,hw*2,.115,.045,wood,'wood');
        if (back) for (const h of [.58,.76]) place(0,-.23,h,hw*2,.05,.13,wood,'wood');
        for (const side of [-1,1]) {
            const u = side*(hw-.05);
            for (const v of [-.21,.16]) {
                const base = Math.min(0,ctx.streetGround.heightAt(x+c*u+s*v,z-s*u+c*v)-y);
                place(u,v,base,.055,.055,(back ? (v<0 ? .89 : .65) : .43)-base,iron,'metal');
            }
            place(u,0,.38,.07,.48,.05,iron,'metal');
            if (back) place(u,-.025,.64,.06,.46,.045,iron,'metal');
        }
        ctx.box(x,z,hw,hd,angle,{prop:true,h:back ? .89 : .47});
    }
}
