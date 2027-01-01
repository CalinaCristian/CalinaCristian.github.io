// ============================================================================
//  TOURIST SPOTS (spec 15) — registry + loader + session (SpotSession: session.js; auditSpot / floorProbe: audit.js;
//  both re-exported here, so hosts import this module only).
//
//  SPOTS = [{ id, city, name, lat, lon, kind:'walk', blurb, scene }]
//  loadSpot(id, renderer?) → { scene, spawn, colliders, plaques[], dispose(), …extras }   (contract, 01-architecture)
//  startSpot(id, host)     → SpotSession: everything a host needs to play a spot
//                            (Renderer3D wiring, walker, crowd, plaques, photo challenge, sound, UI)
//  See game/src/spots/README.md for the scene-module API (how to add a spot).
// ============================================================================
import * as THREE from '../../vendor/three.module.min.js';
import { CITIES } from '../cities.js';
import { MENU_ORDER, MENU_AVAILABLE, RECOMMENDED_SPOTS, PARK_WALKS } from '../spot-availability.js';
export { MENU_AVAILABLE } from '../spot-availability.js';
import { Ground, Painter, buildTerrain, bakeGroundContacts } from './ground.js';
import { buildWillows } from './willow.js';
import { partitionDistantTrunks } from './trunk-cells.js';
import { patchSpotFacade } from '../facade-detail.js';
import { finishContextFacades, prepareSharedFacades } from './facade-finish.js';
import { finishBrickMap } from './brick-finish.js';
import { buildFarContext, loadFarContext } from './far-context.js';
import { sharedBuildPool } from '../build-pool.js';
import { spotWallData, spotHeightData } from './wall-review.js';
import { civicWallData } from './source-facade.js';
import { indexShopTenants, visitShopBays } from './shop-pane.js';
import { openMixedShops } from './mixed-shops.js';
import { addFremontSigns } from './fremont-shop-signs.js';
import { addShopInteriors } from '../shop-interiors.js';
import { canopyPosts } from './canopy-posts.js';
import { withoutExtraFurniture, buildPicnicTables, buildFlagpoles } from './furniture-extra.js';
import { planSpotRoads, buildSpotRoads } from './roads.js';
import { paintOSM, buildBuildings, buildTrees, buildLamps, buildFurniture, roadLampPoints, streetTrees, areaTrees, waterPlane, polyCollider, streetBands, carriagewayTest, facadeStyle } from './osm.js';
import { Crowd } from './people.js';
import { plaqueMesh } from './ui.js';
import { colliderIndex, collide } from './walker.js';
import { countTris, disposeTree, headingFromBearing, inPoly, polyBox, rng } from './kit.js';
import { compactMaterialGroups } from './frame-budget.js';
import { floorProbe } from './audit.js';
import { replacedBuildingParts } from './hero-parts.js';
export { floorProbe, auditSpot } from './audit.js';
import { SpotSession } from './session.js';
import { addSpotBikes } from './spot-bikes.js';
export { spotProgress, SpotSession, placeLabel, setNightWindows } from './session.js';

// ---------------------------------------------------------------------------- registry
export const SPOTS_ALL = [
    { id: 'pike-place', city: 'seattle', name: 'Pike Place Market & the Gum Wall', lat: 47.60897, lon: -122.33987, kind: 'walk', scene: 'pike-place', blurb: 'Seattle\'s 1907 public market under the red PUBLIC MARKET CENTER neon sign: flying fish, Rachel the bronze pig, the original Starbucks and the Gum Wall in Post Alley.' },
    { id: 'space-needle', city: 'seattle', name: 'Seattle Center · Space Needle & Chihuly', lat: 47.61995, lon: -122.34935, kind: 'walk', scene: 'seattle-center', blurb: 'One Seattle Center visit: ride up the Space Needle, lean back over the city, dodge the International Fountain and play the singing flowers.' },
    { id: 'fremont-troll', city: 'seattle', name: 'Fremont Troll', lat: 47.6506, lon: -122.34722, kind: 'walk', scene: 'fremont-troll', blurb: 'An 18-ft (5.5 m) concrete troll crouching under the north end of the Aurora Bridge, crushing a real Volkswagen Beetle in its left hand. Climb him to his hubcap eye, and try the Beetle’s horn.' },
    // ---- Bucharest (research: game/research/bucharest-spots.json; scenes share a module when adjacent)
    { id: 'palace-parliament', city: 'bucharest', name: 'Palace of the Parliament & Piața Constituției', lat: 44.42741, lon: 26.09205, kind: 'walk', scene: 'buc-parliament', blurb: 'The heaviest building on Earth, seen from the vast square at the head of Bulevardul Unirii: 270 m of cream stone façade, 84 m tall, built 1984–97.' },
    { id: 'old-town-lipscani', city: 'bucharest', name: 'Old Town · clubs, Carusel & a hidden bar', lat: 44.43218, lon: 26.10100, kind: 'walk', scene: 'buc-old-town', blurb: 'Lipscani, Smârdan and Strada Stavropoleos: order mici and a halbă from the waiter at Caru’ cu Bere, fetch a Romanian classic for the bookseller in Cărturești Carusel, and after 22:00 follow a regular into the circle on Freddo’s dance floor; and a secret sports room.' },
    { id: 'arcul-de-triumf', city: 'bucharest', name: 'Arcul de Triumf', lat: 44.46632, lon: 26.07850, kind: 'walk', scene: 'arcul-de-triumf', blurb: 'Bucharest\'s 27 m granite triumphal arch (1936) for the First World War and the 1918 union, in a busy roundabout on Șoseaua Kiseleff.' },
    { id: 'cismigiu', city: 'bucharest', name: 'Cișmigiu Gardens', lat: 44.43700, lon: 26.09120, kind: 'walk', scene: 'cismigiu', blurb: 'Bucharest\'s oldest public garden (1847–54): row on the winding lake (skate on it in winter), take a chess bet and play table — backgammon — against a park regular.' },
];
/** spots still being built: loadable by id (dev page) but not listed in SPOTS / the game menu until verified */
export const DEV_SPOTS = [
];
/**
 * Activities shipped in the scenes (note 57; progression lists their achievements before they are done). Each scene fires
 * `game.emit('activity', { spot, id })` / `dmcv:activity` when one is completed. Scene lanes: ask spots-core to add yours.
 */
