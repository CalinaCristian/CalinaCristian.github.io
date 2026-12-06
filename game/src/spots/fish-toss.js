// ============================================================================
//  Pike Place Fish Market — the fish toss (engine only: no three.js, unit-tested).
//
//  How the real toss works (Wikipedia "Pike Place Fish Market"; pikeplacemarket.org FAQ "Wondering when they throw the
//  fish?"; National Geographic, "Meet the famous fish throwers of Seattle's Pike Place Market"; Port of Seattle blog
//  "Flying fish lure visitors and revenue"): when a customer orders a fish, the fishmonger out at the front display, in
//  orange rubber overalls and boots, calls out the order, all the other staff shout it back, and the fish is thrown
//  over the iced display to a monger behind the counter, who catches it and wraps it. The crew yell to each other and
//  chant in unison all day, and now and then pick a customer from the crowd to join the toss.
//
//  Two things run on this engine:
//   • the everyday show (createFishShow): the crew throw to one another on a fixed, irregular rhythm;
//   • the catch round (createFishToss): five throws at the player standing in the catcher's place behind the counter.
//     The one rule: hands under the ring, clamp as the ring closes on the fish. Three caught throws of five complete it.
//  Nothing here is random: the throws, their order and the rhythm are tables.
//
//  Opening hours: Pike Place Fish, daily 7 am – 5 pm (pikeplacemarket.org FAQ, checked 2026-11-15).
// ============================================================================
export const FISH_HOURS = { open: 7, close: 17 };
/** is Pike Place Fish open at this local hour (0–24, fractional)? */
export const fishOpen = (hour) => Number.isFinite(hour) && hour >= FISH_HOURS.open && hour < FISH_HOURS.close;
export const FISH_ORDERS = ['king salmon', 'sockeye', 'coho', 'halibut', 'steelhead'];

/** the cast: 0 the monger front-left of the catcher's place, 1 front-right, 2 the far man out behind them, 3 the wrapper
 *  behind the counter. Lanes across the catcher's reach: −1 left, 0 centre, 1 right. */
export const CAST = { left: 0, right: 1, far: 2, wrapper: 3 };
export const CAST_LANE = [-1, 1, 0];
/** timing (s around the fish's arrival) and reach (lanes): `perfect` is a clean catch, the wider early / late window a
 *  slippery one; a clamp outside either, or more than `reach` from the fish's lane, closes the hands on air for `busy` */
export const FISH_TOSS = { throws: 5, need: 3, perfect: 0.09, early: 0.24, late: 0.16, reach: 0.6, busy: 0.4, demo: 5, demoThrow: 1.2, demoDur: 1.4, caught: 1.1, dropped: 1.5, returnMax: 5, back: 0.85, backEnd: 0.8 };

/** the round: an easy lob, a fast flat one, a fake wind-up, a long one from the far man, a double. `call`: the wind-up
 *  (the order is shouted at its start, the crew's echo halfway); `fake`: the pump before the real release; `back`: who
 *  wants it thrown back after a catch (null: the round ends on this throw). */
export const FISH_ROUND = [
    { type: 'lob', call: 1.7, back: CAST.right, shout: 'King salmon, high and easy!', echo: 'HIGH AND EASY!', fish: [{ from: CAST.left, lane: 0, dur: 1.5, arc: 1.15, delay: 0 }] },
    { type: 'fast', call: 1.5, back: CAST.left, shout: 'Sockeye, low and fast, your left!', echo: 'LOW AND FAST!', fish: [{ from: CAST.right, lane: -1, dur: 0.8, arc: 0.18, delay: 0 }] },
    { type: 'fake', call: 1.3, fake: 1.0, back: CAST.far, shout: 'Coho, comin\' over… hup!', echo: 'HUP!', real: 'Now! Your right!', fish: [{ from: CAST.left, lane: 1, dur: 0.95, arc: 0.5, delay: 0 }] },
    { type: 'long', call: 1.6, back: CAST.right, shout: 'Long one from the back, your left!', echo: 'LOOONG ONE!', fish: [{ from: CAST.far, lane: -1, dur: 1.9, arc: 1.3, delay: 0 }] },
    { type: 'double', call: 1.6, back: null, shout: 'Two flyin\'! Right, then left!', echo: 'TWO FLYIN\'!', fish: [{ from: CAST.right, lane: 1, dur: 1.15, arc: 0.8, delay: 0 }, { from: CAST.left, lane: -1, dur: 1.15, arc: 0.8, delay: 0.8 }] },
];

