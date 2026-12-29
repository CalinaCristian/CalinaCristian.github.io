// ============================================================================
//  MoPOP's skin (r3-sea-spots-b-4): the seven mapped lobes (OSM building:part w1534908988–94, colours and heights as
//  tagged) as continuous curved metal masses instead of straight prisms with flat or tagged-shape roofs. Source: the
//  dossier's panorama notes ("iridescent purple-bronze and silver, continuous curved lobes"; Wikipedia: 21,000 stainless
//  steel and painted aluminium shingles on 3,000 panels). Each lobe keeps its OSM footprint and height: the footprint's
//  corners are rounded (Chaikin). Sky Church has a near-vertical lip, and the north wing flares above its glazed doors.
//  See research/mopop-west.md for the plaza views. Bulge, lean, crown profile, shingle size, the metal's
//  sheen and how far the tagged colours are toned toward polished metal are estimates.
// ============================================================================
import * as THREE from '../../../vendor/three.module.min.js';
import { canvas, canvasTexture, GeoBatch, rng } from '../kit.js';

export const MOPOP_LOBES = ['w1534908988', 'w1534908989', 'w1534908990', 'w1534908991', 'w1534908992', 'w1534908993', 'w1534908994'];
// profile up the lobe: [height fraction, scale about the footprint centre]
const PROFILE = [[0, 1], [0.12, 1.035], [0.3, 1.06], [0.5, 1.055], [0.66, 1.02], [0.78, 0.95], [0.87, 0.84], [0.93, 0.7], [0.975, 0.48], [0.995, 0.22]];
const LEAN = 1.6; // m at the top, away from the building's middle
const SKY = 'w1534908988', NORTH = 'w1534908989';
// The nearly cylindrical drum stays wide right up to the rim. Keep as many
// stations as the rest of the shells so contact sampling uses the same stride.
const DRUM = [[0,1],[.10,1],[.20,1],[.33,1.002],[.51,1.007],[.68,1.015],[.84,1.021],[.968,1.018],[.99,1.006],[.995,.88]];
const SKY_TINTS = ['#38115c','#691681','#9a20cc','#dc23bd','#fc3899','#ff6468','#ff904c','#ffb168','#efa963','#b86459']
    .map(c => new THREE.Color(c));

function chaikin(P, it = 2) {
    let r = P;
    for (let k = 0; k < it; k++) { const o = []; for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; o.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); } r = o; }
    return r;
}
const area2 = (P) => P.reduce((s, p, i) => s + p[0] * P[(i + 1) % P.length][1] - P[(i + 1) % P.length][0] * p[1], 0);
function centroidA(P) { let A = 0, x = 0, z = 0; for (let i = 0; i < P.length; i++) { const [ax, az] = P[i], [bx, bz] = P[(i + 1) % P.length], c = ax * bz - bx * az; A += c; x += (ax + bx) * c; z += (az + bz) * c; } return Math.abs(A) < 1e-6 ? P[0] : [x / (3 * A), z / (3 * A)]; }

function shingleTexture(sky = false) {
    const c = canvas(256, 256), g = c.getContext('2d'), r = rng(1999);
    // Near-square shingles follow the vertical panel runs. Each column
    // has a slightly different reveal and the edges catch alternating light.
    g.fillStyle = '#888282'; g.fillRect(0, 0, 256, 256);
    const step = sky ? 16 : 32;
    for (let x = 0; x < 256; x += step) {
        const start = Math.floor(r() * 8), shade = 208 + r() * 20;
        const band = sky ? r() - .5 : 0;
        for (let y = start; y < 256; y += step) {
            const s = Math.floor(shade + r() * 26);
            // Vary the warmth both between columns and within each run.
            // The specular highlights still move with the viewer and sun.
            const warmth = sky ? band * .62 + (r() - .5) * .8 : 0;
            const channel = shift => Math.max(0, Math.min(255, Math.round(s + shift * warmth)));
            for (const yy of y > 256 - step ? [y, y - 256] : [y]) {
                g.fillStyle = `rgb(${channel(88)},${channel(122)},${channel(-127)})`;
                g.fillRect(x + .35, yy + .35, step - .35, step - .35);
                g.fillStyle = 'rgba(255,255,255,.31)'; g.fillRect(x + 1, yy + 1, step - 1, .6);
                g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(x + step - 1, yy + 1, 1, step - 1);
            }
        }
    }
    return canvasTexture(c, { repeat: true });
}

// Project out from the smoothed ring, using the same normal on either side
// of a shared vertex. The plinth and the glass meet the wall without cracks.
function point(P, i, y, inset) {
    const a = P[(i + P.length - 1) % P.length], b = P[(i + 1) % P.length];
    const dx = b[0] - a[0], dz = b[1] - a[1], s = inset / Math.hypot(dx, dz);
    return [P[i][0] + s * dz, y, P[i][1] - s * dx];
}