export const ACTIVITIES = [
    // (owner, 2026-11-15) only interactive activities: the photo walks / framing rings, look-outs and walk-to goals are
    // retired (spot-availability.js RETIRED_ACTIVITIES)
    ['cismigiu', 'rowboat', 'Row the boatman\'s errand'], ['cismigiu', 'skating', 'Skate three laps (winter)'], ['cismigiu', 'chess-problem', 'Solve a chess problem at La Șahiști'], ['cismigiu', 'chess-game', 'Win or draw a game of chess against the regular'], ['cismigiu', 'backgammon', 'Beat Doru at backgammon'],
    ['old-town-lipscani', 'wcp-bar', 'Hidden project'], ['old-town-lipscani', 'romanian-style', 'Romanian style'], ['old-town-lipscani', 'wcp-halba', 'A halbă at the hidden bar'],
    ['old-town-lipscani', 'caru-mici', 'Patru mici și o halbă at Caru’ cu Bere'], ['old-town-lipscani', 'carusel-book', 'Find the classic in Cărturești Carusel'],
    ['old-town-lipscani', 'freddo-dance', 'Intră în cerc at Freddo'],
    ['pike-place', 'fish', 'Catch a flying fish'], ['pike-place', 'fish-crew', 'Catch three salmon from the fish crew'], ['pike-place', 'starbucks-coffee', 'Stand in the line at the first Starbucks'], ['pike-place', 'gum-wall', 'Stick your mark on the Gum Wall'],
    ['arcul-de-triumf', 'arcul-crossing', 'Cross to the Arc on green'], ['arcul-de-triumf', 'arc-terrace-view', 'Binoculars on the terrace'],
    ['palace-parliament', 'palace-sprint', 'Win the marathon\'s finishing straight'], ['palace-parliament', 'ghici-cat', 'Out-guess the tour group at “Ghici cât?”'],
    ['space-needle', 'up-the-needle', 'Up the Needle: elevator, Skyriser, glass floor'], ['space-needle', 'fountain', 'Beat the International Fountain'], ['space-needle', 'sonic-bloom', 'Play Sonic Bloom'],
    ['fremont-troll', 'up-the-troll', 'Up the Troll: climb to his hubcap eye'], ['fremont-troll', 'troll-beetle', 'The Troll’s Beetle: honk his rhythm back'],
].map(([spot, id, title]) => ({ spot, id, title }));
/**
 * READY retains historical side-by-side review records. MENU_AVAILABLE separately
 * lists current native access/control checks; it is not an architectural parity flag.
 * Every spot stays loadable by id (spotById, dev page); a
 * reviewer lists all with `?spots=all` in the URL or localStorage `dmcv.spots.showAll` = '1'.
 */
export const READY = new Set([ // Historical round5 review (2026-11-07); not the current menu-access gate.
    'palace-parliament', 'arcul-de-triumf', 'cismigiu',
]);
const showAll = (() => { try { return /[?&]spots=all\b/.test(globalThis.location?.search || '') || globalThis.localStorage?.getItem('dmcv.spots.showAll') === '1'; } catch { return false; } })();
for (const s of SPOTS_ALL) { s.ready = READY.has(s.id); s.available = MENU_AVAILABLE.has(s.id); s.menuTier = RECOMMENDED_SPOTS.has(s.id) ? 'recommended' : PARK_WALKS.has(s.id) ? 'parks' : 'views'; }
export const SPOTS = SPOTS_ALL.filter((s) => s.available || showAll).sort((a,b) => (MENU_ORDER.indexOf(a.id) < 0 ? Infinity : MENU_ORDER.indexOf(a.id)) - (MENU_ORDER.indexOf(b.id) < 0 ? Infinity : MENU_ORDER.indexOf(b.id)));
export const spotById = (id) => SPOTS_ALL.find((s) => s.id === id) || DEV_SPOTS.find((s) => s.id === id) || null;

