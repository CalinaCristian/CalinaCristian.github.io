// The guiding path of a visit: one line on the ground from the player to the one marked destination (a place picked on
// the map or from its list, or the next stop of the guided tour), a beacon at the destination, a chip with the distance
// that waits at the edge of the screen while the destination is out of view, and the same line on the map.
// The route is guide-route.js (the player's own walkability; planned in slices, followed without planning again until
// the player strays). Two draw calls: the ribbon and the beacon. Nothing is allocated per frame.
// A running activity may give the destination itself (`session.activityGoal`): `route(from)` is then the line (a mapped
// footway over signalled crossings is not a shortest walk), `colour` and `flow` say whether to walk it now (the
// chevrons stand still in the stop colour while the signal says wait).
import * as THREE from '../../vendor/three.module.min.js';
import { withMovingBodies } from './tour.js';
import { RouteTrack, planGuideRoute, routeOpenAhead, noRouteText, sameFloorTolerance, STRAY_M } from './guide-route.js';

/** blue: the player's own pick; gold: the guided tour's next stop (the map's legend says the same) */
export const GUIDE_COLOURS = { pick: '#38bdf8', tour: '#fbbf24' };
const MAX_SAMPLES = 2048, STEP_M = 0.5, HALF_M = 0.36, LIFT_M = 0.07, BEAM_M = 14, RIDE_RADIUS_M = 0.5;

