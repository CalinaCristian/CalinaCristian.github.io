// A signalised walk across several carriageways, one after the other (pure: no scene, no DOM). The mapped footway is
// cut into stages wherever it runs on a carriageway; each stage has its own pedestrian phase, one stage at a time, so
// the walker waits again on every refuge. Stepping onto a stage while its signal says wait is jaywalking.
// The same plan says what the card shows (`signalAdvice`), whether there is green enough left to get over
// (`enoughGreen`: the locals and a tour's guide go by it too) and the way on (`crossingRoute`).
import { alongPolyline, polylineLength } from './kit.js';

/**
 * The signal plan: `n` stages take turns. In a stage's slot the cars of that carriageway are stopped for the whole
 * slot; pedestrians get `gap` seconds of all-red, `walk` seconds of green, then `blink` seconds to clear.
 * phase(i, t) → { state: 'walk' | 'blink' | 'wait', left }  (left: seconds until the state changes)
 */
export function signalPlan({ walk = 14, blink = 4, gap = 4, n = 2 } = {}) {
    const slot = gap + walk + blink, period = slot * n;
    const local = (i, t) => (((t - i * slot) % period) + period) % period;
    return {
        period, slot, walk, blink, gap, n,
        phase(i, t) { const u = local(i, t); return u < gap ? { state: 'wait', left: gap - u } : u < gap + walk ? { state: 'walk', left: gap + walk - u } : u < slot ? { state: 'blink', left: slot - u } : { state: 'wait', left: period - u + gap }; },
        /** the cars of stage i's carriageway are held at their stop line */
        carsStopped(i, t) { return local(i, t) < slot; },
        /** seconds until stage i's next green starts (the one after this, while it is green) */
        nextWalk(i, t) { const u = local(i, t); return u < gap ? gap - u : period - u + gap; },
        /** seconds somebody who steps off stage i now has before its cars move again (0: not on walk) */
        clear(i, t) { const u = local(i, t); return u >= gap && u < gap + walk ? slot - u : 0; },
    };
}

/** an unhurried walker's pace, m/s: what "enough green left to get over" is measured with */
export const WALK_PACE = 1.4;
/** the green of stage `i` still lasts long enough to walk the whole stage before its cars move again */
export function enoughGreen(plan, stage, i, t, pace = WALK_PACE) { return plan.clear(i, t) >= stage.length / pace; }

/**
 * Cuts a footway into its carriageway stages. onRoad(x, z) → on a carriageway. Runs closer than `join` metres are one
 * stage (no refuge between them). Each stage: { s0, s1, from: {x, z}, to: {x, z}, length } with from / to on the kerbs
 * `kerb` metres outside the carriageway, in walking order.
 */
export function footwayStages(pts, onRoad, { step = 0.25, join = 2.5, kerb = 0.9, min = 2 } = {}) {
    const L = polylineLength(pts), runs = []; let open = null;
    for (let s = 0; s <= L + 1e-6; s += step) { const p = alongPolyline(pts, Math.min(L, s)), on = !!onRoad(p.x, p.z); if (on && open == null) open = s; if (!on && open != null) { runs.push([open, s - step]); open = null; } }
    if (open != null) runs.push([open, L]);
    const merged = []; for (const r of runs) { const last = merged.at(-1); if (last && r[0] - last[1] < join) last[1] = r[1]; else merged.push([...r]); }
    return merged.filter((r) => r[1] - r[0] >= min).map(([a, b]) => { const s0 = Math.max(0, a - kerb), s1 = Math.min(L, b + kerb), f = alongPolyline(pts, s0), t = alongPolyline(pts, s1); return { s0, s1, from: { x: f.x, z: f.z }, to: { x: t.x, z: t.z }, length: Math.hypot(t.x - f.x, t.z - f.z) }; });
}

/** where a point is on a stage: u = 0 at the near kerb, 1 at the far kerb; lat = metres off the crossing line */
export function onStage(stage, x, z) {
    const dx = stage.to.x - stage.from.x, dz = stage.to.z - stage.from.z, l2 = dx * dx + dz * dz || 1, u = ((x - stage.from.x) * dx + (z - stage.from.z) * dz) / l2;
    return { u, lat: Math.abs((x - stage.from.x) * dz - (z - stage.from.z) * dx) / Math.sqrt(l2) };
}

/**
 * What the walker is told, from the crossing's state at time t:
 *   { key, lamp: 'stop' | 'go', flash, word, detail }
 * lamp is the pedestrian head as it shows (the standing man above, the walking man below); word and detail say what
 * to do and how long is left, so nothing depends on telling red from green. `rate`: plan seconds per real second
 * (a plan that turns over faster at night): the seconds told are real ones and the pace is the walker's real pace.
 */
