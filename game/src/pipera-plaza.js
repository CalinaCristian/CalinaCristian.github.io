// One Herăstrău Plaza, Zăgazului 21–25. See research/pipera-plaza.md.
// The five points guard the orientation and split of the source perimeter.
// All geometry uses the actual packed ring, including the north midpoint.
import { rgb, shadeRgb } from './geobuild.js';
import { TILE } from './world-shared.js';

const outline = [[-1526.17,115.33],[-1518.33,114.92],[-1509.39,114.44],[-1508.81,125.48],[-1525.57,126.32]];

export function isPlazaBridge(b) {
    return b.sourceId === 'w1568673178' && b.minH === 3.2 && b.h === 8.7 && b.levels === 3 &&
        b.roofProfile?.shape === 'flat' && b.roofProfile.raw?.['building:min_level'] === '1' &&
        !b.holes?.length && !b.assembly && !b.overlapCut && !b.passages?.length && !b.canopy &&
        b.ring.length === outline.length && b.ring.every(([x,z],i) => Math.hypot(x-outline[i][0],z-outline[i][1]) < .03);
}

function frame(a,b) {
    const width = Math.hypot(b[0]-a[0], b[1]-a[1]);
    const u = (b[0]-a[0])/width, v = (b[1]-a[1])/width;
    return { width, nx:v, nz:-u, yaw:Math.atan2(-v,u),
        at:(t,out) => [a[0]+u*t*width+v*out, a[1]+v*t*width-u*out] };
}

// The sidewalk photograph shows round outer posts. The courtyard piers
// are wider, with a clear central aisle directly under the bridge.
export function plazaSupports(b,cellOf,support,onRibbon,isWater) {
    const stone = rgb('#dad7ce'), [nw,,ne,se,sw] = b.ring;
    let count = 0;
    for (const street of [true,false]) {
        const f = street ? frame(nw,ne) : frame(se,sw);
        for (const t of [.32,.68]) {
            const [x,z] = f.at(t,street ? -.52 : -1.04);
            const hw = street ? .185 : .38, hd = street ? hw : .62;
            const r = street ? hw : Math.hypot(hw,hd);
            if (onRibbon(x,z,r) || isWater(x,z)) continue;
            const mb = cellOf(x,z).solid;
            if (street) {
                const step = 2*Math.PI/12;
                for (let j=0; j<12; j++) {
                    const a = j*step, mid = a + step/2;
                    mb.wall(x+r*Math.cos(a),z+r*Math.sin(a),x+r*Math.cos(a+step),z+r*Math.sin(a+step),
                        0,b.minH,Math.cos(mid),Math.sin(mid),stone);
                }
            } else mb.box(x,0,z,2*hw,b.minH,2*hd,f.yaw,stone);
            support.colls.push({x,z,r,hw,hd,angle:f.yaw,poly:null,h:b.minH,y1:b.minH,
                prop:true,kind:'pier',estimated:true,sourceId:b.sourceId});
            count++;
        }
    }
    if (count) { support.parts++; support.columns += count; }
}

// Retain the normal roof mesh, soffit, and overhead collider. The glass
// is the wall itself. The trim shares the ordinary near-detail batch.
export function plazaWalls(b,mb,detail,glass) {
    const dark = rgb('#253035'), fascia = rgb('#c3c1b9');
    const bottom = b.minH, top = b.h;
    const start = mb.ic;
    for (const i of [0,1,3]) {
        const a = b.ring[i], end = b.ring[i+1];
        const f = frame(a,end), street = i !== 3, n = Math.round(f.width / 1.06);
        const low = bottom+.17, high = top-(street ? .16 : .72);
        const strip = (y,h,col) => mb.wall(...a,...end,y,h,f.nx,f.nz,col);
        const trim = (t,y,w,h,depth) => {
            const [x,z] = f.at(t,depth*.45);
            detail.box(x,y,z,w,h,depth,f.yaw,dark);
        };
        strip(bottom,low,dark);
        strip(high,top,street ? dark : fascia);
        // One tall curtain wall, with a high transom on the street face
        // and occasional opening sashes overlooking the courtyard.
        mb.wall(...a,...end,low,high,f.nx,f.nz,glass,0,n/4,.045,.455,TILE.glass);
        for (let j=1;j<n;j++) trim(j/n,low,.065,high-low,.095);
        if (i===1) trim(0,low,.065,high-low,.095);
        if (street) trim(.5,high-.99,f.width,.065,.052);
        else {
            for (let j=3;j<n;j+=5) trim((j+.5)/n,low+(high-low)*.45,f.width/n-.065,.085,.052);
            trim(.5,high,f.width,.09,.08);
        }
    }
    // Party faces meet the adjacent wings directly. Close them without
    // pushing any trim into the adjacent walls.
    for (const i of [2,4]) {
        const a = b.ring[i], end = b.ring[(i+1)%5], f = frame(a,end);
        mb.wall(...a,...end,bottom,top,f.nx,f.nz,shadeRgb(glass,.75));
    }
    return (mb.ic-start)/3;
}