const RIBBON_VERT = `
attribute vec2 aRoute;
varying vec2 vRoute; varying float vDist;
void main() {
    vRoute = aRoute;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vDist = -mv.z;
    gl_Position = projectionMatrix * mv;
}`;
// chevrons flowing toward the destination over a soft band with a dark rim (readable on pale paving and at night)
const RIBBON_FRAG = `
uniform vec3 uColor; uniform float uFlow; uniform float uStart; uniform float uOpacity;
varying vec2 vRoute; varying float vDist;
void main() {
    float s = vRoute.x, u = abs(vRoute.y);
    if (s < uStart) discard;
    float near = smoothstep(1.4, 4.0, s - uStart);
    float f = fract((s + u * 0.42 - uFlow * 1.3) / 1.7);
    float chev = smoothstep(0.0, 0.07, f) * (1.0 - smoothstep(0.43, 0.5, f));
    chev = mix(chev, 0.5, smoothstep(35.0, 80.0, vDist));
    float rim = smoothstep(0.74, 0.86, u), soft = 1.0 - smoothstep(0.92, 1.0, u);
    vec3 col = mix(uColor * 0.42, mix(uColor, vec3(1.0), 0.55 * (1.0 - u)), chev);
    col = mix(col, vec3(0.02, 0.04, 0.07), rim);
    float a = max(mix(0.8, 0.98, chev), rim * 0.9) * soft * near * uOpacity;
    if (a < 0.01) discard;
    gl_FragColor = vec4(col, a);
    #include <colorspace_fragment>
}`;
const BEACON_VERT = `
attribute float aKind;
varying vec2 vUv; varying float vKind;
void main() { vUv = uv; vKind = aKind; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
// aKind 0: the ring on the ground (two rings pulsing outward); 1: the column of light above it
const BEACON_FRAG = `
uniform vec3 uColor; uniform float uTime; uniform float uOpacity;
varying vec2 vUv; varying float vKind;
void main() {
    float a;
    if (vKind < 0.5) {
        float r = length(vUv * 2.0 - 1.0);
        float ring = smoothstep(0.62, 0.7, r) * (1.0 - smoothstep(0.8, 0.9, r));
        float wave = fract(r * 1.4 - uTime * 0.6);
        a = max(ring, (1.0 - smoothstep(0.0, 0.62, r)) * 0.22 + smoothstep(0.75, 1.0, wave) * 0.35 * (1.0 - smoothstep(0.3, 0.62, r)));
    } else {
        float x = abs(vUv.x * 2.0 - 1.0);
        a = pow(1.0 - x, 1.6) * pow(1.0 - vUv.y, 1.3) * (0.62 + 0.12 * sin(uTime * 3.0 - vUv.y * 9.0));
    }
    a *= uOpacity;
    if (a < 0.01) discard;
    gl_FragColor = vec4(mix(uColor, vec3(1.0), 0.25), a);
    #include <colorspace_fragment>
}`;
const CSS = `
#spot-ui .sp-guide{position:absolute;left:0;top:0;display:none;align-items:center;gap:5px;padding:4px 9px 4px 6px;border-radius:999px;background:rgba(15,18,22,.78);border:2px solid var(--sp-guide,#38bdf8);color:#fff;font:700 13px/1.2 system-ui,sans-serif;white-space:nowrap;pointer-events:none;will-change:transform;box-shadow:0 3px 12px rgba(0,0,0,.4)}
#spot-ui .sp-guide i{display:inline-block;width:16px;height:16px;font-style:normal;color:var(--sp-guide,#38bdf8);text-align:center;line-height:16px}
#spot-ui .sp-guide small{font:600 11px system-ui,sans-serif;opacity:.85;max-width:150px;overflow:hidden;text-overflow:ellipsis}
#spot-ui.sp-participating:not(.sp-riding) .sp-guide,body.photo-mode #spot-ui .sp-guide{display:none!important}
@media(max-width:600px){#spot-ui .sp-guide small{display:none}}
`;

export class GuidePath {
    constructor(session) {
        this.session = session; this.track = new RouteTrack(); this.goal = null; this.state = 'off'; this.reason = ''; this.plan = null;
        this.kind = 'pick'; this.t = 0; this.checkT = 0; this.replanT = 0; this.failed = { x: 0, z: 0, y: 0, t: 0 }; this.riding = false; this.planY = 0; this.distance = 0;
        this._v = new THREE.Vector3(); this._a = [0, 0]; this._chip = { m: NaN, goal: null, state: '', x: NaN, y: NaN, rot: NaN, shown: false, half: 0 };
        // ---- the ribbon: two vertices per sample of the line, filled again only when a new route arrives
        const geo = new THREE.BufferGeometry(), index = new Uint16Array((MAX_SAMPLES - 1) * 6);
        for (let i = 0; i < MAX_SAMPLES - 1; i++) index.set([i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2], i * 6);
        this._pos = new THREE.BufferAttribute(new Float32Array(MAX_SAMPLES * 6), 3); this._route = new THREE.BufferAttribute(new Float32Array(MAX_SAMPLES * 4), 2);
        this._pos.setUsage(THREE.DynamicDrawUsage); this._route.setUsage(THREE.DynamicDrawUsage);
        geo.setAttribute('position', this._pos); geo.setAttribute('aRoute', this._route); geo.setIndex(new THREE.BufferAttribute(index, 1)); geo.setDrawRange(0, 0);
        const flat = { transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false };
        this.ribbonMaterial = new THREE.ShaderMaterial({ ...flat, vertexShader: RIBBON_VERT, fragmentShader: RIBBON_FRAG, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
            uniforms: { uColor: { value: new THREE.Color(GUIDE_COLOURS.pick) }, uTime: { value: 0 }, uFlow: { value: 0 }, uStart: { value: 0 }, uOpacity: { value: 1 } } });
        this.ribbon = new THREE.Mesh(geo, this.ribbonMaterial);
        // ---- the beacon: a ring on the ground and two crossed sheets of light, one mesh
        const bg = new THREE.BufferGeometry(), P = [], UV = [], K = [], quad = (pts, kind) => { for (const i of [0, 1, 2, 0, 2, 3]) { P.push(...pts[i]); UV.push(i === 1 || i === 2 ? 1 : 0, i >= 2 ? 1 : 0); K.push(kind); } };
        quad([[-1, 0, -1], [1, 0, -1], [1, 0, 1], [-1, 0, 1]], 0);
        quad([[-0.45, 0, 0], [0.45, 0, 0], [0.45, BEAM_M, 0], [-0.45, BEAM_M, 0]], 1); quad([[0, 0, -0.45], [0, 0, 0.45], [0, BEAM_M, 0.45], [0, BEAM_M, -0.45]], 1);
        bg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); bg.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); bg.setAttribute('aKind', new THREE.Float32BufferAttribute(K, 1));
        this.beaconMaterial = new THREE.ShaderMaterial({ ...flat, vertexShader: BEACON_VERT, fragmentShader: BEACON_FRAG, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
            uniforms: { uColor: { value: new THREE.Color(GUIDE_COLOURS.pick) }, uTime: this.ribbonMaterial.uniforms.uTime, uOpacity: { value: 1 } } });
        this.beacon = new THREE.Mesh(bg, this.beaconMaterial);
        for (const [m, name] of [[this.ribbon, 'guide-path'], [this.beacon, 'guide-path-beacon']]) { m.name = name; m.visible = false; m.frustumCulled = false; m.renderOrder = 6; m.userData.noAudit = true; m.userData.noFloor = true; m.matrixAutoUpdate = name !== 'guide-path'; session.spot.scene.add(m); }
        // ---- the chip
        if (typeof document !== 'undefined' && session.ui?.el) {
            if (!document.getElementById('spot-guide-css')) { const st = document.createElement('style'); st.id = 'spot-guide-css'; st.textContent = CSS; document.head.appendChild(st); }
            const el = this.el = document.createElement('div'); el.className = 'sp-guide'; el.innerHTML = '<i>▲</i><b></b><small></small>'; el.setAttribute('aria-hidden', 'true');
            session.ui.el.appendChild(el); this._arrow = el.firstChild; this._dist = el.children[1]; this._label = el.children[2];
        }
    }
    /** routed | planning | none | arrived | off */
    get shown() { return this.state === 'routed' && this.track.n > 1; }
    get colour() { return GUIDE_COLOURS[this.kind]; }
    /** metres left: along the route when there is one, as the crow flies otherwise */
    get remaining() { return this.shown ? this.track.remaining : this.distance; }
    statusText() {
        return this.state === 'arrived' ? 'Arrived' : this.state === 'planning' ? 'Finding a walking route…' : this.state === 'routed' ? `Follow the ${this.kind === 'tour' ? 'gold' : 'blue'} line` : this.state === 'none' ? noRouteText(this.reason) : '';
    }
    _ground(p) {
        const g = this.session._navigationGround(p.x, p.z, p.y);
        if (!this.session.riding) return g;
        const view = Object.create(g); view.walkRadius = RIDE_RADIUS_M; return view;
    }
    /** the static colliders plus whoever stands still between here and the destination (null: nobody does) */
    _standing(p) {
        const s = this.session, g = this.goal, x = (p.x + g.x) / 2, z = (p.z + g.z) / 2, range = Math.hypot(g.x - p.x, g.z - p.z) / 2 + 40;
        const still = [...(s.spot.crowd?.obstacles(x, z, range) || []), ...(s.spot.ctx.extras.obstacles?.() || [])].filter((o) => !((o.ped?.speed ?? o.speed ?? 0) > 0.1));
        return still.length ? withMovingBodies(s.spot.colliders, still) : null;
    }
    /** somebody (a person, a car) has stopped on the next metres of the line: the route goes round them */
    _stoodOn(c) {
        if (this._through) return false; // (the only way is past them)
        const s = this.session, T = this.track, q = this._a, crowd = s.spot.crowd?.obstacles(c.x, c.z, 14), cars = s.spot.ctx.extras.obstacles?.();
        for (const list of [crowd, cars]) if (list) for (const o of list) {
            if ((o.ped?.speed ?? o.speed ?? 0) > 0.1 || Math.abs((o.y ?? c.y) - c.y) > 1.7) continue;
            const reach = Math.hypot(o.width, o.length) / 2 + 0.9;
            if (Math.hypot(o.x - c.x, o.z - c.z) < reach || Math.hypot(o.x - c.x, o.z - c.z) > 12 + reach) continue; // (beside the player: stepped round, not planned round)
            for (let d = 1.5; d <= 10 && T.s + d <= T.length; d += 0.5) {
                T.pointAt(T.s + d, q); const dx = q[0] - o.x, dz = q[1] - o.z;
                if (Math.abs(dx * o.fx + dz * o.fz) < o.length / 2 + 0.34 && Math.abs(dz * o.fx - dx * o.fz) < o.width / 2 + 0.34) return true;
            }
        }
        return false;
    }
    _start(now = false) {
        const s = this.session, c = s.ctl, p = this._from || (this._from = { x: 0, z: 0, y: 0 }); p.x = c.x; p.z = c.z; p.y = c.y;
        this.riding = !!s.riding; this.planY = p.y; this.ground = this._ground(p);
        // (the activity's own line: nothing to search)
        if (this.goal.route) { this._around = null; this.plan = { done: true, path: this.goal.route(p), reason: 'none' }; this.replanT = 1; return this._planned(); }
        s.ui?.el?.classList.toggle('sp-riding', this.riding); // (a ride keeps the chip: it is a vehicle, not a modal task)
        // round the people and cars that stand still (the guide, a queue, a parked car); if they close the way or the
        // place itself, the route is the one through the static world and the player steps round them
        this._around = this._standing(p);
        this.plan = planGuideRoute(this.ground, this._around || s.spot.colliders, p, this.goal, { ctx:s.spot.ctx });
        if (this.state !== 'routed') this.state = 'planning'; // (a replan keeps the old line until the new one is known)
        this.replanT = 1;
        if (now && !this.plan.done) this.plan.run(40);
        if (this.plan.done) this._planned();
    }
    _planned() {
        const plan = this.plan, c = this.session.ctl; this.plan = null;
        this._through = false;
        if (!plan.path && this._around && plan.reason !== 'far' && plan.reason !== 'level') {
            this._around = null; this._through = true; this.plan = planGuideRoute(this.ground, this.session.spot.colliders, this._from, this.goal, { ctx:this.session.spot.ctx });
            if (!this.plan.done) return; return this._planned();
        }
        if (!plan.path) { this.state = 'none'; this.reason = plan.reason; this.track.set(null); this.ribbon.visible = false; Object.assign(this.failed, { x: c.x, z: c.z, y: c.y, t: 0 }); return; }
        this.track.set(plan.path); this.track.advance(c.x, c.z, 1e9); this.state = 'routed'; this.reason = ''; this._fill();
    }
    /** the ribbon along the route: over kerbs and steps, a little above the ground */
    _fill() {
        const T = this.track, g = this.ground, pos = this._pos.array, at = this._route.array, step = Math.max(STEP_M, T.length / (MAX_SAMPLES - T.n - 2));
        let n = 0, y = this.planY;
        const put = (x, z, dx, dz, s, wide) => {
            if (n >= MAX_SAMPLES) return;
            let top = -Infinity;
            for (const k of [0, -0.22, 0.22]) { const h = g.groundAt(x + dx * k, z + dz * k, y + 0.6); if (Number.isFinite(h) && Math.abs(h - y) < 1.2 && h > top) top = h; }
            if (top > -Infinity) y = top;
            const nx = -dz * HALF_M * wide, nz = dx * HALF_M * wide, i = n * 6, j = n * 4;
            pos[i] = x + nx; pos[i + 1] = y + LIFT_M; pos[i + 2] = z + nz; pos[i + 3] = x - nx; pos[i + 4] = y + LIFT_M; pos[i + 5] = z - nz;
            at[j] = s; at[j + 1] = -1; at[j + 2] = s; at[j + 3] = 1; n++;
        };
        for (let i = 0; i < T.n - 1; i++) {
            const ax = T.x[i], az = T.z[i], L = T.at[i + 1] - T.at[i]; if (L < 1e-6) continue;
            const dx = (T.x[i + 1] - ax) / L, dz = (T.z[i + 1] - az) / L, count = Math.max(1, Math.ceil(L / step));
            for (let k = i ? 1 : 0; k <= count; k++) {
                let ex = dx, ez = dz, wide = 1;
                if (k === count && i < T.n - 2) { // a corner: the mitre of the two directions
                    const L2 = T.at[i + 2] - T.at[i + 1]; if (L2 > 1e-6) { const mx = dx + (T.x[i + 2] - T.x[i + 1]) / L2, mz = dz + (T.z[i + 2] - T.z[i + 1]) / L2, m = Math.hypot(mx, mz); if (m > 0.3) { ex = mx / m; ez = mz / m; wide = Math.min(1.8, 1 / Math.max(0.3, ex * dx + ez * dz)); } }
                }
                put(ax + dx * L * k / count, az + dz * L * k / count, ex, ez, T.at[i] + L * k / count, wide);
            }
        }
        this._pos.needsUpdate = true; this._route.needsUpdate = true; this.ribbon.geometry.setDrawRange(0, Math.max(0, n - 1) * 6); this.ribbon.visible = n > 1;
    }
    /** the destination changed (or was cleared): called by the session whenever it may have */
    sync(now = false) {
        const s = this.session, goal = s.guideGoal?.() || null;
        if (goal === this.goal) return;
        this.goal = goal; this.plan = null; this.track.set(null); this.ribbon.visible = false;
        if (!goal) { this.state = 'off'; this.beacon.visible = false; this._chipShow(false); return; }
        this.kind = goal === s.waypoint ? 'pick' : 'tour'; this._tint = null; this.ribbonMaterial.uniforms.uColor.value.set(this.colour); this.beaconMaterial.uniforms.uColor.value.set(this.colour);
        if (this.el) this.el.style.setProperty('--sp-guide', this.colour);
        const y = Number.isFinite(goal.floorY) ? goal.floorY : s.spot.ground.groundAt(goal.x, goal.z, s.ctl.y);
        this.beacon.position.set(goal.x, (Number.isFinite(y) ? y : s.ctl.y) + LIFT_M, goal.z); this.beacon.scale.set(Math.max(0.9, Math.min(1.5, goal.radius ?? 1.2)), 1, Math.max(0.9, Math.min(1.5, goal.radius ?? 1.2)));
        this.state = 'planning'; this._start(now);
    }
    /** quiet: no chip (a panel, the drone); unseen: nothing drawn at all (photo mode: no line in the postcard) */
    update(dt, quiet = false, unseen = false) {
        this.sync();
        const goal = this.goal; if (!goal) return;
        const s = this.session, c = s.ctl, U = this.ribbonMaterial.uniforms; this.t += dt; U.uTime.value = this.t; U.uFlow.value += dt * (goal.flow ?? 1);
        if (goal.colour && goal.colour !== this._tint) U.uColor.value.set(this._tint = goal.colour);
        const d = this.distance = Math.hypot(goal.x - c.x, goal.z - c.z), reach = (goal.radius ?? 1.5) + 1, level = !Number.isFinite(goal.floorY) || Math.abs(c.y - goal.floorY) <= sameFloorTolerance(d);
        if (d <= reach && level) { if (this.state !== 'arrived') { this.state = 'arrived'; this.plan = null; this.ribbon.visible = false; } }
        else if (this.state === 'arrived') { if (d > reach + 2 || !level) { this.state = 'planning'; this._start(); } }
        else if (this.plan) { if (this.state === 'routed') this.track.advance(c.x, c.z); if (this.plan.run(quiet ? 14 : 4)) this._planned(); } // (more of the frame while a panel holds the game)
        else if (this.state === 'routed') {
            this.track.advance(c.x, c.z); this.replanT -= dt; this.checkT -= dt;
            let again = !!s.riding !== this.riding || Math.abs(c.y - this.planY) > 1.6 && this.track.off > 1;
            if (!again && this.replanT <= 0 && this.track.off > STRAY_M) again = true;
            if (!again && !goal.route && this.checkT <= 0) { this.checkT = 2; again = !routeOpenAhead(this.ground, s.spot.colliders, this.track) || this._stoodOn(c); }
            if (again) this._start();
        } else if (this.state === 'none') { // try again once the player has moved on, or changed level, or after a while
            const f = this.failed; f.t += dt;
            if (Math.hypot(c.x - f.x, c.z - f.z) > 6 || Math.abs(c.y - f.y) > 0.55 || f.t > 12 || !!s.riding !== this.riding) this._start();
        }
        U.uStart.value = this.track.s;
        this.ribbon.visible = this.shown && !unseen;
        this.beacon.visible = this.state !== 'arrived' && !unseen;
        this.beaconMaterial.uniforms.uOpacity.value = Math.min(1, Math.max(0.25, (d - 2) / 6));
        this._chipUpdate(quiet, d);
    }
    _chipShow(on) { if (this.el && this._chip.shown !== on) { this._chip.shown = on; this.el.style.display = on ? 'flex' : 'none'; } }
    /** the distance chip: above the beacon while it is in view, at the edge of the screen on its side otherwise */
    _chipUpdate(quiet, d) {
        if (!this.el) return;
        if (quiet || this.state === 'arrived' || this.state === 'off') return this._chipShow(false);
        const cam = this.session.camera, v = this._v, b = this.beacon.position, w = innerWidth, h = innerHeight, C = this._chip;
        v.set(b.x, b.y + (d < 30 ? 2.6 : 2.6 + Math.min(8, (d - 30) * 0.1)), b.z).project(cam);
        const behind = v.z > 1; let nx = behind ? -v.x : v.x, ny = behind ? -v.y : v.y;
        const mx = Math.min(0.42, ((C.half || 60) + 10) / w) * 2, my = Math.min(0.3, 80 / h) * 2, off = behind || Math.abs(nx) > 1 - mx || Math.abs(ny) > 1 - my;
        let rot = 180; // (in view: the arrow points down at the place)
        if (off) { // onto the edge of the screen, on the destination's side (straight behind: the bottom edge)
            const k = Math.max(Math.abs(nx) / (1 - mx), Math.abs(ny) / (1 - my));
            if (k < 1e-4) { nx = 0; ny = my - 1; } else { nx /= k; ny /= k; }
            rot = Math.round(Math.atan2(nx, ny) * 180 / Math.PI / 5) * 5;
        }
        else if (d < 7) return this._chipShow(false); // (standing in front of it)
        const x = Math.round((nx + 1) / 2 * w), y = Math.round((1 - ny) / 2 * h), m = this.state === 'planning' ? -1 : Math.round(this.remaining);
        if (C.x !== x || C.y !== y) { C.x = x; C.y = y; this.el.style.transform = `translate(${x}px,${y}px) translate(-50%,${off ? '-50%' : '-100%'})`; }
        if (C.rot !== rot) { C.rot = rot; this._arrow.style.transform = `rotate(${rot}deg)`; }
        // (written, and measured, only when it reads differently: the half width keeps the chip whole at the screen's edge)
        const changed = C.m !== m || C.goal !== this.goal || C.state !== this.state;
        if (changed) { C.m = m; C.goal = this.goal; C.state = this.state; this._dist.textContent = m < 0 ? '…' : m >= 1000 ? (m / 1000).toFixed(1) + ' km' : m + ' m'; this._label.textContent = this.state === 'none' ? 'no walking route' : goal_label(this.goal); }
        this._chipShow(true);
        if (changed) C.half = this.el.offsetWidth / 2;
    }
    dispose() {
        for (const m of [this.ribbon, this.beacon]) { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); }
        this.el?.remove(); this.goal = null; this.state = 'off';
    }
}
function goal_label(goal) { return String(goal?.short || goal?.label || '').slice(0, 28); }
