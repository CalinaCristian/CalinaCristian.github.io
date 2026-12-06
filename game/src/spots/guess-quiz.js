// "Ghici cât?" (guess how much): a guide asks for a figure, two people in the group shout a guess each, and the visitor
// says where the real figure lies: below both guesses, between them or above both. Pure logic, no scene access: the
// scene supplies the questions (every figure sourced) and speaks the lines.

export const BANDS = ['lower', 'between', 'higher'];

/** a guess a person would shout: one or two significant figures, never a fraction */
export function roundGuess(v) {
    if (v < 10) return Math.max(1, Math.round(v));
    const mag = 10 ** Math.floor(Math.log10(v)), lead = v / mag;
    return Math.round((lead < 3 ? Math.round(lead * 2) / 2 : Math.round(lead)) * mag);
}

/**
 * Two wrong guesses round a true figure. band says where the truth lies relative to them:
 * 'lower' (both guessed too high), 'between', 'higher' (both guessed too low).
 */
export function makeGuesses(truth, band, r = Math.random) {
    const f = { lower: [[1.5, 2.2], [2.6, 4]], between: [[.3, .6], [1.6, 3]], higher: [[.15, .35], [.45, .7]] }[band];
    if (!f || !(truth > 0)) throw Error('Invalid guess round');
    let [a, b] = f.map(([lo, hi]) => roundGuess(truth * (lo + (hi - lo) * r())));
    // rounding must never move a guess onto the truth, across it, or onto the other guess
    if (band === 'lower') { if (a <= truth) a = roundGuess(truth * 1.5) + (truth < 10 ? 2 : 0); if (a <= truth) a = Math.ceil(truth) + 1; if (b <= a) b = a * 2; }
    else if (band === 'higher') { if (b >= truth) b = Math.max(1, Math.ceil(truth) - 1); if (a >= b) a = Math.max(1, Math.floor(b / 2)); if (a >= b) { a = 1; b = Math.max(2, b); } }
    else { if (a >= truth) a = Math.max(1, Math.ceil(truth) - 1); if (b <= truth) b = Math.floor(truth) + 1; }
    return [a, b];
}

/** which band a figure falls in for two guesses (a < b) */
export const bandOf = (truth, a, b) => (truth < a ? 'lower' : truth > b ? 'higher' : 'between');

/**
 * @param questions [{ id, truth, ... }]   at least `rounds` of them
 * @returns {{ round():object|null, answer(band):object|null, snapshot():object }}
 */
export function createGuessQuiz(questions, { rounds = 5, need = 3, rng = Math.random } = {}) {
    if (!Array.isArray(questions) || questions.length < rounds) throw Error('Not enough questions');
    const pool = [...questions], asked = [];
    while (asked.length < rounds) asked.push(pool.splice(Math.min(pool.length - 1, Math.floor(rng() * pool.length)), 1)[0]);
    // the answer is never the same band three times running: nothing to learn from the pattern, nothing to coast on
    const bands = []; for (let i = 0; i < rounds; i++) { let b; do b = BANDS[Math.min(2, Math.floor(rng() * 3))]; while (i > 1 && b === bands[i - 1] && b === bands[i - 2]); bands.push(b); }
    const set = asked.map((q, i) => { const band = q.truth < 4 && bands[i] === 'higher' ? 'between' : bands[i], [a, b] = makeGuesses(q.truth, band, rng); return { question: q, guesses: [a, b], band: bandOf(q.truth, a, b) }; });
    let i = 0, right = 0, state = 'asking';
    return {
        round() { return state === 'asking' ? { index: i, of: rounds, ...set[i] } : null; },
        answer(band) {
            if (state !== 'asking' || !BANDS.includes(band)) return null;
            const cur = set[i], correct = band === cur.band; if (correct) right++; i++;
            if (i >= rounds) state = right >= need ? 'won' : 'lost';
            return { correct, band: cur.band, question: cur.question, guesses: cur.guesses, right, state };
        },
        snapshot() { return { state, index: i, rounds, need, right }; },
    };
}
