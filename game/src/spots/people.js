// ============================================================================
//  Crowd (R15.6): instanced low-poly pedestrians with personas (tourists,
//  locals, vendors, guides, buskers, staff, kids, fishmongers), walking the
//  footway network, standing / watching / photographing / posing / queuing /
//  sitting / performing at attractors. They react with chat bubbles (lines
//  from the research dialogue, translation under non-English text) when the
//  player walks up, bumps into them, photographs them or idles nearby, and
//  chat among themselves. One draw call per body part.
// ============================================================================
import * as THREE from '../../vendor/three.module.min.js';
import { rng, clamp, distSeg, inPoly, GeoBatch } from './kit.js';
import { bench as benchMesh } from './osm.js';
import { collide } from './walker.js';
import { makeCrowd, dressFor, seasonOf, seatedLift } from '../crowd.js';
import { insideInterior } from './precip-shelter.js';
import { crowdContacts } from './crowd-contacts.js';
import { pedestrianYaw } from '../pedestrian-turn.js';

/** the least distance between two people a scene places standing in the same circle */
const PERSON_SPACE_M = 0.55;

// ---------------------------------------------------------------------------- looks per persona
const SKIN = ['#f1c9a5', '#e0ac85', '#c68863', '#9a6544', '#7a4b31', '#f5d6bc', '#d8a47f', '#5f3a26'];
const HAIR = ['#1d1a17', '#3b2a1e', '#5a3d27', '#8c6a43', '#c9a46a', '#2b2b2b', '#6b6b6b', '#b8b2a6', '#7a3b1e'];
const JEANS = ['#34465f', '#2b3a52', '#3d4f6b', '#22252b', '#4a4f57', '#5d6b54', '#7b6a55', '#2e2e33'];
const LOOKS = {
    local: { top: ['#2f4a3a', '#22304a', '#1d1f22', '#3a3f45', '#4b5b3a', '#5a2e2e'], legs: JEANS, prop: ['cup', 'none', 'phone'], hood: 0.4 },
    tech: { top: ['#4a4f57', '#6b7280', '#1f2937', '#334155', '#3f3f46'], legs: ['#4b4f55', '#6b6a63', '#2b3a52', '#a39c88'], pack: 0.8, prop: ['phone', 'cup', 'none'] },
    tourist_us: { top: ['#1e3a5f', '#002244', '#7a1f2b', '#69be28', '#9ca3af', '#e5e7eb', '#a7c7e7'], legs: JEANS, prop: ['phone', 'bag', 'phone', 'cup'], pack: 0.3 },
    tourist_ca: { top: ['#b33a3a', '#2563eb', '#0f766e'], legs: JEANS, hat: ['#b91c1c', '#1f2937', '#f5f5f4'], prop: ['phone', 'none'] },
    tourist_cn: { top: ['#e5e7eb', '#fde68a', '#bfdbfe', '#fbcfe8', '#f5f5f4'], legs: ['#e7e5e4', '#1f2937', '#a8a29e', ...JEANS], hat: ['#f5f5dc', '#fef3c7', '#ffffff'], prop: ['selfie', 'phone'] },
    tourist_in: { top: ['#8b5e3c', '#6d2e46', '#7c2d12', '#1e3a8a', '#4c1d95'], legs: JEANS, prop: ['phone', 'none'] },
    tourist_kr: { top: ['#b8a07e', '#d6c7a6', '#e7e5e4', '#1f2937'], legs: ['#1f2937', '#e7e5e4', ...JEANS], prop: ['camera', 'phone'] },
    tourist_jp: { top: ['#e8e2d4', '#1e3a5f', '#f5f5f4', '#9ca3af'], legs: ['#1f2937', '#78716c', ...JEANS], pack: 0.6, prop: ['phone', 'umbrella', 'camera'] },
    tourist_de: { top: ['#d97706', '#2563eb', '#15803d', '#dc2626'], legs: ['#4b5563', '#57534e', ...JEANS], pack: 0.5, prop: ['book', 'phone'] },
    tourist_es: { top: ['#dc2626', '#dc2626', '#1d4ed8', '#f59e0b'], legs: JEANS, prop: ['phone', 'none'] },
    fishmonger: { top: ['#f2f2f0'], legs: ['#e8742a'], bib: '#e8742a', prop: ['none'], boots: true },
    vendor: { top: ['#3f6b4f', '#7c4a2d', '#334155', '#7f1d1d'], legs: JEANS, apron: ['#e7e5e4', '#3f6b4f', '#78350f'], prop: ['none'] },
    busker: { top: ['#5b4636', '#1f2937', '#78350f'], legs: JEANS, prop: ['guitar'], hat: ['#1f2937', '#78350f'] },
    guide: { top: ['#f59e0b', '#16a34a', '#2563eb'], legs: JEANS, prop: ['flag'], hat: ['#f59e0b', null] },
    staff: { top: ['#1f4e79', '#14532d', '#d4e157', '#7f1d1d'], legs: ['#1f2937', '#374151'], prop: ['none', 'radio'] },
    kid: { top: ['#f472b6', '#60a5fa', '#facc15', '#34d399', '#f87171', '#a78bfa'], legs: ['#1d4ed8', '#be185d', '#4b5563', ...JEANS], prop: ['none', 'none', 'phone'], scale: [0.55, 0.75] },
    photographer: { top: ['#1f2937', '#3f3f46', '#57534e'], legs: ['#1f2937', ...JEANS], pack: 0.7, prop: ['camera'] },
    // ---- Bucharest personas (research persona library)
    local_elder: { top: ['#4a4038', '#3b3a3f', '#5b4b3d', '#6b5b4b', '#2f3437', '#6a3f3a'], legs: ['#2e2e33', '#4a4740', '#3d3a35', '#55524c'], hat: ['#3a342e', '#5a4d40', null, null], prop: ['bag', 'none', 'bag'], scale: [0.9, 1.0] },
    local_young: { top: ['#1d1f22', '#f5f5f4', '#22304a', '#7a1f2b', '#3f6b4f', '#c2410c', '#6b7280'], legs: JEANS, pack: 0.35, prop: ['phone', 'phone', 'cup', 'none'] },
    local_parent: { top: ['#334155', '#9a3412', '#0f766e', '#e7e5e4', '#1e3a8a'], legs: JEANS, prop: ['bag', 'phone', 'none'] },
    tourist_uk: { top: ['#1e3a5f', '#e5e7eb', '#7a1f2b', '#14532d', '#f5f5f4'], legs: ['#a39c88', ...JEANS], prop: ['phone', 'cup', 'camera'], pack: 0.3 },
    tourist_it: { top: ['#1d4ed8', '#f5f5f4', '#1f2937', '#a16207', '#be123c'], legs: ['#1f2937', '#e7e5e4', ...JEANS], prop: ['phone', 'selfie', 'none'] },
    tourist_fr: { top: ['#1e3a8a', '#f5f5f4', '#7f1d1d', '#374151', '#d6c7a6'], legs: ['#1f2937', ...JEANS], prop: ['book', 'phone', 'camera'] },
    tourist_bg: { top: ['#15803d', '#dc2626', '#f5f5f4', '#1f2937', '#0369a1'], legs: JEANS, prop: ['phone', 'bag', 'none'] },
    waiter: { top: ['#f5f5f4', '#111111', '#f5f5f4'], legs: ['#111111', '#1f2937'], apron: ['#111111', '#3b2a1e', '#7f1d1d'], prop: ['none'] },
    guard: { top: ['#1f2a3a', '#2b3440', '#2d3a2a'], legs: ['#1f2a3a', '#22252b'], hat: ['#1f2a3a', '#2b3440'], prop: ['radio', 'none'] },
    tour_guide: { top: ['#f59e0b', '#facc15', '#16a34a', '#2563eb', '#dc2626'], legs: JEANS, prop: ['flag', 'umbrella'], hat: [null, null, '#f59e0b'] },
    priest: { top: ['#111111'], legs: ['#111111'], hat: ['#111111'], apron: ['#111111'], prop: ['none', 'book'] },
};
const PROP = { // size (w, h, d), colour, offset along the forearm
    none: null, phone: { s: [0.075, 0.15, 0.012], c: '#15171a' }, cup: { s: [0.085, 0.13, 0.085], c: '#f5f1e8' }, camera: { s: [0.13, 0.09, 0.09], c: '#1a1b1e' },
    bag: { s: [0.32, 0.36, 0.1], c: '#c8a46a', hang: true }, book: { s: [0.15, 0.21, 0.03], c: '#b45309' }, selfie: { s: [0.02, 0.85, 0.02], c: '#9ca3af', up: true },
    umbrella: { s: [0.05, 0.75, 0.05], c: '#1f2937', hang: true }, flag: { s: [0.025, 1.3, 0.025], c: '#f59e0b', up: true }, guitar: { s: [0.36, 0.95, 0.1], c: '#8a5a2b', body: true }, radio: { s: [0.06, 0.16, 0.04], c: '#111' },
};

