// "Intră în cerc": the Freddo dance floor as a rhythm game. Moves scroll to a hit line on the club music's beat; a regular
// in a red shirt leads, the floor answers a crowd-energy meter. Pure rules in beats of the music: no DOM, no three.js, no
// audio, no randomness, and nothing allocated while a round runs. The regular is a fictional character.
// Each line is [Romanian, English].

/** the club track's beat (club-music.js CLUB_BEAT; the test keeps the two equal) */
export const BEAT_SECONDS = 60 / 126;
/** lanes left to right; on a phone the left thumb has lanes 0-1 and the right thumb lanes 2-3 (HAND) */
export const LANES = ['left', 'spin', 'clap', 'right'];
export const HAND = [0, 0, 1, 1];
/** how far from the beat a press still counts, each side, in milliseconds */
export const WINDOW_MS = { perfect: 55, good: 110, ok: 170 };
export const RATING = { miss: 0, ok: 1, good: 2, perfect: 3 };
export const POINTS = [0, 40, 70, 100];
/** combo lengths at which the multiplier becomes ×2, ×3, ×4 */
export const MULTIPLIER_AT = [10, 25, 50];
/** a held spin may be let go this many beats before its end (a thumb needs the time to reach its next pad) */
export const HOLD_SLACK = .5;
export const HOLD_POINTS = 50;
/** crowd energy, 0-100: what each judgement adds, where the regular steps in, and what finishing needs */
export const ENERGY = { start: 40, max: 100, hit: [-2, .4, .75, 1], hold: 1, drop: -2, stray: -.5, easyHit: 4, easyMiss: -1, rescueAt: 8, rescueTo: 22, pass: 25 };
/** energy at which the room reaches level 1, 2, 3, 4 (dance scene: who turns, the circle, hands up, the lights) */
export const LEVELS = [25, 45, 65, 85];
/** bars of the easier pattern after the regular pulls the visitor back in */
export const RESCUE_BARS = 4;
/** a rescue only thins notes at least this many beats ahead: nothing already on the highway disappears */
export const RESCUE_LEAD = 3;

export const REGULAR = {
    start: ['Hai în cerc!', 'Come on, into the circle!'],
    follow: ['După mine!', 'After me!'],
    combo10: ['Așa, așa!', "That's it, that's it!"],
    combo25: ['Ia uite, merge!', 'Look at that, it works!'],
    combo50: ['Ține-o tot așa!', 'Keep it going!'],
    miss: ['Nu-i nimic, hai iar!', 'Never mind, again!'],
    rescue: ['Hai că poți! Ușurel, după mine.', 'Come on, you can do it! Nice and easy, after me.'],
    call: ['Uită-te la mine!', 'Watch me!'],
    answer: ['Acum tu!', 'Now you!'],
    answered: ['Exact așa!', 'Exactly like that!'],
    finale: ['Și acum, tot ce ai!', "And now, everything you've got!"],
    handsUp: ['Toată lumea, mâinile sus!', 'Everybody, hands up!'],
    end: ['Bravo! Ești de-al casei!', "Bravo! You're one of the regulars now!"],
    endHigh: ['Ce-a fost asta?! Rămâi în mijloc!', 'What was that?! You stay in the middle!'],
    endTop: ['Fără greșeală! De mâine ții tu cercul.', 'Not one slip! From tomorrow you lead the circle.'],
    endLow: ['Mai vino și mâine, că prinzi tu.', "Come back tomorrow, you'll get the hang of it."],
};

