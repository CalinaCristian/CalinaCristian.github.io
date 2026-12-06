// Eating and drinking in first person (spec 15 "Eating and drinking"): the pieces every visit's held food and drink is
// made of. A gesture to the mouth with anticipation and settle, a liquid whose surface stays level in a tilted glass,
// foam lacing, steam that a breath pushes away, food that is bitten into another shape (never scaled), crumbs and
// drips, a small head nod. Everything lives in the space of the camera, next to the player's hands
// (../first-person-hands.js); nothing here allocates per frame.
import * as THREE from '../../vendor/three.module.min.js';

const clamp01 = (v) => Math.max(0, Math.min(1, v));
export const smooth = (v) => { const t = clamp01(v); return t * t * (3 - 2 * t); };
const TAU = Math.PI * 2;
/** the player asked the system for less motion: no head nod, no slosh */
let calmQuery; // (asked once: the query object stays live)
export const calmMotion = () => { try { calmQuery ??= globalThis.matchMedia?.('(prefers-reduced-motion: reduce)') || { matches: false }; return !!calmQuery.matches; } catch { return false; } };

/** where a rim or a bite meets the mouth, in the camera's space: low in the frame, clear of the near plane (0.25 m) */
export const MOUTH = new THREE.Vector3(0, -.165, -.31);

// ---------------------------------------------------------------------------- the gesture
const G = { dip: .1, back: .9 };
/**
 * One trip to the mouth and back over u = 0…1: a small dip first (anticipation), an eased rise that arrives a touch
 * high, the stay at the mouth, an eased return and a settle on the table. → how far along the way the hand is
 * (0 at rest, 1 at the mouth; a little below 0 and above 1 on the way).
 * @param {number} from when the hand arrives at the mouth  @param {number} to when it leaves
 */
export function toMouth(u, from = .42, to = .68) {
    if (u <= 0 || u >= 1) return 0;
    if (u < G.dip) return -.07 * Math.sin(u / G.dip * Math.PI);
    if (u < from) { const q = (u - G.dip) / (from - G.dip), e = q * q * (3 - 2 * q); return e + .05 * Math.sin(q * Math.PI) * q; }
    if (u < to) return 1;
    if (u < G.back) return 1 - smooth((u - to) / (G.back - to));
    const q = (u - G.back) / (1 - G.back); return -.045 * Math.sin(q * Math.PI) * (1 - q);
}
/** 0 → 1 → 0 across a window, eased both ways */
export const pulse = (u, a, b, edge = .35) => { if (u <= a || u >= b) return 0; const q = (u - a) / (b - a); return smooth(q / edge) * (1 - smooth((q - (1 - edge)) / edge)); };
/** a point on the way from a to b, lifted off the straight line by `bulge` at mid-way (an arc, not a slide) */
export function arcTo(out, a, b, t, bx = 0, by = 0, bz = 0) {
    const k = Math.sin(clamp01(t) * Math.PI);
    return out.set(a.x + (b.x - a.x) * t + bx * k, a.y + (b.y - a.y) * t + by * k, a.z + (b.z - a.z) * t + bz * k);
}
const _rest = new THREE.Vector3(), _at = new THREE.Vector3();
/**
 * A glass, cup or mug on its way to the mouth and back over u = 0…1. `glass`: origin at its foot, axis +y, its rim at
 * height `rim` with radius `r`; (rx, ry, rz) where it rests. It travels on an arc, tips toward the mouth only as it
 * arrives (up to `tilt` rad) and its near rim stops at MOUTH (+ `mx` sideways). → how far along it is (toMouth).
 */
export function sipPose(glass, u, rx, ry, rz, rim, r, tilt, from = .42, to = .7, mx = 0) {
    const L = toMouth(u, from, to), c = clamp01(L), th = tilt * smooth((c - .3) / .7);
    _at.set(MOUTH.x + mx, MOUTH.y - (rim * Math.cos(th) - r * Math.sin(th)), MOUTH.z - (rim * Math.sin(th) + r * Math.cos(th)));
    arcTo(glass.position, _rest.set(rx, ry, rz), _at, c, 0, .03, -.05); glass.position.y += Math.min(0, L) * .3 + Math.max(0, L - 1) * .2;
    glass.rotation.set(th, 0, 0); return L;
}

