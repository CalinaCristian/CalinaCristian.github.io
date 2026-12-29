// Source-connected paint stations and convex footprint operations. These do not
// move source nodes, change widths, or infer connections between nearby roads.
export const markingArea = p => Math.abs(p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+a[0]*b[1]-b[0]*a[1];},0))/2;
const signedArea = p => p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+a[0]*b[1]-b[0]*a[1];},0)/2;
const clean = p => p.filter((a,i)=>{const b=p[(i+p.length-1)%p.length];return Math.hypot(a[0]-b[0],a[1]-b[1])>1e-9;});

export function clipMarkingHalfPlane(poly, distance) {
    const out=[];
    for(let i=0;i<poly.length;i++){
        const p=poly[i],q=poly[(i+1)%poly.length],a=distance(p),b=distance(q),pin=a>=-1e-10,qin=b>=-1e-10;
        if(pin)out.push(p);
        if(pin!==qin){const t=a/(a-b);out.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]);}
    }
    const result=clean(out);return result.length>=3&&markingArea(result)>1e-10?result:[];
}

export function clipMarkingConvex(poly, boundary, inset=0) {
    const sign=Math.sign(signedArea(boundary));if(!sign)return [];
    let result=poly;
    for(let i=0;i<boundary.length&&result.length;i++){
        const a=boundary[i],b=boundary[(i+1)%boundary.length],dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);
        if(L<1e-10)continue;
        result=clipMarkingHalfPlane(result,p=>sign*(dx*(p[1]-a[1])-dz*(p[0]-a[0]))-inset*L);
    }
    return result;
}

export function subtractMarkingConvex(poly, boundary) {
    const sign=Math.sign(signedArea(boundary));if(!sign)return [poly];
    const outside=[];let inside=poly;
    for(let i=0;i<boundary.length&&inside.length;i++){
        const a=boundary[i],b=boundary[(i+1)%boundary.length],distance=p=>sign*((b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]));
        const fragment=clipMarkingHalfPlane(inside,p=>-distance(p));if(fragment.length)outside.push(fragment);
        inside=clipMarkingHalfPlane(inside,distance);
    }
    return outside;
}

// Return the part satisfying an affine height inequality. Non-affine pad or
// endpoint-clamped profiles are explicit: the caller retains its prior policy.
export function clipAffineMarkingRange(poly, value, low, high) {
    if(!poly.length)return [];
    const p=poly[0];let q,r,det=0;
    for(let i=1;i<poly.length-1;i++){q=poly[i];r=poly[i+1];det=(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);if(Math.abs(det)>1e-10)break;}
    if(Math.abs(det)<=1e-10)return [];
    const vp=value(p),vq=value(q),vr=value(r),ax=((vq-vp)*(r[1]-p[1])-(vr-vp)*(q[1]-p[1]))/det,az=((q[0]-p[0])*(vr-vp)-(r[0]-p[0])*(vq-vp))/det;
    const plane=a=>vp+ax*(a[0]-p[0])+az*(a[1]-p[1]);
    const samples=[...poly,poly.reduce((s,a)=>[s[0]+a[0]/poly.length,s[1]+a[1]/poly.length],[0,0])];
    for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length];for(const t of [.25,.5,.75])samples.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);}
    if(samples.some(a=>!Number.isFinite(value(a))||Math.abs(value(a)-plane(a))>1e-8))return null;
    return clipMarkingHalfPlane(clipMarkingHalfPlane(poly,a=>plane(a)-low),a=>high-plane(a));
}

// At a bevel pad, the tapered deck starts at the retracted corner with the node's full width.
// Limit a stripe by the actual rim between these corners, including the constant width at each mouth.
export function deckPaintRim(e, polygon, side) {
    const a = polygon[side > 0 ? 0 : 3], b = polygon[side > 0 ? 1 : 2];
    const station = p => (p[0] - e.a.x) * e.dirx + (p[1] - e.a.z) * e.dirz;
    const width = p => side * ((p[0] - e.a.x) * e.nx + (p[1] - e.a.z) * e.nz);
    const start = station(a), length = station(b) - start, wa = width(a), wb = width(b);
    return s => length > 1e-6 ? wa + (wb - wa) * Math.max(0, Math.min(1, (s - start) / length)) : Math.min(wa, wb);
}