// The chart: 40 bars of 4/4 in eighth notes (8 characters a bar), five 8-bar sections like the track's 8-bar loop.
// L left step · R right step · C clap · B left + right together · S spin, held for each following "-".
// "a|b" plays two rows at once (claps while a spin is held). In the breakdown the regular calls a bar and the visitor
// answers it in the next one. The track claps on beats 2 and 4, so the claps sit there.
export const SECTIONS = [
    { id: 'warmup', name: 'Warm-up', bars: ['L.......', 'R.......', 'L...R...', 'L...R...', 'L.C.R.C.', 'L.C.R.C.', 'L.L.R.R.', 'L.C.R.C.'] },
    { id: 'groove', name: 'Groove', bars: ['L.C.R.C.', 'L.CCR.C.', 'L.C.RRC.', 'LLC.R.C.', 'B.C.B.C.', 'L.CRL.CR', 'B.C.L.R.', 'L.R.S---'] },
    { id: 'doubles', name: 'Doubles and spins', bars: ['B.C.B.CC', 'LRLRC.C.', 'B.CCB.C.', 'S---....|..C.R.C.', 'L.CRL.CR', 'B.B.C.CC', 'LRC.RLC.', 'B.C.S---|......C.'] },
    { id: 'breakdown', name: 'Call and answer', call: true, bars: ['L.L.R.R.', 'L.R.C.C.', 'C.CCL.R.', 'B.B.S---'] },
    { id: 'finale', name: 'Finale', bars: ['B.C.B.C.', 'LRC.RLC.', 'B.CCB.CC', 'S---....|..C.R.C.', 'LRLRB.C.', 'B.C.LRLR', 'B.B.B.CC', 'S-------|....C.C.'] },
];
/** the last stomp, on the downbeat after the last bar */
const LAST = 'B';

const LANE_OF = { L: [0], S: [1], C: [2], R: [3], B: [0, 3] };

/** @returns {{ notes, calls, lanes: number[][], sections: {id, name, from, to, call}[], bars: number, end: number }} */
export function buildChart(sections = SECTIONS, last = LAST) {
    const notes = [], calls = [], out = []; let bar = 0;
    const read = (text, at, section, list, answer = false) => {
        for (const row of text.split('|')) {
            if (row.length !== 8) throw new Error(`dance chart: a bar is 8 eighth notes: "${row}"`);
            for (let step = 0; step < 8; step++) {
                const ch = row[step]; if (ch === '.' || ch === '-') continue;
                const lanes = LANE_OF[ch]; if (!lanes) throw new Error(`dance chart: unknown move "${ch}"`);
                let hold = 0; if (ch === 'S') { let n = 1; while (row[step + n] === '-') n++; hold = n / 2; }
                for (const lane of lanes) list.push({ beat: at * 4 + step / 2, lane, hold, bar: at, step, section, answer });
            }
        }
    };
    sections.forEach((s, i) => {
        const from = bar * 4;
        if (s.call) for (const text of s.bars) { read(text, bar, i, calls); read(text, bar + 1, i, notes, true); bar += 2; }
        else for (const text of s.bars) { read(text, bar, i, notes); bar++; }
        out.push({ id: s.id, name: s.name, from, to: bar * 4, call: !!s.call });
    });
    if (last) read(last.padEnd(8, '.'), bar, sections.length - 1, notes);
    const order = (a, b) => a.beat - b.beat || a.lane - b.lane; notes.sort(order); calls.sort(order);
    notes.forEach((n, i) => { n.index = i; n.first = !i || notes[i - 1].beat !== n.beat; });
    return { notes, calls, lanes: LANES.map((_, lane) => notes.filter((n) => n.lane === lane).map((n) => n.index)), sections: out, bars: bar, end: bar * 4 + (last ? 2 : 0) };
}
export const CHART = buildChart();

/** what a phone cannot play: more than two pads at once, two pads of one thumb together, a tap under a held thumb */
export function chartProblems(chart = CHART) {
    const problems = [], all = [...chart.notes, ...chart.calls];
    for (const n of all) if (!Number.isInteger(n.beat * 2) || n.beat < 0) problems.push(`off the eighth-note grid: beat ${n.beat}`);
    for (const list of [chart.notes, chart.calls]) for (let i = 0; i < list.length; i++) { const a = list[i];
        const together = list.filter((b) => b.beat === a.beat);
        if (together.length > 2) problems.push(`three pads at beat ${a.beat}`);
        if (together.some((b) => b !== a && HAND[b.lane] === HAND[a.lane])) problems.push(`one thumb, two pads at beat ${a.beat}`);
        if (a.hold) for (const b of list) if (b !== a && HAND[b.lane] === HAND[a.lane] && b.beat > a.beat && b.beat < a.beat + a.hold - HOLD_SLACK + 1e-9) problems.push(`a tap under the held thumb at beat ${b.beat}`);
        const next = list.find((b, j) => j > i && b.lane === a.lane); if (next && next.beat - a.beat < .5 - 1e-9) problems.push(`same pad twice inside half a beat at ${a.beat}`);
        if (a.hold && next && next.beat < a.beat + a.hold) problems.push(`a note inside its own lane's hold at ${next.beat}`);
    }
    return problems;
}

