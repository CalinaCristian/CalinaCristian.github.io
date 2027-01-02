// Link the common programs before any geometry is available. Three's program
// keys depend on the light counts, fog, environment layout and render target.
// Menu guesses only compile. A confirmed drive, a visit selected on the map,
// or a large Seattle scene about to build can exercise the crowd offscreen.
import * as THREE from '../vendor/three.module.min.js';
import { crowdMaterial, crowdDepthMaterial, initCrowdTextures } from './crowd.js';
import { fleetMaterial } from './vehicle-materials.js';
import { solidMaterial } from './world-materials.js';
import { patchSurface, patchCrowns } from './render-shaders.js';
import { roadSurfaceMaterials } from './road-surface.js';
import { handsMaterial } from './first-person-hands.js';
import { figureMaterial } from './first-person-figure.js';
import { patchSpotFacade } from './facade-detail.js';
import { patchWindowLights } from './spots/facade-finish.js';
import { solarPosition } from './weather.js';
import { CITIES, localHours } from './game-common.js';

// Mirrors the time-of-day choices without mutating the player's clock.
function nightAt(city, tod) {
    if (tod === 'night' || tod === 'dusk') return true;
    if (tod === 'day' || tod === 'golden') return false;
    const { center, timeZone } = CITIES[city];
    const now = new Date();
    const hour = /^h\d/.test(tod) ? Number(tod.slice(1)) : {dawn:6.5, rush:8.5, noon:12.5}[tod];
    const shift = hour == null ? 0 : (hour-localHours(now,timeZone)+24)%24;
    return solarPosition(+now + 36e5*shift, center.lat, center.lon).elevation < 0;
}

export function primeArrival(host, {kind,id,city}, tod, confirmed = false, { selected = false, addSurfaces } = {}) {
    const r = host._renderer;
    if (host.lean || !r?.extensions?.get('KHR_parallel_shader_compile') || !CITIES[city]) return;
    const night = nightAt(city,tod), spot = kind === 'spot';
    const extraLights = spot && id === 'old-town-lipscani' ? 3 : 0;
    const batched = spot && (id === 'pike-place' || id === 'space-needle');
    // Troll floodlights, chess lantern and car headlights stay attached at
    // zero intensity during the day. They count towards every lit program.
    const cones = !spot || id === 'fremont-troll' ? 2 : id === 'cismigiu' ? 1 : 0;
    const market = id === 'pike-place' && spot;
    const key = [host.tier.name,city,spot,night,extraLights,batched,cones,market].join('/');
    if (host._arrival?.key === key) {
        if (confirmed) host._arrival.confirm();
        else if (selected) host._arrival.select();
        return;
    }
    host._arrival?.release();
    host._arrival = null;
    const existing = new Set(r.info.programs);
    const proxy = primePrograms(host, {spot,city,night,extraLights,batched,market,cones,addSurfaces});
    // Use the extension's non-blocking readiness check. Querying active
    // uniforms before a link finishes can freeze keyboard and pointer input.
    const pending = new Set(r.info.programs.filter(p => !existing.has(p)));
    let timer, idle, retries = 40, canDraw = true, retiring = false;
    // On a confirmed visit the static portraits usually arrive while we
    // fetch terrain. Upload before the first shadow and colour passes queue
    // GPU work. Never wait for a download or interrupt an active scene.
    let requested = false;
    function primePortraits() {
        if (requested || !spot || !confirmed || !r.initTexture || host.scene) return;
        requested = true;
        proxy.crowd.userData.portraitsReady?.then(() => {
            if (retiring || host.scene || host.lean || host.tier !== proxy.tier ||
                host._renderer !== r || r.getContext().isContextLost()) return;
            initCrowdTextures(r, proxy.crowd);
        }).catch(e => console.warn('[render] portrait warm-up', e));
    }
    primePortraits();
    function warmCrowd() {
        // The menu host only primes eligible desktops. Skip late results and
        // changed tiers, and never delay scene attachment for an unfinished link.
        if (!canDraw || pending.size || host.scene || host.lean ||
            host.tier !== proxy.tier || host.tier.post === 'off' || r.getContext().isContextLost()) return;
        canDraw = false;
        try { drawCrowdTriangle(host, proxy); }
        catch (e) { console.warn('[render] crowd warm-up', e); }
    }
    function scheduleCrowd() {
        if (!spot) { if (confirmed) warmCrowd(); return; }
        // Give menu input priority. A late idle callback must not compete
        // with the terrain builder's explicit opportunity to warm the crowd.
        if (selected && !confirmed && canDraw && !pending.size && idle == null && globalThis.requestIdleCallback) {
            idle = requestIdleCallback(() => { if (!confirmed) warmCrowd(); });
        }
    }
    function poll() {
        if (r.getContext().isContextLost()) {
            pending.clear();
            if (retiring) proxy.release();
            return;
        }
        for (const p of pending) {
            if (!r.info.programs.includes(p)) { pending.delete(p); canDraw = false; }
            else if (p.isReady()) {
                pending.delete(p);
                if (!retiring) try { p.getUniforms(); } catch { canDraw = false; /* the live renderer reports link errors */ }
            }
        }
        if (pending.size && --retries) timer = setTimeout(poll,130);
        else if (retiring) proxy.release();
        else scheduleCrowd();
    }
    timer = setTimeout(poll,130);
    host._arrival = {
        key,
        beforeBuild() {
            // Only the two big Seattle scenes have enough CPU work left
            // to overlap ANGLE's first crowd draw with the terrain build.
            if (!batched || !confirmed || !canDraw || host.scene || r.getContext().isContextLost()) return;
            if (pending.size && retries > 0) {
                clearTimeout(timer);
                poll();
            }
            warmCrowd();
        },
        select() { selected = true; scheduleCrowd(); },
        confirm() { confirmed = true; primePortraits(); if (!spot) warmCrowd(); },
        release() {
            if (retiring) return;
            canDraw = false;
            retiring = true;
            if (idle != null) globalThis.cancelIdleCallback?.(idle);
            // A change of destination can discard the previous guess in the
            // middle of an asynchronous link. ANGLE may still query that GL
            // program. Let the bounded poll finish before dropping its owner.
            if (pending.size && retries > 0) return;
            clearTimeout(timer);
            proxy.release();
        },
    };
}

