// The Bucharest Christmas Market on Piața Constituției, and the mug of mulled wine bought there. Pure logic, no scene.
// Dates and hours are the official programme (game/research/activities.md → Palace of the Parliament): 27 November to
// 27 December, weekdays 12-22 and weekends 10-22. The game uses the hours common to every day, 12-22.

export const MARKET = { from: { month: 10, day: 27 }, to: { month: 11, day: 27 }, open: 12, close: 22 };

/** is the market standing? `c`: the game's conditions ({ month: 0-11, day: 1-31 }) */
export function marketSeason(c) {
    const m = c?.month, d = c?.day ?? 1;
    return (m === MARKET.from.month && d >= MARKET.from.day) || (m === MARKET.to.month && d <= MARKET.to.day);
}
/** are the stalls serving? (season and hour) */
export function marketOpen(c) { const h = c?.hour ?? 12; return marketSeason(c) && h >= MARKET.open && h < MARKET.close; }

export const SERVED = 82, TOO_HOT = 62, TOO_COLD = 40; // °C: as poured; above this a sip burns; below this it is no longer mulled wine
export const SIPS = 4, BURNS = 2, BLOW = 5, COOLING = .9; // sips to empty the mug; burns that end it; °C per blow; °C per second in the cold air

/** how the mug feels, from its steam: 'scalding' | 'hot' | 'right' | 'cool' */
export function mugFeel(temp) { return temp > TOO_HOT + 9 ? 'scalding' : temp > TOO_HOT ? 'hot' : temp >= TOO_COLD ? 'right' : 'cool'; }

/** one mug: blow on it, wait, sip. state: 'drinking' | 'done' (emptied) | 'burnt' (two scalded sips) | 'cold' (left too long) */
export function createMug({ temp = SERVED } = {}) {
    const m = { temp, sips: 0, burns: 0, state: 'drinking' };
    return {
        get temp() { return m.temp; }, get sips() { return m.sips; }, get burns() { return m.burns; }, get state() { return m.state; },
        feel: () => mugFeel(m.temp),
        tick(dt) { if (m.state === 'drinking') { m.temp = Math.max(0, m.temp - COOLING * dt); if (m.temp < TOO_COLD - 8) m.state = 'cold'; } return m.state; },
        blow() { if (m.state === 'drinking') m.temp = Math.max(0, m.temp - BLOW); return m.temp; },
        /** → 'burn' | 'good' | 'cool' (a cool sip still counts: it is only less of a pleasure) */
        sip() {
            if (m.state !== 'drinking') return null;
            if (m.temp > TOO_HOT) { m.burns++; if (m.burns >= BURNS) m.state = 'burnt'; return 'burn'; }
            const kind = m.temp >= TOO_COLD ? 'good' : 'cool';
            m.sips++; if (m.sips >= SIPS) m.state = 'done';
            return kind;
        },
    };
}