/** a point of a throw: straight from → to with a parabola `arc` high; k past 1 carries on (a miss flies by). Writes `out`. */
export function arcPoint(from, to, k, arc, out) {
    out.x = from.x + (to.x - from.x) * k; out.z = from.z + (to.z - from.z) * k;
    out.y = from.y + (to.y - from.y) * k + 4 * arc * k * (1 - k);
    return out;
}
const dtOk = (dt) => { if (!Number.isFinite(dt) || dt < 0 || dt > 0.101) throw Error('Invalid activity step'); };

/**
 * The catch round.
 * state: 'demo' (the crew play one catch for you) → per throw 'call' (wind-up) [→ 'fake' (a pump, nothing leaves)]
 *   → 'flight' → 'caught' → 'return' (aim at the monger who wants it back, release) → 'back' → 'backend'
 *            or → 'dropped'  … → 'won' (≥ need throws caught) | 'lost' | 'cancelled'
 * tick(dt) returns the events of that step (a reused array of { type, i?, grade?, why?, ok? }).
 * @param {{ demo?:boolean, round?:object[], need?:number }} o
 */
export function createFishToss({ demo = true, round = FISH_ROUND, need = FISH_TOSS.need } = {}) {
    const T = FISH_TOSS, total = round.reduce((a, t) => a + t.fish.length, 0), ev = [], pend = []; // pend: events of a clamp between two ticks
    let state = demo ? 'demo' : 'call', time = 0, n = 0, idx = 0, catches = 0, misses = 0, fishCaught = 0, fishThrown = 0, perfects = 0, returns = 0, busy = 0, last = null, pumped = false, backAim = 0, backOk = false, backAuto = false;
    const st = [0, 0], why = [null, null], grade = [null, null]; // per fish of the current throw: 0 waiting · 1 in the air · 2 caught · 3 missed
    const view = { fish: [{}, {}] };
    const ended = () => state === 'won' || state === 'lost' || state === 'cancelled';
    let ticking = false;
    const emit = (type, o) => { const e = o || {}; e.type = type; (ticking ? ev : pend).push(e); };
    const begin = () => { idx = n; state = 'call'; time = 0; pumped = false; st[0] = st[1] = 0; why[0] = why[1] = null; grade[0] = grade[1] = null; emit('call'); };
    const settle = () => { if (n >= round.length) { state = catches >= need ? 'won' : 'lost'; emit(state); } else begin(); };
    const resolve = () => { // every fish of this throw is caught or gone
        const C = round[idx]; for (let i = 0; i < C.fish.length; i++) if (st[i] < 2) return;
        let got = 0; for (let i = 0; i < C.fish.length; i++) if (st[i] === 2) got++;
        n++; time = 0; if (got) { catches++; state = 'caught'; } else { misses++; state = 'dropped'; }
    };
    if (!demo) emit('call');
    return {
        /** the one button: clamp the hands at handX (lanes, −1…1) / release the throw back.
         *  Returns 'perfect' | 'good' | 'early' | 'reach' | 'fooled' | 'release' | null (nothing to do, or hands still closed) */
        clamp(handX = 0) {
            if (ended() || busy > 0) return null;
            const C = round[idx];
            if (state === 'fake') { busy = T.busy; last = 'fooled'; return 'fooled'; }
            if (state === 'return') {
                backAim = Math.max(-1, Math.min(1, Math.round(handX))); backOk = Math.abs(handX - CAST_LANE[C.back]) <= T.reach; backAuto = false;
                if (backOk) returns++; state = 'back'; time = 0; emit('back', { ok: backOk }); return 'release';
            }
            if (state !== 'flight') return null;
            let best = -1, bd = 1e9; for (let i = 0; i < C.fish.length; i++) if (st[i] === 1) { const d = time - C.fish[i].delay - C.fish[i].dur; if (Math.abs(d) < Math.abs(bd)) { bd = d; best = i; } }
            if (best < 0 || bd < -T.early) { busy = T.busy; if (best >= 0 && bd + T.busy > -T.perfect) why[best] = 'early'; last = 'early'; return 'early'; }
            if (Math.abs(handX - C.fish[best].lane) > T.reach) { busy = T.busy; why[best] = 'reach'; last = 'reach'; return 'reach'; }
            st[best] = 2; grade[best] = Math.abs(bd) <= T.perfect ? 'perfect' : 'good'; fishCaught++; if (grade[best] === 'perfect') perfects++;
            busy = 0.15; last = grade[best]; emit('catch', { i: best, grade: grade[best] }); resolve(); return grade[best];
        },
        tick(dt) {
            dtOk(dt); ev.length = 0; for (let i = 0; i < pend.length; i++) ev.push(pend[i]); pend.length = 0; if (ended()) return ev;
            ticking = true; const before = time; time += dt; busy = Math.max(0, busy - dt);
            const C = round[idx], crossed = (t) => before < t && time >= t;
            if (state === 'demo') {
                if (crossed(T.demoThrow)) emit('demo-throw'); if (crossed(T.demoThrow + T.demoDur)) emit('demo-catch');
                if (time >= T.demo) begin();
            } else if (state === 'call') {
                if (crossed(C.call * 0.5)) emit('echo');
                if (time >= C.call) { if (C.fake && !pumped) { pumped = true; state = 'fake'; time = 0; emit('fake'); } else { state = 'flight'; time = 0; } }
            } else if (state === 'fake') { if (time >= C.fake) { state = 'flight'; time = 0; } }
            if (state === 'flight') {
                for (let i = 0; i < C.fish.length; i++) {
                    const f = C.fish[i];
                    if (st[i] === 0 && time >= f.delay) { st[i] = 1; fishThrown++; emit('throw', { i }); }
                    if (st[i] === 1 && time > f.delay + f.dur + T.late) { st[i] = 3; last = why[i] || 'late'; emit('miss', { i, why: last }); }
                }
                resolve();
            } else if (state === 'caught') { if (time >= T.caught) { if (C.back == null) settle(); else { state = 'return'; time = 0; emit('return'); } } }
            else if (state === 'return') { if (time >= T.returnMax) { backAim = CAST_LANE[C.back]; backOk = true; backAuto = true; state = 'back'; time = 0; emit('back', { ok: true, auto: true }); } }
            else if (state === 'back') { if (time >= T.back) { state = 'backend'; time = 0; emit(backOk ? 'back-catch' : 'back-miss'); } }
            else if (state === 'backend') { if (time >= T.backEnd) settle(); }
            else if (state === 'dropped') { if (time >= T.dropped) settle(); }
            ticking = false; return ev;
        },
        cancel() { if (state !== 'won') state = 'cancelled'; },
        /** the same object every call, refreshed (no per-frame garbage) */
        snapshot() {
            const C = round[idx], v = view; let now = false, nowPerfect = false;
            v.state = state; v.time = time; v.thrown = n; v.index = idx; v.throws = round.length; v.need = need; v.catches = catches; v.misses = misses;
            v.fishCaught = fishCaught; v.fishThrown = fishThrown; v.total = total; v.perfects = perfects; v.returns = returns; v.last = last; v.busy = busy;
            v.type = C.type; v.call = C.call; v.fakeFor = C.fake || 0; v.from = C.fish[0].from; v.back = C.back; v.backAim = backAim; v.backOk = backOk; v.backAuto = backAuto;
            v.count = C.fish.length; v.demoK = state === 'demo' ? (time - T.demoThrow) / T.demoDur : -1;
            for (let i = 0; i < 2; i++) {
                const f = C.fish[i], o = v.fish[i]; if (!f) { o.st = -1; continue; }
                const d = time - f.delay - f.dur, air = state === 'flight' && st[i] === 1;
                o.st = st[i]; o.lane = f.lane; o.from = f.from; o.dur = f.dur; o.arc = f.arc; o.delay = f.delay; o.grade = grade[i]; o.why = why[i];
                o.k = air ? (time - f.delay) / f.dur : st[i] >= 2 ? 1 : 0; o.left = air ? -d : 0; // left: seconds to the catch
                o.now = air && d >= -T.early && d <= T.late; o.perfect = air && Math.abs(d) <= T.perfect; if (o.now) now = true; if (o.perfect) nowPerfect = true;
            }
            v.catchNow = now; v.perfectNow = nowPerfect; v.perfectRound = state === 'won' && fishCaught === total;
            return v;
        },
    };
}

