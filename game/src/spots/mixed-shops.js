// Work on the finished near-wall quads. Their UVs already describe whole
// storeys and bays. Replacing one cell leaves the upper windows, courtyard,
// footprint, terrain, roof and the shared Seattle cache alone.
import * as THREE from '../../vendor/three.module.min.js';
import { distPolyline, polyArea } from './kit.js';
import { civicBuilding } from './source-facade.js';
import { sourceBuildingHeight } from './source-buildings.js';

const edge = (x,z,u,v) => [x,z,u,v].map(n => Math.round(100*n)).join(',');
const eligible = /^(apartments|residential|office|hotel|dormitory)$/;
const streets = /^(pedestrian|living_street|residential|unclassified|tertiary|secondary|primary|service|footway)$/;

function fronts(data, tenants, active) {
    const byEdge = new Map(), roads = data.ways.filter(w => streets.test(w.k) && !w.tunnel && !+w.layer && w.pts?.length > 1);
    for (const {p,hosts} of tenants) {
        // The standard builder reserves a shop floor on building=yes and
        // commercial blocks only above 7 m. A shorter two-storey building
        // can still have a mapped tenant. Use its actual lower window row.
        const buildings = hosts.filter(b => active.has(b.id) && !b.shop && !b.amenity
            && !b.part && !(+b.minH > 0 || +b.minLv > 0) && !civicBuilding(b)
            && (eligible.test(b.k) || /^(yes|commercial|retail|mixed)$/.test(b.k) && sourceBuildingHeight(b)<=7));
        if (buildings.length !== 1) continue;
        const b = buildings[0], ring = b.poly, sign = Math.sign(polyArea(ring));
        // A POI can be closer to a shared side wall than to its own shop
        // window. Prefer the named street and require it in front of the wall.
        const street = p['addr:street'], named = street && roads.filter(w => w.name === street);
        const ways = (named?.length ? named : roads).map(w => distPolyline(p.x,p.z,w.pts)).filter(r => r.d < 32);
        if (!ways.length) continue;
        for (let i = 0; i < ring.length; i++) {
            const [x,z] = ring[i], [u,v] = ring[(i+1)%ring.length];
            const L = Math.hypot(u-x,v-z);
            if (L < 1.4) continue;
            const nx = sign*(v-z)/L, nz = sign*(x-u)/L;
            const d = nx*(x-p.x) + nz*(z-p.z);
            if (d < -.01 || d >= 8) continue;
            let access = Infinity;
            for (const w of ways) {
                const reach = nx*(w.cx-x) + nz*(w.cz-z);
                if (reach > .1 && reach+d > .55*w.d) access = Math.min(access, w.d);
            }
            if (!Number.isFinite(access)) continue;
            const key = edge(x,z,u,v);
            if (!byEdge.has(key)) byEdge.set(key,[]);
            byEdge.get(key).push({p,source:b.id,nx,nz,access,single:+(b.lv ?? b.reviewedFloors) === 1});
        }
    }
    return byEdge;
}

function choose(group, byEdge) {
    const choices = [];
    for (const m of group.children) {
        const g = m.geometry, style = m.material?.userData?.style;
        if (!style || style.shop || !g?.attributes.facadeSeed) continue;
        const {position:P, normal:N, uv:U} = g.attributes, I = g.index.array;
        for (let i = 0; i + 5 < I.length; i += 3) {
            const a = I[i], b = a+1, c = a+2;
            if (I[i+3] !== a || I[i+2] !== b && I[i+1] !== b || c >= P.count) continue;
            const v0 = 4*U.getY(a), v1 = 4*U.getY(c);
            const low = Math.abs(v1-1) < .001;
            if (v0 >= -.001 || (!low && v1 < 1.99)) continue; // no upper floors, gables or borrowed walls
            const x = P.getX(a), z = P.getZ(a), u = P.getX(b), v = P.getZ(b);
            const hits = byEdge.get(edge(x,z,u,v));
            if (!hits) continue;
            const u0 = 4*U.getX(a), u1 = 4*U.getX(b), span = u1-u0;
            const floor = (P.getY(c)-P.getY(a))/(v1-v0), base = P.getY(a)-v0*floor;
            if (!(span > .99 && floor > 2.3 && floor < 5.8)) continue;
            const dx = (u-x)/span, dz = (v-z)/span, width = Math.hypot(dx,dz);
            const start = Math.ceil(u0-.001), end = Math.floor(u1+.001);
            // A documented one-storey shop has no upper row to preserve.
            // Leave a shallow full-width fascia below its eave. A partial
            // first storey beside a taller building is not sufficient.
            const head = low ? .88 : 1;
            if (floor*head < 2.3) continue;
            const face = { g,a,x,z,dx,dz,u0,u1,v0,base,floor,head,flip:I[i+1]===c, cells:[] };
            for (const {p,source,nx,nz,access,single} of hits) {
                if (low && !single) continue;
                if (nx*N.getX(a)+nz*N.getZ(a) < .99) continue;
                // The two spaces at 743 N 35th flank a separate lobby.
                // Elsewhere use a single complete bay per mapped business.
                const count = low && hits.length===1 && (end-start)*width<=8 ? end-start :
                    source === 'w969320413' && end-start >= 2 ? 2 : 1;
                if (width*count < 1.45 || width*count > 8) continue;
                for (let left = start; left+count <= end; left++) {
                    const t = left+count/2-u0, cx = x+dx*t, cz = z+dz*t, d = Math.hypot(cx-p.x,cz-p.z);
                    if (d >= 8) continue;
                    const opening = { id:p.id,source,x:cx,z:cz,nx,nz,width:width*count,base,height:floor };
                    choices.push({face,left,right:left+count,score:d+access*.45,opening,p});
                }
            }
        }
    }
    const used = new Set(), faces = new Set();
    for (const c of choices.sort((a,b) => a.score-b.score)) {
        if (used.has(c.opening.id) || c.face.cells.some(o => o.left<c.right && o.right>c.left)) continue;
        c.face.cells.push(c);
        faces.add(c.face);
        used.add(c.opening.id);
    }
    return faces;
}

