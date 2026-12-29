// Present only accepted motion (after contact guards). Nearby models sit
// exactly on their collision boxes. Distant cars can step every 2–4 frames:
// spend that elapsed time over the following frames, never extrapolating a
// car through a stop line or a leader. Trams use their own rail/section poses.
import { angleDiff, clamp } from './util.js';

export function prepareMotion(v, tier, step) {
    const m = v._motion || (v._motion = {
        x: v.x, y: v.y, z: v.z, heading: v.heading, generation: v._moveGeneration,
        pending: 0, tier: 0,
    });
    if (tier || m.tier || m.pending > 0) m.pending += step;
    m.tier = tier;
}

export function presentMotion(v, dt, close = false) {
    const m = v._motion, mesh = v.mesh, u = mesh.userData;
    const dx = v.x - m.x, dz = v.z - m.z, dy = v.y - m.y, d2 = dx * dx + dz * dz;
    if (v._moveGeneration !== m.generation || d2 > 16) {
        // Hidden population swaps, district changes and recovery relocations
        // are placements, never journeys across the map.
        m.generation = v._moveGeneration; m.pending = 0;
        m.x = v.x; m.y = v.y; m.z = v.z; m.heading = v.heading;
        u.wheelSteer = 0;
        return;
    }
    // Drain a higher tier's remaining delay gently when approaching. A cut
    // directly into interaction range always uses the authoritative pose.
    const budget = m.pending > (m.tier === 2 ? 4 : m.tier === 1 ? 2 : 1) * dt + 1e-8 ? dt * 1.25 : dt;
    const fraction = !close && m.pending > budget + 1e-8 ? budget / m.pending : 1;
    m.pending = fraction === 1 ? 0 : m.pending - budget;
    const turn = angleDiff(m.heading, v.heading) * fraction;
    if (d2 > 1e-12) {
        // Signed travel is the actual displacement, not road station:
        // walking-pace reversals turn the wheels back and rollbacks add zero.
        const h = m.heading + turn * .5, sign = dx * Math.sin(h) + dz * Math.cos(h) > 0 ? -1 : 1;
        const travel = sign * Math.sqrt(d2 + dy * dy) * fraction;
        u.wheelTravel = (u.wheelTravel || 0) + travel;
        // Bicycle steering model. Wheelbase is estimated from body length.
        const steer = clamp(Math.atan(v.length * .6 * turn / travel), -.58, .58);
        const old = u.wheelSteer || 0;
        u.wheelSteer = old + (steer - old) * (1 - Math.exp(-13 * dt));
    }
    if (fraction < 1) {
        m.x += dx * fraction; m.y += dy * fraction; m.z += dz * fraction; m.heading += turn;
        mesh.position.set(m.x, m.y, m.z); mesh.rotation.y = m.heading;
    } else {
        m.x = v.x; m.y = v.y; m.z = v.z; m.heading = v.heading;
        if (mesh.position.x !== v.x || mesh.position.z !== v.z || mesh.position.y !== v.y) mesh.position.set(v.x, v.y, v.z);
        if (mesh.rotation.y !== v.heading) mesh.rotation.y = v.heading;
    }
}