// ---------------------------------------------------------------------------- head
/**
 * The head goes with a bite or a swallow: `k` > 0 dips toward the food, `k` < 0 tips back with the glass (−1…1, a few
 * centimetres and degrees). The camera's own offset in its rig is used; Old Town's tipsy sway adds `userData.nodPitch`.
 */
export function headNod(camera, k) {
    if (!camera) return;
    const q = calmMotion() ? 0 : Math.max(-1, Math.min(1, k)), pitch = -.034 * q;
    camera.userData.nodPitch = pitch; camera.rotation.x = pitch; camera.position.y = -.007 * Math.abs(q); camera.position.z = -.012 * Math.max(0, q);
}

/**
 * Keep what is held (a group under the camera) where it was while the head nods: the table, the plate and the hands
 * stay put and the head goes to them. `drop` lowers the group (its slide into view when it is served).
 */
export function steadyHeld(root, camera, drop = 0) {
    root.quaternion.copy(camera.quaternion).invert(); root.position.copy(camera.position).negate().applyQuaternion(root.quaternion); root.position.y -= drop;
}

// ---------------------------------------------------------------------------- baked props
const _c = new THREE.Color(), _v = new THREE.Vector3();
/**
 * Several coloured solids as one geometry with vertex colours (one draw call). parts: [geometry, colour, Matrix4?];
 * the given geometries are disposed.
 */
export function bake(parts) {
    let count = 0; const flat = parts.map(([g, colour, m]) => { const n = g.index ? g.toNonIndexed() : g; if (n !== g) g.dispose(); if (m) n.applyMatrix4(m); count += n.attributes.position.count; return [n, colour]; });
    const pos = new Float32Array(count * 3), nor = new Float32Array(count * 3), col = new Float32Array(count * 3); let o = 0;
    for (const [g, colour] of flat) {
        if (!g.attributes.normal) g.computeVertexNormals();
        pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); const own = g.attributes.color;
        _c.set(colour || '#ffffff'); for (let i = 0, n = g.attributes.position.count; i < n; i++) { const k = (o + i) * 3; if (own) { col[k] = own.getX(i); col[k + 1] = own.getY(i); col[k + 2] = own.getZ(i); } else { col[k] = _c.r; col[k + 1] = _c.g; col[k + 2] = _c.b; } }
        o += g.attributes.position.count; g.dispose();
    }
    const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); out.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return out;
}
export const at = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
/** a mesh that is never culled (held props sit against the camera) */
export function heldMesh(parent, geometry, material, name = '') { const m = new THREE.Mesh(geometry, material); m.name = name; m.frustumCulled = false; m.castShadow = false; parent.add(m); return m; }
/** the one material of baked props */
export const bakedMaterial = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7, ...o });

// ---------------------------------------------------------------------------- a liquid that stays level
const _q = new THREE.Quaternion(), _up = new THREE.Vector3();
/**
 * What is in a round glass or mug: the body of the drink between two level surfaces. The glass is a cone frustum in its
 * own space (inner radius r0 at height y0, r1 at y1). set(glass, a, b) draws the drink from axis height `a` to `b`
 * (fractions 0…1 of the inside), with its top surface level in the world however the glass is tilted and wherever the
 * player looks; a = 0 is the glass floor. A second one above the first is a head of foam.
 * kick(x, z) sets the surface rocking (a toast, a glass put down); it dies away by itself in update(dt).
 */
