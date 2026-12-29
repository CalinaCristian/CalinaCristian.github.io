// ============================================================================
//  Spot context façades: whole storeys and bays, plain gables, night windows and a far look
//  (owner, 2026-11-15: "buildings are broken in cijmigiu", "arcul de triumb surrounding area is broken too --
//  buildings without roof that cut windows", "buildings in all tourist palces are broken (top window floor is cut)",
//  "also buildings in distance suck").
//
//  The OSM context buildings of every spot (osm.js buildBuildings, and the cached Seattle source
//  context) map their façade tile from the wall base at the style's storey height: v = (y − base) / (4 · floor). A wall
//  that is not a whole number of storeys high ends in a sliced row of windows under the roof; u restarts and is
//  rounded on every footprint edge, so a curved front mapped as many short OSM edges shows squeezed / stretched
//  window columns that change at each vertex (the front reads as folded); gable and roof walls carry the window grid
//  cut by the roof slope; and at night every façade repeats one 4 × 4 tile of lit windows (curtain walls ~55 % lit,
//  in diagonal stripes once a building is a few pixels wide).
//
//  osm.js / source-buildings.js / kit.js are hashed into the Seattle source-context cache, so the fix is a post-pass
//  over the finished meshes (UVs only: positions, triangles, colliders and the source footprints are unchanged) and
//  a shader patch on the façade materials, as the district worlds do (world-extrusion.js: whole storeys per wall,
//  world-materials.js: lit windows in runs per floor, distance-stable average glow):
//    · per building (wall quads sharing a base and connected through their corners) n = round(height / storey),
//      storey = height / n, so the top storey ends at the eaves with its full window and lintel;
//    · per façade run (consecutive edges turning less than 15°: the mapping kinks of one straight or gently curved
//      front) u runs on along the run with a whole number of bays;
//    · non-rectangular façade faces (gables, mansard / skillion walls) are plain wall (no window cut by the roof), and
//      below the wall base (the footprint's highest ground point) the wall is a plain plinth in the shader;
//    · night windows: lit per window run from a hash of the building, wall, storey and bay; the lit share varies per
//      building (dark and bright blocks, shops mostly lit); beyond ~3 px per window the façade fades to its average
//      colour and glow (no moiré, no speckle). Window masks separate the
//      painted wall from the frames and glass on the shared context tiles.
// ============================================================================
import * as THREE from '../../vendor/three.module.min.js';
import { finishWindowMap } from './window-finish.js';
import { edgeKey, layoutCounts, normalise, plainUV } from './facade-layout.js';
export { facadeStoreys } from './facade-layout.js';

const CONTEXT = /^(osm-buildings|source-context):f-/; // façade meshes of the OSM context only (heroes keep their own mapping)
const DONE = new WeakMap(); // uv array → its seed array (normalised once)
function mappedLevels(buildings) {
    const levels = new Map();
    for (const b of buildings) {
        const count = +(b.lv ?? b.reviewedFloors);
        if (!Number.isInteger(count) || count < 1 || b.part || b.hasParts || +b.minH > 0 || +b.minLv > 0 || !b.poly) continue;
        for (let i=0;i<b.poly.length;i++) {
            const [x,z] = b.poly[i], [u,v] = b.poly[(i+1)%b.poly.length], key = edgeKey(x,z,u,v);
            levels.set(key, levels.has(key) ? null : { count });
        }
    }
    return levels;
}

function noteShopTops(g, levels) {
    const P = g.attributes.position, I = g.index.array;
    for (let i=0;i+5<I.length;i+=6) {
        const a = I[i], b = a+1;
        if (I[i+3] !== a || a+3 >= P.count) continue;
        const record = levels.get(edgeKey(P.getX(a),P.getZ(a),P.getX(b),P.getZ(b)));
        if (record) record.shopTop = P.getY(a+2);
    }
}

