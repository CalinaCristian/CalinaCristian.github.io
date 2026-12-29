// ============================================================================
//  ROAD SURFACE — what a carriageway is drawn with, shared by the district worlds (world.js) and the walk-only
//  visits (spots/roads.js): the ground grain tile, the road / junction / marking materials with their layering, the
//  paint colours and the marking dimensions (spec 11 R11.2, R11.3, R11.9)
// ============================================================================
import * as THREE from '../vendor/three.module.min.js';
import { isTouch, makeCanvasTexture, makeRng } from './util.js';

/** kerb height: a sidewalk's top above its carriageway, metres (world-shared.js `Y.kerb`) */
export const KERB_M = 0.13;
/** carriageway paint: line half-width, zebra bar / pitch / length, stop-line depth, lane dash [mark, gap] per country */
export const MARK = { halfW: 0.06, zebraBar: 0.5, zebraPitch: 1.0, zebraLen: 2.8, zebraInset: 0.4, stop: 0.5, dashUS: [3, 9], dashRO: [3, 5], white: '#e9e9e6', yellow: '#e3b341', rail: '#55524e', ballast: '#6d6861' };
/** asphalt albedo per country (weathered asphalt is about 0.09 to 0.15 linear) and Portland-cement concrete */
export const ASPHALT = { US: '#535250', RO: '#5d5c5a', concrete: '#7c7a76' };

// These meshes are baked in world metres. The same stone continues across a pad and through the
// paint. Vertical kerb faces take their second coordinate from height instead of stretching a row.
function streetGrain(sh) {
    sh.vertexShader = sh.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>
        #ifdef USE_MAP
            vMapUv = (position.xz + (normal.y < 0.85 ? normal.xz * position.y : vec2(0.0))) * 0.125;
        #endif`);
}

// Reuse the road mesh's UVs for the position across a carriageway in lanes and the number
// of lanes. Zero means an untracked surface. A broad pair of tyre paths picks up a little
// rubber, broken up by the same aggregate as the asphalt. Filter before it becomes subpixel.
function travelledSurface(sh) {
    streetGrain(sh);
    sh.vertexShader = 'varying vec2 vRoadLane;\n' + sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvRoadLane = uv;');
    sh.fragmentShader = 'varying vec2 vRoadLane;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        #ifdef USE_MAP
        float laneX = vRoadLane.x;
        float laneEdge = min(laneX, vRoadLane.y - laneX);
        float footprint = 1.0 - smoothstep(0.05, 0.24, fwidth(laneX));
        float track = abs(abs(fract(laneX) - 0.5) - 0.235);
        float rubber = (1.0 - smoothstep(0.01, 0.18, track)) * smoothstep(0.0, 0.12, laneEdge);
        diffuseColor.rgb *= 1.0 - rubber * footprint * (0.19 - 0.105 * sampledDiffuseColor.g);
        #endif`);
}

/** Only streets whose lane field is unambiguous get wheel wear. Skip complex tapers, medians,
 *  junctions and unpaved or service ways. A shoulder is outside the travelled lanes. */
export function ribbonWear(e, shoulder) {
    const n = e.lanesF + e.lanesB, width = e.wL + e.wR;
    if (e.unpaved || e.junctionInterior || e.type === 'service' || e.taperL || e.taperR ||
        e.median > 0 || !(n > 0 && e.laneW >= 2.5 && Math.abs(width - n * e.laneW) < 0.1)) return [0, 0, 0];
    const extra = shoulder / e.laneW;
    return [-extra, n + extra, n];
}

/**
 * The ground, carriageway, junction and marking materials. Strict layering (spec R11.2): ground / sidewalks (0) <
 * carriageways (-1) < junction pads (-2) < markings (-4), so coplanar pieces resolve the same way every frame.
 * render-weather.js finds `road`, `junction` and `markings` by name (wet film, puddles, light streaks, slush).
 */
export function roadSurfaceMaterials(noise = noiseTexture()) {
    const groundMat = new THREE.MeshLambertMaterial({ vertexColors: true, map: noise });
    const roadMat = new THREE.MeshLambertMaterial({ vertexColors: true, map: noise, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }); roadMat.name = 'road';
    const padMat = new THREE.MeshLambertMaterial({ vertexColors: true, map: noise, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }); padMat.name = 'junction';
    const marksMat = new THREE.MeshLambertMaterial({ vertexColors: true, map: noise, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }); marksMat.name = 'markings';
    marksMat.color.setScalar(1.07); // retain bright white and yellow paint over the grain (mean ≈ 0.88 linear)
    for (const mat of [groundMat, padMat, marksMat]) {
        mat.onBeforeCompile = streetGrain;
        mat.customProgramCacheKey = () => 'streetGrain1';
    }
    roadMat.onBeforeCompile = travelledSurface;
    roadMat.customProgramCacheKey = () => 'travelledSurface1';
    return { noise, groundMat, roadMat, padMat, marksMat };
}

/** The ground tile (roads, sidewalks, paving, grass: 8 m per repeat, tinted by vertex colours): per-texel grain, pits and
 *  light stones over three periodic value-noise octaves (6 cm aggregate, 33 cm patches, 1.6 m tone). Every layer wraps,
 *  so the tile has no seam, and nothing in it is a recognisable shape that would show the 8 m repeat down a street.
 *  1024 px (8 mm per texel) on desktop, 512 px on touch devices; the mean value is that of the tile it replaced. */
export function noiseTexture(size = isTouch() ? 512 : 1024) {
    // The mix stays the same after a district reload. Keep this generator separate from the simulation RNG.
    const rng = makeRng(0x524f4144);
    // periodic value noise: a lattice of `cells` random values per side, smooth-interpolated, wrapping at the tile edge
    const octave = (cells) => {
        const g = new Float32Array(cells * cells); for (let i = 0; i < g.length; i++) g[i] = rng();
        const k = cells / size;
        return (x, y) => {
            const fx = x * k, fy = y * k, x0 = Math.floor(fx), y0 = Math.floor(fy), x1 = (x0 + 1) % cells, y1 = (y0 + 1) % cells;
            let tx = fx - x0, ty = fy - y0; tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
            const a = g[y0 * cells + x0], b = g[y0 * cells + x1], c = g[y1 * cells + x0], d = g[y1 * cells + x1];
            return a + (b - a) * tx + (c - a + (a - b + d - c) * tx) * ty - 0.5;
        };
    };
    const t = makeCanvasTexture(size, size, (ctx, w, h) => {
        const img = ctx.createImageData(w, h), px = img.data, fine = octave(128), patch = octave(24), tone = octave(5);
        for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
            // Cool mineral chips in a warmer binder. Cluster the tiny pits in coarser patches
            // without baking in a recognisable crack or stain that would repeat every 8 m.
            // Split a single RNG word into two independent 16-bit values.
            const sample = rng() * 65536, jitter = Math.floor(sample), r = sample - jitter;
            const stone = fine(x, y), binder = patch(x, y);
            const pit = r < 0.044 - stone * 0.07;
            const v = 245 + (jitter / 65536 - 0.5) * 24 + stone * 34 + binder * 22 + tone(x, y) * 13 - (pit ? 48 : 0);
            const warmth = binder * 9 - stone * 6;
            px[i] = v + warmth; px[i + 1] = v; px[i + 2] = v - warmth; px[i + 3] = 255;
        }
        ctx.putImageData(img, 0, 0);
    });
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = isTouch() ? 8 : 16; // (capped by the device's own maximum)
    return t;
}
