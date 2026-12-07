// Renderer3D methods: sun / sky lighting, the ambient probe, the night switch, and the PMREM environment map
// (progressive bake, cross-fade, water reflections). Installed on Renderer3D.prototype by render.js (mixin).
import * as THREE from '../vendor/three.module.min.js';
import { FullScreenQuad } from '../vendor/addons/Pass.js';
import { solarPosition, dirFromElAz, skyState } from './weather.js';
import { setVehicleEnvMap } from './vehicles.js';
import { setWaterEnv } from './water.js';
import { progressivePMREM, supportsProgressivePMREM } from './progressive-pmrem.js';
import { EnvBlendShader } from './render-shaders.js';

/**
 * Finish linking the programs created since `n0`, in this frame. A GL driver compiles and links in the background and
 * the first draw (Three's first use of a program: its uniforms and diagnostics) waits for it; without the parallel-compile
 * extension a warm-up that only started the programs moved the whole wait to the first frame that drew them (a 7–9 s
 * frame after a quality step at night in Old Town, software GL). With the extension the caller waits on isReady() instead.
 */
export function settlePrograms(r, n0) {
    if (r.extensions.get?.('KHR_parallel_shader_compile')) return;
    const list = r.info.programs;
    for (let i = n0; i < list.length; i++) try { list[i].getUniforms(); } catch { /* reported again at its first draw */ }
}
const TEX_SLOTS = ['map', 'emissiveMap', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'alphaMap', 'bumpMap', 'lightMap', 'specularMap'];
const COARSE = typeof window !== 'undefined' && (('ontouchstart' in window) || navigator.maxTouchPoints > 0); // a touch device
const NIGHT_FADE_S = 1.5;        // dusk switch / setLampLightsEnabled fade
const ENV_FADE_S = 1.5;          // … and cross-faded from the previous one over this time
// fixed direction set (Fibonacci sphere) + SH basis for the ambient probe projection
const AMB_DIRS = (() => {
    const N = 192, out = [], b = new Array(9).fill(0), v = new THREE.Vector3();
    for (let i = 0; i < N; i++) {
        const y = 1 - (i + 0.5) / N * 2, r = Math.sqrt(1 - y * y), a = i * 2.399963229728653;
        v.set(Math.cos(a) * r, y, Math.sin(a) * r); THREE.SphericalHarmonics3.getBasisAt(v, b);
        out.push({ x: v.x, y: v.y, z: v.z, b: b.slice() });
    }
    return out;
})();
export const OVERRIDES = { day: { el: 48, az: 200 }, sunset: { el: 3, az: 290 }, dusk: { el: -4, az: 300 }, night: { el: -28, az: 350 }, dawn: { el: 2.5, az: 75 } };

export class LightingMethods {

