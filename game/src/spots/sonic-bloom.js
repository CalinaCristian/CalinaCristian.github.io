// "Play Sonic Bloom": the tune and the repeat-it rules (pure: no scene, no audio, no DOM).
// Sourced: five flowers, each with its own notes, set off by people moving under them (game/research/activities.md,
// "Sonic Bloom"). The game's own choices: the five pitches and the repeat-the-tune play.

/** one pitch per flower (Hz): C D E G A, a pentatonic set, so any order of flowers is in tune */
export const BLOOM_NOTES = [261.63, 293.66, 329.63, 392.0, 440.0];
/** a round asks for the first N notes of the tune */
export const BLOOM_ROUNDS = [3, 4, 5];

/** `length` flowers (0..flowers-1), never the same one twice in a row (walking out and back in is not a tune) */
export function bloomTune(length, rand = Math.random, flowers = BLOOM_NOTES.length) {
    const tune = [];
    while (tune.length < length) { const i = Math.min(flowers - 1, Math.floor(rand() * flowers)); if (i !== tune[tune.length - 1]) tune.push(i); }
    return tune;
}

/**
 * the game: phase 'listen' (the flowers play the phrase) → heard() → 'repeat' (enter(i) for each flower walked under)
 * enter(i) → 'note' (right, more to go) | 'round' (phrase done, a longer one follows) | 'won' | 'wrong' (the phrase is
 * played again and repeated from its first note) | 'idle' (not listening for the player right now)
 */
export function createBloomGame({ rounds = BLOOM_ROUNDS, rand = Math.random, flowers = BLOOM_NOTES.length } = {}) {
    const tune = bloomTune(Math.max(...rounds), rand, flowers), state = { round: 0, at: 0, phase: 'listen', mistakes: 0 };
    return {
        state, tune, rounds,
        phrase: () => tune.slice(0, rounds[Math.min(state.round, rounds.length - 1)]),
        heard() { if (state.phase === 'listen') { state.phase = 'repeat'; state.at = 0; } },
        replay() { if (state.phase === 'repeat') { state.phase = 'listen'; state.at = 0; } },
        enter(i) {
            if (state.phase !== 'repeat') return 'idle';
            if (i !== tune[state.at]) { state.mistakes++; state.at = 0; state.phase = 'listen'; return 'wrong'; }
            if (++state.at < rounds[state.round]) return 'note';
            state.at = 0;
            if (++state.round >= rounds.length) { state.phase = 'done'; return 'won'; }
            state.phase = 'listen'; return 'round';
        },
        /** 0..1 over the whole game */
        progress: () => (state.phase === 'done' ? 1 : (state.round + state.at / rounds[state.round]) / rounds.length),
    };
}