// Three one-way decks can share a merge/split pad. Keep only an unambiguous continuation of the same
// carriageway. A slip road may carry the main name too, so compare the actual in/out headings at the fork.
export function bridgeMarkingForks(nodes) {
    const through = new Map();
    const dot = (e, f) => e.dirx * f.dirx + e.dirz * f.dirz;
    for (const n of nodes) {
        if (!n.pad || n.edges.length !== 3 || n.drivewayPass || n.hasLight || n.stop || n.giveWay || n.crossing || n.zebra || !(n.y > .3)) continue;
        if (!n.edges.every(e => e.bridge && e.oneway && !e.virtual && !e.unpaved && !e.tunnel && !e.junctionInterior &&
            !e.sharedLane && !e.lanesB && e.layer === n.edges[0].layer)) continue;
        const incoming = n.edges.filter(e => e.b === n), outgoing = n.edges.filter(e => e.a === n);
        const pairs = [];
        for (const e of incoming) for (const f of outgoing) {
            if (!e.name || e.name === 'Ramp' || e.name !== f.name || e.type !== f.type || e.lanesF < 2 || e.lanesF !== f.lanesF) continue;
            if (dot(e, f) > .98) pairs.push({ pair: [e, f], score: dot(e, f) });
        }
        pairs.sort((a, b) => b.score - a.score);
        if (!pairs.length || (pairs[1] && pairs[0].score - pairs[1].score < .01)) continue;
        const pair = pairs[0].pair, branch = n.edges.find(e => !pair.includes(e));
        if (pair.some(e => dot(e, branch) < .85)) continue;
        through.set(n, pair);
    }
    return through;
}

// The bridge tag often starts *after* the split, or ends on just one
// incoming arm. Three connected, paved one-way legs turning the same way
// form a fork at grade too. Never infer one from mere proximity.
export function approachMarkingForks(nodes) {
    const forks = new Map(), outside = new Map();
    const dot = (e, f) => e.dirx * f.dirx + e.dirz * f.dirz;
    for (const n of nodes) {
        if (!n.pad || n.edges.length !== 3 || n.drivewayPass || n.hasLight || n.stop || n.giveWay || n.crossing || n.zebra || !(Math.abs(n.y) <= .3)) continue;
        if (!n.edges.every(e => e.oneway && !e.virtual && !e.unpaved && !e.tunnel && !e.junctionInterior && !e.roundabout &&
            !e.sharedLane && !e.lanesB && !e.contraflowBus && /^(?:motorway|trunk|primary|secondary|tertiary)(?:_link)?$/.test(e.type))) continue;
        const incoming = n.edges.filter(e => e.b === n), outgoing = n.edges.filter(e => e.a === n);
        if (!incoming.length || !outgoing.length) continue;
        const split = incoming.length === 1, stem = split ? incoming[0] : outgoing[0];
        const [straight, branch] = (split ? outgoing : incoming).sort((a, b) => dot(stem, b) - dot(stem, a));
        if (dot(stem, straight) < .96 || dot(stem, branch) < .8 || dot(straight, branch) < .8) continue;
        const inner = Math.sign((straight.nx * branch.dirx + straight.nz * branch.dirz) * (split ? 1 : -1));
        if (!inner) continue;
        const pair = split ? [stem, straight] : [straight, stem];
        forks.set(n, pair);
        // Connect only the outside shoulder of an aligned, equal-width join.
        // The opposite side opens into the new lanes, and dashes keep their
        // usual junction setback where the mapped lane layout changes.
        const width = e => inner > 0 ? e.wL : e.wR;
        if (dot(stem, straight) > .995 && Math.abs(width(stem) - width(straight)) < .05 &&
            !pair.some(e => e.taperL || e.taperR || e.busLane)) outside.set(n, { pair, side: -inner });
    }
    return { forks, outside };
}

