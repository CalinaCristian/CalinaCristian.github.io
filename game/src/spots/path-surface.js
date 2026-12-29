// A park kerb can be narrower than one terrain texel. Keep paths in metres,
// and look up only strokes touching the fragment's 5 m square. Both terrain
// triangles and collision heights stay unchanged, including holes at water.
import * as THREE from '../../vendor/three.module.min.js';

const CELL = 5, ROW = 512, HALO = 0.25;
const kinds = ['asphalt', 'slab', 'brick', 'cobble', 'dirt', 'grass', 'wood', 'none'];
const foot = new Set(['footway', 'path', 'pedestrian', 'steps', 'track', 'cycleway', 'bridleway']);

// A header texel per square gives the first record and the count. Each record
// is three texels. Positions use world x,z (no canvas UV flip). An area painted
// later, e.g. the fountain bowl, cuts earlier paths back to the base texture.
export function pathIndex(ops, ways, bounds) {
    const { x0, x1, z0, z1 } = bounds;
    const nx = Math.ceil((x1 - x0) / CELL), nz = Math.ceil((z1 - z0) / CELL);
    if (!(nx > 0 && nz > 0) || nx * nz > 262144) return null;
    const points = new Set(ways.filter(w => foot.has(w.k)).map(w => w.pts));
    const strokes = new Set(ops.filter(o => o.t === 'line' && !o.dash && (o.path || points.has(o.pts))));
    if (!strokes.size) return null;
    const tiles = new Array(nx * nz), superseded = new Set(), seen = new Set();
    // A local style override uses exactly the same points as the underlying
    // generic OSM line. Leaving both around creates a second, washed-out edge.
    for (const o of Array.from(strokes).reverse()) {
        if (seen.has(o.pts)) superseded.add(o);
        seen.add(o.pts);
    }
    let records = 0, peak = 0, segments = 0, active = false;
    function add(xa, za, xb, zb, extent, rec, cover = false) {
        const lo = Math.max(0, Math.floor((xa - x0 - extent) / CELL)), hi = Math.min(nx - 1, Math.floor((xb - x0 + extent) / CELL));
        const top = Math.max(0, Math.floor((za - z0 - extent) / CELL)), bottom = Math.min(nz - 1, Math.floor((zb - z0 + extent) / CELL));
        for (let j = top; j <= bottom; j++) for (let i = lo; i <= hi; i++) {
            const k = i + nx * j;
            if (cover && !tiles[k]) continue;
            if (rec[4] > 0) {
                // Thin diagonals can cross a kilometre of the extract.
                const dx = x0 + (i + .5) * CELL - rec[0], dz = z0 + (j + .5) * CELL - rec[1];
                const u = (dx * rec[2] + dz * rec[3]) / (rec[2] ** 2 + rec[3] ** 2);
                const t = Math.max(0, Math.min(u, 1));
                if ((dx - t * rec[2]) ** 2 + (dz - t * rec[3]) ** 2 > (extent + CELL * Math.SQRT1_2) ** 2) continue;
            }
            const row = tiles[k] ??= [];
            row.push(rec); records++;
            peak = Math.max(peak, row.length);
        }
    }
    for (const o of ops) {
        if (superseded.has(o)) continue;
        const path = strokes.has(o);
        if (path) active = true;
        if (!active) continue;
        if (o.t === 'poly') {
            const rings = [o.poly, ...(o.holes || [])].map(r => r.map(p => new THREE.Vector2(p[0], p[1])));
            const tris = THREE.ShapeUtils.triangulateShape(rings[0], rings.slice(1)), pts = rings.flat();
            for (const tri of tris) {
                const [a,b,c] = tri.map(i => pts[i]);
                add(Math.min(a.x,b.x,c.x), Math.min(a.y,b.y,c.y), Math.max(a.x,b.x,c.x), Math.max(a.y,b.y,c.y), 0,
                    [a.x,a.y,b.x-a.x,b.y-a.y, -1,c.x-a.x,c.y-a.y,0, 0,0,0,0], true);
            }
        } else if (o.t === 'circle') {
            add(o.x,o.z,o.x,o.z,o.r, [o.x,o.z,0,0, -2,o.r,0,0, 0,0,0,0], true);
        } else if (o.t === 'line' && o.w > 0 && !o.dash) {
            const col = path ? new THREE.Color(o.color) : null;
            const r = o.w * .5, border = o.border || 0;
            let station = 0;
            for (let i = 1; i < o.pts.length; i++) {
                const [x,z] = o.pts[i-1], [u,v] = o.pts[i], length = Math.hypot(u-x,v-z);
                if (!(length > 1e-5)) continue;
                const rec = [x,z,u-x,v-z, r,border,station,o.cap === 'butt' ? 1 : 0,
                    col?.r || 0, col?.g || 0, col?.b || 0, path ? kinds.indexOf(o.mask) : -1];
                add(Math.min(x,u),Math.min(z,v),Math.max(x,u),Math.max(z,v), r + border + HALO,rec,!path);
                station += length;
                if (path) segments++;
            }
        }
    }
    // An oversized future extract can always use the complete canvas recipe.
    const height = Math.ceil((tiles.length + 3 * records) / ROW);
    if (!records || height > 2048) return null;
    const buf = new Float32Array(ROW * height * 4);
    let at = tiles.length;
    tiles.forEach((list, k) => {
        buf[k*4] = at; buf[k*4+1] = list.length;
        for (const entry of list) { buf.set(entry, at * 4); at += 3; }
    });
    const texture = new THREE.DataTexture(buf, ROW, height, THREE.RGBAFormat, THREE.FloatType);
    texture.needsUpdate = true;
    return { texture, grid: new THREE.Vector4(x0,z0,nx,nz), strokes,
        stats: { segments, records, peak, bytes: buf.byteLength } };
}

