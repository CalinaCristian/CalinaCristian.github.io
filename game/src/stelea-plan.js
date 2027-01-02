// Unirii courtyard plans. The inventory pins lie on the approach, so the
// footprint check matters as much as the identifier. See research/stelea.md.
const plans = {
    w1536553394: [[-79.92,-192.77],[-72.98,-176.1],[-46.43,-187.1],[-52.11,-200.75],[-56.79,-198.82],[-55.2,-194.98],[-57.93,-193.85],[-56.14,-189.54],[-63.54,-186.47],[-65.18,-190.39],[-69.28,-188.69],[-71.03,-192.9],[-74.46,-191.48],[-75.72,-194.5]],
    w1478497246: [[-49.35,-207.91],[-52.07,-201.35],[-33.61,-194.68],[-22.29,-205.31],[-26.03,-208.47],[-32.82,-201.8],[-36.22,-203.05],[-34.75,-206.44],[-44.49,-210.17],[-46.07,-206.55]],
};

export function matchesStelea(b) {
    const r=plans[b.sourceId];
    return !!r && !b.skip && !b.minH && !b.name && !b.assembly && !b.overlapCut && !b.sourceSurface &&
        !b.holes?.length && !b.passageSolids && !b.passages?.length && !b.sourceColour && !b.sourceRoofColour &&
        !b.material && !(b.flags&1) && b.ring?.length===r.length &&
        b.ring.every(([x,z],i)=>Math.hypot(x-r[i][0],z-r[i][1])<.035);
}
