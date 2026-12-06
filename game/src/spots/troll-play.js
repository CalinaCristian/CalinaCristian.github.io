// ============================================================================
//  Fremont Troll: the rules of its two activities and of what the Troll does on his own. Pure (no scene, no DOM), so
//  they are held by game/dev/troll-play.test.mjs. The scene side is scenes/troll-rig.js (his moving parts) and
//  scenes/troll-activities.js (camera, hands, panel).
//   • "Up the Troll": a hold-by-hold scramble (createClimb), the pull at the hubcap eye (createPry) and the spin he
//     allows in the end (createSpin).
//   • "The Troll's Beetle": he drums a rhythm, the player honks it back (DRUM_ROUNDS, judgeAnswer, createDrum).
//   • Always: where the hubcap eye looks (eyeAim), when his fingers close round someone standing in his palm
//     (createPalmCurl) and his birthday (trollBirthday).
// ============================================================================
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

// ---------------------------------------------------------------------------------------------------- the climb
/** seconds: the hand's way to the hold, the pull up to it, how long a grip lasts before it tires, a slide back */
export const CLIMB = { reach: 0.3, pull: 0.48, grip: 6, slip: 0.75 };
/** the hand each hold is for along the route (0 left, 1 right): mostly alternating, with two doubles */
export const CLIMB_SIDES = [0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1];

/**
 * The scramble: `index` holds are behind the climber; the next one (`side`) is lit. reach(side) with the right hand
 * for it takes it and pulls up; the wrong hand, or a grip left to tire out, slides back one hold (never below the
 * first, never a failure). tick(dt) → the events of this step: 'grip' (hand on the hold), 'hold' (pulled up), 'top',
 * { slip } has already been returned by reach / comes as 'slip' from tick when the grip ran out.
 */
export function createClimb({ sides = CLIMB_SIDES, grip = CLIMB.grip } = {}) {
    const st = { index: 0, phase: 'hang', t: 0, grip: 1, slips: 0, from: 0, why: '' }, ev = [];
    const slip = (why) => { st.from = st.index; st.index = Math.max(0, st.index - 1); st.phase = 'slip'; st.t = 0; st.slips++; st.why = why; };
    return {
        state: st, sides,
        /** the hand the lit hold is for (−1 at the top) */
        get side() { return st.index < sides.length ? sides[st.index] : -1; },
        /** where the climber is along the route, in holds (fractions while pulling up or sliding back) */
        get at() {
            if (st.phase === 'pull') { const k = clamp(st.t / CLIMB.pull, 0, 1); return st.index + k * k * (3 - 2 * k); }
            if (st.phase === 'slip') { const k = clamp(st.t / CLIMB.slip, 0, 1); return st.from + (st.index - st.from) * k * k * (3 - 2 * k); }
            return st.index;
        },
        reach(side) {
            if (st.phase !== 'hang') return null;
            if (side !== sides[st.index]) { slip('wrong'); return 'slip'; }
            st.phase = 'reach'; st.t = 0; return 'reach';
        },
        tick(dt) {
            ev.length = 0; st.t += dt;
            if (st.phase === 'hang') { st.grip -= dt / grip; if (st.grip <= 0) { slip('tired'); ev.push('slip'); } }
            else if (st.phase === 'reach') { if (st.t >= CLIMB.reach) { st.phase = 'pull'; st.t = 0; ev.push('grip'); } }
            else if (st.phase === 'pull') { if (st.t >= CLIMB.pull) { st.index++; st.grip = 1; st.t = 0; if (st.index >= sides.length) { st.phase = 'top'; ev.push('top'); } else { st.phase = 'hang'; ev.push('hold'); } } }
            else if (st.phase === 'slip') { if (st.t >= CLIMB.slip) { st.phase = 'hang'; st.t = 0; st.grip = 1; } }
            return ev;
        },
        /** start again with `index` holds behind (after he shrugged the climber off into his palm) */
        reset(index = 0) { st.index = clamp(index, 0, sides.length - 1); st.phase = 'hang'; st.t = 0; st.grip = 1; st.from = st.index; },
    };
}

// ------------------------------------------------------------------------------------------- the hubcap eye
/** per second while the pull is held, per press, lost per second when let go */
export const PRY = { hold: 0.6, tap: 0.16, decay: 0.35 };
/** what he does at the first, second and third full pull */
export const PRY_REACTIONS = ['grumble', 'dust', 'give'];