export class LevelLiquid {
    constructor({ r0, r1, y0, y1, seg = 20, color = '#d8962a', roughness = .25, opacity = 1, emissive = '#000000' }) {
        Object.assign(this, { r0, r1, y0, y1, seg });
        const nv = seg * 4 + 2, idx = [];
        this.pos = new Float32Array(nv * 3); this.nor = new Float32Array(nv * 3);
        // rings: 0 side bottom · 1 side top · 2 top cap · 3 bottom cap; then the two cap centres
        for (let i = 0; i < seg; i++) { const j = (i + 1) % seg, a = i, b = j, c = seg + i, d = seg + j;
            idx.push(a, c, b, b, c, d, nv - 2, seg * 2 + j, seg * 2 + i, nv - 1, seg * 3 + i, seg * 3 + j); }
        const g = new THREE.BufferGeometry();
        this.posAttr = new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage); this.norAttr = new THREE.BufferAttribute(this.nor, 3).setUsage(THREE.DynamicDrawUsage);
        g.setAttribute('position', this.posAttr); g.setAttribute('normal', this.norAttr); g.setIndex(idx); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1);
        this.material = new THREE.MeshStandardMaterial({ color, roughness, emissive, emissiveIntensity: .45, transparent: opacity < 1, opacity });
        this.mesh = new THREE.Mesh(g, this.material); this.mesh.frustumCulled = false; this.mesh.castShadow = false;
        this.sx = 0; this.sz = 0; this.vx = 0; this.vz = 0; this.top = 0;
    }
    kick(x, z) { if (calmMotion()) return; this.vx += x; this.vz += z; }
    update(dt) { // a damped rock of the surface (≈ 3 Hz, gone in a second)
        const k = 380, d = 7; this.vx += (-k * this.sx - d * this.vx) * dt; this.vz += (-k * this.sz - d * this.vz) * dt; this.sx += this.vx * dt; this.sz += this.vz * dt;
    }
    /** the tilt (rad) at which a drink at fraction `level` reaches the rim */
    pourTilt(level) { return Math.atan2((1 - clamp01(level)) * (this.y1 - this.y0), (this.r0 + this.r1) / 2); }
    set(glass, a, b) {
        const { r0, r1, y0, y1, seg, pos: P, nor: N } = this, H = y1 - y0;
        this.mesh.visible = b > a + .004 && b > .004; if (!this.mesh.visible) return;
        // world up in the glass's own space, rocked by the slosh
        glass.getWorldQuaternion(_q).invert(); _up.set(this.sx, 1, this.sz).normalize().applyQuaternion(_q);
        const uy = Math.max(.12, _up.y), gx = _up.x / uy, gz = _up.z / uy; // surface slope: y = h − gx·x − gz·z
        const ha = y0 + H * clamp01(a), hb = y0 + H * clamp01(b), nv = seg * 4 + 2; let sum = 0;
        for (let i = 0; i < seg; i++) {
            const an = i / seg * TAU, cx = Math.cos(an), cz = Math.sin(an);
            const rb = r0 + (r1 - r0) * clamp01(b), yt = Math.max(y0, Math.min(y1, hb - (gx * cx + gz * cz) * rb));
            const ra = r0 + (r1 - r0) * clamp01(a), yb = a <= 0 ? y0 : Math.max(y0, Math.min(yt, ha - (gx * cx + gz * cz) * ra));
            const rt = r0 + (r1 - r0) * (yt - y0) / H, rl = r0 + (r1 - r0) * (yb - y0) / H; sum += yt;
            let o = i * 3; P[o] = cx * rl; P[o + 1] = yb; P[o + 2] = cz * rl; N[o] = cx; N[o + 1] = 0; N[o + 2] = cz;
            o = (seg + i) * 3; P[o] = cx * rt; P[o + 1] = yt; P[o + 2] = cz * rt; N[o] = cx; N[o + 1] = 0; N[o + 2] = cz;
            o = (seg * 2 + i) * 3; P[o] = cx * rt; P[o + 1] = yt; P[o + 2] = cz * rt; N[o] = _up.x; N[o + 1] = _up.y; N[o + 2] = _up.z;
            o = (seg * 3 + i) * 3; P[o] = cx * rl; P[o + 1] = yb; P[o + 2] = cz * rl; N[o] = -_up.x; N[o + 1] = -_up.y; N[o + 2] = -_up.z;
        }
        let o = (nv - 2) * 3; P[o] = 0; P[o + 1] = this.top = sum / seg; P[o + 2] = 0; N[o] = _up.x; N[o + 1] = _up.y; N[o + 2] = _up.z;
        o = (nv - 1) * 3; P[o] = 0; P[o + 1] = a <= 0 ? y0 : Math.max(y0, Math.min(this.top, ha)); P[o + 2] = 0; N[o] = -_up.x; N[o + 1] = -_up.y; N[o + 2] = -_up.z;
        this.posAttr.needsUpdate = true; this.norAttr.needsUpdate = true;
    }
}
/**
 * Foam left on the inside of a glass where the head stood: `rings` broken bands down the wall. show(level) draws the
 * bands above the drink's present level (fraction 0…1); the first sip leaves the first band.
 */