// ---------------------------------------------------------------------------- the everyday show
/** who throws to whom, beat after beat (period 7), and the pauses between beats (period 5): together a 35-beat
 *  pattern that never looks metronomic. Every sixth beat the catcher fumbles. */
export const SHOW_BEATS = [
    { from: CAST.left, to: CAST.wrapper, type: 'lob' }, { from: CAST.right, to: CAST.wrapper, type: 'flat' }, { from: CAST.wrapper, to: CAST.left, type: 'lob' },
    { from: CAST.far, to: CAST.wrapper, type: 'long' }, { from: CAST.left, to: CAST.right, type: 'lob' }, { from: CAST.right, to: CAST.wrapper, type: 'lob' }, { from: CAST.wrapper, to: CAST.far, type: 'long' },
];
export const SHOW_GAPS = [2.4, 4.6, 1.8, 5.8, 3.2];
export const SHOW_THROW = { lob: { dur: 1.25, arc: 1.05 }, flat: { dur: 0.8, arc: 0.3 }, long: { dur: 1.6, arc: 1.3 } };
export const SHOW = { pick: 0.8, call: 1.3, hold: 0.9, stow: 0.9, fumble: 1.7, recover: 1.0 };
export function showBeat(n) {
    const b = SHOW_BEATS[n % SHOW_BEATS.length], t = SHOW_THROW[b.type];
    return { n, from: b.from, to: b.to, type: b.type, dur: t.dur, arc: t.arc, gap: SHOW_GAPS[n % SHOW_GAPS.length], fumble: n % 6 === 4, order: FISH_ORDERS[n % FISH_ORDERS.length] };
}
/**
 * state: 'idle' (the pause) → 'pick' (a fish comes up off the ice) → 'call' (the order, the echo halfway, the wind-up)
 *   → 'flight' → 'hold' (caught) | 'fumble' (it bounces off and is picked up again) → 'stow' (wrapped / back on ice) → 'idle'
 * tick(dt) returns that step's events (reused array of type strings): 'pick' 'call' 'echo' 'throw' 'catch' 'fumble' 'recover' 'stow' 'done'
 */
