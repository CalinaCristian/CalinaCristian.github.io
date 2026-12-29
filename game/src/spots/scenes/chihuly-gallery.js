// The exhibition hall, its low link to the Glasshouse and the glazed south
// entrance share one OSM ring. See research/seattle-center-promenade.md.
import * as THREE from '../../../vendor/three.module.min.js';
import { GeoBatch, flatGeometry, canvas, canvasTexture, lerp } from '../kit.js';
import { spotWallColour } from '../wall-review.js';
import { sourceRecord } from '../source-buildings.js';

const ID = 'w329416198';
// South coordinates and roof elevations (NAVD88 metres). Samples across
// the crown are level east to west. The return at the entrance is flat.
const PROFILE = [[-45, 49.2], [-42, 49.3], [-34, 50.05], [-22, 50.85],
    [-14, 51.3], [-8, 51.4], [0, 51.25], [10, 50.75], [18, 50.2],
    [26, 49.4], [29, 49.2], [39, 49.2]];

export function galleryPlan(data) {
    const hall = data.buildings.find(b => b.id === ID), r = hall?.poly;
    if (hall?.k !== 'yes' || hall.name !== 'Galleries' || hall.part || hall.holes?.length ||
        hall.h != null || hall.lv != null || hall.roof || hall.minH != null || r?.length !== 24 ||
        data.origin?.elev !== 40.5) return null;
    // The measured section assumes the east wing, connector and doorway
    // share these vertices in the native Seattle Center coordinate frame.
    const anchors = [[1,-73.9,-42], [6,-51.7,-30.4], [7,-65.5,-25.9], [8,-74,-23.5],
        [9,-74.3,26], [12,-71.3,33.8], [13,-71.4,37.9], [16,-103.6,37.7], [21,-105.3,-44.1]];
    if (!anchors.every(([i, x, z]) => r[i][0] === x && r[i][1] === z)) return null;
    const glass = data.buildings.find(b => b.id === 'w329416207');
    if (![6, 7].every(i => glass?.poly.some(([x, z]) => r[i][0] === x && r[i][1] === z))) return null;
    const elevation = data.origin.elev;
    const topAt = z => {
        const i = PROFILE.findIndex(p => p[0] >= z);
        const [a, h0] = PROFILE[i - 1], [b, h1] = PROFILE[i];
        return lerp(h0, h1, (z - a) / (b - a)) - elevation;
    };
    return { source: ID, hall, main: [r[0], r[1], ...r.slice(8)], link: r.slice(1, 9),
        floor: 42.55 - elevation, ceiling: 47.45 - elevation, topAt };
}

export function prepareGallery(ctx) {
    const plan = galleryPlan(ctx.data);
    if (!plan || ctx.skipBuildings.has(ID)) return null;
    ctx.skipBuildings.add(ID);
    ctx.exclude.push(plan.hall.poly);
    plan.minHeight = sourceRecord(plan.hall, 0, ctx.ground).bottom;
    return plan;
}

// Cut at a measured station. Each piece retains the original boundary
// between stations, including the two shallow entrance returns.
function clip(poly, station, sign) {
    const out = [];
    for (let i = 0; i < poly.length; i++) {
        const a = poly[i], b = poly[(i + 1) % poly.length];
        if (sign * (a[1] - station) >= 0) out.push(a);
        if ((a[1] - station) * (b[1] - station) < 0)
            out.push([lerp(a[0], b[0], (station - a[1]) / (b[1] - a[1])), station]);
    }
    return out;
}

export function buildGallery(ctx, plan) {
    const { main, link, hall, minHeight, topAt, ceiling } = plan;
    const batch = new GeoBatch(), colour = spotWallColour(hall);
    const section = (poly, height) => {
        const roof = flatGeometry(poly, 0), p = roof.attributes.position;
        for (let i = 0; i < p.count; i++) p.setY(i, height(p.getZ(i)));
        roof.computeVertexNormals();
        batch.add(roof, 'roofs', null, '#656d57');
        roof.dispose();
        ctx.poly(poly, { source: ID, y0: minHeight - 30, y1: Math.max(...poly.map(q => height(q[1]))) });
    };
    for (let i = 1; i < PROFILE.length; i++) {
        const strip = clip(clip(main, PROFILE[i-1][0], 1), PROFILE[i][0], -1);
        if (strip.length >= 3) section(strip, topAt);
    }
    section(link, () => ceiling);
    // Emit only the exterior. Close the step between the two roof levels
    // along the internal chord. Do not draw full walls between roof strips.
    const wall = (a, b, base, height, tint) => {
        const cuts = [a, b];
        for (const [z] of PROFILE) if ((a[1] - z) * (b[1] - z) < 0)
            cuts.push([lerp(a[0], b[0], (z - a[1]) / (b[1] - a[1])), z]);
        cuts.sort((p, q) => (p[1] - q[1]) * (b[1] - a[1]));
        for (let i = 1; i < cuts.length; i++) {
            const [x,z] = cuts[i-1], [u,v] = cuts[i];
            batch.quad([x,base,z], [x,height(z),z], [u,height(v),v], [u,base,v], tint, 'paint');
        }
    };
    const ring = hall.poly;
    for (const [i, a] of ring.entries()) {
        const low = i >= 1 && i < 8;
        wall(a, ring[(i+1) % ring.length], minHeight, low ? () => ceiling : topAt,
            i === 6 ? '#496167' : colour);
    }
    wall(ring[1], ring[8], ceiling, topAt, colour);
    entrance(ctx, batch, plan);
    const group = batch.build('chihuly-galleries', { matOverrides: { lettering: signMaterial() } });
    group.userData.sourceId = ID;
    ctx.add(group);
}