export function foamLacing(parent, { r0, r1, y0, y1, rings = 3, color = '#fbf6e8' }) {
    const mat = new THREE.MeshStandardMaterial({ color, roughness: .9, side: THREE.DoubleSide, transparent: true, opacity: .8, depthWrite: false }), meshes = [], heights = [];
    for (let k = 0; k < rings; k++) {
        const f = .86 - k * (.72 / rings), y = y0 + (y1 - y0) * f, r = (r0 + (r1 - r0) * f) - .0012, parts = []; heights.push(f);
        for (let a = 0; a < 3; a++) parts.push([new THREE.CylinderGeometry(r, r - .0006, .006 + ((k + a) % 3) * .003, 8, 1, true, k * 1.3 + a * 2.2, .9 + ((k * 7 + a * 3) % 5) * .22), color, at(0, y - a * .004, 0)]);
        const m = heldMesh(parent, bake(parts), mat, 'foam-lacing'); m.visible = false; m.renderOrder = 2; meshes.push(m);
    }
    return { meshes, show(level) { for (let k = 0; k < rings; k++) meshes[k].visible = level < heights[k] - .1; }, hide() { for (const m of meshes) m.visible = false; } };
}

/** a halbă, the half-litre dimpled mug of a Romanian beer hall: its inside, how full it is served, where its rim is and where the right hand goes through its handle (makeHeldHands.hold) */
export const HALBA = { inside: { r0: .058, r1: .0645, y0: .03, y1: .183 }, full: .8, head: .17, rim: .185, r: .066, grip: { x: .135, y: .1, r: .012, turn: .45 } };
/**
 * The halbă with its beer: fill(level, head) draws beer up to `level` (0…1 of the inside) under `head` of foam, both
 * level in the world; lacing.show(level) leaves the foam rings above it. 5 draw calls at most.
 */
export function halbaProp() {
    const group = new THREE.Group(); group.name = 'halba';
    const wall = heldMesh(group, new THREE.CylinderGeometry(.068, .062, .17, 20, 1, true), new THREE.MeshStandardMaterial({ color: '#d3e8ec', transparent: true, opacity: .2, roughness: .1, side: THREE.DoubleSide, depthWrite: false }), 'halba-glass'); wall.position.y = .1; wall.renderOrder = 3;
    heldMesh(group, bake([[new THREE.CylinderGeometry(.062, .062, .016, 20), '#c4dbe0', at(0, .022, 0)], [new THREE.CylinderGeometry(.011, .011, .085, 8), '#d3e7ea', at(.092, .145, 0, 0, 0, Math.PI / 2)],
        [new THREE.CylinderGeometry(.011, .011, .085, 8), '#d3e7ea', at(.092, .055, 0, 0, 0, Math.PI / 2)], [new THREE.CylinderGeometry(.012, .012, .1, 8), '#d3e7ea', at(.135, .1, 0)]]), bakedMaterial({ roughness: .3 }), 'halba-foot-and-handle');
    const beer = new LevelLiquid({ ...HALBA.inside, color: '#c9790c', emissive: '#7a3c00' }), foam = new LevelLiquid({ ...HALBA.inside, color: '#fbf6e8', roughness: .9 }); group.add(beer.mesh, foam.mesh);
    const lacing = foamLacing(group, HALBA.inside);
    return { group, beer, foam, lacing,
        update(dt) { beer.update(dt); foam.sx = beer.sx; foam.sz = beer.sz; },
        fill(level, head) { beer.set(group, 0, level); foam.set(group, level, level + head); } };
}