/** the pull at the hubcap: hold or mash until `effort` reaches 1; pull() → the reaction when it does, else null */
export function createPry() {
    const st = { effort: 0, tries: 0, held: false };
    return {
        state: st,
        hold(on) { st.held = !!on; },
        press() { if (st.tries < PRY_REACTIONS.length) st.effort = Math.min(1, st.effort + PRY.tap); },
        tick(dt) {
            if (st.tries >= PRY_REACTIONS.length) return null;
            if (st.effort < 1) st.effort = clamp(st.effort + (st.held ? PRY.hold : -PRY.decay) * dt, 0, 1); // (a tap that fills it counts before it sags)
            if (st.effort < 1) return null;
            st.effort = 0; st.held = false; return PRY_REACTIONS[st.tries++];
        },
    };
}

/** rad/s a flick adds, the share of speed kept after a second, full turns that earn the award */
export const SPIN = { flick: 7.5, keep: 0.62, max: 26, turns: 2 };
/** the loose hubcap as a wheel: flick(dir) pushes it, it runs on and slows by itself */
export function createSpin() {
    const st = { angle: 0, omega: 0, travelled: 0 };
    return {
        state: st,
        flick(dir = 1, k = 1) { st.omega = clamp(st.omega + dir * SPIN.flick * k, -SPIN.max, SPIN.max); },
        tick(dt) { st.omega *= Math.pow(SPIN.keep, dt); if (Math.abs(st.omega) < 0.02) st.omega = 0; const d = st.omega * dt; st.angle += d; st.travelled += Math.abs(d); return st.travelled >= SPIN.turns * Math.PI * 2; },
        get turns() { return st.travelled / (Math.PI * 2); },
    };
}

// ------------------------------------------------------------------------------------------------ the rhythm
/** three rounds; `beats` in beats, `beat` in seconds */
export const DRUM_ROUNDS = [
    { beats: [0, 1, 2], beat: 0.62 },
    { beats: [0, 1, 1.5, 2.5], beat: 0.62 },
    { beats: [0, 0.5, 1, 2, 2.5], beat: 0.6 },
];
/**
 * tol / rel: an answered gap may differ from his by `tol` seconds or `rel` of the gap, whichever is more; a wrong
 * answer is played again `slower` times slower (up to `maxSlow`); `lead` seconds before his first tap; `after` after
 * his last; an answer broken off for `gap` seconds beyond his longest gap is judged as it stands; with no honk at all
 * for `idle` seconds he plays it again at the same speed.
 */
export const DRUM = { tol: 0.2, rel: 0.36, slower: 1.3, maxSlow: 1.7, lead: 1.1, after: 0.75, gap: 1.1, idle: 9, pause: 1.5 };

/** when he taps (and when the answer should fall, from its own first honk): seconds from the first */
export function drumTimes(round, slow = 1) { const R = DRUM_ROUNDS[round]; return R.beats.map((b) => b * R.beat * slow); }

/**
 * Is the answer his rhythm? Only the gaps count (the player starts when ready), each within the window.
 * → { ok, why: null | 'count' | 'timing', worst: the largest miss in seconds }
 */
export function judgeAnswer(times, taps, o = DRUM) {
    if (taps.length !== times.length) return { ok: false, why: 'count', worst: Infinity };
    let worst = 0, ok = true;
    for (let i = 1; i < times.length; i++) {
        const want = times[i] - times[i - 1], got = taps[i] - taps[i - 1], miss = Math.abs(got - want);
        worst = Math.max(worst, miss); if (miss > Math.max(o.tol, o.rel * want)) ok = false;
    }
    return { ok, why: ok ? null : 'timing', worst };
}

/**
 * Call and answer. phase: 'listen' (he drums; `t` runs from −lead through his taps) → 'answer' → 'right' | 'wrong'
 * (a pause) → the next round, or the same one slower → 'done' after the last. tick(dt) → events: { type: 'tap', i }
 * as each of his taps lands, 'answer' when it is the player's turn, 'right', { type: 'wrong', why }, 'again' (he
 * plays it once more), 'done'. honk() → 'beat' when it counts.
 */