    _applyLighting(force = false) {
        const env = this.env; if (!env || !this.scene) return;
        const u = this.sky.material.uniforms, fu = this.finalPass.uniforms;
        let el, az;
        if (!this.clock) { // static look from the city env (legacy)
            this._sunDir.set(...env.sun).normalize();
            el = Math.asin(this._sunDir.y) / (Math.PI / 180); az = (Math.atan2(this._sunDir.x, -this._sunDir.z) / (Math.PI / 180) + 360) % 360;
        } else if (this.clock.override) ({ el, az } = OVERRIDES[this.clock.override]);
        else ({ elevation: el, azimuth: az } = solarPosition(this._simMs(), this.clock.lat, this.clock.lon));
        this.sunElevation = el; this.sunAzimuth = az;
        this.phase = el >= 8 ? 'day' : el < -6 ? 'night' : (az < 180 ? 'dawn' : 'dusk');
        const clouds = this._wx ? this._wx.cloud : env.clouds;
        const overcastEnv = clouds >= 0.85;
        if (!this.clock) {
            this.sun.color.set(env.sunColor);
            this.sun.intensity = env.sunIntensity * (overcastEnv ? 1.05 : 1.3);
            this.sun.shadow.intensity = overcastEnv ? 0.45 : 0.9;
            this.sun.userData.dir = this._sunDir;
            this.hemi.color.set(env.hemiSky); this.hemi.groundColor.set(env.hemiGround);
            this.hemi.intensity = overcastEnv ? 1.0 : 0.85;
            this.scene.fog?.color.set(env.fog); this.scene.background?.set?.(env.fog);
            this._renderer.toneMappingExposure = env.exposure;
            u.uZenith.value.set(env.skyTop); u.uHorizon.value.set(env.fog); u.uGround.value.set(env.hemiGround);
            u.uSunDir.value.copy(this._sunDir); u.uSunColor.value.set(env.sunColor);
            u.uSunPower.value = overcastEnv ? 2 : 28; u.uNight.value = 0;
            if (overcastEnv) { u.uCloudLit.value.set('#c3cbd4'); u.uCloudDark.value.set('#6e7884'); }
            else { u.uCloudLit.value.set('#fff4e6').lerp(new THREE.Color(env.sunColor), 0.35); u.uCloudDark.value.set(env.skyBottom).lerp(new THREE.Color('#8a8ea0'), 0.5); }
            fu.uGrade.value.set((overcastEnv ? 0.95 : 1.1) * this._satK, overcastEnv ? 1.04 : 1.06);
            this._sunLightDir = this._sunDir; this._sunShadows = true;
        } else {
            const st = skyState(el, clouds);
            this._skyHorizon = st.horizon; this._hemiI0 = st.hemiI;
            dirFromElAz(el, az, this._sunDir);
            dirFromElAz(Math.max(22, 12 - el * 0.8), (az + 180) % 360, this._moonDir);
            const useSun = el > -2;
            this._lightDir = (this._lightDir || new THREE.Vector3()).copy(useSun ? this._sunDir : this._moonDir);
            if (this._lightDir.y < 0.05) { this._lightDir.y = 0.05; this._lightDir.normalize(); }
            this._sunLightDir = this._lightDir;
            if (useSun) { this.sun.color.copy(st.sun); this.sun.intensity = st.sunI * (env.sunIntensity >= 2 ? 1 : 1.15) * (this._wx ? this._wx.sunMul : 1); }
            else { this.sun.color.set('#9fb2e6'); this.sun.intensity = 0.16 * st.night * (1 - st.overcast * 0.7); }
            this.sun.shadow.intensity = (1 - 0.55 * st.overcast) * 0.9;
            this._sunShadows = useSun && st.sunI > 0.15;
            this.hemi.color.copy(st.hemiSky); this.hemi.groundColor.copy(st.hemiGround); this.hemi.intensity = this._hemiBase = st.hemiI * (this._wx ? 0.75 + 0.25 * this._wx.sunMul : 1);
            // fog/haze colour: the horizon by day; at night the air between the viewer and the streets is dark (the sky glow
            // is light scattered high up), otherwise distant blocks turn into a beige veil
            const fog = st.horizon.clone().multiplyScalar(0.94 - 0.62 * st.night);
            this.scene.fog?.color.copy(fog); if (this.scene.background?.isColor) this.scene.background.copy(fog);
            this._renderer.toneMappingExposure = env.exposure * st.expo;
            u.uZenith.value.copy(st.zenith); u.uHorizon.value.copy(st.horizon); u.uGround.value.copy(st.hemiGround).multiplyScalar(0.8);
            u.uSunDir.value.copy(this._sunDir); u.uSunColor.value.copy(st.sun);
            u.uSunPower.value = (overcastEnv ? 2 : 28) * THREE.MathUtils.smoothstep(el, -1.5, 1);
            u.uCloudLit.value.copy(st.cLit); u.uCloudDark.value.copy(st.cDark);
            u.uNight.value = st.night; u.uMoonDir.value.copy(this._moonDir); this._skyNight = st.night;
            const n = st.night;
            fu.uGrade.value.set(((overcastEnv ? 0.95 : 1.1) - n * 0.15) * this._satK, 1.05);
            this._rainBright = THREE.MathUtils.clamp(st.hemiI / 0.85 + 0.12, 0.25, 1);
            // bloom: by day only the sun / speculars; at night only genuinely bright sources (lamp heads, headlights,
            // signs) — lit windows (emissive ≈ 1–2) stay crisp, halos tighter
            if (this.bloomPass) { const bn = st.night; this.bloomPass.threshold = 0.95 + 1.6 * bn; this.bloomPass.strength = 0.32 - 0.1 * bn; this.bloomPass.radius = 0.55 - 0.2 * bn; }
        }
        u.uCover.value = clouds; u.uHaze.value = overcastEnv ? 0.3 : 0.65;
        if (!this.clock) this._hemiBase = this.hemi.intensity;
        this._updateAmbient(force, this.clock ? (this._skyNight ?? 0) : 0, clouds);
        // shadows follow the tier, and are off for moonlight
        this.sun.castShadow = !!this.tier?.shadow && this._sunShadows;
        // night lights switch (hysteresis ±0.5°)
        const thr = 4 + (overcastEnv ? 4 : 0);
        const night = this.nightLights ? el < thr + 0.5 : el < thr - 0.5;
        if (night !== this.nightLights || force) this._setNight(night, force);
    }

