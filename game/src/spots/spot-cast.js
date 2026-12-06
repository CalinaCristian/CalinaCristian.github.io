// The few named people an activity is played with (a boatman, a rink attendant, a chess regular, the Arc's attendant)
// and what they say. People are instances of the game's crowd model (crowd.js makeCrowd: set / dress only); lines are
// [Romanian, English] pairs shown as a bubble over the speaker, one at a time, the English under the Romanian.
import { makeCrowd } from '../crowd.js';

/**
 * @param people [{ x, y, z, yaw, pose?, scale?, dress, collide? }]  (y: the ground they stand or sit on)
 * @returns { object, set(i, patch), at(i), mouth(i), dispose }
 */
export function castPeople(ctx, people, { name = 'activity-people' } = {}) {
    const crowd = makeCrowd({ max: people.length, city: ctx.data.city || 'bucharest', rng: () => 0.5 }); crowd.count = people.length;
    const state = people.map((p) => ({ pose: 'stand', amp: 0, phase: 0, scale: 1, ...p }));
    const write = (i) => { const p = state[i]; crowd.set(i, { x: p.x, y: p.y, z: p.z, yaw: p.yaw, pose: p.pose, amp: p.amp, phase: p.phase, scale: p.scale, ...(p.prop !== undefined ? { prop: p.prop } : {}), head: p.head || 0 }); };
    state.forEach((p, i) => { if (p.dress) crowd.dress(i, { flags: 0, ...p.dress }); write(i); if (p.collide !== false) ctx.circle(p.x, p.z, 0.27, 1.8); });
    crowd.object.name = name; crowd.object.userData.fictional = true; ctx.add(crowd.object);
    (ctx.extras.sceneCleanups ||= []).push(() => crowd.dispose());
    return {
        object: crowd.object, state,
        set(i, patch) { Object.assign(state[i], patch); write(i); },
        at: (i) => state[i],
        /** where this person's bubble hangs */
        mouth: (i) => ({ get x() { return state[i].x; }, get y() { return state[i].y + (state[i].pose === 'sit' || state[i].pose === 'play' ? 1.42 : 1.95) * state[i].scale; }, get z() { return state[i].z; } }),
        dispose: () => crowd.dispose(),
    };
}

/** one bubble at a time: a line is read before the next one appears; the same line goes to `onLine` (the panel) */
export function createVoice({ onLine = null } = {}) {
    const queue = []; let wait = 0, last = null;
    const show = (s, q) => {
        const layer = s.ui?.bubbles; last = q; onLine?.(q);
        if (layer?.say && !q.quiet) { if (q.who.el) { const old = layer.list.find((b) => b.el === q.who.el); if (old) old.until = 0; } q.who.el = layer.say(q.at, q.ro, q.en, q.cls || 'friendly', 'ro'); q.who.el.dataset.prio = '1'; }
        wait = Math.min(3, 1 + (q.ro.length + q.en.length) * 0.014);
    };
    return {
        /** who: any stable object per speaker (its last bubble is replaced); at: {x, y, z}; line: [ro, en]; quiet: no bubble, the line goes to `onLine` only */
        say(s, who, at, line, { now = false, cls, quiet = false } = {}) { if (!line) return; const q = { who, at, ro: line[0], en: line[1], cls, quiet }; if (now) { queue.length = 0; show(s, q); } else { if (queue.length > 2) queue.shift(); queue.push(q); if (wait <= 0) show(s, queue.shift()); } },
        update(dt, s) { if (wait > 0) wait -= dt; if (wait <= 0 && queue.length) show(s, queue.shift()); },
        get last() { return last; }, get busy() { return wait > 0 || queue.length > 0; },
        set onLine(f) { onLine = f; },
        clear() { queue.length = 0; },
    };
}

/** the yaw (for castPeople) of someone at `from` who faces `to` (the crowd model looks down -z at yaw 0) */
export const yawToward = (from, to) => Math.atan2(from.x - to.x, from.z - to.z);

/** fill {name} slots of a [ro, en] line */
export const fill = (line, vars = {}) => line.map((t) => t.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? ''));

/** shows each line in an activity panel too (participation.js run): „Romanian” English, under the status */
export function panelLine(run) {
    if (!run?.ui) return null;
    let el = run.ui.querySelector('[data-line]');
    if (!el) { el = document.createElement('p'); el.dataset.line = ''; el.setAttribute('aria-live', 'polite'); el.style.cssText = 'font-style:italic;opacity:.92'; run.ui.insertBefore(el, run.progress); }
    return (q) => { if (!el.isConnected) return; el.textContent = ''; const a = document.createElement('span'); a.lang = 'ro'; a.textContent = `„${q.ro}” `; const e = document.createElement('small'); e.textContent = q.en; el.append(a, e); };
}