// The inside solid edges only begin where the two decks physically separate. A point test at each
// metre missed the joins between short sections of the opposite arm, drawing isolated white scraps.
// Use the actual tapered asphalt polygons on both arms and keep the same divider priority throughout.
export function bridgeForkLimits(through, ribPoly, yAlong, retract) {
    const limits = new Map(), main = new Map();
    for (const [n, pair] of through) {
        const branch = n.edges.find(e => !pair.includes(e)), forward = branch.a === n;
        const atGrade = Math.abs(n.y) <= .3;
        const trunk = pair[forward ? 1 : 0], sign = forward ? 1 : -1;
        const side = Math.sign((trunk.nx * branch.dirx + trunk.nz * branch.dirz) * sign);
        if (!side) continue;
        const arm = (first, inner) => {
            const parts = [];
            // Basarab's long station fork shares 65 m of pavement. Stop at a real junction or a turn.
            for (let e = first, s = 0; s < 90;) {
                parts.push({ e, s });
                s += e.len;
                const end = forward ? e.b : e.a;
                if (end.edges.length !== 2 || end.hasLight || end.stop || end.giveWay || end.crossing || end.zebra) break;
                const f = end.edges.find(q => q !== e);
                if (!f || f.virtual || !f.oneway || f.unpaved || f.tunnel || f.junctionInterior || f.sharedLane || f.contraflowBus ||
                    (!atGrade && (!f.bridge || f.layer !== e.layer)) ||
                    (forward ? f.a : f.b) !== end || first.dirx * f.dirx + first.dirz * f.dirz < .75) break;
                e = f;
            }
            return { parts, inner, until: retract(first, n) };
        };
        const a = arm(trunk, side), b = arm(branch, -side);
        const distance = ({ e, s }, [x, z]) => {
            const origin = forward ? e.a : e.b;
            return s + sign * ((x - origin.x) * e.dirx + (z - origin.z) * e.dirz);
        };
        for (const left of a.parts) for (const right of b.parts) {
            const e = left.e, f = right.e;
            const overlap = clipMarkingConvex(ribPoly.get(e), ribPoly.get(f));
            if (!overlap.length) continue;
            const diff = p => yAlong(e, ...p) - yAlong(f, ...p);
            // A rising approach is still open where the ramp has no barrier.
            // Match the 60 cm threshold used at the foot of the guardrail.
            const dy = atGrade ? .6 : .15;
            let level = clipAffineMarkingRange(overlap, diff, -dy, dy);
            if (!level) {
                level = overlap.filter(p => Math.abs(diff(p)) <= dy);
                // A curved rise reaches guardrail height partway along a
                // segment. Stopping at its last low vertex can leave a hook.
                if (atGrade) for (let i = 0; i < overlap.length; i++) {
                    let a = overlap[i], b = overlap[(i + 1) % overlap.length];
                    if ((Math.abs(diff(a)) <= dy) === (Math.abs(diff(b)) <= dy)) continue;
                    if (Math.abs(diff(a)) > dy) [a, b] = [b, a];
                    for (let k = 0; k < 10; k++) {
                        const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
                        if (Math.abs(diff(m)) <= dy) a = m; else b = m;
                    }
                    level.push(a);
                }
            }
            if (!level.length) continue;
            for (const p of level) {
                a.until = Math.max(a.until, distance(left, p));
                b.until = Math.max(b.until, distance(right, p));
            }
            if (!main.has(e)) main.set(e, new Set());
            main.get(e).add(f);
        }
        for (const { parts, inner, until } of [a, b]) for (const { e, s } of parts) {
            if (s >= until) break;
            if (!limits.has(e)) limits.set(e, []);
            limits.get(e).push({ side: inner, forward, length: until - s });
        }
    }
    return {
        priority: (e, f) => main.get(e)?.has(f) ? 1 : main.get(f)?.has(e) ? -1 : 0,
        open(e, x, z) {
            const cuts = limits.get(e);
            if (!cuts) return false;
            const dx = x - e.a.x, dz = z - e.a.z, s = dx * e.dirx + dz * e.dirz;
            const side = Math.sign(dx * e.nx + dz * e.nz);
            return cuts.some(c => side === c.side && (c.forward ? s : e.len - s) < c.length);
        },
    };
}

