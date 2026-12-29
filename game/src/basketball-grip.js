import * as THREE from '../vendor/three.module.min.js';
import { jointElbow } from './first-person-hands.js';

// Offsets in the walker's yaw frame. Glancing down at one's feet shouldn't
// flip the ball through the chest. Tuck it to one side below the aiming range.
export function ballOffset(out, pitch, run, stride) {
    const down = THREE.MathUtils.smoothstep(-pitch, 0.05, 1.15);
    const aim = THREE.MathUtils.smoothstep(pitch, -0.1, 0.32);
    const lift = Math.max(-0.24, Math.min(0.67, pitch * 0.84));
    const c = Math.cos(lift), s = Math.sin(lift);
    const tuck = run * (1 - aim);
    const y = -0.246 - down * 0.095 - tuck * 0.055;
    const reach = 0.505 - down * 0.052 - tuck * 0.04;
    return out.set(0.047 * down + tuck * (0.014 + Math.sin(stride) * 0.015),
        y * c + reach * s + tuck * 0.011 * Math.sin(2 * stride - 0.9),
        y * s - reach * c + tuck * 0.008 * Math.sin(stride));
}

const centre = new THREE.Vector3(), wrist = new THREE.Vector3(), palm = new THREE.Vector3(), axis = new THREE.Vector3();
// Repose the two arms of the actual walking rig, including the existing skin,
// cuffs and shoulder joints. The palm solver takes the local radius of curvature.
export function cupBasketball(hands, fig, eyeY, offset, radius, release = 0) {
    centre.copy(offset); centre.y += eyeY;
    const push = Math.sin(Math.PI * release);
    centre.z -= push * 0.073; centre.y += push * 0.105;
    const blend = 1 - THREE.MathUtils.smoothstep(release, 0.35, 1);
    if (blend === 0) return;
    for (let i = 0; i < 2; i++) {
        const q = hands.pose[i], side = i ? 1 : -1;
        const high = THREE.MathUtils.smoothstep(offset.y, -0.49, 0.21);
        palm.set(side, 0.05, 0.14).normalize();
        axis.set(0, -0.22 - high, 1);
        axis.addScaledVector(palm, -axis.dot(palm)).normalize();
        q.y.lerp(palm, blend).normalize(); q.z.lerp(axis, blend);
        q.z.addScaledVector(q.y, -q.z.dot(q.y)).normalize(); q.x.crossVectors(q.y, q.z);
        q.o.lerp(palm.multiplyScalar(radius + 0.001 + push * 0.028).add(centre), blend);
        q.tube += (radius - q.tube) * blend;
        q.curl += (1 - 0.6 * push - q.curl) * blend;
        q.bowY = -blend / (2 * radius); q.grip = 0.026 * blend;
        // Unlike a steering wheel, the ball curves away in both directions.
        // Rest the thumb pad on the sphere and relax it back into the gait.
        q.point = 1 - blend; q.spread += (0.65 - q.spread) * blend;
        q.thumb += (0.37 - q.thumb) * blend; q.tuck *= 1 - blend;
        q.elbow.lerp(axis.set(side * 0.211, eyeY - 0.58, 0.04), blend);
        q.shoulder.copy(fig.shoulder[i]);
        hands.wrist(q, wrist, i); jointElbow(q, wrist, 0.045);
    }
}

// Evaluate the panel grooves on the sphere, so they meet through the UV
// wrap and keep the same width at the poles. Stagger the pebble rows.
export function makeBall(radius) {
    const w = 1024, h = w / 2, rgb = new Uint8Array(w * h * 4);
    let seed = 124;
    for (let row = 0; row < h; row++) {
        const theta = Math.PI * (1 - (row + 0.5) / h), y = Math.cos(theta), lat = Math.sin(theta);
        const n = Math.max(1, Math.round(lat * 198));
        for (let col = 0; col < w; col++) {
            const u = (col + 0.5) / w, x = -lat * Math.cos(u * 2 * Math.PI), z = lat * Math.sin(u * 2 * Math.PI);
            const d = Math.min(Math.abs(x), Math.abs(y), Math.abs(Math.abs(z) - 0.39 - 0.31 * x * x));
            const px = (u * n + (Math.floor(row / 5) % 2) * 0.5) % 1 - 0.5, py = (row % 5 - 2) / 5;
            const r = px * px + py * py;
            seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
            const pebble = (r < 0.2 ? 0.02 - py * 0.19 : -0.08) + (seed / 4294967296 - 0.5) * 0.09;
            const gain = THREE.MathUtils.smoothstep(d, 0.013, 0.021) * (0.83 + 0.17 * THREE.MathUtils.smoothstep(d, 0.022, 0.046) + pebble);
            const k = 4 * (row * w + col);
            rgb[k] = 43 + 180 * gain; rgb[k+1] = 32 + 79 * gain; rgb[k+2] = 29 + 17 * gain; rgb[k+3] = 255;
        }
    }
    const texture = new THREE.DataTexture(rgb, w, h);
    texture.colorSpace = THREE.SRGBColorSpace; texture.wrapS = THREE.RepeatWrapping;
    texture.minFilter = THREE.LinearMipMapLinearFilter; texture.magFilter = THREE.LinearFilter;
    texture.generateMipmaps = true; texture.needsUpdate = true;
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 56, 36), new THREE.MeshLambertMaterial({ map: texture }));
    mesh.name = 'rosetti-basketball'; mesh.userData.noAudit = true;
    mesh.rotation.set(0.42, -0.39, 0.23);
    return mesh;
}
