import * as THREE from '../vendor/three.module.min.js';
import { EffectComposer } from '../vendor/addons/EffectComposer.js';
import { RenderPass } from '../vendor/addons/RenderPass.js';
import { ShaderPass } from '../vendor/addons/ShaderPass.js';
import { UnrealBloomPass } from '../vendor/addons/UnrealBloomPass.js';
import { OutputPass } from '../vendor/addons/OutputPass.js';
import { SMAAPass } from '../vendor/addons/SMAAPass.js';
import { FXAAShader } from '../vendor/addons/FXAAShader.js';
import { WEATHER_PRESETS } from './weather.js';
import { setWaterEnv, tickWater } from './water.js';
import { CockpitDisplays, displayPixelRatio } from './cockpit-displays.js';

// Renderer3D methods by concern (prototype mixins, installed right after the class below)
import { FinalShader, makeSkyMaterial, makeSurfU, makeTreeU } from './render-shaders.js';
import { mixin } from './mixin.js';
import { setFleetDetail } from './vehicles.js';
import { LightingMethods, OVERRIDES, settlePrograms } from './render-lighting.js';
import { WeatherMethods } from './render-weather.js';
import { LAMP_RANGE, LampMethods } from './render-lamps.js';

// ============================================================================
//  Renderer3D — WebGL renderer + sky + sun/shadows + post-processing + weather
//  + adaptive quality. main.js keeps its own scene/camera; this module owns how
//  a frame gets drawn.
// ============================================================================

/** quality ladder, best → cheapest. Auto mode moves between AUTO_MIN..AUTO_MAX. */
const QUALITY_LADDER = [
    { name: 'ultra', pr: 2.0, shadow: 4096, post: 'full', aa: 'smaa', ao: true, lamps: 24 },
    { name: 'high', pr: 1.5, shadow: 4096, post: 'full', aa: 'smaa', ao: false, lamps: 16 },
    { name: 'high-', pr: 1.25, shadow: 2048, span: 140, post: 'full', aa: 'smaa', ao: false, lamps: 12 },
    { name: 'medium', pr: 1.0, shadow: 2048, span: 120, post: 'lite', aa: 'fxaa', ao: false, lamps: 8 },
    { name: 'low+', pr: 1.0, shadow: 0, post: 'lite', aa: 'fxaa', ao: false, lamps: 4 },
    { name: 'low', pr: 1.0, shadow: 0, post: 'off', aa: 'none', ao: false, lamps: 0 },
    // last resort of auto mode (a phone that is still slow at 'low'): the far plane comes in, so whole distant cells are culled
    { name: 'low-', pr: 1.0, shadow: 0, post: 'off', aa: 'none', ao: false, lamps: 0, far: 1000 },
];
const NAMED = { ultra: 0, high: 1, medium: 3, low: 5 };
const AUTO_MAX = 1, AUTO_MIN = 6; // auto never enables 'ultra' (GTAO doubles the draw calls)
const LEAN_MAX = 5; // the light profile (spec 10 R10.5c): auto starts at 'low' and never goes above it
const SHADOW_SPAN = 160; // metres covered by the sun's shadow map (tier.span overrides: fewer casters, sharper texels on cheaper tiers)
const ENV_REBUILD_DEG = 3;       // PMREM environment rebuilt when the sun moved more than this …
const SHADOW_DIR_DEG = 0.15;     // sun direction used for shadows is quantised (no slow shadow crawl)

/** the materials a post pass renders with (its own material properties, arrays of them and its full-screen quad's) */
function passMaterials(pass) {
    const out = new Set();
    for (const v of Object.values(pass || {})) {
        if (v?.isMaterial) out.add(v);
        else if (Array.isArray(v)) { for (const m of v) if (m?.isMaterial) out.add(m); }
        else if (v?.material?.isMaterial && !v.isObject3D) out.add(v.material);
    }
    return [...out];
}

/** one mesh per material and vertex layout: a pipeline is built per program and layout, not per mesh */
function onePerKind(meshes) {
    const seen = new Set(), out = [];
    for (const o of meshes) {
        const g = o.geometry; if (!g) continue;
        const mats = Array.isArray(o.material) ? o.material.map(m => m?.id).join('.') : o.material?.id;
        const key = `${mats}|${Object.keys(g.attributes).join()}|${g.index ? 1 : 0}|${o.isInstancedMesh ? 1 : 0}${o.isSkinnedMesh ? 1 : 0}${o.isPoints ? 1 : 0}${o.isLine ? 1 : 0}${o.isSprite ? 1 : 0}`;
        if (!seen.has(key)) { seen.add(key); out.push(o); }
    }
    return out;
}