function plazaBase(batch, P, ground) {
    // Exposed concrete follows the west arc only. Sink the inner lip into
    // the shinier metal to cover the junction on sloping terrain.
    for (let i = 0; i < P.length; i++) {
        const j = (i + 1) % P.length;
        if (P[i][0] > 55 || P[j][0] > 55) continue;
        const a = ground.walkTop(...P[i]), b = ground.walkTop(...P[j]);
        const l = point(P,i,a + .96,.13), r = point(P,j,b + .96,.13);
        batch.quad(point(P,i,a - .35,.13),l,r,point(P,j,b - .35,.13),'#83817f');
        batch.quad(l,point(P,i,a + .96,-.05),point(P,j,b + .96,-.05),r,'#b3b0a8');
    }
}

// A row of glazed doors with an upper transom and diagonal stays. The
// closed doors share the museum collider, and the canopy is overhead.
function plazaEntry(batch, P, ground, soffit) {
    const bays = P.map(([x,z],i) => ({x,z,i})).filter(p => p.x > 45 && p.x < 52 && p.z > -126.5);
    if (bays.length < 3) return;
    const sill = Math.min(...bays.map(p => ground.walkTop(p.x,p.z))) - .15;
    const steel = '#a4acac', top = sill + 2.65;
    for (const {i} of bays) {
        const j = (i + 1) % P.length;
        const a = (y,d=.05) => point(P,i,y,d), b = (y,d=.05) => point(P,j,y,d);
        const post = (u,v,r) => batch.rod(u,v,r,steel,'metal',6);
        post(a(sill,.09),a(soffit,.09),.055);
        if (!bays.some(p => p.i === j)) continue;
        batch.quad(a(sill),a(top),b(top),b(sill),'#263c46','glass');
        batch.quad(a(top),a(soffit),b(soffit),b(top),i % 2 ? '#486477' : '#405664','glass');
        for (const y of [sill + .33, sill + 1.05, top, top + .8, soffit - .15]) post(a(y,.095),b(y,.095),.048);
        post(a(top + .8,.12),b(soffit - .15,.12),.025);
        if (i % 2) post(a(sill + .84,.16),a(sill + 1.44,.16),.022);
    }
}

// Read the base from the actual skin at waist height. The sloping plaza
// intersects different rows of a lobe at its uphill and downhill ends.
function shellContact(pos, count, ground) {
    const stride = 3 * (count + 1);
    return Array.from({ length: count }, (_, i) => {
        let x = pos[3 * i], z = pos[3 * i + 2];
        // Re-sample the ground once after moving out to the curved wall.
        for (let k = 0; k < 2; k++) {
            const y = ground.walkTop(x, z) + 0.9;
            let row = 0;
            while (row < PROFILE.length - 2 && pos[3 * i + (row + 1) * stride + 1] < y) row++;
            const a = 3 * i + row * stride, b = a + stride;
            const t = Math.max(0, Math.min(1, (y - pos[a + 1]) / (pos[b + 1] - pos[a + 1])));
            x = pos[a] + (pos[b] - pos[a]) * t;
            z = pos[a + 2] + (pos[b + 2] - pos[a + 2]) * t;
        }
        return [x, z];
    });
}