function signMaterial() {
    const c = canvas(1024, 80), g = c.getContext('2d');
    g.fillStyle = '#bbbcb8'; g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = '#33363a'; g.font = '600 42px sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('C H I H U L Y    G A R D E N  A N D  G L A S S', 512, 43, 976);
    return new THREE.MeshStandardMaterial({ map: canvasTexture(c), roughness: .68 });
}

function entrance(ctx, batch, plan) {
    const r = plan.hall.poly, light = '#bdc1be', frame = '#697376';
    // The south glazing sits behind the planted strip and sunshade.
    // Small offsets follow the actual change of alignment at the doorway.
    for (const [i, count] of [[13, 5], [14, 16], [15, 1]]) {
        const [x,z] = r[i], [u,v] = r[i+1], span = Math.hypot(u-x,v-z);
        const yaw = Math.atan2(v-z, x-u), pitch = span / count, top = plan.topAt(z);
        const sill = Math.max(ctx.ground.heightAt(x,z), ctx.ground.heightAt(u,v)) + .35;
        for (let k = 0; k < count; k++) {
            const t = (k+.5) / count, ax = lerp(x,u,t), az = lerp(z,v,t);
            batch.box(ax, sill, az+.032, pitch-.018, top-sill-.43, .042, '#345056', 'darkglass', yaw);
            batch.box(lerp(x,u,k/count), sill-.052, lerp(z,v,k/count)+.082, .069,
                top-sill-.28, .103, light, 'paint', yaw);
            if (k%4 === 0) batch.box(ax, sill-.13, az+.18, .16, top-sill-.08, .23, frame, 'metal', yaw);
        }
        batch.box((x+u)/2, top-.44, (z+v)/2+.09, span, .16, .16, frame, 'metal', yaw);
        batch.box((x+u)/2, sill-.12, (z+v)/2+.085, span, .12, .135, light, 'paint', yaw);
    }
    // Entrance faces east at the mapped end of footway 1479310931.
    const [x,z] = r[12], base = ctx.ground.heightAt(x,z), head = base + 4.18;
    const box = (out, along, y, width, h, d, col, key = 'paint') =>
        batch.box(x+out, y, z+along, d, h, width, col, key);
    const width = 7, projection = 4.85;
    box(.065, 0, base-.12, width, 4.3, .08, '#346064', 'darkglass');
    for (let j = -3; j <= 3; j++) box(.145,j,base,.068,4.18,.089,light);
    box(.145,0,base+2.46,width,.072,.09,light);
    for (const k of [-1, 1]) {
        box(.19,k,base,.09,2.47,.08,light);
        box(.19,k*.5,base+.078,.96,.15,.08,light);
        box(.22,k*.135,base+.85,.036,.55,.039,light);
        const foot = ctx.ground.heightAt(x+projection-.14,z+k*3.36);
        box(projection-.14,k*3.36,foot-.05,.16,head-foot+.05,.16,frame,'metal');
        ctx.circle(x+projection-.14,z+k*3.36,.12,head-foot,{source:ID,post:true});
    }
    box(projection/2,0,head,width+.1,.22,projection,'#50575b','metal');
    for (let j = 0; j < 6; j++) box(.32+j*.68,0,head-.11,width,.11,.074,frame,'metal');
    box(projection-.05,0,head-.27,width,.43,.113,light);
    box(projection+.021,0,head-.27,width,.43,.017,'#ffffff','lettering');
}

// The native extract keeps these pedestrian multipolygons as closed lines.
// Fill only the returns alongside this gallery, after the general park paint.
export function paintPromenade(ctx) {
    const { ways, areas } = ctx.data, P = ctx.painter;
    const entry = ways.find(w => w.id === 'r5914486' && w.k === 'pedestrian')?.pts;
    const walk = ways.find(w => w.id === 'r5919013' && w.k === 'pedestrian')?.pts;
    if (entry?.length === 116 && entry[59][0] === -47.2 && entry[85][0] === -48.8)
        P.poly(entry.slice(59,86), '#b5b1a8', 'slab');
    if (walk?.length === 69 && walk[18][0] === -38.2 && walk[54][0] === -40.4)
        P.poly([...walk.slice(0,19), ...walk.slice(54)], '#b5b1a8', 'slab');
    const path = ways.find(w => w.id === 'w511180797' && w.surface === 'asphalt');
    const surface = path && P.ops.find(op => op.pts === path.pts);
    if (surface) P.ops.push(surface);
    // The mapped planting sits between the wall and the steel posts. Add
    // it after culling procedural trees which would grow through the roof.
    const bed = areas.find(a => a.id === 'w394260001' && a.natural === 'scrub')?.poly;
    if (bed?.length !== 4) return;
    P.poly(bed, '#455735', 'grass');
    for (let i = 0; i < 26; i++) {
        const t = (i + .5) / 26;
        const x = lerp(bed[0][0], bed[3][0], t);
        const z = lerp(bed[0][1], bed[1][1], .49 + .095 * Math.cos(i*2));
        ctx.trees.push({ x,z,kind:'shrub',s:.53 + .15*Math.cos(i), c:i%6 < 2 ? '#774942' : '#395036' });
    }
}