// ---------------------------------------------------------------------------
export class Renderer3D {
    // A quick start can arrive before the dwell timer, or with a different
    // clock selection. Correct an existing guess while the world is built.
    confirmArrival(place, tod) {
        if (this._primeRequest || this._arrival) this.primeArrival(place,tod,true);
    }
    // Link the active full-screen passes in the same parallel batch as the
    // arrival scene. Only the last pass writes to the screen, which has a
    // different colour conversion. Register no new materials or draw calls.
    _primePost(geometry) {
        const passes = this.composer.passes.filter(p => p.enabled !== false &&
            p !== this.renderPass && p !== this.cockpitDisplays.capturePass && p !== this.gtaoPass);
        if (!passes.length) return;
        const r = this._renderer, scene = new THREE.Scene(), camera = new THREE.OrthographicCamera();
        const mesh = new THREE.Mesh(geometry, []);
        scene.add(mesh);
        const last = passes.pop();
        const output = last === this.smaaPass ? [last.materialBlend] : passMaterials(last);
        mesh.material = passes.flatMap(passMaterials);
        if (last === this.smaaPass) mesh.material.push(last.materialEdges, last.materialWeights);
        r.setRenderTarget(this.composer.readBuffer);
        r.compile(scene,camera);
        mesh.material = output;
        r.setRenderTarget(null);
        r.compile(scene,camera);
    }
    async primeArrival(place, tod, confirmed = false, selected = false) {
        const request = this._primeRequest = {};
        try {
            const [{primeArrival}, surfaces] = await Promise.all([
                import('./arrival-programs.js'),
                place.kind !== 'spot' ? null : place.id === 'old-town-lipscani'
                    ? import('./spots/old-town-arrival.js') : import('./spots/arrival-surfaces.js'),
            ]);
            if (this._primeRequest === request) primeArrival(this,place,tod,confirmed,{ selected, addSurfaces:surfaces?.addVisitSurfaces });
        } catch (e) { console.warn('[render] menu warm-up', e); }
    }
    /**
     * @param {HTMLCanvasElement} canvas
     * @param {{quality?: 'auto'|'low'|'medium'|'high'|'ultra', renderer?: THREE.WebGLRenderer, autoGauges?: boolean, envLighting?: number}} opts
     */
    constructor(canvas, opts = {}) {
        this.opts = { autoGauges: false, envLighting: 0.3, ...opts };
        this.lean = !!opts.lean;
        // AA belongs to the adaptive world target, not the full-DPR presentation buffer.
        const r = this._renderer = opts.renderer || new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false, reverseDepthBuffer: opts.reverseDepth === true });
        r.shadowMap.enabled = true;
        r.shadowMap.type = THREE.PCFSoftShadowMap;
        // AgX: photographic toe (ACES-fitted crushed shaded asphalt to ~0.2 % reflectance on screen, review #1);
        // the display-space grade in FinalShader restores the punch (saturation / contrast)
        r.toneMapping = { aces: THREE.ACESFilmicToneMapping, neutral: THREE.NeutralToneMapping }[opts.toneMapping] ?? THREE.AgXToneMapping;
        r.outputColorSpace = THREE.SRGBColorSpace;
        this._satK = r.toneMapping === THREE.AgXToneMapping ? 1.12 : 1; // AgX desaturates: grade compensates
        r.info.autoReset = false;
        this.width = canvas.clientWidth || window.innerWidth; this.height = canvas.clientHeight || window.innerHeight;
        this.time = 0;
        this.scene = null; this.camera = null; this.env = null; this.player = null;
        this.stats = { fps: 0, frameMs: 0, drawCalls: 0, triangles: 0, pixelRatio: 1, shadows: 0, post: 'off', quality: '', auto: false, level: 1 };

        // lights + sky (re-parented into each scene)
        this.sun = new THREE.DirectionalLight('#ffffff', 2);
        this.sun.castShadow = true;
        // the sun's shadow map is drawn once per frame() (main pass); the rear-view mirror / photo / GTAO renders in
        // between reuse it instead of re-rendering the 4096² map
        this.sun.shadow.autoUpdate = false;
        this.sun.shadow.camera.near = 1; this.sun.shadow.camera.far = 600; // light sits 400 m up-sun: receivers end ≈ 400 + 80 + 60 m
        this.hemi = new THREE.HemisphereLight('#ffffff', '#444444', 0.6); // not in the scene: its colours/intensity feed the probe
        // image-based ambient for every lit material (Lambert included): SH9 of sky + sunlit walls + ground bounce
        this.probe = new THREE.LightProbe(); this.probe.userData.shared = true; this._ambAt = -1e9; this._ambKey = '';
        this.sky = new THREE.Mesh(new THREE.SphereGeometry(100, 32, 16), makeSkyMaterial());
        this.sky.name = 'sky'; this.sky.frustumCulled = false; this.sky.renderOrder = -100; this.sky.userData.shared = true;
        this._sunDir = new THREE.Vector3(0, 1, 0);
        this._moonDir = new THREE.Vector3(0, 1, 0);
        this.rain = null;
        // time of day
        this.clock = null;          // set by setClock()
        this.phase = 'day'; this.sunElevation = 45; this.sunAzimuth = 180;
        this.nightLights = false;   // true when NPC/street lights should be on
        this.onNightLights = null;  // optional callback(on)
        this._headManual = null;    // null = automatic (on with nightLights)
        this.headlightsOn = false;
        this._envEl = null; this._envT = 0; this._lightWarm = null; this._lightWarmIn = 45;
        this._envA = null; this._envB = null; this._envOut = null; this._envFade = 1; this._envQuad = null;
        this._nightK = 0;           // 0..1, eased night factor (lamps, heads, cabin glow); 0 by day = all night systems idle
        this._lampEnabled = true; this._lampEnK = 1; this._cabinK = -1;
        this._shadowDir = new THREE.Vector3(0, 1, 0);
        // weather + seasons
        this.weather = null;        // public snapshot (see _publishWeather)
        this.onWeatherChange = null; this.onThunder = null;
        this.snow = null;
        let qp = null; try { qp = new URLSearchParams(location.search); } catch { /* no location */ }
        const qw = qp?.get('weather'), qs = qp?.get('season');
        this._wxOverride = qw && WEATHER_PRESETS[qw] ? qw : null;
        this._seasonOverride = ['spring', 'summer', 'autumn', 'winter'].includes(qs) ? qs : null;
        this._wxData = null; this._wxSource = null; this._wxNext = 0; this._wxLoc = ''; this._wxBusy = false; this._wxGen = 0;
        this._wxT = null; this._wx = null; this._wet = 0; this._wipers = false; this._wxInstant = true;
        this._flash = 0; this._thunderT = 8; this._hemiBase = 0.6; this._cloudOff = new THREE.Vector2();
        this._surfU = { road: makeSurfU(), ground: makeSurfU(), grass: makeSurfU(), roof: makeSurfU(), sport: makeSurfU() };
        this._surfU.road.uPuddle.value = 1; this._surfU.ground.uPuddle.value = 0.35; this._surfU.roof.uPuddle.value = 0; this._surfU.road.uSnowFlat.value = 1;
        this._surfU.sport.uSnowFlat.value = 1; this._surfU.sport.uPuddle.value = 0.2; // (sports surfaces / landmark grounds: an even dusting, the lines still read)
        this._treeU = { broad: makeTreeU(), con: makeTreeU() }; this._treeU.con.uEver.value = 1;
        this._crowns = []; this._season = null; this._seasonT = 0; this._seasonKey = '';
        // street lamps
        this.lamps = null; this._lampHead = null; this._lampPool = []; this._lampGroup = new THREE.Group(); this._lampGroup.visible = false;
        this._lampGroup.userData.shared = true;
        this._discs = null; this._lampT = 0; this._lampAt = new THREE.Vector3(1e9, 0, 1e9);
        this._lampSlots = []; this._lampNear = []; this._lampAssignT = 0; this._lampReal = null; this._discFar = LAMP_RANGE;

        // post
        this.composer = new EffectComposer(r);
        this.renderPass = new RenderPass(null, null);
        this.outputPass = new OutputPass();
        // OutputPass normally picks these defines only at its first render.
        // Seed the same variant for compile() while the scene downloads.
        const tone = r.toneMapping === THREE.NeutralToneMapping ? 'NEUTRAL_TONE_MAPPING'
            : r.toneMapping === THREE.ACESFilmicToneMapping ? 'ACES_FILMIC_TONE_MAPPING' : 'AGX_TONE_MAPPING';
        this.outputPass.material.defines = { SRGB_TRANSFER:'', [tone]:'' };
        this.finalPass = new ShaderPass(FinalShader);
        this.bloomPass = null; this.smaaPass = null; this.fxaaPass = null; this.gtaoPass = null;
        this.cockpitDisplays = new CockpitDisplays(r, this.composer);
        this.cockpitDisplays.sharp = !this.lean;

        // adaptive quality state
        this._ema = 16.7; this._slowT = 0; this._fastT = 0; this._settle = 2; this._dts = []; this._block = {}; this._backoff = {};
        this._fpsAcc = 0; this._fpsN = 0; this._lastStatsNow = null;
        this._pmrem = new THREE.PMREMGenerator(r);
        this._tmp = { v: new THREE.Vector3(), v2: new THREE.Vector3(), v3: new THREE.Vector3(), m: new THREE.Matrix4(), cam: new THREE.Vector3(), vel: new THREE.Vector3() };
        this.setQuality(opts.quality || 'auto');
    }

    get renderer() { return this._renderer; }
    /** the tier a quality switch is being compiled for (null when none is pending) */
    get pendingQuality() { return this._levelJob ? this._levelJob.tier.name : null; }
    _flushLevelJob() { const J = this._levelJob; if (J) { this._levelJob = null; this._applyLevel(J.level); } }

    /** District replacement: drop scene references without resizing the persistent light pool or cockpit targets. */
    releaseScene() {
        this._cancelEnvJob(); this._flushLevelJob();
        const retained = [this.sun, this.sun.target, this.probe, this.sky, this._lampGroup, this._discs].filter(Boolean);
        for (const o of retained) o.removeFromParent();
        for (const k of ['rain', 'snow']) if (this[k]) { this[k].mesh.removeFromParent(); this[k].dispose(); this[k] = null; }
        this._wxGen++; this._wxBusy = false; this._wxLoc = ''; // discard the old response; setClock refreshes the new place
        this._crowns = []; this._nightMats = []; this._sourceBackdrops = []; this._lampHead = null;
        this.lamps = this._lampDens = this._lampTint = this._lampReal = null; this._lampNear = [];
        for (const sl of this._lampSlots) { sl.lamp = -1; sl.w = sl.target = 0; sl.light.intensity = 0; }
        this.scene = null; this.player = null; this.renderPass.scene = null;
        this.cockpitDisplays.setPlayer(null);
        if (this.gtaoPass) this.gtaoPass.scene = null;
        this._envA?.dispose(); this._envB?.dispose(); this._waterEnv?.dispose();
        this._envA = this._envB = this._waterEnv = null; this._envFade = 1;
        setWaterEnv(null, 1);
        return retained;
    }

    // ------------------------------------------------------------------ scene
    /**
     * @param {THREE.Scene} scene
     * @param {THREE.Camera} camera
     * @param {object} env city.env from cities.js
     * @param {{sky?: THREE.Object3D, replaceLights?: boolean, units?: 'kmh'|'mph'}} o  sky = the world's own sky dome to hide
     */
    setScene(scene, camera, env, o = {}) {
        this._flushLevelJob(); // (a quality switch still being compiled ahead: the new scene starts at that tier)
        this.scene = scene; this.camera = camera; this.env = env; this.mph = o.units === 'mph';
        this._sourceBackdrops = []; this._resetLightWarm();
        scene.traverse(object => { if (Number.isFinite(object.userData?.sourceProjection?.cameraFarM)) this._sourceBackdrops.push(object); });
        this._syncFineLayer();
        camera.layers.enable(1); // layer 1 = seen by the main camera only (rear cabin; the mirror camera stays on layer 0)
        const replace = o.replaceLights !== false;
        if (replace) for (const c of [...scene.children]) if ((c.isDirectionalLight || c.isHemisphereLight || c.isAmbientLight || (c.isLightProbe && c !== this.probe)) && c !== this.sun) scene.remove(c);
        if (o.sky) o.sky.visible = false;
        if (this.hemi.parent) this.hemi.removeFromParent();
        scene.add(this.sun, this.sun.target, this.probe, this.sky, this._lampGroup);
        if (this._discs) scene.add(this._discs);
        // FogExp2 here = aerial perspective (patched chunk below): density is the ground-level extinction coefficient
        // (3.912 / meteorological visibility, from the weather). env.edgeM (or a spot's env.fogFar ≥ 2500 m) sets a
        // minimum haze that hides a scene's content edge; district worlds hide theirs with backdrop masses.
        const edge = env.edgeM ?? (env.fogFar >= 2500 ? env.fogFar : null);
        this._fogBase = edge ? 3.0 / edge : 0;
        scene.fog = new THREE.FogExp2(env.fog, Math.max(this._fogBase, 3.912 / 15000));
        this.setVegetation(o.vegetation || scene.userData?.vegetation || null);
        // Establish the new place's clock and weather before baking its reflections. Building an environment with
        // the previous place's lighting makes the first frame bake it again after the host sets the actual clock.
        scene.background = new THREE.Color(env.fog);
        this._wxInstant = true;
        if ('weather' in o) this._wxOverride = typeof o.weather === 'string' && WEATHER_PRESETS[o.weather] ? o.weather : null;
        if (o.clock) this.setClock(o.clock);
        // setClock refreshes a changed location; a same-location scene still needs its instantaneous weather state.
        if (!this._wx || this._wxInstant) this._refreshWeather({ live: !!this.clock });
        this._applyLighting(true);
        // environment map for reflections (vehicle paint, glass, wet roads)
        this._buildEnvMap(true);
        this._envEl = this.sunElevation;
        // weather
        for (const k of ['rain', 'snow']) if (this[k]) { this[k].mesh.removeFromParent(); this[k].dispose(); this[k] = null; }
        this._wxInstant = true;
        this._applyRainToCockpit();
        // passes
        this.renderPass.scene = scene; this.renderPass.camera = camera;
        if (this.gtaoPass) { this.gtaoPass.scene = scene; this.gtaoPass.camera = camera; }
        else if (this.tier?.ao) this._buildPasses();
        this._settle = 2;
        this._lastStatsNow = null;
        this._fpsAcc = 0; this._fpsN = 0; this.stats.fps = 0; this.stats.frameMs = 0;
    }

    // Start linking the first view's programs together. Drawing immediately
    // makes the driver wait for one material at a time, even in the mirror.
    // Keep the real scene as lighting/fog source, without traversing every
    // hidden mesh in a whole district or drawing a second copy of the scene.
    async prepareArrival() {
        this._primeRequest = null;
        const {scene, camera, _renderer:r} = this;
        if (!scene || !camera || !r.compile) return;
        const target = r.getRenderTarget(), face = r.getActiveCubeFace(), mip = r.getActiveMipmapLevel();
        const first = r.info.programs.length;
        try {
            scene.updateMatrixWorld();
            camera.updateWorldMatrix(true, false);
            const view = new THREE.Frustum().setFromProjectionMatrix(
                new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
                camera.coordinateSystem, camera.reversedDepth);
            const batch = {
                traverseVisible() {}, // lights are collected from scene
                traverse(visit) {
                    scene.traverseVisible(o => {
                        // Other layers also render during the first frame (mirrors).
                        if (!o.geometry || !o.material) return;
                        if (!o.frustumCulled || (o.isSprite ? view.intersectsSprite(o) : view.intersectsObject(o))) visit(o);
                    });
                },
            };
            r.setRenderTarget(this.tier.post === 'off' ? null : this.composer.readBuffer);
            r.compile(batch, camera, scene);
            r.getContext().flush();
        } catch (e) {
            console.warn('[render] arrival warm-up', e);
            return;
        } finally {
            r.setRenderTarget(target, face, mip);
        }
        if (!r.extensions.get('KHR_parallel_shader_compile')) return;
        const programs = r.info.programs.slice(first);
        // Give independent work a few frames to overlap. Waiting for every
        // background link here delays the passes still needed for frame one.
        const until = performance.now() + 100;
        while (this.scene === scene && performance.now() < until && !r.getContext().isContextLost()
            && programs.some(p => p.isReady && !p.isReady())) {
            await new Promise(resolve => setTimeout(resolve, 16));
        }
    }

    // ------------------------------------------------------------------ time of day
    /**
     * Drive sun/sky/lighting from a real clock or a fixed look.
     * setClock({ date, lat, lon, timeZone, timeScale })  — real solar position for that instant & place
     * setClock({ override: 'day'|'sunset'|'dusk'|'night'|'dawn' })  — fixed look (menu option)
     * setClock({ override: null }) returns to the date-driven clock; setClock(null) restores the static city env.
     * `date` may be passed every frame: with timeScale 1 it is used as-is; with timeScale ≠ 1 the renderer
     * advances its own simulated clock from the first date (a later date only re-bases it when it jumps > 1 min).
     */
    setClock(c) {
        if (c === null) { this.clock = null; this._applyLighting(true); return; }
        // `changed`: the look is applied at once (the night switch and the ambient probe jump to the new state) only when
        // the call really changes something. Hosts pass the running date every frame: that must stay a plain update.
        let changed = !this.clock;
        const k = this.clock || (this.clock = { lat: 44.43, lon: 26.1, timeScale: 1, override: null, baseMs: Date.now(), baseReal: performance.now(), lastDate: null });
        if (c.lat !== undefined && c.lat !== k.lat) { k.lat = c.lat; changed = true; }
        if (c.lon !== undefined && c.lon !== k.lon) { k.lon = c.lon; changed = true; }
        if (c.timeZone !== undefined) k.timeZone = c.timeZone;
        if (c.override !== undefined) { const o = c.override && OVERRIDES[c.override] ? c.override : null; if (o !== k.override) { k.override = o; changed = true; } }
        const now = performance.now();
        if (c.timeScale !== undefined && c.timeScale !== k.timeScale) { k.baseMs = this._simMs(); k.baseReal = now; k.timeScale = c.timeScale; changed = true; }
        if (c.date) {
            const ms = +c.date;
            const expected = k.lastDate === null ? null : k.lastDate.ms + (now - k.lastDate.real);
            const jump = expected === null || Math.abs(ms - expected) > 60000;
            if (k.timeScale === 1 || jump) { k.baseMs = ms; k.baseReal = now; }
            if (jump) changed = true;
            k.lastDate = { ms, real: now };
        }
        const loc = k.lat.toFixed(2) + ',' + k.lon.toFixed(2);
        if (loc !== this._wxLoc) { this._wxLoc = loc; this._wxInstant = true; this._seasonT = 0; if (this.scene) this._refreshWeather(); }
        this._applyLighting(changed);
    }
    _simMs() { const k = this.clock; return k.baseMs + (performance.now() - k.baseReal) * k.timeScale; }
    /** current simulated time as a Date (or null without a clock) */
    get simDate() { return this.clock ? new Date(this._simMs()) : null; }

    setPlayer(player) {
        this.player = player; this._applyRainToCockpit(); this._updateHeadlights();
        this.cockpitDisplays.setPlayer(player, this.camera, this.scene, this.tier.post === 'off');
        this.camera?.layers.enable(1);
        this._cabinK = -1; this._updateNight(0);
    }
    _applyRainToCockpit() { this.player?.cockpit?.userData.setRain?.(this._wipers); }

    // ------------------------------------------------------------------ quality
    /** q: 'auto' | 'low' | 'medium' | 'high' | 'ultra' | ladder index */
    setQuality(q) {
        this.auto = q === 'auto';
        let level;
        if (this.auto) level = this.lean ? LEAN_MAX : (typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches) ? 4 : AUTO_MAX;
        else level = typeof q === 'number' ? q : (NAMED[q] ?? 1);
        this.qualityName = this.auto ? 'auto' : (typeof q === 'number' ? QUALITY_LADDER[q].name : q);
        this._block = {}; this._backoff = {};
        this._switchLevel(level);
    }
    /** The light profile (spec 10 R10.5c), for a device whose browser ended a page of the game: auto quality stays at
     *  'low' or below, the cockpit displays are drawn with the world (no output-resolution buffer), and no light set is
     *  compiled ahead. The player's own quality choice turns it off. */
    setLean(on) {
        this.lean = !!on; this.cockpitDisplays.sharp = !this.lean;
        if (this.auto) this.setQuality('auto'); else this._switchLevel(this.level);
    }
    /** layer 3 = the buildings' fine detail (roof edges, chimneys, entrances: building-fine-detail.js): main view only, and
     *  only on the medium and higher tiers of non-touch devices, so the cheaper tiers keep their triangle and draw-call count */
    _syncFineLayer() {
        const touch = typeof window !== 'undefined' && (('ontouchstart' in window) || navigator.maxTouchPoints > 0);
        if (this.camera) this.camera.layers[!touch && this.level <= NAMED.medium ? 'enable' : 'disable'](3);
    }
    _applyLevel(level) {
        level = THREE.MathUtils.clamp(level, 0, QUALITY_LADDER.length - 1);
        this.level = level;
        const t = this.tier = QUALITY_LADDER[level];
        const touch = typeof window !== 'undefined' && (('ontouchstart' in window) || navigator.maxTouchPoints > 0);
        this._treeU.broad.uLeaf.value = this._treeU.con.uLeaf.value = level >= 4 || touch ? 0.5 : 1; // (patchCrowns: one noise octave and no outline cut-out on the low tiers and on phones)
        const r = this._renderer;
        // close-up car models and detailed parked cars: medium and up, never on touch devices (their frame stays as light as it was)
        setFleetDetail(level <= 3 && !(typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches));
        const pr = Math.min(typeof devicePixelRatio !== 'undefined' ? devicePixelRatio : 1, t.pr);
        this._worldPixelRatio = pr;
        const outputPR = displayPixelRatio(pr, globalThis.devicePixelRatio, this.width, this.height, this.cockpitDisplays.active);
        if (r.getPixelRatio() !== outputPR) r.setPixelRatio(outputPR);
        const cssSize = r.getSize(this._bufferCSSSize ||= new THREE.Vector2());
        if (cssSize.x !== this.width || cssSize.y !== this.height) r.setSize(this.width, this.height, false);
        this.composer.setPixelRatio(pr);
        this.composer.setSize(this.width, this.height);
        this.cockpitDisplays.resize(this.width, this.height, pr);
        // shadows
        if (t.shadow) {
            if (this.sun.shadow.mapSize.x !== t.shadow) { this.sun.shadow.map?.dispose(); this.sun.shadow.map = null; this.sun.shadow.mapSize.set(t.shadow, t.shadow); }
            this.sun.castShadow = this._sunShadows !== false;
            const span = t.span || SHADOW_SPAN, sc = this.sun.shadow.camera, h = span / 2;
            sc.left = -h; sc.right = h; sc.top = h; sc.bottom = -h; sc.updateProjectionMatrix();
            const texel = span / t.shadow;
            this.sun.shadow.bias = -0.0004; this.sun.shadow.normalBias = texel * 0.9;
            this.sun.shadow.radius = 3;
        } else {
            this.sun.castShadow = false;
            this.sun.shadow.map?.dispose(); this.sun.shadow.map = null;
            this.sun.shadow.mapPass?.dispose(); this.sun.shadow.mapPass = null;
        }
        this._syncFineLayer();
        this._buildPasses();
        this.cockpitDisplays.prewarm(this.camera, this.scene, t.post === 'off');
        if (this._lampGroup) this._syncLampPool();
        this._settle = 2; this._slowT = 0; this._fastT = 0;
        this.stats.lean = this.lean;
        Object.assign(this.stats, { pixelRatio: pr, shadows: t.shadow, post: t.post + (t.ao ? '+ao' : ''), quality: this.auto ? `auto (${t.name})` : t.name, auto: this.auto, level });
    }
    /**
     * A quality change during play (the player's choice or an automatic step). Three keys each lit program on the light
     * counts (the sun's shadow, the street-lamp lights of the tier's pool) and the post passes have programs of their own,
     * so the first frame of another tier compiled every lit program of the scene and the new passes at once: 44 programs
     * and a 2.5 s frame in software GL going from Low to High in Cișmigiu (hitch-probe.cjs), and at night every automatic
     * step changed the lamp light count. The new tier is compiled ahead instead, over a few frames, while the current one
     * keeps drawing: its post passes, the cockpit displays, then every mesh of the scene in the light set the new tier will
     * show (several programs a frame where the browser compiles in parallel, one a frame elsewhere); it is applied once
     * every program is ready. Without a scene, or in the light profile (no programs compiled ahead), it applies at once.
     */
    _switchLevel(level) {
        level = THREE.MathUtils.clamp(level, 0, QUALITY_LADDER.length - 1);
        if (this._levelJob?.level === level) return;
        this._levelJob = null;
        if (level === this.level && this.tier) { this._applyLevel(level); return; }
        if (!this.scene || !this.camera || this.lean || !this.tier) { this._applyLevel(level); return; }
        const t = QUALITY_LADDER[level], lamps = this.lamps?.length ? (t.lamps || 0) : 0;
        const set = { s: !!t.shadow && this._sunShadows !== false, l: lamps > 0 && (this._lampK || 0) > 0, n: lamps };
        const cur = this.tier, curLamps = this.lamps?.length ? (cur.lamps || 0) : 0;
        // nothing new to compile: the same light state and no pass the current tier lacks
        const sameLight = set.s === this.sun.castShadow && (set.l ? curLamps === lamps && this._lampGroup.visible : !this._lampGroup.visible);
        const newPass = (t.post === 'full' && !this.bloomPass) || (t.post !== 'off' && t.aa === 'smaa' && !this.smaaPass) || (t.aa === 'fxaa' && !this.fxaaPass) || (t.post !== 'off' && t.ao && !this.gtaoPass) || (t.post === 'off') !== (cur.post === 'off');
        if (sameLight && !newPass) { this._applyLevel(level); return; }
        const parallel = !!this._renderer.extensions.get?.('KHR_parallel_shader_compile');
        this._levelJob = { level, tier: t, set, stage: 'passes', mats: null, W: null, frames: 0, t0: performance.now(), maxNew: parallel ? 8 : 1, budget: parallel ? 4 : 3 };
    }
    /** the pending quality switch's warm-up, one frame of it (advanceEnvironment); true while one is pending */
    _stepLevelJob() {
        const J = this._levelJob; if (!J) return false;
        if (!this.scene || !this.camera) { this._levelJob = null; return false; }
        const r = this._renderer, t = J.tier; J.frames++;
        const keep = { target: r.getRenderTarget(), face: r.getActiveCubeFace(), mip: r.getActiveMipmapLevel() };
        try {
            if (J.stage === 'passes') {
                if (!J.mats) {
                    if (t.post !== 'off' && t.ao && !this.gtaoPass) { if (!this._gtaoClass) { this._loadGtao().catch(() => {}); if (J.frames < 600) return true; } else this._makeGtao(); }
                    const passes = [];
                    if (t.post === 'full') passes.push(this._pass('bloomPass'));
                    if (t.post !== 'off' && t.aa === 'smaa') passes.push(this._pass('smaaPass'));
                    else if (t.post !== 'off' && t.aa === 'fxaa') passes.push(this._pass('fxaaPass'));
                    if (t.post !== 'off' && t.ao && this.gtaoPass) passes.push(this.gtaoPass);
                    if (t.post !== 'off') passes.push(this.outputPass, this.finalPass);
                    const last = t.post === 'off' ? null : t.aa === 'smaa' ? this.smaaPass : t.aa === 'fxaa' ? this.fxaaPass : this.finalPass;
                    J.mats = [];
                    for (const p of passes) for (const m of passMaterials(p)) { J.mats.push([m, this.composer.readBuffer]); if (p === last) J.mats.push([m, null]); }
                }
                const Q = this._warmQuad || (this._warmQuad = (() => { const scene = new THREE.Scene(), mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); mesh.frustumCulled = false; scene.add(mesh); return { scene, mesh, cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1) }; })());
                const t0 = performance.now(), n0 = r.info.programs.length;
                while (J.mats.length && r.info.programs.length - n0 < J.maxNew && performance.now() - t0 < J.budget) {
                    const [m, target] = J.mats.shift(); Q.mesh.material = m; r.setRenderTarget(target); r.compile(Q.scene, Q.cam);
                }
                Q.mesh.material = null;
                settlePrograms(r, n0);
                if (!J.mats.length) J.stage = 'cockpit';
                return true;
            }
            if (J.stage === 'cockpit') { const n0 = r.info.programs.length; this.cockpitDisplays.prewarm(this.camera, this.scene, t.post === 'off'); settlePrograms(r, n0); J.stage = 'meshes'; return true; }
            if (J.stage === 'meshes') {
                if (!J.W) J.W = this._warmJob([J.set]);
                if (this._stepWarmJob(J.W, J.budget, J.maxNew)) { J.stage = 'draw'; J.W = this._warmJob([J.set]); J.W.meshes = onePerKind(J.W.meshes); }
                return true;
            }
            if (J.stage === 'draw') { // one draw of each mesh in the new set: the pipelines some backends build at a first draw
                if (this._drawWarm(J.W, J.set, { maxMats: J.maxNew > 1 ? 12 : 4, maxBytes: 4e6, maxPx: 2.2e6 })) { J.stage = t.post !== 'off' && t.ao && this.gtaoPass ? 'normals' : 'ready'; J.W = null; }
                return true;
            }
            if (J.stage === 'normals') { // the GTAO prepass draws the scene with one normal material: its programs per mesh kind
                if (!J.W) J.W = this._warmJob([J.set], this.gtaoPass.normalMaterial);
                if (this._stepWarmJob(J.W, J.budget, J.maxNew)) { J.stage = 'ready'; J.W = null; }
                return true;
            }
            // every program compiled ahead is linked (parallel compile: the first draw would otherwise wait for it)
            if (J.frames < 600 && r.info.programs.some(p => !p.isReady())) return true;
        } catch (e) { console.warn('[render] quality warm-up', e); }
        finally { r.setRenderTarget(keep.target, keep.face, keep.mip); }
        this._levelJob = null; this.switchStats = { level: J.level, frames: J.frames, ms: Math.round(performance.now() - J.t0) };
        this._applyLevel(J.level);
        return false;
    }
    _buildPasses() {
        const t = this.tier, c = this.composer, w = this.width, h = this.height;
        for (const p of [...c.passes]) c.removePass(p);
        // Removed passes still own render targets. Auto/high → low must release those allocations.
        for (const [name, needed] of [['bloomPass', t.post === 'full'], ['smaaPass', t.post !== 'off' && t.aa === 'smaa'], ['gtaoPass', t.post !== 'off' && t.ao]]) {
            if (!needed && this[name]) { this[name].dispose(); this[name] = null; }
        }
        if (t.post === 'off') return;
        c.addPass(this.renderPass);
        c.addPass(this.cockpitDisplays.capturePass);
        if (t.ao && this.scene && this.camera) { // (GTAO needs a camera: an 'ultra' set before the first scene is built at setScene)
            if (!this.gtaoPass) this._gtaoLoading ??= this._loadGtao().then(() => {
                if (!this.tier.ao || !this.scene || !this.camera) return;
                this._makeGtao(w, h);
                if (this.tier.ao) this._buildPasses();
            }).finally(() => { this._gtaoLoading = null; });
            if (this.gtaoPass) { this.gtaoPass.scene = this.scene; this.gtaoPass.camera = this.camera; c.addPass(this.gtaoPass); }
        }
        if (t.post === 'full') c.addPass(this._pass('bloomPass'));
        c.addPass(this.outputPass);
        c.addPass(this.finalPass);
        this.finalPass.uniforms.uGrain.value = t.post === 'full' ? 0.035 : 0.0;
        if (t.aa === 'smaa') c.addPass(this._pass('smaaPass'));
        else if (t.aa === 'fxaa') c.addPass(this._pass('fxaaPass'));
        c.setSize(w, h); // propagate sizes to newly added passes
        this._updateResUniforms();
    }
    _loadGtao() { return (this._gtaoModule ??= import('../vendor/addons/GTAOPass.js').then(m => { this._gtaoClass = m.GTAOPass; return m; }, e => { this._gtaoModule = null; throw e; })); }
    /** the GTAO pass (ultra), once its module is loaded; kept while the tier uses it */
    _makeGtao(w = this.width, h = this.height) {
        if (this.gtaoPass) return this.gtaoPass;
        const GTAOPass = this._gtaoClass; if (!GTAOPass || !this.scene || !this.camera) return null;
        this.gtaoPass = new GTAOPass(this.scene, this.camera, w, h);
        // The pass draws the scene's normals with one override material. A mesh whose shape lives in its own vertex
        // shader is drawn there in its rest shape: the walkers' hidden outfit parts (an umbrella canopy, a backpack, a
        // coat skirt on everyone) and unposed limbs became faint boxes and stray dark patches around people at Ultra
        // (owner: "shadows for pedestrians, invisible boxes"). Such meshes (userData.skipNormalPrepass) sit that
        // prepass out; they are still drawn, lit and shadowed as before.
        { const pass = this.gtaoPass, hide = pass.overrideVisibility.bind(pass), show = pass.restoreVisibility.bind(pass), parked = [];
          // A transparent mesh (fountain jets and spray, glass, water) is drawn opaque by that override material too: the
          // fountains' jets became grey ghost shapes ("fountains are still just a shadow"). Transparent meshes sit it out as well.
          const skip = o => o.userData?.skipNormalPrepass || (o.isMesh && (Array.isArray(o.material) ? o.material.some(m => m?.transparent) : o.material?.transparent));
          // (parked meshes are flagged too: a pre-render hook that sets its own mesh's visibility, the crowd's, must leave it off)
          pass.overrideVisibility = () => { hide(); pass.scene?.traverse(o => { if (o.visible && skip(o)) { o.visible = false; o.userData.prepassParked = true; parked.push(o); } }); };
          pass.restoreVisibility = () => { for (const o of parked) { o.visible = true; delete o.userData.prepassParked; } parked.length = 0; show(); };
          // A parked mesh that brings its own posed prepass material (the crowd: crowd.js crowdNormalMaterial) is then drawn
          // into the same normal / depth target alone (layer 31). Without its depth the occlusion of whatever stands behind a
          // person was painted over them (owner, 2026-11-15: "people are seethrough?", a seated visitor at a café terrace).
          const renderOverride = pass.renderOverride.bind(pass);
          pass.renderOverride = (renderer, material, target, clearColor, clearAlpha) => {
              renderOverride(renderer, material, target, clearColor, clearAlpha);
              const own = material === pass.normalMaterial ? parked.filter(o => o.userData.prepassMaterial) : [];
              if (!own.length || !pass.scene || !pass.camera) return;
              const cam = pass.camera, scene = pass.scene, mask = cam.layers.mask, bg = scene.background, auto = renderer.autoClear, sm = renderer.shadowMap, smAuto = sm.autoUpdate, smNeeds = sm.needsUpdate;
              const saved = own.map(o => [o, o.material, o.layers.mask]);
              for (const o of own) { o.visible = true; delete o.userData.prepassParked; o.material = o.userData.prepassMaterial; o.layers.set(31); }
              cam.layers.set(31); scene.background = null; sm.autoUpdate = false; sm.needsUpdate = false; renderer.setRenderTarget(target); renderer.autoClear = false;
              try { renderer.render(scene, cam); }
              finally { cam.layers.mask = mask; scene.background = bg; renderer.autoClear = auto; sm.autoUpdate = smAuto; sm.needsUpdate = smNeeds; for (const [o, m, l] of saved) { o.material = m; o.layers.mask = l; o.visible = false; o.userData.prepassParked = true; } }
          }; }
        this.gtaoPass.updateGtaoMaterial({ radius: 0.6, distanceExponent: 1.5, thickness: 1, scale: 1 });
        this.gtaoPass.blendIntensity = 0.85;
        return this.gtaoPass;
    }
    /** a post pass by its property name, made the first time a tier needs it (and by a quality switch's warm-up ahead) */
    _pass(name) {
        if (this[name]) return this[name];
        const w = this.width, h = this.height;
        if (name === 'bloomPass') this.bloomPass = new UnrealBloomPass(new THREE.Vector2(w, h), 0.32, 0.55, 0.95);
        else if (name === 'smaaPass') this.smaaPass = new SMAAPass(w * this._worldPixelRatio, h * this._worldPixelRatio);
        else if (name === 'fxaaPass') this.fxaaPass = new ShaderPass(FXAAShader);
        return this[name];
    }
    _updateResUniforms() {
        const pr = this._worldPixelRatio;
        this.finalPass.uniforms.uRes.value.set(this.width * pr, this.height * pr);
        if (this.fxaaPass) this.fxaaPass.material.uniforms.resolution.value.set(1 / (this.width * pr), 1 / (this.height * pr));
    }

    resize(w, h) {
        this.width = w; this.height = h;
        this._renderer.setSize(w, h, false);
        this.composer.setSize(w, h);
        this.cockpitDisplays.resize(w, h, this._worldPixelRatio);
        this._updateResUniforms();
        this._settle = Math.max(this._settle, 1);
    }

    // ------------------------------------------------------------------ frame
    /** Advance the existing scene's environment without drawing or ticking any actors.
     * A window uses its dedicated source-world camera and configures off-axis
     * projection AFTER this update; cull:false preserves that projection. */
    advanceEnvironment(dt, {camera = this.camera, cockpit = true, cull = true} = {}) {
        if (!this.scene || !camera) return false;
        if (!Number.isFinite(dt) || dt < 0) throw new RangeError('Finite nonnegative environment dt required');
        this.time += dt;
        tickWater(dt);
        const T = this._tmp;
        camera.getWorldPosition(T.cam);
        // sky follows the camera
        this.sky.position.copy(T.cam);
        this.sky.material.uniforms.uTime.value = this.time;
        if (this.clock || this._wx) {
            this._applyLighting();
            // refresh reflections when the sun moved > ENV_REBUILD_DEG (≤ every 2 s; the sky is constant below -14°),
            // cross-faded so there is no visible pop
            this._envT -= dt;
            const e0 = this._envEl, e1 = this.sunElevation;
            const dc = this._wx ? Math.abs(this._wx.cloud - (this._envCloud ?? this._wx.cloud)) : 0;
            if (!this._envJob && this._envT <= 0 && ((Math.abs(e1 - e0) > ENV_REBUILD_DEG && !(e0 < -14 && e1 < -14)) || dc > 0.2)) {
                this._envT = 2; this._buildEnvMap(); this._envEl = e1;
            }
        }
        this._stepEnvJob();
        this._stepEnvFade(dt);
        this._stepLevelJob();
        this._stepLightWarm();
        this._updateNight(dt);
        this._updateSun(T.cam);
        this._updateLamps(T.cam, dt, camera);
        // weather + cockpit
        const p = cockpit ? this.player : null;
        if (p) {
            T.vel.set(p.fx * p.speed, 0, p.fz * p.speed);
            const ck = p.cockpit?.userData;
            if (ck) {
                ck.tick?.(dt);
                // looking back: the driver's own seat back/headrest steps out of the way (as if the head turned past it)
                if (ck.driverSeatBack) {
                    camera.getWorldDirection(T.v); const back = T.v.x * p.fx + T.v.z * p.fz < -0.35;
                    ck.driverSeatBack.visible = !back;
                }
                if (this.opts.autoGauges && ck.updateGauges) {
                    const sp = Math.abs(p.speed), gear = Math.min(5, Math.floor(sp / 8.5));
                    const rpm = 0.11 + Math.min(0.85, ((sp - gear * 8.5) / 8.5) * 0.55 + 0.18 + (p.speed > 0.3 ? 0.05 : 0));
                    ck.updateGauges(p.speed, sp < 0.3 ? 0.1 : rpm, 0.72, this.mph);
                }
            }
        } else T.vel.set(0, 0, 0);
        this._updateWeather(dt, T.cam, T.vel);
        if (cockpit) this._updateWindshield();
        if (cull) this._fogCull(camera);
        return true;
    }

    /** Render one frame. dt advances effects; diagnostics use actual visible frame cadence. */
    frame(dt) {
        const { scene, camera } = this;
        if (!scene || !camera) return;
        const now = performance.now();
        const visible = typeof document === 'undefined' || document.visibilityState !== 'hidden';
        const elapsed = visible && this._lastStatsNow != null ? (now - this._lastStatsNow) / 1000 : 0;
        this._lastStatsNow = visible ? now : null;
        if (!visible) { this._fpsAcc = 0; this._fpsN = 0; this.stats.fps = 0; this.stats.frameMs = 0; }
        if (dt === undefined) dt = this._lastNow ? Math.min(0.1, (now - this._lastNow) / 1000) : 1 / 60;
        this._lastNow = now;
        this.advanceEnvironment(dt);
        const p = this.player;
        // render
        const fu = this.finalPass.uniforms; fu.uTime.value = this.time;
        this.sun.shadow.needsUpdate = true;
        this.cockpitDisplays.begin(scene, camera, p, this._worldPixelRatio, this.width, this.height);
        if (this.tier.post === 'off') this.cockpitDisplays.renderLow(scene, camera, this.outputPass);
        else this.composer.render(dt);
        this.cockpitDisplays.render(scene, camera);
        // The real materials now hold their own references to linked programs.
        if (this._arrival) { this._arrival.release(); this._arrival = null; }
        this.displayStats = this.cockpitDisplays.stats;
        // stats
        const info = this._renderer.info;
        this.stats.drawCalls = info.render.calls; this.stats.triangles = info.render.triangles;
        info.reset();
        if (elapsed > 0 && Number.isFinite(elapsed)) {
            this.stats.frameMs = Math.round(elapsed * 10000) / 10;
            this._fpsAcc += elapsed; this._fpsN++;
            if (this._fpsAcc >= 0.5) {
                const rate = this._fpsN / this._fpsAcc, precision = rate < 1 ? 100 : rate < 10 ? 10 : 1;
                this.stats.fps = Math.round(rate * precision) / precision;
                this._fpsAcc = 0; this._fpsN = 0;
            }
        }
        this._adapt(dt);
    }

    /**
     * In rain / snow / fog the visibility is far shorter than the world's draw distance: pull the camera far plane in to
     * where the fog leaves < 0.5 % of an object's colour (FogExp2: exp(-(d·z)²) = 0.005 → z ≈ 2.3 / d), so whole cells,
     * buildings and their draw calls are frustum-culled. Never below 220 m, restored as soon as it clears; clear-weather
     * fog is left alone (backdrops beyond it are meant to show).
     */
    /** Read the current scene/weather limit without rewriting a camera projection. */
    visibilityFar(baseFar) {
        const fog = this.scene?.fog;
        let want = Math.min(baseFar, this.tier?.far || Infinity);
        if (fog?.isFogExp2 && fog.density > 0) want = Math.min(want, Math.max(220, 5.3 / fog.density)); // 0.5 % left
        for (const object of this._sourceBackdrops || []) {
            let visible = true;
            for (let p = object; p; p = p.parent) if (!p.visible) { visible = false; break; }
            if (visible) want = Math.max(want, Math.min(baseFar, object.userData.sourceProjection.cameraFarM));
        }
        return want;
    }

    _fogCull(camera) {
        if (!camera?.isPerspectiveCamera) return;
        if (this._farSet === undefined || Math.abs(camera.far - this._farSet) > 0.01) { this._farBase = camera.far; this._farSet = camera.far; }
        const want = this.visibilityFar(this._farBase);
        if (Math.abs(want - camera.far) > camera.far * 0.04) { camera.far = want; camera.updateProjectionMatrix(); this._farSet = want; }
    }

    _updateSun(cam) {
        const s = this.sun, T = this._tmp, src = this._sunLightDir || this._sunDir;
        // the light direction only follows the sun in SHADOW_DIR_DEG steps: a continuously rotating shadow camera
        // makes every shadow edge crawl across texels
        const d = this._shadowDir;
        if (d.dot(src) < Math.cos(SHADOW_DIR_DEG * Math.PI / 180) || !s.castShadow) d.copy(src);
        // centre the shadow frustum a bit ahead of the player, snapped to shadow texels (no shimmering)
        const p = this.player;
        const c = T.v.copy(cam); c.y = 0;
        const span = this.tier?.span || SHADOW_SPAN;
        if (p) { c.x += p.fx * span * 0.25; c.z += p.fz * span * 0.25; }
        if (s.castShadow) {
            const texel = span / s.shadow.mapSize.x;
            const right = T.v2.set(0, 1, 0).cross(d).normalize(); const up = T.v3.copy(d).cross(right).normalize();
            const cr = c.dot(right), cu = c.dot(up);
            c.addScaledVector(right, Math.round(cr / texel) * texel - cr).addScaledVector(up, Math.round(cu / texel) * texel - cu);
        }
        s.target.position.copy(c);
        s.position.copy(c).addScaledVector(d, 400);
        s.target.updateMatrixWorld();
    }

    _updateWindshield() {
        const fu = this.finalPass.uniforms;
        const ck = this.player?.cockpit;
        const ws = ck?.userData.windshield, st = ck?.userData.wiperState;
        const wr = this._wx ? Math.max(this._wx.rain, this._wx.snow * 0.5) : 0;
        if (!ws || !st || !(wr > 0.02) || this.tier.post === 'off' || !ck.visible || !this.player.cockpit.parent) { fu.uRain.value = 0; return; }
        const cam = this.camera, T = this._tmp;
        this.player.rig?.updateMatrixWorld(true);
        cam.updateMatrixWorld(true);
        const A = T.m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse.copy(cam.matrixWorld).invert());
        const mw = ck.matrixWorld;
        const O = T.v.copy(ws.origin).applyMatrix4(mw);
        const U = T.v2.copy(ws.u).transformDirection(mw);
        const S = T.v3.copy(ws.s).transformDirection(mw);
        const e = A.elements; // column-major
        const clip = (x, y, z, w) => [e[0] * x + e[4] * y + e[8] * z + e[12] * w, e[1] * x + e[5] * y + e[9] * z + e[13] * w, e[3] * x + e[7] * y + e[11] * z + e[15] * w];
        const cu = clip(U.x, U.y, U.z, 0), cs = clip(S.x, S.y, S.z, 0), co = clip(O.x, O.y, O.z, 1);
        // windshield centre must be in front of the camera (not looking back)
        const wMid = co[2] + cs[2] * ws.len * 0.5;
        if (wMid <= 0.05) { fu.uRain.value = 0; return; }
        const H = fu.uH.value.set(cu[0], cs[0], co[0], cu[1], cs[1], co[1], cu[2], cs[2], co[2]);
        H.invert();
        fu.uWs.value.set(ws.len, ws.halfW0, ws.halfW1);
        fu.uWp0.value.set(ws.wipers[0].px, ws.wipers[0].ps, ws.wipers[0].len);
        fu.uWp1.value.set(ws.wipers[1].px, ws.wipers[1].ps, ws.wipers[1].len);
        fu.uWiper.value.set(st.a0, st.a1, st.sweep, st.period);
        fu.uWT.value = st.t; fu.uRainT.value = st.rainT;
        fu.uRain.value = st.on ? Math.min(1, 0.35 + wr) : 0;
        // keep the rear-view mirror (a plane in front of the camera, player.js) free of droplets
        const mir = this.player.mirror, mk = fu.uMask.value;
        mk.set(2, 2, -2, -2);
        if (mir && mir.visible && mir.geometry) {
            mir.updateMatrixWorld(true);
            const pa = mir.geometry.parameters || { width: 0.33, height: 0.11 }, hw = pa.width / 2 + 0.03, hh = pa.height / 2 + 0.03;
            for (const [x, y] of [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]]) {
                const q = T.v.set(x, y, 0).applyMatrix4(mir.matrixWorld).applyMatrix4(A);
                const qx = q.x * 0.5 + 0.5, qy = q.y * 0.5 + 0.5; // applyMatrix4 divides by w
                mk.x = Math.min(mk.x, qx); mk.y = Math.min(mk.y, qy); mk.z = Math.max(mk.z, qx); mk.w = Math.max(mk.w, qy);
            }
        }
    }

    // ------------------------------------------------------------------ adaptive quality
    /** feed one frame interval (seconds). Public for testing. */
    _adapt(dt) {
        if (!this.auto || this._levelJob) return; // (a step already being compiled ahead)
        if (dt <= 0 || dt > 0.25) return; // tab switch / hitch
        if (this._settle > 0) { this._settle -= dt; return; }
        const ms = dt * 1000;
        const a = 1 - Math.exp(-dt / 0.4);
        this._ema += (ms - this._ema) * a;
        // display refresh estimate (10th percentile of recent intervals, clamped to 59..144 Hz)
        const d = this._dts; d.push(ms); if (d.length > 120) d.shift();
        if (!this._refresh || d.length < 120 || ++this._refreshAge >= 30) { // (sorted twice a second, not every frame)
            const sorted = [...d].sort((x, y) => x - y); this._refreshAge = 0;
            this._refresh = THREE.MathUtils.clamp(sorted[Math.floor(sorted.length * 0.1)] || 16.7, 6.9, 16.9);
        }
        const refresh = this._refresh;
        const up = Math.max(11, refresh * 1.1), down = 20;
        this._slowT = this._ema > down ? this._slowT + dt : 0;
        this._fastT = this._ema < up ? this._fastT + dt : 0;
        const now = this.time;
        if (this._slowT > 2 && this.level < AUTO_MIN) {
            // block the level we leave; each level's own back-off doubles every time it fails (20 s, 40 s, … ≤ 10 min)
            const bo = this._backoff[this.level] || 20;
            this._block[this.level] = now + bo; this._backoff[this.level] = Math.min(bo * 2, 600);
            this._switchLevel(this.level + 1);
            this._ema = Math.min(this._ema, 18);
        } else if (this._fastT > 5 && this.level > (this.lean ? LEAN_MAX : AUTO_MAX) && !((this._block[this.level - 1] || 0) > now)) {
            this._switchLevel(this.level - 1);
            this._ema = 16;
        }
    }
    dispose() {
        this._primeRequest = null;
        this._arrival?.release(); this._arrival = null;
        this._cancelEnvJob(); this._disposeEnvScene();
        this.cockpitDisplays.dispose();
        this._wxGen++; this.snow?.dispose();
        this.composer.dispose?.(); this._envOut?.dispose(); this._envA?.dispose(); this._envB?.dispose(); this._envQuad?.dispose(); this._pmrem.dispose(); this.rain?.dispose();
    }
}
mixin(Renderer3D, LightingMethods, WeatherMethods, LampMethods);
