// Pacific Science Center. The two building=yes outlines cover open walkways.
// See research/seattle-pacsci-canopies.md for the plans, images and estimates.
import * as THREE from '../../../vendor/three.module.min.js';
import { GeoBatch, lerp, rng, polyBox } from '../kit.js';
import { declareInterior } from '../precip-shelter.js';
import { sourceRecord } from '../source-buildings.js';
import { spotWallColour } from '../wall-review.js';

const TENT = 'w231764935', WALK = 'w394955909';
const TERRACES = new Set(['w394955910', 'w394955911']);

// Register the standalone covers and terraces before the native building plan.
// Resolve their post heights after the scene has settled the terrain.
export function preparePacSciCanopies(ctx) {
    const covers = ctx.data.buildings.filter(b => !b.part && b.k === 'yes' &&
        ((b.id === TENT && b.amenity === 'shelter' && b.poly.length === 4) || b.id === WALK));
    const terraces = ctx.data.buildings.filter(b => TERRACES.has(b.id) && !b.part && b.k === 'yes' && b.poly.length === 4);
    for (const b of [...covers, ...terraces]) {
        ctx.skipBuildings.add(b.id);
        ctx.exclude.push(b.poly);
    }
    return () => {
        // The park polygon in the native extract is wider than its ways.
        // The footpath and service drive only exist in the surround, so
        // replay those exact paint operations over the park's grass.
        const {localData,surfaceOps} = ctx.extras.sourceContext;
        const paths = new Set(localData.ways.filter(w =>
            w.id === 'w965995386' || w.id === 'w239699002').map(w => w.pts));
        for (const op of surfaceOps) if (paths.has(op.pts)) ctx.painter.ops.push(op);
        // The mapped pedestrian area continues over the water at layer 1.
        // Follow just the dry shore bounded by its two shared pool corners.
        const court = ctx.data.ways.find(w => w.id === 'r5919014')?.pts;
        const pool = ctx.data.areas.find(a => a.id === 'w1464047117')?.poly;
        if (court && pool?.length === 14) {
            const corner = ([x, z]) => court.findIndex(p => p[0] === x && p[1] === z);
            const start = corner(pool[11]), end = corner(pool[10]);
            if (start >= 0 && end > start) pave(ctx, court.slice(start, end + 1));
        }
        if (terraces.length) buildTerraces(ctx, terraces);
        for (const b of covers) {
            const batch = new GeoBatch(), tent = b.id === TENT;
            const name = tent ? 'pacsci-picnic-shelter' : 'pacsci-denny-canopy';
            const { datum, height, bottom } = sourceRecord(b, 0, ctx.ground);
            const eave = datum + (tent ? 3.1 : height);
            const post = (x, z, width) => {
                const foot = ctx.ground.heightAt(x, z) - .08;
                const top = eave + (tent ? .035 : -.15);
                batch.box(x, foot, z, width, top - foot, width, '#d2d2ca', 'paint');
                ctx.circle(x, z, width * .7, eave - foot, { source: b.id, post: true });
            };
            if (tent) picnicShelter(batch, b.poly, eave, post);
            else {
                walkway(batch, b.poly, eave, post);
                // The north edge steps around the piers. Paving continues
                // across those short returns up to the concrete facade.
                const bounds = polyBox(b.poly);
                pave(ctx, [[bounds.x0,bounds.z0],[bounds.x1,bounds.z0],
                    [bounds.x1,bounds.z1],[bounds.x0,bounds.z1]]);
            }
            const group = batch.build(name);
            group.userData.sourceId = b.id;
            ctx.add(group);
            declareInterior(ctx, { name, poly: b.poly, y0: bottom, y1: eave });
        }
    };
}

// The native terrain ends partway through the courtyard. Apply the same
// paving to the adjoining source tile without disturbing the walking grade.
function pave(ctx, poly) {
    const op = { t: 'poly', poly, color: '#aaa699', mask: 'slab', sourceBounds: polyBox(poly) };
    ctx.painter.ops.push(op);
    ctx.extras.sourceContext.surfaceOps.push(op);
}