// ---------------------------------------------------------------------------- steam
/**
 * Steam off a hot drink: `count` soft puffs that rise from a point, swell and thin out. update(dt, x, y, z, heat, blow):
 * (x, y, z) the drink's surface in the parent's space, heat 0…1 how much comes off, blow 0…1 a breath from the camera
 * that pushes the puffs away over the far rim and tears them thin.
 */
export function makeSteam(parent, { count = 6, size = .013, color = '#ffffff' } = {}) {
    // one soft round puff, drawn as a sprite that always faces the eye
    const cv = document.createElement('canvas'); cv.width = cv.height = 32; const c2 = cv.getContext('2d'), gr = c2.createRadialGradient(16, 16, 0, 16, 16, 16);
    gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(.45, 'rgba(255,255,255,.38)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c2.fillStyle = gr; c2.fillRect(0, 0, 32, 32);
    const map = new THREE.CanvasTexture(cv), puffs = [];
    for (let i = 0; i < count; i++) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map, color, transparent: true, opacity: 0, depthWrite: false })); m.frustumCulled = false; m.visible = false; m.renderOrder = 4; parent.add(m);
        puffs.push({ m, age: i / count, life: 1, vx: 0, vy: 0, vz: 0, seed: i * 2.4 }); }
    let clock = 0;
    return { puffs,
        update(dt, x, y, z, heat, blow = 0) {
            clock += dt;
            for (const p of puffs) {
                const fresh = !p.m.visible; p.age += fresh ? 0 : dt / p.life;
                if (fresh || p.age >= 1) { p.life = 1.5 - .5 * heat + (p.seed % 1) * .3; p.m.visible = true; p.vx = 0; p.vz = 0; p.vy = .045 + .05 * heat; if (!fresh) p.age = 0;
                    p.m.position.set(x + Math.sin(p.seed + clock * 3) * .012, y + p.vy * p.age * p.life, z + Math.cos(p.seed * 1.7 + clock * 2) * .012); }
                const sway = Math.sin(clock * 2.3 + p.seed) * .012;
                p.vx += (sway - p.vx) * Math.min(1, dt * 3) + (Math.sin(p.seed * 5) * .25) * blow * dt * 4; p.vz += -1.5 * blow * dt; p.vy += (blow ? -.08 * blow : .02) * dt;
                p.vx *= 1 - Math.min(1, dt * 1.5); p.vz *= 1 - Math.min(1, dt * 1.8);
                p.m.position.x += p.vx * dt; p.m.position.y += p.vy * dt; p.m.position.z += p.vz * dt;
                const k = p.age; p.m.scale.setScalar(size * 2.4 * (.8 + k * (1.8 + 1.2 * blow)));
                p.m.material.opacity = heat * .62 * Math.sin(Math.min(1, k * 4) * Math.PI / 2) * (1 - k) * (1 - .6 * blow);
            }
        },
        hide() { for (const p of puffs) { p.m.visible = false; p.m.material.opacity = 0; } },
        dispose() { map.dispose(); for (const p of puffs) { p.m.material.dispose(); p.m.removeFromParent(); } } };
}

// ---------------------------------------------------------------------------- crumbs and drips
const _i4 = new THREE.Matrix4(), _iq = new THREE.Quaternion(), _is = new THREE.Vector3(), _ie = new THREE.Euler();
/**
 * Small things that fall off food and drink: crumbs, a drop of beer foam, a drip of jam. One instanced mesh in the
 * parent's space (the camera's: they fall down the screen). burst(x, y, z, n, colour, spread, size) throws `n` of them.
 */