const DATA_URL = (scene) => new URL(`../../data/spots/${scene}.json`, import.meta.url).href;
// Several pins can share one scene. Only hold the last choice, and hand its
// mutable JSON to one visit only (loadSpot adds dialogue and scene metadata).
const hasSurround = scene => scene === 'pike-place' || scene === 'seattle-center';
const mappedSkyline = new Set(['buc-parliament', 'buc-old-town', 'cismigiu']);
let pendingSpot, pendingSurround;
// Overlap the two independent mesh jobs with the Fremont download and the
// construction of the neighbourhood. Keep no references after the visit.
export function prepareTroll(pool = sharedBuildPool()) {
    if (!pool) return null;
    const job = async body => {
        try { return (await pool.job({ type:'trollMesh', body })).meshes; }
        catch { return null; } // the rig builds any missing pieces locally
    };
    return Promise.all([job(true), job(false)]).then(([body, limbs]) => ({ ...body, ...limbs }));
}
export function cancelSpotPreload(nextScene) {
    pendingSpot?.controller.abort();
    pendingSpot = null;
    if (!hasSurround(nextScene)) { pendingSurround?.abort(); pendingSurround = null; }
}
async function sceneData(scene, signal) {
    // Fetch only the skyline belonging to this visit, in parallel with its near data.
    const [data, skyline] = await Promise.all([nearData(scene, signal),
        mappedSkyline.has(scene) ? loadFarContext(scene, signal) : null]);
    if (skyline) data.skyline = skyline;
    return data;
}
async function nearData(scene, signal) {
    const r = await fetch(DATA_URL(scene), signal ? { signal, priority:'low' } : undefined);
    if (!r.ok) throw new Error(`spot data ${scene}: HTTP ${r.status}`);
    return r.json();
}
function surround(scene, prime = false) {
    if (!hasSurround(scene)) return null;
    // Both Seattle destinations use the same bytes. A committed visit takes
    // ownership even when the low-priority requests are still in flight.
    const signal = prime ? (pendingSurround ??= new AbortController()).signal : null;
    if (!prime) pendingSurround = null;
    return import('./source-context.js').then(m => signal ? m.primeSourceContext(signal) : m.preloadSourceContext());
}
export function preloadSpot(id, { selected = false } = {}) {
    const entry = spotById(id);
    if (!entry || typeof AbortController === 'undefined') return Promise.resolve(false);
    const scene = entry.scene || id;
    if (selected) surround(scene, true)?.catch(() => {}); // retried on a committed visit
    if (pendingSpot?.scene === scene) {
        if (selected && scene === 'fremont-troll') pendingSpot.troll ??= prepareTroll();
        return pendingSpot.ready;
    }
    cancelSpotPreload(scene);
    const job = pendingSpot = { scene, controller:new AbortController() };
    if (selected && scene === 'fremont-troll') job.troll = prepareTroll();
    job.data = sceneData(scene,job.controller.signal).catch(() => null);
    job.ready = Promise.all([job.data, import(`./scenes/${scene}.js`), extraDialogue()])
        .then(([data]) => !!data, () => false).then(ok => {
            if (!ok && pendingSpot === job) cancelSpotPreload();
            return ok;
        });
    return job.ready;
}
function takeSceneData(scene, supplied) {
    if (!supplied && pendingSpot?.scene === scene) {
        const {data} = pendingSpot;
        pendingSpot = null;
        return data.then(value => value ?? sceneData(scene));
    }
    cancelSpotPreload(scene);
    return supplied ?? sceneData(scene);
}
// extra city-wide crowd lines + culture tips shared with the city on foot (data/dialogue.json, after round 6)
let _extraTalk = null;
export const extraDialogue = () => (_extraTalk ??= fetch(new URL('../../data/dialogue.json', import.meta.url).href).then((r) => (r.ok ? r.json() : {})).catch(() => ({})));