export const levelOf = (energy) => { let level = 0; while (level < LEVELS.length && energy >= LEVELS[level]) level++; return level; };
export const multiplierOf = (combo) => { let m = 1; while (m <= MULTIPLIER_AT.length && combo >= MULTIPLIER_AT[m - 1]) m++; return m; };
/** the easier pattern keeps one tap on beats 1 and 3 */
export const easyKeeps = (note) => note.step % 4 === 0 && !note.hold && note.first;

// note states
export const PENDING = 0, HIT = 1, MISSED = 2, SKIPPED = 3, HOLDING = 4, DROPPED = 5;

/**
 * A round. `emit(type, a, b)` is called for what happens (never allocates):
 *   'hit' (note, rating) · 'miss' (note) · 'stray' (lane) · 'hold' (note) · 'held' (note) · 'drop' (note) ·
 *   'lead' (note: its beat has come, the regular dances it) · 'call' (index into chart.calls) · 'section' (index) ·
 *   'level' (new, old) · 'combo' (multiplier) · 'rescue' () · 'end' ()
 */
export function newGame({ chart = CHART, beatSeconds = BEAT_SECONDS, emit = null } = {}) {
    const n = chart.notes.length, ms = 1 / (beatSeconds * 1000);
    return { chart, emit, beatSeconds, state: new Uint8Array(n), rating: new Uint8Array(n), error: new Float32Array(n),
        window: { perfect: WINDOW_MS.perfect * ms, good: WINDOW_MS.good * ms, ok: WINDOW_MS.ok * ms },
        next: [0, 0, 0, 0], holding: [-1, -1, -1, -1], lead: 0, call: 0, section: -1, draw: 0,
        combo: 0, best: 0, score: 0, energy: ENERGY.start, level: levelOf(ENERGY.start), counts: [0, 0, 0, 0], strays: 0, drops: 0, rescues: 0,
        easyUntil: -1, errorSum: 0, errorCount: 0, beat: -1e9, done: false };
}

function say(g, type, a, b) { if (g.emit) g.emit(type, a, b); }
function charge(g, by) {
    const old = g.level; g.energy = Math.max(0, Math.min(ENERGY.max, g.energy + by)); g.level = levelOf(g.energy);
    if (g.level !== old) say(g, 'level', g.level, old);
}
function breakCombo(g) { if (multiplierOf(g.combo) > 1) say(g, 'combo', 1); g.combo = 0; }
function pending(g, lane) {
    const list = g.chart.lanes[lane]; let k = g.next[lane];
    while (k < list.length && g.state[list[k]] !== PENDING) k++;
    g.next[lane] = k; return k < list.length ? list[k] : -1;
}

/** the visitor presses a lane at `beat`: the rating (RATING), or -1 for a press with no move near it */
export function press(g, lane, beat) {
    if (g.done) return -1;
    const i = pending(g, lane), note = i < 0 ? null : g.chart.notes[i], late = note ? beat - note.beat : 0;
    if (!note || late < -g.window.ok) { g.strays++; charge(g, ENERGY.stray); say(g, 'stray', lane); return -1; }
    if (late > g.window.ok) { judgeMiss(g, i); return press(g, lane, beat); }
    const off = Math.abs(late), rating = off <= g.window.perfect ? RATING.perfect : off <= g.window.good ? RATING.good : RATING.ok, easy = beat < g.easyUntil;
    g.rating[i] = rating; g.error[i] = late * g.beatSeconds * 1000; g.errorSum += g.error[i]; g.errorCount++;
    g.counts[rating]++; g.next[lane]++;
    const before = multiplierOf(g.combo); g.combo++; if (g.combo > g.best) g.best = g.combo;
    const times = multiplierOf(g.combo); g.score += POINTS[rating] * times;
    if (note.hold) { g.state[i] = HOLDING; g.holding[lane] = i; } else g.state[i] = HIT;
    charge(g, easy ? Math.max(ENERGY.easyHit, ENERGY.hit[rating]) : ENERGY.hit[rating]);
    say(g, 'hit', i, rating); if (note.hold) say(g, 'hold', i); if (times !== before) say(g, 'combo', times);
    return rating;
}

