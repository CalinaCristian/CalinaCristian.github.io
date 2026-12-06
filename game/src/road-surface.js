// ============================================================================
//  ROAD SURFACE — what a carriageway is drawn with, shared by the district worlds (world.js) and the walk-only
//  visits (spots/roads.js): the ground grain tile, the road / junction / marking materials with their layering, the
//  paint colours and the marking dimensions (spec 11 R11.2, R11.3, R11.9)
// ============================================================================
import * as THREE from '../vendor/three.module.min.js';
import { isTouch, makeCanvasTexture } from './util.js';

/** kerb height: a sidewalk's top above its carriageway, metres (world-shared.js `Y.kerb`) */
export const KERB_M = 0.13;
/** carriageway paint: line half-width, zebra bar / pitch / length, stop-line depth, lane dash [mark, gap] per country */
export const MARK = { halfW: 0.06, zebraBar: 0.5, zebraPitch: 1.0, zebraLen: 2.8, zebraInset: 0.4, stop: 0.5, dashUS: [3, 9], dashRO: [3, 5], white: '#e9e9e6', yellow: '#e3b341', rail: '#55524e', ballast: '#6d6861' };
/** asphalt albedo per country (weathered asphalt is about 0.09 to 0.15 linear) and Portland-cement concrete */
export const ASPHALT = { US: '#535250', RO: '#5d5c5a', concrete: '#7c7a76' };

/**
 * The ground, carriageway, junction and marking materials. Strict layering (spec R11.2): ground / sidewalks (0) <
 * carriageways (-1) < junction pads (-2) < markings (-4), so coplanar pieces resolve the same way every frame.
 * render-weather.js finds `road`, `junction` and `markings` by name (wet film, puddles, light streaks, slush).
 */
export function roadSurfaceMaterials(noise = noiseTexture()) {
    const groundMat = new THREE.MeshLambertMaterial({ vertexColors: true, map: noise });
    const roadMat = new THREE.MeshLambertMaterial({ vertexColors: true, map: noise, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }); roadMat.name = 'road';
    const padMat = new THREE.MeshLambertMaterial({ vertexColors: true, map: noise, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }); padMat.name = 'junction';
    const marksMat = new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }); marksMat.name = 'markings';
    return { noise, groundMat, roadMat, padMat, marksMat };
}

/** The ground tile (roads, sidewalks, paving, grass: 8 m per repeat, tinted by vertex colours): per-texel grain, pits and
 *  light stones over three periodic value-noise octaves (6 cm aggregate, 33 cm patches, 1.6 m tone). Every layer wraps,
 *  so the tile has no seam, and nothing in it is a recognisable shape that would show the 8 m repeat down a street.
 *  1024 px (8 mm per texel) on desktop, 512 px on touch devices; the mean value is that of the tile it replaced. */
export function noiseTexture(size = isTouch() ? 512 : 1024) {
    // periodic value noise: a lattice of `cells` random values per side, smooth-interpolated, wrapping at the tile edge
    const octave = (cells) => {
        const g = new Float32Array(cells * cells); for (let i = 0; i < g.length; i++) g[i] = Math.random();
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
            const r = Math.random();
            const v = 243 + (Math.random() - 0.5) * 18 + fine(x, y) * 24 + patch(x, y) * 18 + tone(x, y) * 11 - (r < 0.03 ? 34 : 0) + (r > 0.98 ? 12 : 0);
            px[i] = px[i + 1] = px[i + 2] = v < 255 ? v : 255; px[i + 3] = 255;
        }
        ctx.putImageData(img, 0, 0);
    });
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = isTouch() ? 8 : 16; // (capped by the device's own maximum)
    return t;
}