export const PATH_GLSL = `
uniform highp sampler2D uPaths;
uniform vec4 uPathGrid;
vec4 pathData(int i) { return texelFetch(uPaths, ivec2(i % ${ROW}, i / ${ROW}), 0); }
float pathCross(vec2 a, vec2 b) { return a.x*b.y - a.y*b.x; }
vec3 pathMask(float k) {
    if (k == 1.) return vec3(0.,1.,0.);
    if (k == 2.) return vec3(1.,0.,0.);
    if (k == 3.) return vec3(120./255.,0.,0.);
    if (k == 4.) return vec3(0.,0.,120./255.);
    if (k == 5.) return vec3(0.,0.,1.);
    if (k == 6.) return vec3(0.,120./255.,0.);
    return vec3(0.);
}
void spotPath(vec2 w, inout vec3 base, inout vec3 mask) {
    vec2 dx = dFdx(w), dz = dFdy(w);
    ivec2 cell = ivec2(clamp(floor((w-uPathGrid.xy)/${CELL}.),vec2(0.),uPathGrid.zw-1.));
    vec2 header = pathData(cell.y * int(uPathGrid.z) + cell.x).xy;
    float d = 1e5, band = 0., station = 0., aa = .01;
    vec4 paint = vec4(0.);
    int end = int(header.x) + 3*int(header.y);
    for(int i = int(header.x); i < end; i+=3) {
        vec4 line = pathData(i), style = pathData(i+1);
        vec2 p = w - line.xy, delta = line.zw;
        if (style.x < 0.) {
            if (d > 1e4) continue;
            if (style.x == -2.) {
                if (dot(p,p) < style.y*style.y) d = 1e5;
            } else {
                vec2 b = style.yz;
                if (min(min(pathCross(delta,p),pathCross(p,b)),pathCross(b-delta,p-delta)) >= -.00001) d = 1e5;
            }
            continue;
        }
        float len = length(delta);
        vec2 axis = delta / len;
        float u = dot(p,axis);
        vec2 v = p - axis*clamp(u,0.,len);
        float dist = length(v) - style.x;
        if (style.w > .5) dist = max(dist,max(-u,u-len));
        if (dist > style.y + .25) continue;
        vec4 col = pathData(i+2);
        if (col.w < 0.) { if (dist < 0.) d = 1e5; continue; }
        // The union's boundary defines the edging. Never run a border
        // through the middle of a fork or across the entrance to a pad.
        if (dist >= d && (dist > 0. || all(equal(col,paint)))) continue;
        if (dist <= 0. && d <= 0. && !all(equal(col,paint))) {
            paint = col; d = min(dist,d); continue;
        }
        vec2 n = v / max(length(v),.0001);
        if (style.w > .5 && max(-u,u-len) > -.03) n = axis;
        aa = clamp(.6 * (abs(dot(dx,n))+abs(dot(dz,n))), .001, .24);
        d = dist; paint = col; band = style.y; station = style.z + u;
    }
    if (d > band + aa) return;
    float alpha = 1. - smoothstep(band-aa,band+aa,d);
    // Estimate wear from distance inside the union of walkable strokes.
    // A junction stays worn across its full width, with no snowy end caps.
    spotSnowFoot = mix(spotSnowFoot, .44 + .56 * smoothstep(.02, .91, -d), alpha);
    vec3 colour = paint.rgb;
    float pixel = max(length(dx),length(dz));
    if (paint.w == 0.) {
        // Fine mineral aggregate and lighter wear. Fade below a pixel.
        float grit = sH(floor(w*143.)) - .5;
        float stone = sN(w*37.) - .5;
        colour *= 1. + .22 * stone * (1.-smoothstep(.012,.045,pixel))
                     + .31 * grit * (1.-smoothstep(.003,.012,pixel));
    }
    if (band > .0) {
        float joint = abs(fract(station/0.82+.5)-.5)*.82;
        float gap = (1.-smoothstep(.002,.008 + aa,joint)) * (1.-smoothstep(.01,.065,pixel));
        float lip = 1.-smoothstep(.002,.016+aa,abs(d-.012));
        float rim = min(d,band-d);
        vec3 granite = vec3(.408,.389,.344) * (.93 + .12*sH(vec2(floor(station/.82+.5),3.))
                     + .18*(sN(w*64.)-.5)*(1.-smoothstep(.008,.03,pixel)));
        granite *= (1.-.50*gap) * (.79+.21*smoothstep(.0,.016+aa,rim)+.15*lip);
        colour *= .76 + .24 * smoothstep(.0,.105+aa,-d);
        colour = mix(colour, granite, smoothstep(-aa,aa,d));
        base *= .73 + .27 * smoothstep(band-aa,band+.038+aa,d);
    }
    base = mix(base,colour,alpha);
    mask = mix(mask,pathMask(paint.w),alpha);
}
`;
