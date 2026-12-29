// Exact, single-footprint matches from the AMCCRS Lista Clădiri 2026.
// https://amccrs-pmb.ro/lista-imobile-2/ lists floors, not metres. The
// estimates use the pack's 3.2 m per above-ground floor and preserve its
// existing roof proportions. See game/research/bucharest-register.md.
function entry(registerRow, upper, h) {
    return { sourceType: 'register', registerRow, levels: 1 + upper, h,
        note: 'AMCCRS 2026 row ' + registerRow + ' reports S+P+' + upper + 'E. Estimated height including the roof.' };
}

export const REGISTER_REVIEW = {
    'bucharest-unirii': {
        w658281440: entry(1889, 2, 9.6),
        w417208608: entry(1898, 2, 11.6),
        w1153352849: entry(1309, 3, 12.8),
        w1153352852: entry(1310, 3, 12.8),
        w658582890: entry(17, 2, 9.6),
        w658281427: entry(27, 1, 6.4),
        w1069684966: entry(1198, 1, 6.4),
        w1069684964: entry(2528, 1, 6.4),
        w1069684978: entry(66, 3, 12.8),
        w1069684982: entry(1205, 1, 6.4),
    },
    'bucharest-romana': {
        w186600602: entry(1549, 4, 19.4),
        w1183964550: entry(1530, 3, 15.5),
    },
};