export function buildMarkingStations(edges, sourceId=e=>e.access?.sourceId, bridgeThrough = null) {
    const selected=new Set(edges.filter(e=>!e.virtual)),next=new Map(),stations=new Map();
    const count=(e,d)=>[d>0?e.lanesF:e.lanesB,d>0?e.lanesB:e.lanesF,d>0?e.wR:e.wL,d>0?e.wL:e.wR,e.laneW,e.median,(e.laneCenterShiftM||0)*d];
    const at=(e,n)=>{
        // Use the same through pair the renderer allows to carry paint across
        // a driveway or a bevel pad. Never follow the driveway branch.
        if(n.hasLight||n.crossing||n.zebra||n.stop||n.giveWay)return null;
        const pair=n.drivewayPass?.through||bridgeThrough?.get(n);
        if(n.pad&&!n.passPad&&!pair)return null;
        const es=pair||n.edges.filter(f=>selected.has(f));
        if(es.length!==2||!es.includes(e))return null;
        const f=es.find(f=>f!==e),key=sourceId(e);
        if(!f||!selected.has(f)||!key||!sourceId(f)||e.type!==f.type||!!e.oneway!==!!f.oneway||!!e.bridge!==!!f.bridge||!!e.tunnel!==!!f.tunnel)return null;
        // Layer ranks crossings, not a step at a shared elevated node on the same continuous deck.
        if((e.layer||0)!==(f.layer||0)&&!(e.bridge&&n.edges.length===2&&n.y>.3&&e.name&&e.name===f.name))return null;
        if(e.unpaved||f.unpaved||e.junctionInterior||f.junctionInterior||e.sharedLane||f.sharedLane)return null;
        const de=e.b===n?1:-1,df=f.a===n?1:-1;
        if(e.oneway&&de!==df)return null;
        // An OSM way often ends at a change of tags. Only carry the spacing
        // across a split on the same named, aligned road at this shared node.
        if(key!==sourceId(f)&&(!e.name||e.name!==f.name||e.name==='Ramp'||
            !(de*df*(e.dirx*f.dirx+e.dirz*f.dirz)>=0.9)))return null;
        const a=count(e,de),b=count(f,df);
        if(!a.every(Number.isFinite)||!b.every(Number.isFinite))return null;
        if(a[0]!==b[0]||a[1]!==b[1]){
            // Keep an existing divider's phase through a lane gain/drop only
            // when its actual lateral station agrees, in the same travel frame.
            const shared=(index,side)=>{
                for(let i=1;i<a[index];i++){
                    const j=(side*(a[6]-b[6])+(a[5]-b[5])/2+a[4]*i)/b[4];
                    if(j>.5&&j<b[index]-.5&&Math.abs(j-Math.round(j))<1e-6)return true;
                }
                return false;
            };
            if(!shared(0,1)&&!shared(1,-1))return null;
        }
        return f;
    };
    for(const e of selected)next.set(e,[at(e,e.a),at(e,e.b)]);
    for(const seed of [...selected].sort((a,b)=>a.id-b.id)){
        if(stations.has(seed))continue;
        const component=[],todo=[seed],seen=new Set();
        while(todo.length){const e=todo.pop();if(seen.has(e))continue;seen.add(e);component.push(e);for(const f of next.get(e))if(f&&!seen.has(f))todo.push(f);}
        const ends=component.flatMap(e=>[e.a,e.b].filter((n,i)=>!next.get(e)[i]).map(n=>({e,n})));
        const first=ends.sort((a,b)=>a.n.id-b.n.id||a.e.id-b.e.id)[0]||{e:component.sort((a,b)=>a.id-b.id)[0],n:component[0].a};
        let e=first.e,n=first.n,s=0;
        while(e&&!stations.has(e)){
            const forward=e.a===n;stations.set(e,{offset:s+(forward?0:e.len),direction:forward?1:-1});s+=e.len;
            const end=forward?e.b:e.a,f=next.get(e)[forward?1:0];n=end;e=f;
        }
    }
    return stations;
}