// One metre of exposed aggregate. Small stones, dark joints, and mipmaps
// that converge on the reviewed wall colour as the camera pulls away.
function aggregateMaterial() {
    const size = 128, pixels = new Uint8Array(size * size * 4), random = rng(1962);
    let sum = 0;
    for (let z = 0; z < size; z += 4) for (let x = 0; x < size; x += 4) {
        const cx = 1 + random(), cy = 1 + random(), stone = 100 + 125 * random();
        for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
            const k = ((z + j) * size + ((x + i + (z % 8 ? 2 : 0)) % size)) * 4;
            const value = Math.hypot(i - cx, j - cy) < 1.86 ? stone + j * 9 : 80 + random() * 42;
            pixels[k] = pixels[k + 1] = pixels[k + 2] = value;
            pixels[k + 3] = 255;
            sum += pixels[k];
        }
    }
    const map = new THREE.DataTexture(pixels, size, size);
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.magFilter = THREE.LinearFilter;
    map.minFilter = THREE.LinearMipmapLinearFilter;
    map.generateMipmaps = map.needsUpdate = true;
    const material = new THREE.MeshStandardMaterial({ map, roughness: .96, vertexColors: true });
    material.color.setScalar(255 * size * size / sum);
    material.name = 'pacsci-exposed-aggregate';
    return material;
}

function buildTerraces(ctx, terraces) {
    const batch = new GeoBatch();
    for (const b of terraces) {
        const { bottom, datum, height } = sourceRecord(b, 0, ctx.ground);
        const top = datum + height;
        batch.prism(b.poly, bottom, top, spotWallColour(b), 'aggregate', { noTop: true });
        batch.flat(b.poly, top, b.rc, 'roofs');
        ctx.poly(b.poly, { source: b.id, y0: bottom, y1: top, solid: true });
        ctx.ground.addPoly(b.poly, top, bottom, { source: b.id });
        // Shallow vertical panel joints on the Denny Way elevation.
        const [a, c] = [...b.poly].sort((p, q) => q[1] - p[1]);
        const n = Math.round(Math.hypot(c[0] - a[0], c[1] - a[1]) / 3);
        for (let i = 1; i < n; i++) {
            const x = lerp(a[0], c[0], i / n), z = lerp(a[1], c[1], i / n);
            batch.box(x, bottom, z + .045, .105, top - bottom, .12, '#696860');
        }
    }
    ctx.add(batch.build('pacsci-terraces', { matOverrides: { aggregate: aggregateMaterial() } }));
}

function picnicShelter(batch, ring, y, post) {
    // Low, four-sided fabric roof with a short ridge, blue panels and pale ribs.
    const cx = ring.reduce((x, p) => x + p[0], 0) / 4;
    const cz = ring.reduce((z, p) => z + p[1], 0) / 4;
    const corners = ring.map(([x, z]) => [x, y, z]);
    const ridge = ring.map(([x, z]) => [lerp(cx, x, .025), y + 1.05, lerp(cz, z, .24)]);
    for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4, a = corners[i], b = corners[j], c = ridge[j], d = ridge[i];
        batch.quad(a, d, c, b, '#799eca', 'fabric');
        batch.quad(a, b, c, d, '#547397', 'fabric');
        batch.rod(a, b, .075, '#dce1df', 'paint', 6);
        batch.rod(a, d, .035, '#dce1df', 'paint', 5);
        post(lerp(cx, a[0], .97), lerp(cz, a[2], .97), .14);
    }
    batch.prism(ridge.map(([x, , z]) => [x, z]), y + 1, y + 1.05, '#c7d6de', 'fabric', { bottom: true });
}

function walkway(batch, ring, y, post) {
    // The stepped north side reaches Building 3. Carry the uninterrupted south
    // beam on the outer line of columns, leaving the entrance and path open.
    batch.prism(ring, y - .15, y, '#bdbdb4', 'paint', { bottom: true });
    const [a, b] = ring.map((p, i) => [p, ring[(i + 1) % ring.length]])
        .reduce((best, pair) => Math.abs(pair[0][0] - pair[1][0]) > Math.abs(best[0][0] - best[1][0]) ? pair : best);
    const dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz);
    const yaw = Math.atan2(-dz, dx), bays = Math.round(length / 4.5);
    batch.box((a[0] + b[0]) / 2, y - .35, (a[1] + b[1]) / 2 - .27,
        length, .2, .2, '#888981', 'paint', yaw);
    for (let i = 0; i <= bays; i++) {
        const t = (.46 + (length - .92) * i / bays) / length;
        const x = a[0] + t * dx, z = a[1] + t * dz;
        post(x, z - .27, .21);
        batch.box(x, y - .31, z - 1.26, .13, .16, 2.45, '#8e908d', 'paint', yaw);
    }
}