function primePrograms(host, {spot, city, night, extraLights, batched, market, cones, addSurfaces}) {
    const r = host._renderer;
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera();
    const sun = new THREE.DirectionalLight();
    sun.castShadow = !!host.tier.shadow && !night;
    scene.add(sun, new THREE.LightProbe());
    for (let i=0; i<cones; i++) scene.add(new THREE.SpotLight());
    if (night) for (let i=0; i<host.tier.lamps; i++) scene.add(new THREE.PointLight());
    for (let i=0; i<extraLights; i++) scene.add(new THREE.PointLight());
    scene.fog = new THREE.FogExp2();
    const env = new THREE.Texture({ width:768, height:1024 }, THREE.CubeUVReflectionMapping);
    if (host.opts.envLighting > 0) scene.environment = env;
    const map = new THREE.Texture({width:1,height:1});
    const geo = new THREE.BufferGeometry();
    const temp = [];
    const add = (m, instance = false, shared = false) => {
        const mesh = instance ? new THREE.InstancedMesh(geo,m,1) : new THREE.Mesh(geo,m);
        scene.add(mesh);
        if (instance) temp.push(mesh);
        if (!shared) temp.push(m);
        return mesh;
    };
    const lights = scene.children.slice(), crowd = crowdMaterial(city);
    add(crowd, true, true);
    if (host.sky?.material) add(host.sky.material, false, true);
    if (!spot) {
        add(fleetMaterial(true), true, true);
        add(fleetMaterial(), true, true);
        add(new THREE.MeshLambertMaterial(),true);
        add(solidMaterial(map, {}));
        const {groundMat,roadMat,marksMat} = roadSurfaceMaterials(map);
        for (const m of [roadMat,marksMat,groundMat]) { patchSurface(m, host._surfU.road); add(m); }
        for (const name of ['landuse','paved-areas']) {
            const m = new THREE.MeshLambertMaterial({map,vertexColors:true});
            m.name=name; patchSurface(m,host._surfU.ground); add(m);
        }
    } else {
        add(figureMaterial()); add(handsMaterial());
        // Context buildings are double-sided. A front-sided proxy links a
        // different shader even when every material uniform is identical.
        for (const batch of batched ? [false,true] : [false]) {
            const building = m => {
                if (!batch) { add(m); return; }
                const b = new THREE.BatchedMesh(1, 1, 1, m);
                temp.push(m, b);
                scene.add(b);
            };
            // Pike's stalls use multi-draw with ordinary materials. The
            // vertex layout and program keys differ from the city walls.
            if (batch && market) {
                building(new THREE.MeshStandardMaterial({map, vertexColors:true}));
                building(new THREE.MeshStandardMaterial({map, vertexColors:true, side:THREE.DoubleSide}));
                building(new THREE.MeshStandardMaterial({vertexColors:true}));
                building(new THREE.MeshStandardMaterial());
                building(new THREE.MeshStandardMaterial({vertexColors:true, side:THREE.DoubleSide}));
            }
            const roof = new THREE.MeshStandardMaterial({vertexColors:true, side:batched ? THREE.DoubleSide : THREE.FrontSide});
            roof.name = 'roofs';
            patchSurface(roof, host._surfU.roof);
            building(roof);
            for (const style of ['office','apartment','house','brick','bucshop']) {
                if (style === 'brick' && city !== 'seattle') continue;
                if (style === 'bucshop' && (batch || !batched)) continue;
                const m = new THREE.MeshStandardMaterial({map,emissiveMap:map,vertexColors:style !== 'bucshop',side:THREE.DoubleSide});
                m.name = 'facade-' + style;
                m.userData.style = { brick:style === 'brick' };
                patchSpotFacade(m);
                patchWindowLights(m);
                building(m);
            }
        }
        addSurfaces?.(host._surfU, map, add, { batched, market, broad:host._treeU?.broad });
        if (market) {
            const lit = { map, emissiveMap:map };
            add(new THREE.MeshStandardMaterial(lit));
            add(new THREE.MeshStandardMaterial({...lit, side:THREE.DoubleSide, vertexColors:true}));
            add(new THREE.MeshStandardMaterial({...lit, side:THREE.DoubleSide, alphaTest:0.5}));
            add(new THREE.MeshStandardMaterial({...lit, side:THREE.DoubleSide, alphaTest:0.5, transparent:true}));
            add(new THREE.MeshStandardMaterial({map, alphaTest:0.5, transparent:true}));
            add(new THREE.MeshStandardMaterial(),true).setColorAt(0,new THREE.Color());
            add(new THREE.MeshBasicMaterial());
            add(new THREE.MeshBasicMaterial(),true);
            add(new THREE.MeshBasicMaterial({fog:false,transparent:true}),true);
            add(new THREE.MeshStandardMaterial({transparent:true}),true);
        }
        if (batched) {
            add(new THREE.MeshBasicMaterial({vertexColors:true}));
            add(new THREE.MeshLambertMaterial(), true);
            add(new THREE.MeshLambertMaterial({fog:false,vertexColors:true,transparent:true}));
        }
        for (const vertexColors of [false,true]) {
            const m = new THREE.MeshLambertMaterial({vertexColors});
            patchCrowns(m,host._treeU?.broad);
            add(m,true).setColorAt(0, new THREE.Color());
        }
        for (const vertexColors of [true,false]) for (const side of [THREE.FrontSide,THREE.DoubleSide]) {
            for (const texture of [map,null]) add(new THREE.MeshStandardMaterial({map:texture,vertexColors,side}));
        }
    }
    for (const instanced of [true,false]) {
        add(new THREE.MeshLambertMaterial({vertexColors:true}),instanced);
        add(new THREE.MeshStandardMaterial({vertexColors:true}),instanced);
        add(new THREE.MeshStandardMaterial(),instanced);
    }
    const release = () => { for (const m of temp) m.dispose(); map.dispose(); env.dispose(); geo.dispose(); };
    const target = r.getRenderTarget(), face = r.getActiveCubeFace(), mip = r.getActiveMipmapLevel();
    try {
        r.setRenderTarget(host.tier.post === 'off' ? null : host.composer.readBuffer);
        r.compile(scene,camera);
        if (sun.castShadow) {
            for (const mesh of [...scene.children]) if (mesh.isMesh) scene.remove(mesh);
            scene.fog = scene.environment = null;
            const depth = crowdDepthMaterial(), side = depth.side;
            add(depth,true,true);
            for(const instanced of [true,false]) add(new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking, side:THREE.BackSide}),instanced);
            if (spot) {
                add(new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking, side:THREE.BackSide}),true).setColorAt(0, new THREE.Color());
                add(new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking, map}));
            }
            depth.side = THREE.BackSide;
            try { r.compile(scene,camera); } finally { depth.side = side; }
        }
        if (host.tier.post !== 'off') host._primePost?.(geo);
        r.getContext().flush();
    } catch (error) {
        release();
        throw error;
    } finally {
        r.setRenderTarget(target,face,mip);
    }
    return { release, lights, crowd, env, tier:host.tier };
}