/** the visitor lets a lane go at `beat`: a held spin let go early is dropped */
export function release(g, lane, beat) {
    const i = g.holding[lane]; if (i < 0) return false;
    const note = g.chart.notes[i]; if (beat >= note.beat + note.hold - HOLD_SLACK) return false; // (it finishes on its own)
    g.holding[lane] = -1; g.state[i] = DROPPED; g.drops++;
    if (g.rating[i] > RATING.ok) { g.counts[g.rating[i]]--; g.counts[RATING.ok]++; g.rating[i] = RATING.ok; }
    breakCombo(g); charge(g, ENERGY.drop); say(g, 'drop', i); return true;
}

function judgeMiss(g, i) {
    g.state[i] = MISSED; g.rating[i] = RATING.miss; g.counts[RATING.miss]++;
    breakCombo(g); charge(g, g.chart.notes[i].beat < g.easyUntil ? ENERGY.easyMiss : ENERGY.hit[RATING.miss]); say(g, 'miss', i);
}

function rescue(g, beat) {
    const notes = g.chart.notes, s = g.chart.sections[Math.max(0, g.section)];
    let until = (Math.floor(beat / 4) + 1 + RESCUE_BARS) * 4;
    for (const q of g.chart.sections) if (q.call && q.from > beat && q.from < until) until = q.from; // (a call is answered as it was called)
    g.easyUntil = until; g.rescues++; charge(g, ENERGY.rescueTo - g.energy);
    if (!s.call) for (let i = g.draw; i < notes.length && notes[i].beat < until; i++)
        if (notes[i].beat >= beat + RESCUE_LEAD && g.state[i] === PENDING && !notes[i].answer && !easyKeeps(notes[i])) g.state[i] = SKIPPED;
    say(g, 'rescue');
}

/** move the round on to `beat`: notes that went by, spins held to their end, the regular's lead, the rescue, the end */
export function advance(g, beat) {
    if (g.done) return; g.beat = beat;
    const chart = g.chart, notes = chart.notes;
    while (g.section + 1 < chart.sections.length && beat >= chart.sections[g.section + 1].from) { g.section++; say(g, 'section', g.section); }
    while (g.call < chart.calls.length && beat >= chart.calls[g.call].beat) { say(g, 'call', g.call); g.call++; }
    while (g.lead < notes.length && beat >= notes[g.lead].beat) { if (g.state[g.lead] !== SKIPPED) say(g, 'lead', g.lead); g.lead++; }
    for (let lane = 0; lane < LANES.length; lane++) {
        for (let i = pending(g, lane); i >= 0 && beat > notes[i].beat + g.window.ok; i = pending(g, lane)) judgeMiss(g, i);
        const h = g.holding[lane];
        if (h >= 0 && beat >= notes[h].beat + notes[h].hold) { g.holding[lane] = -1; g.state[h] = HIT; g.score += HOLD_POINTS * multiplierOf(g.combo); charge(g, ENERGY.hold); say(g, 'held', h); }
    }
    while (g.draw < notes.length && notes[g.draw].beat + notes[g.draw].hold < beat - 1) g.draw++;
    if (g.energy <= ENERGY.rescueAt && beat >= g.easyUntil && beat < chart.end - 8 && g.section >= 0) rescue(g, beat);
    if (beat >= chart.end) { g.done = true; say(g, 'end'); }
}

/** the grade screen: hits by rating, the longest combo, accuracy, a letter, and whether the circle took the visitor in */
export function summary(g) {
    const [miss, ok, good, perfect] = g.counts, total = miss + ok + good + perfect;
    const accuracy = total ? (perfect + good * .7 + ok * .4) / total : 0, fullCombo = total > 0 && !miss && !g.drops && !g.rescues;
    const grade = fullCombo && accuracy >= .93 ? 'S' : accuracy >= .85 ? 'A' : accuracy >= .7 ? 'B' : accuracy >= .5 ? 'C' : 'D';
    return { perfect, good, ok, miss, total, best: g.best, score: g.score, accuracy, fullCombo, grade, energy: g.energy, passed: g.energy >= ENERGY.pass,
        rescues: g.rescues, drops: g.drops, lateMs: g.errorCount ? g.errorSum / g.errorCount : 0 };
}
