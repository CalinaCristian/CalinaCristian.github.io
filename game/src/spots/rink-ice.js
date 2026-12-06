// What a rink's ice looks like (skate-rink.js builds the rink): the sheet itself, the marks blades leave on it, the
// spray of a hard stop, and at night the lights mirrored in it.
//
//   iceSheet(ring, y, { floods })     the ice: pale blue-white and glossy (it mirrors the sky at a low angle), with old
//                                     skate arcs, snow dust drifted along the boards, and at night the floodlights' pools
//   bladeMarks(y, n)                  fading blade lines: mark(id, x, z, on) per foot per frame
//   iceSpray(y, n)                    the ice a stopping blade throws: burst(x, z, dx, dz, n)
//   iceGlints(ring, y, lights)        each light's reflection, drawn on the ice where the eye sees it (one instanced quad
//                                     per light at the mirror point between the eye and the light, drawn out toward the
//                                     eye as scratched ice does): no second render of the scene
import * as THREE from '../../vendor/three.module.min.js';

const centreOf = (ring) => [ring.reduce((a, p) => a + p[0], 0) / ring.length, ring.reduce((a, p) => a + p[1], 0) / ring.length];
/** the outline moved `d` m toward the inside (vertex for vertex) */
export function insetRing(ring, d) {
    const n = ring.length, [cx, cz] = centreOf(ring);
    return ring.map((p, i) => { const a = ring[(i + n - 1) % n], b = ring[(i + 1) % n]; let nx = -(b[1] - a[1]), nz = b[0] - a[0]; const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l; if (nx * (cx - p[0]) + nz * (cz - p[1]) < 0) { nx = -nx; nz = -nz; } return [p[0] + nx * d, p[1] + nz * d]; });
}
const NIGHT = { value: 0 }; // (one night factor for everything on the rink: skate-rink.js sets it)
export const rinkNight = NIGHT;
const TONE = '#include <tonemapping_fragment>\n#include <colorspace_fragment>';
const NOISE = `
    float icH(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    vec2 icH2(vec2 p) { return vec2(icH(p), icH(p + 17.3)); }
    float icN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(icH(i), icH(i + vec2(1.0, 0.0)), f.x), mix(icH(i + vec2(0.0, 1.0)), icH(i + vec2(1.0, 1.0)), f.x), f.y); }`;