// On ANGLE the first draw also builds a pipeline for the vertex formats.
// Match crowd.js (including byte colours and part IDs) with one instance,
// without uploading a real crowd or touching the visible drawing buffer.
function drawCrowdTriangle(host, { lights, crowd, env }) {
    const r = host._renderer, rb = host.composer.readBuffer;
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera();
    scene.add(...lights);
    scene.fog = new THREE.FogExp2();
    if (host.opts.envLighting > 0) scene.environment = env;
    camera.position.z = 3;
    const g = new THREE.BufferGeometry();
    g.setIndex([0,1,2]);
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1,0,0, 1,0,0, 0,1,0], 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute([0,0,1, 0,0,1, 0,0,1], 3));
    for (const [key,n] of Object.entries({ color:3, aPart:1, aLimb:1 }))
        g.setAttribute(key, new THREE.Uint8BufferAttribute(new Uint8Array(n * 3), n));
    for (const [key,n] of Object.entries({ aTop:3, aBottom:3, aSkin:3, aHair:3, aAcc:3, aAnim:4 }))
        g.setAttribute(key, new THREE.InstancedBufferAttribute(new Float32Array(n), n));
    const mesh = new THREE.InstancedMesh(g, crowd, 1);
    mesh.frustumCulled = false;
    scene.add(mesh);
    const target = new THREE.WebGLRenderTarget(4, 4, { type:rb.texture.type, format:rb.texture.format, samples:rb.samples });
    const previous = r.getRenderTarget(), face = r.getActiveCubeFace(), mip = r.getActiveMipmapLevel();
    const { autoUpdate, needsUpdate } = r.shadowMap, info = { ...r.info.render };
    try {
        r.shadowMap.autoUpdate = r.shadowMap.needsUpdate = false;
        r.setRenderTarget(target);
        r.render(scene, camera);
        if (lights[0].castShadow) {
            // Drivers can first encounter a nearby shadow caster well into
            // the trip. Exercise its separate vertex pipeline here too.
            // Keep the light counts but match the fog-free shadow pass.
            scene.fog = scene.environment = null;
            const depth = crowdDepthMaterial(), side = depth.side;
            mesh.material = depth;
            try { depth.side = THREE.BackSide; r.render(scene, camera); }
            finally { depth.side = side; }
        }
        r.getContext().flush();
    } finally {
        Object.assign(r.shadowMap, { autoUpdate, needsUpdate });
        Object.assign(r.info.render, info);
        r.setRenderTarget(previous, face, mip);
        mesh.dispose(); g.dispose(); target.dispose();
    }
}