// A square-cut dash at a bend leaves a wedge of bare asphalt on the outside
// and overlaps the next dash on the inside. At a plain, equal-width join the
// asphalt's mitred cross-section gives both legs the same end for each stripe.
// Leave controlled junctions, bevels and asymmetric tapers to their own rules.
export function markingJoinNormal(e, n, right, left, width) {
    if (n.pad || n.edges.length !== 2 || n.hasLight || n.crossing || n.zebra || n.stop || n.giveWay) return null;
    const f = n.edges[0] === e ? n.edges[1] : n.edges[0];
    if (f.virtual || f.unpaved || f.junctionInterior || e.taperL || e.taperR || f.taperL || f.taperR) return null;
    const side = (e.a === n) === (f.a === n) ? -1 : 1;
    const wr = width(e, 1), wl = width(e, -1);
    if (Math.abs(wr - width(f, side)) > 1e-6 || Math.abs(wl - width(f, -side)) > 1e-6) return null;
    return [(right[0] - left[0]) / (wr + wl), (right[1] - left[1]) / (wr + wl)];
}

// Interpolate the whole stripe, including short pieces that would fold over
// if just their last vertex were pushed out to the corner.
export function markingPoint(e, s, off, start, end) {
    const t = s / e.len;
    const nx = (start?.[0] ?? e.nx) * (1 - t) + (end?.[0] ?? e.nx) * t;
    const nz = (start?.[1] ?? e.nz) * (1 - t) + (end?.[1] ?? e.nz) * t;
    return [e.a.x + e.dirx * s + nx * off, e.a.z + e.dirz * s + nz * off];
}

// Lane counts are already decoded from the road data. A wider carriageway
// can spread its existing lanes, but width alone never adds another divider.
// A bus separator owns its stripe, so it gets no second dashed line on top.
export function laneDividers(e, sideExtra, busLane, emit) {
    const shift = e.laneCenterShiftM || 0, med = e.median / 2;
    const width = e.wL + e.wR, n = e.lanesF;
    const kerb = e.oneway && e.kerbTaper;
    const spread = e.oneway && width - n * e.laneW > e.laneW * 0.7;
    for (let i = 1; i < n; i++) {
        let off = shift + med + e.laneW * i;
        if (e.oneway && (e.widthRun || (e.rampTaper && e.taperR))) {
            off = s => {
                const left = kerb ? sideExtra(e, -1, s) : 0;
                return shift + med - left + (width + left + sideExtra(e, 1, s)) * i / n;
            };
        } else {
            const base = spread ? -e.wL + width * i / n : off;
            off = kerb ? s => base - sideExtra(e, -1, s) : base;
        }
        emit(off, busLane && i === n - 1, 1);
    }
    for (let i = 1; i < e.lanesB; i++) {
        emit(shift - (med + e.laneW * i), busLane && i === e.lanesB - 1, -1);
    }
}

export function markingDashIntervals(s0,s1,dash,gap,station={offset:0,direction:1}) {
    const step=dash+gap;if(!(step>0&&dash>0&&s1>s0))return [];
    const a=station.offset+station.direction*s0,b=station.offset+station.direction*s1,lo=Math.min(a,b),hi=Math.max(a,b),phase=gap*.5,out=[];
    for(let k=Math.floor((lo-phase-dash)/step)+1;phase+k*step<hi-1e-9;k++){
        const u=Math.max(lo,phase+k*step),v=Math.min(hi,phase+k*step+dash);if(v-u<1e-7)continue;
        const x=(u-station.offset)/station.direction,y=(v-station.offset)/station.direction;out.push([Math.min(x,y),Math.max(x,y)]);
    }
    return out.sort((a,b)=>a[0]-b[0]);
}