// ============================================================================
//  Scene context handed to scene modules (scenes/<scene>.js → export default { build(ctx), env? })
// ============================================================================
class SceneContext {
    constructor(data, spotId) {
        this.data = data; this.spotId = spotId; this.id = data.id;
        this.scene = new THREE.Scene(); this.scene.name = 'spot:' + data.id;
        this.ground = new Ground(data.terrain);
        // street-conformed ground (notes 48/56/68), built on the first height query; a scene opts out with
        // `ctx.ground.pendingConform = null` (or tunes it: `ctx.ground.pendingConform.opts = {...}`) before querying heights
        this.ground.pendingConform = streetBands(data);
        { const W = Object.values(data.spots).flatMap((s) => s.extent?.polygon || []); if (W.length) { const b = polyBox(W); this.ground.pendingConform.bounds = { x0: b.x0 - 220, z0: b.z0 - 220, x1: b.x1 + 220, z1: b.z1 + 220 }; } }
        /** (x, z, margin) → inside a ground-level carriageway? (lamps, trees, furniture are clipped against it) */
        this.onRoad = carriagewayTest(data);
        this.painter = new Painter(data.ways);
        this.colliders = []; this.plaques = []; this.interactables = []; this.challenges = []; this.updaters = []; this.nightHooks = [];
        this.lampPoints = []; this.lampOpts = {}; this.trees = []; this.crownMeshes = []; this.grassMaterials = []; this.roofMaterials = [];
        this.sounds = []; this.spawns = {}; this.crowdCfg = null; this.exclude = []; this.skipBuildings = new Set(); this.skipWays = new Set(); this.skipAreas = new Set();
        this.terrainOpts = {}; this.env = {}; this.walkPoly = null; this.waterLevel = null; this.extras = {};
        /** street geometry (roads.js planSpotRoads options: skip, width, surface, sides, markings, flat; `look`: { sidewalk, kerb }); set before osmBackdrop() */
        this.roadOpts = {}; this.roads = null;
        /** the ground as things on a street stand on it: heightAt = the top of the carriageway / kerb / sidewalk there */
        this.streetGround = { heightAt: (x, z) => this.ground.walkTop(x, z) };
        const pr = data.projection, o = data.origin;
        this.ll = (lat, lon) => ({ x: (lon - o.lon) * pr.mLon, z: -(lat - o.lat) * pr.mLat });
        this.rng = rng(data.id.length * 131 + 17);
    }
    /** research spec of a member spot */
    spot(id = this.spotId) { return this.data.spots[id] || Object.values(this.data.spots)[0]; }
    add(...objs) { for (const o of objs) this.scene.add(o); return objs[0]; }
    collider(c) { this.colliders.push(c); return c; }
    box(x, z, hw, hd, angle = 0, extra = {}) { return this.collider({ x, z, hw, hd, angle, r: Math.hypot(hw, hd), ...extra }); }
    circle(x, z, r, h = 3, extra = {}) { return this.collider({ x, z, r, hw: r, prop: true, h, ...extra }); }
    poly(poly, extra = {}) { return this.collider({ ...polyCollider(poly), ...extra }); }
    onUpdate(fn) { this.updaters.push(fn); }
    onNight(fn) { this.nightHooks.push(fn); }
    /** a plaque (research entry) at (x, z) facing yaw (reader stands on the +z side of the board) */
    plaque(pl, x, z, yaw, { credit = null, style = 'bronze', y = null } = {}) {
        if (!String(pl?.title || '').trim() || !String(pl?.text || '').trim()) { console.warn('[spots] plaque without text skipped', pl?.title); return null; } // note 36: no empty signs
        const p = { ...pl, credit: credit || pl.credit || null, x, z };
        const m = plaqueMesh(p, { style }); m.position.set(x, y ?? this.ground.heightAt(x, z), z); m.rotation.y = yaw; this.scene.add(m);
        p.mesh = m; p.place = this.data.name; this.plaques.push(p);
        this.circle(x, z, 0.08, 1.2);
        const fx = Math.sin(yaw), fz = Math.cos(yaw);
        this.interactables.push({ kind: 'plaque', plaque: p, x: x + fx * 0.8, z: z + fz * 0.8, r: 1.8, label: `Read: ${pl.title}`, use: (s) => s.readPlaque(p) });
        return p;
    }
    /** postcard photo challenge at the research iconic viewpoint */
    challenge(spotId, o = {}) {
        const sp = this.spot(spotId), ic = sp.photo?.iconic; if (!ic) return null;
        const c = { view: o.view || null, id: spotId, x: o.x ?? ic.x, z: o.z ?? ic.z, bearing: o.heading ?? ic.heading_deg, pitch: o.pitch ?? ic.pitch_deg ?? 0, fov: ic.fov_deg, text: o.text || ic.frame, r: o.r ?? 8, tol: o.tol ?? 32, targets: o.targets || [], cond: o.cond || null, condHint: o.condHint || null };
        this.challenges.push(c);
        return c;
    }
    /** standard OSM backdrop: paint ground, buildings, trees, lamps, furniture (excluding hero areas) */
    osmBackdrop(o = {}) {
        const d = this.data, ex = [...this.exclude, ...(o.exclude || [])];
        this.ground.settle?.(o.settle);
        // the same streets as geometry over the painting (roads.js): kerbs and sidewalks inside the fine terrain patch,
        // carriageways and markings a little beyond it; the walking surface follows through ground.roadLift
        if (o.roads !== false && !globalThis.__spotsLegacy) {
            const inner = this.innerBox(), pad = this.roadOpts.pad ?? Math.min(160, this.terrainOpts.outerPad ?? 420), t0 = performance.now();
            this.roads = planSpotRoads(d, { skipWays: this.skipWays, US: d.city !== 'bucharest', detail: inner, far: { x0: inner.x0 - pad, z0: inner.z0 - pad, x1: inner.x1 + pad, z1: inner.z1 + pad }, ...this.roadOpts });
            this.ground.roadLift = this.roads.lift; this.roads.planMs = Math.round(performance.now() - t0);
        }
        // a crossing over a street drawn as geometry is the street's own (zebra bars or none): not painted again, where
        // the painted bars would only show beside the carriageway, on the verge
        const R = this.roads, F = R?.far, drawn = R ? (w) => w.pts.some((p, i) => { const q = w.pts[i + 1] || p, n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]))); for (let k = 0; k <= n; k++) { const x = p[0] + (q[0] - p[0]) * k / n, z = p[1] + (q[1] - p[1]) * k / n; if (x >= F.x0 && x <= F.x1 && z >= F.z0 && z <= F.z1 && R.inCarriage(x, z)) return true; } return false; }) : null;
        const paintSkip = drawn ? new Set([...this.skipWays, ...d.ways.filter((w) => (w.footway === 'crossing' || (w.k === 'footway' && w.crossing)) && w.pts?.length > 1 && drawn(w)).map((w) => w.id)]) : this.skipWays;
        // Retire only isolated volumes. Keep them in the signed source plan and omit them at emission
        // (mesh, roof and collider together). Unlike a hero replacement this must not absorb other parts.
        const retired = this.retiredSourceIds;
        const paintBuildings = retired ? new Set([...this.skipBuildings, ...retired]) : this.skipBuildings;
        paintOSM(this.painter, d, { skipWays: paintSkip, skipAreas: this.skipAreas, skipBuildings: paintBuildings, ...o.paint });
        // a replaced building takes its parts with it, also the ones that overhang its outline by a rounding sliver (hero-parts.js)
        const replaced = replacedBuildingParts(d.buildings, this.skipBuildings);
        const B = buildBuildings(civicWallData(spotWallData(d)), this.ground, { skip: replaced, reuseSceneSourceIds: retired, preserveSources:o.preserveSources, wallOpenings:o.wallOpenings, exclude: ex, urban: o.urban ?? true, style: o.style, filter: o.filter, shopStyle: o.shopStyle });
        if (retired) {
            const { reusedSceneSourceIds, reusedVolumes, ...stats } = B.sourceGeometry;
            B.sourceGeometry = { ...stats, retiredSourceIds: reusedSceneSourceIds, retiredVolumes: reusedVolumes };
        }
        B.urban = o.urban ?? true;
        this.add(B.group); this.colliders.push(...B.colliders); this.extras.buildings = B;
        { const P = canopyPosts(d, this.ground, B.sourceMembers, { skip: replaced }); if (P.group) { this.add(P.group); this.colliders.push(...P.colliders); } this.extras.canopyPosts = P.posts; }
        if (o.trees !== false) {
            this.trees.push(...d.trees.filter(([x, z]) => !ex.some((p) => inPoly(x, z, p))).map(([x, z, lt]) => ({ x, z, kind: lt === 'needleleaved' ? 'con' : 'broad' })));
            if (o.streetTrees !== false) {
                const row = streetTrees(d, { exclude: ex, skip: this.skipWays, ...(o.streetTreeOpts || {}) });
                // Apply local survey exclusions after seeded placement so a
                // single cleared doorway cannot reshuffle any other street.
                this.trees.push(...(o.keepStreetTree ? row.filter(o.keepStreetTree) : row));
            }
            if (o.areaTrees !== false) this.trees.push(...areaTrees(d, { exclude: ex, ...(o.areaTreeOpts || {}) }));
        }
        if (o.lamps !== false) {
            const fromOsm = (d.furniture.street_lamp || []).map(([x, z]) => ({ x, z, rot: 0 }));
            this.lampPoints.push(...(fromOsm.length > 6 ? fromOsm : []), ...roadLampPoints(d, { skip: this.skipWays, inside: (x, z) => !ex.some((p) => inPoly(x, z, p)), ...(o.lampOpts || {}) }));
        }
        if (o.furniture !== false) { const F = buildFurniture(withoutExtraFurniture(d), this.streetGround, { exclude: ex, onRoad: this.onRoad }); this.add(F.group); this.colliders.push(...F.colliders);
            const T = buildPicnicTables(d, this.streetGround, { exclude: ex, onRoad: this.onRoad }); if (T.group) this.add(T.group); this.colliders.push(...T.colliders);
            this.flagpoleExclude = ex; } // flagpoles go in after the scene build (furniture-extra.js: skip the poles a scene dressed)
    }
    /** the fine terrain patch: the walk extents of the scene's spots plus 60 m (terrainOpts.inner overrides) */
    innerBox() {
        if (this.terrainOpts.inner) return this.terrainOpts.inner;
        const W = Object.values(this.data.spots).flatMap((s) => s.extent?.polygon || []), wb = W.length ? polyBox(W) : { x0: -150, z0: -150, x1: 150, z1: 150 }, m8 = (v) => Math.round(v / 8) * 8;
        return { x0: m8(wb.x0 - 60), z0: m8(wb.z0 - 60), x1: m8(wb.x1 + 60), z1: m8(wb.z1 + 60) };
    }
    /** water plane at level y over a box (terrain inside `polys` is pushed below it) */
    water(y, box, polys = [], o = {}) {
        this.waterLevel = y; if (o.walkable !== true) this.ground.waterY = Math.max(this.ground.waterY ?? -1e9, y);
        if (polys.length) { const bbs = polys.map(polyBox); this.ground.mod((x, z, h) => { for (let i = 0; i < polys.length; i++) { const b = bbs[i]; if (x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1 && inPoly(x, z, polys[i])) return Math.min(h, y - (o.depth ?? 2.5)); } return h; }); }
        const w = waterPlane(y, box, o); this.add(w); this.extras.water = w; return w;
    }
    sound(kind, x, z, radius = 80, gain = 1) { this.sounds.push({ kind, x, z, radius, gain }); }
    /** all research plaques of a spot on an arc around (x, z) facing the centre (radius r, from angle a0 by step) */
    plaquesAround(spotId, x, z, r, a0 = Math.PI / 2, step = 0.35, o = {}) {
        const pls = this.spot(spotId).plaques || [];
        pls.forEach((pl, i) => { const a = a0 + (i - (pls.length - 1) / 2) * step, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; this.plaque(pl, px, pz, Math.atan2(x - px, z - pz) + Math.PI, { ...o, credit: o.credits?.[i] ?? o.credit ?? null }); });
    }
    /** walkable lines from OSM footways / pedestrian ways / sidewalks inside a polygon (or everywhere) */
    footLines(poly = null, { min = 6 } = {}) {
        const out = [];
        for (const w of this.data.ways) {
            if (!['footway', 'pedestrian', 'path', 'steps', 'cycleway', 'living_street'].includes(w.k) || w.layer || w.indoor === 'yes' || w.tunnel || (w.level && !/^0/.test(String(w.level)))) continue;
            if (w.pts.length < 2) continue;
            const pts = poly ? w.pts.filter(([x, z]) => inPoly(x, z, poly)) : w.pts;
            if (pts.length < 2) continue;
            let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
            if (L >= min) out.push(pts);
        }
        return out;
    }
    /** the walk polygon of a spot, grown by `pad` metres (bbox-ish) */
    walkArea(spotId = this.spotId, pad = 60) { const p = this.spot(spotId).extent?.polygon || []; const b = polyBox(p.length ? p : [[-150, -150], [150, 150]]); return [[b.x0 - pad, b.z0 - pad], [b.x1 + pad, b.z0 - pad], [b.x1 + pad, b.z1 + pad], [b.x0 - pad, b.z1 + pad]]; }
}