    /**
     * Ambient light as a 3rd-order SH light probe (works for Lambert + Standard). Radiance model per direction:
     *  - sky: the hemisphere colour/intensity (same upward irradiance as before), brighter toward the horizon and the
     *    sun when clear, toward the zenith when overcast (CIE overcast);
     *  - street canyon: below ~27° a share of the view is building walls; a wall facing the sun bounces
     *    albedo × (sun + sky) / π, so shaded surfaces facing sunlit walls are lifted and warmed;
     *  - ground: urban albedo × (sun + sky) / π (bounce onto walls, car bodies and undersides);
     *  - night: a faint sodium/LED glow from below and from the walls (lamps, windows), none by day.
     * Re-projected at most every 0.4 s (and on force); the cost per pixel is the same as the hemisphere light it replaces.
     */
    _updateAmbient(force, night = 0, clouds = 0.4) {
        const now = performance.now();
        if (!force && now - this._ambAt < 400) return;
        this._ambAt = now;
        const T = this._amb || (this._amb = { sky: new THREE.Color(), gnd: new THREE.Color(), sun: new THREE.Color(), wall: new THREE.Color(), glow: new THREE.Color('#ffb36b'), c: new THREE.Color(), out: Array.from({ length: 9 }, () => new THREE.Vector3()) });
        const h = this.hemi, sd = this._sunLightDir || this._sunDir;
        const skyE = this._hemiBase ?? h.intensity, sky = T.sky.copy(h.color); // base: the lightning flash scales probe.intensity
        // the eye / a camera white-balances shade: keep only part of the sky's blue in the ambient (spec 18 request)
        { const l = sky.r * 0.2126 + sky.g * 0.7152 + sky.b * 0.0722; sky.lerp(T.c.setRGB(l, l, l), 0.4); }
        const sunOn = this.sun.intensity > 0 && sd.y > 0 && (this.clock ? this.sunElevation > -2 : true);
        const sunI = sunOn ? this.sun.intensity * (this.sun.shadow ? 0.55 + 0.45 * (this.sun.shadow.intensity ?? 1) : 1) : 0;
        const sun = T.sun.copy(this.sun.color);
        const oc = THREE.MathUtils.smoothstep(clouds, 0.55, 1);
        const env = this.env || {};
        const cityK = env.ambientCity ?? 0.5, gAlb = env.groundAlbedo ?? 0.15, wAlb = env.wallAlbedo ?? 0.3;
        // ground tint: hemiGround chroma at unit luminance
        const hg = h.groundColor, hl = Math.max(1e-4, hg.r * 0.2126 + hg.g * 0.7152 + hg.b * 0.0722);
        const gt = T.gnd.setRGB(hg.r / hl, hg.g / hl, hg.b / hl).lerp(T.c.setRGB(1, 1, 1), 0.5);
        const Esun = sunI * Math.max(0, sd.y);                       // horizontal sun irradiance
        const D = AMB_DIRS, n = D.length, w4 = 4 * Math.PI / n;
        // sky shape normalisation: the cosine-weighted sky integral must give the hemisphere light's irradiance
        const shape = (d) => {
            const y = Math.max(0, d.y), mu = Math.max(0, d.x * sd.x + d.y * sd.y + d.z * sd.z);
            const clear = 0.75 + 0.7 * (1 - y) ** 3 + (sunOn ? 1.6 * mu ** 8 : 0);
            return clear * (1 - oc) + oc * (1 + 2 * y) / 3 * 1.6;
        };
        let norm = 0; for (const d of D) if (d.y > 0) norm += shape(d) * d.y * w4;
        const skyL = skyE / Math.max(1e-4, norm);                  // radiance scale (per unit shape)
        const out = T.out; for (const v of out) v.set(0, 0, 0);
        const Lg = gAlb * (Esun * 0.6 + skyE) / Math.PI;           // ground radiance (partly shaded)
        const glow = night * (0.018 + 0.012 * oc);
        const c = T.c, wall = T.wall;
        for (const d of D) {
            let r, g, b;
            if (d.y >= 0) {
                const k = shape(d) * skyL; r = sky.r * k; g = sky.g * k; b = sky.b * k;
                const band = d.y < 0.45 ? cityK * (1 - d.y / 0.45) : 0;
                if (band > 0) {
                    // the wall seen in direction d faces -d: lit when the sun is on that side
                    const hl2 = Math.hypot(d.x, d.z) || 1, ndl = Math.max(0, -(d.x * sd.x + d.z * sd.z) / hl2);
                    const Ew = sunI * ndl * Math.sqrt(Math.max(0, 1 - sd.y * sd.y)), Es = 0.5 * skyE;
                    wall.setRGB(sun.r * Ew + sky.r * Es + gt.r * Lg * 1.6, sun.g * Ew + sky.g * Es + gt.g * Lg * 1.6, sun.b * Ew + sky.b * Es + gt.b * Lg * 1.6).multiplyScalar(wAlb / Math.PI);
                    wall.r += T.glow.r * glow * 0.7; wall.g += T.glow.g * glow * 0.7; wall.b += T.glow.b * glow * 0.7;
                    r += (wall.r - r) * band; g += (wall.g - g) * band; b += (wall.b - b) * band;
                }
            } else {
                const e = Esun * 0.6 + skyE;
                r = gAlb * gt.r * (sun.r * Esun * 0.6 + sky.r * skyE) / Math.PI; g = gAlb * gt.g * (sun.g * Esun * 0.6 + sky.g * skyE) / Math.PI; b = gAlb * gt.b * (sun.b * Esun * 0.6 + sky.b * skyE) / Math.PI;
                if (!(e > 0)) r = g = b = 0;
                r += T.glow.r * glow; g += T.glow.g * glow; b += T.glow.b * glow;
            }
            // (round 6 note 44) urban night fill: street lighting scattered by façades, pavement and haze lights the whole
            // street a little — the roads between the lamp pools were near-black. From above (haze, façades) more than below.
            if (night > 0) { const fill = night * (0.075 + 0.025 * oc) * (d.y >= 0 ? 1.0 : 0.6); r += T.glow.r * fill; g += T.glow.g * fill; b += T.glow.b * fill; }
            const B = d.b;
            for (let i = 0; i < 9; i++) { const f = B[i] * w4; out[i].x += r * f; out[i].y += g * f; out[i].z += b * f; }
        }
        const co = this.probe.sh.coefficients; for (let i = 0; i < 9; i++) co[i].copy(out[i]);
    }

