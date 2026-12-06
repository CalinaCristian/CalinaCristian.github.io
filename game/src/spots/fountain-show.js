// The International Fountain's show clock and the rules of "Beat the International Fountain" (pure: no scene, no DOM).
// Sourced: the fountain runs programmes with music between 10:00 and 21:00 and shuts off between them (seattlecenter.com
// FAQ). Estimated (game/research/activities.md, "International Fountain"): everything about the rhythm below.
//
// One bar = calm (the water is down: go) → tell (the ring of small jets rises and flutters, the big nozzles sputter:
// get out) → burst (the super shooters fire and the ring arches in: whoever is inside the ring gets wet).

/** local hours in which the fountain runs */
export const FOUNTAIN_HOURS = { open: 10, close: 21 };
export const fountainOpen = (hour) => hour >= FOUNTAIN_HOURS.open && hour < FOUNTAIN_HOURS.close;

/** seconds of calm / tell / burst and the burst's height as a share of the 37 m maximum; the calm windows differ so the
 *  rhythm has to be read from the water, and even the shortest (calm + tell) leaves a walking visitor time for one touch */
export const FOUNTAIN_BARS = [
    { calm: 12, tell: 2.5, burst: 4, h: 0.35 }, { calm: 9, tell: 2.5, burst: 5, h: 0.55 }, { calm: 13, tell: 2.5, burst: 4, h: 0.4 },
    { calm: 8, tell: 2.5, burst: 7, h: 1 }, { calm: 11, tell: 2.5, burst: 4.5, h: 0.5 },
];
export const FOUNTAIN_CYCLE = FOUNTAIN_BARS.reduce((t, b) => t + b.calm + b.tell + b.burst, 0);
const GRACE = 0.35; // the jets need a moment to reach anybody

/**
 * the show at time t (seconds since it started)
 * @returns {{ phase: 'calm'|'tell'|'burst', bar: number, burst: number, k: number, left: number, superH: number, micro: number, wet: boolean }}
 *   burst = running number of this bar's burst; k = progress through the phase; left = seconds to its end; superH = the
 *   super shooters' height (0..1 of the maximum); micro = the ring's size (0..1); wet = inside the ring gets soaked now
 */
export function fountainShow(t) {
    const n = Math.floor(t / FOUNTAIN_CYCLE); let u = t - n * FOUNTAIN_CYCLE;
    for (let i = 0; i < FOUNTAIN_BARS.length; i++) {
        const b = FOUNTAIN_BARS[i], burst = n * FOUNTAIN_BARS.length + i;
        if (u < b.calm) return { phase: 'calm', bar: i, burst, k: u / b.calm, left: b.calm - u, superH: 0, micro: 0.06 + 0.015 * Math.sin(t * 2.3), wet: false };
        u -= b.calm;
        if (u < b.tell) { const k = u / b.tell; return { phase: 'tell', bar: i, burst, k, left: b.tell - u, superH: 0.012 * (0.5 + 0.5 * Math.sin(u * 19)), micro: 0.08 + 0.5 * k * (0.75 + 0.25 * Math.sin(u * 14)), wet: false }; }
        u -= b.tell;
        if (u < b.burst) { const env = Math.min(1, u / 0.5, (b.burst - u) / 0.8); return { phase: 'burst', bar: i, burst, k: u / b.burst, left: b.burst - u, superH: Math.max(0.01, b.h * env), micro: 0.58 + 0.42 * Math.min(1, u / 0.4) * (0.85 + 0.15 * Math.sin(u * 5)), wet: u > GRACE }; }
        u -= b.burst;
    }
    return { phase: 'calm', bar: 0, burst: (n + 1) * FOUNTAIN_BARS.length, k: 0, left: FOUNTAIN_BARS[0].calm, superH: 0, micro: 0.06, wet: false };
}
/** the fountain between programmes or outside its hours: everything down */
export const FOUNTAIN_REST = Object.freeze({ phase: 'rest', bar: -1, burst: -1, k: 0, left: 0, superH: 0, micro: 0, wet: false });

/**
 * "Beat the International Fountain": touch the dome `need` times; each touch has to be carried back out past the ring.
 * A burst that finds the visitor inside the ring soaks them (once per burst) and changes nothing else: no fail state.
 * step({ r, show, touch }) → events: 'touch' | 'out' | 'soaked' | 'done' | 'too-far' | 'too-late' | 'leave-first'
 * @param {{ wetR: number, touchR: number, need?: number }} o  radii from the dome's centre
 */
export function createFountainDare({ wetR, touchR, need = 3 }) {
    const state = { touches: 0, soaks: 0, mustLeave: false, lastSoak: -1, done: false };
    return {
        state, need,
        step({ r, show, touch = false }) {
            const ev = []; if (state.done) return ev;
            const inside = r < wetR;
            if (show.wet && inside && show.burst !== state.lastSoak) {
                state.lastSoak = show.burst; state.soaks++; ev.push('soaked');
                if (state.touches >= need) { state.done = true; ev.push('done'); return ev; }
            }
            if (touch) {
                if (r > touchR) ev.push('too-far');
                else if (show.phase === 'burst') ev.push('too-late');
                else if (state.mustLeave) ev.push('leave-first');
                else { state.touches++; state.mustLeave = true; ev.push('touch'); }
            }
            if (!inside && state.mustLeave) { state.mustLeave = false; ev.push('out'); if (state.touches >= need) { state.done = true; ev.push('done'); } }
            return ev;
        },
    };
}