export function signalAdvice(st, stages, plan, t, { pace = WALK_PACE, rate = 1 } = {}) {
    const i = Math.min(st.stage, stages.length - 1), ph = plan.phase(i, t), secs = (n) => `${Math.max(1, Math.ceil(n / rate))} s`, next = secs(plan.nextWalk(i, t));
    if (st.done) return { key: 'done', lamp: 'go', flash: false, word: 'Arrived', detail: 'the island of the Arc' };
    if (st.status === 'sent-back') return { key: 'back', lamp: 'stop', flash: false, word: 'Back', detail: 'You stepped off on red: back to the kerb' };
    if (st.status === 'crossing') {
        if (ph.state === 'walk') return { key: 'cross', lamp: 'go', flash: false, word: 'Walk', detail: `${secs(ph.left)} left` };
        if (ph.state === 'blink') return { key: 'finish', lamp: 'go', flash: true, word: 'Keep going', detail: `finish crossing: ${secs(ph.left)}` };
        return { key: 'clear', lamp: 'stop', flash: false, word: 'Keep going', detail: 'red: get to the kerb ahead' };
    }
    if (ph.state === 'wait') return { key: 'wait', lamp: 'stop', flash: false, word: 'Wait', detail: `green in ${next}` };
    if (ph.state === 'blink') return { key: 'late', lamp: 'go', flash: true, word: 'Wait', detail: `Flashing: too late to start. Next green in ${next}` };
    if (!enoughGreen(plan, stages[i], i, t, pace / rate)) return { key: 'short', lamp: 'go', flash: false, word: 'Wait', detail: `Not enough time: wait for the next green (${next})` };
    return { key: 'go', lamp: 'go', flash: false, word: 'Walk', detail: `${secs(ph.left)} left` };
}

/**
 * The way from `pos` to the end of the last stage, along the footway: the kerb of the stage in turn, every refuge,
 * the far kerb. → [[x, z], …] starting at pos (for the guiding path). `st.stage` is the stage waited at or crossed;
 * `end`: metres along the footway where the line stops (the kerb to wait at, while it is not time to walk).
 */
export function crossingRoute(pts, stages, st, pos, end = stages.at(-1).s1) {
    const L = polylineLength(pts); let s = 0, best = Infinity;
    for (let a = 0; a <= L + 1e-6; a += 0.5) { const p = alongPolyline(pts, Math.min(L, a)), d = Math.hypot(p.x - pos.x, p.z - pos.z); if (d < best) { best = d; s = a; } }
    // (waiting: never further on than the kerb to wait at, so the line always passes the standing mark)
    if (st && st.status !== 'crossing' && st.stage < stages.length) s = Math.min(s, stages[st.stage].s0);
    const out = [[pos.x, pos.z]];
    for (let a = s; a < end; a += 1.5) { const p = alongPolyline(pts, a); if (Math.hypot(p.x - pos.x, p.z - pos.z) > 0.4) out.push([p.x, p.z]); }
    const e = alongPolyline(pts, end); out.push([e.x, e.z]);
    return out;
}

/**
 * The walk itself. step(dt, t, { x, z }) → events:
 *   'green' (the stage waited at turned to walk), 'off' (stepped off on green), 'jaywalk' (stepped off against the
 *   signal: `state.back` is the kerb to go back to), 'back' (back on that kerb), 'crossed' (a refuge reached), 'done',
 *   'missed' (the green ended while the walker still stood at the kerb).
 */
export function createCrossing(stages, plan, { width = 7, edge = 0.1 } = {}) {
    const st = { stage: 0, status: 'waiting', jaywalks: 0, back: null, done: false, signal: 'wait', left: 0 };
    let lastSignal = null, seen = 0, missed = 0; // (seen: seconds of this green the walker stood through)
    return {
        state: st, stages,
        step(dt, t, pos) {
            const events = []; if (st.done) return events;
            const stage = stages[st.stage], ph = plan.phase(st.stage, t), q = onStage(stage, pos.x, pos.z), inBand = q.u > edge && q.u < 1 - edge && q.lat < width;
            st.signal = ph.state; st.left = ph.left;
            if (st.status === 'waiting' && lastSignal && lastSignal !== 'walk' && ph.state === 'walk') events.push('green');
            seen = st.status === 'waiting' && ph.state === 'walk' ? seen + dt : 0;
            if (st.status === 'waiting' && lastSignal === 'walk' && ph.state !== 'walk' && seen === 0 && missed > 4) events.push('missed');
            missed = seen;
            lastSignal = ph.state;
            if (st.status === 'sent-back') { if (Math.hypot(pos.x - st.back.x, pos.z - st.back.z) < 1 || q.u < 0) { st.status = 'waiting'; st.back = null; events.push('back'); } return events; }
            if (st.status === 'waiting' && inBand) {
                if (ph.state === 'walk') { st.status = 'crossing'; events.push('off'); }
                else { st.status = 'sent-back'; st.jaywalks++; st.back = { ...stage.from }; events.push('jaywalk'); return events; }
            }
            if (st.status === 'crossing') {
                if (q.u >= 1 - edge && q.lat < width) { st.stage++; st.status = 'waiting'; lastSignal = null; if (st.stage >= stages.length) { st.done = true; events.push('done'); } else events.push('crossed'); }
                else if (q.u <= 0) st.status = 'waiting'; // (turned round and went back to the kerb)
            }
            return events;
        },
    };
}
