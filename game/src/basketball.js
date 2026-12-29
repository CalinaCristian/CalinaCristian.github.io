// A small on-foot challenge at Rosetti's authored hoops. All simulation stays in
// the landmark's metre coordinates; only visual/input poses cross its transform.
import * as THREE from '../vendor/three.module.min.js';
import { makeBall, ballOffset, cupBasketball } from './basketball-grip.js';

export const BASKETBALL_RADIUS = 0.12, THROW_SPEED = 8.2, BASKETBALL_STEP = 1 / 240;
const LOB_ANGLE = 0.4;
const R = BASKETBALL_RADIUS, STEP = BASKETBALL_STEP;
const AIR_DRAG = Math.exp(-0.06 * STEP), FLOOR_DRAG = Math.exp(-2.4 * STEP);
const copy = p => ({ x: p.x, y: p.y, z: p.z });
const lerp = (a, b, t) => a + (b - a) * t;
const inPolygon = (x, z, poly) => {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const a = poly[i], b = poly[j];
        if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
    }
    return inside;
};

/** Fixed-step integrator shared by actual throws and the visible prediction. */
export class BasketballPhysics {
    constructor(court, onBasket = () => {}) {
        this.court = court; this.onBasket = onBasket; this.baskets = 0; this.reset();
    }
    reset() {
        const c = this.court.center;
        this.pos = { x: c[0], y: c[1] + R, z: c[2] }; this.vel = { x: 0, y: 0, z: 0 };
        this.eligible = false; this.entries = new Set(); this.accumulator = 0; this.age = 0;
    }
    launch(pos, direction, speed = THROW_SPEED, eligible = true) {
        this.pos = copy(pos); const l = Math.hypot(direction.x, direction.y, direction.z) || 1;
        this.vel = { x: direction.x / l * speed, y: direction.y / l * speed, z: direction.z / l * speed };
        this.eligible = eligible; this.entries.clear(); this.accumulator = 0; this.age = 0;
    }
    update(dt) {
        if (!(dt > 0) || !Number.isFinite(dt)) return;
        this.accumulator += Math.min(dt, 1);
        while (this.accumulator + 1e-10 >= STEP) { this.step(); this.accumulator -= STEP; }
    }
    step() {
        const p = this.pos, v = this.vel, before = this.before ||= {};
        before.x = p.x; before.y = p.y; before.z = p.z;
        p.x += v.x * STEP; p.y += (v.y - 9.81 * STEP / 2) * STEP; p.z += v.z * STEP;
        v.y -= 9.81 * STEP; this.age += STEP;
        let impact = false;
        const floor = this.court.floors?.find(c => inPolygon(p.x, p.z, c.polygon))?.center[1] ?? this.court.center[1];
        if (p.y < floor + R) {
            impact = v.y < -0.7;
            p.y = floor + R; v.y = impact ? -v.y * 0.65 : 0;
            v.x *= FLOOR_DRAG; v.z *= FLOOR_DRAG;
            this.entries.clear();
        }
        for (let i = 0; i < this.court.hoops.length; i++) {
            const h = this.court.hoops[i];
            if (this.board(before, h)) impact = true;
            if (this.rim(h)) impact = true;
            if (this.eligible) this.score(before, h, i);
        }
        v.x *= AIR_DRAG; v.z *= AIR_DRAG;
        return impact;
    }
    board(before, h) {
        const p = this.pos, v = this.vel, [nx, nz] = h.normal, [bx, by, bz] = h.board;
        const depth = (p.x - bx) * nx + (p.z - bz) * nz, half = h.thickness / 2;
        const start = (before.x - bx) * nx + (before.z - bz) * nz;
        const side = start >= 0 ? 1 : -1, reach = half + R;
        if (depth * side >= reach) return false;
        // Sweep the broad faces for fast approaches, then use the nearest
        // point on the finite board so a graze on its top or side rebounds
        // off that edge, and the empty space beyond a corner stays clear.
        if (start * side >= reach) {
            const t = (side * reach - start) / (depth - start);
            const x = lerp(before.x, p.x, t), z = lerp(before.z, p.z, t), y = lerp(before.y, p.y, t);
            if (Math.abs(-(x - bx) * nz + (z - bz) * nx) <= h.width / 2 && Math.abs(y - by) <= h.height / 2) {
                const vn = v.x * nx + v.z * nz, push = (side * reach - depth) * 1.72;
                p.x += nx * push; p.z += nz * push;
                v.x -= 1.72 * vn * nx; v.z -= 1.72 * vn * nz;
                return true;
            }
        }
        if (Math.abs(depth) > reach || Math.abs(p.y - by) > h.height / 2 + R) return false;
        const u = -(p.x - bx) * nz + (p.z - bz) * nx;
        const du = u - Math.max(-h.width / 2, Math.min(h.width / 2, u));
        const dy = p.y - by - Math.max(-h.height / 2, Math.min(h.height / 2, p.y - by));
        const dn = depth - Math.max(-half, Math.min(half, depth));
        const d = Math.hypot(du, dy, dn);
        if (d >= R) return false;
        const x = d ? (dn * nx - du * nz) / d : side * nx;
        const y = d ? dy / d : 0, z = d ? (dn * nz + du * nx) / d : side * nz;
        const push = d ? R - d : R + half - depth * side;
        p.x += x * push; p.y += y * push; p.z += z * push;
        const vn = v.x * x + v.y * y + v.z * z;
        if (vn < 0) { v.x -= 1.72 * vn * x; v.y -= 1.72 * vn * y; v.z -= 1.72 * vn * z; }
        return true;
    }
    rim(h) {
        const p = this.pos, v = this.vel, [x, y, z] = h.rim;
        if (Math.abs(p.y - y) >= R + h.wire || Math.abs(p.x - x) >= h.radius + R + h.wire) return false;
        const dx = p.x - x, dz = p.z - z, radial = Math.hypot(dx, dz);
        if (radial < 1e-9) return false;
        const qx = x + dx / radial * h.radius, qz = z + dz / radial * h.radius;
        const rx = p.x - qx, ry = p.y - y, rz = p.z - qz, d = Math.hypot(rx, ry, rz), reach = R + h.wire;
        if (d >= reach || d < 1e-9) return false;
        const nx = rx / d, ny = ry / d, nz = rz / d, vn = v.x * nx + v.y * ny + v.z * nz;
        p.x = qx + nx * reach; p.y = y + ny * reach; p.z = qz + nz * reach;
        if (vn < 0) { v.x -= 1.65 * vn * nx; v.y -= 1.65 * vn * ny; v.z -= 1.65 * vn * nz; }
        return true;
    }
    score(before, h, i) {
        const p = this.pos, top = h.rim[1] + R, bottom = h.rim[1] - R;
        if (p.y >= top) { this.entries.delete(i); return; }
        if (before.y < top && !this.entries.has(i)) return;
        // Only the sphere's slice at the rim plane occupies the opening. The
        // slice grows to the full radius as the centre crosses, then shrinks;
        // requiring a full-radius cylinder here rejected ordinary angled shots.
        const clear = t => {
            const dy = lerp(before.y, p.y, t) - h.rim[1], slice = Math.sqrt(Math.max(0, R * R - dy * dy));
            return Math.hypot(lerp(before.x, p.x, t) - h.rim[0], lerp(before.z, p.z, t) - h.rim[2]) + slice <= h.radius - h.wire + 1e-8;
        };
        // A brush against the wire can deflect the ball into the basket.
        // Follow the corrected sphere until it leaves the opening or exits
        // through the bottom. Only a downward entry from above can start it.
        if (before.y >= top && p.y < top) {
            if (clear((top - before.y) / (p.y - before.y))) this.entries.add(i); else this.entries.delete(i);
        }
        if (this.entries.has(i) && p.y >= bottom && !clear(1)) this.entries.delete(i);
        if (this.entries.has(i) && before.y >= h.rim[1] && p.y < h.rim[1] && !clear((h.rim[1] - before.y) / (p.y - before.y))) this.entries.delete(i);
        if (this.entries.has(i) && before.y >= bottom && p.y < bottom) {
            this.entries.delete(i);
            if (clear((bottom - before.y) / (p.y - before.y))) {
                this.eligible = false; this.entries.clear(); this.baskets++; this.onBasket(i);
            }
        }
    }
    predict(pos, direction, seconds = 2.4) {
        const sim = new BasketballPhysics(this.court); sim.launch(pos, direction);
        const points = [copy(sim.pos)];
        let impact = null;
        for (let i = 0; i < seconds / STEP; i++) {
            if (sim.step() && !impact) impact = { at: points.length, point: copy(sim.pos), sampled: i % 8 === 7 };
            if (i % 8 === 7) points.push(copy(sim.pos));
        }
        return { points, baskets: sim.baskets, impact };
    }
}