export const MAX_FLOODS = 10;
/** floods: [{ x, z }] the middle of each floodlight's pool on the ice */
export function iceSheet(ring, y, { floods = [], band = 3 } = {}) {
    const inner = insetRing(ring, band), n = ring.length, pos = [], edge = [], idx = [];
    for (const [x, z] of ring) { pos.push(x, y, z); edge.push(0); }
    for (const [x, z] of inner) { pos.push(x, y, z); edge.push(1); }
    let area = 0; for (let i = 0; i < n; i++) { const a = ring[i], b = ring[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; if (area > 0) idx.push(i, n + i, j, j, n + i, n + j); else idx.push(i, j, n + i, j, n + j, n + i); }
    for (const t of THREE.ShapeUtils.triangulateShape(inner.map(([x, z]) => new THREE.Vector2(x, z)), [])) idx.push(n + t[0], n + t[1], n + t[2]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aEdge', new THREE.Float32BufferAttribute(edge, 1)); g.setIndex(idx);
    // (every face up, whatever way the outline and the triangulation run)
    { const I = g.index.array, P = pos; for (let t = 0; t < I.length; t += 3) { const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3; if ((P[b + 2] - P[a + 2]) * (P[c] - P[a]) - (P[b] - P[a]) * (P[c + 2] - P[a + 2]) < 0) { const k = I[t + 1]; I[t + 1] = I[t + 2]; I[t + 2] = k; } } }
    g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(pos.length).map((_, i) => i % 3 === 1 ? 1 : 0), 3));
    const m = new THREE.MeshStandardMaterial({ color: '#cfe6f2', roughness: .13, metalness: .06, envMapIntensity: 1.9, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    const fl = new Array(MAX_FLOODS).fill(0).map((_, i) => new THREE.Vector3(floods[i]?.x ?? 0, floods[i] ? 1 : 0, floods[i]?.z ?? 0));
    m.onBeforeCompile = (sh) => {
        sh.uniforms.uIceNight = NIGHT; sh.uniforms.uIceFloods = { value: fl };
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aEdge; varying vec3 vIceP; varying float vIceEdge;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvIceP = (modelMatrix * vec4(position, 1.0)).xyz; vIceEdge = aEdge;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
            varying vec3 vIceP; varying float vIceEdge; uniform float uIceNight; uniform vec3 uIceFloods[${MAX_FLOODS}]; float icRough;${NOISE}
            // old skate marks: half-circle arcs of every size, a few to a 4 m cell
            float icArcs(vec2 p, float S, float w, float fw) { vec2 id = floor(p / S); float a = 0.0;
                for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 c = id + vec2(float(i), float(j)), h = icH2(c), ctr = (c + h) * S; float r = S * (0.22 + 0.75 * icH(c + 7.7)), d = length(p - ctr);
                    vec2 dir = vec2(cos(h.x * 6.283), sin(h.x * 6.283)); float half_ = smoothstep(-0.1, 0.25, dot((p - ctr) / max(d, 1e-3), dir));
                    a += half_ * (1.0 - smoothstep(w, w + fw * 1.5, abs(d - r))); }
                return a; }`)
            .replace('#include <color_fragment>', `#include <color_fragment>
            { vec2 p = vIceP.xz; float fw = max(fwidth(p.x), fwidth(p.y)), thin = clamp(0.02 / max(fw, 1e-4), 0.0, 1.0);
              float arcs = min(1.0, icArcs(p, 4.1, 0.008, fw) + icArcs(p + 31.7, 2.3, 0.006, fw) * 0.8) * thin;
              // short straight scores in three directions, here and there
              for (int i = 0; i < 3; i++) { float an = 0.5 + float(i) * 1.05; vec2 dr = vec2(cos(an), sin(an)), q = vec2(dot(p, dr), dot(p, vec2(-dr.y, dr.x)));
                  float row = floor(q.y * 2.6), gate = step(0.62, icH(vec2(row, floor(q.x * 0.45 + icH(vec2(row, float(i))) * 7.0) + float(i) * 13.0)));
                  arcs += 0.75 * gate * thin * (1.0 - smoothstep(0.004, 0.004 + fw * 1.5, abs(fract(q.y * 2.6) - 0.5) / 2.6)); }
              arcs = min(arcs, 1.0);
              // long straight scores (the resurfacing blade, falls) and the milky patches of an outdoor sheet
              float cloud = icN(p * 0.22) * 0.6 + icN(p * 0.9 + 9.0) * 0.4, haze = (1.0 - thin) * 0.16;
              // snow: dusted along the boards where no blade goes, a few drifted patches further in
              float dn = icN(p * 0.7 + 3.0) * 0.55 + icN(p * 2.6) * 0.3 + icN(p * 9.0) * 0.15, e = 1.0 - vIceEdge;
              float snow = smoothstep(0.3, 0.62, dn * 0.6 + e * 0.75 - 0.3) * (0.15 + 0.85 * e) + smoothstep(0.82, 0.96, e) * 0.6 + smoothstep(0.7, 0.8, dn) * 0.35;
              snow = clamp(snow, 0.0, 0.92);
              vec3 ice = mix(vec3(0.47, 0.71, 0.88), vec3(0.78, 0.9, 0.96), smoothstep(0.2, 0.85, cloud));
              ice = mix(ice, vec3(0.97, 0.99, 1.0), max(arcs * 0.85, haze));
              diffuseColor.rgb = mix(ice, vec3(0.96, 0.97, 0.99), snow);
              icRough = mix(mix(0.1, 0.24, cloud), 0.95, max(snow, max(arcs * 0.6, haze))); }`)
            .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = icRough;')
            .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
            { float fl = 0.0; for (int i = 0; i < ${MAX_FLOODS}; i++) { vec2 d = vIceP.xz - uIceFloods[i].xz; fl += uIceFloods[i].y * exp(-dot(d, d) / 150.0); }
              totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.9, 0.74) * uIceNight * (0.075 + 0.13 * min(fl, 1.6)); }`);
    };
    m.customProgramCacheKey = () => 'rink-ice-1';
    const mesh = new THREE.Mesh(g, m); mesh.name = 'winter-rink-ice'; mesh.receiveShadow = true; mesh.castShadow = false;
    return mesh;
}

