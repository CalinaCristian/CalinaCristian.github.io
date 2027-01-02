// Only these specific Unirii outlines support the measured division of
// street and courtyard roofs. See research/constantinescu-return.md.
const plans = {
    w230196591: [[810.38,-341.44],[826.98,-339.46],[825.91,-329.25],[812.05,-330.74],[809.95,-334.63]],
    w245117758: [[810.62,-319.04],[802.91,-319],[803.52,-329.72],[824.98,-328.13],[824.8,-323.26],[823.67,-320.67],[811.06,-321.56]],
    w245117604: [[811.89,-317.84],[811.79,-316.6],[801.94,-317.2],[801.41,-310.87],[814.03,-311.13],[823.9,-310.56],[824.34,-316.74]],
    w1393368220: [[810.09,-307.84],[809.97,-298.87],[818.06,-299.06],[818.06,-288.89],[822.8,-288.95],[823.35,-304.41],[819.15,-304.13],[819.08,-308.26]],
};

export function matchesConstantinescu(b) {
    const plan = plans[b.sourceId];
    return !!plan && !b.skip && !b.sourceColour && !b.sourceRoofColour && !b.sourceSurface &&
        !b.minH && !b.holes?.length && !b.passages?.length && !b.passageSolids && !b.assembly &&
        !b.overlapCut && !(b.flags & 1) && b.ring?.length === plan.length &&
        b.ring.every(([x,z],i) => Math.hypot(x-plan[i][0],z-plan[i][1]) < .07);
}