export function createDrum({ rounds = DRUM_ROUNDS.length } = {}) {
    const st = { round: 0, phase: 'idle', t: 0, slow: 1, played: 0, taps: [], right: 0, wrong: 0, clock: 0, why: '' }, ev = [];
    let times = drumTimes(0, 1);
    const listen = () => { times = drumTimes(st.round, st.slow); st.phase = 'listen'; st.t = -DRUM.lead; st.played = 0; st.taps.length = 0; };
    const judge = () => { const r = judgeAnswer(times, st.taps); st.t = 0;
        if (r.ok) { st.phase = 'right'; st.right++; ev.push('right'); } else { st.phase = 'wrong'; st.wrong++; st.why = r.why; ev.push({ type: 'wrong', why: r.why }); } };
    return {
        state: st,
        get times() { return times; },
        /** seconds until his next tap (Infinity when he is not drumming): the scene lifts the finger ahead of it */
        get nextIn() { return st.phase === 'listen' && st.played < times.length ? times[st.played] - st.t : Infinity; },
        start() { st.round = 0; st.slow = 1; st.right = 0; st.wrong = 0; listen(); },
        honk() {
            if (st.phase !== 'answer' || st.taps.length >= times.length) return null;
            st.taps.push(st.clock); st.t = 0; return 'beat';
        },
        tick(dt) {
            ev.length = 0; st.clock += dt; st.t += dt;
            if (st.phase === 'listen') {
                while (st.played < times.length && st.t >= times[st.played]) ev.push({ type: 'tap', i: st.played++ });
                if (st.played >= times.length && st.t >= times[times.length - 1] + DRUM.after) { st.phase = 'answer'; st.t = 0; st.taps.length = 0; ev.push('answer'); }
            } else if (st.phase === 'answer') {
                if (st.taps.length >= times.length) judge();
                else if (st.taps.length) { let longest = 0; for (let i = 1; i < times.length; i++) longest = Math.max(longest, times[i] - times[i - 1]); if (st.t > longest + DRUM.gap) judge(); }
                else if (st.t > DRUM.idle) { listen(); ev.push('again'); }
            } else if (st.phase === 'right') {
                if (st.t >= DRUM.pause) { st.round++; st.slow = 1; if (st.round >= rounds) { st.phase = 'done'; ev.push('done'); } else listen(); }
            } else if (st.phase === 'wrong') {
                if (st.t >= DRUM.pause) { st.slow = Math.min(DRUM.maxSlow, st.slow * DRUM.slower); listen(); ev.push('again'); }
            }
            return ev;
        },
    };
}

// ------------------------------------------------------------------------------------------------- on his own
/** how far the hubcap turns in its socket (rad), and from how far he notices a visitor (m) */
export const EYE = { yaw: 0.55, up: 0.3, down: 0.5, range: 25 };
/** the eye faces +z: (dx, dy, dz) = the visitor's eye from the hubcap → { yaw, pitch } within the socket's reach; `out` is reused */
export function eyeAim(dx, dy, dz, out = { yaw: 0, pitch: 0, seen: false }) {
    const d = Math.hypot(dx, dy, dz); out.seen = d <= EYE.range && d > 1e-6;
    if (!out.seen) { out.yaw = 0; out.pitch = 0; return out; }
    out.yaw = clamp(Math.atan2(dx, Math.max(dz, 0.2)), -EYE.yaw, EYE.yaw);
    out.pitch = clamp(Math.atan2(dy, Math.hypot(dx, dz)), -EYE.down, EYE.up);
    return out;
}

/** seconds of standing still in his palm before the fingers close; m/s that still counts as standing */
export const PALM = { still: 3, speed: 0.25 };
/** tick(dt, inPalm, speed) → 1 while the fingers should be curled round the visitor, else 0 */
export function createPalmCurl() {
    let t = 0;
    return { tick(dt, inPalm, speed) { t = inPalm && speed < PALM.speed ? t + dt : 0; return t >= PALM.still ? 1 : 0; }, get waited() { return t; } };
}

/** 31 October, the day he was unveiled in 1990 ("Troll-o-ween"); `c` = the game's conditions ({ month: 0-11, day }) */
export function trollBirthday(c) { return c?.month === 9 && c?.day === 31; }
