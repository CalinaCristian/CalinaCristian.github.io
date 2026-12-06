// A signalised walk across several carriageways, one after the other (pure: no scene, no DOM). The mapped footway is
// cut into stages wherever it runs on a carriageway; each stage has its own pedestrian phase, one stage at a time, so
// the walker waits again on every refuge. Stepping onto a stage while its signal says wait is jaywalking.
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
    };
}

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
 * The walk itself. step(dt, t, { x, z }) → events:
 *   'green' (the stage waited at turned to walk), 'off' (stepped off on green), 'jaywalk' (stepped off against the
 *   signal: `state.back` is the kerb to go back to), 'back' (back on that kerb), 'crossed' (a refuge reached), 'done'.
 */
export function createCrossing(stages, plan, { width = 7, edge = 0.1 } = {}) {
    const st = { stage: 0, status: 'waiting', jaywalks: 0, back: null, done: false, signal: 'wait', left: 0 };
    let lastSignal = null;
    return {
        state: st, stages,
        step(dt, t, pos) {
            const events = []; if (st.done) return events;
            const stage = stages[st.stage], ph = plan.phase(st.stage, t), q = onStage(stage, pos.x, pos.z), inBand = q.u > edge && q.u < 1 - edge && q.lat < width;
            st.signal = ph.state; st.left = ph.left;
            if (st.status === 'waiting' && lastSignal && lastSignal !== 'walk' && ph.state === 'walk') events.push('green');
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
