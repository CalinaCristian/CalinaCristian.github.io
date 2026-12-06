// Finding named places through binoculars from a fixed standpoint (pure: angles only). Targets are points of the scene's
// own data; the aim is the camera's yaw / pitch (yaw 0 looks down -z, as the walker's heading). A target is "in the
// glass" while the aim is inside its angular size; holding it there for a moment finds it.

/** the aim that looks from `from` at `to` ({ x, y, z }) */
export function aimAt(from, to) {
    const dx = to.x - from.x, dy = (to.y ?? 0) - (from.y ?? 0), dz = to.z - from.z;
    return { yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(dy, Math.hypot(dx, dz)), dist: Math.hypot(dx, dy, dz) };
}

/** angle between an aim and a target seen from `from`, and the angle the target allows (its radius, at least `min`) */
export function aimError(aim, from, target, min = 0.035) {
    const a = aimAt(from, target), dyaw = Math.atan2(Math.sin(aim.yaw - a.yaw), Math.cos(aim.yaw - a.yaw)) * Math.cos(a.pitch), dp = aim.pitch - a.pitch;
    return { error: Math.hypot(dyaw, dp), allow: Math.max(min, Math.atan2(target.r || 0, a.dist)), yaw: a.yaw, pitch: a.pitch, dist: a.dist };
}

const POINTS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
/** the compass point of `to` seen from `from` (x east, z south) */
export function compassPoint(from, to) {
    const deg = (Math.atan2(to.x - from.x, -(to.z - from.z)) * 180 / Math.PI + 360) % 360;
    return POINTS[Math.round(deg / 45) % 8];
}

/** the target in the glass (the one best inside its allowed angle), or null */
export function inGlass(aim, from, targets) {
    let best = null, score = 1;
    for (const t of targets) { const e = aimError(aim, from, t), k = e.error / e.allow; if (k < score) { score = k; best = t; } }
    return best;
}

/**
 * One timed round: `ask` targets in `order`, `time` seconds for all of them, each held `hold` seconds in the glass.
 * step(dt, aim) → events 'found' | 'done' | 'timeout'
 */
export function createSpotting(from, targets, { order = null, ask = 3, time = 60, hold = 0.8 } = {}) {
    const list = (order || targets.map((_, i) => i)).slice(0, ask).map((i) => targets[i]);
    const st = { index: 0, left: time, held: 0, phase: 'look', seen: null, found: [] };
    return {
        state: st, list, get current() { return list[st.index] || null; },
        step(dt, aim) {
            const events = []; if (st.phase !== 'look' || !(dt > 0)) return events;
            st.left -= dt; st.seen = inGlass(aim, from, targets);
            if (st.seen && st.seen === list[st.index]) { st.held += dt; if (st.held >= hold) { st.found.push(st.seen); st.index++; st.held = 0; events.push('found'); if (st.index >= list.length) { st.phase = 'done'; events.push('done'); return events; } } }
            else st.held = 0;
            if (st.left <= 0) { st.left = 0; st.phase = 'timeout'; events.push('timeout'); }
            return events;
        },
    };
}