export function createRosettiBasketball(game) {
    const landmark = game.world?.landmarks?.find(l => l.id === 'rosetti');
    let source = null; landmark?.mesh?.traverse(o => { if (o.userData.basketballCourt) source = o; });
    if (!source || !game.world.district) return null;
    return new RosettiBasketball(game, source);
}

export class RosettiBasketball {
    constructor(game, source) {
        this.game = game; this.source = source; this.courts = source.userData.basketballCourt.courts;
        // One ball on the existing west red court; every existing hoop can score.
        this.court = { ...this.courts.at(-1), floors: this.courts, hoops: this.courts.flatMap(c => c.hoops) };
        const corners = this.courts.flatMap(c => c.polygon);
        this.bounds = { x0: Math.min(...corners.map(p => p[0])) - 15, x1: Math.max(...corners.map(p => p[0])) + 15,
            z0: Math.min(...corners.map(p => p[1])) - 15, z1: Math.max(...corners.map(p => p[1])) + 15 };
        this.physics = new BasketballPhysics(this.court, () => {
            game.hud?.achievement?.('rosetti-basket'); game.hud?.toast?.('🏀 Basket!', 'A little practice after school.', 'intro'); game.audio?.blip?.(880, 0.15, 0.08);
            this.feedback = 2;
        });
        this.mesh = makeBall(R); game.scene.add(this.mesh);
        const geometry = new THREE.BufferGeometry(); geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3 * 74), 3));
        const dotCanvas = document.createElement('canvas'); dotCanvas.width = dotCanvas.height = 16;
        const dotContext = dotCanvas.getContext('2d'); dotContext.fillStyle = 'white'; dotContext.beginPath(); dotContext.arc(8, 8, 7, 0, Math.PI * 2); dotContext.fill();
        this.arc = new THREE.Points(geometry, new THREE.PointsMaterial({ color: '#21d9ff', size: 0.025, map: new THREE.CanvasTexture(dotCanvas), alphaTest: 0.5, depthWrite: false, fog: false, toneMapped: false }));
        this.arc.name = 'basketball-throw-preview'; this.arc.frustumCulled = false; this.arc.userData.noAudit = true; game.scene.add(this.arc); this.arc.visible = false;
        this.offset = new THREE.Vector3();
        this.spin = new THREE.Vector3();
        this.carryPose = (hands, fig, eyeY, pitch, run, angle) => {
            ballOffset(this.offset, pitch, run, angle);
            if (this.held || this.recoil > 0) cupBasketball(hands, fig, eyeY, this.offset, R, this.held ? 0 : 1 - this.recoil / 0.24);
        };
        this.ui = document.createElement('div'); this.ui.id = 'basketball-controls'; this.ui.hidden = true;
        this.ui.innerHTML = '<span class="basketball-help"></span><div><button type="button" data-basketball="use">🏀 Pick up</button><button type="button" data-basketball="drop" hidden>Drop</button></div>';
        this.ui.classList.toggle('touch-play', !!game.touch);
        document.body.appendChild(this.ui);
        this.help = this.ui.querySelector('span'); this.use = this.ui.querySelector('[data-basketball="use"]'); this.dropButton = this.ui.querySelector('[data-basketball="drop"]');
        this.ui.addEventListener('pointerdown', e => e.stopPropagation());
        this.use.onclick = () => this.interact(); this.dropButton.onclick = () => this.drop();
        this.held = false; this.disposed = false; this.recoil = 0; this.syncMesh();
    }
    available() {
        const g = this.game;
        return !this.disposed && g.state === 'foot' && g.foot?.active && !g._pauseOpen && !g.mapOpen && !g.condOpen && !g.hud?.panelOpen && !g.photo?.active && !g.explore?.map?.isOpen && !g.explore?.drone?.active && !document.body.classList.contains('ui-modal') && !document.querySelector('#achv-panel.show, #save-gallery.show');
    }
    /** Called before the host's early returns, including drone/photo takeover. */
    syncActivity() {
        if (this.disposed) return;
        if (!this.available()) { this.cancel(); return; }
        const f = this.game.foot;
        if (this.lastFoot && Math.hypot(f.x - this.lastFoot.x, f.z - this.lastFoot.z) > 4) this.cancel();
        this.lastFoot = { x: f.x, z: f.z };
    }
    local(p) { return this.source.worldToLocal(new THREE.Vector3(p.x, p.y, p.z)); }
    near() {
        const f = this.game.foot; if (!f || this.recoil > 0) return false;
        const p = this.local({ x: f.x, y: f.y + (f.jumpY || 0), z: f.z });
        return Math.hypot(p.x - this.physics.pos.x, p.z - this.physics.pos.z) < 1.8 && Math.abs(p.y - this.physics.pos.y) < 1.9;
    }
    pose() {
        const camera = this.game.camera; camera.updateWorldMatrix(true, false);
        const q = camera.getWorldQuaternion(new THREE.Quaternion()), eye = camera.getWorldPosition(new THREE.Vector3());
        const offset = this.offset.clone().applyAxisAngle(THREE.Object3D.DEFAULT_UP, this.game.foot.heading);
        const pos = this.local(offset.add(eye));
        const gaze = new THREE.Vector3(0, 0, -1).applyQuaternion(q), horizontal = Math.hypot(gaze.x, gaze.z) || 1;
        // Blend from a low pass to an overhead shot as the player looks up.
        // Keep the rim in view at midcourt range. Aim depends only on gaze,
        // never on a target, and steep looks retain fine control up close.
        const look = Math.asin(Math.max(-1, Math.min(1, gaze.y)));
        const loft = 0.54 * THREE.MathUtils.smoothstep(look, -0.03, 0.345);
        const pitch = Math.min(1.5, look + LOB_ANGLE + loft - 0.5 * Math.max(0, look - 0.43));
        const worldDir = new THREE.Vector3(gaze.x / horizontal * Math.cos(pitch), Math.sin(pitch), gaze.z / horizontal * Math.cos(pitch));
        const inv = this.source.getWorldQuaternion(new THREE.Quaternion()).invert();
        const dir = worldDir.applyQuaternion(inv).normalize();
        return { pos, dir, q };
    }
    interact(refresh = true) {
        if (!this.available()) return false;
        if (this.held) {
            // Walking and camera bob run before the E key is consumed. Use
            // the exact release the player saw on the last painted frame.
            const { pos, dir } = this.aim || this.pose();
            this.physics.launch(pos, dir); this.aim = null; this.held = false; this.recoil = 0.24;
            this.arc.visible = false; this.game.audio?.blip?.(220, 0.05, 0.04); this.syncMesh(); return true;
        }
        if (!this.near()) return false;
        this.held = true; this.physics.eligible = false; this.physics.entries.clear(); this.physics.vel = { x: 0, y: 0, z: 0 };
        this.aim = null; this.feedback = 0; this.game.input?.cancelTouch?.();
        // E is consumed after walking has posed the arms. Repose this very
        // frame without advancing the stride or showing a floating ball.
        const foot = this.game.foot;
        if (foot?.body && foot.carryPose === this.carryPose) foot.body.step(0, foot);
        if (refresh) this.updateFoot(0, false);
        return true;
    }
    drop() {
        if (!this.available() || !this.held) return false;
        const { pos } = this.pose(); this.physics.launch(pos, { x: 0, y: 0, z: 0 }, 0, false);
        this.held = false; this.aim = null; this.arc.visible = false; this.syncMesh(); return true;
    }
    cancel() {
        if (this.held) { this.held = false; this.physics.reset(); this.syncMesh(); }
        this.physics.eligible = false; this.physics.entries.clear(); this.arc.visible = false;
        this.aim = null; this.feedback = 0;
        this.ui.hidden = true; this.recoil = 0; this.lastFoot = null;
    }
    update(dt) {
        if (this.disposed || this.held) return;
        this.physics.update(dt); this.recoil = Math.max(0, this.recoil - dt); this.feedback = Math.max(0, (this.feedback || 0) - dt);
        const p = this.physics.pos, box = this.bounds;
        if (this.physics.age > 35 || p.y < -5 || p.x < box.x0 || p.x > box.x1 || p.z < box.z0 || p.z > box.z1) this.physics.reset();
        this.syncMesh(dt);
    }
    updateFoot(dt, controls = true) {
        if (!this.available()) return;
        const input = this.game.input;
        let near = this.near();
        if (controls) {
            // A B press while empty-handed must not drop the next pickup.
            const drop = input.take('KeyB');
            if ((this.held || near) && input.take('KeyE')) { this.interact(false); near = this.near(); }
            else if (this.held && drop) { this.drop(); near = this.near(); }
        }
        const hidden = !this.held && !near && !this.recoil && !this.feedback;
        if (this.ui.hidden !== hidden) this.ui.hidden = hidden;
        if (hidden) return;
        const action = this.held ? 'Shoot' : 'Pick up';
        if (this.use.textContent !== action) this.use.textContent = action;
        this.use.disabled = !this.held && !near; this.dropButton.hidden = !this.held;
        let help = this.feedback ? 'Basket!' : near ? (this.game.touch ? 'Play basketball' : 'E  Pick up basketball') : 'Follow the ball';
        if (this.held) {
            const { pos, dir } = this.pose(); this.physics.pos = copy(pos); this.syncMesh();
            this.mesh.rotation.set(0.46, this.game.foot.heading - 0.5, 0.27, 'YXZ');
            const preview = this.trajectory(pos, dir);
            this.arc.material.color.set(preview.baskets ? '#12c83c' : '#21d9ff'); this.arc.visible = true;
            help = preview.baskets ? 'Shot lined up' : 'Aim at the rim';
            if (!this.game.touch) help += '   ·   E  Shoot   ·   B  Drop';
        } else {
            this.arc.visible = false;
        }
        if (this.help.textContent !== help) this.help.textContent = help;
    }
    trajectory(pos, dir) {
        const old = this.aim;
        if (old && old.pos.x === pos.x && old.pos.y === pos.y && old.pos.z === pos.z &&
            old.dir.x === dir.x && old.dir.y === dir.y && old.dir.z === dir.z) return old.preview;
        const preview = this.physics.predict(pos, dir), attr = this.arc.geometry.attributes.position;
        this.aim = { pos: copy(pos), dir: copy(dir), preview };
        // Keep all 30 Hz samples and use the extra vertex for the actual
        // contact between them, where the ball changes direction.
        const w = new THREE.Vector3(), hit = preview.impact;
        this.source.updateWorldMatrix(true, false);
        let n = 0;
        const dot = p => {
            w.set(p.x, p.y, p.z).applyMatrix4(this.source.matrixWorld);
            attr.setXYZ(n++, w.x, w.y, w.z);
        };
        preview.points.forEach((p,i) => {
            if (hit && !hit.sampled && i === hit.at && attr.count > preview.points.length) dot(hit.point);
            dot(p);
        });
        attr.needsUpdate = true; this.arc.geometry.setDrawRange(0, n);
        return preview;
    }
    syncMesh(dt = 0) {
        const p = this.physics.pos; this.mesh.position.copy(this.source.localToWorld(new THREE.Vector3(p.x, p.y, p.z)));
        if (!this.held && dt > 0) {
            const v = this.physics.vel, speed = Math.hypot(v.x, v.z);
            if (speed < 0.001) return;
            this.spin.set(v.z, 0, -v.x).normalize().transformDirection(this.source.matrixWorld);
            const airborne = p.y > this.court.center[1] + R + 0.015;
            this.mesh.rotateOnWorldAxis(this.spin, dt * (airborne ? -0.26 : 1) * speed / R);
        }
    }
    dispose() {
        if (this.disposed) return;
        this.cancel(); this.disposed = true; this.ui.remove();
        if (this.game.foot?.carryPose === this.carryPose) this.game.foot.carryPose = null;
        const geometries = new Set(), materials = new Set();
        for (const root of [this.mesh, this.arc]) { root.removeFromParent(); root.traverse(o => { if (o.geometry) geometries.add(o.geometry); if (o.material) materials.add(o.material); }); }
        for (const g of geometries) g.dispose(); for (const m of materials) { m.map?.dispose(); m.dispose(); }
    }
}
