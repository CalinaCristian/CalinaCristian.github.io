// Concourse A, below the recessed upper ribbon at A3. See research/seatac-concourse-a.md.
import { rgb, shadeRgb } from './geobuild.js';
import { triangulate } from './triangulate.js';

const outline = [
    [-1214.4497,909.2487], [-1217.9351,912.7605], [-1218.7782,911.9270],
    [-1226.5018,904.3255], [-1222.7077,900.8249],
];

export function emitConcourseA3(b, cell, collision, tags, tone) {
    const p = b.roofProfile;
    if (!tone || b.sourceId !== 'w1167169467' || b.h !== 10.6 || b.style !== 'plain' ||
        !b.reviewedHeight || b.skip || b.flags || b.name || b.minH || b.levels ||
        b.assembly || b.canopy || b.shop || b.sourceColour || b.sourceRoofColour || b.reviewedColour ||
        b.holes?.length || b.passages?.length || b.overlapCut || p?.shape !== 'flat' ||
        p.heightSource !== 'LiDAR estimate' || p.totalM !== b.h || p.eavesM !== b.h ||
        b.ring.length !== outline.length ||
        outline.some(([x,z], i) => Math.hypot(x-b.ring[i][0], z-b.ring[i][1]) > .015)) return false;
    for (const data of [tags, p.raw, p.originalOSM]) {
        if (data && Object.entries(data).some(([k,v]) =>
            !(k === 'building' && v === 'yes' || k === 'layer' && v === '1'))) return false;
    }

    const { solid, roof } = cell;
    const wall = rgb(tone), glass = rgb('#142531'), reveal = shadeRgb(wall,.55);
    const base = 5.2, sill = 6.35, lintel = 8.85;
    const { pts, tris } = triangulate(b.ring);
    roof.flatPoly(pts, tris, b.h, rgb(b.roofColour || tone));
    for (const tri of tris) {
        solid.face3(...tri.map(i => [pts[i][0], base, pts[i][1]]), reveal, [0,-1,0]);
    }

    function volume(poly, x, z, y0, y1) {
        const r = Math.max(...poly.map(([a,d]) => Math.hypot(a-x,d-z)));
        collision.push({ x, z, r, poly, holes:[], h:y1, minH:y0, y0, y1, sourceId:b.sourceId,
            estimated:true, roofHeightAt:() => y1 });
    }
    volume(b.ring, ...b.c, base, b.h);

    // The measured ring is counterclockwise in x,z. Only its longest apron
    // edge has exposed glass. Keep the short return against the bridge solid.
    for (let i=0; i<b.ring.length; i++) {
        const [x,z] = b.ring[i], [a,d] = b.ring[(i+1)%b.ring.length];
        const length = Math.hypot(a-x,d-z), ux = (a-x)/length, uz = (d-z)/length;
        const nx = uz, nz = -ux;
        if (i !== 2) {
            solid.wall(x,z,a,d,base,b.h,nx,nz,wall);
            continue;
        }
        const point = (u,inset=0) => [x+u*ux-inset*nx,z+u*uz-inset*nz];
        const left = .48, right = length-.54, depth = .16;
        solid.wall(x,z,a,d,base,sill,nx,nz,wall);
        solid.wall(x,z,a,d,lintel,b.h,nx,nz,wall);
        solid.wall(x,z,...point(left),sill,lintel,nx,nz,wall);
        solid.wall(...point(right),a,d,sill,lintel,nx,nz,wall);
        solid.wall(...point(left,depth),...point(right,depth),sill,lintel,nx,nz,glass);
        for (const [u,sign] of [[left,1],[right,-1]]) {
            solid.wall(...point(u),...point(u,depth),sill,lintel,ux*sign,uz*sign,reveal);
        }
        for (const y of [sill,lintel]) {
            const at = (u,v) => { const [px,pz] = point(u,v); return [px,y,pz]; };
            solid.face4(at(left,0), at(right,0), at(right,depth), at(left,depth),
                reveal, [0,y === sill ? 1 : -1,0]);
        }
        // Slim glazing joints and two visible apron piers. Spacing is approximate.
        const rot = -Math.atan2(uz,ux);
        for (let j=1; j<5; j++) {
            const [px,pz] = point(left+(right-left)*j/5,depth-.032);
            solid.box(px,sill,pz,.055,lintel-sill,.06,rot,rgb('#324958'));
        }
        const inset = .66, r = .235;
        for (const u of [1.1, length-3.0]) {
            const [px,pz] = point(u,inset);
            solid.box(px,0,pz,r*2,base,r*2,rot,wall);
            volume([point(u-r,inset-r),point(u+r,inset-r),point(u+r,inset+r),point(u-r,inset+r)],
                px,pz,0,base);
        }
    }
    return true;
}