export function createFishShow({ first = 1.5, start = 0 } = {}) {
    let state = 'idle', time = 0, n = start, beat = showBeat(n), gap = first;
    const ev = [], view = {};
    const go = (s, e) => { state = s; time = 0; if (e) ev.push(e); };
    return {
        tick(dt) {
            dtOk(dt); ev.length = 0; const before = time; time += dt;
            if (state === 'idle') { if (time >= gap) go('pick', 'pick'); }
            else if (state === 'pick') { if (time >= SHOW.pick) go('call', 'call'); }
            else if (state === 'call') { if (before < SHOW.call * 0.5 && time >= SHOW.call * 0.5) ev.push('echo'); if (time >= SHOW.call) go('flight', 'throw'); }
            else if (state === 'flight') { if (time >= beat.dur) { if (beat.fumble) go('fumble', 'fumble'); else go('hold', 'catch'); } }
            else if (state === 'fumble') { if (before < SHOW.recover && time >= SHOW.recover) ev.push('recover'); if (time >= SHOW.fumble) go('stow', 'stow'); }
            else if (state === 'hold') { if (time >= SHOW.hold) go('stow', 'stow'); }
            else if (state === 'stow') { if (time >= SHOW.stow) { gap = beat.gap; n++; beat = showBeat(n); go('idle', 'done'); } }
            return ev;
        },
        /** start over after the catch round (or a closed stall): the next beat after `pause` seconds */
        rest(pause = 2.5) { state = 'idle'; time = 0; gap = pause; },
        get idle() { return state === 'idle'; },
        snapshot() { const v = view; v.state = state; v.time = time; v.n = n; v.from = beat.from; v.to = beat.to; v.type = beat.type; v.dur = beat.dur; v.arc = beat.arc; v.fumble = beat.fumble; v.order = beat.order; v.k = state === 'flight' ? Math.min(1, time / beat.dur) : 0; return v; },
    };
}
