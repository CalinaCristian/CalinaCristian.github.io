// West and south courtyard elevations on Fetițelor. See research/fetitelor.md.
// Street numbers are not identifiers for the two unnumbered rear properties.
const plans = {
    w1480407696: [[775.77,-346.38],[775.46,-344.4],[774.06,-344.62],[771.7,-330.07],[779.18,-328.86],[781.86,-345.4]],
    w1480407697: [[783.02,-344.6],[780.67,-331.47],[786.62,-330.42],[788.11,-338.69],[793.15,-337.79],[794.02,-342.63]],
    w1480407698: [[794.73,-341.88],[793.93,-333.13],[800.28,-332.55],[800.55,-335.44],[807.5,-334.81],[808,-340.29],[806.53,-340.42],[806.74,-342.7],[799.63,-343.35],[799.45,-341.44]],
    w230400918: [[782.66,-320.68],[785.87,-313.46],[798.13,-318.89],[793.25,-329.31],[786.84,-325.27],[787.47,-323.78]],
    w1480407699: [[799.11,-306.24],[799.08,-298.59],[807.91,-298.56],[807.94,-306.2]],
};

export function fetitelorOutline(b) {
    const r=plans[b.sourceId];
    return !!r && !b.skip && !b.sourceSurface && !b.minH && !b.holes?.length &&
        !b.assembly && !b.overlapCut && !b.passageSolids && !b.passages?.length &&
        !(b.flags & 1) && b.ring?.length===r.length &&
        b.ring.every(([x,z],i)=>Math.hypot(x-r[i][0],z-r[i][1])<.065);
}