    _setNight(on, force) {
        const changed = on !== this.nightLights;
        this.nightLights = on;
        // lamps, lamp heads and cabin glow ease in/out in _updateNight (force = jump straight to the new state)
        if (force) { this._nightK = on ? 1 : 0; this._lampEnK = this._lampEnabled ? 1 : 0; }
        this._lampAt.set(1e9, 0, 1e9); this._lampT = 0;
        this._updateNight(0);
        this._updateHeadlights();
        if (changed) this.onNightLights?.(on);
    }
    /** ease the night factor; drives lamp-head emission, light-pool discs, the PointLight pool and the cabin glow */
    _updateNight(dt) {
        const tgt = this.nightLights ? 1 : 0, lt = this._lampEnabled ? 1 : 0;
        if (this._nightK !== tgt) this._nightK = tgt > this._nightK ? Math.min(1, this._nightK + dt / NIGHT_FADE_S) : Math.max(0, this._nightK - dt / NIGHT_FADE_S);
        if (this._lampEnK !== lt) this._lampEnK = lt > this._lampEnK ? Math.min(1, this._lampEnK + dt / NIGHT_FADE_S) : Math.max(0, this._lampEnK - dt / NIGHT_FADE_S);
        const n = this._nightK, k = THREE.MathUtils.smoothstep(n, 0, 1), lk = k * this._lampEnK;
        // heads glow with the night (not with the lamp-light toggle: that only switches the light pool)
        const hm = this._lampHead;
        if (hm && hm.userData._k !== k) {
            hm.userData._k = k;
            if (hm.emissive) { hm.emissive.set(k > 0 ? '#ffd7a0' : '#000000'); hm.emissiveIntensity = 3 * k; }
            else if (hm.color) hm.color.set(hm.userData.dayColor || '#d8d4c8').lerp(new THREE.Color(hm.userData.nightColor || '#ffe2b0').multiplyScalar(3), k);
        }
        if (this.headlightsOn && Math.abs((this._headK ?? -1) - k) > 0.02) this._updateHeadlights();
        if (this._nightMats?.length && this._nightMatK !== k) { this._nightMatK = k; for (const m of this._nightMats) m.emissiveIntensity = m.userData.nightEmissive * k; }
        if (this._discs) this._discs.visible = n > 0 && this._discs.count > 0;
        this._lampGroup.visible = lk > 0 && this._lampPool.length > 0;
        this._lampK = lk;
        // cabin: direct light through the (open) roof dims, instrument glow + cabin fill rise
        if (Math.abs(this._cabinK - k) > 1e-3 || (k === 0) !== (this._cabinK === 0)) {
            this._cabinK = k;
            const ck = this.player?.cockpit?.userData;
            ck?.setInteriorLight?.(1 - 0.7 * k);
            ck?.setNightGlow?.(k);
        }
    }
    /**
     * Light-state programs. Three compiles one program per lit material AND per light set (number of lights, number of
     * shadow casters). The frame has up to four sets: the sun's shadow on / off (moonlight and a dim sun cast none) times
     * the street-lamp light pool shown / hidden. The first frame of a set compiled every lit material of the scene at once
     * (the stall at dusk, or on the first change of the hour), and a material compiled when it first came into view.
     * Every set is compiled ahead instead, for every mesh of the scene, at most one new program per frame, starting a
     * moment after a scene, quality tier or lamp pool is set. A material keeps every program it has used, so a later
     * switch only selects one.
     * A touch device starts it later (spec 10 R10.5b): the compiles stay out of the first seconds of a district, when the
     * page is at its memory peak. The light profile (R10.5c) does not run it: a set compiles when it is first shown.
     */
    _resetLightWarm() { this._lightWarm = null; this._lightWarmIn = COARSE ? 600 : 45; this._lightWarmMs = 2; }
    _stepLightWarm(budgetMs = this._lightWarmMs ?? 2) {
        const scene = this.scene, camera = this.camera; if (!scene || !camera || this._envJob || this.lean || this._levelJob) return;
        let W = this._lightWarm;
        if (!W) {
            if (--this._lightWarmIn > 0) return;
            const shadow = this.tier?.shadow ? [true, false] : [false], pool = this._lampPool.length ? [false, true] : [false];
            // (the set on screen first: it still lacks the programs of everything that has not been in view yet)
            const sets = []; for (const s of shadow) for (const l of pool) sets.push({ s, l });
            sets.sort((a, b) => (b.s === this.sun.castShadow && b.l === this._lampGroup.visible) - (a.s === this.sun.castShadow && a.l === this._lampGroup.visible));
            W = this._lightWarm = this._warmJob(sets);
        }
        if (W.done) { // meshes added since (people, vehicles, a room built on entry): one more cheap round when the scene grew
            if ((W.again = (W.again ?? 600) - 1) > 0 || W.sets.length) return;
            let n = 0; scene.traverse(o => { if (o.isMesh || o.isPoints || o.isLine || o.isSprite) n++; });
            if (n === W.meshes.length) W.again = 600; else { this._resetLightWarm(); this._lightWarmIn = 1; this._lightWarmMs = 0.5; }
            return;
        }
        this._stepWarmJob(W, budgetMs, 1);
    }
    /** a warm-up of every mesh of the scene for the light sets `sets` ({ s: sun shadow, l: lamp pool shown, n: lamp lights
     *  in the pool, default the pool's own; override: one material for every mesh, the GTAO normal prepass}) */
    _warmJob(sets, override = null) {
        const scene = this.scene, r = this._renderer, meshes = [];
        scene.traverse(o => { if (o.isMesh || o.isPoints || o.isLine || o.isSprite) meshes.push(o); });
        if (override) for (let i = meshes.length - 1; i >= 0; i--) { const o = meshes[i]; if (!o.isMesh || o.userData?.skipNormalPrepass || (Array.isArray(o.material) ? o.material.some(m => m?.transparent) : o.material?.transparent)) meshes.splice(i, 1); }
        // (a stand-in for the scene keeps this work in its own render state: the frame's own light state is untouched)
        const W = { sets, meshes, i: 0, proxy: Object.create(scene), done: false, budget: 2, maxNew: 1 };
        W.batch = { traverseVisible() { }, traverse: (visit) => {
            const t0 = performance.now(), n0 = r.info.programs.length;
            while (W.i < meshes.length && r.info.programs.length - n0 < W.maxNew && performance.now() - t0 < W.budget) {
                const o = meshes[W.i++]; let top = o; while (top.parent) top = top.parent;
                if (top !== scene) continue; // (a mesh removed since may be disposed)
                if (!override) { visit(o); continue; }
                const m = o.material; o.material = override; try { visit(o); } finally { o.material = m; }
            }
            settlePrograms(r, n0);
        } };
        return W;
    }
    /** one frame of a warm-up: at most `maxNew` new programs within `budgetMs`; true once every set is compiled */
    _stepWarmJob(W, budgetMs, maxNew) {
        if (W.done) return true;
        const r = this._renderer, set = W.sets[0], sun = this.sun, lamps = this._lampGroup, kids = lamps.children;
        const keep = { s: sun.castShadow, l: lamps.visible, target: r.getRenderTarget(), face: r.getActiveCubeFace(), mip: r.getActiveMipmapLevel() };
        sun.castShadow = set.s; lamps.visible = set.l; W.budget = budgetMs; W.maxNew = maxNew;
        // (another tier's pool size: stand-in lights of the same kind, only counted for the program keys)
        if (set.l && set.n !== undefined && set.n !== kids.length) lamps.children = this._lampStandIns(set.n);
        try { r.setRenderTarget(this.composer.readBuffer); r.compile(W.batch, this.camera, W.proxy); } // (the main pass draws into a target: same output encoding)
        catch (e) { W.done = true; console.warn('[render] light-state warm-up', e); }
        finally { lamps.children = kids; sun.castShadow = keep.s; lamps.visible = keep.l; r.setRenderTarget(keep.target, keep.face, keep.mip); }
        if (W.i >= W.meshes.length) { W.i = 0; W.sets.shift(); W.done = !W.sets.length; }
        return W.done;
    }
    /**
     * Draw the warm-up's meshes once, a few materials a frame, in the light set `set`, into a 4×4 target of the main pass's
     * format, each mesh only its first triangle. Backends that build a pipeline at a program's first draw (ANGLE on Vulkan
     * and Metal, software GL) build it here instead of in the first frame that shows the set: after compiling and linking
     * ahead, the first frame of a new tier at night in Old Town still took 3–5 s in software GL. Each mesh's own
     * pre-render hook, culling, visibility and draw range are set aside for that draw and restored; the frame's draw
     * counters are left as they were. Returns true once every mesh is drawn.
     */
    _drawWarm(W, set, { maxMats = 4, maxBytes = Infinity, maxPx = Infinity } = {}) {
        const r = this._renderer, scene = this.scene, rb = this.composer.readBuffer;
        if (!scene || !this.camera || !rb) return true;
        W.d ??= 0;
        let T = this._warmTarget;
        if (!T || T.texture.type !== rb.texture.type || T.samples !== rb.samples) { T?.dispose(); T = this._warmTarget = new THREE.WebGLRenderTarget(4, 4, { type: rb.texture.type, format: rb.texture.format, samples: rb.samples, depthBuffer: true }); }
        // (uploads: a mesh's whole buffers and its material's textures go up with its first draw; a frame takes a bounded share)
        const geos = this._warmGeos || (this._warmGeos = new WeakSet()), texs = this._warmTexs || (this._warmTexs = new WeakSet());
        const chunk = [], mats = new Set(); let bytes = 0, px = 0;
        while (W.d < W.meshes.length && mats.size < maxMats && bytes < maxBytes && px < maxPx) {
            const o = W.meshes[W.d++]; let top = o; while (top.parent) top = top.parent;
            if (top !== scene || !o.geometry || o.isBatchedMesh) continue;
            for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
                if (!m) continue; mats.add(m);
                for (const k of TEX_SLOTS) { const t = m[k]; if (t?.isTexture && !texs.has(t)) { texs.add(t); const im = t.image; px += (im?.width || 0) * (im?.height || 0); } }
            }
            const g = o.geometry;
            if (!geos.has(g)) { geos.add(g); for (const a of Object.values(g.attributes)) bytes += a.array?.byteLength || 0; bytes += g.index?.array?.byteLength || 0; }
            if (o.isInstancedMesh) bytes += o.instanceMatrix.array.byteLength;
            chunk.push(o);
        }
        if (!chunk.length) return W.d >= W.meshes.length;
        // the scene's own lights (a room's lamps count too), with the set's sun shadow and lamp pool
        // (found once per list: a walk over the whole scene each frame cost more than the draw)
        const lights = W.lights || (W.lights = []); if (!W.lightsFound) { W.lightsFound = true; scene.traverseVisible(o => { if (o.isLight && o.parent !== this._lampGroup) lights.push(o); }); }
        const pool = set.l ? (set.n !== undefined && set.n !== this._lampGroup.children.length ? this._lampStandIns(set.n) : this._lampGroup.children) : [];
        const proxy = Object.create(scene); proxy.children = [...lights, ...pool, ...chunk]; proxy.matrixWorldAutoUpdate = false;
        proxy.onBeforeRender = proxy.onAfterRender = () => {}; proxy.background = null; proxy.overrideMaterial = null;
        const cam = this._warmCam || (this._warmCam = this.camera.clone()); cam.copy(this.camera, false); cam.layers.enableAll(); cam.matrixWorld.copy(this.camera.matrixWorld); cam.matrixWorldInverse.copy(this.camera.matrixWorldInverse); cam.matrixWorldAutoUpdate = false;
        const keep = chunk.map(o => ({ o, v: o.visible, f: o.frustumCulled, h: Object.prototype.hasOwnProperty.call(o, 'onBeforeRender') ? o.onBeforeRender : null, s: o.geometry.drawRange.start, c: o.geometry.drawRange.count, n: o.isInstancedMesh ? o.count : null }));
        const info = { ...r.info.render }, sun = this.sun, ks = sun.castShadow, kt = r.getRenderTarget(), kf = r.getActiveCubeFace(), km = r.getActiveMipmapLevel();
        const noop = () => {};
        try {
            for (const o of chunk) {
                o.visible = true; o.frustumCulled = false; o.onBeforeRender = noop;
                if (o.isInstancedMesh && o.count > 1) o.count = 1;
                const g = o.geometry, multi = Array.isArray(o.material) && g.groups.length > 1;
                if (!multi) g.drawRange.count = o.isPoints ? 1 : o.isLine ? 2 : 3;
            }
            sun.castShadow = set.s;
            r.setRenderTarget(T); r.render(proxy, cam);
        } catch (e) { W.d = W.meshes.length; console.warn('[render] warm-up draw', e); }
        finally {
            for (const k of keep) { const o = k.o; o.visible = k.v; o.frustumCulled = k.f; if (k.h) o.onBeforeRender = k.h; else delete o.onBeforeRender; o.geometry.drawRange.start = k.s; o.geometry.drawRange.count = k.c; if (k.n !== null) o.count = k.n; }
            sun.castShadow = ks; r.setRenderTarget(kt, kf, km); Object.assign(r.info.render, info);
        }
        return W.d >= W.meshes.length;
    }
    _lampStandIns(n) {
        const a = this._lampStand || (this._lampStand = []);
        while (a.length < n) { const l = new THREE.PointLight('#ffc98a', 0, 28, 1.7); l.userData.shared = true; a.push(l); }
        return a.slice(0, n);
    }
    /** street-lamp PointLight pool on/off (fades). Discs and lamp heads stay; off = zero per-pixel lamp cost. */
    setLampLightsEnabled(on) { this._lampEnabled = !!on; }
    get lampLightsEnabled() { return this._lampEnabled; }

    /**
     * Environment map for reflections/ambient (vehicle paint, glass, wet roads). The texture handed to materials is a
     * stable render target (_envOut): a rebuilt PMREM is cross-faded into it over ENV_FADE_S, so a rebuild never pops
     * and never changes material programs. immediate = jump (new scene).
     */
    _buildEnvMap(immediate = false) {
        this._cancelEnvJob();
        // The bake scene (sky copy, ground disc, block ring) is built once and kept: a bake that made and disposed its own
        // materials and geometries compiled their programs and uploaded their buffers again on every rebuild.
        const E = this._envScene || (this._envScene = this._makeEnvScene());
        // Freeze all sky uniforms while the six faces are captured on different frames.
        const from = this.sky.material.uniforms, to = E.dome.material.uniforms;
        for (const k in from) { const v = from[k].value; if (v && typeof v === 'object' && typeof v.copy === 'function' && to[k].value !== v && !v.isTexture) to[k].value.copy(v); else to[k].value = v; }
        E.ground.material.color.set(this.env.asphalt || '#444').lerp(E.c.set(this.env.fog), 0.25); E.ground.position.y = -2;
        E.blockMat.color.set(this.env.hemiGround).multiplyScalar(0.7); E.blocks.visible = true;
        const job = { scene: E.scene, env: E, waterColor: (this.scene?.fog?.color || new THREE.Color(this.env.fog)).clone().multiplyScalar(0.45) };
        this._envCloud = this._wx ? this._wx.cloud : null;
        if (!immediate && supportsProgressivePMREM(this._pmrem)) {
            job.task = progressivePMREM(this._renderer, this._pmrem, E.scene);
            this._envJob = job;
            return;
        }
        // New scenes are baked before their first draw. An incompatible future Three revision keeps the native path.
        const rt = this._pmrem.fromScene(E.scene, 0, 0.5, 300);
        this._prepareWaterEnv(job);
        const water = this._pmrem.fromScene(E.scene, 0.004, 0.5, 300);
        this._finishEnvMap(rt, water, immediate);
    }
    _makeEnvScene() {
        const scene = new THREE.Scene(), dome = new THREE.Mesh(this.sky.geometry, this.sky.material.clone());
        const ground = new THREE.Mesh(new THREE.CircleGeometry(90, 24), new THREE.MeshBasicMaterial());
        ground.rotation.x = -Math.PI / 2;
        const blockMat = new THREE.MeshBasicMaterial(), blocks = new THREE.Group();
        for (let i = 0; i < 14; i++) {
            const a = i / 14 * Math.PI * 2, b = new THREE.Mesh(new THREE.BoxGeometry(14, 6 + (i * 7) % 11, 14), blockMat);
            b.position.set(Math.cos(a) * 60, 0, Math.sin(a) * 60); blocks.add(b);
        }
        scene.add(dome, ground, blocks);
        return { scene, dome, ground, blocks, blockMat, c: new THREE.Color() };
    }
    /** (spec 10 load budget) compile the environment bake's programs (sky dome, flat colour, PMREM passes) while the page
     *  is idle, so the first place's bake does not stop for them; nothing of this bake is kept */
    prewarmEnvBake() {
        const envScene = new THREE.Scene(), dome = new THREE.Mesh(this.sky.geometry, this.sky.material.clone()), flat = new THREE.MeshBasicMaterial({ color: '#808080' });
        const disc = new THREE.CircleGeometry(90, 24), box = new THREE.BoxGeometry(14, 6, 14);
        try {
            const ground = new THREE.Mesh(disc, flat); ground.rotation.x = -Math.PI / 2; ground.position.y = -2;
            const block = new THREE.Mesh(box, flat); block.position.set(60, 0, 0);
            envScene.add(dome, ground, block);
            this._pmrem.fromScene(envScene, 0, 0.5, 300).dispose();
        } catch (e) { /* only a warm-up */ }
        finally { dome.material.dispose(); flat.dispose(); disc.dispose(); box.dispose(); }
    }
    /** second bake of a job, for the water: sky and a ground disc in the water's own colour, no blocks */
    _prepareWaterEnv(job) { const E = job.env; E.blocks.visible = false; E.ground.material.color.copy(job.waterColor); E.ground.position.y = -6; }
    _disposeEnvScene() {
        const E = this._envScene; if (!E) return; this._envScene = null;
        E.scene.traverse(o => { if (o !== E.dome) o.geometry?.dispose(); });
        E.dome.material.dispose(); E.blockMat.dispose(); E.ground.material.dispose();
    }
    _cancelEnvJob() {
        const job = this._envJob; if (!job) return;
        this._envJob = null; job.task.dispose(); job.rt?.dispose();
    }
    _stepEnvJob() {
        const job = this._envJob; if (!job || !job.task.step()) return;
        if (!job.rt) {
            job.rt = job.task.target;
            this._prepareWaterEnv(job);
            job.task = progressivePMREM(this._renderer, this._pmrem, job.scene, 0.004);
        } else {
            this._envJob = null;
            this._finishEnvMap(job.rt, job.task.target, false);
        }
    }
    _finishEnvMap(rt, water, immediate) {
        this._waterEnv?.dispose(); this._waterEnv = water; setWaterEnv(water.texture, 1);
        let out = this._envOut;
        if (!out || out.width !== rt.width || out.height !== rt.height) {
            out?.dispose();
            out = this._envOut = new THREE.WebGLRenderTarget(rt.width, rt.height, {
                type: rt.texture.type, format: rt.texture.format, colorSpace: rt.texture.colorSpace,
                magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter, generateMipmaps: false, depthBuffer: false,
            });
            out.texture.mapping = THREE.CubeUVReflectionMapping; out.texture.name = 'EnvBlend';
            immediate = true;
            setVehicleEnvMap(out.texture, 1);
        }
        if (!this._envQuad) this._envQuad = new FullScreenQuad(new THREE.ShaderMaterial({ ...EnvBlendShader, uniforms: THREE.UniformsUtils.clone(EnvBlendShader.uniforms), depthTest: false, depthWrite: false }));
        if (immediate || !this._envB) {
            this._envA?.dispose(); this._envB?.dispose();
            this._envA = null; this._envB = rt; this._envFade = 1;
            this._blendEnv(rt.texture, rt.texture, 1, out);
        } else {
            if (this._envFade < 1) { // mid-fade: freeze what is on screen as the new start
                this._blendEnv(out.texture, out.texture, 0, this._envA);
                this._envB.dispose();
            } else { this._envA?.dispose(); this._envA = this._envB; }
            this._envB = rt; this._envFade = 0;
        }
        if (this.opts.envLighting > 0) { this.scene.environment = out.texture; this.scene.environmentIntensity = this.opts.envLighting; }
    }
    _blendEnv(a, b, t, target) {
        const r = this._renderer, u = this._envQuad.material.uniforms, prev = r.getRenderTarget(), xr = r.xr.enabled;
        u.tA.value = a; u.tB.value = b; u.uT.value = t;
        r.xr.enabled = false; r.setRenderTarget(target); this._envQuad.render(r); r.setRenderTarget(prev); r.xr.enabled = xr;
    }
    _stepEnvFade(dt) {
        if (this._envFade >= 1 || !this._envA) return;
        this._envFade = Math.min(1, this._envFade + dt / ENV_FADE_S);
        this._blendEnv(this._envA.texture, this._envB.texture, THREE.MathUtils.smoothstep(this._envFade, 0, 1), this._envOut);
        if (this._envFade >= 1) { this._envA.dispose(); this._envA = null; }
    }
}
