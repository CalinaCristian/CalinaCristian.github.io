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

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
/** the way to a target in plain words: `turn` rad to the left (+) / right (-), `tilt` rad up (+) / down (-) */
export function turnWords(turn, tilt = 0) {
    const a = Math.abs(turn), side = turn > 0 ? 'left' : 'right';
    if (a > 2.5) return 'behind you';
    if (a > 1.1) return `far round to your ${side}`;
    if (a > .3) return `to your ${side}`;
    if (a > .045) return `a little ${side}`;
    return Math.abs(tilt) > .03 ? (tilt > 0 ? 'a little higher' : 'a little lower') : 'right there';
}
/**
 * Guidance to `target` for the aim: { turn, tilt (rad, + = left / up), error, allow, k (error / allow), inside,
 * words (turnWords), heat ('on it' | 'very close' | 'close' | 'far') }
 */
export function aimGuide(aim, from, target) {
    const e = aimError(aim, from, target), turn = wrap(e.yaw - aim.yaw), tilt = e.pitch - aim.pitch, k = e.error / e.allow, off = Math.max(0, e.error - e.allow);
    return { turn, tilt, error: e.error, allow: e.allow, k, inside: k < 1, words: turnWords(turn, tilt), heat: k < 1 ? 'on it' : off < .06 ? 'very close' : off < .3 ? 'close' : 'far' };
}
/**
 * The hint for a player who is not getting there: step(dt, error) → 0 (none) | 1 (after `after` s without getting
 * closer: a bigger arrow) | 2 (after `then` s: the target outlined). Getting `gain` rad closer than ever starts the
 * count again; a step once given stays until reset() (the next target).
 * `trend` says whether the last half second went 'warmer' or 'colder'.
 */
export function createHint({ after = 8, then = 14, gain = .03 } = {}) {
    let best = Infinity, lost = 0, mark = null, since = 0, trend = '', level = 0;
    return {
        get lost() { return lost; }, get trend() { return trend; },
        reset() { best = Infinity; lost = 0; mark = null; since = 0; trend = ''; level = 0; },
        step(dt, error) {
            if (error < best - gain) { best = error; lost = 0; } else lost += dt;
            since += dt; if (mark == null) mark = error;
            if (since >= .5) { trend = error < mark - .01 ? 'warmer' : error > mark + .01 ? 'colder' : trend; mark = error; since = 0; }
            return level = Math.max(level, lost >= then ? 2 : lost >= after ? 1 : 0);
        },
    };
}
/** a compass tape `span` rad wide centred on the aim: where a bearing sits on it (-1 … 1, outside when |v| > 1) */
export const tapeAt = (aimYaw, yaw, span = Math.PI / 2) => -wrap(yaw - aimYaw) / (span / 2);