// ---------------------------------------------------------------------------- body part geometries (local: +z forward, y up, pivots at joints)
function partGeos() {
    const leg = new THREE.CylinderGeometry(0.085, 0.06, 0.86, 7); leg.translate(0, -0.43, 0);
    const shoe = new THREE.BoxGeometry(0.11, 0.08, 0.25); shoe.translate(0, -0.88, 0.05);
    const legG = mergeColored([[leg, 1], [shoe, 0.28]]);
    const arm = new THREE.CylinderGeometry(0.06, 0.05, 0.6, 6); arm.translate(0, -0.3, 0);
    const torso = new THREE.CylinderGeometry(0.2, 0.17, 0.62, 9); torso.scale(1, 1, 0.62); torso.translate(0, 0.31, 0);
    const shoulders = new THREE.SphereGeometry(0.2, 9, 5, 0, Math.PI * 2, 0, Math.PI / 2); shoulders.scale(1.08, 0.38, 0.62); shoulders.translate(0, 0.6, 0);
    const torsoG = mergeColored([[torso, 1], [shoulders, 1]]);
    const head = new THREE.SphereGeometry(0.105, 12, 9); head.scale(0.92, 1.12, 1);
    const neck = new THREE.CylinderGeometry(0.045, 0.05, 0.1, 6); neck.translate(0, -0.13, 0);
    const nose = new THREE.SphereGeometry(0.022, 5, 4); nose.translate(0, 0, 0.1);
    const headG = mergeColored([[head, 1], [neck, 0.92], [nose, 0.95]]);
    const hair = new THREE.SphereGeometry(0.115, 12, 7, 0, Math.PI * 2, 0, Math.PI * 0.55); hair.scale(0.95, 1.1, 1.05); hair.translate(0, 0.012, -0.012);
    const hat = new THREE.CylinderGeometry(0.1, 0.115, 0.1, 10); hat.translate(0, 0.1, 0); const brim = new THREE.CylinderGeometry(0.17, 0.17, 0.012, 12); brim.translate(0, 0.055, 0.0);
    const hatG = mergeColored([[hat, 1], [brim, 0.9]]);
    const hand = new THREE.SphereGeometry(0.045, 6, 5); hand.scale(0.9, 1.2, 0.8);
    const pack = new THREE.BoxGeometry(0.3, 0.38, 0.15);
    const prop = new THREE.BoxGeometry(1, 1, 1);
    const apron = new THREE.BoxGeometry(0.36, 0.62, 0.02);
    return { leg: legG, arm, torso: torsoG, head: headG, hair, hat: hatG, hand, pack, prop, apron };
}
function mergeColored(list) {
    const pos = [], nor = [], col = [];
    for (const [g0, k] of list) { const g = g0.index ? g0.toNonIndexed() : g0; const p = g.attributes.position.array, n = g.attributes.normal.array; for (let i = 0; i < p.length; i++) { pos.push(p[i]); nor.push(n[i]); } for (let i = 0; i < p.length / 3; i++) col.push(k, k, k); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    return g;
}

// ---------------------------------------------------------------------------- path network
/** network of walkable polylines; links between endpoints and any vertex of another line within `snap` m */
function pathNetwork(lines, snap = 2.5) {
    const L = lines.filter((p) => p.length > 1).map((pts, id) => ({ id, pts, links: [[], []] }));
    for (const a of L) for (const end of [0, 1]) {
        const e = end ? a.pts[a.pts.length - 1] : a.pts[0];
        for (const b of L) { if (b === a) continue; for (let i = 0; i < b.pts.length; i++) if (Math.hypot(b.pts[i][0] - e[0], b.pts[i][1] - e[1]) < snap) { a.links[end].push({ line: b, i }); break; } }
    }
    return L;
}

// ---------------------------------------------------------------------------- the crowd
const _m = new THREE.Matrix4(), _b = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3(), _one = new THREE.Vector3(1, 1, 1), _c = new THREE.Color();

export class Crowd {
    /**
     * @param {object} o
     *  ground       Ground (heightAt)
     *  dialogue     { lines:[{p,ctx,text,orig?,lang?}], personas:[] } (scene) ; general: { lines } (city-wide fallback)
     *  personas     { persona: weight }
     *  walkers      number of path walkers
     *  paths        [[ [x,z], ... ], ...] walkable polylines
     *  groups       [{ x, z, r?, n, act, look?:[x,z], yaw?, personas?:[], y?, line?:[[x,z]..], spacing?, say?:[ctx] }]
     *  bubbles      BubbleLayer
     *  seed
     */
    constructor(o) {
        this.o = o; this.ground = o.ground; this.r = rng(o.seed || 77);
        this.peds = []; this.t = 0; this.chatT = 4; this.globalCd = 0; this.idleT = 0; this.recent = [];
        this.lines = o.dialogue?.lines || [];
        this.anchors = o.dialogue?.anchors && Object.keys(o.dialogue.anchors).length > 1 ? o.dialogue.anchors : null;
        // note 48: only place-appropriate city-wide lines — a persona line (e.g. office talk) only where that persona is in the scene
        { const here = new Set([...Object.keys(o.personas || {}), ...(o.groups || []).flatMap((g) => g.personas || []), 'local', 'tourist', 'tourist_us']);
            this.general = (o.general?.lines || []).filter((l) => !l.p || here.has(l.p) || /^(local|tourist)/.test(l.p)); }
        this.rainy = false;
        /** colliderIndex of the scene (walker colliders): peds are placed outside them and walkers turn back at them */
        this.colliders = o.colliders || null;
        /** current conditions for tagged lines (set by SpotSession): { hour, month, day, tempC, kind, snowCm } */
        this.cond = null;
        // a route never leads through a wall: a path is cut where one of its points lies inside a solid (walkers round props)
        const open = (pts) => { const out = [[]]; for (const q of pts) { const h = this.colliders && collide(this.colliders, q[0], q[1], 0.05, this._floor(q[0], q[1], null) + 0.25, true); if (h && !h.hit.prop && !globalThis.__spotsLegacy) out.push([]); else out.at(-1).push(q); } return out; };
        this.net = pathNetwork((o.paths || []).flatMap(open));
        const weights = Object.entries(o.personas || { local: 1, tourist_us: 1 });
        const total = weights.reduce((s, [, w]) => s + w, 0);
        this.pickPersona = (list) => {
            if (list?.length) return this.r.pick(list);
            let x = this.r() * total; for (const [p, w] of weights) { x -= w; if (x <= 0) return p; } return weights[0][0];
        };
        this.seats = this._findSeats();
        for (const g of o.groups || []) this._spawnGroup(g);
        for (let i = 0; i < (o.walkers || 0) && this.net.length; i++) this._spawnWalker();
        // final pass (note 27): nobody stands inside a collider at the height they were placed (explicit y, lifted onto steps…)
        // and nobody stands inside somebody else (bystanders moved out of the same wall landed on the same free spot)
        const taken = (p, x, z) => p.act !== 'walk' && !p.group?.line && this.peds.some((q) => q !== p && q.id < p.id && q.act !== 'walk' && Math.abs(q.y - p.y) < 1 && Math.hypot(q.x - x, q.z - z) < 0.45);
        if (!globalThis.__spotsLegacy) for (const p of this.peds) {
            if (p.act === 'sit' || !((this.colliders && this._blocked(p.x, p.z, p.y, 0.22)) || taken(p, p.x, p.z))) continue;
            let done = false;
            for (let rr = 0.4; rr <= 6 && !done; rr += 0.4) for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + rr, x = p.x + Math.cos(a) * rr, z = p.z + Math.sin(a) * rr, y = p.group?.y !== undefined ? p.y : this._floor(x, z, p.y + 0.45);
                if (!(this.colliders && this._blocked(x, z, y, 0.22)) && !taken(p, x, z)) { p.x = x; p.z = z; p.y = y; if (p.home) { p.home.x = x; p.home.z = z; } done = true; break; } }
            if (!done) p.hidden = true; // no free spot nearby: leave this one out rather than inside a wall
        }
        this._buildMeshes();
    }
    _look(persona) {
        const L = LOOKS[persona] || LOOKS.local, r = this.r;
        const sc = L.scale ? r.range(L.scale[0], L.scale[1]) : r.range(0.93, 1.07);
        const hatC = L.hat ? r.pick(L.hat) : (L.hood && r() < L.hood ? null : null);
        return {
            top: r.pick(L.top), legs: r.pick(L.legs), skin: r.pick(SKIN), hair: r.pick(HAIR), scale: sc, hat: hatC,
            pack: L.pack && r() < L.pack ? r.pick(['#1f2937', '#374151', '#7c2d12', '#1e3a8a', '#3f3f46']) : null,
            prop: r.pick(L.prop || ['none']), apron: L.apron ? r.pick(L.apron) : L.bib || null, female: r() < 0.5,
        };
    }
    _ped(persona, x, z, yaw, act, extra = {}) {
        const look = this._look(persona);
        const p = { persona, look, x, z, y: 0, yaw, tyaw: yaw, act, phase: this.r() * 6.28, speed: 0, base: act, cd: 0, pose: null, poseT: 0, id: this.peds.length, sayCd: 0, ...extra };
        const wet = this.ground.waterY != null && this._floor(x, z, null) < this.ground.waterY + 0.03; // (a beach group reaching into the lake: round 6 note 34)
        if (extra.y === undefined && (act !== 'sit' || wet) && !globalThis.__spotsLegacy) this._settle(p); // note 27: on the walkable surface, outside every collider
        p.y = extra.y ?? this._floor(p.x, p.z, null);
        if (act === 'sit' && !p.groundSit && !globalThis.__spotsLegacy) {
            p.y += seatedLift(look.scale);
            // A child's shin would descend through a deep seat. Slide the
            // hips only as far as needed to clear the lip, even at minimum
            // outfit depth. Update the interaction anchor with the sitter.
            const front = p.seated?.front ?? p.group?.seat?.front ?? 0;
            const shift = Math.max(0, front - 0.28 * look.scale);
            p.x += Math.sin(yaw) * shift; p.z += Math.cos(yaw) * shift;
            if (p.home) { p.home.x = p.x; p.home.z = p.z; }
        }
        if (extra.y === undefined && act !== 'walk' && act !== 'sit' && this.o.lift) p.y = this.o.lift(p.x, p.z, p.y); // standing on rendered steps / plinths
        this.peds.push(p); return p;
    }
    /** walkable height at (x, z): terrain or a walkable solid (steps, plinth, terrace, deck) within reach of `y` (null: from the terrain up to +4 m) */
    _floor(x, z, y) {
        { const f = this.ground.floorAt?.(x, z); if (f != null && (y == null || y < f + 2.2)) return f; } // an exact floor below the terrain (a sunken ramp, an alley under a building)
        const h = this.ground.heightAt(x, z), probe = y ?? Math.max(h + 4, (this.ground.waterY ?? -1e9) + 3), g = this.ground.groundAt?.(x, z, probe); // (over a lake: reach the pier deck, not the lakebed)
        return Number.isFinite(g) && g < probe + 0.6 && g >= h - 0.01 ? g : h;
    }
    /** a free spot (no collider at body height) at or near the ped's position, searched in rings up to 6 m */
    _blocked(x, z, y, r = 0.28) {
        const wy = this.ground.waterY; if (wy != null && y < wy + 0.03) return true; // standing in the lake (round 6 note 34)
        return !!(this.colliders && collide(this.colliders, x, z, r, y + 0.25, true));
    }
    _settle(p) {
        if (!this.colliders && this.ground.waterY == null) return true;
        if (!this._blocked(p.x, p.z, this._floor(p.x, p.z, null))) return true;
        for (let rr = 0.5; rr <= 14; rr += 0.5) for (let i = 0; i < 12; i++) {
            const a = i / 12 * Math.PI * 2 + rr, x = p.x + Math.cos(a) * rr, z = p.z + Math.sin(a) * rr;
            if (!this._blocked(x, z, this._floor(x, z, null)) && !this.peds.some((q) => q !== p && q.act !== 'walk' && !q.hidden && Math.hypot(q.x - x, q.z - z) < PERSON_SPACE_M)) { p.x = x; p.z = z; if (p.home) { p.home.x = x; p.home.z = z; } return true; }
        }
        p.stuck = true; return false;
    }
    /**
     * Seats a sitter can take (owner 2026-11-15, "what are those guys even sitting on": a row of people in the chair pose
     * floated over the beach at Meydenbauer Bay): the scene's benches and stools, i.e. the prop colliders of seat height
     * (0.38–0.56 m), one place per 0.65 m of their length. Each: { x, z, y (feet for the chair pose = seat top − 0.45),
     * yaw (facing; backless = either way), backless }.
     */
    _findSeats() {
        const out = [];
        for (const c of this.colliders || []) {
            if (!c.prop || c.wall || c.poly || c.hw === undefined || c.hw === c.r || !(c.h >= 0.38 && c.h <= 0.56)) continue; // (circles: bollards, posts)
            const hw = Math.max(c.hw, c.hd ?? 0), long = c.hw >= (c.hd ?? 0), n = Math.max(1, Math.floor(2 * hw / 0.65)), a = c.angle || 0, C = Math.cos(a), S = Math.sin(a);
            const base = c.y ?? this._floor(c.x, c.z, null), backless = Math.min(c.hw, c.hd ?? c.hw) > 0.32; // (the generic bench is 0.6 deep with a back; a deeper block is a backless bench / plinth)
            for (let i = 0; i < n; i++) { const u = n === 1 ? 0 : (i + 0.5) / n * 2 * hw - hw, lx = long ? u : 0, lz = long ? 0 : u;
                out.push({ x: c.x + C * lx + S * lz, z: c.z - S * lx + C * lz, y: base + c.h + 0.02 - 0.45, yaw: long ? a : a + Math.PI / 2,
                    front: backless ? Math.min(c.hw, c.hd ?? c.hw) : 0.19, backless, used: false }); }
        }
        return out;
    }
    /** the nearest free seat within `reach` of (x, z) (closest to the wanted spot first) */
    _takeSeat(x, z, reach) {
        let best = null, bd = reach;
        for (const s of this.seats) { if (s.used) continue; const d = Math.hypot(s.x - x, s.z - z); if (d < bd) { bd = d; best = s; } }
        if (best) best.used = true; return best;
    }
    _spawnGroup(g) {
        const r = this.r, n = g.n || 1;
        // a sitting group the scene did not put on a seat of its own (a terrace chair, a stool, a bar: `fixedYaw` / `seat`,
        // or one person placed exactly, r ≤ 0.1) takes the benches near it; whoever finds none sits on the ground (a
        // blanket under them on open ground) instead of in the air
        if (g.act === 'sit' && !g.fixedYaw && !g.seat && !((g.r ?? 2) <= 0.1 && g.y === undefined) && !globalThis.__spotsLegacy) { this._spawnSitters(g); return; }
        for (let i = 0; i < n; i++) {
            let x, z, yaw;
            if (g.line) { // queue along a polyline (first = front)
                const sp = g.spacing || 0.85; let s = i * sp, k = 1;
                for (; k < g.line.length; k++) { const L = Math.hypot(g.line[k][0] - g.line[k - 1][0], g.line[k][1] - g.line[k - 1][1]); if (s <= L) break; s -= L; }
                k = Math.min(k, g.line.length - 1);
                const a = g.line[k - 1], b = g.line[k], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, t = clamp(s / L, 0, 1);
                x = a[0] + (b[0] - a[0]) * t + r.range(-0.12, 0.12); z = a[1] + (b[1] - a[1]) * t + r.range(-0.12, 0.12); yaw = Math.atan2(a[0] - b[0], a[1] - b[1]);
            } else {
                const wy = this.ground.waterY;
                // a dry spot when the group's circle reaches into a lake, and one of its own: nobody stands inside
                // somebody else (the roomiest spot found, when the circle is too small for everyone)
                const exact = (g.r ?? 2) <= 0.1, gy = typeof g.y === 'number' ? g.y : null; let room = -1;
                for (let t = 0; t < 24; t++) {
                    const ang = r() * 6.28, rad = (g.r ?? 2) * Math.sqrt(r()), cx = g.x + Math.cos(ang) * rad, cz = g.z + Math.sin(ang) * rad;
                    if (!(wy == null || g.y !== undefined || this._floor(cx, cz, null) >= wy + 0.05)) { if (room < 0) { x = cx; z = cz; } continue; }
                    let free = Infinity;
                    if (!exact) for (const q of this.peds) { if (q.act === 'walk' || (gy != null && Math.abs((q.y ?? gy) - gy) > 1.6)) continue; const d = Math.hypot(q.x - cx, q.z - cz); if (d < free) free = d; }
                    if (free > room) { room = free; x = cx; z = cz; }
                    if (free >= PERSON_SPACE_M) break;
                }
                yaw = g.yaw ?? (g.look ? Math.atan2(g.look[0] - x, g.look[1] - z) : r() * 6.28);
                if (g.act === 'talk' && n > 1) { yaw = Math.atan2(g.x - x, g.z - z); }
            }
            const persona = this.pickPersona(g.personas);
            const p = this._ped(persona, x, z, yaw, g.act || 'watch', { home: { x, z, yaw }, lookAt: g.look, y: g.y !== undefined ? (typeof g.y === 'function' ? g.y(x, z) : g.y) : undefined, group: g });
            if (g.prop) p.look.prop = g.prop;
            if (g.act === 'photo' && p.look.prop === 'none') p.look.prop = 'phone';
        }
    }
    /** a park bench (three places) for a sitting group with no seat near it, at the group's spot, facing what it looks at */
    _benchFor(g) {
        const a = g.yaw ?? (g.look ? Math.atan2(g.look[0] - g.x, g.look[1] - g.z) : 0), C = Math.cos(a), S = Math.sin(a), k = g._benches = (g._benches || 0) + 1, off = (k - 1) * 2.3; // (a second bench beside the first)
        let x = g.x + C * off, z = g.z - S * off; const probe = { x, z, y: 0 }; if (this.colliders && this._blocked(x, z, this._floor(x, z, null), 1.0)) { this._settle(probe); x = probe.x; z = probe.z; }
        const y = this._floor(x, z, null);
        (this.benches ||= []).push({ x, z, y, a });
        // (owner, 2026-11-15: the spawned benches had no collider, the walker passed through them) the same box as an OSM
        // bench's (osm.js buildFurniture): 1.8 × 0.6 m, seat height; walkers, the player and later placements keep off it
        const c = { x, z, r: 1, angle: a, hw: 0.9, hd: 0.3, prop: true, h: 0.45, y, kind: 'crowd-bench' };
        if (this.colliders?.add) this.colliders.add(c); else if (this.colliders) this.colliders.push(c);
        for (const u of [-0.6, 0, 0.6]) this.seats.push({ x: x + C * u, z: z - S * u, y: y + 0.47 - 0.45, yaw: a, front: 0.19, backless: false, used: false });
    }
    _spawnSitters(g) {
        const r = this.r, n = g.n || 1, R = g.r ?? 2, wy = this.ground.waterY;
        for (let i = 0; i < n; i++) {
            let x = g.x, z = g.z;
            for (let t = 0; t < 24; t++) { const ang = r() * 6.28, rad = R * Math.sqrt(r()); x = g.x + Math.cos(ang) * rad; z = g.z + Math.sin(ang) * rad; if (wy == null || g.y !== undefined || this._floor(x, z, null) >= wy + 0.05) break; }
            const persona = this.pickPersona(g.personas);
            let seat = this._takeSeat(x, z, R + 6);
            // none near and they would sit on a path or a plaza (not a lawn or a beach): a park bench comes with them
            if (!seat && g.y === undefined && this.ground.onStreet?.(g.x, g.z)) { this._benchFor(g); seat = this._takeSeat(x, z, R + 6); }
            if (seat) {
                let yaw = seat.yaw; if (seat.backless && g.look && Math.cos(Math.atan2(g.look[0] - seat.x, g.look[1] - seat.z) - yaw) < 0) yaw += Math.PI; // a backless bench: face the view
                this._ped(persona, seat.x, seat.z, yaw, 'sit', { home: { x: seat.x, z: seat.z, yaw }, lookAt: g.look, y: seat.y, group: g, seated: seat });
                continue;
            }
            // on the ground: the explicit level (a sculpture, a lawn the scene graded) or the walkable floor; out of colliders
            const yaw = g.yaw ?? (g.look ? Math.atan2(g.look[0] - x, g.look[1] - z) : r() * 6.28);
            const y = g.y !== undefined ? (typeof g.y === 'function' ? g.y(x, z) : g.y) : undefined;
            const p = this._ped(persona, x, z, yaw, 'sit', { home: { x, z, yaw }, lookAt: g.look, y, group: g, groundSit: true });
            if (y === undefined && !globalThis.__spotsLegacy) { this._settle(p); p.y = this._floor(p.x, p.z, null); }
            p.home.x = p.x; p.home.z = p.z;
            p.blanket = Math.abs(p.y - this.ground.heightAt(p.x, p.z)) < 0.12 && !(this.ground.floorAt?.(p.x, p.z) != null); // on open ground (not a deck, a sculpture, a floor)
        }
    }
    /** a walking line, a long street more often than a stub (by length: equal chances put a crowd on every 4 m stub) */
    _pickLine() {
        if (!this._netLen) { let sum = 0; this._netLen = this.net.map((l) => { for (let i = 1; i < l.pts.length; i++) sum += Math.hypot(l.pts[i][0] - l.pts[i - 1][0], l.pts[i][1] - l.pts[i - 1][1]); return sum; }); }
        const at = this.r() * this._netLen[this._netLen.length - 1]; let lo = 0, hi = this._netLen.length - 1;
        while (lo < hi) { const mid = (lo + hi) >> 1; if (this._netLen[mid] < at) lo = mid + 1; else hi = mid; }
        return this.net[lo];
    }
    _spawnWalker(avoid = null) {
        const r = this.r;
        for (let tries = 0; tries < 12; tries++) {
            const line = this._pickLine(), i = r.int(0, line.pts.length - 1), [x, z] = line.pts[i];
            if (avoid && Math.hypot(x - avoid.x, z - avoid.z) < 25) continue;
            // (not at a point inside a wall, where everyone is moved to the same free spot, nor on top of another walker)
            if (tries < 9 && ((this.colliders && this._blocked(x, z, this._floor(x, z, null), 0.4)) || this.peds.some((q) => Math.hypot(q.x - x, q.z - z) < 0.7))) continue;
            const dir = i === 0 ? 1 : i === line.pts.length - 1 ? -1 : r() < 0.5 ? 1 : -1;
            // (somewhere along the first stretch, not on its first point: a street is a line of a few points, and walkers
            // that all start on them stand inside each other when the visit opens)
            const to = line.pts[i + dir] || line.pts[i], k = r();
            const yaw = Math.atan2(to[0] - x, to[1] - z);
            const p = this._ped(this.pickPersona(), x + (to[0] - x) * k, z + (to[1] - z) * k, yaw, 'walk', { line, i: i + dir, dir, off: r.range(-0.7, 0.7), vmax: r.range(1.1, 1.55) });
            return p;
        }
        return null;
    }
    _buildMeshes() {
        const G = partGeos(), N = this.peds.length, grp = new THREE.Group(); grp.name = 'crowd';
        // bodies: the shared instanced crowd (crowd.js: 2 draw calls, walk cycle in the shader, outfits by city / season /
        // weather); the legacy part meshes below only draw people who sit (benches, terraces, chess) and hand-held props
        this.cr = null;
        try {
            const city = this.o.city === 'bucharest' ? 'bucharest' : 'seattle', season = seasonOf(this.o.date || new Date()), r = this.r;
            this.cr = makeCrowd({ max: N, city, season, weather: null, rng: () => r() });
            this.cr.count = N; grp.add(this.cr.object);
            this.peds.forEach((p, i) => { const o = dressFor(city, season, null, () => r(), p.persona === 'guard' || p.persona === 'staff' ? 'adult' : 'adult'); const L = LOOKS[p.persona]; if (L && /guide|tour_guide|waiter|guard|vendor|fishmonger|staff|busker/.test(p.persona)) { o.top = p.look.top; o.bottom = p.look.legs; } if (p.look.scale < 0.8) o.flags = (o.flags || 0) & ~2; if (/guide/.test(p.persona)) o.acc = r.pick(['#f59e0b', '#c8102e', '#1d4ed8', '#16a34a']); p.build = o.build; this.cr.dress(i, o); }); // (build: the body's width / depth factors, for what must fit it: a bike)
        } catch (e) { console.warn('[spots] crowd.js unavailable, legacy figures', e); this.cr = null; }
        const mk = (geo, n, name, vc = true) => {
            const m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.8, vertexColors: vc && !!geo.attributes.color }), Math.max(1, n));
            m.name = 'crowd:' + name; m.castShadow = true; m.receiveShadow = false; m.frustumCulled = false;
            m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, n) * 3), 3);
            if (!this.cr) grp.add(m); return m; // legacy part meshes: only the fallback when crowd.js is unavailable
        };
        this.mesh = {
            legs: mk(G.leg, N * 2, 'legs'), arms: mk(G.arm, N * 2, 'arms'), hands: mk(G.hand, N * 2, 'hands'), torso: mk(G.torso, N, 'torso'), head: mk(G.head, N, 'head'),
            hair: mk(G.hair, N, 'hair'), hat: mk(G.hat, N, 'hat'), pack: mk(G.pack, N, 'pack'), prop: mk(G.prop, N, 'prop'), apron: mk(G.apron, N, 'apron'),
        };
        // a blanket under each person sitting on open ground (picnic rug / beach towel colours)
        { const on = this.peds.filter((p) => p.blanket && !p.hidden);
            if (on.length) { const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1.0, 0.02, 1.5), new THREE.MeshStandardMaterial({ roughness: 0.95 }), on.length); m.name = 'crowd:blankets'; m.receiveShadow = true;
                const cols = ['#c8463d', '#2f6db3', '#e8c547', '#3f8f5a', '#e9e4d6', '#d2691e', '#7b4ea3', '#1f8a8a'];
                on.forEach((p, k) => { const fx = Math.sin(p.yaw), fz = Math.cos(p.yaw); _m.compose(_v.set(p.x + fx * 0.35, p.y + 0.01, p.z + fz * 0.35), _q.setFromAxisAngle(_s.set(0, 1, 0), p.yaw + (this.r() - 0.5) * 0.2), _s.set(1, 1, 1)); m.setMatrixAt(k, _m); m.setColorAt(k, _c.set(cols[(p.id * 5 + 3) % cols.length])); });
                grp.add(m); this.blankets = m; } }
        if (this.benches?.length) { const b = new GeoBatch(); for (const q of this.benches) benchMesh(b, q.x, q.y, q.z, q.a); const m = b.build('crowd-benches'); grp.add(m); }
        if (this.cr && N) {
            this.contacts = crowdContacts(N, this.ground);
            grp.add(this.contacts.mesh);
        }
        this.group = grp;
        this.peds.forEach((p, i) => this._colour(p, i));
        for (const m of Object.values(this.mesh)) m.instanceColor.needsUpdate = true;
        this.update(0, null, null);
    }
    _colour(p, i) {
        const M = this.mesh, L = p.look, set = (m, k, c) => m.setColorAt(k, _c.set(c || '#888'));
        set(M.legs, i * 2, L.legs); set(M.legs, i * 2 + 1, L.legs);
        set(M.arms, i * 2, L.top); set(M.arms, i * 2 + 1, L.top);
        set(M.hands, i * 2, L.skin); set(M.hands, i * 2 + 1, L.skin);
        set(M.torso, i, L.top); set(M.head, i, L.skin); set(M.hair, i, L.hair); set(M.hat, i, L.hat || '#000');
        set(M.pack, i, L.pack || '#000'); set(M.prop, i, PROP[L.prop]?.c || '#000'); set(M.apron, i, L.apron || '#000');
    }
    /** walkable lines for spawning from a scene */
    get count() { return this.peds.length; }

    // -------------------------------------------------------------- simulation
    /**
     * @param {number} dt
     * @param {{x,z,y,speed,heading}} player
     * @param {THREE.Camera} camera
     */
    update(dt, player, camera) {
        this.t += dt; this.globalCd -= dt; this.chatT -= dt;
        const r = this.r;
        for (const p of this.peds) {
            p.cd -= dt; p.sayCd -= dt; p.poseT -= dt; if (p.poseT <= 0) p.pose = null;
            const dP = player ? Math.hypot(p.x - player.x, p.z - player.z) : 1e9;
            if (p.hidden) { p.sayCd = 1e9; continue; }
            if (p.driven) continue; // moved by its owner (the tour guide): position, yaw, speed, phase set from outside
            if (p.talkT > 0) { p.talkT -= dt; p.speed = 0; if (player && dP < 6) { const to = Math.atan2(player.x - p.x, player.z - p.z); if (p.seated || p.groundSit || p.act === 'sit') p.headTo = to; else p.tyaw = to; } if (p.talkT <= 0) p.headTo = null; } // in a conversation with the player (someone sitting turns the head, not the chair)
            else if (p.act === 'walk') this._walk(p, dt, player, dP);
            else {
                p.speed = 0;
                // fidget: dwellers shift weight, look around, sometimes turn toward the player
                if (p.act === 'sit' && p.home) p.tyaw = p.home.yaw;
                else if (player && dP < 4.5 && !p.group?.fixedYaw && !p.seated && !p.groundSit) p.tyaw = Math.atan2(player.x - p.x, player.z - p.z);
                else if (p.home) p.tyaw = p.home.yaw + Math.sin(this.t * 0.3 + p.id) * 0.25;
            }
            // turn smoothly
            if (p.act === 'walk') p.yaw = pedestrianYaw(p, p.yaw, p.tyaw, dt);
            else { const dy = p.tyaw - p.yaw; p.yaw += Math.atan2(Math.sin(dy), Math.cos(dy)) * Math.min(1, dt * 2.5); }
            // reactions to the player
            if (player) this._react(p, dt, player, dP);
        }
        // idle near people → someone comments
        if (player) {
            if (player.speed < 0.25) this.idleT += dt; else this.idleT = 0;
            if (this.idleT > 9 && this.globalCd <= 0) { const p = this._nearest(player, 7); if (p) { this._say(p, 'idle'); this.idleT = 0; } }
        }
        // ambient chatter among them (within earshot and on screen)
        if (this.chatT <= 0 && player && camera) {
            this.chatT = r.range(6, 12);
            const cand = this.peds.filter((p) => p.sayCd <= 0 && !p.scripted && Math.hypot(p.x - player.x, p.z - player.z) < 26 && this._inView(p, camera));
            // (L30: mostly lines about this place; small talk a fifth of the time. `scripted`: a scene speaks for them)
            for (let k = 0; k < 4 && cand.length; k++) { // (up to four tries: someone with nothing new keeps quiet)
                const p = cand.splice(Math.floor(r() * cand.length), 1)[0];
                if ((this.rainy && r() < 0.3 && this._say(p, 'rain', { ambient: true })) || this._say(p, r() < 0.8 ? 'spot' : 'idle', { ambient: true })) break;
            }
        }
        this._writeMatrices(camera);
    }
    _walk(p, dt, player, dP) {
        const line = p.line; let tgt = line.pts[p.i];
        if (!tgt) { this._nextLine(p); return; }
        // lateral offset (keep right); the centre line where the offset point is in or against a wall (a narrow passage)
        const prev = line.pts[p.i - p.dir] || tgt, sx = tgt[0] - prev[0], sz = tgt[1] - prev[1], sl = Math.hypot(sx, sz) || 1;
        const hitAt = (x, z, rad) => !!this.colliders && !!collide(this.colliders, x, z, rad, this._floor(x, z, p.y + 0.45) + 0.25, true);
        if (p.aim !== tgt || p.aimDir !== p.dir) { p.aim = tgt; p.aimDir = p.dir; p.best = 1e9; p.stall = 0; p.stillT = 0; p.stillX = p.x; p.stillZ = p.z; p.lat0 = Math.abs((p.x - prev[0]) * sz - (p.z - prev[1]) * sx) / sl; p.offK = hitAt(tgt[0] - sz / sl * p.off, tgt[1] + sx / sl * p.off, 0.5) ? 0 : 1; p.shut = hitAt(tgt[0], tgt[1], 0.4); }
        const tx = tgt[0] - sz / sl * p.off * p.offK, tz = tgt[1] + sx / sl * p.off * p.offK;
        let dx = tx - p.x, dz = tz - p.z; const d = Math.hypot(dx, dz);
        if (d < 0.6) { p.i += p.dir; if (p.i < 0 || p.i >= line.pts.length) this._nextLine(p); return; }
        // Never in place against an obstacle, always at walking pace: a walker that has not moved 0.4 m in 1.5 s, gets no
        // nearer its point for 1.5 s when that point is inside an obstacle (8 s otherwise: the time to walk round a prop on
        // the route) or has strayed 6 m further off the route goes on to the next point (once, past a blocked one) or turns back.
        if (d < p.best - 0.05) { p.best = d; p.stall = 0; } else p.stall += dt;
        let turn = p.stall > (p.shut ? 1.5 : 8) || Math.abs((p.x - prev[0]) * sz - (p.z - prev[1]) * sx) / sl > p.lat0 + 6;
        if ((p.stillT = (p.stillT || 0) + dt) > 1.5) { turn ||= Math.hypot(p.x - p.stillX, p.z - p.stillZ) < 0.4; p.stillT = 0; p.stillX = p.x; p.stillZ = p.z; p.lat0 = Math.abs((p.x - prev[0]) * sz - (p.z - prev[1]) * sx) / sl; }
        if (turn) { p.side = -(p.side || 1);
            if (!p.skipped && p.shut) { p.skipped = true; p.i += p.dir; if (p.i < 0 || p.i >= line.pts.length) this._nextLine(p); }
            else { p.skipped = false; p.dir = -p.dir; p.i = clamp(p.i + p.dir, 0, line.pts.length - 1); }
            return; }
        dx /= d; dz /= d;
        // give way to the player: step aside / slow
        let v = p.vmax;
        // (to the side the player is not on; within a metre still at a shuffle round them, never a dead stop: walkers that
        // froze in front of a standing player or a rider on a rented bike piled up there and walled the bike in)
        if (player && dP < 2.2) {
            const ax = player.x - p.x, az = player.z - p.z;
            if (ax * dx + az * dz > 0) {
                // Measure the passing side against the route. Once we step
                // aside, the bearing back to a close waypoint can swing past
                // a stationary player and falsely reverse the manoeuvre.
                const lateral = sx || sz ? (ax * sz - az * sx) / sl : ax * dz - az * dx;
                if (!p.passSide || Math.abs(lateral) > .18) p.passSide = lateral > 0 ? 1 : -1;
                const near = dP < 1, k = (near ? 1.6 : .6) * p.passSide, ox = dx;
                v *= near ? .4 : .5; dx -= dz * k; dz += ox * k;
                const n = Math.hypot(dx, dz) || 1; dx /= n; dz /= n;
            }
        } else p.passSide = 0;
        p.speed += (v - p.speed) * Math.min(1, dt * 3);
        // personal space: eased apart from anyone within 0.55 m (walkers, bystanders, sitters), so bodies never stack
        let ax = 0, az = 0;
        for (const q of this.peds) { if (q === p || q.hidden) continue; const ex = p.x - q.x, ez = p.z - q.z; if (ex > 0.55 || ex < -0.55 || ez > 0.55 || ez < -0.55 || Math.abs(q.y - p.y) > 1) continue;
            const e = Math.hypot(ex, ez); if (e >= 0.55) continue; if (e > 1e-3) { ax += ex / e * (0.55 - e) * 4; az += ez / e * (0.55 - e) * 4; } else { ax += Math.cos(p.id * 2.4) * 0.9; az += Math.sin(p.id * 2.4) * 0.9; } }
        { const a = Math.hypot(ax, az); if (a > 0.9) { ax *= 0.9 / a; az *= 0.9 / a; } }
        // walkers keep 0.4 m off walls and props and walk round them: the heading nearest the wanted one whose next step and
        // the half metre beyond are free (the side last taken first); shut in on every side, they stand until the rule above
        const rad = !this.colliders || p.speed <= 0.05 ? 0 : !hitAt(p.x, p.z, 0.4) ? 0.4 : !hitAt(p.x, p.z, 0.28) ? 0.28 : 0, sd = p.side || 1;
        let nx = p.x, nz = p.z, free = false;
        for (const a of [0, 0.35 * sd, 0.75 * sd, 1.2 * sd, 1.6 * sd, 2.1 * sd, -0.35 * sd, -0.75 * sd, -1.2 * sd, -1.6 * sd, -2.1 * sd]) {
            const c = Math.cos(a), sn = Math.sin(a), ux = dx * c - dz * sn, uz = dx * sn + dz * c;
            nx = p.x + (ux * p.speed + ax) * dt; nz = p.z + (uz * p.speed + az) * dt;
            if (rad && (hitAt(nx, nz, rad) || hitAt(p.x + ux * 0.5, p.z + uz * 0.5, rad))) continue;
            if (a) { p.side = a > 0 ? 1 : -1; p.best = d; } // (round an obstacle: progress counts from here on)
            dx = ux; dz = uz; free = true; break;
        }
        if (!free) { p.speed = 0; return; }
        const ny = this._floor(nx, nz, p.y + 0.45);
        p.x = nx; p.z = nz; p.y = ny;
        // the body faces where the walker has been going over the last third of a second, not this frame's step: a
        // sidestep round someone or along a wall edge turns the body once, it does not shake it
        { const k = Math.min(1, dt * 3.2); p.hx = (p.hx ?? dx) + (dx - (p.hx ?? dx)) * k; p.hz = (p.hz ?? dz) + (dz - (p.hz ?? dz)) * k; if (p.hx * p.hx + p.hz * p.hz > 0.04) p.tyaw = Math.atan2(p.hx, p.hz); }
        p.phase += dt * p.speed * 4.6;
    }
    _nextLine(p) {
        const end = p.dir > 0 ? 1 : 0, links = p.line.links[end];
        if (links.length && this.r() < 0.92) {
            const L = this.r.pick(links); p.line = L.line;
            p.dir = L.i === 0 ? 1 : L.i === L.line.pts.length - 1 ? -1 : (this.r() < 0.5 ? 1 : -1); p.i = L.i + p.dir;
        } else { p.dir = -p.dir; p.i += p.dir * 2; if (p.i < 0 || p.i >= p.line.pts.length) p.i = clamp(p.i, 0, p.line.pts.length - 1); }
    }
    _react(p, dt, player, dP) {
        if (dP < 0.62 && player.speed > 0.7 && p.cd <= 0) { // bump
            p.cd = 5; this._say(p, 'bumped', { force: true });
            const ax = p.x - player.x, az = p.z - player.z, L = Math.hypot(ax, az) || 1;
            if (p.act === 'walk') { p.x += ax / L * 0.25; p.z += az / L * 0.25; }
            p.pose = 'stumble'; p.poseT = 0.6;
        } else if (dP < 2.6 && player.speed > 0.3 && p.cd <= 0 && p.sayCd <= 0 && this.globalCd <= 0) {
            // greeting when the player approaches (facing them)
            const fx = -Math.sin(player.heading), fz = -Math.cos(player.heading);
            if (((p.x - player.x) * fx + (p.z - player.z) * fz) / dP > 0.5 && this.r() < 0.55) { p.cd = 25; this._say(p, 'greeting'); if (p.act !== 'walk') { p.pose = 'wave'; p.poseT = 1.6; } }
            else p.cd = 6;
        }
    }
    _inView(p, camera) {
        _v.set(p.x, p.y + 1.6 * p.look.scale, p.z).project(camera);
        return _v.z < 1 && Math.abs(_v.x) < 0.95 && Math.abs(_v.y) < 0.95;
    }
    _nearest(player, R) {
        let best = null, bd = R;
        for (const p of this.peds) { const d = Math.hypot(p.x - player.x, p.z - player.z); if (d < bd && p.sayCd <= 0) { bd = d; best = p; } }
        return best;
    }
    /** the player took a photo: people in the frame react (pose / comment) */
    onPhoto(camera) {
        const hits = this.peds.filter((p) => this._inView(p, camera) && camera.position && p.y !== undefined)
            .map((p) => ({ p, d: _v.set(p.x, p.y + 1.5, p.z).distanceTo(camera.getWorldPosition(new THREE.Vector3())) })).filter((h) => h.d < 28).sort((a, b) => a.d - b.d).slice(0, 2);
        for (const { p } of hits) {
            p.pose = this.r() < 0.5 ? 'peace' : 'wave'; p.poseT = 2.5;
            // During a conversation the seated visitor tracks the player with
            // their head. Turning the hips would sweep the shins into the seat.
            if (p.act !== 'sit') p.tyaw = Math.atan2(camera.position.x - p.x, camera.position.z - p.z);
        }
        if (hits[0]) this._say(hits[0].p, 'photographed', { force: true });
        return hits.length;
    }
    /** does a line's time / weather / season tag fit the current conditions? (untagged lines always fit) */
    fits(l) {
        const c = this.cond; if (!c || (!l.when && !l.wx && !l.season)) return true;
        const h = c.hour ?? 12, m = c.month ?? 6, t = c.tempC, k = c.kind || '';
        if (l.when === 'morning' && !(h >= 5 && h < 11)) return false;
        if (l.when === 'evening' && !(h >= 18 || h < 4)) return false;
        if (l.when === 'day' && !(h >= 9 && h < 19)) return false;
        if (l.wx === 'rain' && !/rain|drizzle|storm|shower/.test(k)) return false;
        if (l.wx === 'snow' && !(/snow/.test(k) || (c.snowCm || 0) > 0)) return false;
        if (l.wx === 'hot' && !(t !== undefined && t !== null ? t >= 25 : m >= 5 && m <= 7)) return false;
        if (l.wx === 'cold' && !(t !== undefined && t !== null ? t <= 4 : m === 11 || m <= 1)) return false;
        if (l.season === 'xmas' && !(m === 11 || (m === 10 && (c.day || 1) >= 25))) return false;
        if (l.season === 'march' && !(m === 2 && (c.day || 1) <= 9)) return false;
        if (l.season === 'winter' && !(m === 11 || m <= 1)) return false;
        if (l.season === 'spring' && !(m >= 2 && m <= 4)) return false;
        if (l.season === 'summer' && !(m >= 5 && m <= 8)) return false;
        if (l.season === 'autumn' && !(m >= 8 && m <= 10)) return false;
        return true;
    }
    /** pick a dialogue line for persona + context (scene lines first, then city-wide), avoiding repeats.
     *  Lines tagged for the current time / weather / season are preferred (about half the time when there are any). */
    /** L30: the sub-spot (scene member) a person stands at — scene lines written for another member are about another place */
    _hereId(p) {
        const A = this.anchors; if (!p || !A) return null;
        let best = null, bd = Infinity; for (const id in A) { const d = Math.hypot(A[id].x - p.x, A[id].z - p.z); if (d < bd) { bd = d; best = id; } }
        return best;
    }
    /** a persona's family: local_* and *_ro are locals, tourist_* visitors; roles (waiter, vendor, guard…) are their own */
    static fam(k) { k = k || ''; return /elder/.test(k) ? 'elder' : /parent/.test(k) ? 'parent' : /^local|_ro$/.test(k) ? 'local' : /^tourist/.test(k) ? 'tourist' : k; }
    /** the language a persona speaks: its own lines', else its `_xx` suffix, else its family's most common */
    _tongue(persona) {
        const T = this._tongues ??= {}; if (persona in T) return T[persona];
        const all = this.lines.concat(this.general), own = all.filter((l) => l.p === persona);
        // (own lines without a language are English: a British visitor does not speak the Italian couple's lines)
        let lang = own.find((l) => l.lang)?.lang || (own.length || /_(us|uk|ca|in|au)$/.test(persona || '') ? 'en' : (/_(ro|it|de|fr|bg|es)$/.exec(persona || '') || [])[1] || null);
        if (!lang) { const n = {}; for (const l of all) if (l.lang && l.p && Crowd.fam(l.p) === Crowd.fam(persona)) n[l.lang] = (n[l.lang] || 0) + 1; lang = Object.keys(n).sort((a, b) => n[b] - n[a])[0] || null; }
        return (T[persona] = lang);
    }
    /** L30: may this persona say this line? its own lines, lines written for anyone, or its family's in its own language —
     *  never another role's (a fishmonger does not sell cherries, a football fan does not offer a table for two) */
    _voice(l, persona, who = null) {
        if (l.w && who) return l.w === who; // one character per person (a bookseller's lines are not a partygoer's)
        if (!l.p || l.p === persona) return true;
        if (Crowd.fam(l.p) !== Crowd.fam(persona)) return false;
        const t = this._tongue(persona);
        return !l.orig || !l.lang ? t === 'en' || !t || !/^tourist/.test(persona) : l.lang === t;
    }
    /** the research character a person speaks as (lines tagged `w`): one of its own persona's characters at its place,
     *  else (a persona without lines) a non-staff character of its family in its language; stable per person */
    _who(p) {
        if (!p) return null; if (p.who !== undefined) return p.who;
        const hereId = this._hereId(p), here = (l) => !hereId || !l.at || l.at === hereId, persona = p.persona;
        const staff = /vendor|seller|staff|waiter|guard|guide|rental|attendant|craftsman|nun|gendarme|busker|violinist|monger/;
        let ws = [...new Set(this.lines.filter((l) => l.w && l.p === persona && here(l)).map((l) => l.w))];
        if (!ws.length) ws = [...new Set(this.lines.filter((l) => l.w && here(l) && !staff.test(l.w) && this._voice(l, persona)).map((l) => l.w))];
        return (p.who = ws.length ? ws.sort()[(p.id ?? 0) % ws.length] : null);
    }
    pickLine(persona, ctx, p = null, ambient = false) {
        const fresh = (l) => !this.recent.includes(l), who = this._who(p);
        const ok = (l) => l.ctx === ctx && this.fits(l) && this._voice(l, persona, who);
        const hereId = this._hereId(p), here = (l) => !hereId || !l.at || l.at === hereId;
        // L30: this place's lines in this persona's own voice first, then its family's (same language), then the
        // city-wide small talk in that voice, then the scene's other places
        // ('spot' lines are about the place: never the city-wide phrasebook)
        const G = ctx === 'spot' ? [] : this.general;
        const pools = [
            this.lines.filter((l) => ok(l) && here(l) && l.p === persona), this.lines.filter((l) => ok(l) && here(l)),
            G.filter((l) => ok(l) && l.p === persona), G.filter(ok), this.lines.filter(ok),
        ];
        const tagged = pools[0].concat(pools[1]).filter((l) => (l.when || l.wx || l.season) && fresh(l));
        if (tagged.length && this.r() < 0.5) return this.r.pick(tagged);
        // (a repeat about this place beats a line about the scene's other places)
        for (const pool of pools.slice(0, 4)) { const f = pool.filter(fresh); if (f.length) return this.r.pick(f); }
        if (ambient) return null; // (chatter: someone with nothing new to say about this place just keeps quiet)
        for (const pool of pools) if (pool.length) return this.r.pick(pool.filter(fresh).length ? pool.filter(fresh) : pool);
        return null;
    }
    _say(p, ctx, { force = false, ambient = false } = {}) {
        if (!force && (p.sayCd > 0 || this.globalCd > 0)) return false;
        const line = this.pickLine(p.persona, ctx, p, ambient); if (!line) return false;
        this.recent.push(line); if (this.recent.length > 8) this.recent.shift();
        p.sayCd = 9; this.globalCd = ambient ? 1.5 : 2.2;
        const main = line.orig || line.text, sub = line.orig ? line.text : '';
        this.o.bubbles?.say(this._headRef(p), main, sub, ctx === 'bumped' ? 'angry' : ctx === 'greeting' ? 'friendly' : '', line.lang);
        this.onSay?.(p, line, ctx);
        if (p.act !== 'walk' && !p.pose) { p.pose = 'talk'; p.poseT = 2.5; }
        return true;
    }
    /** who this is, for the "E — talk to …" prompt */
    static whoLabel(p) {
        const k = p.persona || '', T = { kid: 'the kid', photographer: 'the photographer', staff: 'the attendant', tech: 'the office worker', vendor: 'the vendor', musician: 'the musician', student: 'the student', jogger: 'the jogger', tour_guide: 'the guide' };
        if (T[k]) return T[k];
        if (/^local_elder/.test(k)) return 'the older local';
        if (/^local/.test(k)) return 'the local';
        if (/^tourist/.test(k)) return 'the visitor';
        return 'them';
    }
    /**
     * E to talk (after round 6): the ped stops, turns to the player and answers — a greeting first, then something
     * about this place, then a local custom from the spot's culture notes (as a tip), then small talk; lines are
     * persona-, place-, time- and weather-aware like the ambient ones (pickLine), original language + translation.
     * Returns the tip shown with the answer, if any.
     */
    talkTo(p, player, culture = []) {
        p.talkN = (p.talkN || 0) + 1; p.cd = Math.max(p.cd, 6); p.speed = 0; p.talkT = 5;
        { const to = Math.atan2(player.x - p.x, player.z - p.z); if (p.seated || p.groundSit || p.act === 'sit') p.headTo = to; else p.tyaw = p.yaw = to; }
        const order = p.talkN === 1 ? ['greeting', 'spot', 'idle'] : p.talkN === 2 ? ['spot', 'idle', 'greeting'] : ['idle', 'spot', 'greeting'];
        // only this persona's voice (then its family: tourist_* / local_*, then lines for anyone) — never a vendor's call from a tourist
        const me = p.persona || '', fresh = (l) => !this.recent.includes(l);
        let line = null;
        for (const c of order) {
            // (_voice: own lines, family lines in the same language — an Italian visitor doesn't speak French — or anyone's)
            const hereId = this._hereId(p), all = this.lines.concat(c === 'spot' ? [] : this.general).filter((l) => l.ctx === c && this.fits(l) && this._voice(l, me, this._who(p)) && (!hereId || !l.at || l.at === hereId));
            for (const pool of [all.filter((l) => l.p === me), all.filter((l) => l.p), all.filter((l) => !l.p)]) { const f = pool.filter(fresh); if (f.length) { line = this.r.pick(f); break; } if (pool.length && !line) line = this.r.pick(pool); }
            if (line) break;
        }
        const tip = p.talkN >= 2 && culture.length && /^(local|staff|vendor|tour_guide|tech)/.test(p.persona || '') && this.r() < 0.7 ? culture[(p.id * 7 + p.talkN * 3) % culture.length] : null;
        if (line) {
            this.recent.push(line); if (this.recent.length > 8) this.recent.shift();
            const main = line.orig || line.text, sub = line.orig ? line.text : '';
            this.o.bubbles?.say(this._headRef(p), main, sub, 'friendly', line.lang);
            this.onSay?.(p, line, 'talk');
        }
        p.sayCd = 4; this.globalCd = Math.max(this.globalCd, 1.2);
        if (p.act !== 'sit') { p.pose = p.talkN === 1 ? 'wave' : 'talk'; p.poseT = 2.6; }
        return { line, tip };
    }
    _headRef(p) { return { get x() { return p.x; }, get z() { return p.z; }, get y() { return p.y + (1.95 - (p.act === 'sit' ? (p.groundSit ? 0.78 : 0.45) : 0)) * p.look.scale; } }; }
    /** obstacles for the walker (nearby peds as small boxes); someone who is not drawn (`hidden`) is not in the way */
    obstacles(x, z, R = 3) {
        const out = [];
        for (const p of this.peds) { if (p.hidden || Math.abs(p.x - x) > R || Math.abs(p.z - z) > R) continue; out.push({ x: p.x, z: p.z, fx: Math.sin(p.yaw), fz: Math.cos(p.yaw), length: p.ride?.k > 0.5 ? 1.7 : 0.34, width: 0.5, ped: p, y: p.y }); } // (a person on a bike: the bike's length)
        return out;
    }

    // -------------------------------------------------------------- animation → instance matrices
    _writeMatrices(camera) {
        const M = this.mesh; if (!M) return;
        this.contacts?.begin(camera);
        const cr = this.cr; if (cr && this.rainy !== this._crRain) { this._crRain = this.rainy; cr.setWeather(this.rainy ? 'rain' : 'clear'); }
        for (let i = 0; i < this.peds.length; i++) {
            const p = this.peds[i], L = p.look, s = L.scale, walking = (p.act === 'walk' || p.driven) && p.speed > 0.1;
            if (p.hidden && cr) { cr.hide(i); continue; }
            const legacy = !cr;
            if (cr) { // crowd.js idle poses + hand-held props (sit / phone / photo / wave / flag / guitar / talk)
                let pose = 'stand', prop = null; const q = p.pose || ({ photo: 'photo', perform: 'perform', guide: 'flag', sit: 'sit', talk: 'talk' })[p.act] || (L.prop === 'flag' ? 'flag' : null);
                // Greetings, photos and chatter use standing poses. Never
                // straighten a sitter's legs through the seat while reacting.
                if (p.act === 'sit') pose = p.groundSit ? 'sitground' : q === 'toast' ? 'toast' : 'sit';
                else if (walking) { pose = 'walk'; if (p.driven && L.prop === 'flag') prop = 'flag'; }
                else if (q === 'photo') { pose = 'photo'; prop = L.prop === 'camera' ? 'camera' : 'phone'; }
                else if (q === 'wave' || q === 'peace') pose = 'wave';
                else if (q === 'flag') { pose = 'flag'; prop = 'flag'; }
                else if (q === 'perform' || L.prop === 'guitar') { pose = 'guitar'; prop = 'guitar'; }
                else if (q === 'talk') pose = 'talk';
                else if (q === 'point' || q === 'cheer') pose = q; // a scene's short gesture (the fishmongers' call and throw)
                else if (L.prop === 'phone' && i % 3 === 0) { pose = 'phone'; prop = 'phone'; }
                if (walking && L.prop === 'phone' && i % 5 === 0) prop = 'phone';
                // (2026-11-12 render review) nobody holds an open umbrella under a roof: people inside a declared interior
                // (ctx.extras.interiors: Carusel, Freddo, the sports room, the Chihuly Glasshouse) close it
                const indoor = insideInterior(this.interiors, p.x, p.y + 1, p.z);
                // the head eases toward whoever they are answering, as far as a neck goes
                { let want = 0; if (p.headTo != null) { want = p.headTo - p.yaw; want = Math.atan2(Math.sin(want), Math.cos(want)); want = clamp(want, -1.2, 1.2); } p.headYaw = (p.headYaw || 0) + (want - (p.headYaw || 0)) * 0.12; if (Math.abs(p.headYaw) < 0.005 && !want) p.headYaw = 0; }
                // on a bike (guide-bike.js sets `ride`): the saddle pose, eased in by `k`, the feet on the pedals at the crank's angle
                const rd = p.ride && p.ride.k > 0 ? p.ride : null; if (rd) { pose = 'ride'; prop = null; }
                // on skates (skate-rink.js sets `skate`: { phase, k, style, roll }): the skating pose, never a walking step on the ice
                const sk = p.skate || null; if (sk) { pose = 'skate'; prop = null; }
                p.shown = pose;
                const amp = rd ? rd.k + (rd.foot || 0) : sk ? (sk.style || 0) + clamp(sk.k, 0, 0.99) : walking ? clamp(p.speed / 1.4, 0.2, 1) : 0;
                // Use the same shoe and lowered-hip correction as street walkers.
                // Seated visitors and riders already have a measured support point.
                const lift = pose === 'walk' ? s * (cr.walkLift?.(i,p.phase,amp) || 0) : 0;
                cr.set(i, { x: p.x, y: p.y + lift, z: p.z, yaw: p.yaw + Math.PI, phase: rd ? rd.crank : sk ? sk.phase : p.phase, amp, scale: s, pose, prop, indoor: sk ? true : indoor, head: p.headYaw, pitch: rd ? rd.pitch : 0, roll: rd ? rd.roll : sk ? sk.roll || 0 : 0 });
                if (!indoor) this.contacts?.add(p, amp);
                if (this._legacyHidden) continue;
            }
            const sw = walking ? Math.sin(p.phase) * clamp(p.speed / 1.4, 0, 1.2) : 0;
            const sitting = p.act === 'sit';
            const bob = walking ? Math.abs(Math.cos(p.phase)) * 0.035 : Math.sin(this.t * 1.3 + i) * 0.004;
            const hipY = sitting ? (p.groundSit ? 0.14 : 0.47) : 0.92;
            // base (feet on the ground)
            _b.compose(_v.set(p.x, p.y + bob * s, p.z), _q.setFromAxisAngle(_s.set(0, 1, 0), p.yaw), _s.set(s, s, s));
            const part = (mesh, k, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => {
                if (!legacy) { sx = sy = sz = 0; }
                _m.compose(_v.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')), _s.set(sx, sy, sz));
                _m.premultiply(_b); mesh.setMatrixAt(k, _m);
            };
            // legs
            const legA = sitting ? -1.45 : sw * 0.5;
            part(M.legs, i * 2, -0.1, hipY, 0, legA, 0, 0, 1, sitting ? 0.92 : 1);
            part(M.legs, i * 2 + 1, 0.1, hipY, 0, sitting ? -1.45 : -sw * 0.5, 0, 0, 1, sitting ? 0.92 : 1);
            // torso (slight lean when walking)
            const lean = walking ? 0.06 * p.speed : 0;
            part(M.torso, i, 0, hipY - 0.02, 0, lean);
            // arms by pose
            let aL = -sw * 0.4, aR = sw * 0.4, zL = -0.08, zR = 0.08; // rz > 0 swings an arm toward +x
            const pose = p.pose || ({ photo: 'photo', perform: 'perform', guide: 'flag', throw: 'throw' })[p.act] || (L.prop === 'flag' ? 'flag' : null);
            const tt = this.t * 6 + i;
            if (pose === 'photo') { aR = -1.45; aL = -1.3; zL = 0.32; zR = -0.32; }
            else if (pose === 'wave') { aR = -2.8; zR = 0.25 + Math.sin(tt) * 0.25; }
            else if (pose === 'peace') { aR = -2.4; zR = 0.1; aL = -0.2; }
            else if (pose === 'talk') { aR = -0.6 + Math.sin(tt * 0.6) * 0.25; aL = -0.25 + Math.sin(tt * 0.5 + 1) * 0.15; }
            else if (pose === 'flag') { aR = -2.9; zR = 0.05; }
            else if (pose === 'perform') { aR = -0.9 + Math.sin(tt * 1.4) * 0.25; aL = -1.2; zL = 0.5; zR = -0.25; }
            else if (pose === 'throw') { const k = Math.sin(this.t * 2.2 + i); aR = -1.2 - k * 1.4; aL = -1.2 - k * 1.4; }
            else if (pose === 'stumble') { aR = -1.0; aL = -1.0; zR = 0.6; zL = -0.6; }
            else if (L.prop === 'phone' && !walking && (i % 3 === 0)) { aR = -1.1; zR = -0.25; }
            else if (L.prop === 'cup' && (i % 2 === 0)) { aR = -1.3; zR = -0.15; }
            const shY = hipY + 0.55;
            part(M.arms, i * 2, -0.235, shY, 0, aL, 0, zL);
            part(M.arms, i * 2 + 1, 0.235, shY, 0, aR, 0, zR);
            // hands at the forearm ends
            const hand = (k, sxn, a, z) => { // end of the 0.6 m arm: R = Ry·Rx(a)·Rz(z) applied to (0, −0.6, 0)
                const x = sxn * 0.235 + 0.6 * Math.sin(z), y = shY - 0.6 * Math.cos(z) * Math.cos(a), zz = -0.6 * Math.cos(z) * Math.sin(a);
                part(M.hands, k, x, y, zz); return [x, y, zz];
            };
            const hl = hand(i * 2, -1, aL, zL), hr = hand(i * 2 + 1, 1, aR, zR);
            // head (+ looks around slightly)
            const nod = pose === 'talk' ? Math.sin(tt * 0.8) * 0.08 : 0;
            part(M.head, i, 0, shY + 0.21, 0.01, nod, walking ? 0 : Math.sin(this.t * 0.4 + i * 1.7) * 0.25);
            part(M.hair, i, 0, shY + 0.21, 0.01, nod, 0, 0, L.hat ? 0 : 1, L.hat ? 0 : 1, L.hat ? 0 : 1);
            part(M.hat, i, 0, shY + 0.27, 0.01, nod, 0, 0, L.hat ? 1 : 0, L.hat ? 1 : 0, L.hat ? 1 : 0);
            part(M.pack, i, 0, hipY + 0.36, -0.18, lean, 0, 0, L.pack ? 1 : 0, L.pack ? 1 : 0, L.pack ? 1 : 0);
            part(M.apron, i, 0, hipY + 0.12, 0.13, lean, 0, 0, L.apron ? 1 : 0, L.apron ? (p.persona === 'fishmonger' ? 1.15 : 1) : 0, L.apron ? 1 : 0);
            // prop in the right hand
            const pr = PROP[L.prop];
            if (pr) {
                if (pr.body) part(M.prop, i, 0.02, hipY + 0.25, 0.2, 0, 0, 0.9, ...pr.s);
                else if (pr.hang) part(M.prop, i, hr[0], hr[1] - pr.s[1] / 2, hr[2], 0, 0, 0, ...pr.s);
                else if (pr.up) part(M.prop, i, hr[0], hr[1] + pr.s[1] / 2 - 0.05, hr[2], 0, 0, 0, ...pr.s);
                else part(M.prop, i, hr[0], hr[1] + 0.02, hr[2] + 0.03, aR + 1.6, 0, 0, ...pr.s);
            } else part(M.prop, i, 0, 0, 0, 0, 0, 0, 0, 0, 0);
            void hl;
        }
        this.contacts?.end();
        if (this._anyLegacy === undefined) { this._anyLegacy = !cr; for (const m of Object.values(M)) m.visible = this._anyLegacy; this._legacyHidden = !!cr; }
        for (const m of Object.values(M)) m.instanceMatrix.needsUpdate = true;
    }
    dispose() { this.cr?.dispose(); this.group?.traverse((o) => { if (o.isMesh && !o.userData.shared) { o.geometry.dispose(); o.material.dispose(); } }); }
}