// ============================================================================
//  loadSpot (contract) — builds the scene; no renderer wiring (startSpot does that)
// ============================================================================
/**
 * @param {string} id spot id from SPOTS
 * @param {object} [renderer] Renderer3D or THREE.WebGLRenderer (optional; used to pre-compile materials)
 * @param {{data?: object, onProgress?: (t:string)=>void}} [opts]
 */
export async function loadSpot(id, renderer = null, opts = {}) {
    const t0 = performance.now();
    const entry = spotById(id); if (!entry) throw new Error('unknown spot ' + id);
    const sceneId = entry.scene || id;
    opts.onProgress?.('Loading ' + entry.name + '…');
    const troll = sceneId === 'fremont-troll' ? (pendingSpot?.troll ?? prepareTroll()) : undefined;
    const [data, mod, xtra, packet] = await Promise.all([
        takeSceneData(sceneId, opts.data),
        import(`./scenes/${sceneId}.js`), extraDialogue(),
        // Start the shared Seattle surround alongside the selected visit. Other
        // scenes (including Fremont) never request either large context asset.
        surround(sceneId),
    ]);
    { const X = xtra?.[data.city === 'bucharest' ? 'bucharest' : 'seattle']; if (X && !data._xtra) { data._xtra = true; // (spot JSONs are cached by the host: merge once)
        data.dialogueGeneral = { ...(data.dialogueGeneral || {}), lines: [...(data.dialogueGeneral?.lines || []), ...(X.lines || []).filter((l) => l.ctx !== 'street' && l.src !== 'spots' && !l.spot)] };
        // L30: lines written for one place (its history, customs, yearly events) join that place's own lines
        for (const l of X.lines || []) { const s = l.spot && data.spots?.[l.spot]; if (s) { const { spot, ...line } = l; (s.dialogue ??= { lines: [] }).lines.push(line); } }
        data.talkTips = X.culture || []; } } // (player-facing tips: the spots' own `culture` notes are writing guidance for the lines)
    const tFetch = performance.now();
    const layout = packet?.batches && !globalThis.__rawFacades && !renderer?.lean &&
        !(globalThis.navigator?.deviceMemory <= 4) && !(globalThis.navigator?.hardwareConcurrency <= 3)
        ? prepareSharedFacades(packet.batches, sharedBuildPool(), facadeStyle) : null;
    const ctx = new SceneContext(spotHeightData(data), id);
    if (opts.legacyGround) { ctx.ground.pendingConform = null; ctx.ground._settled = true; } // dev A/B: the pre-round-5 raw DEM ground
    const def = mod.default || mod;
    renderer?._arrival?.beforeBuild?.();
    await def.build(ctx, troll);
    if (mappedSkyline.has(sceneId)) {
        const skyline = data.skyline ?? await loadFarContext(sceneId);
        ctx.extras.farContext = await buildFarContext(ctx, { data: skyline,
            y: ctx.ground.heightAt(0, 0), groundAt: (x, z) => ctx.ground.heightAt(x, z), cell: 750 });
    }
    if (ctx.flagpoleExclude) { const F = buildFlagpoles(data, ctx.streetGround, ctx.scene, { exclude: ctx.flagpoleExclude }); if (F.group) ctx.add(F.group); ctx.colliders.push(...F.colliders); }
    const tBuild = performance.now();
    // ---- standard finish: terrain, trees, lamps, crowd, spawn
    const T = ctx.terrainOpts, m8 = (v) => Math.round(v / 8) * 8;
    const inner = ctx.innerBox();
    const outerPad = T.outerPad ?? 420;
    const outer = T.outer || { x0: inner.x0 - m8(outerPad), z0: inner.z0 - m8(outerPad), x1: inner.x1 + m8(outerPad), z1: inner.z1 + m8(outerPad) };
    const terr = buildTerrain(ctx.ground, ctx.painter, { inner, outer, innerPx: T.innerPx || 2048, outerPx: T.outerPx || 1024, innerStep: T.innerStep || 2, outerStep: T.outerStep || 8, bg: T.bg || '#617242', bgMask: T.bgMask || 'grass', brickAngle: T.brickAngle || 0, skirt: T.skirt ?? 6000, skirtY: T.skirtY ?? null, skirtColor: T.skirtColor ?? null, cutouts: T.cutouts || [] });
    ctx.add(terr.group); ctx.extras.terrain = terr; ctx.extras.terrainBox = inner;
    def.finishTerrain?.(ctx);
    // the streets, draped on the terrain as it is drawn (roads.js)
    if (ctx.roads) { const t0 = performance.now(), R = buildSpotRoads(ctx.roads, { heightAt: (x, z) => ctx.ground.drawnHeightAt(x, z),
        outer, outerStep: T.outerStep || 8, brickAngle: T.brickAngle || 0, ...(ctx.roadOpts.look || {}) });
        ctx.add(R.group); ctx.extras.roads = { ...ctx.roads.stats, triangles: R.tris, planMs: ctx.roads.planMs, buildMs: Math.round(performance.now() - t0) }; }
    // optional tree budget + dynamic LOD (ctx.treeLod = { cap, near, max }): beyond `cap` the trees farthest from every
    // member extent are dropped; the `max` trees within `near` m of the viewer get the full crown, the rest a low one
    ctx.finishTrees?.();
    // postcards with a `view` target [x, z]: no tree in the sight cone from the pose to the hero (the frame stays open)
    for (const c of ctx.challenges) { if (!c.view) continue; const [vx, vz] = c.view, dx = vx - c.x, dz = vz - c.z, L = Math.hypot(dx, dz) || 1;
        ctx.trees = ctx.trees.filter((t) => { const u = ((t.x - c.x) * dx + (t.z - c.z) * dz) / L; if (u < -4 || u > L) return true; const v = Math.abs((t.x - c.x) * dz - (t.z - c.z) * dx) / L; return v > 5 + Math.max(0, u) * 0.42; }); }
    if (ctx.treeLod) {
        const boxes = Object.values(data.spots).map((s) => polyBox(s.extent?.polygon?.length ? s.extent.polygon : [[-150, -150], [150, 150]]));
        const dist = (t) => Math.min(...boxes.map((b) => Math.hypot(Math.max(0, b.x0 - t.x, t.x - b.x1), Math.max(0, b.z0 - t.z, t.z - b.z1))));
        const cap = ctx.treeLod.cap ?? 4500; if (ctx.trees.length > cap) { for (const t of ctx.trees) t._d = dist(t); ctx.trees.sort((a, b) => a._d - b._d); ctx.trees.length = cap; }
    }
    { const cut = globalThis.__spotsLegacy ? [] : ctx.trees.filter((t) => !t.keepOnRoad && ctx.onRoad(t.x, t.z, 0.2)); ctx.trees = ctx.trees.filter((t) => !cut.includes(t)); ctx.extras.clippedOnRoad = { trees: cut.length, treeSamples: cut.slice(0, 6).map((t) => [Math.round(t.x), Math.round(t.z)]) }; }
    // weeping willows have their own builder (willow.js; osm.js is hashed into the Seattle source-context cache)
    { const W = ctx.trees.filter((t) => t.kind === 'willow'); if (W.length) { ctx.trees = ctx.trees.filter((t) => t.kind !== 'willow'); const B = buildWillows(W, ctx.ground), eye = new THREE.Vector3(); ctx.add(B.group); ctx.colliders.push(...B.colliders); ctx.crownMeshes.push(...B.crowns); ctx.extras.willows = W.length; ctx.updaters.push((dt, s) => { s.camera.getWorldPosition(eye); B.update(dt, eye.x, eye.z, s.r3d?.weather?.windKmh); }); } }
    const trees = buildTrees(ctx.trees, ctx.ground, { seed: data.id.length, lod: ctx.treeLod ? { near: ctx.treeLod.near ?? 90, max: ctx.treeLod.max ?? 700, force: ctx.treeLod.force } : null });
    if (data.id === 'buc-old-town' || data.id === 'buc-parliament') partitionDistantTrunks(trees);
    if (trees.update) {
        const v = new THREE.Vector3();
        ctx.updaters.push((dt, s) => { s.camera.getWorldPosition(v); trees.update(v.x, v.z, v.y); });
        const sp0 = Object.values(ctx.spawns)[0] || data.spots[id]?.spawn || data.spots[data.members[0]].spawn; trees.update(sp0.x, sp0.z);
    }
    ctx.add(trees.group); ctx.colliders.push(...trees.colliders); ctx.crownMeshes.push(...trees.crowns);
    // facade surface detail (stone, rusticated bases, panel joints, plaster) on every facade material of the spot
    ctx.scene.traverse((o) => {
        for (const m of !o.material ? [] : Array.isArray(o.material) ? o.material : [o.material]) {
            finishBrickMap(m);
            patchSpotFacade(m);
        }
    });
    // context façades: whole storeys and bays, plain gables, night windows per building, far look (facade-finish.js)
    if (!globalThis.__rawFacades) ctx.extras.facadeFinish = finishContextFacades(ctx.scene, ctx.data.buildings,
        ctx.extras.sourceContext?.packet?.batches, layout ? await layout() : undefined);
    const tenants = indexShopTenants(ctx.data);
    ctx.extras.mixedShops = openMixedShops(ctx, tenants);
    addFremontSigns(ctx, ctx.extras.mixedShops);
    // note 29: no lamp post or tree inside a carriageway (scene points included; `keepOnRoad: true` keeps a deliberate one)
    { const n0 = ctx.lampPoints.length;
        if (!globalThis.__spotsLegacy) ctx.lampPoints = ctx.lampPoints.filter((p) => p.noPost || p.keepOnRoad || !ctx.onRoad(p.x, p.z, 0.25));
        ctx.extras.clippedOnRoad.lamps = n0 - ctx.lampPoints.length; }
    const lamps = buildLamps(ctx.lampPoints, ctx.streetGround, ctx.lampOpts);
    // meshless light entries (scene-built lamps) come back from the hash-locked osm.js without their flag and arm yaw: a
    // `rot` given on a noPost point puts the light pool under the head (render.js head offset), as for the generated posts
    { const np = ctx.lampPoints.filter((p) => p.noPost), ex = lamps.lamps.slice(lamps.lamps.length - np.length); ex.forEach((l, i) => { l.noPost = true; if (np[i].rot != null) l.rot = np[i].rot; }); }
    ctx.add(lamps.group); ctx.colliders.push(...lamps.colliders);
    bakeGroundContacts(terr.inner.material.map.image, inner, trees.colliders, lamps.colliders);
    // a bike stand near the arrival of every large spot that has none of its own (spot-bikes.js)
    addSpotBikes(ctx, id, spotById(id)?.city);
    // props need their base height (walkers jump onto low props)
    for (const c of ctx.colliders) if (c.prop && c.y === undefined) c.y = ctx.ground.walkTop(c.x, c.z);
    const colliders = colliderIndex(ctx.colliders);
    for (const c of ctx.challenges) { const dry = ctx.ground.nearestDry(c.x, c.z); c.x = dry.x; c.z = dry.z; } // never a pose in the water
    // spawns (research spawn unless the scene placed one)
    const spawns = {};
    for (const sid of data.members) { if (!spotById(sid)) continue; // (a member without a registry entry is an area of the scene, not an arrival)
        const sp = ctx.spawns[sid] || (() => { const s = data.spots[sid].spawn; return { x: s.x, z: s.z, heading: headingFromBearing(s.heading_deg) }; })();
        const dry = ctx.ground.nearestDry(sp.x, sp.z); sp.x = dry.x; sp.z = dry.z;
        if (collide(colliders, sp.x, sp.z, 0.4, ctx.ground.heightAt(sp.x, sp.z) + 0.2)) { // spawn inside a building / prop: nearest free spot
            search: for (let r = 1; r <= 30; r += 1) for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, x = sp.x + Math.cos(a) * r, z = sp.z + Math.sin(a) * r; if (!collide(colliders, x, z, 0.4, ctx.ground.heightAt(x, z) + 0.2) && ctx.ground.nearestDry(x, z).x === x) { sp.x = x; sp.z = z; break search; } }
        }
        let sy = ctx.ground.groundAt(sp.x, sp.z, 1e3); if (!(sy < 900)) sy = ctx.ground.heightAt(sp.x, sp.z);
        spawns[sid] = { ...sp, y: sy };
    }
    const spawn = spawns[id] || spawns[data.members[0]];
    // crowd
    let crowd = null;
    if (ctx.crowdCfg) { // a few people chatting in view of every arrival point (bubbles from the first seconds)
        ctx.crowdCfg.groups = ctx.crowdCfg.groups || [];
        for (const sp of Object.values(spawns)) {
            const fx = -Math.sin(sp.heading), fz = -Math.cos(sp.heading);
            search: for (const f of [8, 11, 6, 14]) for (const sd of [6, -6, 4.5, -4.5]) { const x = sp.x + fx * f - fz * sd, z = sp.z + fz * f + fx * sd; if (collide(colliders, x, z, 0.6, ctx.ground.heightAt(x, z) + 0.2, true) || ctx.ground.nearestDry(x, z).x !== x) continue; ctx.crowdCfg.groups.push({ x, z, r: 1.2, n: 3, act: 'talk' }); break search; }
        }
    }
    if (ctx.crowdCfg) {
        const sp = ctx.spot();
        const fp = globalThis.__spotsLegacy ? null : floorProbe(ctx.scene); ctx.extras.floorProbe = fp;
        // the tour guide (note 67): waits with a flag a few metres from the first spawn until the player joins the tour
        if (ctx.crowdCfg.tour !== false) { const s0 = spawn || Object.values(spawns)[0], fx = -Math.sin(s0.heading), fz = -Math.cos(s0.heading);
            let gx = s0.x - fz * 2, gz = s0.z + fx * 2;
            // Initial placement only: keep the guide beside the approach and out
            // of each actual postcard camera, without moving anyone after arrival.
            searchGuide: for (const f of [4, 6, 2, 8]) for (const side of [4, -4, 6, -6, 2.5, -2.5]) {
                const x = s0.x + fx * f + fz * side, z = s0.z + fz * f - fx * side;
                if (ctx.challenges.some(c => Math.hypot(c.x - x, c.z - z) < 3) || collide(colliders, x, z, .4, ctx.ground.heightAt(x, z) + .2) || ctx.ground.nearestDry(x, z).x !== x) continue;
                gx = x; gz = z; break searchGuide;
            }
            ctx.crowdCfg = { ...ctx.crowdCfg, groups: [...(ctx.crowdCfg.groups || []), { x: gx, z: gz, r: 0, n: 1, act: 'guide', personas: ['tour_guide'], tour: true, fixedYaw: true, yaw: Math.atan2(s0.x - gx, s0.z - gz) }] }; }
        crowd = new Crowd({ lift: fp?.lift, city: data.city, ground: ctx.ground, dialogue: mergeDialogue(data, ctx.crowdCfg.spots || data.members), general: data.dialogueGeneral, seed: data.id.length * 7, colliders, ...ctx.crowdCfg });
        ctx.add(crowd.group);
        void sp;
    }
    const vegetation = { treeCrownMeshes: ctx.crownMeshes, grassMaterials: ctx.grassMaterials, groundMaterials: [...terr.materials, ...(ctx.extras.sourceGroundMaterials || [])], roofMaterials: ctx.roofMaterials };
    ctx.scene.userData.vegetation = vegetation;
    // Resolve display openings after façade UVs settle. Keep shop furniture
    // out of floor probes, colliders and the authored walk-in interiors.
    ctx.extras.shopBayCount = addShopInteriors(ctx.scene, visitShopBays(ctx, tenants))?.userData.bays || 0;
    delete ctx.extras.shopBays;
    // frame budget: scene hooks that need the finished scene, then one draw call per material of a multi-material mesh
    // (a sign board or plaque was 6-7 calls per pass; same pixels) — frame-budget.js
    for (const f of ctx.extras.finishers || []) f(ctx);
    ctx.extras.drawGroups = compactMaterialGroups(ctx.scene);
    const tris = countTris(ctx.scene);
    const city = CITIES[entry.city] || CITIES.seattle;
    const env = { ...city.env, fogFar: 2400, ...(def.env || {}), ...ctx.env };
    const res = {
        id, sceneId, name: entry.name, city: entry.city, entry, data, scene: ctx.scene, spawn, spawns, colliders, plaques: ctx.plaques,
        ground: ctx.ground, groundAt: (x, z, y) => ctx.ground.groundAt(x, z, y), env, units: city.units || 'mph',
        clock: { lat: entry.lat, lon: entry.lon, timeZone: data.timeZone || city.timeZone || 'America/Los_Angeles' },
        lamps: lamps.lamps, lampHeadMesh: lamps.headMesh, vegetation, crowd, interactables: ctx.interactables, challenges: ctx.challenges,
        updaters: ctx.updaters, nightHooks: ctx.nightHooks, sounds: ctx.sounds, ctx, tris,
        timing: { fetch: Math.round(tFetch - t0), build: Math.round(tBuild - tFetch), finish: Math.round(performance.now() - tBuild), total: Math.round(performance.now() - t0) },
        dispose() { ctx.extras.participation?.dispose(); for (const clean of ctx.extras.sceneCleanups || []) clean(); crowd?.dispose(); disposeTree(ctx.scene); ctx.scene.clear(); },
    };
    void renderer; // (programs compile on the first frame, after Renderer3D added its lights)
    console.info(`[spots] ${id} (${sceneId}): ${tris.toLocaleString()} tris, ${ctx.colliders.length} colliders, ${crowd?.count || 0} people, ${ctx.plaques.length} plaques — ${res.timing.total} ms (fetch ${res.timing.fetch}, build ${res.timing.build}, finish ${res.timing.finish})`);
    return res;
}
function mergeDialogue(data, ids) {
    const lines = [], personas = new Set();
    const anchors = {};
    for (const id of ids) { const s = data.spots[id], d = s?.dialogue; if (!d) continue;
        // L30: each line remembers the sub-spot it was written for (extent centre, else spawn), so a person at Lipscani
        // talks about Lipscani, not about the Stavropoleos church two streets away (anchor: the sub-spot's spawn; members
        // of one scene often share a single extent)
        const poly = s.extent?.polygon, at = Number.isFinite(s.spawn?.x) ? { x: s.spawn.x, z: s.spawn.z } : poly?.length ? { x: poly.reduce((a, p) => a + p[0], 0) / poly.length, z: poly.reduce((a, p) => a + p[1], 0) / poly.length } : null;
        if (at) anchors[id] = at;
        for (const l of d.lines) lines.push(at ? { ...l, at: id } : l);
        for (const p of d.personas || []) personas.add(p); }
    return { lines, personas: [...personas], anchors };
}

// ============================================================================
//  SpotSession — play a spot inside a host (the game, or game/dev/spots.html)
// ============================================================================
/**
 * @param {string} id
 * @param {{ r3d, camera, input, canvas?, hud?, audio?, photo?, date?, onExit?, uiRoot?, quality? }} host
 *   r3d    Renderer3D (lighting, sky, weather, seasons at the spot's lat/lon)
 *   input  the game's Input (keys, look, take('KeyE'))
 *   photo  PhotoMode instance (spec 16); the host should call session.onPhoto(meta) from its onPhoto
 */
export async function startSpot(id, host) {
    const spot = await loadSpot(id, host.r3d, { onProgress: host.onProgress, legacyGround: host.legacyGround });
    const s = new SpotSession(spot, host);
    await s.start();
    await host.r3d.prepareArrival?.();
    return s;
}