export function makeCrumbs(parent, { max = 14 } = {}) {
    const mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ roughness: .9 }), max);
    mesh.name = 'crumbs'; mesh.frustumCulled = false; mesh.castShadow = false; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    const P = []; for (let i = 0; i < max; i++) { P.push({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, r: 0, size: 0, t: 1, life: 1 }); mesh.setColorAt(i, _c.set('#ffffff')); }
    let next = 0, live = 0, seed = 1; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const write = () => { for (let i = 0; i < max; i++) { const p = P[i], s = p.t < p.life ? p.size : 0; _i4.compose(_v.set(p.x, p.y, p.z), _iq.setFromEuler(_ie.set(p.r, p.r * 1.7, 0)), _is.set(s, s * .7, s)); mesh.setMatrixAt(i, _i4); } mesh.instanceMatrix.needsUpdate = true; };
    write(); parent.add(mesh);
    return { mesh,
        burst(x, y, z, n = 4, colour = '#caa26a', spread = .25, size = .0035) {
            for (let k = 0; k < n; k++) { const i = next, p = P[i]; next = (next + 1) % max; p.x = x + (rnd() - .5) * .02; p.y = y; p.z = z + (rnd() - .5) * .02; p.vx = (rnd() - .5) * spread; p.vy = rnd() * spread * .6; p.vz = (rnd() - .5) * spread * .5; p.r = rnd() * 6; p.size = size * (.6 + rnd() * .8); p.t = 0; p.life = .7 + rnd() * .5;
                mesh.setColorAt(i, _c.set(colour)); }
            mesh.instanceColor.needsUpdate = true; live = 1.4;
        },
        update(dt) { if (live <= 0) return; live -= dt; for (const p of P) { if (p.t >= p.life) continue; p.t += dt; p.vy -= 2.2 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.r += dt * 9; } write(); },
        clear() { for (const p of P) p.t = p.life; live = 0; write(); } };
}

// ---------------------------------------------------------------------------- food that is bitten
/**
 * A grilled roll (a mic) along +y from its speared end at 0 to its free end at `len`: rounded where whole; where bitten
 * (`bitten`: the length left) it ends in a scalloped, hollowed face that shows the inside. Vertex colours.
 */