/** fading blade lines on the ice: `n` segments in one mesh, the oldest replaced first */
export function bladeMarks(y, n = 1100, { life = 11, width = .028 } = {}) {
    const pos = new Float32Array(n * 12), born = new Float32Array(n * 4).fill(-1e3), idx = new Uint16Array(n * 6);
    for (let i = 0; i < n; i++) idx.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3], i * 6);
    const g = new THREE.BufferGeometry(), pa = new THREE.BufferAttribute(pos, 3), ba = new THREE.BufferAttribute(born, 1); pa.setUsage(THREE.DynamicDrawUsage); ba.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', pa); g.setAttribute('aBorn', ba); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
    const time = { value: 0 };
    const m = new THREE.ShaderMaterial({ uniforms: { uT: time, uLife: { value: life }, uNight: NIGHT }, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
        vertexShader: 'attribute float aBorn; uniform float uT, uLife; varying float vAge; void main() { vAge = (uT - aBorn) / uLife; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `uniform float uNight; varying float vAge; void main() { if (vAge >= 1.0 || vAge < 0.0) discard; float a = (1.0 - vAge) * (1.0 - vAge); gl_FragColor = vec4(vec3(1.0, 1.0, 1.0) * mix(1.0, 0.62, uNight), a * 0.8);\n${TONE} }` });
    const mesh = new THREE.Mesh(g, m); mesh.name = 'winter-rink-marks'; mesh.frustumCulled = false; mesh.renderOrder = 1;
    const last = new Map(); let head = 0, dirty = false, laid = 0;
    return {
        mesh, get laid() { return laid; },
        /** one foot of one skater this frame: on the ice (a line is drawn from where it was) or lifted */
        mark(id, x, z, on = true, step = .32) {
            const l = last.get(id); if (!on) { if (l) last.delete(id); return; }
            if (!l) { last.set(id, { x, z }); return; }
            const dx = x - l.x, dz = z - l.z, d = Math.hypot(dx, dz); if (d < step) return; if (d > 3) { l.x = x; l.z = z; return; }
            const nx = -dz / d * width / 2, nz = dx / d * width / 2, o = head * 12;
            pos[o] = l.x + nx; pos[o + 1] = y; pos[o + 2] = l.z + nz; pos[o + 3] = l.x - nx; pos[o + 4] = y; pos[o + 5] = l.z - nz; pos[o + 6] = x + nx; pos[o + 7] = y; pos[o + 8] = z + nz; pos[o + 9] = x - nx; pos[o + 10] = y; pos[o + 11] = z - nz;
            born.fill(time.value, head * 4, head * 4 + 4); head = (head + 1) % n; l.x = x; l.z = z; dirty = true; laid++;
        },
        update(dt) { time.value += dt; if (dirty) { pa.needsUpdate = true; ba.needsUpdate = true; dirty = false; } },
        dispose() { g.dispose(); m.dispose(); },
    };
}
/** where a skater's two blades are on the ice (the crowd's 'skate' pose and the visitor's stroke alike): calls
 *  put(foot, x, z, on) for the left (0) and right (1) foot */
export function skateFeet(x, z, yaw, phase, k, plough, put) {
    const fx = Math.sin(yaw), fz = Math.cos(yaw), rx = -Math.cos(yaw), rz = Math.sin(yaw);
    for (const s of [-1, 1]) {
        const ph = phase + (s < 0 ? Math.PI : 0), sn = Math.sin(ph); let e = Math.max(0, sn); e = e * e * (3 - 2 * e); const rec = Math.max(0, sn) * Math.max(0, -Math.cos(ph)) * 2;
        const lat = plough > .5 ? s * .3 : s * .09 - .07 * k * Math.sin(phase) + s * .42 * k * e, back = plough > .5 ? 0 : .3 * k * e;
        put(s < 0 ? 0 : 1, x + rx * lat - fx * back, z + rz * lat - fz * back, k * rec < .3);
    }
}

/** ice thrown by a blade: a few dozen points that fly, fall and are gone */
export function iceSpray(y, n = 72) {
    const pos = new Float32Array(n * 3).fill(-999), vel = new Float32Array(n * 3), life = new Float32Array(n);
    const g = new THREE.BufferGeometry(), pa = new THREE.BufferAttribute(pos, 3); pa.setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', pa); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
    const m = new THREE.PointsMaterial({ color: '#f4f9ff', size: .05, sizeAttenuation: true, transparent: true, opacity: .85, depthWrite: false });
    const pts = new THREE.Points(g, m); pts.name = 'winter-rink-spray'; pts.frustumCulled = false; pts.visible = false;
    let head = 0, alive = 0;
    return {
        points: pts, get alive() { return alive; },
        burst(x, z, dx, dz, count = 10, speed = 2.2) { for (let i = 0; i < count; i++) { const k = head; head = (head + 1) % n; const a = (Math.random() - .5) * 1.1, c = Math.cos(a), s = Math.sin(a), v = speed * (.45 + Math.random() * .8);
            pos[k * 3] = x + (Math.random() - .5) * .25; pos[k * 3 + 1] = y + .03; pos[k * 3 + 2] = z + (Math.random() - .5) * .25; vel[k * 3] = (dx * c - dz * s) * v; vel[k * 3 + 1] = .7 + Math.random() * 1.5; vel[k * 3 + 2] = (dx * s + dz * c) * v; life[k] = .35 + Math.random() * .3; } pts.visible = true; },
        update(dt) { if (!pts.visible) return; alive = 0;
            for (let k = 0; k < n; k++) { if (life[k] <= 0) continue; life[k] -= dt; vel[k * 3 + 1] -= 7.5 * dt; pos[k * 3] += vel[k * 3] * dt; pos[k * 3 + 1] += vel[k * 3 + 1] * dt; pos[k * 3 + 2] += vel[k * 3 + 2] * dt;
                if (life[k] <= 0 || pos[k * 3 + 1] < y) { life[k] = 0; pos[k * 3 + 1] = -999; } else alive++; }
            pa.needsUpdate = true; if (!alive) pts.visible = false; },
        dispose() { g.dispose(); m.dispose(); },
    };
}

/** lights: [{ x, y, z, size (m), gain }]: their reflections on the ice inside `ring` (≤ 48 vertices), night only */
export function iceGlints(ring, y, lights) {
    const N = lights.length, quad = new THREE.PlaneGeometry(2, 2), g = new THREE.InstancedBufferGeometry(); g.index = quad.index; g.setAttribute('position', quad.attributes.position);
    const src = new Float32Array(N * 4); lights.forEach((l, i) => src.set([l.x, l.y, l.z, l.size || .25], i * 4)); const gain = new Float32Array(N); lights.forEach((l, i) => { gain[i] = l.gain ?? 1; });
    g.setAttribute('aSrc', new THREE.InstancedBufferAttribute(src, 4)); g.setAttribute('aGain', new THREE.InstancedBufferAttribute(gain, 1)); g.instanceCount = N; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
    const R = Math.min(48, ring.length), rv = new Array(48).fill(0).map((_, i) => new THREE.Vector2(ring[i % R][0], ring[i % R][1]));
    const m = new THREE.ShaderMaterial({ uniforms: { uY: { value: y }, uNight: NIGHT, uRing: { value: rv } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
        vertexShader: `attribute vec4 aSrc; attribute float aGain; uniform float uY; varying vec2 vQ; varying vec2 vW; varying float vB;
            void main() { vec3 C = cameraPosition; float hc = C.y - uY, h = max(aSrc.y - uY, 0.05); vQ = position.xy; vB = 0.0; vW = vec2(0.0);
                if (hc < 0.08) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
                vec2 to = aSrc.xz - C.xz; float D = length(to); vec2 dir = to / max(D, 1e-3), side = vec2(-dir.y, dir.x);
                float f = hc / (hc + h), dm = D * f, path = sqrt(D * D + (hc + h) * (hc + h));
                // scratched ice draws a reflection out toward the eye, the more the lower the eye
                float wid = aSrc.w * (0.5 + 0.02 * path), len = wid * clamp(1.0 + 1.6 * dm / hc, 1.0, 6.0);
                vW = C.xz + dir * (dm + position.y * len) + side * position.x * wid;
                vB = aGain / (1.0 + path * path / 900.0);
                gl_Position = projectionMatrix * viewMatrix * vec4(vW.x, uY + 0.012, vW.y, 1.0); }`,
        fragmentShader: `uniform float uNight; uniform vec2 uRing[48]; varying vec2 vQ; varying vec2 vW; varying float vB;
            void main() { bool c = false; for (int i = 0; i < ${R}; i++) { vec2 a = uRing[i], b = uRing[i == 0 ? ${R - 1} : i - 1]; if (((a.y > vW.y) != (b.y > vW.y)) && (vW.x < (b.x - a.x) * (vW.y - a.y) / (b.y - a.y) + a.x)) c = !c; }
                if (!c) discard; float a = exp(-dot(vQ, vQ) * 4.2) - 0.04; if (a <= 0.0) discard;
                gl_FragColor = vec4(vec3(1.0, 0.82, 0.56) * a * vB * uNight, 1.0);\n${TONE} }` });
    const mesh = new THREE.Mesh(g, m); mesh.name = 'winter-rink-glints'; mesh.frustumCulled = false; mesh.renderOrder = 2; mesh.visible = false;
    return mesh;
}

/** what stands on the ice mirrored in it: one soft streak per figure from its feet toward the eye (as long as the mirror
 *  image of a figure `h` tall is from where the eye is), drawn on the ice: set(i, x, z, h) per frame, count = how many */
export function iceReflections(ring, y, n = 16) {
    const quad = new THREE.PlaneGeometry(2, 2), g = new THREE.InstancedBufferGeometry(); g.index = quad.index; g.setAttribute('position', quad.attributes.position);
    const src = new Float32Array(n * 4), sa = new THREE.InstancedBufferAttribute(src, 4); sa.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aSrc', sa); g.instanceCount = 0; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
    const R = Math.min(48, ring.length), rv = new Array(48).fill(0).map((_, i) => new THREE.Vector2(ring[i % R][0], ring[i % R][1]));
    const m = new THREE.ShaderMaterial({ uniforms: { uY: { value: y }, uNight: NIGHT, uRing: { value: rv } }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
        vertexShader: `attribute vec4 aSrc; uniform float uY; varying vec2 vQ; varying vec2 vW; varying float vB;
            void main() { vec3 C = cameraPosition; float hc = C.y - uY, h = aSrc.y; vQ = position.xy; vB = 0.0; vW = vec2(0.0);
                if (hc < 0.08) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
                vec2 to = aSrc.xz - C.xz; float D = length(to); vec2 dir = to / max(D, 1e-3), side = vec2(-dir.y, dir.x);
                float near = D * hc / (hc + h), t = position.y * 0.5 + 0.5;            // t: 0 at the head's image (nearest the eye), 1 at the feet
                vW = C.xz + dir * mix(near, D, t) + side * position.x * aSrc.w * mix(0.75, 1.0, t);
                vB = clamp(hc * 1.2 / max(D, 0.5) + 0.25, 0.0, 1.0) * (1.0 - smoothstep(30.0, 45.0, D));
                gl_Position = projectionMatrix * viewMatrix * vec4(vW.x, uY + 0.009, vW.y, 1.0); }`,
        fragmentShader: `uniform float uNight; uniform vec2 uRing[48]; varying vec2 vQ; varying vec2 vW; varying float vB;
            void main() { bool c = false; for (int i = 0; i < ${R}; i++) { vec2 a = uRing[i], b = uRing[i == 0 ? ${R - 1} : i - 1]; if (((a.y > vW.y) != (b.y > vW.y)) && (vW.x < (b.x - a.x) * (vW.y - a.y) / (b.y - a.y) + a.x)) c = !c; }
                if (!c) discard; float t = vQ.y * 0.5 + 0.5, a = (1.0 - vQ.x * vQ.x) * smoothstep(0.0, 0.2, t) * mix(0.45, 1.0, t) * vB;
                gl_FragColor = vec4(vec3(0.12, 0.17, 0.24), a * mix(0.42, 0.3, uNight));\n${TONE} }` });
    const mesh = new THREE.Mesh(g, m); mesh.name = 'winter-rink-reflections'; mesh.frustumCulled = false; mesh.renderOrder = 1;
    return { mesh, set(i, x, z, h, w = .3) { if (i < n) { src[i * 4] = x; src[i * 4 + 1] = h; src[i * 4 + 2] = z; src[i * 4 + 3] = w; } }, show(count) { g.instanceCount = Math.min(n, count); sa.needsUpdate = true; }, dispose() { g.dispose(); m.dispose(); } };
}