// Seattle's shared, validated packet is ready before the local streets are
// built. Lay out the largest batches in parallel. A typed view into the
// 105 MB packet must never be transferred or posted by structured clone.
export function prepareSharedFacades(batches, pool, styleFor) {
    if (!pool || pool.size < 2) return;
    const jobs = [];
    for (const { key, attributes, index } of batches) {
        if (!key.startsWith('f-') || index.length < 100000) continue;
        const { position, uv } = attributes;
        if (!uv || position.itemSize !== 3 || uv.itemSize !== 2 || DONE.has(uv.array)) continue;
        jobs.push((async () => {
            try {
                const input = { type: 'facadeLayout', style: styleFor(key.slice(2)),
                    positions: position.array.slice(), uv: uv.array.slice(), index: index.slice() };
                const result = await pool.job(input, undefined, [input.positions.buffer, input.uv.buffer, input.index.buffer]);
                if (result.uv instanceof Float32Array && result.seeds instanceof Float32Array &&
                    result.uv.length === uv.array.length && result.seeds.length === uv.array.length && result.stats)
                    return [uv.array, result];
            } catch { /* missing worker, allocation or transfer failure: finish on the page */ }
        })());
    }
    if (!jobs.length) return;
    return async () => {
        // A suspended or outdated worker must not stall scene entry. Only
        // the synchronous finish pass can write into the live packet.
        let timer;
        const ready = await Promise.race([Promise.all(jobs), new Promise(resolve => {
            timer = setTimeout(() => resolve([]), 80);
        })]);
        clearTimeout(timer);
        return new Map(ready.filter(Boolean));
    };
}

/** Normalise the façade UVs of every context façade mesh under root and patch their materials. Returns stats. */
export function finishContextFacades(root, buildings = [], sourceBatches = [], prepared) {
    const t0 = performance.now();
    const levels = mappedLevels(buildings);
    // Seattle reuses vertex arrays across visits, but Pike and Space omit
    // different owners from their draw lists. Finish every wall in the
    // shared batch once, including walls omitted by the first visit.
    const complete = new Map();
    for (const batch of sourceBatches) {
        const uv = batch.attributes.uv;
        if (uv) complete.set(uv.array, batch.index);
    }
    const groups = new Map(), stats = { meshes: 0, ...layoutCounts(), ms: 0 };
    root.traverse((o) => {
        if (!o.isMesh || !CONTEXT.test(o.name || '') || Array.isArray(o.material)) return;
        const g = o.geometry, S = o.material?.userData?.style; if (!g?.index || !g.attributes.uv || !g.attributes.position) return;
        if (levels.size && o.name.startsWith('osm-buildings:') && (S?.shop || o.material?.name === 'old-town-shopfront-atlas')) noteShopTops(g, levels);
        if (!S) return;
        const key = g.attributes.uv; // Seattle source-context chunks share one attribute set per batch
        if (!groups.has(key)) groups.set(key, { S, meshes: [] });
        groups.get(key).meshes.push(o);
    });
    for (const grp of groups.values()) {
        // (the Seattle source-context packet keeps its arrays across visits: a second visit reuses the first result)
        const g0 = grp.meshes[0].geometry, U = g0.attributes.uv.array;
        const local = grp.meshes[0].name.startsWith('osm-buildings:') && !grp.S.shop;
        let seed = DONE.get(U);
        if (!seed) {
            const full = complete.get(U);
            const ready = full && !local && prepared?.get(U);
            if (ready) {
                U.set(ready.uv);
                seed = ready.seeds;
                for (const key of Object.keys(ready.stats)) stats[key] += ready.stats[key];
                stats.workerBatches = (stats.workerBatches || 0) + 1;
            } else {
                const indices = full ? [full] : grp.meshes.map(m => m.geometry.index.array);
                seed = normalise(g0.attributes.position, g0.attributes.uv, indices, grp.S, stats, local ? levels : null);
            }
            DONE.set(U, seed);
        } else stats.reused = (stats.reused || 0) + 1;
        const seedAttr = new THREE.BufferAttribute(seed, 2);
        for (const m of grp.meshes) {
            m.geometry.setAttribute('facadeSeed', seedAttr);
            patchWindowLights(m.material, finishWindowMap(m.material));
            stats.meshes++;
        }
        g0.attributes.uv.needsUpdate = true;
    }
    stats.ms = Math.round(performance.now() - t0);
    return stats;
}