export function rollGeometry({ r = .0135, len = .085, bitten = 0, skin = '#6b3f24', char = '#33190d', inside = '#b98667', seg = 12 }) {
    const L = bitten || len, rings = [], S = new THREE.Color(skin), C = new THREE.Color(char), I = new THREE.Color(inside);
    // rounded near end
    for (const a of [.35, .75, 1.15]) rings.push([r - r * Math.cos(a), r * Math.sin(a), S, 0]);
    const end = bitten ? L : L - r, n = Math.max(2, Math.round((end - r) / .005));
    for (let k = 0; k <= n; k++) { const y = r + (end - r) * k / n, band = Math.abs(((y / len * 4) % 1) - .5) < .11; rings.push([y, r * (1 + .03 * Math.sin(y * 300)), band ? C : S, 0]); }
    if (bitten) { rings.push([L, r * .97, I, 1], [L - r * .22, r * .62, I, .6], [L - r * .38, r * .2, I, .2]); } // (the bite: a hollowed face, its edge scalloped)
    else for (const a of [1.15, .75, .35]) rings.push([L - r + r * Math.cos(a), r * Math.sin(a), S, 0]);
    const pos = [], col = [], idx = [];
    rings.forEach(([y, rr, c, scallop]) => { for (let i = 0; i < seg; i++) { const a = i / seg * TAU, tooth = scallop ? (Math.abs(Math.sin(a * 2 + .6)) - .5) * r * .34 * scallop : 0; pos.push(Math.cos(a) * rr, y + tooth, Math.sin(a) * rr); col.push(c.r, c.g, c.b); } });
    const tipA = pos.length / 3; pos.push(0, 0, 0); col.push(S.r, S.g, S.b); const tipB = tipA + 1; pos.push(0, bitten ? L - r * .42 : L, 0); const cb = bitten ? I : S; col.push(cb.r, cb.g, cb.b);
    for (let k = 0; k < rings.length - 1; k++) for (let i = 0; i < seg; i++) { const a = k * seg + i, b = k * seg + (i + 1) % seg; idx.push(a, a + seg, b, b, a + seg, b + seg); }
    for (let i = 0; i < seg; i++) { idx.push(tipA, i, (i + 1) % seg); const o = (rings.length - 1) * seg; idx.push(tipB, o + (i + 1) % seg, o + i); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    return g;
}
/**
 * A slice of bread lying flat (x, z; thickness along y, centred): the outline of a loaf's cross-section, crust round the
 * edge and crumb on the faces. `bites`: [{ at, width, depth }] pieces torn out of the outline (angle rad, rad, 0…1 of
 * the radius), each with a ragged edge that shows the crumb.
 */
export function sliceGeometry({ w = .078, d = .062, t = .013, bites = [], crumb = '#ecdcb4', crust = '#a8713a', seg = 44 }) {
    const K = new THREE.Color(crumb), R = new THREE.Color(crust), pos = [], col = [], idx = [], ring = [];
    for (let i = 0; i < seg; i++) {
        const a = i / seg * TAU, c = Math.cos(a), s = Math.sin(a); let rad = 1 / Math.pow(Math.pow(Math.abs(c), 3.2) + Math.pow(Math.abs(s), 3.2), 1 / 3.2), torn = 0;
        if (s < 0) rad *= 1 + .1 * Math.sin(a * 2) ** 2; // (the domed top of the loaf)
        for (const b of bites) { const da = Math.atan2(Math.sin(a - b.at), Math.cos(a - b.at)), q = 1 - Math.abs(da) / (b.width / 2); if (q > 0) { const cut = b.depth * Math.sqrt(q) * (1 + .09 * Math.sin(a * 23) + .06 * Math.sin(a * 41)); if (cut > torn) torn = cut; } }
        ring.push([c * rad * (1 - torn) * w / 2, s * rad * (1 - torn) * d / 2, torn > .02]);
    }
    const push = (x, y, z, c) => { pos.push(x, y, z); col.push(c.r, c.g, c.b); return pos.length / 3 - 1; };
    let cx = 0, cz = 0; for (const [x, z] of ring) { cx += x / seg; cz += z / seg; }
    for (const side of [1, -1]) { const centre = push(cx, side * t / 2, cz, K), first = pos.length / 3; for (const [x, z] of ring) push(x, side * t / 2, z, K);
        for (let i = 0; i < seg; i++) { const a = first + i, b = first + (i + 1) % seg; if (side > 0) idx.push(centre, b, a); else idx.push(centre, a, b); } }
    const edge = pos.length / 3; for (const [x, z, torn] of ring) { push(x, t / 2, z, torn ? K : R); push(x, -t / 2, z, torn ? K : R); }
    for (let i = 0; i < seg; i++) { const a = edge + i * 2, b = edge + ((i + 1) % seg) * 2; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    return g;
}
/** a table fork along +y: handle from −0.1, four tines to +0.085 (their tips); one baked geometry */
export function forkGeometry(metal = '#c9ced2') {
    const parts = [[new THREE.BoxGeometry(.011, .1, .0028), metal, at(0, -.05, 0)], [new THREE.BoxGeometry(.006, .034, .0026), metal, at(0, .015, 0)], [new THREE.BoxGeometry(.021, .014, .0024), metal, at(0, .037, 0)]];
    for (let i = 0; i < 4; i++) parts.push([new THREE.BoxGeometry(.0028, .043, .002), metal, at(-.0091 + i * .00607, .0635, 0)]);
    return bake(parts);
}
