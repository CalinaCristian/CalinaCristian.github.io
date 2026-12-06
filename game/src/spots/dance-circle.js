// "Intră în cerc": the Freddo dance floor as call and response. A regular shows a move, the visitor repeats it on a gold
// pulse; the floor turns toward a growing streak. Pure rules on the music's beat count: no DOM, no three.js, no audio.
// The regular is a fictional character. Each line is [Romanian, English].

export const SEQUENCE = ['left', 'right', 'left', 'right', 'spin', 'left', 'right', 'spin'];
/** a press counts within this fraction of a beat around a pulse */
export const WINDOW = .3;
/** pulses the visitor has to answer a shown move */
export const ANSWER_BEATS = 4;
/** misses in a row before the regular starts again from the first move */
export const MISSES_TO_RESTART = 3;

export const REGULAR = {
    start: ['Uită-te la mine!', 'Watch me!'],
    turn: ['Acum tu!', 'Now you!'],
    miss: ['Nu-i nimic, hai iar!', 'Never mind, again!'],
    restart: ['O luăm de la capăt, ușurel.', 'From the top, nice and easy.'],
    streak: ['Așa, așa!', "That's it, that's it!"],
    end: ['Bravo! Ești de-al casei!', "Bravo! You're one of the regulars now!"],
};

export const beatsOf = (move) => (move === 'spin' ? 4 : 2);
export const onPulse = (beat) => { const phase = beat - Math.floor(beat); return Math.min(phase, 1 - phase) < WINDOW; };

export function newCircle() { return { index: 0, phase: 'wait', at: 0, until: 0, streak: 0, best: 0, missRun: 0, misses: 0, restarts: 0, done: false }; }

function miss(c, why) {
    c.streak = 0; c.missRun++; c.misses++; c.phase = 'wait';
    if (c.missRun >= MISSES_TO_RESTART) { c.index = 0; c.missRun = 0; c.restarts++; return { type: 'restart', why }; }
    return { type: 'miss', why };
}

/**
 * Move the round on to `beat`. Phases: wait → cue (the regular shows the move) → answer (the visitor's pulses) → do
 * (the visitor's own move plays out) → wait.
 * @returns {{ type: 'cue' | 'your-turn' | 'miss' | 'restart' | 'hit' | 'complete', move?: string, why?: string }[]}
 */
export function advance(c, beat) {
    const events = []; if (c.done) return events;
    const move = SEQUENCE[c.index];
    if (c.phase === 'wait') { c.phase = 'cue'; c.at = Math.ceil(beat + .25); events.push({ type: 'cue', move }); }
    else if (c.phase === 'cue' && beat >= c.at + beatsOf(move)) { c.phase = 'answer'; c.until = c.at + beatsOf(move) + ANSWER_BEATS + WINDOW; events.push({ type: 'your-turn', move }); }
    else if (c.phase === 'answer' && beat > c.until) events.push(miss(c, 'late'));
    else if (c.phase === 'do' && beat >= c.until) {
        c.index++; c.streak++; c.best = Math.max(c.best, c.streak); c.missRun = 0;
        if (c.index === SEQUENCE.length) { c.done = true; c.phase = 'done'; events.push({ type: 'complete' }); }
        else { c.phase = 'wait'; events.push({ type: 'hit', move }); }
    }
    return events;
}

/** the visitor presses a move at `beat` */
export function press(c, move, beat) {
    if (c.done) return { type: 'ignored', why: 'done' };
    if (c.phase !== 'answer') return { type: 'ignored', why: c.phase === 'do' ? 'busy' : 'watch' };
    if (move !== SEQUENCE[c.index]) return miss(c, 'wrong');
    if (!onPulse(beat)) return { type: 'off-beat' };
    c.phase = 'do'; c.at = beat; c.until = beat + beatsOf(move);
    return { type: 'go', move };
}

/** 0–1 through the move being shown (cue) or danced (do); 0 outside them */
export function moveProgress(c, beat, phase) {
    if (c.phase !== phase || c.done) return 0;
    return Math.max(0, Math.min(1, (beat - c.at) / beatsOf(SEQUENCE[c.index])));
}

/** how much of the floor has turned to watch: 0 nobody, 1 the nearest dancers, 2 a wider ring waving, 3 everyone cheering */
export const crowdLevel = (streak) => (streak >= 6 ? 3 : streak >= 4 ? 2 : streak >= 2 ? 1 : 0);
/** the radius (m) around the visitor inside which dancers turn at a level */
export const CIRCLE_RADIUS = [0, 3.2, 4.6, 6.5];
