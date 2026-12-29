// SeaTac w1064205117. See research/seattle-individual-heights.md for the
// five OSM arc centres in district metres and the LiDAR elevation bands.
import { distPointSeg, pointInPolygon } from './util.js';
import { shadeRgb } from './geobuild.js';

const centres = [[-966.8, 962.3], [-955.7, 962.4], [-944.1, 965.2], [-944.1, 954.25], [-933, 954.25]];
const base = 5.3, outer = 4.85, inner = 4.55, deck = 18.3, shoulder = 22.3, rim = 23.6, well = 21.9;
const sides = 16, step = Math.PI * 2 / sides, apothem = Math.cos(step / 2);

// The east end has two different elevations. The drum facing the garage
// is solid below the apron. The one behind it has two dark intake bays.
// See research/seatac-east-plant.md. Follow the source arcs at grade.
function eastElevation(detail, unit, z, ax, az, bx, bz, nx, nz, box, deep, sill, rib) {
    const open = unit===2;
    const lo = Math.max(open ? -4.55 : -4.3, Math.min(az,bz)-z);
    const hi = Math.min(open ? 4.55 : 4.3, Math.max(az,bz)-z);
    if (hi<=lo) return;
    const at = offset => (offset+z-az)/(bz-az);
    const front = offset => ax + (bx-ax)*at(offset) + .036;
    // Flush strips share their exact end points at each OSM vertex.
    const strip = (bottom,top,col) => detail.wall(front(lo),z+lo,front(hi),z+hi,bottom,top,nx,nz,col);
    if (open) {
        strip(4.8,10.96,deep);
        strip(4.56,4.8,sill);
    } else {
        strip(4.06,4.15,sill);
        strip(10.76,10.85,sill);
        for (const offset of [-1.42,3.04]) {
            if (offset>=lo && offset<hi) box(at(offset),2.13,.91,1.34,.11,deep,.042);
        }
    }
    const axis = open ? -.54 : -.41;
    if (axis>=lo && axis<hi) box(at(axis),open ? 4.58 : 4.02,.46,open ? 8.65 : 9.21,1.02,rib,.46);
}

// Both measured east aprons project further out than the lower walls.
// Compute at each vertex, including the two ends of adjoining segments.
const eastLip = (unit,dx) => unit===2 || unit===4 ? Math.max(0,dx-4.5)*.34 : 0;

function roadsideDetail(detail, ring, colour) {
    const deep = shadeRgb(colour,.062), sill = shadeRgb(colour,.54);
    const rib = shadeRgb(colour,.86), apron = shadeRgb(colour,.94);
    for (let i=0; i<ring.length; i++) {
        const [ax,az]=ring[i], [bx,bz]=ring[(i+1)%ring.length];
        const mx=(ax+bx)/2, mz=(az+bz)/2;
        let unit=-1, best=Infinity;
        for (let j=0;j<centres.length;j++) {
            const d=Math.hypot(mx-centres[j][0],mz-centres[j][1]);
            if (d<best) { unit=j; best=d; }
        }
        if (best<6.3 || best>7.5) continue;
        const [x,z]=centres[unit];
        const dx=bx-ax, dz=bz-az, len=Math.hypot(dx,dz);
        const flip=dz*(mx-x)-dx*(mz-z)<0 ? -1 : 1;
        const nx=flip*dz/len, nz=-flip*dx/len;
        if (nx*(mx-x)+nz*(mz-z)<5.8) continue;
        const angle=Math.atan2(dx,dz);
        const box=(u,y,w,h,d,c,out)=>detail.box(ax+dx*u+nx*out,y,az+dz*u+nz*out,d,h,w,angle,c);
        // Join the upper concrete shell at the actual ring vertices.
        // Open strips need no hidden back, top or interior side faces.
        const a=x+(ax-x)*1.052+eastLip(unit,ax-x), c=z+(az-z)*1.052;
        const u=x+(bx-x)*1.052+eastLip(unit,bx-x), v=z+(bz-z)*1.052;
        const scale=flip/Math.hypot(u-a,v-c);
        detail.wall(a,c,u,v,13.15,17.87,(v-c)*scale,(a-u)*scale,apron);
        detail.face4([ax,12.93,az],[bx,12.93,bz],[u,13.15,v],[a,13.15,c],sill,[0,-1,0]);
        detail.face4([ax,17.87,az],[bx,17.87,bz],[u,17.87,v],[a,17.87,c],rib,[0,1,0]);
        if ((unit===2 || unit===4) && nx>.65)
            eastElevation(detail,unit,z,ax,az,bx,bz,nx,nz,box,deep,sill,rib);
        // Emit once where this segment crosses the rib's axis, even for
        // unequal arc subdivisions. Coordinates are relative to each drum.
        const west=unit===0, start=west?az-z:ax-x, end=west?bz-z:bx-x;
        if (west ? nx>-.4 : nz<.4) continue;
        if (unit<=1 && Math.abs(end-start)>.001) {
            const low=Math.max(-4.7,Math.min(start,end)), high=Math.min(4.7,Math.max(start,end));
            if (high>low) {
                const t=((high+low)*.5-start)/(end-start), width=len*(high-low)/Math.abs(end-start);
                box(t,3.25,width+.025,6.33,.075,deep,.027);
                box(t,3.18,width+.12,.26,.57,sill,.25);
            }
        }
        for (const offset of [-4.7,0,4.7]) {
            if (offset<Math.min(start,end) || offset>=Math.max(start,end)) continue;
            const t=(offset-start)/(end-start);
            box(t,3.2,.43,10.02,.64,rib,.29);
            box(t,3.2,.54,1.49,.88,sill,.39);
        }
    }
}