// Append the smaller rectangles to the same material batches. Preserve all
// vertex channels, the flat lighting seed and winding in either ring order.
function append(target, pieces, assigned) {
    const first = target.attributes.position.count, count = first + 4*pieces.length;
    const prev = target.index.array, I = count >= 65535 ? new Uint32Array(prev.length+6*pieces.length) : new Uint16Array(prev.length+6*pieces.length);
    I.set(prev);
    for (const [key,attr] of Object.entries(target.attributes)) {
        const copy = new attr.array.constructor(count*attr.itemSize);
        copy.set(attr.array);
        target.setAttribute(key, new THREE.BufferAttribute(copy,attr.itemSize,attr.normalized));
    }
    const attrs = target.attributes;
    for (const [j,{face:f,left,right,lo,hi,owner}] of pieces.entries()) {
        const k = first+4*j;
        if (owner) {
            if (!assigned.has(target)) assigned.set(target,new Map());
            assigned.get(target).set(k,owner);
        }
        const indices = f.flip ? [0,2,1,0,3,2] : [0,1,2,0,2,3];
        for (let l=0;l<6;l++) I[prev.length+j*6+l] = k+indices[l];
        for (let l=0;l<4;l++) {
            const u = l===0 || l===3 ? left : right;
            const level = l<2 ? lo : hi, y = f.base+f.floor*level;
            const v = owner ? (l<2 ? 0 : 1) : level;
            attrs.position.setXYZ(k+l,f.x+(u-f.u0)*f.dx,y,f.z+(u-f.u0)*f.dz);
            attrs.uv.setXY(k+l,u/4,v/4);
            for (const key of ['normal','color','facadeSeed']) {
                if (attrs[key]) attrs[key].copyAt(k+l,f.g.attributes[key],f.a);
            }
        }
    }
    target.setIndex(new THREE.BufferAttribute(I,1));
    target.computeBoundingSphere();
}

export function openMixedShops(ctx, { tenants, assigned }) {
    const B = ctx.extras.buildings;
    if (!B?.urban || !tenants.length) return [];
    const glass = B.group.children.find(m => m.material?.userData?.style?.shop || m.material?.name === 'old-town-shopfront-atlas');
    if (!glass) return [];
    // Where a mapped outline has a narrow exposed strip alongside its
    // parts, the automatic pass can find a second window for the same POI.
    const fitted = ctx.extras.fittedShopIds;
    const candidates = fitted ? tenants.filter(t => !fitted.has(t.p.id)) : tenants;
    const edges = fronts(ctx.data,candidates,new Set(B.sourceMembers.map(m => m.source)));
    if (!edges.size) return [];
    const faces = choose(B.group,edges), pieces = new Map(), openings = [];
    function add(g,face,left,right,lo=face.v0,hi=face.head,owner=null) {
        if (right-left < .001) return;
        if (!pieces.has(g)) pieces.set(g,[]);
        pieces.get(g).push({face,left,right,lo,hi,owner});
    }
    for (const f of faces) {
        // Keep the full-width upper wall in its existing quad. The continuous
        // plinth below the shops prevents a gap on sloping streets.
        const {position:P,uv:U} = f.g.attributes;
        let from = f.u0;
        for (const c of f.cells.sort((a,b) => a.left-b.left)) {
            add(f.g,f,from,c.left);
            // A building's datum is the highest ground around its perimeter.
            // Lower each sill toward its own pavement on sloping streets.
            const o = c.opening, pavement = ctx.ground.heightAt(o.x+o.nx*.15,o.z+o.nz*.15);
            const sill = Math.min(f.base,Math.max(f.base+f.floor*f.v0+.05, f.base-1.6, pavement+.04));
            const lo = (sill-f.base)/f.floor;
            add(f.g,f,c.left,c.right,f.v0,lo);
            add(glass.geometry,f,c.left,c.right,lo,f.head,c.p);
            openings.push({...o,base:sill,height:f.base+f.floor*f.head-sill});
            from = c.right;
        }
        add(f.g,f,from,f.u1);
        for (const i of [f.a,f.a+1]) {
            P.setY(i,f.base+f.floor*f.head);
            U.setY(i,f.head*.25);
        }
    }
    for (const [g,list] of pieces) append(g,list,assigned);
    return openings;
}

// Old Town's sign pass runs before the final bay spacing is known. Keep its
// chosen names and re-seat only boards over the matching ground-floor panes.
export function alignShopSigns(signs, openings, reserved = []) {
    const byId = new Map(openings.map(o => [o.id,o]));
    const occupied = reserved.concat(signs.filter(s => !byId.has(s.source)));
    return signs.flatMap(s => {
        const o = byId.get(s.source);
        if (!o) return [s];
        const x = o.x+o.nx*.14, z = o.z+o.nz*.14, y = o.base+o.height*.89;
        const h = Math.min(s.h,o.height*.16);
        let w = Math.min(s.w,o.width-.18,h*10);
        for (const q of occupied) {
            if (Math.abs(q.y-y) > (q.h+h)*.5+.06) continue;
            w = Math.min(w,2*Math.hypot(q.x-x,q.z-z)-q.w-.08);
        }
        if (w < .65) return [];
        const board = {...s,x,y,z,w,h,yaw:Math.atan2(o.nx,o.nz)};
        occupied.push(board);
        return [board];
    });
}