// ---------------------------------------------------------------------------- night windows + far look (shader)
const PATCHED = new WeakSet();
// The six standard masks still painted by osm.js are deterministic. Read
// their brightest cell (column, row from bottom, pixels above 40/255) once
// in the browser check, instead of flushing every pending canvas on entry.
// A bespoke or differently sized atlas still needs the full scan below.
const maskSamples = new Map([
    ['facade-brick', [1, 3, 1092]], ['facade-parking', [3, 3, 2158]],
    ['facade-shop', [0, 3, 1912]], ['facade-bucshop', [0, 3, 1768]],
    ['facade-mall', [1, 3, 414]], ['facade-industrial', [1, 3, 678]],
]);
/** lit window shape: the brightest cell of the material's emissive tile (all cells share the window rectangle) */
function litCell(m) {
    const img = m.emissiveMap?.image; let best = [0, 0], bs = -1, frac = 0.3;
    const sample = maskSamples.get(m.name);
    if (sample && m.userData.shared && m.userData.nightWindows && m.emissiveMap.isCanvasTexture &&
        img?.width === 256 && img.height === 256) {
        return { cell: [sample[0],sample[1]], frac: sample[2] / 4096 };
    }
    try {
        const c = img.getContext ? img : null, g = c?.getContext('2d'); if (!g) return { cell: best, frac };
        const W = c.width, H = c.height, d = g.getImageData(0, 0, W, H).data, cw = W / 4, ch = H / 4;
        for (let fy = 0; fy < 4; fy++) for (let fx = 0; fx < 4; fx++) {
            let s = 0, lit = 0; for (let py = fy * ch; py < (fy + 1) * ch; py++) for (let px = fx * cw; px < (fx + 1) * cw; px++) { const o = (py * W + px) * 4, b = Math.max(d[o], d[o + 1], d[o + 2]); s += b; if (b > 40) lit++; }
            if (s > bs) { bs = s; best = [fx, 3 - fy]; frac = lit / (cw * ch); } // canvas row fy from the top = uv row 3 − fy
        }
    } catch { /* no pixel access: first cell, an estimated window share */ }
    return { cell: best, frac };
}
export function patchWindowLights(m, panes) {
    if (!m || PATCHED.has(m) || !m.map || !m.emissiveMap || !/^facade-/.test(m.name || '')) return false;
    PATCHED.add(m);
    const S = m.userData.style || {}, L = panes || litCell(m), share = S.shop ? 0.82 : S.curtain ? 0.26 : 0.3, run = S.curtain ? 3.0 : S.bloc ? 1.0 : 2.0, gain = S.curtain ? 0.4 : S.shop ? 1.0 : 0.85; // curtain walls: dim office light
    const prev = m.onBeforeCompile, key = m.customProgramCacheKey?.bind(m);
    m.onBeforeCompile = function (sh, r) {
        prev?.call(this, sh, r);
        if (!panes) sh.uniforms.ffLitCell = { value: new THREE.Vector2(L.cell[0], L.cell[1]) };
        sh.uniforms.ffPlain = { value: new THREE.Vector2(...plainUV(S)) };
        sh.uniforms.ffShare = { value: share }; sh.uniforms.ffRun = { value: run }; sh.uniforms.ffGain = { value: gain }; sh.uniforms.ffMaskAvg = { value: L.frac };
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 facadeSeed;\nflat varying vec2 vFfSeed;')
            .replace('#include <uv_vertex>', '#include <uv_vertex>\nvFfSeed = facadeSeed;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nflat varying vec2 vFfSeed;\nuniform vec2 ffLitCell, ffPlain; uniform float ffShare, ffRun, ffMaskAvg, ffGain;')
            .replace('#include <map_fragment>', `#include <map_fragment>
#ifdef USE_MAP
            { // far: the façade tile fades to its mean colour once a window cell covers less than ~3 px (no moiré)
              float ffCells = max(length(dFdx(vMapUv)), length(dFdy(vMapUv))) * 4.0;
              vec3 ffAvg = textureLod(map, vMapUv, 9.0).rgb;
              // below the wall base (the footprint's highest ground point) the wall is a plain plinth, not the tile's top row
              vec3 ffTo = vMapUv.y < 0.0 ? textureLod(map, ffPlain, 0.0).rgb : mix(sampledDiffuseColor.rgb, ffAvg, smoothstep(0.3, 0.8, ffCells));
              diffuseColor.rgb *= ffTo / max(sampledDiffuseColor.rgb, vec3(0.004)); }
#endif`)
            .replace('#include <emissivemap_fragment>', `
#ifdef USE_EMISSIVEMAP
            {
              vec2 ffU = vEmissiveMapUv * 4.0, ffId = floor(ffU), ffDx = dFdx(vEmissiveMapUv), ffDy = dFdy(vEmissiveMapUv);
              ${panes ? 'float ffMask = ffPane.r;' : `
              vec3 ffEm = textureGrad(emissiveMap, (ffLitCell + 0.02 + fract(ffU) * 0.96) * 0.25, ffDx, ffDy).rgb;
              float ffMask = max(ffEm.r, max(ffEm.g, ffEm.b));`}
              vec2 ffSeed = floor(vFfSeed + 0.5); // (whole, flat: an interpolated seed turns the hash below into per-pixel noise)
              float ffHb = fract(sin(dot(ffSeed, vec2(12.9898, 78.233))) * 43758.5453);           // the building
              float ffShareB = clamp(ffShare * mix(0.25, 1.75, ffHb), 0.0, 0.95);
              vec2 ffK = vec2(floor(ffId.x / ffRun), ffId.y);                                       // a room spans a few bays
              float ffH = fract(sin(dot(ffK + ffSeed * vec2(0.37, 1.91), vec2(127.1, 311.7))) * 43758.5453);
              float ffLit = step(ffH, ffShareB), ffH2 = fract(ffH * 13.7 + ffHb * 3.1);
              vec3 ffCol = ffH2 > 0.9 ? vec3(0.62, 0.74, 1.0) : mix(vec3(1.0, 0.6, 0.32), vec3(1.0, 0.84, 0.62), ffH2);
              float ffFar = smoothstep(0.3, 0.8, max(length(ffDx), length(ffDy)) * 4.0);
              totalEmissiveRadiance *= mix(ffMask * ffLit * ffCol, vec3(1.0, 0.74, 0.47) * ffMaskAvg * ffShareB * 0.7, ffFar) * ffGain * step(0.0, vEmissiveMapUv.y);
            }
#endif`);
        if (panes) {
            // Shift by whole bays only. A new start column changes curtains
            // between buildings without moving a frame across a corner.
            // Bloc balconies alternate with ordinary windows. Keep them in
            // register and leave the zero-seed sample on bare plaster.
            sh.uniforms.ffStride = { value: S.bloc ? 2 : 1 };
            sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float ffStride;')
                .replace('#include <uv_vertex>', `#include <uv_vertex>
                float ffPhase = mod((facadeSeed.x + 3.0 * facadeSeed.y) * ffStride, 4.0) * 0.25;
                vMapUv.x += ffPhase;
                vEmissiveMapUv.x += ffPhase;`);
            sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
                vec2 ffPane = texture2D(emissiveMap, vEmissiveMapUv).rg;
                float ffStep = max(length(dFdx(vMapUv)), length(dFdy(vMapUv))) * 4.0;
                float ffNear = step(0.0, vMapUv.y) * (1.0 - smoothstep(0.08, 0.3, ffStep));
                diffuseColor.rgb = mix(diffuseColor.rgb, sampledDiffuseColor.rgb, ffNear * ffPane.g);`);
        }
    };
    m.customProgramCacheKey = () => (key ? key() : '') + (panes ? '|facade-panes-1' : '|facade-finish-5');
    m.needsUpdate = true;
    return true;
}