export function westPlinthVents(detail, { ax, az, bx, bz, L, nx, nz, h }, colour) {
    if (nx>-.98 || L<10.8 || L>11.5 || h<2.6 || h>3.6) return;
    for (const t of [.21,.34,.66,.79]) {
        detail.box(ax+(bx-ax)*t+nx*.08,h-1.96,az+(bz-az)*t+nz*.08,
            .1,.39,.58,Math.atan2(bx-ax,bz-az),shadeRgb(colour,.23));
    }
}

export function emitCoolingRims(b, roof, colour, collider, detail) {
    const p = b.roofProfile;
    if (!b.reviewedHeight || b.h !== deck || b.minH || p?.heightSource !== 'LiDAR estimate' || p.shape !== 'flat' ||
        p.originalOSM?.['roof:shape'] || p.raw?.['roof:shape'] || b.holes.length || b.assembly || collider.derived) return;
    // Suppress the whole group if a later footprint or projection no longer fits.
    for (const [x, z] of centres) {
        if (!pointInPolygon(x, z, b.ring) || b.ring.some((a, i) =>
            distPointSeg(x, z, ...a, ...b.ring[(i + 1) % b.ring.length]).d < base)) return;
    }
    if (detail) roadsideDetail(detail,b.ring,colour);
    const inside = shadeRgb(colour, .45), recess = shadeRgb(colour, .08), up = [0, 1, 0];
    const blade = shadeRgb(colour,.31), hub = shadeRgb(colour,.64);
    for (const [unit,[x,z]] of centres.entries()) {
        const ring = (r, y) => Array.from({ length: sides }, (_, i) => [x + r * Math.cos(step * i), y, z + r * Math.sin(step * i)]);
        const foot = ring(base, deck), neck = ring(outer, shoulder), lip = ring(outer, rim);
        // The fan bed sits just inside the solid well boundary. Tessellate the
        // blades into it so distant cameras never see two overlapping planes.
        const opening = ring(inner, rim), floor = ring(inner, well-.18), shaft = ring(1.07,well-.12);
        for (let i = 0; i < sides; i++) {
            const j = (i + 1) % sides, a = (i + .5) * step, nx = Math.cos(a), nz = Math.sin(a);
            roof.face4(foot[i], foot[j], neck[j], neck[i], colour, [nx, 0, nz]);
            roof.face4(neck[i], neck[j], lip[j], lip[i], colour, [nx, 0, nz]);
            roof.face4(lip[i], lip[j], opening[j], opening[i], colour, up);
            roof.face4(opening[i], opening[j], floor[j], floor[i], inside, [-nx, 0, -nz]);
            roof.face4(floor[i], floor[j], shaft[j], shaft[i], i%2 ? blade : recess, up);
            roof.face3(shaft[i], shaft[j], [x, unit<2 ? well : well-.06, z], hub, up);
        }
        // A stationary member spans the two stacked units north–south and
        // the eastern unit east–west. The western pair have no such bar.
        if (unit>=2) roof.box(x,well-.09,z,inner*2+.12,.09,.29,unit===4 ? 0 : Math.PI/2,colour);
    }
    // Preserve the existing footprint and deck collider. Distance along the
    // nearest face normal accounts for the flat sides of the drawn polygons.
    const deckAt = collider.roofHeightAt;
    collider.y1 = collider.h = rim;
    collider.roofHeightAt = (x, z, radius = 0) => {
        let top = null;
        for (const [cx, cz] of centres) {
            const dx = x - cx, dz = z - cz, d = Math.hypot(dx, dz);
            if (d > base + radius) continue;
            const angle = Math.abs(Math.atan2(dz, dx)) % step - step / 2;
            const offset = d * Math.cos(angle), r = (offset - radius) / apothem;
            if (r > base) continue;
            if (r > outer + 1e-6) top = Math.max(top ?? deck, deck + (shoulder - deck) * (base - r) / (base - outer));
            else if (offset + radius < inner * apothem - 1e-6) top = well;
            else return rim;
        }
        return top ?? deckAt(x, z, radius);
    };
}