/** draws the lobes; returns stats. Callers add MOPOP_LOBES to ctx.skipBuildings before ctx.osmBackdrop(). */
export function mopopSkin(ctx) {
    const d = ctx.data, g = ctx.ground, lobes = MOPOP_LOBES.map((id) => d.buildings.find((b) => b.id === id)).filter((b) => b?.poly?.length > 2);
    if (!lobes.length) return null;
    let mx = 0, mz = 0; for (const b of lobes) { const c = centroidA(b.poly); mx += c[0] / lobes.length; mz += c[1] / lobes.length; }
    const trim = new GeoBatch();
    const mat = new THREE.MeshPhysicalMaterial({ vertexColors: true, map: shingleTexture(), metalness: .68, roughness: .39, iridescence: .52, iridescenceIOR: 1.6, iridescenceThicknessRange: [220, 680], envMapIntensity: 1.16 });
    mat.name = 'mopop-skin'; mat.userData.nightWindows = false;
    const skyMetal = mat.clone();
    skyMetal.map = shingleTexture(true);
    skyMetal.metalness = .34;
    skyMetal.iridescence = .66;
    skyMetal.roughness = .35;
    const tone = new THREE.Color('#b8b6b0'), col = new THREE.Color(), out = [];
    for (const b of lobes) {
        let P = chaikin(b.poly, 2); if (area2(P) < 0) P = P.slice().reverse();
        const [cx, cz] = centroidA(P), H = b.h || 18, y0 = Math.min(...b.poly.map(([x, z]) => g.heightAt(x, z))) - 0.3;
        let lx = cx - mx, lz = cz - mz; const L = Math.hypot(lx, lz) || 1; lx /= L; lz /= L;
        col.set(b.c || '#a0a0a0').lerp(tone, b.c === 'silver' ? 0 : 0.18);
        const drum = b.id === SKY && b.c === 'maroon', entrance = b.id === NORTH;
        const profile = drum ? DRUM : PROFILE, lean = drum ? .45 : LEAN;
        const M = P.length, rows = profile.length, pos = [], uv = [], idx = [], cols = [];
        let per = 0; const run = [0]; for (let i = 0; i < M; i++) { per += Math.hypot(P[(i + 1) % M][0] - P[i][0], P[(i + 1) % M][1] - P[i][1]); run.push(per); }
        const repeats = Math.max(1, Math.round(per / (drum ? 15 : 7.5))), tint = col.clone();
        for (let k = 0; k < rows; k++) {
            const [t, s] = profile[k], y = y0 + .3 + (H - .3) * t - (k === 0 ? .3 : 0);
            for (let i = 0; i <= M; i++) {
                const [px, pz] = P[i % M], phase = 2 * Math.PI * run[i] / per;
                let x = cx + (px - cx) * s + lx * lean * t * t;
                let z = cz + (pz - cz) * s + lz * lean * t * t;
                let py = y;
                tint.copy(col);
                if (drum) {
                    // Warm highlights on the lip and violet reflections near
                    // the plaza. Preserve the underlying maroon tag.
                    const light = 1.03 + .1 * Math.sin(phase*7 + t) + .06 * Math.cos(phase*13);
                    tint.lerp(SKY_TINTS[k], .94).multiplyScalar(light);
                } else if (entrance) {
                    const w = THREE.MathUtils.smoothstep(pz,-131,-126.5) * (1 - THREE.MathUtils.smoothstep(px,52,54.5));
                    // Hold the closed doors plumb. Project the next metal
                    // course above them, then fold the hood back into the roof.
                    if (k <= 3) {
                        x += (px - x) * w;
                        z += (pz - z) * w;
                    } else if (k === 4 || k === 5) {
                        const wave = Math.sin((px - 47) * .65);
                        x -= w * (k === 4 ? 2.75 : 1.95);
                        z += w * (k === 4 ? 1.35 : .95);
                        py -= w * (k === 4 ? 2.86 + .54 * wave : 1.6 + .72 * wave);
                    }
                }
                pos.push(x, py, z);
                uv.push(run[i] * repeats / per, py / (drum ? 18.4 : 6.3));
                cols.push(tint.r, tint.g, tint.b);
            }
        }
        if (drum) plazaBase(trim, P, g);
        if (entrance) plazaEntry(trim, P, g, y0 + .3 + (H - .3) * PROFILE[3][0]);
        const apex = pos.length / 3; pos.push(cx + lx * lean, y0 + H, cz + lz * lean); uv.push(0, (y0 + H) / 6.3); cols.push(col.r, col.g, col.b);
        for (let k = 0; k < rows - 1; k++) for (let i = 0; i < M; i++) { const a = k * (M + 1) + i, b2 = a + 1, c = a + M + 1, e = c + 1; idx.push(a, b2, e, a, e, c); }
        for (let i = 0; i < M; i++) { const a = (rows - 1) * (M + 1) + i; idx.push(a, a + 1, apex); }
        const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); geo.setIndex(idx);
        geo.computeVertexNormals();
        // outward faces: CCW footprint in x/z with +y up winds the quads inward, so flip if the first normal points to the centre
        { const N = geo.attributes.normal, i0 = (M + 1) * 2, px = pos[i0 * 3] - cx, pz = pos[i0 * 3 + 2] - cz; if (N.getX(i0) * px + N.getZ(i0) * pz < 0) { const ix = geo.index.array; for (let i = 0; i < ix.length; i += 3) { const tt = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = tt; } geo.computeVertexNormals(); } }
        // the seam column (i = 0 and i = M share a position): average their normals so the lobe has no shading seam
        { const N = geo.attributes.normal; for (let k = 0; k < rows; k++) { const a = k * (M + 1), e = a + M; const nx = N.getX(a) + N.getX(e), ny = N.getY(a) + N.getY(e), nz = N.getZ(a) + N.getZ(e), l = Math.hypot(nx, ny, nz) || 1; N.setXYZ(a, nx / l, ny / l, nz / l); N.setXYZ(e, nx / l, ny / l, nz / l); } }
        const me = new THREE.Mesh(geo, drum ? skyMetal : mat); me.name = 'mopop-lobe:' + b.id; me.castShadow = true; me.receiveShadow = true; ctx.add(me);
        ctx.poly(shellContact(pos, M, g), { y0: y0 - 1, y1: y0 + H, source: b.id });
        out.push({ id: b.id, colour: b.c || null, h: H, verts: pos.length / 3 });
    }
    ctx.add(trim.build('mopop-plaza'));
    return { lobes: out, basis: 'OSM parts (footprint, height, colour); curved skin from the panorama notes; profile estimated' };
}
